/**
 * AI Grouping — Groups extracted fields into logical page sections
 */

import { aiJsonCompletion } from "./client";
import { GROUPING_PROMPT } from "./prompts";
import type { ParsedField } from "@/types";

interface GroupingResult {
  pages: {
    page_name: string;
    sections: {
      section_name: string;
      label: string;
      field_indices: number[];
      display_order: number;
    }[];
  }[];
}

/**
 * Use AI to group raw extracted fields into logical sections
 */
export async function groupFields(
  fields: ParsedField[],
  filePath: string
): Promise<GroupingResult> {
  const fieldSummary = fields.map((f, i) => ({
    index: i,
    key: f.key,
    type: f.type,
    value:
      typeof f.value === "string" ? f.value.slice(0, 100) : String(f.value),
    line: f.line_number,
    component: f.parent_component,
  }));

  const userPrompt = `
File: ${filePath}
Component: ${fields[0]?.parent_component || "Unknown"}

Extracted fields:
${JSON.stringify(fieldSummary, null, 2)}

Group these fields into logical page sections for a CMS.
  `;

  return aiJsonCompletion<GroupingResult>(GROUPING_PROMPT, userPrompt);
}
