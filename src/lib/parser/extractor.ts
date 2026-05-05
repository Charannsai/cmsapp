/**
 * Content Extractor
 * Traverses AST to find content-bearing nodes:
 *   - Static strings (JSX text, string attributes)
 *   - Arrays (JSX expression arrays)
 *   - Images (src attributes on img/Image)
 *   - Links (href attributes)
 *   - SEO metadata (title, meta tags, Next.js metadata export)
 */

import _traverse from "@babel/traverse";
import * as t from "@babel/types";
import type { ParseResult } from "@babel/parser";
import type { File } from "@babel/types";
import type { ParsedField, FieldType } from "@/types";

// Handle both ESM and CJS imports of @babel/traverse
const traverse =
  typeof _traverse === "function"
    ? _traverse
    : (_traverse as unknown as { default: typeof _traverse }).default;

interface ExtractionResult {
  component_name: string;
  fields: ParsedField[];
}

/**
 * Extract all content fields from a parsed AST
 */
export function extractContent(
  ast: ParseResult<File>,
  filePath: string
): ExtractionResult {
  const fields: ParsedField[] = [];
  let componentName = inferComponentName(filePath);

  traverse(ast, {
    // Detect default export component name
    ExportDefaultDeclaration(path) {
      const decl = path.node.declaration;
      if (t.isFunctionDeclaration(decl) && decl.id) {
        componentName = decl.id.name;
      } else if (t.isIdentifier(decl)) {
        componentName = decl.name;
      }
    },

    // Extract JSX text content: <h1>Hello World</h1>
    JSXText(path) {
      const text = path.node.value.trim();
      if (text && text.length > 1 && !isCodeArtifact(text)) {
        const parentElement = findParentJSXElement(path);
        const tagName = getJSXElementName(parentElement);

        fields.push({
          key: generateFieldKey(tagName, text, fields.length),
          value: text,
          type: inferTypeFromTag(tagName),
          line_number: path.node.loc?.start.line ?? 0,
          column_number: path.node.loc?.start.column ?? 0,
          end_line: path.node.loc?.end.line ?? 0,
          end_column: path.node.loc?.end.column ?? 0,
          ast_node_type: "JSXText",
          parent_component: componentName,
        });
      }
    },

    // Extract string attributes: title="Hello"
    JSXAttribute(path) {
      const name = path.node.name;
      if (!t.isJSXIdentifier(name)) return;

      const attrName = name.name;
      const value = path.node.value;

      // String literal attributes
      if (t.isStringLiteral(value)) {
        const fieldInfo = classifyAttribute(attrName, value.value);
        if (fieldInfo) {
          fields.push({
            key: attrName,
            value: value.value,
            type: fieldInfo.type,
            line_number: path.node.loc?.start.line ?? 0,
            column_number: path.node.loc?.start.column ?? 0,
            end_line: path.node.loc?.end.line ?? 0,
            end_column: path.node.loc?.end.column ?? 0,
            ast_node_type: "JSXAttribute",
            parent_component: componentName,
          });
        }
      }

      // JSX Expression attributes: title={"Hello"}
      if (
        t.isJSXExpressionContainer(value) &&
        t.isStringLiteral(value.expression)
      ) {
        const fieldInfo = classifyAttribute(attrName, value.expression.value);
        if (fieldInfo) {
          fields.push({
            key: attrName,
            value: value.expression.value,
            type: fieldInfo.type,
            line_number: path.node.loc?.start.line ?? 0,
            column_number: path.node.loc?.start.column ?? 0,
            end_line: path.node.loc?.end.line ?? 0,
            end_column: path.node.loc?.end.column ?? 0,
            ast_node_type: "JSXExpressionAttribute",
            parent_component: componentName,
          });
        }
      }
    },

    // Extract arrays: features={[{title: "...", ...}, ...]}
    JSXExpressionContainer(path) {
      const expr = path.node.expression;

      if (t.isArrayExpression(expr) && expr.elements.length > 0) {
        const parentAttr = path.parent;
        let arrayName = "items";

        if (t.isJSXAttribute(parentAttr) && t.isJSXIdentifier(parentAttr.name)) {
          arrayName = parentAttr.name.name;
        }

        fields.push({
          key: arrayName,
          value: expr.elements.length.toString(),
          type: "array",
          line_number: path.node.loc?.start.line ?? 0,
          column_number: path.node.loc?.start.column ?? 0,
          end_line: path.node.loc?.end.line ?? 0,
          end_column: path.node.loc?.end.column ?? 0,
          ast_node_type: "ArrayExpression",
          parent_component: componentName,
        });
      }
    },

    // Detect variable declarations with arrays/objects
    VariableDeclarator(path) {
      if (!t.isIdentifier(path.node.id)) return;
      const varName = path.node.id.name;
      const init = path.node.init;

      // Array of objects (common pattern for features, team members, etc.)
      if (t.isArrayExpression(init) && init.elements.length > 0) {
        const firstEl = init.elements[0];
        if (t.isObjectExpression(firstEl)) {
          fields.push({
            key: varName,
            value: JSON.stringify(
              init.elements.map((el) => {
                if (t.isObjectExpression(el)) {
                  return extractObjectProperties(el);
                }
                return null;
              })
            ),
            type: "array",
            line_number: path.node.loc?.start.line ?? 0,
            column_number: path.node.loc?.start.column ?? 0,
            end_line: path.node.loc?.end.line ?? 0,
            end_column: path.node.loc?.end.column ?? 0,
            ast_node_type: "VariableDeclarator_Array",
            parent_component: componentName,
          });
        }
      }
    },

    // Detect Next.js metadata export
    ExportNamedDeclaration(path) {
      const decl = path.node.declaration;
      if (
        t.isVariableDeclaration(decl) &&
        decl.declarations.length > 0
      ) {
        const declarator = decl.declarations[0];
        if (
          t.isIdentifier(declarator.id) &&
          declarator.id.name === "metadata" &&
          t.isObjectExpression(declarator.init)
        ) {
          const props = extractObjectProperties(declarator.init);
          Object.entries(props).forEach(([key, value]) => {
            if (typeof value === "string") {
              fields.push({
                key: `metadata_${key}`,
                value,
                type: "string",
                line_number: declarator.loc?.start.line ?? 0,
                column_number: declarator.loc?.start.column ?? 0,
                end_line: declarator.loc?.end.line ?? 0,
                end_column: declarator.loc?.end.column ?? 0,
                ast_node_type: "MetadataExport",
                parent_component: componentName,
              });
            }
          });
        }
      }
    },
  });

  return { component_name: componentName, fields };
}

