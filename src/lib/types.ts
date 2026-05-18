export type CardExample = {
  jp: string;
  reading: string;
  translation: string;
};

export type RelatedItem = {
  term: string;
  note: string;
};

export type Card = {
  target: string;
  term: string;
  reading: string;
  kind: "word" | "grammar";
  meaning: string;
  explanation: string;
  examples: CardExample[];
  origin: string;
  related: RelatedItem[];
};

export type ProgressEntry = {
  count: number;
  lastLearnedAt: string;
};

export type ProgressMap = Record<string, ProgressEntry>;
