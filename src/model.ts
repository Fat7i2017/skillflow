import type { Edge, Node } from "@xyflow/react";
import { isBlockKind, type BlockKind } from "./blocks";

export type SkillNodeData = {
  title: string;
  content: string;
  kind: BlockKind;
  order: number;
  resource?: string;
  sourceSection?: string;
  sourceHeading?: string;
};

export type SkillNode = Node<SkillNodeData, "skill">;

export type PackageFile = {
  path: string;
  base64: string;
  mimeType: string;
};

export type SkillGraph = {
  version: 2;
  name: string;
  description: string;
  intro: string;
  extraFrontmatter: string;
  nodes: SkillNode[];
  edges: Edge[];
  files?: PackageFile[];
};

export const demoGraph: SkillGraph = {
  version: 2,
  name: "plan-a-workflow",
  description:
    "Plan a repeatable task when the user needs a clear sequence of steps, checks, and a final handoff.",
  intro:
    "Use this skill when a task has several dependent steps and the result needs a clear review.",
  extraFrontmatter: "",
  nodes: [
    {
      id: "step-1",
      type: "skill",
      position: { x: 80, y: 100 },
      data: {
        title: "Understand the request",
        content:
          "Identify the goal, inputs, constraints, and what completion means.",
        kind: "instruction",
        order: 0,
      },
    },
    {
      id: "step-2",
      type: "skill",
      position: { x: 410, y: 100 },
      data: {
        title: "Build the plan",
        content:
          "Break the work into concrete actions. Mark dependencies and decision points.",
        kind: "instruction",
        order: 1,
      },
    },
    {
      id: "step-3",
      type: "skill",
      position: { x: 740, y: 100 },
      data: {
        title: "Verify and hand off",
        content:
          "Check the result against the goal and report what is complete.",
        kind: "instruction",
        order: 2,
      },
    },
  ],
  edges: [
    { id: "edge-1-2", source: "step-1", target: "step-2", type: "smoothstep" },
    { id: "edge-2-3", source: "step-2", target: "step-3", type: "smoothstep" },
  ],
  files: [],
};

export const STORAGE_KEY = "skillflow.graph.v1";

export function validateSkill(graph: SkillGraph): string | null {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(graph.name) || graph.name.length > 64)
    return "Skill name needs lowercase letters, numbers, and hyphens (up to 64 characters).";
  if (!graph.description.trim())
    return "Add a description before exporting SKILL.md.";
  if (!graph.nodes.length && !graph.intro.trim())
    return "Add at least one instruction before exporting SKILL.md.";
  if (graph.nodes.some((node) => !node.data.title.trim()))
    return "Every step needs a title before exporting SKILL.md.";
  const needsResource = graph.nodes.find((node) =>
    ["app", "script", "skill"].includes(node.data.kind) && !node.data.resource?.trim(),
  );
  if (needsResource) return `${needsResource.data.title} needs its app, script path, or skill name.`;
  for (const node of graph.nodes) {
    const incoming = graph.edges.filter((edge) => edge.target === node.id);
    const outgoing = graph.edges.filter((edge) => edge.source === node.id);
    if (node.data.kind === "decision" && (outgoing.length < 2 || outgoing.some((edge) => typeof edge.label !== "string" || !edge.label.trim())))
      return `${node.data.title} needs two or more labeled outgoing arrows.`;
    if (node.data.kind === "parallel" && outgoing.length < 2)
      return `${node.data.title} needs two or more outgoing arrows.`;
    if (node.data.kind === "merge" && incoming.length < 2)
      return `${node.data.title} needs two or more incoming arrows.`;
  }
  if (graph.edges.some((edge) => !graph.nodes.some((node) => node.id === edge.source) || !graph.nodes.some((node) => node.id === edge.target)))
    return "An arrow points to a missing block.";
  return null;
}

export function loadGraph(): SkillGraph {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return demoGraph;
    const value: unknown = JSON.parse(raw);
    const graph = migrateSkillGraph(value);
    if (graph) return graph;
  } catch {
    // An invalid local draft should never prevent the editor from opening.
  }
  return demoGraph;
}

export function isSkillGraph(value: unknown): value is SkillGraph {
  if (!value || typeof value !== "object") return false;
  const graph = value as Partial<SkillGraph>;
  return (
    graph.version === 2 &&
    typeof graph.name === "string" &&
    typeof graph.description === "string" &&
    typeof graph.intro === "string" &&
    typeof graph.extraFrontmatter === "string" &&
    Array.isArray(graph.nodes) &&
    Array.isArray(graph.edges) &&
    graph.nodes.every(
      (node) =>
        typeof node.id === "string" &&
        typeof node.data?.title === "string" &&
        typeof node.data?.content === "string" &&
        typeof node.data?.order === "number" &&
        isBlockKind(node.data?.kind) &&
        (node.data?.resource === undefined || typeof node.data.resource === "string") &&
        (node.data?.sourceSection === undefined || typeof node.data.sourceSection === "string") &&
        (node.data?.sourceHeading === undefined || typeof node.data.sourceHeading === "string"),
    ) &&
    graph.edges.every((edge) => typeof edge.source === "string" && typeof edge.target === "string")
    && (graph.files === undefined || (Array.isArray(graph.files) && graph.files.every((file) => typeof file.path === "string" && typeof file.base64 === "string" && typeof file.mimeType === "string")))
  );
}

export function migrateSkillGraph(value: unknown): SkillGraph | null {
  if (isSkillGraph(value)) return {
    ...value,
    files: value.files ?? [],
    nodes: value.nodes.map((node) => ({ ...node, selected: false, dragging: false })),
  };
  if (!value || typeof value !== "object") return null;
  const legacy = value as Record<string, unknown>;
  if (legacy.version !== 1 || !Array.isArray(legacy.nodes) || !Array.isArray(legacy.edges) ||
      typeof legacy.name !== "string" || typeof legacy.description !== "string" ||
      typeof legacy.intro !== "string" || typeof legacy.extraFrontmatter !== "string" ||
      legacy.nodes.some((node: unknown) => {
        if (!node || typeof node !== "object") return true;
        const item = node as { id?: unknown; data?: Record<string, unknown> };
        return typeof item.id !== "string" || typeof item.data?.title !== "string" ||
          typeof item.data?.content !== "string" || typeof item.data?.order !== "number" ||
          !isBlockKind(item.data?.kind);
      })) return null;
  return {
    ...(legacy as Omit<SkillGraph, "version">),
    version: 2,
    nodes: (legacy.nodes as SkillNode[]).map((node) => ({ ...node, selected: false, dragging: false })),
    files: [],
  };
}
