import { GoogleGenAI } from "@google/genai";
import type { Card, ChatMessage } from "./types";

const DEFAULT_MODEL = "gemini-2.5-flash";

function cardContext(card: Card): string {
  const examples = card.examples
    .map((ex) => `  - ${ex.jp} (${ex.reading}) — ${ex.translation}`)
    .join("\n");
  const related = card.related
    .map((rel) => `  - ${rel.term}: ${rel.note}`)
    .join("\n");
  return `The learner is studying this Japanese ${card.kind}:
Term: ${card.term}${card.reading ? ` (${card.reading})` : ""}
Meaning: ${card.meaning}
Explanation: ${card.explanation}
Examples:
${examples || "  (none)"}
Origin: ${card.origin || "(none)"}
Related:
${related || "  (none)"}`;
}

function systemInstruction(card: Card): string {
  return `You are a patient Japanese language tutor helping a Chinese-speaking learner.

${cardContext(card)}

Answer the learner's questions about this word or grammar point — usage, nuance, comparisons with similar words, extra examples, and so on. Be clear and concise.

Reply in Simplified Chinese (简体中文), as plain conversational text — do not use Markdown formatting (no **, ##, bullet markers, or tables). Keep Japanese terms and example sentences in Japanese. If a question is unrelated to learning Japanese, gently steer the learner back to the topic.`;
}

export async function askAboutCard(
  card: Card,
  messages: ChatMessage[],
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not set. Copy .env.example to .env.local and add your key.",
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
    contents: messages.map((message) => ({
      role: message.role,
      parts: [{ text: message.text }],
    })),
    config: {
      systemInstruction: systemInstruction(card),
      thinkingConfig: { thinkingBudget: 0 },
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error("The tutor returned an empty response.");
  }
  return text;
}
