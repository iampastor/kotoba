import { readTargets } from "@/lib/kotoba";

export async function GET() {
  try {
    const items = await readTargets();
    return Response.json({ items });
  } catch {
    return Response.json(
      {
        error:
          "Could not read kotoba.md. Make sure the file exists in the project root.",
      },
      { status: 500 },
    );
  }
}
