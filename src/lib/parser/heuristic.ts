/**
 * Heuristic Grouping & Naming (Non-AI replacement)
 */

import type { ParsedField, AIField } from "@/types";

export interface GroupingResult {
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
 * Deterministically group fields by their parent component
 */
export function groupFieldsHeuristically(
  fields: ParsedField[],
  filePath: string
): GroupingResult {
  // Infer page name from file path
  const segments = filePath.split("/");
  const fileName = segments[segments.length - 1];
  let pageName = fileName.replace(/\.(tsx|jsx|ts|js)$/, "");
  
  if (pageName === "page" || pageName === "index") {
    const parentDir = segments[segments.length - 2];
    pageName = parentDir ? parentDir.charAt(0).toUpperCase() + parentDir.slice(1) : "Home";
  } else {
    pageName = pageName.charAt(0).toUpperCase() + pageName.slice(1);
  }

  // Group by component
  const componentMap = new Map<string, number[]>();
  
  fields.forEach((field, index) => {
    const compName = field.parent_component || "General Content";
    if (!componentMap.has(compName)) {
      componentMap.set(compName, []);
    }
    componentMap.get(compName)!.push(index);
  });

  const sections = Array.from(componentMap.entries()).map(([compName, indices], i) => {
    // Add spaces before capital letters for the label
    const label = compName.replace(/([A-Z])/g, " $1").trim();
    
    return {
      section_name: compName,
      label: label || "Content Section",
      field_indices: indices,
      display_order: i,
    };
  });

  return {
    pages: [
      {
        page_name: pageName,
        sections: sections,
      },
    ],
  };
}

/**
 * Deterministically name fields based on their AST properties
 */
export function nameFieldsHeuristically(
  fields: ParsedField[]
): AIField[] {
  const typeCount = new Map<string, number>();

  return fields.map((field) => {
    // Determine base name from AST tag or type
    let baseLabel = "Text Field";
    let baseKey = "text_field";

    if (field.ast_node_type === "JSXAttribute" || field.ast_node_type === "JSXExpressionAttribute") {
      baseLabel = field.key.charAt(0).toUpperCase() + field.key.slice(1) + " Attribute";
      baseKey = field.key;
    } else if (field.ast_node_type === "MetadataExport") {
      baseLabel = field.key.replace("metadata_", "SEO ").replace(/([A-Z])/g, " $1").trim();
      baseKey = field.key;
    } else if (field.type === "image") {
      baseLabel = "Image Source";
      baseKey = "image";
    } else if (field.type === "link") {
      baseLabel = "Link URL";
      baseKey = "link";
    } else if (field.type === "array") {
      baseLabel = field.key.charAt(0).toUpperCase() + field.key.slice(1) + " List";
      baseKey = field.key;
    } else {
      // Parse out the tag if we stored it in the key during extraction (e.g., h1_text_0)
      const parts = field.key.split("_");
      const tag = parts[0];
      
      if (["h1", "h2", "h3", "h4", "h5", "h6"].includes(tag)) {
        baseLabel = `Heading (${tag.toUpperCase()})`;
        baseKey = `heading_${tag}`;
      } else if (tag === "p") {
        baseLabel = "Paragraph";
        baseKey = "paragraph";
      } else if (tag === "span") {
        baseLabel = "Inline Text";
        baseKey = "text";
      } else if (tag === "button") {
        baseLabel = "Button Text";
        baseKey = "button_text";
      }
    }

    // Handle duplicates to ensure unique keys/labels within a file
    const currentCount = typeCount.get(baseKey) || 0;
    typeCount.set(baseKey, currentCount + 1);

    const suffix = currentCount > 0 ? ` ${currentCount + 1}` : "";
    const keySuffix = currentCount > 0 ? `_${currentCount + 1}` : "";

    return {
      suggested_key: `${baseKey}${keySuffix}`,
      label: `${baseLabel}${suffix}`,
    };
  });
}
