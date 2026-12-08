import { describe, it, expect } from "vitest";
import { defaultCVState, type CVState } from "@/state/types";
import { isPatchStale, snapshotPatchSections } from "./patch-staleness";

const cv: CVState = {
  ...defaultCVState,
  summary: "Backend engineer.",
  skills: ["Go", "SQL"],
  experience: [{ company: "Acme", role: "Dev", startDate: "2021-03", endDate: null, description: "• Built APIs" }],
};

describe("snapshotPatchSections", () => {
  it("records only the sections the patch replaces", () => {
    expect(snapshotPatchSections({ summary: "New", skills: ["Go"] }, cv)).toEqual({
      summary: "Backend engineer.",
      skills: ["Go", "SQL"],
    });
  });

  it("deep-clones so later store edits cannot alter the baseline", () => {
    const snapshot = snapshotPatchSections({ experience: [] }, cv);
    cv.experience[0].description = "• Edited later";
    expect(snapshot.experience?.[0].description).toBe("• Built APIs");
    cv.experience[0].description = "• Built APIs";
  });
});

describe("isPatchStale", () => {
  it("is not stale when the affected sections are unchanged", () => {
    const base = snapshotPatchSections({ summary: "New", skills: ["Go"] }, cv);
    expect(isPatchStale(base, { ...cv, experience: [] })).toBe(false);
  });

  it("is stale when an affected section was edited after the request", () => {
    const base = snapshotPatchSections({ skills: ["Go"] }, cv);
    expect(isPatchStale(base, { ...cv, skills: ["Go", "SQL", "Rust"] })).toBe(true);
  });

  it("treats a message with no recorded baseline as not stale", () => {
    expect(isPatchStale(undefined, cv)).toBe(false);
  });
});
