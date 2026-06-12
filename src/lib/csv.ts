import Papa from "papaparse";

export interface ParsedLead {
  email: string;
  first_name: string;
  company: string;
  custom_fields: Record<string, string>;
}

export interface CsvParseResult {
  valid: ParsedLead[];
  invalid: { row: number; email: string; reason: string }[];
  duplicates: number;
  totalRows: number;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Map common header variants to canonical fields.
const FIELD_ALIASES: Record<string, "email" | "first_name" | "company"> = {
  email: "email",
  "email address": "email",
  "e-mail": "email",
  first_name: "first_name",
  firstname: "first_name",
  "first name": "first_name",
  name: "first_name",
  fname: "first_name",
  company: "company",
  "company name": "company",
  organization: "company",
  org: "company",
};

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim());
}

export function parseLeadsCsv(content: string): CsvParseResult {
  const parsed = Papa.parse<Record<string, string>>(content, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  const valid: ParsedLead[] = [];
  const invalid: CsvParseResult["invalid"] = [];
  const seen = new Set<string>();
  let duplicates = 0;

  const rows = parsed.data ?? [];
  rows.forEach((raw, i) => {
    const canonical: Record<string, string> = {};
    const custom: Record<string, string> = {};

    for (const [key, value] of Object.entries(raw)) {
      const lower = key.toLowerCase().trim();
      const mapped = FIELD_ALIASES[lower];
      if (mapped) {
        canonical[mapped] = (value ?? "").toString().trim();
      } else if (key) {
        const v = (value ?? "").toString().trim();
        if (v) custom[key.trim()] = v;
      }
    }

    const email = (canonical.email ?? "").toLowerCase();
    if (!email) {
      invalid.push({ row: i + 2, email: "", reason: "Missing email" });
      return;
    }
    if (!isValidEmail(email)) {
      invalid.push({ row: i + 2, email, reason: "Invalid email format" });
      return;
    }
    if (seen.has(email)) {
      duplicates += 1;
      return;
    }
    seen.add(email);

    valid.push({
      email,
      first_name: canonical.first_name ?? "",
      company: canonical.company ?? "",
      custom_fields: custom,
    });
  });

  return { valid, invalid, duplicates, totalRows: rows.length };
}
