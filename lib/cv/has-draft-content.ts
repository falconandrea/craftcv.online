/**
 * Tells whether the persisted CV holds anything the user typed or imported.
 *
 * Used to ask for confirmation before an import replaces the only local draft.
 * Language and the custom section title are ignored: they have non-empty
 * defaults, so they never prove the user entered content.
 */

import type { CVState } from "@/state/types";

export function hasDraftContent(cv: CVState): boolean {
  const { personalInfo } = cv;
  return Boolean(
    personalInfo.fullName.trim() ||
      personalInfo.location.trim() ||
      personalInfo.email.trim() ||
      personalInfo.phone.trim() ||
      personalInfo.timezone.trim() ||
      personalInfo.links.some((link) => link.trim()) ||
      cv.summary.trim() ||
      cv.customSection.content.trim() ||
      cv.experience.length ||
      cv.skills.length ||
      cv.certifications.length ||
      cv.projects.length ||
      cv.education.length ||
      cv.languages.length
  );
}
