import type { SkillGraph, SkillNode } from "./model";
import { createId } from "./ids";
import { blocks, type BlockKind } from "./blocks";
import { titleFromContent } from "./titles";

const flowStart = "<!-- skillflow:flow:start -->";
const flowEnd = "<!-- skillflow:flow:end -->";

function parseHeading(heading: string): { title: string; kind: BlockKind } {
  const match = blocks.find((block) => heading.toLowerCase().startsWith(`${block.label.toLowerCase()}: `));
  return match
    ? { title: heading.slice(match.label.length + 2).trim(), kind: match.kind }
    : { title: heading, kind: "instruction" };
}

function parseScalar(value: string): string {
  const trimmed = value.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    try {
      return JSON.parse(trimmed) as string;
    } catch {
      return trimmed.slice(1, -1);
    }
  }
  if (trimmed.startsWith("'") && trimmed.endsWith("'"))
    return trimmed.slice(1, -1).replace(/''/g, "'");
  return trimmed;
}

function splitListSteps(section: { title: string; content: string; kind: BlockKind; resource?: string }) {
  if (section.kind !== "instruction") return [section];
  const numbered = /^\d+\.\s+.+$/gm;
  const checklist = /^-\s+.+$/gm;
  const isNumbered = numbered.test(section.content);
  const isChecklist = !isNumbered && /(?:rules|scope|trigger|steps|instructions|procedure|workflow|checklist)/i.test(section.title);
  const matches = isNumbered
    ? [...section.content.matchAll(/^\d+\.\s+.+$/gm)]
    : isChecklist
      ? [...section.content.matchAll(checklist)]
      : [];
  if (matches.length < 2 || section.content.slice(0, matches[0].index).trim()) return [section];
  return matches.map((match, index) => {
    const content = section.content.slice(match.index!, matches[index + 1]?.index ?? section.content.length).trim();
    const title = titleFromContent(content, section.title);
    return { title, content, kind: "instruction" as const, sourceSection: section.title };
  });
}

