import type { ProgressMap } from "./types";

// Client-side helpers for setting up a study session. Session size is a
// small UI preference, so it stays in localStorage.

const SESSION_SIZE_KEY = "kotoba:sessionSize";

export function getSessionSize(): number {
  if (typeof window === "undefined") return 15;
  const stored = Number(window.localStorage.getItem(SESSION_SIZE_KEY));
  return Number.isFinite(stored) && stored > 0 ? stored : 15;
}

export function setSessionSize(size: number): void {
  window.localStorage.setItem(SESSION_SIZE_KEY, String(size));
}

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function pickLeastLearned(
  targets: string[],
  progress: ProgressMap,
  count: number,
): string[] {
  // Shuffle first so ties (same learn count) are ordered randomly,
  // then stable-sort by learn count to put least-learned items first.
  const shuffled = shuffle(targets);
  shuffled.sort(
    (a, b) => (progress[a]?.count ?? 0) - (progress[b]?.count ?? 0),
  );
  return shuffled.slice(0, count);
}
