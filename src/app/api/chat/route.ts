import { askAboutCard } from "@/lib/chat";
import type { Card, ChatMessage } from "@/lib/types";

function isChatMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== "object") return false;
  const m = value as Record<string, unknown>;
  return (
    (m.role === "user" || m.role === "model") && typeof m.text === "string"
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const card = (body as { card?: unknown })?.card;
  const messages = (body as { messages?: unknown })?.messages;

  if (!card || typeof card !== "object") {
    return Response.json(
      { error: "Request body must include a 'card'." },
      { status: 400 },
    );
  }
  if (
    !Array.isArray(messages) ||
    messages.length === 0 ||
    !messages.every(isChatMessage)
  ) {
    return Response.json(
      { error: "Request body must include a non-empty 'messages' array." },
      { status: 400 },
    );
  }

  try {
    const reply = await askAboutCard(card as Card, messages as ChatMessage[]);
    return Response.json({ reply });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Chat request failed.";
    return Response.json({ error: message }, { status: 500 });
  }
}
