import type { Lead } from "@/lib/types";

/**
 * Render placeholders like {{first_name}}, {{company}}, {{ai_opener}} and any
 * custom field key. Unknown placeholders are replaced with an empty string.
 */
export function renderTemplate(
  template: string,
  lead: Pick<Lead, "email" | "first_name" | "company" | "custom_fields" | "ai_opener">
): string {
  const values: Record<string, string> = {
    email: lead.email ?? "",
    first_name: lead.first_name ?? "",
    company: lead.company ?? "",
    ai_opener: lead.ai_opener ?? "",
    ...Object.fromEntries(
      Object.entries(lead.custom_fields ?? {}).map(([k, v]) => [k, String(v ?? "")])
    ),
  };

  return template.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_match, key: string) => {
    const normalized = key.toLowerCase();
    if (normalized in values) return values[normalized];
    if (key in values) return values[key];
    return "";
  });
}

/** Return the list of placeholder tokens used in a template. */
export function extractPlaceholders(template: string): string[] {
  const set = new Set<string>();
  const re = /\{\{\s*([\w.]+)\s*\}\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(template)) !== null) set.add(m[1]);
  return Array.from(set);
}
