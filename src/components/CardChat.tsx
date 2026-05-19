"use client";

import { useEffect, useRef, useState } from "react";
import type { Card, ChatMessage } from "@/lib/types";

export function CardChat({ card }: { card: Card }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  // Each card gets a fresh, ephemeral conversation.
  useEffect(() => {
    setMessages([]);
    setInput("");
    setError("");
  }, [card.target]);

  // Keep the latest message in view.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, sending]);

  async function send() {
    const text = input.trim();
    if (!text || sending) return;
    const nextMessages: ChatMessage[] = [...messages, { role: "user", text }];
    setMessages(nextMessages);
    setInput("");
    setError("");
    setSending(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ card, messages: nextMessages }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Chat request failed.");
      setMessages((prev) => [...prev, { role: "model", text: data.reply }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chat request failed.");
    } finally {
      setSending(false);
    }
  }

  return (
    <aside className="flex h-[32rem] w-full flex-col rounded-2xl border border-border bg-card shadow-sm lg:h-auto lg:min-h-0 lg:w-96 lg:shrink-0">
      <header className="shrink-0 border-b border-border px-4 py-3">
        <h3 className="text-sm font-semibold">
          Ask about <span className="text-sakura">{card.term}</span>
        </h3>
      </header>

      <div
        ref={scrollRef}
        className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-4"
      >
        {messages.length === 0 && (
          <p className="text-sm text-muted">
            Ask anything about this word — usage, nuance, similar words…
          </p>
        )}
        {messages.map((message, i) => (
          <div
            key={i}
            className={
              message.role === "user"
                ? "max-w-[90%] self-end rounded-2xl bg-sakura px-3.5 py-2 text-sm text-white"
                : "max-w-[90%] self-start whitespace-pre-wrap rounded-2xl bg-background px-3.5 py-2 text-sm leading-6"
            }
          >
            {message.text}
          </div>
        ))}
        {sending && (
          <div className="max-w-[90%] self-start rounded-2xl bg-background px-3.5 py-2 text-sm text-muted">
            …
          </div>
        )}
        {error && <p className="text-sm text-sakura">{error}</p>}
      </div>

      <div className="flex shrink-0 gap-2 border-t border-border p-4">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") send();
          }}
          placeholder="Type your question…"
          disabled={sending}
          className="h-11 flex-1 rounded-xl border border-border bg-background px-4 text-sm outline-none focus:border-sakura disabled:opacity-60"
        />
        <button
          onClick={send}
          disabled={sending || input.trim() === ""}
          className="h-11 rounded-xl bg-sakura px-5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          Send
        </button>
      </div>
    </aside>
  );
}
