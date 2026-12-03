import { exportSkillMarkdown } from "./markdown";
import { validateSkill, type PackageFile, type SkillGraph } from "./model";

export type PackageEntry = { path: string; bytes: Uint8Array };
const encoder = new TextEncoder();

export function safeSkillName(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "") || "untitled-skill";
}

export function validatePackage(graph: SkillGraph): string | null {
  const error = validateSkill(graph);
  if (error) return error;
  const paths = new Set<string>();
  for (const file of graph.files ?? []) {
    if (!/^(scripts|references|assets)\/[^.\\/][^\\/]*$/.test(file.path) || file.path.includes(String.fromCharCode(0)) || paths.has(file.path))
      return "Attachments need unique, safe paths under scripts/, references/, or assets/.";
    paths.add(file.path);
  }
  for (const node of graph.nodes.filter((item) => item.data.kind === "script")) {
    const path = node.data.resource?.trim();
    if (!path?.startsWith("scripts/") || !graph.files?.some((file) => file.path === path))
      return `${node.data.title} needs an attached file at ${path || "scripts/<filename>"}.`;
  }
  return null;
}

export function packageEntries(graph: SkillGraph): PackageEntry[] {
  const error = validatePackage(graph);
  if (error) throw new Error(error);
  const yaml = [
    "interface:",
    `  display_name: ${JSON.stringify(graph.name.replace(/-/g, " "))}`,
    `  short_description: ${JSON.stringify(graph.description.slice(0, 64))}`,
    "",
  ].join("\n");
  return [
    { path: "SKILL.md", bytes: encoder.encode(exportSkillMarkdown(graph)) },
    { path: "skillflow.graph.json", bytes: encoder.encode(JSON.stringify(graph, null, 2) + "\n") },
    { path: "agents/openai.yaml", bytes: encoder.encode(yaml) },
    ...(graph.files ?? []).map((file) => ({ path: file.path, bytes: Uint8Array.from(atob(file.base64), (char) => char.charCodeAt(0)) })),
  ];
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let start = 0; start < bytes.length; start += 8192)
    binary += String.fromCharCode(...bytes.subarray(start, start + 8192));
  return btoa(binary);
}

const crcTable = Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value >>> 0;
});

function crc32(bytes: Uint8Array): number {
  let value = 0xffffffff;
  for (const byte of bytes) value = crcTable[(value ^ byte) & 0xff] ^ (value >>> 8);
  return (value ^ 0xffffffff) >>> 0;
}

function u16(value: number): Uint8Array { return Uint8Array.of(value & 255, (value >>> 8) & 255); }
function u32(value: number): Uint8Array { return Uint8Array.of(value & 255, (value >>> 8) & 255, (value >>> 16) & 255, (value >>> 24) & 255); }
function concat(parts: Uint8Array[]): Uint8Array {
  const result = new Uint8Array(parts.reduce((size, part) => size + part.length, 0));
  let offset = 0;
  for (const part of parts) { result.set(part, offset); offset += part.length; }
  return result;
}

/** A small, uncompressed ZIP writer for portable skill packages. */
export function zipEntries(entries: PackageEntry[]): Blob {
  const local: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const entry of entries) {
    const name = encoder.encode(entry.path);
    const crc = crc32(entry.bytes);
    const localHeader = concat([
      u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0),
      u32(crc), u32(entry.bytes.length), u32(entry.bytes.length), u16(name.length), u16(0), name,
    ]);
    local.push(localHeader, entry.bytes);
    central.push(concat([
      u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0),
      u32(crc), u32(entry.bytes.length), u32(entry.bytes.length), u16(name.length),
      u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset), name,
    ]));
    offset += localHeader.length + entry.bytes.length;
  }
  const directory = concat(central);
  const end = concat([
    u32(0x06054b50), u16(0), u16(0), u16(entries.length), u16(entries.length),
    u32(directory.length), u32(offset), u16(0),
  ]);
  return new Blob([...local, directory, end] as BlobPart[], { type: "application/zip" });
}

export function downloadPackage(graph: SkillGraph, target: "chatgpt" | "claude" = "chatgpt"): void {
  const entries = packageEntries(graph);
  const packaged = target === "claude"
    ? entries.filter((entry) => entry.path !== "agents/openai.yaml" && entry.path !== "skillflow.graph.json")
      .map((entry) => ({ ...entry, path: `${safeSkillName(graph.name)}/${entry.path}` }))
    : entries;
  const url = URL.createObjectURL(zipEntries(packaged));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeSkillName(graph.name)}-${target}.zip`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function readPackageFile(file: File, folder: "scripts" | "references" | "assets"): Promise<PackageFile> {
  if (file.size > 1_000_000) throw new Error(`${file.name} is over the 1 MB file limit.`);
  if (!file.name || file.name.startsWith(".") || /[\\/]/.test(file.name)) throw new Error("Use a regular file name without slashes or a leading dot.");
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(`Could not read ${file.name}`));
    reader.readAsDataURL(file);
  });
  return { path: `${folder}/${file.name}`, base64: dataUrl.split(",")[1] ?? "", mimeType: file.type || "application/octet-stream" };
}
