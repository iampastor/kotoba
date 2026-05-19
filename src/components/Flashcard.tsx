import type { Card } from "@/lib/types";

export function Flashcard({
  card,
  mastered,
  onToggleMastered,
}: {
  card: Card;
  mastered: boolean;
  onToggleMastered: () => void;
}) {
  return (
    <article className="text-left">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-4xl font-bold tracking-tight">{card.term}</h2>
          {card.reading && (
            <p className="mt-1 text-base text-muted">{card.reading}</p>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <span className="rounded-full border border-border px-3 py-1 text-xs font-medium text-indigo">
            {card.kind === "grammar" ? "文法 Grammar" : "語彙 Word"}
          </span>
          <button
            onClick={onToggleMastered}
            className={
              mastered
                ? "rounded-full border border-indigo bg-indigo px-3 py-1 text-xs font-medium text-white transition-colors"
                : "rounded-full border border-border px-3 py-1 text-xs font-medium text-muted transition-colors hover:border-indigo hover:text-indigo"
            }
          >
            {mastered ? "★ Mastered" : "Mark as mastered"}
          </button>
        </div>
      </header>

      <p className="mt-4 text-lg font-medium text-sakura">{card.meaning}</p>
      <p className="mt-2 leading-7 text-foreground/90">{card.explanation}</p>

      <Section title="Examples">
        <ul className="flex flex-col gap-3">
          {card.examples.map((ex, i) => (
            <li key={i} className="rounded-xl bg-background p-3">
              <p className="text-base font-medium">{ex.jp}</p>
              {ex.reading && (
                <p className="text-sm text-muted">{ex.reading}</p>
              )}
              <p className="mt-0.5 text-sm text-foreground/80">
                {ex.translation}
              </p>
            </li>
          ))}
        </ul>
      </Section>

      {card.origin && (
        <Section title="Where it comes from">
          <p className="leading-7 text-foreground/90">{card.origin}</p>
        </Section>
      )}

      {card.related.length > 0 && (
        <Section title="Related words">
          <ul className="flex flex-col gap-2">
            {card.related.map((rel, i) => (
              <li key={i} className="text-sm">
                <span className="font-medium text-indigo">{rel.term}</span>
                <span className="text-foreground/80"> — {rel.note}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </article>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-6">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
        {title}
      </h3>
      {children}
    </section>
  );
}
