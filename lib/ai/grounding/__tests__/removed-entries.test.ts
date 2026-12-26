import { describe, it, expect } from "vitest";
import { removedIndexes } from "../removed-entries";
import type { GroundingReport } from "../types";

const a = { title: "A", issuer: "X", year: "2020" };
const b = { title: "B", issuer: "Y", year: "2021" };
const report: GroundingReport = {
  appliedCount: 0, needsVerification: [], rejectedVerifiedEdits: [], styleWarnings: [],
  flaggedInventions: [{ term: "A", category: "removed", message: "", removedEntry: { section: "certifications", entry: a } }],
};
const tagged = (entries: object[], r: GroundingReport | undefined = report) =>
  [...removedIndexes("certifications", entries, r)];

describe("removedIndexes (AC8)", () => {
  it("finds the removed entry even after the CV was reordered", () => {
    expect(tagged([b, a])).toEqual([1]);
  });

  it("ignores key order", () => {
    expect(tagged([{ year: "2020", issuer: "X", title: "A" }])).toEqual([0]);
  });

  it("tags nothing when the entry was edited or deleted since", () => {
    expect(tagged([{ ...a, year: "2023" }, b])).toEqual([]);
    expect(tagged([b])).toEqual([]);
  });

  it("tags nothing when two entries could be the removed one", () => {
    expect(tagged([a, a])).toEqual([]);
  });

  it("never tags another section, or anything for an old persisted report", () => {
    expect([...removedIndexes("projects", [a], report)]).toEqual([]);
    expect(tagged([a], { ...report, flaggedInventions: [{ term: "A", category: "skill", message: "" }] })).toEqual([]);
    expect([...removedIndexes("certifications", [a], undefined)]).toEqual([]);
  });
});
