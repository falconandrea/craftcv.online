import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";

const { complete, getText, incrementCounter } = vi.hoisted(() => ({
  complete: vi.fn(),
  getText: vi.fn(),
  incrementCounter: vi.fn(),
}));
vi.mock("openai", () => ({ default: class {
  chat = { completions: { create: complete } };
} }));
vi.mock("pdf-parse", () => ({ PDFParse: class {
  getText = getText;
  destroy = async () => {};
} }));
vi.mock("@/lib/stats", () => ({ incrementCounter }));

const EVALUATION = JSON.stringify({ score: 71, componentScores: {}, feedback: [] });
const KEYWORDS = JSON.stringify({ hard_skills: [], acronyms: [] });

let clientCounter = 0;
/** Each call uses its own client key so the in-memory rate limiter never interferes. */
function upload(jobDescription = "", modes: (string | File)[] = []) {
  const form = new FormData();
  form.append("pdf", new File(["%PDF-1.4"], "cv.pdf", { type: "application/pdf" }));
  form.append("jobDescription", jobDescription);
  for (const mode of modes) form.append("mode", mode);
  return POST(new NextRequest("http://localhost/api/ai/analyze-ats", {
    method: "POST", body: form, headers: { "x-forwarded-for": `10.1.0.${++clientCounter}` },
  }));
}

beforeEach(() => {
  vi.stubEnv("AI_PROVIDER_BASE_URL", "https://openrouter.ai/api/v1");
  vi.stubEnv("AI_PROVIDER_API_KEY", "test-key");
  vi.stubEnv("AI_PROVIDER_MODEL", "deepseek/deepseek-v4.1-flash");
  getText.mockResolvedValue({ text: "Ada Lovelace\nBackend engineer" });
  incrementCounter.mockResolvedValue(undefined);
});
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); complete.mockReset(); getText.mockReset(); incrementCounter.mockReset(); });

const completion = (content: string, finish_reason = "stop") => ({
  choices: [{ message: { content }, finish_reason }],
  usage: { completion_tokens: 8000, completion_tokens_details: { reasoning_tokens: 7600 } },
});
const CUT_OFF = completion('{"score": 71, "feedback": [{"title": "Private', "length");
const counted = () => incrementCounter.mock.calls.map(([name]) => name);

describe("POST /api/ai/analyze-ats", () => {
  it("reasons for the evaluation but not for the keyword scan", async () => {
    complete.mockResolvedValueOnce(completion(KEYWORDS)).mockResolvedValueOnce(completion(EVALUATION));
    const body = await (await upload("Backend engineer, Go")).json();

    expect(body).toMatchObject({ aiUnavailable: false, score: 71 });
    expect(complete).toHaveBeenCalledTimes(2);
    expect(complete.mock.calls[0][0].reasoning).toEqual({ enabled: false });
    expect(complete.mock.calls[1][0]).not.toHaveProperty("reasoning");
  });

  it.each([
    ["is cut off", () => Promise.resolve(CUT_OFF)],
    ["fails", () => Promise.reject(new Error("timeout"))],
  ])("tries once more without reasoning when the first answer %s", async (_case, first) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    complete.mockImplementationOnce(first).mockResolvedValueOnce(completion(EVALUATION));
    const body = await (await upload()).json();

    expect(body).toMatchObject({ aiUnavailable: false, score: 71 });
    expect(complete).toHaveBeenCalledTimes(2);
    expect(complete.mock.calls[1][0].reasoning).toEqual({ enabled: false });
  });

  it("never sends the reasoning field to an unverified model", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("AI_PROVIDER_MODEL", "other/model");
    complete.mockResolvedValue(CUT_OFF);
    await upload();
    for (const [request] of complete.mock.calls) expect(request).not.toHaveProperty("reasoning");
  });

  it("serves the rule-based report and logs why after two unusable answers", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    complete.mockResolvedValue(CUT_OFF);
    const body = await (await upload()).json();

    expect(complete).toHaveBeenCalledTimes(2);
    expect(body.aiUnavailable).toBe(true);
    expect(body.deterministicChecks).toHaveLength(16);
    expect(error).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({
      finishReason: "length", completionTokens: 8000, reasoningTokens: 7600,
    }));
    expect(JSON.stringify(error.mock.calls)).not.toContain("Private");
  });

  it("counts both checks and the keyword scan for a full analysis", async () => {
    complete.mockResolvedValueOnce(completion(KEYWORDS)).mockResolvedValueOnce(completion(EVALUATION));
    const body = await (await upload("Backend engineer, Go")).json();

    expect(body).not.toHaveProperty("aiRequested");
    expect(counted()).toEqual(["ats_lint_checks", "jd_analyze", "ats_tests"]);
  });
});

describe("POST /api/ai/analyze-ats with mode=rules", () => {
  it.each([
    ["configured", "test-key"],
    ["not configured", ""],
  ])("returns only the rule-based report when the provider is %s", async (_case, apiKey) => {
    vi.stubEnv("AI_PROVIDER_API_KEY", apiKey);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const response = await upload("Backend engineer, Go", ["rules"]);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(Object.keys(body).sort()).toEqual(["aiRequested", "deterministicChecks", "lintScore"]);
    expect(body.aiRequested).toBe(false);
    expect(body.deterministicChecks).toHaveLength(16);
    expect(body.lintScore).toEqual(expect.any(Number));
    expect(complete).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(counted()).toEqual(["ats_lint_checks"]);
  });

  it.each([
    ["empty", [""]],
    ["ai", ["ai"]],
    ["full", ["full"]],
    ["upper case", ["RULES"]],
    ["a file", [new File(["rules"], "rules")]],
    ["repeated", ["rules", "rules"]],
    ["repeated with another value", ["rules", "ai"]],
  ])("rejects a mode that is %s", async (_case, modes) => {
    const response = await upload("Backend engineer, Go", modes);

    expect(response.status).toBe(400);
    expect(getText).not.toHaveBeenCalled();
    expect(complete).not.toHaveBeenCalled();
    expect(incrementCounter).not.toHaveBeenCalled();
  });
});
