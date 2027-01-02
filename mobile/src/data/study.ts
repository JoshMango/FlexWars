import { localDay, type Save } from "./profile";

export type Flashcard = { front: string; back: string };
export type StudyDeck = { name: string; cards: Flashcard[] };
export const MAX_CARDS = 40,
  MAX_DECKS = 12,
  MAX_INPUT = 16000,
  DAILY = 60;
const clean = (text: string) =>
  text.normalize("NFKC").trim().replace(/\s+/g, " ");
const norm = (text: string) => clean(text).toLowerCase();
const valid = (x: unknown, max: number): x is string =>
  typeof x === "string" &&
  x.length <= max &&
  clean(x).length <= max &&
  !!clean(x) &&
  !/[\u0000-\u001f\u007f]/.test(x);
function checkedDeck(value: unknown): StudyDeck {
  const { name, cards } = (value ?? {}) as StudyDeck;
  if (!valid(name, 48))
    throw Error("Give this deck a name (up to 48 characters).");
  if (!Array.isArray(cards) || !cards.length || cards.length > MAX_CARDS)
    throw Error("Use 1–40 cards per deck.");
  const seen = new Set<string>();
  return {
    name: clean(name),
    cards: cards.map((card, i) => {
      if (!valid(card?.front, 160) || !valid(card?.back, 200))
        throw Error(
          "Check both sides of card " +
            (i + 1) +
            ". Use up to 160 characters in front and 200 on the back.",
        );
      if (seen.has(norm(card.front)))
        throw Error("Repeated prompt on card " + (i + 1) + ".");
      seen.add(norm(card.front));
      return { front: clean(card.front), back: clean(card.back) };
    }),
  };
}
export function parseNotes(text: string): Flashcard[] {
  if (text.length > MAX_INPUT)
    throw Error("Paste fewer than 16,000 characters.");
  const cards: Flashcard[] = [];
  const lines = text
    .split(/\r?\n/)
    .map((line) =>
      line
        .trim()
        .replace(/^[-*•]\s+/, "")
        .trim(),
    )
    .filter(Boolean);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    let front = "",
      back = "";
    const blank = line.match(/\{\{([^{}]+)\}\}/);
    if (blank) {
      front = line.replace(blank[0], "_____");
      back = blank[1];
      if (front.includes("{{") || front.trim() === "_____")
        throw Error("Use one blank in a sentence on line " + (i + 1) + ".");
    } else if (/^Q:\s*/i.test(line) && /^A:\s*/i.test(lines[i + 1] ?? "")) {
      front = line.slice(2);
      back = lines[++i].slice(2);
    } else {
      const pair = line
        .replace(/^Q:\s*/i, "")
        .match(/^(.+?)(?:\s+A:\s*|:\s*|\s+→\s+|\t+)(.+)$/i);
      front = pair?.[1] ?? "";
      back = pair?.[2] ?? "";
      if (!back.trim() || !front.trim())
        throw Error("Use Term: Definition on line " + (i + 1) + ".");
    }
    cards.push({ front: front.trim(), back: back.trim() });
  }
  return checkedDeck({ name: "Draft", cards }).cards;
}
export function deckCode(deck: StudyDeck) {
  const code = "SD1-" + JSON.stringify(checkedDeck(deck));
  if (code.length > MAX_INPUT)
    throw Error("Deck too long to share. Split it into smaller decks.");
  return code;
}
export function readDeckCode(text: string) {
  if (!text.startsWith("SD1-") || text.length > MAX_INPUT)
    throw Error("Use an SD1 code up to 16,000 characters.");
  let parsed: unknown;
  try {
    parsed = JSON.parse(text.slice(4));
  } catch {
    throw Error("Incomplete deck code. Copy the whole SD1 code.");
  }
  return checkedDeck(parsed);
}
// No provider is installed. A future opt-in remote adapter only exchanges validated cards or codes.
export interface StudyProvider {
  generate(notes: string): Promise<Flashcard[]>;
  publish(code: string): Promise<string>;
}
export async function draftFromProvider(
  provider: Pick<StudyProvider, "generate">,
  name: string,
  notes: string,
) {
  if (!notes.trim() || notes.length > MAX_INPUT)
    throw Error("Invalid notes length.");
  const cards = await provider.generate(notes);
  return checkedDeck({ name, cards });
}
export function publishDeck(
  provider: Pick<StudyProvider, "publish">,
  deck: StudyDeck,
) {
  return provider.publish(deckCode(deck));
}
export function readLibrary(raw: string | null): StudyDeck[] {
  if (raw === null) return [];
  const stored = JSON.parse(raw);
  const decks = Array.isArray(stored)
    ? stored
    : stored?.version === 1
      ? stored.decks
      : null;
  if (!Array.isArray(decks) || decks.length > MAX_DECKS)
    throw Error("Unsupported deck library.");
  return decks.map((value: unknown) => {
    const deck = checkedDeck(value);
    deckCode(deck);
    return deck;
  });
}
export function libraryJSON(decks: StudyDeck[]) {
  if (decks.length > MAX_DECKS)
    throw Error("You can keep up to 12 decks in this browser.");
  const items = decks.map(checkedDeck);
  if (new Set(items.map((x) => norm(x.name))).size !== items.length)
    throw Error("Choose a different deck name.");
  return JSON.stringify({ version: 1, decks: items });
}
const meaningful = (s: string) =>
  (norm(s).match(/[\p{L}\p{N}]/gu) ?? []).length;
