import Anthropic from "@anthropic-ai/sdk";
import { env } from "@/lib/env";
import type { Lead } from "@/lib/types";

export const PERSONALIZATION_MODEL = "claude-sonnet-4-5";

/**
 * Generate a 1-2 sentence personalised opener for a lead based on their
 * company / role / custom field data. Falls back to a generic line if no API
 * key is configured so the pipeline never hard-fails.
 */
export async function generateOpener(
  lead: Pick<Lead, "first_name" | "company" | "custom_fields">,
  context?: string
): Promise<string> {
  if (!env.anthropicApiKey) {
    const company = lead.company ? ` at ${lead.company}` : "";
    return `I came across your work${company} and wanted to reach out.`;
  }

  const client = new Anthropic({ apiKey: env.anthropicApiKey });

  const facts = [
    lead.first_name && `Name: ${lead.first_name}`,
    lead.company && `Company: ${lead.company}`,
    ...Object.entries(lead.custom_fields ?? {}).map(([k, v]) => `${k}: ${v}`),
  ]
    .filter(Boolean)
    .join("\n");

  const prompt = `You are writing the personalised opening line of a cold email.
Write ONE to TWO short sentences (max ~40 words), specific to this lead, that feels human and researched — not salesy. Do not greet ("Hi ...") and do not pitch a product. Just an observation or compliment that creates a natural hook.

Lead info:
${facts || "(limited info available)"}
${context ? `\nCampaign context: ${context}` : ""}

Return only the opener text, nothing else.`;

  const message = await client.messages.create({
    model: PERSONALIZATION_MODEL,
    max_tokens: 150,
    messages: [{ role: "user", content: prompt }],
  });

  const text = message.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join(" ")
    .trim();

  return text || `I came across ${lead.company || "your work"} and wanted to reach out.`;
}
