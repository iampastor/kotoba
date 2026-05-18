"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Phase = "loading" | "ready" | "error";

export default function WordsPage() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [words, setWords] = useState<string[]>([]);
  const [newWord, setNewWord] = useState("");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/words");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load words.");
        setWords(data.words ?? []);
        setPhase("ready");
      } catch (e) {
        setErrorMsg(e instanceof Error ? e.message : "Something went wrong.");
        setPhase("error");
      }
    })();
  }, []);

  function touch() {
    setDirty(true);
    setSaved(false);
  }

  function updateWord(i: number, value: string) {
    setWords((prev) => prev.map((w, idx) => (idx === i ? value : w)));
    touch();
  }

  function removeWord(i: number) {
    setWords((prev) => prev.filter((_, idx) => idx !== i));
    touch();
  }

  function addWord() {
    const word = newWord.trim();
    if (!word) return;
    setWords((prev) => (prev.includes(word) ? prev : [...prev, word]));
    setNewWord("");
    touch();
  }

  async function save() {
    setSaving(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/words", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ words }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save.");
      setWords(data.words ?? []);
      setDirty(false);
      setSaved(true);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Failed to save.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-6 py-10">
      <header className="mb-6 flex items-center justify-between">
        <Link
          href="/"
          className="text-sm text-muted transition-colors hover:text-foreground"
        >
          ← Kotoba
        </Link>
        {phase === "ready" && (
          <span className="text-sm text-muted">
            {words.length} {words.length === 1 ? "word" : "words"}
          </span>
        )}
      </header>

      <h1 className="text-2xl font-bold tracking-tight">Manage words</h1>
      <p className="mt-1.5 text-sm text-muted">
        Add, edit, or remove the entries in kotoba.md. Changes are saved back to
        the file.
      </p>

      {phase === "loading" && (
        <p className="mt-10 text-center text-muted">Loading your words…</p>
      )}

      {phase === "error" && (
        <p className="mt-10 text-center text-sm text-muted">{errorMsg}</p>
      )}

      {phase === "ready" && (
        <>
          <div className="mt-6 flex gap-2">
            <input
              value={newWord}
              onChange={(e) => setNewWord(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") addWord();
              }}
              placeholder="Add a word or grammar point…"
              className="h-11 flex-1 rounded-xl border border-border bg-card px-4 text-sm outline-none focus:border-sakura"
            />
            <button
              onClick={addWord}
              disabled={newWord.trim() === ""}
              className="h-11 rounded-xl bg-indigo px-5 text-sm font-medium text-white disabled:opacity-40"
            >
              + Add
            </button>
          </div>

          <ul className="mt-4 flex flex-col gap-2 pb-4">
            {words.map((word, i) => (
              <li key={i} className="flex gap-2">
                <input
                  value={word}
                  onChange={(e) => updateWord(i, e.target.value)}
                  className="h-11 flex-1 rounded-xl border border-border bg-card px-4 text-sm outline-none focus:border-sakura"
                />
                <button
                  onClick={() => removeWord(i)}
                  aria-label={`Remove ${word}`}
                  className="h-11 w-11 shrink-0 rounded-xl border border-border bg-card text-muted transition-colors hover:border-sakura hover:text-sakura"
                >
                  ✕
                </button>
              </li>
            ))}
            {words.length === 0 && (
              <li className="py-6 text-center text-sm text-muted">
                No words yet — add one above.
              </li>
            )}
          </ul>

          <div className="sticky bottom-0 flex items-center gap-3 border-t border-border bg-background py-4">
            <button
              onClick={save}
              disabled={!dirty || saving}
              className="h-11 rounded-full bg-sakura px-6 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
            {saved && <span className="text-sm text-muted">Saved ✓</span>}
            {dirty && !saving && (
              <span className="text-sm text-muted">Unsaved changes</span>
            )}
            {errorMsg && (
              <span className="text-sm text-sakura">{errorMsg}</span>
            )}
          </div>
        </>
      )}
    </div>
  );
}
