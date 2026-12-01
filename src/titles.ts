export function titleFromContent(content: string, fallback: string): string {
  const firstLine = content.trim().split("\n").find((line) => line.trim()) ?? "";
  const clean = firstLine
    .replace(/^\s*(?:\d+[.)]|[-*+]|#{1,6})\s+/, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\[\[app:[^\]]+\]\]/g, "")
    .replace(/[*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!clean) return fallback;
  const firstClause = clean.split(/\s*\(|(?<=[.!?])\s+|;\s+/)[0];
  const words = firstClause.split(" ");
  const title = words.slice(0, 8).join(" ").replace(/[.,;:!?]+$/, "");
  return title || fallback;
}

export function previewFromContent(content: string, title: string, fallback: string): string {
  const plain = content
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("|"))
    .join(" ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\[\[app:[^\]]+\]\]/g, "")
    .replace(/(?:^|\s)(?:\d+[.)]|[-*+])\s+/g, " ")
    .replace(/[*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!plain) return fallback;
  if (title && plain.toLowerCase().startsWith(title.toLowerCase())) {
    return plain.slice(title.length).replace(/^[\s:.,;!?-]+/, "").trim() || plain;
  }
  return plain;
}
