import fs from 'fs/promises';
import path from 'path';

// Resolved lazily so the location follows the process working directory.
function statsFile(): string {
  return path.join(process.cwd(), 'data', 'stats.json');
}

type Stats = {
  cv_created: number;
  ai_messages: number;
  pdf_uploaded: number;
  ats_tests: number;
  ats_lint_checks: number;
  // AI Optimize token accounting ( Cluster D -40% success metric )
  ai_optimize_prompt_tokens: number;
  ai_optimize_completion_tokens: number;
  ai_optimize_snapshot_tokens: number;
  ai_optimize_full_json_tokens_avoided: number;
  [key: string]: number;
};

async function getStats(): Promise<Stats> {
  try {
    const data = await fs.readFile(statsFile(), 'utf-8');
    return JSON.parse(data) as Stats;
  } catch {
    // If file doesn't exist or is invalid, return empty defaults
    return {
      cv_created: 0,
      ai_messages: 0,
      pdf_uploaded: 0,
      ats_tests: 0,
      ats_lint_checks: 0,
      jd_analyze: 0,
      ai_optimize_prompt_tokens: 0,
      ai_optimize_completion_tokens: 0,
      ai_optimize_snapshot_tokens: 0,
      ai_optimize_full_json_tokens_avoided: 0,
    };
  }
}

export async function incrementCounter(metric: keyof Stats) {
  await addToCounter(metric, 1);
}

/**
 * Tail of the in-process write queue. Every update is chained onto it, so the
 * read-modify-write cycles never interleave and no increment is lost.
 * Scope: one process (the app ships as a single container); a multi-replica
 * deployment would need a shared store, as noted in lib/rate-limit.ts.
 */
let writeQueue: Promise<void> = Promise.resolve();

async function applyDelta(metric: keyof Stats, delta: number): Promise<void> {
  const file = statsFile();
  // Write to a temp file in the same directory, then rename: readers never see
  // a half-written stats.json and a crash cannot truncate the real file.
  const tempFile = `${file}.${process.pid}.tmp`;
  try {
    const stats = await getStats();
    stats[metric] = (stats[metric] || 0) + delta;

    // Ensure directory exists
    await fs.mkdir(path.dirname(file), { recursive: true });

    const payload = JSON.stringify(stats, null, 2);
    await fs.writeFile(tempFile, payload);
    try {
      await fs.rename(tempFile, file);
    } catch (renameError) {
      // A single-file bind mount cannot be replaced by rename (EBUSY/EXDEV):
      // fall back to a direct write so counting keeps working there.
      const code = (renameError as NodeJS.ErrnoException).code;
      if (code !== 'EBUSY' && code !== 'EXDEV') throw renameError;
      await fs.writeFile(file, payload);
      await fs.rm(tempFile, { force: true });
    }
  } catch (e) {
    await fs.rm(tempFile, { force: true }).catch(() => {});
    // Fail silently in production to not break features
    console.error(`Failed to update stat ${metric}`, e);
  }
}

/**
 * Adds an arbitrary delta to a numeric counter.
 * Used for token accounting where each request contributes a variable amount.
 * Updates are serialized through an in-process queue; failures are logged, not thrown.
 */
export function addToCounter(metric: keyof Stats, delta: number): Promise<void> {
  const update = writeQueue.then(() => applyDelta(metric, delta));
  writeQueue = update;
  return update;
}
