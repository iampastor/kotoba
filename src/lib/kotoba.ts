import { readFile } from "node:fs/promises";
import path from "node:path";

export async function readTargets(): Promise<string[]> {
  const filePath = path.join(process.cwd(), "kotoba.md");
  const raw = await readFile(filePath, "utf8");
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"));
}
