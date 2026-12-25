import { describe, it, expect } from "vitest";
import { validatePatch } from "../validate-patch";
import { defaultCVState, type CVState, type Certification, type ExperienceEntry } from "@/state/types";

function makeCv(overrides: Partial<CVState>): CVState {
  return { ...defaultCVState, ...overrides };
}

const certA: Certification = { title: "A", issuer: "X", year: "2020" };
const certB: Certification = { title: "B", issuer: "Y", year: "2021" };

describe("certification association (AC1)", () => {
  const cv = makeCv({ certifications: [certA, certB] });
  const run = (certifications: Certification[], base = cv) => validatePatch({ certifications }, base);

  it("keeps each year when certifications are swapped", () => {
    const { cleanPatch, report } = run([certB, certA]);
    expect(cleanPatch.certifications).toEqual([certB, certA]);
    expect(report.rejectedVerifiedEdits).toEqual([]);
  });

  it("keeps the remaining year when the first one is removed", () => {
    const { cleanPatch, report } = run([certB]);
    expect(cleanPatch.certifications).toEqual([certB]);
    expect(report.rejectedVerifiedEdits).toEqual([]);
  });

  it("does not overwrite years when a certification is inserted first", () => {
    const added = { title: "C", issuer: "Z", year: "2024" };
    const { cleanPatch, report } = run([added, certA, certB]);
    expect(cleanPatch.certifications).toEqual([added, certA, certB]);
    expect(report.rejectedVerifiedEdits).toEqual([]);
  });

  it("does not restore a year by position onto a renamed title", () => {
    const renamed = { title: "Other", issuer: "X", year: "2019" };
    const { cleanPatch, report } = run([renamed, certB]);
    expect(cleanPatch.certifications?.[0].year).toBe("2019");
    expect(report.rejectedVerifiedEdits).toEqual([]);
  });

  it("matches by title when the issuer is reworded, and restores the year", () => {
    const { cleanPatch } = run([certB, { title: "A", issuer: "X Inc.", year: "1999" }]);
    expect(cleanPatch.certifications?.[1].year).toBe("2020");
  });

  it("keeps duplicate titles with different years unflagged when reordered unchanged", () => {
    const renewals = [certA, { ...certA, year: "2023" }];
    const { cleanPatch, report } = run([renewals[1], renewals[0]], makeCv({ certifications: renewals }));
    expect(cleanPatch.certifications).toEqual([renewals[1], renewals[0]]);
    expect(report.rejectedVerifiedEdits).toEqual([]);
    expect(report.flaggedInventions).toEqual([]);
  });

  it("restores a real year change on the right entry after a reorder", () => {
    const { cleanPatch, report } = run([certB, { ...certA, year: "2024" }]);
    expect(cleanPatch.certifications).toEqual([certB, certA]);
    expect(report.rejectedVerifiedEdits.map((r) => r.proposed)).toEqual(["2024"]);
  });
});

const oldRole: ExperienceEntry = {
  company: "Acme", role: "Developer", startDate: "2020-01", endDate: "2021-12",
  location: "Rome", description: "• Built internal tools",
};
const newRole: ExperienceEntry = {
  company: "Acme", role: "Lead", startDate: "2022-01", endDate: null,
  location: "", description: "• Led the tools group",
};

describe("claim order between full and fallback matches (AC2)", () => {
  const cv = makeCv({ experience: [oldRole] });

  it.each([
    ["prepended", [newRole, oldRole], 0],
    ["appended", [oldRole, newRole], 1],
  ])("lets a new role %s at the same company keep its own dates and location", (_, experience, at) => {
    const { cleanPatch, report } = validatePatch({ experience }, cv);
    expect(cleanPatch.experience).toEqual(experience);
    expect(cleanPatch.experience?.[at]).toEqual(newRole);
    expect(report.rejectedVerifiedEdits).toEqual([]);
  });

  it("keeps the old entry's claim when its description is rewritten too", () => {
    const rewritten = { ...oldRole, location: "", description: "• Built and ran internal tools" };
    const { cleanPatch } = validatePatch({ experience: [newRole, rewritten] }, cv);
    expect(cleanPatch.experience).toEqual([newRole, { ...rewritten, location: "Rome" }]);
  });

  it("prefers the matching dates when a new stint has the same company and role", () => {
    const secondStint = { ...newRole, role: "Developer" };
    const rewritten = { ...oldRole, description: "• Rewritten" };
    const { cleanPatch, report } = validatePatch({ experience: [secondStint, rewritten] }, cv);
    expect(cleanPatch.experience).toEqual([secondStint, rewritten]);
    expect(report.rejectedVerifiedEdits).toEqual([]);
  });

  it("gives a fallback claim to the claimant whose dates match", () => {
    const renamed = { ...oldRole, role: "Engineer", location: "" };
    const { cleanPatch } = validatePatch({ experience: [newRole, renamed] }, cv);
    expect(cleanPatch.experience).toEqual([newRole, { ...renamed, location: "Rome" }]);
  });

  it("associates neither of two fallback claimants the dates cannot separate", () => {
    const first = { ...newRole, role: "Lead" };
    const second = { ...newRole, role: "Manager" };
    const { cleanPatch, report } = validatePatch({ experience: [first, second] }, cv);
    expect(cleanPatch.experience).toEqual([first, second]);
    expect(report.rejectedVerifiedEdits).toEqual([]);
  });
});
