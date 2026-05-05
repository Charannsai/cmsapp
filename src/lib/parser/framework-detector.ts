/**
 * Framework Detector
 * Detects the frontend framework from package.json
 */

import type { FrameworkInfo, FrameworkType } from "@/types";

interface PackageJson {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  scripts?: Record<string, string>;
}

/**
 * Detect the framework from package.json content
 */
export function detectFramework(packageJson: PackageJson): FrameworkInfo | null {
  const deps = {
    ...packageJson.dependencies,
    ...packageJson.devDependencies,
  };

  // Check for Next.js
  if (deps["next"]) {
    const scripts = packageJson.scripts || {};
    const hasAppRouter =
      Object.values(scripts).some((s) => s.includes("next")) ?? false;

    return {
      type: "nextjs" as FrameworkType,
      version: deps["next"] || null,
      has_app_router: hasAppRouter, // Will be confirmed by file structure
      has_pages_router: false,
    };
  }

  // Check for React (CRA or standalone)
  if (deps["react"]) {
    return {
      type: "react" as FrameworkType,
      version: deps["react"] || null,
      has_app_router: false,
      has_pages_router: false,
    };
  }

  return null;
}

/**
 * Determine if the project uses App Router or Pages Router (Next.js)
 */
export function detectNextjsRouter(
  filePaths: string[]
): {
  has_app_router: boolean;
  has_pages_router: boolean;
} {
  const hasAppDir = filePaths.some(
    (p) =>
      p.includes("app/page.") ||
      p.includes("app/layout.") ||
      p.includes("src/app/page.") ||
      p.includes("src/app/layout.")
  );

  const hasPagesDir = filePaths.some(
    (p) =>
      p.includes("pages/index.") ||
      p.includes("pages/_app.") ||
      p.includes("src/pages/index.") ||
      p.includes("src/pages/_app.")
  );

  return {
    has_app_router: hasAppDir,
    has_pages_router: hasPagesDir,
  };
}

/**
 * Get page/component file patterns based on framework
 */
export function getFilePatterns(framework: FrameworkType): RegExp[] {
  const commonPatterns = [
    /\.(tsx|jsx)$/, // All React component files
  ];

  const excludePatterns = [
    /node_modules/,
    /\.next/,
    /\.git/,
    /dist/,
    /build/,
    /__tests__/,
    /\.test\./,
    /\.spec\./,
    /\.stories\./,
  ];

  return [...commonPatterns, ...excludePatterns];
}

/**
 * Filter files to only page/component files
 */
export function filterComponentFiles(
  filePaths: string[],
  framework: FrameworkType
): string[] {
  const componentExtensions = [".tsx", ".jsx", ".js"];
  const excludeDirs = [
    "node_modules",
    ".next",
    ".git",
    "dist",
    "build",
    "__tests__",
    "test",
    "spec",
    "stories",
  ];

  return filePaths.filter((path) => {
    // Must be a component file
    const hasValidExtension = componentExtensions.some((ext) =>
      path.endsWith(ext)
    );
    if (!hasValidExtension) return false;

    // Must not be in excluded directories
    const isExcluded = excludeDirs.some((dir) => path.includes(`/${dir}/`));
    if (isExcluded) return false;

    // Must not be a config/utility file
    const isConfig = path.match(
      /\.(config|setup|test|spec|stories|d)\.(ts|tsx|js|jsx)$/
    );
    if (isConfig) return false;

    // For Next.js, prioritize page/layout files but include components
    if (framework === "nextjs") {
      return true;
    }

    return true;
  });
}