export function importSkillMarkdown(markdown: string): SkillGraph {
  const normalized = markdown.replace(/\r\n/g, "\n");
  const match = normalized.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
  if (!match)
    throw new Error("This file needs YAML frontmatter between two --- lines.");

  const frontmatter = match[1];
  const nameLine = frontmatter.match(/^name:\s*(.+)$/m);
  const descriptionLine = frontmatter.match(/^description:\s*(.+)$/m);
  if (!nameLine || !descriptionLine)
    throw new Error("The frontmatter needs name and description fields.");
  const name = parseScalar(nameLine[1]);
  const description = parseScalar(descriptionLine[1]);
  if (!name || !description)
    throw new Error("Name and description cannot be empty.");
  const extraFrontmatter = frontmatter
    .split("\n")
    .filter((line) => !/^(name|description):\s*/.test(line))
    .join("\n")
    .trim();

  const body = normalized.slice(match[0].length).replace(new RegExp(`${flowStart}[\\s\\S]*?${flowEnd}`, "g"), "").trim();
  const headings = [...body.matchAll(/^## (.+)$/gm)];
  const intro = headings.length ? body.slice(0, headings[0].index).trim() : "";
  const sections = headings.length
    ? headings.map((heading, index) => {
        const parsed = parseHeading(heading[1].trim());
        const rawContent = body.slice(heading.index! + heading[0].length, headings[index + 1]?.index ?? body.length).trim();
        const resourceMatch = ["app", "script", "skill"].includes(parsed.kind)
          ? rawContent.match(/^\*\*(?:App|Script|Skill):\*\* ([^\n]+)(?:\n\n|$)/)
          : null;
        return {
          ...parsed,
          content: resourceMatch ? rawContent.slice(resourceMatch[0].length).trim() : rawContent,
          ...(parsed.kind === "instruction" ? { sourceHeading: heading[1].trim() } : {}),
          ...(resourceMatch ? { resource: resourceMatch[1].trim() } : {}),
        };
      }).flatMap(splitListSteps)
    : [{ title: "Instructions", content: body, kind: "instruction" as const }];
  const nodes: SkillNode[] = sections.map((section, order) => ({
    id: createId(),
    type: "skill",
    position: {
      x: 80 + (order % 3) * 330,
      y: 100 + Math.floor(order / 3) * 210,
    },
    data: { ...section, order },
  }));
  const edges = nodes.slice(1).map((node, index) => ({
    id: createId(),
    source: nodes[index].id,
    target: node.id,
    type: "smoothstep",
  }));
  return {
    version: 2,
    name,
    description,
    intro,
    extraFrontmatter,
    nodes,
    edges,
  };
}

export function exportSkillMarkdown(graph: SkillGraph): string {
  const ordered = [...graph.nodes].sort((a, b) => a.data.order - b.data.order);
  const trigger = ordered.find((node) => node.data.kind === "trigger");
  const description = trigger?.data.content.trim().replace(/\s+/g, " ") || graph.description;
  const metadata = [
    "---",
    `name: ${JSON.stringify(graph.name)}`,
    `description: ${JSON.stringify(description)}`,
    ...(graph.extraFrontmatter ? [graph.extraFrontmatter] : []),
    "---",
  ].join("\n");
  const sections: string[] = [];
  let activeSourceSection = "";
  let sourceStepNumber = 0;
  for (const node of ordered) {
    if (node.data.sourceSection) {
      const sourceSection = node.data.sourceSection.trim();
      const content = node.data.content.trim();
      if (sourceSection !== activeSourceSection) {
        sections.push(`## ${sourceSection}\n\n${content.replace(/^\d+\./, "1.")}`);
        activeSourceSection = sourceSection;
        sourceStepNumber = 1;
      } else {
        sourceStepNumber += 1;
        sections[sections.length - 1] += `\n${content.replace(/^\d+\./, `${sourceStepNumber}.`)}`;
      }
      continue;
    }
    activeSourceSection = "";
    sourceStepNumber = 0;
    const block = blocks.find((item) => item.kind === node.data.kind)!;
    const heading = node.data.kind === "instruction" ? (node.data.sourceHeading ?? node.data.title).trim() : `${block.label}: ${node.data.title.trim()}`;
    const resource = node.data.resource?.trim();
    const resourceLine = resource ? `**${node.data.kind === "app" ? "App" : node.data.kind === "script" ? "Script" : "Skill"}:** ${resource}\n\n` : "";
    sections.push(`## ${heading}\n\n${resourceLine}${node.data.content.trim()}`);
  }
  const hasFlow = graph.edges.length > 0 && (
    ordered.some((node) => ["decision", "parallel", "merge"].includes(node.data.kind)) ||
    graph.edges.some((edge) => typeof edge.label === "string" && edge.label.trim()) ||
    graph.edges.length !== Math.max(ordered.length - 1, 0) ||
    graph.edges.some((edge, index) => edge.source !== ordered[index]?.id || edge.target !== ordered[index + 1]?.id)
  );
  if (hasFlow) {
    const titles = new Map(ordered.map((node) => [node.id, node.data.title]));
    const lines = graph.edges.map((edge) => `- ${titles.get(edge.source) ?? edge.source} → ${titles.get(edge.target) ?? edge.target}${typeof edge.label === "string" && edge.label.trim() ? ` when **${edge.label.trim()}**` : ""}`);
    sections.push(`${flowStart}\n## Flow connections\n\nFollow these connections when the workflow branches or joins:\n\n${lines.join("\n")}\n${flowEnd}`);
  }
  return (
    [metadata, graph.intro.trim(), ...sections]
      .filter((part) => part !== "")
      .join("\n\n") + "\n"
  );
}

export function downloadText(
  filename: string,
  contents: string,
  type: string,
): void {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
