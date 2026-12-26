// @vitest-environment jsdom

import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AtsScoreTool } from "./AtsScoreTool";

const { toast } = vi.hoisted(() => ({
  toast: { success: vi.fn(), warning: vi.fn(), error: vi.fn() },
}));
vi.mock("sonner", () => ({ toast }));

const fetchMock = vi.fn();

const CHECKS = [
  { id: "C1", category: "contacts", label: "Email address", status: "passed", message: "Found." },
];
const RULES_REPORT = { aiRequested: false, deterministicChecks: CHECKS, lintScore: 90 };
const AI_REPORT = {
  score: 71, componentScores: {}, feedback: [], aiUnavailable: false,
  deterministicChecks: CHECKS, lintScore: 90,
};
const UNAVAILABLE_REPORT = { aiUnavailable: true, deterministicChecks: CHECKS, lintScore: 90 };

const respond = (body: unknown, status = 200) => ({
  ok: status < 400,
  status,
  json: async () => body,
});

beforeEach(() => {
  window.dataLayer = [];
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("scrollTo", vi.fn());
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  fetchMock.mockReset();
  Object.values(toast).forEach((mock) => mock.mockReset());
});

const AI_BUTTON = "Analyze CV with AI review";
const RULES_BUTTON = "Rule-based check only (no AI)";
const FOLLOW_UP = "Run AI review on this file";
const NOT_REQUESTED = "AI review not requested";
const UNAVAILABLE = "AI evaluation unavailable";
const JOB = "Backend engineer, Go";

const cv = new File(["%PDF-1.4"], "cv.pdf", { type: "application/pdf" });
const button = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name });
const posted = (call = 0) => fetchMock.mock.calls[call][1].body as FormData;

function start(action: string, jobDescription = JOB) {
  const view = render(React.createElement(AtsScoreTool));
  fireEvent.change(view.container.querySelector("input[type=file]")!, { target: { files: [cv] } });
  fireEvent.change(screen.getByPlaceholderText(/Paste the job description/), {
    target: { value: jobDescription },
  });
  fireEvent.click(button(action));
  return view;
}

async function rulesReport(jobDescription = JOB) {
  fetchMock.mockResolvedValueOnce(respond(RULES_REPORT));
  const view = start(RULES_BUTTON, jobDescription);
  await screen.findByText(NOT_REQUESTED);
  return view;
}

