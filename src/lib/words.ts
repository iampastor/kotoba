import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

// The word list is read from a file — kotoba.md by default, or whatever
// the KOTOBA_FILE environment variable points to. All access goes through
// getWords/saveWords so the storage stays swappable.

const DEFAULT_FILE = "kotoba.md";

const HEADER = [
  "# Kotoba study list — one word or grammar point per line.",
  '# Lines starting with "#" and blank lines are ignored.',
].join("\n");

// Relative KOTOBA_FILE paths resolve from the project root.
function filePath(): string {
  const configured = process.env.KOTOBA_FILE?.trim();
  const file = configured || DEFAULT_FILE;
  return path.isAbsolute(file) ? file : path.join(process.cwd(), file);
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
