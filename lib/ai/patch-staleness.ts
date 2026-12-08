/**
 * Staleness detection for AI proposals.
 *
 * `applyAiPatch` replaces whole CV sections, so applying a proposal generated
 * from an older CV silently discards anything the user edited in those
 * sections in the meantime. The chat records the affected sections as they
 * were at request time; a proposal is stale when any of them differs now.
 */

import type { CVPatch, CVState } from "@/state/types";

/** Every section an AI patch can replace (personalInfo is never patched). */
const PATCH_KEYS = [
  "summary",
  "skills",
  "experience",
  "education",
  "projects",
  "certifications",
  "languages",
  "customSection",
] as const satisfies ReadonlyArray<keyof CVPatch>;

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