// --- Helper Functions ---

function inferComponentName(filePath: string): string {
  const segments = filePath.split("/");
  const fileName = segments[segments.length - 1];
  const name = fileName.replace(/\.(tsx|jsx|ts|js)$/, "");

  if (name === "page" || name === "index") {
    // Use parent directory name for page files
    const parentDir = segments[segments.length - 2];
    return parentDir
      ? parentDir.charAt(0).toUpperCase() + parentDir.slice(1) + "Page"
      : "Page";
  }

  return name.charAt(0).toUpperCase() + name.slice(1);
}

function isCodeArtifact(text: string): boolean {
  // Filter out things that aren't content
  return (
    text.startsWith("{") ||
    text.startsWith("/*") ||
    text.startsWith("//") ||
    text === "." ||
    text === "," ||
    /^[\s\n\r]+$/.test(text)
  );
}

function findParentJSXElement(
  path: { parentPath: { node: unknown; parentPath: unknown } | null }
): t.JSXElement | null {
  let current = path.parentPath;
  while (current) {
    if (t.isJSXElement(current.node)) {
      return current.node;
    }
    current = (current as { parentPath: typeof current }).parentPath;
  }
  return null;
}

function getJSXElementName(element: t.JSXElement | null): string {
  if (!element) return "unknown";
  const opening = element.openingElement;
  if (t.isJSXIdentifier(opening.name)) {
    return opening.name.name;
  }
  return "unknown";
}

function inferTypeFromTag(tagName: string): FieldType {
  const tagLower = tagName.toLowerCase();
  if (["h1", "h2", "h3", "h4", "h5", "h6"].includes(tagLower)) return "string";
  if (tagLower === "p" || tagLower === "span") return "text";
  if (tagLower === "a" || tagLower === "link") return "link";
  if (tagLower === "img" || tagLower === "image") return "image";
  if (tagLower === "button") return "string";
  return "text";
}

function classifyAttribute(
  name: string,
  value: string
): { type: FieldType } | null {
  const nameLower = name.toLowerCase();

  // Skip non-content attributes
  const skipAttributes = [
    "className",
    "class",
    "style",
    "key",
    "id",
    "ref",
    "onClick",
    "onChange",
    "onSubmit",
    "type",
    "name",
    "htmlFor",
    "role",
    "aria-label",
    "aria-describedby",
    "data-testid",
    "tabIndex",
  ];

  if (skipAttributes.includes(name)) return null;

  // Image sources
  if (nameLower === "src" || nameLower === "srcset") {
    if (
      value.match(/\.(png|jpg|jpeg|gif|svg|webp|avif|ico)/i) ||
      value.startsWith("/") ||
      value.startsWith("http")
    ) {
      return { type: "image" };
    }
  }

  // Links
  if (nameLower === "href") {
    return { type: "link" };
  }

  // Alt text
  if (nameLower === "alt") {
    return { type: "string" };
  }

  // Title/content attributes
  if (
    nameLower === "title" ||
    nameLower === "label" ||
    nameLower === "placeholder" ||
    nameLower === "description"
  ) {
    return { type: "string" };
  }

  // String content if long enough to be content
  if (value.length > 3 && !value.startsWith("/") && !value.startsWith("#")) {
    return { type: "string" };
  }

  return null;
}

function generateFieldKey(
  tagName: string,
  text: string,
  index: number
): string {
  const prefix = tagName !== "unknown" ? tagName.toLowerCase() : "text";
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .slice(0, 30);
  return `${prefix}_${slug}_${index}`;
}

function extractObjectProperties(
  obj: t.ObjectExpression
): Record<string, string | number | boolean | null> {
  const result: Record<string, string | number | boolean | null> = {};

  obj.properties.forEach((prop) => {
    if (
      t.isObjectProperty(prop) &&
      (t.isIdentifier(prop.key) || t.isStringLiteral(prop.key))
    ) {
      const key = t.isIdentifier(prop.key) ? prop.key.name : prop.key.value;

      if (t.isStringLiteral(prop.value)) {
        result[key] = prop.value.value;
      } else if (t.isNumericLiteral(prop.value)) {
        result[key] = prop.value.value;
      } else if (t.isBooleanLiteral(prop.value)) {
        result[key] = prop.value.value;
      } else {
        result[key] = null;
      }
    }
  });

  return result;
}
