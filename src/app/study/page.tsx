"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Flashcard } from "@/components/Flashcard";
import {
  getSessionSize,
  loadProgress,
  pickLeastLearned,
  recordLearned,
} from "@/lib/progress";
import type { Card } from "@/lib/types";

type Phase = "loading" | "studying" | "done" | "error";

export default function StudyPage() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [errorMsg, setErrorMsg] = useState("");
  const [queue, setQueue] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [card, setCard] = useState<Card | null>(null);
  const [cardError, setCardError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [sessionKey, setSessionKey] = useState(0);

  // Step 1: load the word list and pick the least-learned items.
  useEffect(() => {
    let cancelled = false;
    setPhase("loading");
    setIndex(0);
    setQueue([]);
    setCard(null);
    setCardError("");
    (async () => {
      try {
        const res = await fetch("/api/targets");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load words.");
        const items: string[] = data.items ?? [];
        if (items.length === 0) {
          throw new Error("kotoba.md has no words yet — add some lines to it.");
        }
        const size = Math.min(getSessionSize(), items.length);
        const picked = pickLeastLearned(items, loadProgress(), size);
        if (cancelled) return;
        setQueue(picked);
        setPhase("studying");
      } catch (e) {
        if (cancelled) return;
        setErrorMsg(e instanceof Error ? e.message : "Something went wrong.");
        setPhase("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sessionKey]);

  // Step 2: generate the card for the current target.
  const target = queue[index];
  useEffect(() => {
    if (phase !== "studying" || !target) return;
    let cancelled = false;
    setCard(null);
    setCardError("");
    (async () => {
      try {
        const res = await fetch("/api/generate-card", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ target }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Card generation failed.");
        if (cancelled) return;
        setCard(data.card as Card);
      } catch (e) {
        if (cancelled) return;
        setCardError(
          e instanceof Error ? e.message : "Card generation failed.",
        );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [phase, target, attempt]);

  const advance = useCallback(
    (markLearned: boolean) => {
      if (markLearned && target) recordLearned(target);
      if (index + 1 >= queue.length) {
        setPhase("done");
      } else {
        setIndex((i) => i + 1);
      }
    },
    [target, index, queue.length],
  );

  const restart = useCallback(() => setSessionKey((k) => k + 1), []);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-6 py-10">
      <header className="mb-6 flex items-center justify-between">
        <Link
          href="/"
          className="text-sm text-muted transition-colors hover:text-foreground"
        >
          ← Kotoba
        </Link>
        {phase === "studying" && (
          <span className="text-sm text-muted">
            Card {index + 1} of {queue.length}
          </span>
        )}
      </header>

      {phase === "loading" && (
        <Centered>
          <Spinner />
          <p className="text-muted">Preparing your session…</p>
        </Centered>
      )}

      {phase === "error" && (
        <Centered>
          <p className="text-lg font-medium">Couldn&apos;t start the session</p>
          <p className="max-w-sm text-sm text-muted">{errorMsg}</p>
          <Link
            href="/"
            className="rounded-full bg-sakura px-6 py-2.5 text-sm font-medium text-white"
          >
            Back home
          </Link>
        </Centered>
      )}

      {phase === "studying" && (
        <div className="flex flex-1 flex-col">
          {!card && !cardError && (
            <Centered>
              <Spinner />
              <p className="text-muted">
                Generating a card for{" "}
                <span className="font-medium text-foreground">{target}</span>…
              </p>
            </Centered>
          )}

          {cardError && (
            <Centered>
              <p className="text-lg font-medium">Card generation failed</p>
              <p className="max-w-sm text-sm text-muted">{cardError}</p>
              <div className="flex gap-3">
                <button
                  onClick={() => setAttempt((a) => a + 1)}
                  className="rounded-full bg-sakura px-6 py-2.5 text-sm font-medium text-white"
                >
                  Retry
                </button>
                <button
                  onClick={() => advance(false)}
                  className="rounded-full border border-border bg-card px-6 py-2.5 text-sm font-medium"
                >
                  Skip
                </button>
              </div>
            </Centered>
          )}

          {card && (
            <>
              <Flashcard card={card} />
              <button
                onClick={() => advance(true)}
                className="mt-6 h-12 w-full rounded-full bg-sakura text-sm font-medium text-white transition-opacity hover:opacity-90"
              >
                {index + 1 >= queue.length ? "Finish session" : "Got it — next"}
              </button>
            </>
          )}
        </div>
      )}

      {phase === "done" && (
        <Centered>
          <p className="text-2xl font-bold">お疲れさま！</p>
          <p className="text-muted">
            Session complete — you studied {queue.length}{" "}
            {queue.length === 1 ? "item" : "items"}.
          </p>
          <div className="flex gap-3">
            <button
              onClick={restart}
              className="rounded-full bg-sakura px-6 py-2.5 text-sm font-medium text-white"
            >
              Study again
            </button>
            <Link
              href="/"
              className="rounded-full border border-border bg-card px-6 py-2.5 text-sm font-medium"
            >
              Back home
            </Link>
          </div>
        </Centered>
      )}
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 py-20 text-center">
      {children}
    </div>
  );
}

function Spinner() {
  return (
    <span className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-sakura" />
  );
}
