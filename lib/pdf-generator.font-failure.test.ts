// @vitest-environment node
import { describe, it, expect, vi, afterAll } from "vitest";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { defaultCVState } from "@/state/types";

const FILES = ["LiberationSans-Regular.ttf", "LiberationSans-Bold.ttf"];

// The font paths are fixed when cv-document registers them, so point cwd at an
// empty directory before importing it, then change what the files contain.
const root = mkdtempSync(join(tmpdir(), "craftcv-font-"));
const fontDir = join(root, "public", "fonts");
mkdirSync(fontDir, { recursive: true });
const realCwd = process.cwd();
vi.spyOn(process, "cwd").mockReturnValue(root);
const { generateAndDownloadPDF } = await import("./pdf-generator");

const click = vi.fn();
vi.stubGlobal("document", {
  createElement: () => ({ click, remove: vi.fn() }),
  body: { appendChild: vi.fn() },
});
vi.spyOn(console, "error").mockImplementation(() => {});

const cv = {
  ...defaultCVState,
  personalInfo: { ...defaultCVState.personalInfo, fullName: "Łukasz Kovačič" },
};

afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  rmSync(root, { recursive: true, force: true });
});

describe("PDF export when the font cannot be loaded", () => {
  it("rejects without downloading, then recovers once the font is available", async () => {
    await expect(generateAndDownloadPDF(cv)).rejects.toThrow("Failed to generate PDF");

    for (const file of FILES) writeFileSync(join(fontDir, file), "<!DOCTYPE html><h1>404</h1>");
    await expect(generateAndDownloadPDF(cv)).rejects.toThrow("Failed to generate PDF");
    expect(click).not.toHaveBeenCalled();

    for (const file of FILES) copyFileSync(resolve(realCwd, "public/fonts", file), join(fontDir, file));
    await generateAndDownloadPDF(cv);
    expect(click).toHaveBeenCalledTimes(1);
  });
});
