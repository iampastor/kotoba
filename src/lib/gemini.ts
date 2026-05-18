import { GoogleGenAI, Type } from "@google/genai";
import type { Card } from "./types";

const DEFAULT_MODEL = "gemini-2.5-flash";

const cardSchema = {
  type: Type.OBJECT,
  properties: {
    term: { type: Type.STRING },
    reading: { type: Type.STRING },
    kind: { type: Type.STRING, enum: ["word", "grammar"] },
    meaning: { type: Type.STRING },
    explanation: { type: Type.STRING },
    examples: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          jp: { type: Type.STRING },
          reading: { type: Type.STRING },
          en: { type: Type.STRING },
        },
        required: ["jp", "reading", "en"],
      },
    },
    origin: { type: Type.STRING },
    related: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          term: { type: Type.STRING },
          note: { type: Type.STRING },
        },
        required: ["term", "note"],
      },
    },
  },
  required: [
    "term",
    "reading",
    "kind",
    "meaning",
    "explanation",
    "examples",
    "origin",
    "related",
  ],
};

function buildPrompt(target: string): string {
  return `You are a patient Japanese language teacher creating a study card for a learner.

The study target is: "${target}"

Produce a clear, beginner-friendly study card with these fields:
- term: the word or grammar point written in Japanese.
- reading: the kana reading of the term. Use an empty string if it is a grammar pattern with no single reading.
- kind: "word" for a vocabulary item, "grammar" for a grammar point.
- meaning: a concise English meaning, one short phrase.
- explanation: 2-4 sentences explaining the meaning and how it is used.
- examples: 2-3 natural example sentences. Each has jp (Japanese), reading (kana or romaji), and en (English translation).
- origin: where the word or pattern comes from — a kanji breakdown, etymology, or grammatical derivation. Use an empty string if there is nothing meaningful to say.
- related: related or similar words/patterns. Each has term and a short note on how it relates. Use an empty array if there are none.

Be accurate and keep the language simple enough for a learner.`;
}

export async function generateCard(target: string): Promise<Card> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not set. Copy .env.example to .env.local and add your key.",
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
    contents: buildPrompt(target),
    config: {
      responseMimeType: "application/json",
      responseSchema: cardSchema,
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error("Gemini returned an empty response.");
  }

  const parsed = JSON.parse(text) as Omit<Card, "target">;
  return { target, ...parsed };
}
