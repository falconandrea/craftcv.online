import { describe, it, expect } from "vitest";
import { computeGapReport, parseModelResponse } from "./jd-analyze";
import type { KeywordAnalysis, KeywordImportance } from "./jd-types";

function analysisFor(...keywords: string[]): KeywordAnalysis {
  return {
    hard_skills: keywords.map((keyword) => ({
      keyword,
      category: "technology",
      importance: "must_have" as KeywordImportance,
      status: "missing" as const,
    })),
    acronyms: [],
  };
}

function presentKeywords(cvText: string, ...keywords: string[]): string[] {
  return computeGapReport(analysisFor(...keywords), cvText).present.map((k) => k.keyword);
}

describe("computeGapReport keyword boundaries", () => {
  it("finds keywords that end or start with non-word characters (C++, C#, .NET)", () => {
    const cv = "Built services in C++ and C#, then moved to .NET 8 for the API layer.";
    expect(presentKeywords(cv, "C++", "C#", ".NET")).toEqual(["C++", "C#", ".NET"]);
  });

  it("reports C++, C# and .NET as missing when they are absent", () => {
    const report = computeGapReport(analysisFor("C++", "C#", ".NET"), "Java and Python developer.");
    expect(report.present).toEqual([]);
    expect(report.missing.map((k) => k.keyword)).toEqual(["C++", "C#", ".NET"]);
    expect(report.keywordScore).toBe(0);
  });

  it("does not match a keyword inside a longer word", () => {
    expect(presentKeywords("Worked on reactive streams.", "React")).toEqual([]);
    expect(presentKeywords("Worked on React dashboards.", "React")).toEqual(["React"]);
  });

  it("stays case-insensitive and ignores trailing punctuation", () => {
    expect(presentKeywords("Skills: typescript, node.js.", "TypeScript", "Node.js")).toEqual([
      "TypeScript",
      "Node.js",
    ]);
  });
});

describe("jd-analyze parseModelResponse", () => {
  it("recovers keywords after a garbage prefix containing a stray brace", () => {
    const raw = '{#start#\n{"hard_skills":[{"keyword":"Go"}],"acronyms":[]}';
    expect(parseModelResponse(raw)).toEqual({ hard_skills: [{ keyword: "Go" }], acronyms: [] });
  });

  it("throws when no JSON object can be found", () => {
    expect(() => parseModelResponse("I cannot do that.")).toThrow("Could not parse JSON");
  });
});
