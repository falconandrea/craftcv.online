import fs from "fs/promises";
import os from "os";
import path from "path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addToCounter, incrementCounter } from "./stats";

let dir: string;

beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "craftcv-stats-"));
  // The stats file lives under process.cwd()/data; point it at the temp dir.
  vi.spyOn(process, "cwd").mockReturnValue(dir);
});
afterEach(async () => {
  vi.restoreAllMocks();
  await fs.rm(dir, { recursive: true, force: true });
});

async function readStats(): Promise<Record<string, number>> {
  return JSON.parse(await fs.readFile(path.join(dir, "data", "stats.json"), "utf-8"));
}

describe("stats counters", () => {
  it("does not lose increments under concurrent writes", async () => {
    await Promise.all(Array.from({ length: 40 }, () => incrementCounter("cv_created")));
    expect((await readStats()).cv_created).toBe(40);
  });

  it("accumulates deltas across different metrics concurrently", async () => {
    await Promise.all([
      addToCounter("ai_optimize_prompt_tokens", 100),
      addToCounter("ai_optimize_prompt_tokens", 250),
      incrementCounter("ai_messages"),
    ]);
    const stats = await readStats();
    expect(stats.ai_optimize_prompt_tokens).toBe(350);
    expect(stats.ai_messages).toBe(1);
  });

  it("leaves no temp file behind after writing", async () => {
    await incrementCounter("pdf_uploaded");
    expect(await fs.readdir(path.join(dir, "data"))).toEqual(["stats.json"]);
  });
});
