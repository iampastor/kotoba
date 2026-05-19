import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-10 px-6 text-center">
      <div>
        <h1 className="text-5xl font-bold tracking-tight">
          <span className="text-sakura">言葉</span> Kotoba
        </h1>
        <p className="mt-3 text-lg text-muted">
          Learn Japanese, one word at a time.
        </p>
      </div>
      <Link
        href="/study"
        className="flex h-12 w-60 items-center justify-center rounded-full bg-sakura text-sm font-medium text-white transition-opacity hover:opacity-90"
      >
        Start learning
      </Link>
    </main>
  );
}
