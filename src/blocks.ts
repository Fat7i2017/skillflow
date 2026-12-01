export const blockGroups = ["Write", "Resources", "Flow"] as const;

export const blocks = [
  { kind: "instruction", label: "Instruction", icon: "notes", group: "Write", hint: "Tell the agent what to do", placeholder: "Write the action the agent should take. Type / to tag an app." },
  { kind: "trigger", label: "Trigger", icon: "target", group: "Write", hint: "When this skill should run", placeholder: "Describe the requests that should activate this skill." },
  { kind: "input", label: "Input", icon: "input", group: "Write", hint: "What the agent needs", placeholder: "List required files, links, values, or context." },
  { kind: "check", label: "Check", icon: "fact_check", group: "Write", hint: "How to verify the work", placeholder: "Describe what to check and what counts as success." },
  { kind: "output", label: "Output", icon: "output", group: "Write", hint: "What to deliver", placeholder: "Describe the finished artifact and handoff." },
  { kind: "reference", label: "Reference", icon: "description", group: "Resources", hint: "Guidance to consult", placeholder: "Link or describe the reference material." },
  { kind: "app", label: "App / tool", icon: "extension", group: "Resources", hint: "Use a named integration", placeholder: "Describe what to do with this app. Type / for an app tag." },
  { kind: "script", label: "Script", icon: "terminal", group: "Resources", hint: "Run a packaged script", placeholder: "Describe when and how to run the script." },
  { kind: "skill", label: "Reusable skill", icon: "account_tree", group: "Resources", hint: "Call another skill", placeholder: "Describe when the referenced skill should be used." },
  { kind: "decision", label: "Decision", icon: "alt_route", group: "Flow", hint: "Branch by a condition", placeholder: "State the question or condition. Label each outgoing arrow." },
  { kind: "parallel", label: "Parallel", icon: "call_split", group: "Flow", hint: "Start independent paths", placeholder: "Describe which tasks may run independently." },
  { kind: "merge", label: "Merge", icon: "call_merge", group: "Flow", hint: "Join multiple paths", placeholder: "Describe what must be finished before continuing." },
] as const;

export type BlockKind = (typeof blocks)[number]["kind"];
export const blockByKind = Object.fromEntries(blocks.map((block) => [block.kind, block])) as Record<BlockKind, (typeof blocks)[number]>;
export function isBlockKind(value: unknown): value is BlockKind {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(blockByKind, value);
}

export function resourceLabel(kind: BlockKind): string | null {
  if (kind === "app") return "APP / INTEGRATION";
  if (kind === "script") return "SCRIPT PATH";
  if (kind === "skill") return "SKILL NAME";
  return null;
}
