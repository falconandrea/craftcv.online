import type { GroundingReport, EntrySection } from "./types";

/** Comparison key over every field of an entry, independent of key order. */
export function entryKey(entry: object): string {
  return JSON.stringify(Object.entries(entry).filter(([, value]) => value !== undefined).sort());
}

/**
 * Indexes of the current CV entries that the report names as removed. The CV
 * may have changed since the proposal, so an entry is matched on its whole
 * content and only when exactly one current entry has it.
 */
export function removedIndexes(
  section: EntrySection,
  entries: object[],
  report: GroundingReport | undefined,
): Set<number> {
  const keys = entries.map(entryKey);
  const indexes = new Set<number>();
  for (const flag of report?.flaggedInventions ?? []) {
    if (flag.removedEntry?.section !== section) continue;
    const key = entryKey(flag.removedEntry.entry);
    const index = keys.indexOf(key);
    if (index !== -1 && keys.lastIndexOf(key) === index) indexes.add(index);
  }
  return indexes;
}
