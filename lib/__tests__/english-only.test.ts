import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "fs";
import path from "path";

// AGENTS.md requires `.ai/` markdown files and code comments to be in English.
// This is a heuristic: it flags accented Italian vowels and common Italian
// function words, not every non-English sentence.

const ROOT = path.resolve(__dirname, "../..");
const ITALIAN = /[àèìòù]|(?<![\w-])(che|della|delle|degli|non|sono|questo|questa|anche|quando|perché|nella|nel|gli|dei|più|viene|vengono)(?![\w-])/i;

function walk(dir: string, exts: string[], skip: string[]): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (skip.includes(name)) return [];
    if (statSync(full).isDirectory()) return walk(full, exts, skip);
    return exts.some((e) => name.endsWith(e)) ? [full] : [];
  });
}

function comments(source: string): string[] {
  const out: string[] = [];
  for (const m of source.matchAll(/\/\*[\s\S]*?\*\//g)) out.push(m[0]);
  for (const line of source.split("\n")) {
    const m = line.match(/(?:^|\s)\/\/(.*)$/);
    if (m && !/https?:$/.test(line.slice(0, line.indexOf("//")))) out.push(m[1]);
  }
  return out;
}

const SKIP = ["node_modules", ".next", "data", "public", "screenshots", "__tests__"];

describe("English-only context and comments", () => {
  it("keeps .ai markdown (except historical features/prompts) in English", () => {
    const files = ["AGENTS.md", ...walk(path.join(ROOT, ".ai"), [".md"], ["features", "prompts"]).map((f) => path.relative(ROOT, f))];
    const bad = files.filter((f) => ITALIAN.test(readFileSync(path.join(ROOT, f), "utf8")));
    expect(bad, "Translate these files to English (see AGENTS.md)").toEqual([]);
  });

  it("keeps code comments in English", () => {
    const dirs = ["app", "components", "lib", "server", "state", "scripts"];
    const files = dirs.flatMap((d) => walk(path.join(ROOT, d), [".ts", ".tsx", ".mjs"], SKIP));
    const bad = files.filter((f) => comments(readFileSync(f, "utf8")).some((c) => ITALIAN.test(c))).map((f) => path.relative(ROOT, f));
    expect(bad, "Translate the comments in these files to English (see AGENTS.md)").toEqual([]);
  });
});
