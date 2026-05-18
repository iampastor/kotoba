import type { ProgressMap } from "./types";

const PROGRESS_KEY = "kotoba:progress";
const SESSION_SIZE_KEY = "kotoba:sessionSize";

export function loadProgress(): ProgressMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    return raw ? (JSON.parse(raw) as ProgressMap) : {};
  } catch {
    return {};
  }
}

export function recordLearned(targets: string[]): void {
  if (targets.length === 0) return;
  const progress = loadProgress();
  const now = new Date().toISOString();
  for (const target of targets) {
    const previous = progress[target]?.count ?? 0;
    progress[target] = { count: previous + 1, lastLearnedAt: now };
  }
  window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
}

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
