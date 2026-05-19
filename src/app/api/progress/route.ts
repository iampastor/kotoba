import { getProgress, recordLearned, setMastered } from "@/lib/progress";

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

export async function PUT(request: Request) {
  let target: unknown;
  let mastered: unknown;
  try {
    const body = await request.json();
    target = (body as { target?: unknown })?.target;
    mastered = (body as { mastered?: unknown })?.mastered;
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (typeof target !== "string" || target.trim() === "") {
    return Response.json(
      { error: "Request body must include a 'target' string." },
      { status: 400 },
    );
  }
  if (typeof mastered !== "boolean") {
    return Response.json(
      { error: "Request body must include a 'mastered' boolean." },
      { status: 400 },
    );
  }

  try {
    const progress = await setMastered(target, mastered);
    return Response.json({ progress });
  } catch {
    return Response.json(
      { error: "Could not save progress." },
      { status: 500 },
    );
  }
}
