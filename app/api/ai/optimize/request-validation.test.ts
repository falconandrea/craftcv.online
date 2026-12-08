import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { defaultCVState } from "@/state/types";
import { POST } from "./route";

const { complete } = vi.hoisted(() => ({ complete: vi.fn() }));
vi.mock("openai", () => ({ default: class {
  chat = { completions: { create: complete } };
} }));
vi.mock("@/lib/stats", () => ({ incrementCounter: vi.fn(), addToCounter: vi.fn() }));

beforeEach(() => {
  vi.stubEnv("AI_OPTIMIZE_PROVIDER", "openai_compatible");
  vi.stubEnv("AI_PROVIDER_BASE_URL", "https://provider.example/v1");
  vi.stubEnv("AI_PROVIDER_API_KEY", "test-key");
  vi.stubEnv("AI_PROVIDER_MODEL", "test-model");
  complete.mockResolvedValue({ choices: [{ finish_reason: "stop", message: { content: '{"message":"ok"}' } }] });
});
afterEach(() => { vi.unstubAllEnvs(); vi.resetAllMocks(); });

let clientCounter = 0;
/** Each call uses its own client key so the in-memory rate limiter never interferes. */
function post(body: unknown, ip = `10.1.0.${++clientCounter}`) {
  return POST(new NextRequest("http://localhost/api/ai/optimize", {
    method: "POST", headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  }));
}
const userMessage = { role: "user", content: "Improve my summary" };

describe("optimize request validation", () => {
  it("accepts a well-formed request", async () => {
    expect((await post({ messages: [userMessage], cvData: defaultCVState })).status).toBe(200);
  });

  it.each([
    ["missing cvData", { messages: [userMessage] }],
    ["null cvData", { messages: [userMessage], cvData: null }],
    ["array cvData", { messages: [userMessage], cvData: [] }],
    ["cvData without section arrays", { messages: [userMessage], cvData: { cvLanguage: "en" } }],
  ])("answers 400 for %s instead of throwing", async (_name, body) => {
    const response = await post(body);
    expect(response.status).toBe(400);
    expect(complete).not.toHaveBeenCalled();
  });

  it("answers 413 for too many messages", async () => {
    const messages = Array.from({ length: 101 }, () => userMessage);
    expect((await post({ messages, cvData: defaultCVState })).status).toBe(413);
  });

  it("answers 413 for an oversized message", async () => {
    const messages = [{ role: "user", content: "x".repeat(15001) }];
    expect((await post({ messages, cvData: defaultCVState })).status).toBe(413);
  });

  it("answers 413 for an oversized CV payload", async () => {
    const cvData = { ...defaultCVState, summary: "x".repeat(100001) };
    expect((await post({ messages: [userMessage], cvData })).status).toBe(413);
    expect(complete).not.toHaveBeenCalled();
  });

  it("rate limits one client before parsing the request", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 31; i++) statuses.push((await post({ messages: [userMessage], cvData: defaultCVState }, "10.8.8.8")).status);
    expect(statuses.slice(0, 30).every(status => status === 200)).toBe(true);
    expect(statuses[30]).toBe(429);
  });
});
