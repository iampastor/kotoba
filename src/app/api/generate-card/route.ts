import { generateCard } from "@/lib/gemini";

export async function POST(request: Request) {
  let target: unknown;
  try {
    const body = await request.json();
    target = (body as { target?: unknown })?.target;
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (typeof target !== "string" || target.trim() === "") {
    return Response.json(
      { error: "Missing 'target' in request body." },
      { status: 400 },
    );
  }

  try {
    const card = await generateCard(target.trim());
    return Response.json({ card });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Card generation failed.";
    return Response.json({ error: message }, { status: 500 });
  }
}
