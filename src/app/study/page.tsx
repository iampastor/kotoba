"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Flashcard } from "@/components/Flashcard";
import { getSessionSize, pickLeastLearned } from "@/lib/session";
import type { Card, ProgressMap } from "@/lib/types";

type Phase = "loading" | "generating" | "studying" | "done" | "error";

export default function StudyPage() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [errorMsg, setErrorMsg] = useState("");
  const [queue, setQueue] = useState<string[]>([]);
  const [cards, setCards] = useState<(Card | null)[]>([]);
  const [index, setIndex] = useState(0);
  const [retrying, setRetrying] = useState(false);
  const [finished, setFinished] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState("");
  const [sessionKey, setSessionKey] = useState(0);

  // Load the word list, pick a session, and generate every card up front.
  useEffect(() => {
    let cancelled = false;
    setPhase("loading");
    setErrorMsg("");
    setQueue([]);
    setCards([]);
    setIndex(0);
    setFinished(false);
    setFinishError("");

    (async () => {
      try {
        const [wordsRes, progressRes] = await Promise.all([
          fetch("/api/words"),
          fetch("/api/progress"),
        ]);
        const wordsData = await wordsRes.json();
        if (!wordsRes.ok) {
          throw new Error(wordsData.error || "Failed to load words.");
        }
        const progressData = await progressRes.json();
        if (!progressRes.ok) {
          throw new Error(progressData.error || "Failed to load progress.");
        }
        const words: string[] = wordsData.words ?? [];
        if (words.length === 0) {
          throw new Error("kotoba.md has no words yet — add some on the Manage words page.");
        }
        const progress: ProgressMap = progressData.progress ?? {};
        const size = Math.min(getSessionSize(), words.length);
        const picked = pickLeastLearned(words, progress, size);
        if (cancelled) return;
        setQueue(picked);
        setPhase("generating");

        const genRes = await fetch("/api/generate-cards", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ targets: picked }),
        });
        const genData = await genRes.json();
        if (!genRes.ok) {
          throw new Error(genData.error || "Card generation failed.");
        }

        const returned: Card[] = genData.cards ?? [];
        const byTarget = new Map<string, Card>();
        for (const card of returned) {
          if (card && typeof card.target === "string") {
            byTarget.set(card.target, card);
          }
        }
        const built = picked.map(
          (target, i) => byTarget.get(target) ?? returned[i] ?? null,
        );
        if (cancelled) return;
        setCards(built);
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

  const goPrev = useCallback(() => {
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  const goNext = useCallback(() => {
    setIndex((i) => Math.min(queue.length - 1, i + 1));
  }, [queue.length]);

  // Arrow keys navigate between cards.
  useEffect(() => {
    if (phase !== "studying") return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "ArrowLeft") goPrev();
      else if (e.key === "ArrowRight") goNext();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, goPrev, goNext]);

  const retryCard = useCallback(async () => {
    const target = queue[index];
    if (!target) return;
    setRetrying(true);
    try {
      const res = await fetch("/api/generate-cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targets: [target] }),
      });
      const data = await res.json();
      const card: Card | undefined = data.cards?.[0];
      if (!res.ok || !card) {
        throw new Error(data.error || "Card generation failed.");
      }
      setCards((prev) => {
        const next = [...prev];
        next[index] = card;
        return next;
      });
    } catch {
      // Leave the slot empty so the user can retry again.
    } finally {
      setRetrying(false);
    }
  }, [queue, index]);

  // Words whose cards generated successfully — the ones the user could review.
  const reviewedTargets = queue.filter((_, i) => cards[i]);

  async function markAllFinished() {
    setFinishing(true);
    setFinishError("");
    try {
      const res = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targets: reviewedTargets }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to save progress.");
      }
      setFinished(true);
    } catch (e) {
      setFinishError(
        e instanceof Error ? e.message : "Failed to save progress.",
      );
    } finally {
      setFinishing(false);
    }
  }

  const current = cards[index] ?? null;
  const atLast = index >= queue.length - 1;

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
            {index + 1} / {queue.length}
          </span>
        )}
      </header>

      {phase === "loading" && (
        <Centered>
          <Spinner />
          <p className="text-muted">Preparing your session…</p>
        </Centered>
      )}

      {phase === "generating" && (
        <Centered>
          <Spinner />
          <p className="text-muted">
            Generating your {queue.length} cards… this takes a moment.
          </p>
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
          {current ? (
            <Flashcard card={current} />
          ) : (
            <Centered>
              <p className="text-lg font-medium">This card didn&apos;t generate</p>
              <p className="max-w-sm text-sm text-muted">
                No card was generated for{" "}
                <span className="font-medium text-foreground">
                  {queue[index]}
                </span>
                .
              </p>
              <button
                onClick={retryCard}
                disabled={retrying}
                className="rounded-full bg-sakura px-6 py-2.5 text-sm font-medium text-white disabled:opacity-60"
              >
                {retrying ? "Retrying…" : "Retry this card"}
              </button>
            </Centered>
          )}

          <div className="mt-6 flex gap-3">
            <button
              onClick={goPrev}
              disabled={index === 0}
              className="h-12 flex-1 rounded-full border border-border bg-card text-sm font-medium transition-colors enabled:hover:bg-background disabled:opacity-40"
            >
              ← Previous
            </button>
            {atLast ? (
              <button
                onClick={() => setPhase("done")}
                className="h-12 flex-1 rounded-full bg-sakura text-sm font-medium text-white transition-opacity hover:opacity-90"
              >
                Finish →
              </button>
            ) : (
              <button
                onClick={goNext}
                className="h-12 flex-1 rounded-full bg-sakura text-sm font-medium text-white transition-opacity hover:opacity-90"
              >
                Next →
              </button>
            )}
          </div>
        </div>
      )}

      {phase === "done" && (
        <Centered>
          {finished ? (
            <>
              <p className="text-2xl font-bold">✓ お疲れさま！</p>
              <p className="max-w-sm text-muted">
                Marked {reviewedTargets.length}{" "}
                {reviewedTargets.length === 1 ? "word" : "words"} as finished —
                their learn count went up.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setSessionKey((k) => k + 1)}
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
            </>
          ) : (
            <>
              <p className="text-2xl font-bold">Session reviewed</p>
              <p className="max-w-sm text-muted">
                You went through {reviewedTargets.length}{" "}
                {reviewedTargets.length === 1 ? "card" : "cards"}. Mark them as
                finished to record this review.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={markAllFinished}
                  disabled={finishing}
                  className="rounded-full bg-sakura px-6 py-2.5 text-sm font-medium text-white disabled:opacity-60"
                >
                  {finishing ? "Saving…" : "Mark all as finished"}
                </button>
                <button
                  onClick={() => setPhase("studying")}
                  className="rounded-full border border-border bg-card px-6 py-2.5 text-sm font-medium"
                >
                  ← Back to cards
                </button>
              </div>
              {finishError && (
                <p className="text-sm text-sakura">{finishError}</p>
              )}
            </>
          )}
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
