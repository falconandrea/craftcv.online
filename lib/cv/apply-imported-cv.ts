/**
 * Applies imported CV data (PDF extraction or JSON backup) to the store.
 *
 * Single place that maps an imported `Partial<CVState>` onto the store
 * setters, so every import path covers the same sections (including
 * `customSection`) and normalizes contacts the same way. A section that is
 * `undefined` in `data` is left untouched.
 */

import type {
  Certification,
  CustomSection,
  CVLanguage,
  CVState,
  Education,
  ExperienceEntry,
  Language,
  PersonalInfo,
  Project,
} from "@/state/types";
import { normalizeImportedPersonalInfo } from "@/lib/url";

/** The subset of store actions an import needs; the Zustand store satisfies it. */
export interface ImportedCVSetters {
  setPersonalInfo: (info: PersonalInfo) => void;
  setSummary: (summary: string) => void;
  setExperience: (experience: ExperienceEntry[]) => void;
  setSkills: (skills: string[]) => void;
  setCertifications: (certifications: Certification[]) => void;
  setProjects: (projects: Project[]) => void;
  setEducation: (education: Education[]) => void;
  setLanguages: (languages: Language[]) => void;
  setCustomSection: (customSection: CustomSection) => void;
  setCVLanguage: (language: CVLanguage) => void;
}

export function applyImportedCV(data: Partial<CVState>, setters: ImportedCVSetters): void {
  // Normalize contacts/links and fill missing phone/timezone
  if (data.personalInfo) setters.setPersonalInfo(normalizeImportedPersonalInfo(data.personalInfo));
  if (data.summary !== undefined) setters.setSummary(data.summary);
  if (data.experience) setters.setExperience(data.experience);
  if (data.skills) setters.setSkills(data.skills);
  if (data.certifications) setters.setCertifications(data.certifications);
  if (data.projects) setters.setProjects(data.projects);
  if (data.education) setters.setEducation(data.education);
  if (data.languages) setters.setLanguages(data.languages);
  if (data.customSection) setters.setCustomSection(data.customSection);
  if (data.cvLanguage === "it" || data.cvLanguage === "en") {
    setters.setCVLanguage(data.cvLanguage);
  }
}
