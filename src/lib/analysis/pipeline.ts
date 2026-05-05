/**
 * Analyze Pipeline — Orchestrates the full repo analysis
 * 
 * Flow:
 * 1. Get repo tree from GitHub
 * 2. Detect framework
 * 3. Filter page/component files
 * 4. Parse each file with Babel AST
 * 5. Extract content fields
 * 6. AI grouping into sections
 * 7. AI naming for human-readable labels
 * 8. Generate CMS schema
 * 9. Save everything to Supabase
 */

import { getRepoTree, getFileContent, getPackageJson } from "@/lib/github/api";
import { detectFramework } from "@/lib/parser/framework-detector";
import { parseSource } from "@/lib/parser/parser";
import { extractContent } from "@/lib/parser/extractor";
import { groupFieldsHeuristically, nameFieldsHeuristically } from "@/lib/parser/heuristic";
import { generateSchema } from "@/lib/schema/generator";
import type { ParsedField } from "@/types";

export interface AnalysisProgress {
  step: string;
  progress: number;
  detail?: string;
}

export interface AnalysisResult {
  framework: string;
  pages_analyzed: number;
  total_sections: number;
  total_fields: number;
  schemas: SchemaOutput[];
}

export interface SchemaOutput {
  page_name: string;
  section_name: string;
  display_order: number;
  schema_json: {
    fields: {
      key: string;
      label: string;
      type: string;
      required: boolean;
      default_value?: string;
      item_schema?: { fields: { key: string; label: string; type: string; required: boolean }[] };
    }[];
  };
  source_mappings: {
    field_key: string;
    file_path: string;
    line_number: number;
    column_number: number;
    end_line: number;
    end_column: number;
    raw_value: string;
    ast_node_type: string;
    parent_component: string;
  }[];
}

// File extensions we analyze
const ANALYZABLE_EXTENSIONS = /\.(tsx|jsx|ts|js)$/;

// Directories to skip
const SKIP_DIRS = [
  "node_modules",
  ".next",
  ".git",
  "dist",
  "build",
  "__tests__",
  "__mocks__",
  "test",
  "tests",
  "public",
  ".github",
];

// Files to skip
const SKIP_FILES = [
  "layout.tsx",
  "layout.jsx",
  "loading.tsx",
  "loading.jsx",
  "error.tsx",
  "error.jsx",
  "not-found.tsx",
  "not-found.jsx",
  "middleware.ts",
  "middleware.js",
  "next.config",
  "tailwind.config",
  "postcss.config",
  "tsconfig",
  "jest.config",
  "vitest.config",
];

function isAnalyzableFile(path: string): boolean {
  if (!ANALYZABLE_EXTENSIONS.test(path)) return false;
  if (SKIP_DIRS.some((dir) => path.includes(`${dir}/`))) return false;
  if (SKIP_FILES.some((skip) => path.includes(skip))) return false;
  // Focus on page files and components that are likely content-bearing
  const isPage = path.includes("page.") || path.includes("index.");
  const isComponent = path.includes("components/") || path.includes("sections/");
  const isSrcApp = path.includes("src/app/") || path.includes("src/pages/") || path.includes("pages/");
  return isPage || isComponent || isSrcApp;
}

/**
 * Run the full analysis pipeline on a repository
 */
