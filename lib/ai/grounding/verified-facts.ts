/**
 * Existing CV Value Extractor (legacy VerifiedFact type)
 *
 * Extracts existing dates, selected numeric values and certification identifiers.
 * Date/year values support patch protection; numeric values support metric flags.
 * This extraction does not externally verify career history.
 */

import type { CVState } from "@/state/types";
import type { VerifiedFact } from "./types";

/** Numbers with an optional percent or multiplier suffix ("40%", "3x", "1,200"). */
const NUMERIC_PATTERN = /(?<!\w)(\d[\d,.]*[%x×]?)(?!\w)/g;
const YEAR_RE = /^(19|20)\d{2}$/;

/**
 * Numeric facts in free text. Single digits are too common to protect and
 * bare years are handled as temporal facts from the date fields.
 */
function extractNumericFacts(text: string, sourcePath: string): VerifiedFact[] {
  const facts: VerifiedFact[] = [];
  for (const match of text.matchAll(NUMERIC_PATTERN)) {
    const value = match[1];
    if (value.length <= 1 || YEAR_RE.test(value)) continue;
    facts.push({ value, type: "numeric", sourcePath });
  }
  return facts;
}

/**
 * Extracts selected existing values from a CV using fields and numeric patterns.
 * Facts include: dates, years, numeric metrics, certification/education identifiers.
 */
export function extractVerifiedFacts(cv: CVState): VerifiedFact[] {
  const facts: VerifiedFact[] = [];

  // ─── Experience dates + description metrics ───────────────────────
  cv.experience.forEach((exp, i) => {
    if (exp.startDate) {
      facts.push({
        value: exp.startDate,
        type: "temporal",
        sourcePath: `experience[${i}].startDate`,
      });
    }
    if (exp.endDate) {
      facts.push({
        value: exp.endDate,
        type: "temporal",
        sourcePath: `experience[${i}].endDate`,
      });
    }

    facts.push(...extractNumericFacts(exp.description, `experience[${i}].description`));
  });

  // ─── Education years ──────────────────────────────────────────────
  cv.education.forEach((edu, i) => {
    if (edu.year) {
      facts.push({
        value: edu.year,
        type: "temporal",
        sourcePath: `education[${i}].year`,
      });
    }

    // Grades in the degree line, e.g. "110/110" in Italian grading.
    facts.push(...extractNumericFacts(edu.degree, `education[${i}].degree`));
  });

  // ─── Certification years + identity facts ─────────────────────────
  cv.certifications.forEach((cert, i) => {
    if (cert.year) {
      facts.push({
        value: cert.year,
        type: "temporal",
        sourcePath: `certifications[${i}].year`,
      });
    }

    // Cert title + issuer as composite identity fact
    if (cert.title && cert.issuer) {
      facts.push({
        value: `${cert.title} | ${cert.issuer}`,
        type: "identity",
        sourcePath: `certifications[${i}]`,
      });
    }
  });

  // ─── Project description metrics ──────────────────────────────────
  cv.projects.forEach((proj, i) => {
    facts.push(...extractNumericFacts(proj.description, `projects[${i}].description`));
  });

  return facts;
}
