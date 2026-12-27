import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultCVState, type CVPatch, type CVState } from "@/state/types";
import { validatePatch } from "../validate-patch";

const acme = { company: "Acme", role: "Backend Developer", startDate: "2019-02", endDate: null, description: "• Maintain Laravel APIs", tldr: "Laravel backend." };
const beta = { company: "Beta", role: "Full-Stack Developer", startDate: "2014-06", endDate: "2019-02", description: "• Built an import system\n• Maintained client sites", tldr: "Agency web work." };
const project = { name: "Tool", role: "Author", link: "", description: "• Wrote a parser" };
const cv: CVState = { ...defaultCVState, experience: [acme, beta], projects: [project] };

beforeEach(() => { vi.spyOn(console, "warn").mockImplementation(() => {}); });
afterEach(() => { vi.restoreAllMocks(); });

describe("entry text protection", () => {
  it.each(["", "  ", undefined, null])("keeps the original text when an entry comes back with description %j", (description) => {
    const patch = { experience: [{ ...acme, description: "• Build Laravel APIs" }, { ...beta, description, tldr: "" }] } as unknown as CVPatch;
    const { cleanPatch } = validatePatch(patch, cv);
    expect(cleanPatch.experience?.[0].description).toBe("• Build Laravel APIs");
    expect(cleanPatch.experience?.[1]).toEqual(beta);
  });

  it("matches by identity, so reordered entries get their own text back", () => {
    const patch: CVPatch = { experience: [{ ...beta, description: "" }, { ...acme, description: "" }] };
    expect(validatePatch(patch, cv).cleanPatch.experience).toEqual([beta, acme]);
  });

  it("discards text made up for a section the model was not shown, and keeps new entries", () => {
    const lead = { ...acme, role: "Lead", startDate: "2022-01", description: "• Lead the team" };
    const patch: CVPatch = {
      experience: [lead, { ...acme, endDate: null }, { ...beta, description: "• Built web applications" }],
      projects: [{ ...project, description: "• Invented" }],
    };
    const { cleanPatch } = validatePatch(patch, cv, []);
    expect(cleanPatch.experience?.map((e) => e.description)).toEqual([lead.description, acme.description, beta.description]);
    expect(cleanPatch.projects).toEqual([project]);
  });

  it("leaves rewrites alone in a section the model was shown", () => {
    const patch: CVPatch = { projects: [{ ...project, description: "• Built a parser" }] };
    expect(validatePatch(patch, cv, ["projects"]).cleanPatch.projects?.[0].description).toBe("• Built a parser");
  });

  it("accepts a new entry without a description", () => {
    const patch = { experience: [acme, beta, { company: "New", role: "Dev", startDate: "2024", endDate: null }] } as unknown as CVPatch;
    expect(validatePatch(patch, cv).cleanPatch.experience?.[2].description).toBe("");
  });
});