export async function analyzeRepository(
  githubToken: string,
  owner: string,
  repo: string,
  branch: string = "main",
  onProgress?: (p: AnalysisProgress) => void
): Promise<AnalysisResult> {
  const progress = (step: string, pct: number, detail?: string) => {
    onProgress?.({ step, progress: pct, detail });
  };

  // Step 1: Get repo tree
  progress("Scanning repository", 5, "Fetching file tree...");
  const tree = await getRepoTree(githubToken, owner, repo, branch);
  const analyzableFiles = tree.filter((item) => item.type === "blob" && isAnalyzableFile(item.path));

  if (analyzableFiles.length === 0) {
    throw new Error("No analyzable page or component files found in this repository.");
  }

  // Step 2: Detect framework
  progress("Detecting framework", 15, "Reading package.json...");
  const packageJson = await getPackageJson(githubToken, owner, repo, branch);
  const framework = detectFramework(packageJson || {});

  // Step 3: Parse each file and extract content
  progress("Parsing source files", 25, `Found ${analyzableFiles.length} files to analyze...`);
  const allExtractions: { filePath: string; fields: ParsedField[]; componentName: string }[] = [];

  for (let i = 0; i < analyzableFiles.length; i++) {
    const file = analyzableFiles[i];
    progress(
      "Parsing source files",
      25 + Math.floor((i / analyzableFiles.length) * 25),
      `Parsing ${file.path}...`
    );

    try {
      const content = await getFileContent(githubToken, owner, repo, file.path, branch);
      const ast = parseSource(content, file.path);
      const extraction = extractContent(ast, file.path);

      if (extraction.fields.length > 0) {
        allExtractions.push({
          filePath: file.path,
          fields: extraction.fields,
          componentName: extraction.component_name,
        });
      }
    } catch (err) {
      // Skip files that fail to parse (might be non-JSX utils, etc.)
      console.warn(`Skipping ${file.path}: ${err}`);
    }
  }

  if (allExtractions.length === 0) {
    throw new Error("No content fields found in any analyzed files. The repository may not contain editable frontend content.");
  }

  // Step 4: Component-based grouping
  progress("Content grouping", 55, "Structuring content sections...");
  const allSchemas: SchemaOutput[] = [];

  for (const extraction of allExtractions) {
    try {
      progress("Content grouping", 60, `Grouping fields for ${extraction.filePath}...`);
      const grouping = groupFieldsHeuristically(extraction.fields, extraction.filePath);

      // Step 5: Heuristic naming
      progress("Field naming", 70, `Naming fields for ${extraction.filePath}...`);
      const namedFields = nameFieldsHeuristically(extraction.fields);

      // Step 6: Generate schemas for each section
      progress("Generating schemas", 80, `Building CMS schema...`);

      for (const page of grouping.pages) {
        for (const section of page.sections) {
          const pageSlug = page.page_name.toLowerCase().replace(/[^a-z0-9]+/g, "_");
          const sectionSlug = section.section_name.toLowerCase().replace(/[^a-z0-9]+/g, "_");
          
          const sectionFields = section.field_indices
            .filter((idx) => idx < extraction.fields.length && idx < namedFields.length)
            .map((idx) => {
              const baseAi = namedFields[idx];
              return {
                parsed: extraction.fields[idx],
                ai: {
                  ...baseAi,
                  suggested_key: `${pageSlug}_${sectionSlug}_${baseAi.suggested_key}`
                },
              };
            });

          if (sectionFields.length === 0) continue;

          const schema = generateSchema({
            section_name: section.section_name,
            label: section.label,
            display_order: section.display_order,
            fields: sectionFields,
          });

          // Attach default values from parsed content
          schema.fields.forEach((field, i) => {
            const parsed = sectionFields[i]?.parsed;
            if (parsed) {
              field.default_value = typeof parsed.value === "string"
                ? parsed.value
                : JSON.stringify(parsed.value);
            }
          });

          const sourceMappings = sectionFields.map(({ parsed, ai }) => ({
            field_key: ai.suggested_key || parsed.key,
            file_path: extraction.filePath,
            line_number: parsed.line_number,
            column_number: parsed.column_number,
            end_line: parsed.end_line,
            end_column: parsed.end_column,
            raw_value: typeof parsed.value === "string" ? parsed.value : JSON.stringify(parsed.value),
            ast_node_type: parsed.ast_node_type,
            parent_component: parsed.parent_component,
          }));

          allSchemas.push({
            page_name: page.page_name,
            section_name: section.section_name,
            display_order: section.display_order,
            schema_json: schema,
            source_mappings: sourceMappings,
          });
        }
      }
    } catch (err) {
      console.warn(`AI processing failed for ${extraction.filePath}:`, err);
    }
  }

  progress("Complete", 100, "Analysis complete!");

  const totalFields = allSchemas.reduce(
    (sum, s) => sum + s.schema_json.fields.length,
    0
  );

  return {
    framework: framework?.type || "unknown",
    pages_analyzed: allExtractions.length,
    total_sections: allSchemas.length,
    total_fields: totalFields,
    schemas: allSchemas,
  };
}
