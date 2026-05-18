import { getWords, saveWords } from "@/lib/words";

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

export async function PUT(request: Request) {
  let words: unknown;
  try {
    const body = await request.json();
    words = (body as { words?: unknown })?.words;
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!Array.isArray(words) || !words.every((w) => typeof w === "string")) {
    return Response.json(
      { error: "Request body must include a 'words' string array." },
      { status: 400 },
    );
  }

  try {
    const saved = await saveWords(words as string[]);
    return Response.json({ words: saved });
  } catch {
    return Response.json(
      { error: "Could not save the word source file." },
      { status: 500 },
    );
  }
}
