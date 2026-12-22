import type { CVPatch, CVState } from "@/state/types";

// The model is told to emit modified fields only, but often echoes sections back
// unchanged; keep only sections that really differ so no-op proposals offer no apply.
export function getEffectivePatch(patch: CVPatch, currentCV: CVState): CVPatch {
  const effectivePatch: CVPatch = {};
  const isDifferent = (a: unknown, b: unknown) => JSON.stringify(a) !== JSON.stringify(b);

  if (patch.summary !== undefined && isDifferent(patch.summary, currentCV.summary)) {
    effectivePatch.summary = patch.summary;
  }
  if (patch.skills !== undefined && isDifferent(patch.skills, currentCV.skills)) {
    effectivePatch.skills = patch.skills;
  }
  if (patch.experience !== undefined && isDifferent(patch.experience, currentCV.experience)) {
    effectivePatch.experience = patch.experience;
  }
  if (patch.education !== undefined && isDifferent(patch.education, currentCV.education)) {
    effectivePatch.education = patch.education;
  }
  if (patch.projects !== undefined && isDifferent(patch.projects, currentCV.projects)) {
    effectivePatch.projects = patch.projects;
  }
  if (patch.certifications !== undefined && isDifferent(patch.certifications, currentCV.certifications)) {
    effectivePatch.certifications = patch.certifications;
  }
  if (patch.languages !== undefined && isDifferent(patch.languages, currentCV.languages)) {
    effectivePatch.languages = patch.languages;
  }
  if (patch.customSection !== undefined && isDifferent(patch.customSection, currentCV.customSection)) {
    effectivePatch.customSection = patch.customSection;
  }

  return effectivePatch;
}
