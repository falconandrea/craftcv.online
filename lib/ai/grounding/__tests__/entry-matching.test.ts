import { describe, it, expect } from "vitest";
import { validatePatch } from "../validate-patch";
import { defaultCVState, type CVPatch, type CVState, type Certification, type ExperienceEntry } from "@/state/types";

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

  it("matches by title when the issuer is reworded with the same or a blanked year", () => {
    const { cleanPatch, report } = run([certB, { title: "A", issuer: "X Inc.", year: "" }]);
    expect(cleanPatch.certifications?.[1].year).toBe("2020");
    expect(terms(report.flaggedInventions, "removed")).toEqual([]);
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

const terms = (flags: Array<{ category: string; term: string }>, category: string) =>
  flags.filter((f) => f.category === category).map((f) => f.term);

describe("flags for new, removed and filled-in values (AC3-AC5, AC8)", () => {
  const degree = { degree: "BSc", institution: "Old Uni", location: "Turin", year: "2015" };

  it("flags a renamed company with changed dates as new and removed, restoring nothing", () => {
    const renamed = { ...oldRole, company: "Acme Group", startDate: "2018-01", endDate: "2022-12", location: "" };
    const { cleanPatch, report } = validatePatch({ experience: [renamed] }, makeCv({ experience: [oldRole] }));
    expect(cleanPatch.experience).toEqual([renamed]);
    expect(terms(report.flaggedInventions, "added-entry")).toEqual(["Developer @ Acme Group"]);
    expect(terms(report.flaggedInventions, "removed")).toEqual(["Developer @ Acme"]);
  });

  it("flags a renamed institution with a changed year", () => {
    const { report } = validatePatch(
      { education: [{ ...degree, institution: "New Uni", year: "2018" }] },
      makeCv({ education: [degree] }),
    );
    expect(terms(report.flaggedInventions, "added-entry")).toEqual(["BSc @ New Uni"]);
    expect(terms(report.flaggedInventions, "removed")).toEqual(["BSc @ Old Uni"]);
  });

  it("gives the single renamed leftover its location back when dates are identical", () => {
    const renamedJob = { ...oldRole, company: "Acme Group", location: "" };
    const renamedDegree = { ...degree, institution: "New Uni", location: "" };
    const { cleanPatch } = validatePatch(
      { experience: [renamedJob], education: [renamedDegree] },
      makeCv({ experience: [oldRole], education: [degree] }),
    );
    expect(cleanPatch.experience).toEqual([{ ...renamedJob, location: "Rome" }]);
    expect(cleanPatch.education).toEqual([{ ...renamedDegree, location: "Turin" }]);
  });

  it("does not guess a location when two entries are left over", () => {
    const renamed = { ...oldRole, company: "Acme Group", location: "" };
    const { cleanPatch } = validatePatch(
      { experience: [renamed, { ...renamed, company: "Other" }] },
      makeCv({ experience: [oldRole] }),
    );
    expect(cleanPatch.experience?.map((e) => e.location)).toEqual(["", ""]);
  });

  it("keeps and flags an end date added to a current job", () => {
    const current = { ...oldRole, endDate: null };
    const { cleanPatch, report } = validatePatch(
      { experience: [{ ...current, endDate: "2025-01" }] },
      makeCv({ experience: [current] }),
    );
    expect(cleanPatch.experience?.[0].endDate).toBe("2025-01");
    expect(terms(report.flaggedInventions, "added-value")).toEqual(["2025-01"]);
  });

  it("ignores an end date without a digit", () => {
    const current = { ...oldRole, endDate: null };
    const { report } = validatePatch(
      { experience: [{ ...current, endDate: "Present" }] },
      makeCv({ experience: [current] }),
    );
    expect(report.flaggedInventions).toEqual([]);
  });

  it("flags a start date, education year and certification year that were missing", () => {
    const job = { ...oldRole, startDate: "" };
    const school = { ...degree, year: "" };
    const cert = { title: "A", issuer: "X" };
    const { report } = validatePatch(
      {
        experience: [{ ...job, startDate: "2019-05" }],
        education: [{ ...school, year: "2016" }],
        certifications: [{ ...cert, year: "2022" }],
      },
      makeCv({ experience: [job], education: [school], certifications: [cert] }),
    );
    expect(terms(report.flaggedInventions, "added-value")).toEqual(["2019-05", "2016", "2022"]);
  });

  it("flags added entries in all four sections", () => {
    const project = { name: "P", role: "Author", link: "", description: "• Built it" };
    const { report } = validatePatch(
      {
        experience: [oldRole, newRole],
        education: [degree, { ...degree, degree: "MSc", institution: "Other Uni" }],
        certifications: [certA],
        projects: [project],
      },
      makeCv({ experience: [oldRole], education: [degree] }),
    );
    expect(terms(report.flaggedInventions, "added-entry")).toEqual(["Lead @ Acme", "MSc @ Other Uni", "P", "A"]);
  });

  it("names removed entries first, with the consequence, and puts none back", () => {
    const project = { name: "P", role: "Author", link: "", description: "• Built it" };
    const cv = makeCv({ experience: [oldRole], education: [degree], certifications: [certA], projects: [project] });
    const { cleanPatch, report } = validatePatch(
      { skills: ["Kubernetes"], experience: [], education: [], certifications: [], projects: [] },
      cv,
    );
    expect(cleanPatch.experience).toEqual([]);
    expect(report.flaggedInventions.slice(0, 4).map((f) => f.category)).toEqual(Array(4).fill("removed"));
    expect(report.flaggedInventions[0]).toMatchObject({
      term: "Developer @ Acme",
      message: "is missing from the proposal. Applying removes it from your CV.",
      removedEntry: { section: "experience", entry: oldRole },
    });
  });

  it("does not identify a removed entry that has an identical twin", () => {
    const { report } = validatePatch({ certifications: [certA] }, makeCv({ certifications: [certA, certA] }));
    expect(terms(report.flaggedInventions, "removed")).toEqual(["A"]);
    expect(report.flaggedInventions[0].removedEntry).toBeUndefined();
  });

  it("does not report a duplicate-identity entry as removed when an insert shifts it", () => {
    const first = { ...oldRole, description: "• One" };
    const second = { ...oldRole, description: "• Two" };
    const { report } = validatePatch(
      { experience: [newRole, { ...first, description: "• One, reworded" }, { ...second, description: "• Two, reworded" }] },
      makeCv({ experience: [first, second] }),
    );
    expect(terms(report.flaggedInventions, "removed")).toEqual([]);
    expect(terms(report.flaggedInventions, "added-entry")).toEqual(["Lead @ Acme"]);
  });
});

describe("text, metrics and style follow the association (AC5, AC6)", () => {
  const first: ExperienceEntry = { ...oldRole, description: "• Responsible for the build, cut costs by 30%" };
  const second: ExperienceEntry = {
    company: "Beta", role: "Engineer", startDate: "2018-01", endDate: "2019-12",
    location: "Milan", description: "• Built the billing service",
  };
  const alpha = { name: "Alpha", role: "Author", link: "", description: "• Worked on a parser used by 200 users" };
  const beta = { name: "Beta", role: "Author", link: "", description: "• Built a dashboard" };
  const cv = makeCv({ experience: [first, second], projects: [alpha, beta] });
  const empty = { flaggedInventions: [], needsVerification: [], rejectedVerifiedEdits: [], styleWarnings: [] };

  it("reports nothing for reordered, unchanged experience and projects", () => {
    const { report } = validatePatch({ experience: [second, first], projects: [beta, alpha] }, cv);
    expect(report).toMatchObject(empty);
  });

  it("scans an added experience for new metrics and terms", () => {
    const added = { ...newRole, company: "Gamma", role: "CTO", description: "• Cut latency by 40% with Kubernetes" };
    const { report } = validatePatch({ experience: [added, first, second] }, cv);
    expect(report.needsVerification.map((v) => v.proposed)).toEqual(["40%"]);
    expect(terms(report.flaggedInventions, "entity")).toContain("Kubernetes");
    expect(terms(report.flaggedInventions, "company")).toEqual(["Gamma"]);
    expect(terms(report.flaggedInventions, "role")).toEqual(["CTO"]);
  });

  it("scans a project inserted first and leaves the shifted ones clean", () => {
    const added = { name: "Gamma", role: "Author", link: "", description: "• Served 900 users with Terraform" };
    const { report } = validatePatch({ projects: [added, alpha, beta] }, cv);
    expect(report.needsVerification.map((v) => v.proposed)).toEqual(["900 users"]);
    expect(terms(report.flaggedInventions, "entity")).toEqual(["Terraform"]);
    expect(report.styleWarnings).toEqual([]);
  });

  it("accepts in an added entry a metric the CV already states", () => {
    const added = { ...beta, name: "Gamma", description: "• Cut costs by 30%" };
    const { report } = validatePatch({ projects: [alpha, beta, added] }, cv);
    expect(report.needsVerification).toEqual([]);
  });

  it("still warns about a passive opener on the matched entry after a reorder", () => {
    const weakened = { ...second, description: "• Responsible for the billing service" };
    const { report } = validatePatch({ experience: [weakened, first] }, cv);
    expect(report.styleWarnings.map((w) => w.original)).toEqual(["• Built the billing service"]);
  });
});

describe("a single fallback candidate with different dates is a replacement (D2)", () => {
  const degree = { degree: "BSc", institution: "Udine", location: "Udine", year: "2015" };
  const course = { title: "Project Management", issuer: "Coursera", year: "2019" };

  it("keeps the proposed values of a new role at the same company", () => {
    const lead = { ...newRole, startDate: "2022-03" };
    const current = { ...oldRole, endDate: null };
    const { cleanPatch, report } = validatePatch({ experience: [lead] }, makeCv({ experience: [current] }));
    expect(cleanPatch.experience).toEqual([lead]);
    expect(report.rejectedVerifiedEdits).toEqual([]);
    expect(terms(report.flaggedInventions, "removed")).toEqual(["Developer @ Acme"]);
    expect(terms(report.flaggedInventions, "added-entry")).toEqual(["Lead @ Acme"]);
  });

  it("does the same for a new degree and a same-titled certification", () => {
    const msc = { ...degree, degree: "MSc", location: "", year: "2018" };
    const pmi = { title: "Project Management", issuer: "PMI", year: "2024" };
    const { cleanPatch, report } = validatePatch(
      { education: [msc], certifications: [pmi] },
      makeCv({ education: [degree], certifications: [course] }),
    );
    expect(cleanPatch.education).toEqual([msc]);
    expect(cleanPatch.certifications).toEqual([pmi]);
    expect(report.rejectedVerifiedEdits).toEqual([]);
    expect(terms(report.flaggedInventions, "removed")).toEqual(["BSc @ Udine", "Project Management"]);
  });

  it.each([
    ["the same dates", { startDate: "2020-01", endDate: "2021-12" }],
    ["blanked dates", { startDate: "", endDate: null }],
    ["only the start changed", { startDate: "2019-01", endDate: "2021-12" }],
    ["only the end changed", { startDate: "2020-01", endDate: "2023-12" }],
  ])("still treats a reworded role with %s as the same entry", (_, dates) => {
    const reworded = { ...oldRole, role: "Software Developer", location: "", ...dates };
    const { cleanPatch, report } = validatePatch({ experience: [reworded] }, makeCv({ experience: [oldRole] }));
    expect(cleanPatch.experience?.[0]).toMatchObject({ startDate: "2020-01", endDate: "2021-12", location: "Rome" });
    expect(terms(report.flaggedInventions, "removed")).toEqual([]);
  });
});

describe("numbers from the model", () => {
  const degree = { degree: "BSc", institution: "Udine", location: "", year: "2021" };
  const cert = { title: "A", issuer: "X", year: "2021" };
  const asPatch = (value: unknown) => value as CVPatch;

  it("treats a numeric year as the same value as its text", () => {
    const { cleanPatch, report } = validatePatch(
      asPatch({ education: [{ ...degree, year: 2021 }], certifications: [{ ...cert, year: 2021 }] }),
      makeCv({ education: [degree], certifications: [cert] }),
    );
    expect(cleanPatch).toEqual({ education: [degree], certifications: [cert] });
    expect(report.rejectedVerifiedEdits).toEqual([]);
    expect(report.flaggedInventions).toEqual([]);
  });

  it("accepts a numeric end date, title, role and company without losing the proposal", () => {
    const current = { ...oldRole, endDate: null };
    const { cleanPatch, report } = validatePatch(
      asPatch({
        experience: [{ ...current, endDate: 2025 }, { ...newRole, role: 7, company: 42 }],
        certifications: [{ title: 365, issuer: "X" }],
      }),
      makeCv({ experience: [current] }),
    );
    expect(cleanPatch.experience?.[0].endDate).toBe("2025");
    expect(cleanPatch.certifications?.[0].title).toBe("365");
    expect(terms(report.flaggedInventions, "added-value")).toEqual(["2025"]);
  });
});

describe("removed entries that share a label or lack a part of it", () => {
  const project = { name: "P", role: "Author", link: "", description: "• One" };

  it("identifies neither of two entries with the same label", () => {
    const { report } = validatePatch(
      { projects: [{ ...project, description: "• Two, reworded" }] },
      makeCv({ projects: [project, { ...project, description: "• Two" }] }),
    );
    expect(terms(report.flaggedInventions, "removed")).toEqual(["P"]);
    expect(report.flaggedInventions[0].removedEntry).toBeUndefined();
  });

  it.each([
    [{ ...oldRole, company: "" }, "Developer"],
    [{ ...oldRole, role: "" }, "Acme"],
    [{ ...oldRole, role: "", company: "" }, "Untitled entry"],
  ])("labels %j without a dangling separator", (entry, label) => {
    const { report } = validatePatch({ experience: [] }, makeCv({ experience: [entry] }));
    expect(terms(report.flaggedInventions, "removed")).toEqual([label]);
  });
});

describe("association guards", () => {
  it("drops an ambiguous certifications section", () => {
    const renewals = [certA, { ...certA, year: "2023" }];
    const { cleanPatch, report } = validatePatch(
      { certifications: [{ ...certA, year: "2030" }, { ...certA, year: "2031" }, { ...certA, year: "2032" }].reverse() },
      makeCv({ certifications: renewals }),
    );
    expect(cleanPatch.certifications).toBeUndefined();
    expect(terms(report.flaggedInventions, "association")).toEqual(["certifications"]);
  });

  it("compares an added experience's metrics with the whole CV", () => {
    const added = { ...newRole, company: "Gamma", description: "• Cut costs by 30%" };
    const { report } = validatePatch(
      { experience: [oldRole, added] },
      makeCv({ summary: "Cut costs by 30%", experience: [oldRole] }),
    );
    expect(report.needsVerification).toEqual([]);
  });

  it("recognises reordered, unchanged stints whose locations were blanked", () => {
    const stints = [
      { ...oldRole, description: "• One" },
      { ...oldRole, location: "Turin", description: "• Two" },
    ];
    const { cleanPatch, report } = validatePatch(
      { experience: [{ ...stints[1], location: "" }, { ...stints[0], location: "" }] },
      makeCv({ experience: stints }),
    );
    expect(cleanPatch.experience).toEqual([stints[1], stints[0]]);
    expect(report.flaggedInventions).toEqual([]);
  });
});

describe("a replacement with several fallback candidates (D2)", () => {
  const developer = { ...oldRole, startDate: "2015-01", endDate: "2017-12" };
  const senior = { ...oldRole, role: "Senior", startDate: "2018-01", endDate: "2020-12" };
  const cto = { ...newRole, role: "CTO" };
  const cv = makeCv({ experience: [developer, senior] });

  it.each([
    ["one new role", [cto]],
    ["two new roles", [cto, { ...newRole, role: "VP", startDate: "2021-01" }]],
  ])("carries no dates or location over to %s", (_, experience) => {
    const { cleanPatch, report } = validatePatch({ experience }, cv);
    expect(cleanPatch.experience).toEqual(experience);
    expect(report.rejectedVerifiedEdits).toEqual([]);
    expect(terms(report.flaggedInventions, "removed")).toEqual(["Developer @ Acme", "Senior @ Acme"]);
  });

  it("does the same for a new degree at an institution with two", () => {
    const bsc = { degree: "BSc", institution: "Udine", location: "Udine", year: "2015" };
    const msc = { ...bsc, degree: "MSc", year: "2017" };
    const phd = { ...bsc, degree: "PhD", location: "", year: "2024" };
    const { cleanPatch, report } = validatePatch({ education: [phd] }, makeCv({ education: [bsc, msc] }));
    expect(cleanPatch.education).toEqual([phd]);
    expect(report.rejectedVerifiedEdits).toEqual([]);
    expect(terms(report.flaggedInventions, "removed")).toEqual(["BSc @ Udine", "MSc @ Udine"]);
  });

  it("still discards the section when two renamed roles swap dates", () => {
    const experience = [
      { ...senior, role: "Lead" },
      { ...developer, role: "Engineer" },
    ];
    const { cleanPatch, report } = validatePatch({ experience }, cv);
    expect(cleanPatch.experience).toBeUndefined();
    expect(terms(report.flaggedInventions, "association")).toEqual(["experience"]);
  });
});
