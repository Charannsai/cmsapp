/**
 * Source Patcher
 * Locates and patches content values in source files using AST coordinates
 */

import { safeParseSource } from "../parser/parser";
import _traverse from "@babel/traverse";
import * as t from "@babel/types";

const traverse =
  typeof _traverse === "function"
    ? _traverse
    : (_traverse as unknown as { default: typeof _traverse }).default;

interface PatchLocation {
  line: number;
  column: number;
  endLine: number;
  endColumn: number;
}

export interface PatchOperation {
  fieldKey: string;
  newValue: string;
  location: PatchLocation;
  astNodeType?: string;
}

/**
 * Apply a patch operation to source code
 */
export function applyPatch(
  source: string,
  patch: PatchOperation
): string {
  const lines = source.split("\n");
  const { line, column, endLine, endColumn } = patch.location;
  
  // Babel line numbers are 1-indexed, columns are 0-indexed
  const startLineIdx = line - 1;
  const endLineIdx = endLine - 1;

  if (startLineIdx < 0 || startLineIdx >= lines.length) return source;

  // Prepare the replacement string
  // If it was a StringLiteral, we need to ensure it's quoted if the newValue isn't already
  let replacement = patch.newValue;
  
  // Simple heuristic: if we are replacing a range that likely had quotes, and newValue doesn't, add them
  // BUT a better way is to check the astNodeType if provided
  if (patch.astNodeType === "StringLiteral" || patch.astNodeType === "JSXAttribute") {
     // If it's a JSX attribute value and doesn't start with {, it might need quotes
     // Actually, let's just trust the newValue from the CMS which should be the raw content
     // However, for StringLiterals in JS, they MUST be quoted.
     // In our case, the CMS sends the *content* of the string.
     if (!replacement.startsWith('"') && !replacement.startsWith("'")) {
       replacement = `"${replacement.replace(/"/g, '\\"')}"`;
     }
  } else if (patch.astNodeType === "JSXText") {
    // JSXText doesn't need quotes
    replacement = patch.newValue;
  } else if (patch.astNodeType === "array" || patch.astNodeType === "VariableDeclarator") {
    // For arrays, we expect a JSON string which we can convert back to JS-like object
    try {
      const parsed = JSON.parse(patch.newValue);
      replacement = JSON.stringify(parsed, null, 2);
      // Note: JSON.stringify is almost valid JS for object literals/arrays
    } catch {
      replacement = patch.newValue;
    }
  }

  if (startLineIdx === endLineIdx) {
    const targetLine = lines[startLineIdx];
    const before = targetLine.substring(0, column);
    const after = targetLine.substring(endColumn);
    lines[startLineIdx] = before + replacement + after;
  } else {
    // Multi-line replacement
    const firstLine = lines[startLineIdx].substring(0, column);
    const lastLine = lines[endLineIdx].substring(endColumn);
    
    // Remove lines between start and end
    lines.splice(startLineIdx, endLineIdx - startLineIdx + 1, firstLine + replacement + lastLine);
  }

  return lines.join("\n");
}

/**
 * Apply multiple patches to source code
 */
export function applyPatches(
  source: string,
  patches: PatchOperation[]
): string {
  // Sort by line number descending so that replacements at the end of the file 
  // don't invalidate coordinates at the beginning
  const sorted = [...patches].sort((a, b) => {
    if (b.location.line !== a.location.line) {
      return b.location.line - a.location.line;
    }
    return b.location.column - a.location.column;
  });

  let result = source;
  for (const patch of sorted) {
    result = applyPatch(result, patch);
  }

  return result;
}
