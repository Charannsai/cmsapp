/**
 * AST Parser
 * Parses JSX/TSX files using Babel to extract content
 */

import { parse } from "@babel/parser";
import type { ParseResult, ParserOptions } from "@babel/parser";
import type { File } from "@babel/types";

const PARSER_OPTIONS: ParserOptions = {
  sourceType: "module",
  plugins: [
    "jsx",
    "typescript",
    "decorators",
    "classProperties",
    "optionalChaining",
    "nullishCoalescingOperator",
    "dynamicImport",
    "objectRestSpread",
  ],
  errorRecovery: true,
};

/**
 * Parse a JSX/TSX source file into an AST
 */
export function parseSource(source: string): ParseResult<File> {
  return parse(source, PARSER_OPTIONS);
}

/**
 * Safely parse a source file, returning null on failure
 */
export function safeParseSource(
  source: string
): ParseResult<File> | null {
  try {
    return parseSource(source);
  } catch (error) {
    console.error("Failed to parse source:", error);
    return null;
  }
}