describe("ATS check without the AI provider", () => {
  it("says next to the two actions what each one sends", () => {
    render(React.createElement(AtsScoreTool));

    expect(screen.getByText(/Both options upload your PDF to our server/).textContent).toContain(
      "Only the AI review sends content to an AI provider"
    );
    expect(button(AI_BUTTON).disabled).toBe(true);
    expect(button(RULES_BUTTON).disabled).toBe(true);
  });

  it("asks for the rules only, without the job description", async () => {
    const view = await rulesReport();

    expect(posted().get("mode")).toBe("rules");
    expect(posted().get("pdf")).toBe(cv);
    expect(posted().has("jobDescription")).toBe(false);
    expect(screen.queryByText(UNAVAILABLE)).toBeNull();
    expect(screen.getByText(/No AI provider was contacted for this report\./)).toBeTruthy();
    expect(button(FOLLOW_UP).disabled).toBe(false);
    const text = view.container.textContent;
    expect(text).toContain("uploads this PDF again");
    expect(text).toContain("Up to 15,000 characters of unmasked extracted text");
    expect(text).toContain("job description is sent too, for keyword extraction and review");
    expect(text).toContain("neither sent nor used so far");
    expect(toast.success).toHaveBeenCalledWith(
      expect.stringContaining("No AI provider was contacted"),
      expect.anything()
    );
    expect(window.dataLayer).toEqual([
      { event: "ats_analysis_completed", ai_status: "not_requested", job_description_used: false },
    ]);
  });

  it("mentions no job description when none was entered", async () => {
    const view = await rulesReport("");

    expect(view.container.textContent).not.toContain("job description is sent too");
    expect(view.container.textContent).not.toContain("neither sent nor used");
  });

  it("does not mention keyword matching while running the rules", () => {
    fetchMock.mockReturnValueOnce(new Promise(() => {}));
    start(RULES_BUTTON);

    expect(screen.getByText("Extracting text & running rule-based checks...")).toBeTruthy();
    expect(screen.queryByText(/matching keywords/)).toBeNull();
  });

  it("posts no mode for the AI review", async () => {
    fetchMock.mockResolvedValueOnce(respond(AI_REPORT));
    start(AI_BUTTON);
    await screen.findByText("AI Evaluation Score");

    expect(posted().has("mode")).toBe(false);
    expect(posted().get("jobDescription")).toBe(JOB);
    expect(screen.queryByRole("button", { name: FOLLOW_UP })).toBeNull();
  });

  it("sends the same file for the follow-up and keeps the report until it succeeds", async () => {
    await rulesReport();
    let answer: (response: unknown) => void = () => {};
    fetchMock.mockReturnValueOnce(new Promise((resolve) => { answer = resolve; }));
    fireEvent.click(button(FOLLOW_UP));

    expect(screen.getByText(NOT_REQUESTED)).toBeTruthy();
    expect(button(FOLLOW_UP).getAttribute("aria-disabled")).toBe("true");
    expect(button("Test Another PDF").disabled).toBe(true);
    fireEvent.click(button(FOLLOW_UP));
    fireEvent.click(button("Test Another PDF"));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.getByText(NOT_REQUESTED)).toBeTruthy();
    expect(posted(1).has("mode")).toBe(false);
    expect(posted(1).get("pdf")).toBe(cv);
    expect(posted(1).get("jobDescription")).toBe(JOB);

    answer(respond(AI_REPORT));
    await screen.findByText("AI Evaluation Score");
    expect(screen.queryByText(NOT_REQUESTED)).toBeNull();
    expect(screen.queryByRole("button", { name: FOLLOW_UP })).toBeNull();
    expect(window.dataLayer?.[1]).toEqual({
      event: "ats_analysis_completed", ai_status: "available", job_description_used: true,
    });
  });

  it.each([
    ["is rate limited", () => Promise.resolve(respond({ error: "Too many analyses." }, 429))],
    ["fails on the server", () => Promise.resolve(respond({ error: "Something went wrong." }, 500))],
    ["cannot reach the server", () => Promise.reject(new TypeError("Failed to fetch"))],
    ["gets a body that is not JSON", () => Promise.resolve({
      ok: true,
      json: async () => { throw new SyntaxError("Unexpected token <"); },
    })],
  ])("keeps the report and the action when the follow-up %s", async (_case, failure) => {
    const view = await rulesReport();
    fetchMock.mockImplementationOnce(failure);
    button(FOLLOW_UP).focus();
    fireEvent.click(button(FOLLOW_UP));
    // A natively disabled button drops focus in browsers, which jsdom does not reproduce.
    expect(button(FOLLOW_UP).disabled).toBe(false);
    await waitFor(() => expect(toast.error).toHaveBeenCalled());

    await waitFor(() => expect(button(FOLLOW_UP).getAttribute("aria-disabled")).toBe("false"));
    expect(document.activeElement).toBe(button(FOLLOW_UP));
    expect(screen.getByText(NOT_REQUESTED)).toBeTruthy();
    expect(screen.getByText("Email address")).toBeTruthy();
    // The failed attempt did post it, so the panel must stop claiming otherwise.
    expect(view.container.textContent).not.toContain("neither sent nor used");
  });

  it("shows the warning and keeps the action when the follow-up has no AI review", async () => {
    await rulesReport();
    fetchMock.mockResolvedValueOnce(respond(UNAVAILABLE_REPORT));
    fireEvent.click(button(FOLLOW_UP));
    await screen.findByText(UNAVAILABLE);

    expect(screen.queryByText(NOT_REQUESTED)).toBeNull();
    expect(screen.getByText("Email address")).toBeTruthy();
    expect(button(FOLLOW_UP).getAttribute("aria-disabled")).toBe("false");
  });

  it("offers no retry when a first AI analysis has no AI review", async () => {
    fetchMock.mockResolvedValueOnce(respond(UNAVAILABLE_REPORT));
    start(AI_BUTTON);
    await screen.findByText(UNAVAILABLE);

    expect(screen.queryByRole("button", { name: FOLLOW_UP })).toBeNull();
  });

  it("never claims AI was skipped when the server ignores the mode", async () => {
    fetchMock.mockResolvedValueOnce(respond(AI_REPORT));
    start(RULES_BUTTON);
    await screen.findByText("AI Evaluation Score");

    expect(screen.queryByText(NOT_REQUESTED)).toBeNull();
    expect(toast.success).not.toHaveBeenCalledWith(
      expect.stringContaining("No AI provider"),
      expect.anything()
    );
  });

  it("returns to an empty form", async () => {
    const view = await rulesReport();
    fireEvent.click(button("Test Another PDF"));

    expect(screen.queryByText("cv.pdf")).toBeNull();
    expect(screen.getByPlaceholderText<HTMLTextAreaElement>(/Paste the job description/).value).toBe("");
    expect(button(RULES_BUTTON).disabled).toBe(true);
    expect(view.container.textContent).not.toContain(NOT_REQUESTED);
  });
});
