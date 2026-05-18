import { generateCards } from "@/lib/gemini";

export async function POST(request: Request) {
  let targets: unknown;
  try {
    const body = await request.json();
    targets = (body as { targets?: unknown })?.targets;
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (
    !Array.isArray(targets) ||
    targets.length === 0 ||
    !targets.every((t) => typeof t === "string" && t.trim() !== "")
  ) {
    return Response.json(
      {
        error: "Request body must include a non-empty 'targets' string array.",
      },
      { status: 400 },
    );
  }

  try {
    const cards = await generateCards(
      (targets as string[]).map((t) => t.trim()),
    );
    return Response.json({ cards });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Card generation failed.";
    return Response.json({ error: message }, { status: 500 });
  }
}
