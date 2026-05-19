import { getWords } from "@/lib/words";

export async function GET() {
  try {
    const words = await getWords();
    return Response.json({ words });
  } catch {
    return Response.json(
      {
        error:
          "Could not read the word source file. Check that it exists (KOTOBA_FILE, default kotoba.md).",
      },
      { status: 500 },
    );
  }
}
