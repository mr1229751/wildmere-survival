// save.js — the castaway's records in localStorage: best days survived, rescues, lifetime gatherings.
// Records are bests only; a run itself is never saved, so every attempt starts on the beach.

const KEY = 'wildmere-records-v1';

export function loadRecords() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        bestDays: parsed.bestDays | 0,
        rescues: parsed.rescues | 0,
        bestGathered: parsed.bestGathered | 0,
      };
    }
  } catch { /* storage unavailable: play without records */ }
  return { bestDays: 0, rescues: 0, bestGathered: 0 };
}

/** Fold a finished run into the records and persist them; returns the updated records. */
export function recordRun(records, stats, days, rescued) {
  records.bestDays = Math.max(records.bestDays, days);
  records.bestGathered = Math.max(records.bestGathered, stats.gathered);
  if (rescued) records.rescues += 1;
  try { localStorage.setItem(KEY, JSON.stringify(records)); } catch { /* ignore */ }
  return records;
}
