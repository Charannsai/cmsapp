/**
 * AI Naming — Generates human-readable names for extracted fields
 */

import { aiJsonCompletion } from "./client";
import { NAMING_PROMPT } from "./prompts";
import type { ParsedField, AIField } from "@/types";

interface NamingResult {
  fields: AIField[];
}

/**
 * Use AI to generate clean field names and labels
 */
export async function nameFields(
  fields: ParsedField[]
): Promise<AIField[]> {
  const fieldSummary = fields.map((f) => ({
    key: f.key,
    type: f.type,
    value:
      typeof f.value === "string" ? f.value.slice(0, 200) : String(f.value),
    component: f.parent_component,
    tag_context: f.ast_node_type,
  }));

  const userPrompt = `
Generate clean, human-readable names for these CMS fields:

${JSON.stringify(fieldSummary, null, 2)}
  `;

  const result = await aiJsonCompletion<NamingResult>(NAMING_PROMPT, userPrompt);
  return result.fields;
}
