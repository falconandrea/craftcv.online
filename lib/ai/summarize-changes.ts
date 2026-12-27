/**
 * Summarize Changes
 *
 * Generates a human-readable bullet list from a CVPatch, listing ONLY the
 * items that actually differ from the user's current CV.
 *
 * Why per-item filtering matters: the AI Optimize prompt instructs the LLM
 * to return the ENTIRE array for any modified section (e.g. all experience
 * entries even when only one was edited). Listing every returned item would
 * mislead the user into thinking everything was modified. We look each item up
 * by content and surface only real changes.
 */

import type { CVState, CVPatch } from "@/state/types";

/** Deep equality via canonical JSON. Sufficient for plain CV data (no Dates/Functions). */
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Entry content regardless of key order; a blank field counts as a missing one. */
const contentKey = (entry: object, ignoreTldr = false): string =>
    JSON.stringify(
        Object.entries(entry)
            .filter(([key, value]) => value !== undefined && value !== null && value !== "" && !(ignoreTldr && key === "tldr"))
            .sort(([a], [b]) => a.localeCompare(b)),
    );

/**
 * One line per entry whose content is not in the CV yet. Entries are looked up
 * by content, not position: adding or moving one shifts all those after it.
 */
function entryLines<T extends object>(
    proposed: T[] | undefined,
    current: T[],
    heading: string,
    label: (entry: T) => string,
): string[] {
    if (!proposed) return [];

    const known = current.map((entry) => contentKey(entry));
    const knownWithoutTldr = current.map((entry) => contentKey(entry, true));
    const lines = proposed
        .filter((entry) => !known.includes(contentKey(entry)))
        .map((entry) => {
            // The diff does not show the TL;DR, so say when nothing else changed.
            const onlyTldr = knownWithoutTldr.includes(contentKey(entry, true));
            return `${heading}: ${label(entry)}${onlyTldr ? " (TL;DR only)" : ""}`;
        });

    const reordered =
        lines.length === 0 &&
        proposed.length === current.length &&
        proposed.some((entry, i) => contentKey(entry) !== known[i]);
    return reordered ? [`${heading}: order changed`] : lines;
}

/**
 * Builds the bullet-point summary shown in the PROPOSED_CHANGES panel.
 *
 * @param patch      the (already effective-filtered) patch from the LLM
 * @param currentCV  the user's live CV state, used to detect per-item changes
 * @returns human-readable change lines, one per actually-modified item
 */
export function summarizeChanges(patch: CVPatch, currentCV: CVState): string[] {
    const lines: string[] = [];

    if (patch.summary !== undefined && !same(patch.summary, currentCV.summary)) {
        lines.push("📝 Summary updated");
    }
    if (patch.skills !== undefined && !same(patch.skills, currentCV.skills)) {
        const count = patch.skills.length;
        lines.push(`🛠️ Skills: ${count} item${count !== 1 ? "s" : ""} (${patch.skills.slice(0, 3).join(", ")}${count > 3 ? "…" : ""})`);
    }
    lines.push(
        ...entryLines(patch.experience, currentCV.experience, "💼 Experience", (e) => `"${e.role}" at ${e.company}`),
        ...entryLines(patch.education, currentCV.education, "🎓 Education", (e) => `"${e.degree}" – ${e.institution}`),
        ...entryLines(patch.certifications, currentCV.certifications, "🏅 Certification", (c) => `"${c.title}" by ${c.issuer}`),
        ...entryLines(patch.projects, currentCV.projects, "🚀 Project", (p) => `"${p.name}"`),
    );
    if (patch.languages !== undefined && !same(patch.languages, currentCV.languages)) {
        const langs = patch.languages.map((l) => `${l.language} (${l.proficiency})`).join(", ");
        lines.push(`🌐 Languages: ${langs}`);
    }
    if (patch.customSection !== undefined && !same(patch.customSection, currentCV.customSection)) {
        lines.push(`✏️ Custom Section: "${patch.customSection.title}"`);
    }

    return lines;
}
