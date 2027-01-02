import {
  draftFromProvider,
  publishDeck,
  budget,
  deckCode,
  libraryJSON,
  parseNotes,
  quiz,
  readDeckCode,
  readLibrary,
  settleQuiz,
  StudyDeck,
} from "./study";
import { fresh } from "./profile";
const now = new Date(2027, 0, 5, 12).getTime();
const deck: StudyDeck = {
  name: "Earth",
  cards: parseNotes(
    "Earth: Home\n- Red planet: Mars\nQ: Huge planet\nA: Jupiter\nOrbiting {{Saturn}}",
  ),
};
const correct = deck.cards.map((c) => c.back);
test("notes, bullets, Q&A and cloze become editable cards", () => {
  expect(correct).toEqual(["Home", "Mars", "Jupiter", "Saturn"]);
  expect(deck.cards[3].front).toBe("Orbiting _____");
  expect(parseNotes("• Q: Capital of France? A: Paris")).toEqual([
    { front: "Capital of France?", back: "Paris" },
  ]);
});
test.each([
  "",
  "  ",
  "Bad line",
  "Missing:",
  " :oops",
  "Q: Test\nA: ",
  "a:b\n A:c",
  "{{Only}}",
  "One {{a}} and {{b}}",
  Array.from({ length: 41 }, (_, i) => i + ":term").join("\n"),
])("reject invalid notes %#", (value) => {
  expect(() => parseNotes(value)).toThrow();
});
test("allowlisted SD1 round trip, local version migration, caps", () => {
  expect(readDeckCode(deckCode(deck))).toEqual(deck);
  expect(
    readDeckCode("SD1-" + JSON.stringify({ ...deck, script: "untrusted" })),
  ).toEqual(deck);
  expect(readLibrary(JSON.stringify([deck]))).toEqual([deck]);
  expect(readLibrary(libraryJSON([deck]))).toEqual([deck]);
  expect(() => libraryJSON([deck, deck])).toThrow();
  expect(() =>
    libraryJSON(
      Array.from({ length: 13 }, (_, i) => ({ ...deck, name: String(i) })),
    ),
  ).toThrow();
  expect(() => readLibrary('{"version":200}')).toThrow();
  for (const code of [
    "",
    "FW1-{}",
    "SD1-{",
    "SD1-null",
    "SD1-{}",
    "SD1-" + "x".repeat(16000),
    'SD1-{"name":"test","cards":[null]}',
    'SD1-{"name":"test","cards":[{"front":[],"back":42}]}',
  ])
    expect(() => readDeckCode(code)).toThrow();
});
test("four distinct choices, no trivial or duplicate prompt farming", () => {
  const s = fresh();
  const q = quiz(deck, s, now);
  expect(q).toHaveLength(3);
  for (const c of q) {
    expect(new Set(c.choices).size).toBe(4);
    expect(c.choices).toContain(c.back);
  }
  for (const cards of [
    deck.cards.slice(0, 1),
    deck.cards.slice(0, 3),
    [...deck.cards, { front: "Earth!", back: "Other" }],
    [...deck.cards, { front: "Sun", back: "Mars" }],
    [...deck.cards, { front: "xx", back: "x" }],
  ]) {
    expect(() => quiz({ ...deck, cards }, s, now)).toThrow();
    expect(
      settleQuiz(
        s,
        { ...deck, cards },
        deck.cards.slice(0, 3),
        correct.slice(0, 3),
        1,
        now,
      ),
    ).toBe(s);
  }
});
test("one atomic receipt, cooldown across copies, daily cap and next day", () => {
  let s = fresh();
  const complete = (d: StudyDeck, id: number, time = now) =>
    settleQuiz(
      s,
      d,
      d.cards.slice(0, 3),
      d.cards.slice(0, 3).map((c) => c.back),
      id,
      time,
    );
  s = JSON.parse(JSON.stringify(complete(deck, 1)));
  expect([s.points, s.lifetime, s.receipts.length]).toEqual([30, 30, 1]);
  expect(complete(deck, 1)).toBe(s);
  s = complete({ ...deck, name: "Another name" }, 2);
  expect(s.receipts[0].points).toBe(0);
  const other = {
    ...deck,
    cards: deck.cards.map((c) => ({ ...c, front: "New " + c.front })),
  };
  s = complete(other, 3);
  expect(budget(s, now).points).toBe(60);
  s = complete(
    {
      ...deck,
      cards: deck.cards.map((c) => ({ ...c, front: "Third " + c.front })),
    },
    4,
  );
  expect(s.points).toBe(60);
  s = complete(deck, 5, now + 86400000);
  expect(s.points).toBe(90);
  expect(JSON.stringify(s)).not.toContain("Orbiting");
});
test("mistakes pay nothing, partial answers cannot settle", () => {
  const s = fresh(),
    round = deck.cards.slice(0, 3);
  expect(settleQuiz(s, deck, round, ["Mars"], 1, now)).toBe(s);
  const result = settleQuiz(
    s,
    deck,
    round,
    ["Mars", "Earth", "Jupiter"],
    1,
    now,
  );
  expect(result.points).toBe(10);
  expect(result.receipts[0].score).toBe(1);
});
test("a provider needs explicit injection and receives only the selected deck", async () => {
  const generated = await draftFromProvider(
    { generate: async () => deck.cards },
    "Earth",
    "notes",
  );
  expect(generated).toEqual(deck);
  await expect(
    draftFromProvider({ generate: async () => [] }, "Earth", "notes"),
  ).rejects.toThrow();
  const share = jest.fn(async (code: string) => code);
  await expect(publishDeck({ publish: share }, generated)).resolves.toBe(
    deckCode(deck),
  );
  expect(share).toHaveBeenCalledTimes(1);
  expect(parseNotes("Time: 12:30")[0].back).toBe("12:30");
});
