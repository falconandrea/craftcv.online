import { describe, expect, it } from "vitest";
import { defaultCVState, type CVState } from "@/state/types";
import { hasDraftContent } from "./has-draft-content";

describe("hasDraftContent", () => {
  it("is false for the default empty state", () => {
    expect(hasDraftContent(defaultCVState)).toBe(false);
  });

  it("ignores language and the default custom section title", () => {
    const cv: CVState = { ...defaultCVState, cvLanguage: "it", customSection: { title: "Hobby", content: "  " } };
    expect(hasDraftContent(cv)).toBe(false);
  });

  it("ignores whitespace-only text fields", () => {
    const cv: CVState = {
      ...defaultCVState,
      summary: "   ",
      personalInfo: { ...defaultCVState.personalInfo, fullName: " ", links: [" "] },
    };
    expect(hasDraftContent(cv)).toBe(false);
  });

  it.each([
    ["name", { personalInfo: { ...defaultCVState.personalInfo, fullName: "Ada" } }],
    ["summary", { summary: "Engineer" }],
    ["skills", { skills: ["TypeScript"] }],
    ["languages", { languages: [{ language: "English", proficiency: "C1" }] }],
    ["custom section", { customSection: { title: "Interests", content: "Chess" } }],
  ] as [string, Partial<CVState>][])("is true when %s is filled", (_label, patch) => {
    expect(hasDraftContent({ ...defaultCVState, ...patch })).toBe(true);
  });
});
