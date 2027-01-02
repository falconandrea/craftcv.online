/**
 * Staleness detection for AI proposals.
 *
 * `applyAiPatch` replaces whole CV sections, so applying a proposal generated
 * from an older CV silently discards anything the user edited in those
 * sections in the meantime. The chat records the affected sections as they
 * were at request time; a proposal is stale when any of them differs now.
 */

import type { CVPatch, CVState } from "@/state/types";

/**
 * Every section an AI patch can replace. `satisfies` makes `tsc` fail when a new
 * CV section is missing here: without it, stale proposals would overwrite edits
 * to that section unnoticed. `cvLanguage` is a setting the AI must not change.
 */
const PATCH_SECTIONS = {
  summary: true,
  skills: true,
  experience: true,
  education: true,
  projects: true,
  certifications: true,
  languages: true,
  customSection: true,
} satisfies Record<Exclude<keyof CVPatch, "cvLanguage">, true>;
const PATCH_KEYS = Object.keys(PATCH_SECTIONS) as Array<keyof typeof PATCH_SECTIONS>;

/**
 * Copies the sections `patch` replaces out of `cv`. Deep-cloned so later edits
 * to the store cannot alter the recorded baseline.
 */
export function snapshotPatchSections(patch: CVPatch, cv: CVState): CVPatch {
  const snapshot: Record<string, unknown> = {};
  for (const key of PATCH_KEYS) {
    if (patch[key] !== undefined) snapshot[key] = structuredClone(cv[key]);
  }
  return snapshot as CVPatch;
}

/**
 * True when any section recorded in `baseSections` no longer equals the
 * current CV. A message without a recorded baseline is never stale (legacy).
 */
export function isPatchStale(baseSections: CVPatch | undefined, cv: CVState): boolean {
  if (!baseSections) return false;
  return PATCH_KEYS.some(
    (key) =>
      baseSections[key] !== undefined &&
      JSON.stringify(baseSections[key]) !== JSON.stringify(cv[key]),
  );
}
