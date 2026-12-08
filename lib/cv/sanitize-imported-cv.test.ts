import { describe, it, expect, vi } from "vitest";
import { hasImportedContent, sanitizeImportedCV } from "./sanitize-imported-cv";
import { applyImportedCV, type ImportedCVSetters } from "./apply-imported-cv";
import { parseJsonObject } from "@/lib/ai/parse-model-response";

describe("sanitizeImportedCV", () => {
  it("returns an empty object for non-object model output", () => {
    expect(sanitizeImportedCV(null)).toEqual({});
    expect(sanitizeImportedCV("text")).toEqual({});
    expect(sanitizeImportedCV([1, 2])).toEqual({});
  });

  it("recovers the extraction after a garbage prefix containing a stray brace", () => {
    const raw = '{#start#\n{"summary":"Backend engineer.","skills":["Go","SQL"]}';
    expect(sanitizeImportedCV(parseJsonObject(raw))).toEqual({
      summary: "Backend engineer.",
      skills: ["Go", "SQL"],
    });
  });

  it("drops malformed sections instead of forwarding them", () => {
    const result = sanitizeImportedCV({
      personalInfo: "Ada",
      summary: 42,
      experience: "none",
      education: { degree: "BSc" },
      skills: [null, 3, " Go ", ""],
      certifications: [null, "x", { title: "AWS", issuer: "Amazon", year: 2020 }],
      projects: [{}],
      languages: [{ language: "English", proficiency: 5 }],
      customSection: ["bad"],
      cvLanguage: "fr",
    });
    expect(result).toEqual({
      skills: ["Go"],
      certifications: [{ title: "AWS", issuer: "Amazon", year: undefined }],
      projects: [],
      languages: [{ language: "English", proficiency: "" }],
    });
  });

  it("keeps well-formed empty arrays so an import replaces the sections the PDF lacks", () => {
    expect(sanitizeImportedCV({ experience: [], skills: [], projects: [null] })).toEqual({
      experience: [], skills: [], projects: [],
    });
  });

  it("keeps well-formed sections, including customSection and a null end date", () => {
    const result = sanitizeImportedCV({
      cvLanguage: "it",
      personalInfo: { fullName: "Ada", email: "ada@example.com", links: ["github.com/ada", 7] },
      experience: [
        { company: "Acme", role: "Dev", startDate: "2021-03", endDate: null, description: "• Built APIs" },
      ],
      customSection: { title: "Volunteering", content: "Mentor" },
    });
    expect(result.cvLanguage).toBe("it");
    expect(result.personalInfo).toEqual({
      fullName: "Ada", location: "", email: "ada@example.com", phone: "", timezone: "",
      links: ["github.com/ada"],
    });
    expect(result.experience?.[0]).toMatchObject({ company: "Acme", endDate: null, description: "• Built APIs" });
    expect(result.customSection).toEqual({ title: "Volunteering", content: "Mentor" });
  });

  it("defaults a missing custom section title", () => {
    expect(sanitizeImportedCV({ customSection: { content: "Chess" } }).customSection)
      .toEqual({ title: "Interests", content: "Chess" });
  });
});

describe("hasImportedContent", () => {
  it("is false for empty sections and a bare language", () => {
    expect(hasImportedContent(sanitizeImportedCV({}))).toBe(false);
    expect(hasImportedContent(sanitizeImportedCV({
      cvLanguage: "en", personalInfo: {}, experience: [], skills: [], customSection: { title: "Interests", content: "" },
    }))).toBe(false);
  });

  it("is true as soon as one section carries content", () => {
    expect(hasImportedContent({ skills: ["Go"] })).toBe(true);
    expect(hasImportedContent(sanitizeImportedCV({ personalInfo: { fullName: "Ada" } }))).toBe(true);
  });
});

describe("applyImportedCV", () => {
  function setters() {
    const fns = {
      setPersonalInfo: vi.fn(), setSummary: vi.fn(), setExperience: vi.fn(), setSkills: vi.fn(),
      setCertifications: vi.fn(), setProjects: vi.fn(), setEducation: vi.fn(), setLanguages: vi.fn(),
      setCustomSection: vi.fn(), setCVLanguage: vi.fn(),
    } satisfies ImportedCVSetters;
    return fns;
  }

  it("applies customSection and normalizes contacts", () => {
    const store = setters();
    applyImportedCV({
      personalInfo: { fullName: "Ada", location: "", email: "", phone: "", timezone: "", links: ["github.com/ada"] },
      customSection: { title: "Interests", content: "Chess" },
      cvLanguage: "en",
    }, store);
    expect(store.setCustomSection).toHaveBeenCalledWith({ title: "Interests", content: "Chess" });
    expect(store.setPersonalInfo).toHaveBeenCalledWith(
      expect.objectContaining({ links: ["https://github.com/ada"] })
    );
    expect(store.setCVLanguage).toHaveBeenCalledWith("en");
  });

  it("leaves sections absent from the data untouched", () => {
    const store = setters();
    applyImportedCV({ skills: ["Go"] }, store);
    expect(store.setSkills).toHaveBeenCalledWith(["Go"]);
    expect(store.setSummary).not.toHaveBeenCalled();
    expect(store.setExperience).not.toHaveBeenCalled();
    expect(store.setCustomSection).not.toHaveBeenCalled();
    expect(store.setPersonalInfo).not.toHaveBeenCalled();
  });
});
