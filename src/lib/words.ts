import { readFile } from "node:fs/promises";
import path from "node:path";

// The word list is read from a file — kotoba.md by default, or whatever
// the KOTOBA_FILE environment variable points to. The file is edited by
// hand; Kotoba only reads it.

const DEFAULT_FILE = "kotoba.md";

// Relative KOTOBA_FILE paths resolve from the project root.
function filePath(): string {
  const configured = process.env.KOTOBA_FILE?.trim();
  const file = configured || DEFAULT_FILE;
  return path.isAbsolute(file) ? file : path.join(process.cwd(), file);
}

export async function getWords(): Promise<string[]> {
  const raw = await readFile(filePath(), "utf8");
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"));
}
