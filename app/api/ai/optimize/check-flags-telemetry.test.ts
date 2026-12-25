import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { defaultCVState } from "@/state/types";
import { POST } from "./route";

const { complete, incrementCounter, addToCounter } = vi.hoisted(() => ({
  complete: vi.fn(), incrementCounter: vi.fn(), addToCounter: vi.fn(),
}));
vi.mock("openai", () => ({ default: class {
  chat = { completions: { create: complete } };
} }));
vi.mock("@/lib/stats", () => ({ incrementCounter, addToCounter }));

beforeEach(() => {
  vi.stubEnv("AI_OPTIMIZE_PROVIDER", "openai_compatible");
  vi.stubEnv("AI_PROVIDER_BASE_URL", "https://provider.example/v1");
  vi.stubEnv("AI_PROVIDER_API_KEY", "test-key");
  vi.stubEnv("AI_PROVIDER_MODEL", "test-model");
});
afterEach(() => { vi.unstubAllEnvs(); vi.resetAllMocks(); });

const certification = { title: "A", issuer: "X", year: "2020" };

describe("CHECK flags and telemetry", () => {
  it("reports a removed entry without counting it as an unsupported addition", async () => {
    complete.mockResolvedValue({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify({
      message: "Removed it.", proposedChanges: { certifications: [] },
    }) } }] });
    const response = await POST(new NextRequest("http://localhost/api/ai/optimize", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [{ role: "user", content: "Drop my certification" }],
        cvData: { ...defaultCVState, certifications: [certification] },
      }),
    }));
    const body = await response.json();
    expect(body.groundingReport.flaggedInventions.map((f: { category: string }) => f.category)).toEqual(["removed"]);
    expect(incrementCounter).not.toHaveBeenCalledWith("grounding_unsupported_additions_flagged");
  });
});
