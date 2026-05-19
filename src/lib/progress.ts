import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ProgressMap } from "./types";

// Learn progress lives in progress.json. All access goes through
// getProgress/recordLearned so the storage could move elsewhere later
// without touching the routes or UI.

const FILE_NAME = "progress.json";

function filePath(): string {
  return path.join(process.cwd(), FILE_NAME);
}

export async function getProgress(): Promise<ProgressMap> {
  try {
    const raw = await readFile(filePath(), "utf8");
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as ProgressMap;
    }
    return {};
  } catch {
    // No file yet, or unreadable — start from empty progress.
    return {};
  }
}

export async function recordLearned(targets: string[]): Promise<ProgressMap> {
  const progress = await getProgress();
  const now = new Date().toISOString();
  for (const target of targets) {
    const word = target.trim();
    if (!word) continue;
    const existing = progress[word] ?? { count: 0, lastLearnedAt: "" };
    progress[word] = {
      ...existing,
      count: existing.count + 1,
      lastLearnedAt: now,
    };
  }
  await writeFile(filePath(), `${JSON.stringify(progress, null, 2)}\n`, "utf8");
  return progress;
}

export async function setMastered(
  target: string,
  mastered: boolean,
): Promise<ProgressMap> {
  const progress = await getProgress();
  const word = target.trim();
  if (word) {
    const existing = progress[word] ?? { count: 0, lastLearnedAt: "" };
    if (mastered) {
      progress[word] = { ...existing, mastered: true };
    } else {
      // Drop the flag entirely so the file stays clean.
      progress[word] = {
        count: existing.count,
        lastLearnedAt: existing.lastLearnedAt,
      };
    }
  }
  await writeFile(filePath(), `${JSON.stringify(progress, null, 2)}\n`, "utf8");
  return progress;
}
