import Link from "next/link";
import { StartSession } from "@/components/StartSession";

const features = [
  {
    kanji: "解説",
    title: "AI study cards",
    desc: "Gemini generates a rich card for each item — meaning, examples, origin, and related words.",
  },
  {
    kanji: "語彙",
    title: "Your own list",
    desc: "Kotoba studies straight from kotoba.md — your personal word and grammar list.",
  },
  {
    kanji: "復習",
    title: "Least-learned first",
    desc: "Kotoba tracks your progress and resurfaces the items you've practiced the least.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center px-6 py-5 sm:px-10">
        <span className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <span className="text-sakura">言葉</span>
          <span>Kotoba</span>
        </span>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center px-6 py-16 text-center sm:py-24">
        <span className="rounded-full border border-border bg-card px-4 py-1 text-xs font-medium text-muted">
          日本語を学ぼう · Learn Japanese
        </span>
        <h1 className="mt-6 max-w-2xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
          Learn Japanese, <span className="text-sakura">one word</span> at a
          time.
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-8 text-muted">
          Kotoba reads your word and grammar list, then generates an AI study
          card for each item — explanation, examples, origin, and related words.
        </p>
        <div className="mt-9">
          <StartSession />
        </div>
        <Link
          href="/words"
          className="mt-4 text-sm text-muted underline-offset-4 transition-colors hover:text-foreground hover:underline"
        >
          Manage word list
        </Link>

        <div className="mt-20 grid w-full gap-5 sm:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-border bg-card p-6 text-left"
            >
              <div className="text-2xl text-indigo">{f.kanji}</div>
              <h2 className="mt-3 text-base font-semibold">{f.title}</h2>
              <p className="mt-1.5 text-sm leading-6 text-muted">{f.desc}</p>
            </div>
          ))}
        </div>
      </main>

      <footer className="px-6 py-8 text-center text-sm text-muted">
        Kotoba · 言葉 — built for Japanese learners
      </footer>
    </div>
  );
}
