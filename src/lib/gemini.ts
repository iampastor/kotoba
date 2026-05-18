import { GoogleGenAI, Type } from "@google/genai";
import type { Card } from "./types";

const DEFAULT_MODEL = "gemini-2.5-flash";

const cardSchema = {
  type: Type.OBJECT,
  properties: {
    target: { type: Type.STRING },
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
          translation: { type: Type.STRING },
        },
        required: ["jp", "reading", "translation"],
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
    "target",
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

const cardsSchema = { type: Type.ARRAY, items: cardSchema };

function buildPrompt(targets: string[]): string {
  const list = targets.map((t, i) => `${i + 1}. ${t}`).join("\n");
  return `You are a patient Japanese language teacher creating study cards for a Chinese-speaking learner.

Create one study card for EACH of these ${targets.length} study targets:
${list}

For every target, produce a card with these fields:
- target: the exact input string for this card, copied verbatim from the list above.
- term: the word or grammar point written in Japanese.
- reading: the kana reading of the term. Use an empty string if it is a grammar pattern with no single reading.
- kind: "word" for a vocabulary item, "grammar" for a grammar point.
- meaning: a concise meaning, one short phrase.
- explanation: 2-4 sentences explaining the meaning and how it is used.
- examples: 2-3 natural example sentences. Each has jp (the Japanese sentence), reading (its kana reading), and translation (the sentence translated).
- origin: where the word or pattern comes from — a kanji breakdown, etymology, or grammatical derivation. Use an empty string if there is nothing meaningful to say.
- related: related or similar words/patterns. Each has term (written in Japanese) and a short note on how it relates. Use an empty array if there are none.

IMPORTANT: Write every explanation and translation in Simplified Chinese (简体中文). This applies to the meaning, explanation, origin, the example translation field, and the related note field. Keep term, reading, and the Japanese example sentences (jp) in Japanese.

Return an array of exactly ${targets.length} cards, one per target, in the same order. Be accurate and keep the language simple enough for a learner.`;
}

export async function generateCards(targets: string[]): Promise<Card[]> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not set. Copy .env.example to .env.local and add your key.",
    );
  }
  if (targets.length === 0) return [];

  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
    contents: buildPrompt(targets),
    config: {
      responseMimeType: "application/json",
      responseSchema: cardsSchema,
      maxOutputTokens: 32768,
      thinkingConfig: { thinkingBudget: 0 },
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error("Gemini returned an empty response.");
  }

  const parsed = JSON.parse(text);
  if (!Array.isArray(parsed)) {
    throw new Error("Gemini returned an unexpected response.");
  }
  return parsed as Card[];
}
