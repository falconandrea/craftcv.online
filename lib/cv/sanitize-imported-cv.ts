/**
 * Server-side shape guard for CV data extracted from a PDF by the LLM.
 *
 * The model output is untrusted: any field can be missing, null, a wrong type
 * or a malformed array. This module coerces it into the `Partial<CVState>`
 * shape the client store expects, so only well-formed objects and arrays reach
 * the browser. A section that is missing or malformed is omitted (not
 * defaulted). A section the model returned as a well-formed but empty array is
 * kept as `[]`, because the prompt tells the model to use `[]` for sections
 * absent from the PDF and an import replaces those sections of the CV, exactly
 * as a JSON import does. An empty summary is omitted so it never blanks one.
 *
 * Pure and dependency-free of client code: safe to import from route handlers.
 */

import type {
  Certification,
  CustomSection,
  CVState,
  Education,
  ExperienceEntry,
  Language,
  PersonalInfo,
  Project,
} from "@/state/types";
import { displayUrl } from "@/lib/url";

type RawRecord = Record<string, unknown>;

function isRecord(value: unknown): value is RawRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** Keeps an optional text field out of the result when it carries nothing. */
function optionalText(value: unknown): string | undefined {
  return toText(value) || undefined;
}

/**
 * Maps every record in `value`, dropping non-records and fully empty entries.
 * Returns undefined only when `value` is not an array; an array that ends up
 * empty is returned as `[]`.
 */
function mapEntries<T extends object>(
  value: unknown,
  map: (record: RawRecord) => T,
): T[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value
    .filter(isRecord)
    .map(map)
    .filter((entry) => Object.values(entry).some((field) => typeof field === "string" && field !== ""));
}

function sanitizePersonalInfo(value: unknown): PersonalInfo | undefined {
  if (!isRecord(value)) return undefined;
  const info: PersonalInfo = {
    fullName: toText(value.fullName),
    location: toText(value.location),
    email: toText(value.email),
    phone: toText(value.phone),
    timezone: toText(value.timezone),
    links: Array.isArray(value.links)
      ? value.links.map(toText).filter((link) => link !== "")
      : [],
  };
  return info;
}

function sanitizeCustomSection(value: unknown): CustomSection | undefined {
  if (!isRecord(value)) return undefined;
  return { title: toText(value.title) || "Interests", content: toText(value.content) };
}

/** Comparison key: same page regardless of protocol, "www.", case or trailing slash. */
function urlKey(url: string): string {
  return displayUrl(url).replace(/\/+$/, "").toLowerCase();
}

/** Counts whole-URL matches: "a.dev" is not counted inside "a.dev/projects" or "me@a.dev". */
function countUrl(key: string, text: string): number {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const plainText = text.toLowerCase().replace(/https?:\/\//g, "").replace(/\bwww\./g, "");
  return [...plainText.matchAll(new RegExp(`(?<![\\w@./-])${escaped}/?(?![\\w/?#=-]|\\.\\w)`, "g"))].length;
}

/**
 * Drops the project URLs the model also listed as personal links. A URL the PDF
 * shows more than once stays: it can be both a contact link and a project link.
 */
function dropProjectLinks(links: string[], projects: Project[], sourceText: string): string[] {
  const projectKeys = new Set(projects.map((project) => urlKey(project.link)).filter(Boolean));
  return links.filter((link) => {
    const key = urlKey(link);
    return !projectKeys.has(key) || countUrl(key, sourceText) > 1;
  });
}

/** @param sourceText - Text extracted from the PDF, used to tell contact links from project links. */
export function sanitizeImportedCV(raw: unknown, sourceText = ""): Partial<CVState> {
  if (!isRecord(raw)) return {};

  const result: Partial<CVState> = {};

  const personalInfo = sanitizePersonalInfo(raw.personalInfo);
  if (personalInfo) result.personalInfo = personalInfo;

  const summary = toText(raw.summary);
  if (summary) result.summary = summary;

  const experience = mapEntries<ExperienceEntry>(raw.experience, (item) => ({
    company: toText(item.company),
    role: toText(item.role),
    startDate: toText(item.startDate),
    endDate: typeof item.endDate === "string" ? item.endDate.trim() : null,
    location: optionalText(item.location),
    description: toText(item.description),
    tldr: optionalText(item.tldr),
  }));
  if (experience) result.experience = experience;

  const education = mapEntries<Education>(raw.education, (item) => ({
    degree: toText(item.degree),
    institution: toText(item.institution),
    location: toText(item.location),
    year: toText(item.year),
  }));
  if (education) result.education = education;

  if (Array.isArray(raw.skills)) {
    result.skills = raw.skills.map(toText).filter((skill) => skill !== "");
  }

  const certifications = mapEntries<Certification>(raw.certifications, (item) => ({
    title: toText(item.title),
    issuer: toText(item.issuer),
    year: optionalText(item.year),
  }));
  if (certifications) result.certifications = certifications;

  const projects = mapEntries<Project>(raw.projects, (item) => ({
    name: toText(item.name),
    role: toText(item.role),
    link: toText(item.link),
    description: toText(item.description),
    tldr: optionalText(item.tldr),
  }));
  if (projects) result.projects = projects;
  if (personalInfo && projects) {
    personalInfo.links = dropProjectLinks(personalInfo.links, projects, sourceText);
  }

  const languages = mapEntries<Language>(raw.languages, (item) => ({
    language: toText(item.language),
    proficiency: toText(item.proficiency),
  }));
  if (languages) result.languages = languages;

  const customSection = sanitizeCustomSection(raw.customSection);
  if (customSection) result.customSection = customSection;

  if (raw.cvLanguage === "it" || raw.cvLanguage === "en") {
    result.cvLanguage = raw.cvLanguage;
  }

  return result;
}

/**
 * True when the sanitized data carries something worth importing. Empty
 * sections and the language alone do not count: an all-empty extraction means
 * the model found nothing (or the text was an injection attempt).
 */
export function hasImportedContent(data: Partial<CVState>): boolean {
  const info = data.personalInfo;
  return Boolean(
    (info && (info.fullName || info.location || info.email || info.phone || info.timezone || info.links.length > 0)) ||
    data.summary ||
    data.experience?.length ||
    data.education?.length ||
    data.skills?.length ||
    data.certifications?.length ||
    data.projects?.length ||
    data.languages?.length ||
    data.customSection?.content,
  );
}
