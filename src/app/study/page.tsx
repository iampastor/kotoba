"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Flashcard } from "@/components/Flashcard";
import { CardChat } from "@/components/CardChat";
import { pickLeastLearned, SESSION_SIZE } from "@/lib/session";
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
  const [masteredSet, setMasteredSet] = useState<Set<string>>(new Set());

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
    setMasteredSet(new Set());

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
          throw new Error("Your word list is empty — add some words to kotoba.md.");
        }
        const progress: ProgressMap = progressData.progress ?? {};
        const mastered = new Set(
          Object.entries(progress)
            .filter(([, entry]) => entry?.mastered)
            .map(([word]) => word),
        );
        const learnable = words.filter((word) => !mastered.has(word));
        if (learnable.length === 0) {
          throw new Error(
            "You've mastered every word! Add more to kotoba.md, or unmaster some in progress.json.",
          );
        }
        const size = Math.min(SESSION_SIZE, learnable.length);
        const picked = pickLeastLearned(learnable, progress, size);
        if (cancelled) return;
        setMasteredSet(mastered);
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
  // Words mastered during this session.
  const masteredCount = queue.filter((t) => masteredSet.has(t)).length;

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

  async function toggleMastered(target: string) {
    const next = !masteredSet.has(target);
    setMasteredSet((prev) => {
      const updated = new Set(prev);
      if (next) updated.add(target);
      else updated.delete(target);
      return updated;
    });
    try {
      const res = await fetch("/api/progress", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target, mastered: next }),
      });
      if (!res.ok) throw new Error("Request failed.");
    } catch {
      // Revert the optimistic change if the save failed.
      setMasteredSet((prev) => {
        const updated = new Set(prev);
        if (next) updated.delete(target);
        else updated.add(target);
        return updated;
      });
    }
  }

  const current = cards[index] ?? null;
  const atLast = index >= queue.length - 1;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 py-10 lg:h-dvh">
      <header className="mb-6 flex shrink-0 items-center justify-between">
        <Link
          href="/"
          className="text-sm text-muted transition-colors hover:text-foreground"
        >
          ← Kotoba
        </Link>
        {phase === "studying" && (
          <span className="rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted">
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
        <div className="flex flex-1 flex-col gap-6 lg:min-h-0 lg:flex-row">
          <div className="flex h-[32rem] flex-col rounded-2xl border border-border bg-card shadow-sm lg:h-auto lg:min-h-0 lg:flex-1">
            <div className="min-h-0 flex-1 overflow-y-auto p-7 sm:p-9">
              {current ? (
                <Flashcard
                  card={current}
                  mastered={masteredSet.has(current.target)}
                  onToggleMastered={() => toggleMastered(current.target)}
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
                  <p className="text-lg font-medium">
                    This card didn&apos;t generate
                  </p>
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
                </div>
              )}
            </div>

            <div className="flex shrink-0 gap-3 border-t border-border p-4">
              <button
                onClick={goPrev}
                disabled={index === 0}
                className="h-12 flex-1 rounded-full border border-border bg-background text-sm font-medium transition-colors enabled:hover:border-foreground/30 disabled:opacity-40"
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

          {current && <CardChat card={current} />}
        </div>
      )}

      {phase === "done" && (
        <div className="mx-auto flex w-full max-w-lg flex-1 flex-col lg:min-h-0">
          <div className="text-center">
            <p className="text-2xl font-bold">お疲れさま！</p>
            <p className="mt-1 text-sm text-muted">
              You reviewed {reviewedTargets.length}{" "}
              {reviewedTargets.length === 1 ? "word" : "words"}
              {masteredCount > 0 && ` · ${masteredCount} marked as mastered`}
            </p>
          </div>

          <ul className="mt-5 flex-1 divide-y divide-border overflow-y-auto rounded-2xl border border-border bg-card shadow-sm lg:min-h-0">
            {queue.map((target, i) => {
              const card = cards[i];
              return (
                <li
                  key={`${target}-${i}`}
                  className="flex items-center gap-3 px-4 py-3"
                >
                  <div className="min-w-0 flex-1">
                    {card ? (
                      <>
                        <p className="truncate">
                          <span className="font-medium">{card.term}</span>
                          {card.reading && (
                            <span className="ml-2 text-xs text-muted">
                              {card.reading}
                            </span>
                          )}
                        </p>
                        <p className="truncate text-sm text-muted">
                          {card.meaning}
                        </p>
                      </>
                    ) : (
                      <p className="text-sm text-muted">
                        {target} — not generated
                      </p>
                    )}
                  </div>
                  {masteredSet.has(target) && (
                    <span className="shrink-0 rounded-full border border-indigo bg-indigo px-2.5 py-0.5 text-xs font-medium text-white">
                      ★ Mastered
                    </span>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="mt-5 flex flex-col items-center gap-3">
            {finished ? (
              <>
                <p className="text-sm text-muted">
                  ✓ Review recorded — learn counts updated.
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
          </div>
        </div>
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
