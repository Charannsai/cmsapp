/**
 * Schema Generator
 * Converts AI-interpreted content into CMS schema definitions
 */

import type {
  ParsedField,
  AIField,
  SchemaDefinition,
  SchemaField,
  FieldType,
} from "@/types";

interface SectionInput {
  section_name: string;
  label: string;
  display_order: number;
  fields: {
    parsed: ParsedField;
    ai: AIField;
  }[];
}

/**
 * Generate a schema definition from AI-grouped and named fields
 */
export function generateSchema(section: SectionInput): SchemaDefinition {
  const fields: SchemaField[] = section.fields.map(({ parsed, ai }) => {
    const field: SchemaField = {
      key: ai.suggested_key || parsed.key,
      label: ai.label || humanize(parsed.key),
      type: (ai.type || parsed.type) as FieldType,
      required: isLikelyRequired(ai.suggested_key, ai.type),
    };

    // For array fields, try to infer item schema
    if (field.type === "array" && typeof parsed.value === "string") {
      try {
        const items = JSON.parse(parsed.value);
        if (Array.isArray(items) && items.length > 0 && items[0]) {
          field.item_schema = inferArrayItemSchema(items[0]);
        }
      } catch {
        // Not valid JSON, ignore
      }
    }

    return field;
  });

  return { fields };
}

/**
 * Infer schema for array items from a sample item
 */
function inferArrayItemSchema(
  sample: Record<string, unknown>
): SchemaDefinition {
  const fields: SchemaField[] = Object.entries(sample).map(([key, value]) => ({
    key,
    label: humanize(key),
    type: inferFieldType(key, value),
    required: false,
  }));

  return { fields };
}

/**
 * Infer field type from key name and value
 */
function inferFieldType(key: string, value: unknown): FieldType {
  const keyLower = key.toLowerCase();

  // Image indicators
  if (
    keyLower.includes("image") ||
    keyLower.includes("img") ||
    keyLower.includes("icon") ||
    keyLower.includes("avatar") ||
    keyLower.includes("photo") ||
    keyLower.includes("logo")
  ) {
    return "image";
  }

  // Link indicators
  if (
    keyLower.includes("url") ||
    keyLower.includes("href") ||
    keyLower.includes("link")
  ) {
    return "link";
  }

  // Boolean indicators
  if (
    typeof value === "boolean" ||
    keyLower.startsWith("is_") ||
    keyLower.startsWith("has_") ||
    keyLower.includes("enabled") ||
    keyLower.includes("visible")
  ) {
    return "boolean";
  }

  // Number indicators
  if (typeof value === "number") {
    return "number";
  }

  // Long text
  if (typeof value === "string" && value.length > 100) {
    return "textarea";
  }

  // Description fields
  if (
    keyLower.includes("description") ||
    keyLower.includes("body") ||
    keyLower.includes("content") ||
    keyLower.includes("text") ||
    keyLower.includes("paragraph") ||
    keyLower.includes("bio")
  ) {
    return "textarea";
  }

  return "text";
}

/**
 * Determine if a field is likely required
 */
function isLikelyRequired(key: string, type: string): boolean {
  const requiredPatterns = [
    "title",
    "name",
    "heading",
    "label",
    "hero_title",
    "page_title",
  ];

  return requiredPatterns.some((pattern) =>
    key.toLowerCase().includes(pattern)
  );
}

/**
 * Convert snake_case or camelCase to human-readable label
 */
function humanize(str: string): string {
  return str
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}
