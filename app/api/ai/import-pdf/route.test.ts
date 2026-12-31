import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";

const { complete, destroy, getText, incrementCounter } = vi.hoisted(() => ({
  complete: vi.fn(), destroy: vi.fn(), getText: vi.fn(), incrementCounter: vi.fn(),
}));
vi.mock("openai", () => ({ default: class {
  chat = { completions: { create: complete } };
} }));
vi.mock("pdf-parse", () => ({ PDFParse: class {
  getText = getText;
  destroy = destroy;
} }));
vi.mock("@/lib/stats", () => ({ incrementCounter }));

beforeEach(() => {
  vi.stubEnv("AI_PROVIDER_BASE_URL", "https://provider.example/v1");
  vi.stubEnv("AI_PROVIDER_API_KEY", "test-key");
  vi.stubEnv("AI_PROVIDER_MODEL", "test-model");
  getText.mockResolvedValue({ text: "Ada Lovelace\nBackend engineer" });
  destroy.mockResolvedValue(undefined);
  incrementCounter.mockResolvedValue(undefined);
});
afterEach(() => { vi.unstubAllEnvs(); vi.resetAllMocks(); });

function reply(content: string) {
  complete.mockResolvedValue({ choices: [{ message: { content } }] });
}

let clientCounter = 0;
/** Each call uses its own client key so the in-memory rate limiter never interferes. */
function upload(ip = `10.0.0.${++clientCounter}`) {
  const form = new FormData();
  form.append("file", new File(["%PDF-1.4"], "cv.pdf", { type: "application/pdf" }));
  return POST(new NextRequest("http://localhost/api/ai/import-pdf", {
    method: "POST", body: form, headers: { "x-forwarded-for": ip },
  }));
}

describe("POST /api/ai/import-pdf", () => {
  it("disables default reasoning on the verified OpenRouter model", async () => {
    vi.stubEnv("AI_PROVIDER_BASE_URL", "https://openrouter.ai/api/v1");
    vi.stubEnv("AI_PROVIDER_MODEL", "deepseek/deepseek-v4.1-flash");
    reply('{"summary":"Backend engineer."}');
    await upload();
    expect(complete.mock.calls[0][0].reasoning).toEqual({ enabled: false });
  });

  it("recovers the extraction after a garbage prefix containing a stray brace", async () => {
    reply('{#start#\n{"summary":"Backend engineer.","skills":["Go"]}');
    const response = await upload();
    expect(response.status).toBe(200);
    expect((await response.json()).data).toEqual({ summary: "Backend engineer.", skills: ["Go"] });
  });

  it("returns only well-formed sections and keeps customSection", async () => {
    reply(JSON.stringify({
      experience: "not an array", skills: [1, "Go"], education: [null], projects: [],
      customSection: { title: "Hobbies", content: "Chess" },
    }));
    const body = await (await upload()).json();
    expect(body.data).toEqual({
      skills: ["Go"], education: [], projects: [], customSection: { title: "Hobbies", content: "Chess" },
    });
  });

  it("keeps project URLs out of the personal links", async () => {
    getText.mockResolvedValue({
      text: "Ada\ngithub.com/ada • ada.dev • engine.io\nPROJECTS\nNotes • ada.dev/projects/notes\nEngine • https://www.engine.io/",
    });
    reply(JSON.stringify({
      personalInfo: { fullName: "Ada", links: ["github.com/ada", "ada.dev", "engine.io", "https://ada.dev/projects/notes/"] },
      projects: [{ name: "Notes", link: "ada.dev/projects/notes" }, { name: "Engine", link: "https://www.engine.io/" }],
    }));
    const { data } = await (await upload()).json();
    // engine.io is printed twice: in the contacts and with its project.
    expect(data.personalInfo.links).toEqual(["github.com/ada", "ada.dev", "engine.io"]);
    expect(data.projects.map((project: { link: string }) => project.link)).toEqual([
      "ada.dev/projects/notes", "https://www.engine.io/",
    ]);
  });

  it.each(['{"experience":"nope"}', '{"experience":[],"skills":[],"summary":""}', "{}"])(
    "answers 422 when the output has no usable content: %s", async content => {
      reply(content);
      expect((await upload()).status).toBe(422);
    });

  it("always destroys the PDF parser, also when text extraction fails", async () => {
    reply('{"skills":["Go"]}');
    await upload();
    expect(destroy).toHaveBeenCalledTimes(1);

    getText.mockRejectedValueOnce(new Error("corrupt pdf"));
    const failed = await upload();
    expect(failed.status).toBe(500);
    expect(destroy).toHaveBeenCalledTimes(2);
  });

  it("rate limits repeated uploads from one client before doing any work", async () => {
    reply('{"skills":["Go"]}');
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) statuses.push((await upload("10.9.9.9")).status);
    expect(statuses.slice(0, 10).every(status => status === 200)).toBe(true);
    expect(statuses[10]).toBe(429);
    expect(getText).toHaveBeenCalledTimes(10);
  });
});
