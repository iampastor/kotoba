import { getProgress, recordLearned } from "@/lib/progress";

export async function GET() {
  try {
    const progress = await getProgress();
    return Response.json({ progress });
  } catch {
    return Response.json(
      { error: "Could not read progress." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  let targets: unknown;
  try {
    const body = await request.json();
    targets = (body as { targets?: unknown })?.targets;
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!Array.isArray(targets) || !targets.every((t) => typeof t === "string")) {
    return Response.json(
      { error: "Request body must include a 'targets' string array." },
      { status: 400 },
    );
  }

  try {
    const progress = await recordLearned(targets as string[]);
    return Response.json({ progress });
  } catch {
    return Response.json(
      { error: "Could not save progress." },
      { status: 500 },
    );
  }
}
