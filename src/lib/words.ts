import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

// The word list currently lives in kotoba.md. All access goes through
// getWords/saveWords so the storage can later move to a database without
// touching the routes or UI.

const FILE_NAME = "kotoba.md";

const HEADER = [
  "# kotoba.md — your Japanese study list",
  "# One word or grammar point per line.",
  '# Lines starting with "#" and blank lines are ignored.',
].join("\n");

function filePath(): string {
  return path.join(process.cwd(), FILE_NAME);
}

function parseWords(raw: string): string[] {
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"));
}

export async function getWords(): Promise<string[]> {
  const raw = await readFile(filePath(), "utf8");
  return parseWords(raw);
}

export async function saveWords(words: string[]): Promise<string[]> {
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const entry of words) {
    for (const line of entry.split(/[\r\n]+/)) {
      const word = line.trim();
      if (word && !word.startsWith("#") && !seen.has(word)) {
        seen.add(word);
        cleaned.push(word);
      }
    }
  }
  const content = `${HEADER}\n\n${cleaned.join("\n")}\n`;
  await writeFile(filePath(), content, "utf8");
  return cleaned;
}