function eligible(cards: Flashcard[]) {
  return (
    cards.length >= 4 &&
    cards.every(
      (c) =>
        meaningful(c.front) >= 3 &&
        meaningful(c.back) >= 2 &&
        norm(c.front) !== norm(c.back),
    ) &&
    new Set(cards.map(marker)).size === cards.length &&
    new Set(cards.map((c) => norm(c.back))).size === cards.length
  );
}
function shuffle<T>(values: T[]) {
  const result = values.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
// A small stable marker keeps the actual prompt out of the synced reward receipt.
function marker(c: Flashcard) {
  let h = 2166136261;
  for (const ch of norm(c.front).replace(/[^\p{L}\p{N}]/gu, ""))
    h = Math.imul(h ^ ch.codePointAt(0)!, 16777619);
  return (h >>> 0).toString(36);
}
export function budget(s: Save, now: number) {
  const day = localDay(now);
  return s.studyRewards && s.studyRewards.day >= day
    ? s.studyRewards
    : { day, used: [], points: 0 };
}
export function quiz(deck: StudyDeck, s: Save, now: number) {
  const cards = checkedDeck(deck).cards;
  if (!eligible(cards))
    throw Error(
      "Use 4 or more cards with different answers, at least 3 letters or digits per prompt and 2 per answer.",
    );
  const { used } = budget(s, now);
  return shuffle(cards)
    .sort(
      (a, b) =>
        Number(used.includes(marker(a))) - Number(used.includes(marker(b))),
    )
    .slice(0, 3)
    .map((card) => ({
      ...card,
      choices: shuffle([
        card.back,
        ...shuffle(cards.filter((c) => c !== card))
          .slice(0, 3)
          .map((c) => c.back),
      ]),
    }));
}
export function settleQuiz(
  s: Save,
  deck: StudyDeck,
  round: Flashcard[],
  answers: string[],
  receipt: number,
  now: number,
): Save {
  if (
    receipt !== s.receipts.length + 1 ||
    !eligible(deck.cards) ||
    round.length !== 3 ||
    answers.length !== 3 ||
    new Set(round.map(marker)).size !== 3 ||
    !round.every((q) =>
      deck.cards.some((c) => c.front === q.front && c.back === q.back),
    )
  )
    return s;
  const current = budget(s, now),
    used = current.used.slice();
  let score = 0,
    points = 0;
  round.forEach((q, i) => {
    if (q.back !== answers[i]) return;
    score++;
    const key = marker(q);
    if (
      current.day === localDay(now) &&
      !used.includes(key) &&
      current.points + points < DAILY
    ) {
      used.push(key);
      points += 10;
    }
  });
  return {
    ...s,
    points: s.points + points,
    lifetime: s.lifetime + points,
    studyRewards: { ...current, points: current.points + points, used },
    receipts: [
      { id: receipt, mode: "Study", score, points, lifetime: points },
      ...s.receipts,
    ],
  };
}
