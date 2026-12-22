import { describe, it, expect } from "vitest";
import { defaultCVState, type CVState } from "@/state/types";
import { getEffectivePatch } from "./effective-patch";

const cv: CVState = {
  ...defaultCVState,
  summary: "Backend engineer.",
  skills: ["Go", "SQL"],
  experience: [{ company: "Acme", role: "Dev", startDate: "2021-03", endDate: null, description: "• Built APIs" }],
};

describe("getEffectivePatch", () => {
  it("drops sections the model echoed back unchanged", () => {
    expect(getEffectivePatch({ summary: "Backend engineer.", skills: ["Go", "SQL", "Rust"] }, cv)).toEqual({
      skills: ["Go", "SQL", "Rust"],
    });
  });

  it("returns an empty patch when nothing really changes, so no apply is offered", () => {
    const patch = { summary: cv.summary, experience: structuredClone(cv.experience) };
    expect(getEffectivePatch(patch, cv)).toEqual({});
  });

  it("keeps a section that differs only deep inside an array item", () => {
    const experience = [{ ...cv.experience[0], description: "• Built and scaled APIs" }];
    expect(getEffectivePatch({ experience }, cv)).toEqual({ experience });
  });
});
