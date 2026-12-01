export type Integration = { id: string; label: string; icon: string };

// Editor suggestions only. Availability and authorization are checked by the host app.
export const integrations: Integration[] = [
  { id: "figma", label: "Figma", icon: "design_services" },
  { id: "github", label: "GitHub", icon: "code" },
  { id: "google-drive", label: "Google Drive", icon: "folder" },
  { id: "notion", label: "Notion", icon: "note" },
  { id: "canva", label: "Canva", icon: "palette" },
  { id: "gmail", label: "Gmail", icon: "mail" },
  { id: "calendar", label: "Calendar", icon: "calendar_month" },
  { id: "browser", label: "Browser", icon: "language" },
];

export function integrationTags(text: string): Integration[] {
  const ids = new Set(
    [...text.matchAll(/\[\[app:([a-z-]+)\]\]/g)].map((match) => match[1]),
  );
  return integrations.filter((integration) => ids.has(integration.id));
}
