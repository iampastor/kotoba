"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { setSessionSize } from "@/lib/progress";

const SIZES = [10, 15, 20];

export function StartSession() {
  const router = useRouter();
  const [size, setSize] = useState(15);
  const [starting, setStarting] = useState(false);

  function start() {
    setSessionSize(size);
    setStarting(true);
    router.push("/study");
  }

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted">Words per session:</span>
        {SIZES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSize(s)}
            aria-pressed={size === s}
            className={
              size === s
                ? "h-9 w-12 rounded-full bg-indigo text-sm font-medium text-white"
                : "h-9 w-12 rounded-full border border-border bg-card text-sm font-medium transition-colors hover:border-indigo"
            }
          >
            {s}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={start}
        disabled={starting}
        className="flex h-12 items-center justify-center rounded-full bg-sakura px-8 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {starting ? "Starting…" : "Start learning"}
      </button>
    </div>
  );
}
