import { existsSync, readFileSync, readdirSync } from "node:fs";
import { builtinModules } from "node:module";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

// Repository rules that no single module owns. Lint-shaped rules live in
// eslint.config.mjs.
const read = (file: string) => readFileSync(path.join(__dirname, file), "utf8");

describe("typecheck", () => {
  it("covers the test files", () => {
    const { exclude } = JSON.parse(read("tsconfig.json")) as { exclude: string[] };
    expect(
      exclude,
      "do not exclude tests in tsconfig.json: type guards such as the field maps in prompts.test.ts only work when tsc reads them",
    ).toEqual(["node_modules"]);
  });
});

describe("client bundle", () => {
  const sources = ["app", "components", "lib", "state"].flatMap(folder =>
    readdirSync(path.join(__dirname, folder), { recursive: true, encoding: "utf8" })
      .map(file => path.join(folder, file))
      .filter(file => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file)),
  );
  const serverPackages = ["openai", "@anthropic-ai/sdk", "pdf-parse", "@napi-rs/canvas", "server-only"];

  function parse(file: string) {
    return ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  }

  /** Modules loaded at runtime: `import type` is erased and does not count. */
  function runtimeImports(source: ts.SourceFile): string[] {
    const found: string[] = [];
    const visit = (node: ts.Node) => {
      if (ts.isImportDeclaration(node) && node.importClause?.phaseModifier !== ts.SyntaxKind.TypeKeyword) {
        found.push((node.moduleSpecifier as ts.StringLiteral).text);
      } else if (ts.isExportDeclaration(node) && node.moduleSpecifier && !node.isTypeOnly) {
        found.push((node.moduleSpecifier as ts.StringLiteral).text);
      } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
        const [target] = node.arguments;
        if (target && ts.isStringLiteralLike(target)) found.push(target.text);
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
    return found;
  }

  function resolveLocal(from: string, specifier: string): string | undefined {
    const base = specifier.startsWith("@/") ? specifier.slice(2) : path.join(path.dirname(from), specifier);
    return [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts"), path.join(base, "index.tsx")]
      .find(candidate => sources.includes(candidate));
  }

  function serverCodeReachedFrom(entry: string): string[] {
    const problems: string[] = [];
    const trail = new Map([[entry, entry]]);
    for (const [file, route] of trail) {
      const source = parse(file);
      const secret = /process\.env\.(?!NEXT_PUBLIC_|NODE_ENV\b)\w+/.exec(source.text);
      if (secret) problems.push(`${route} reads ${secret[0]}`);
      for (const specifier of runtimeImports(source)) {
        if (specifier.startsWith("@/") || specifier.startsWith(".")) {
          const target = resolveLocal(file, specifier);
          if (target && !trail.has(target)) trail.set(target, `${route} -> ${target}`);
        } else if (
          specifier.startsWith("node:") ||
          builtinModules.includes(specifier) ||
          serverPackages.some(name => specifier === name || specifier.startsWith(`${name}/`))
        ) {
          problems.push(`${route} imports ${specifier}`);
        }
      }
    }
    return problems;
  }

  const clientEntries = sources.filter(file => {
    const first = parse(file).statements[0];
    return first && ts.isExpressionStatement(first) && ts.isStringLiteral(first.expression) && first.expression.text === "use client";
  });

  it("never reaches server-only code from a \"use client\" file", () => {
    expect(clientEntries.length).toBeGreaterThan(0);
    expect(
      clientEntries.flatMap(serverCodeReachedFrom),
      "move the server code behind an API route, or import only its types with `import type`",
    ).toEqual([]);
  });
});

describe(".ai/memory/lessons.md", () => {
  const file = ".ai/memory/lessons.md";
  const log = read(file).split("## Lessons Log")[1];
  const lines = (log ?? "").split("\n").filter(line => line.trim() !== "");

  it("keeps the log section", () => {
    expect(log, `${file} must keep its "## Lessons Log" heading`).toBeDefined();
  });

  it("holds one dated line with living references per lesson", () => {
    const problems = lines.flatMap(line => {
      const label = line.slice(0, 60);
      if (!/^- \[\d{4}-\d{2}-\d{2}\] \[[^\]]+\] .+ Refs: \S/.test(line)) {
        return [`"${label}": write it on one line as "- [YYYY-MM-DD] [Category] mistake and fix. Refs: [name](relative/path)"`];
      }
      return [...line.split(" Refs: ")[1].matchAll(/\]\(([^)]+)\)/g)]
        .map(match => match[1].split("#")[0])
        .filter(target => target && !/^https?:/.test(target) && !existsSync(path.join(__dirname, path.dirname(file), target)))
        .map(target => `"${label}": ${target} no longer exists; update the reference or delete the lesson`);
    });
    expect(problems).toEqual([]);
  });
});
