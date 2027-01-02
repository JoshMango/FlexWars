// Times are elapsed milliseconds from the visible start of each question.
export const duration = 10000;
export type Buzz = { option: number; ms: number };
type Pair<T> = [T, T];
export type Prompt = { prompt: string; options: string[]; answer: number };
type Strike = 0 | 1 | null;
export type ClashEvent = {
  question: Prompt;
  buzzes: Pair<Buzz | null>;
  strike: Strike;
  hp: Pair<number>;
};
export type Clash = {
  rules: "trivia_clash.v1";
  hp: Pair<number>;
  log: ClashEvent[];
  result: "Victory" | "Defeat" | "Draw" | null;
};
export function startClash(): Clash {
  return { rules: "trivia_clash.v1", hp: [3, 3], log: [], result: null };
}
export function resolveClash(
  state: Clash,
  question: Prompt,
  buzzes: Pair<Buzz | null>,
): Clash {
  if (state.result) return state;
  if (
    !Number.isInteger(question.answer) ||
    question.answer < 0 ||
    question.answer >= question.options.length
  )
    throw Error("Invalid answer");
  function time(b: Buzz | null) {
    if (
      !b ||
      !Number.isFinite(b.ms) ||
      b.ms < 0 ||
      b.ms >= duration ||
      b.option !== question.answer
    )
      return Infinity;
    return b.ms;
  }
  const a = time(buzzes[0]),
    b = time(buzzes[1]);
  const strike = a === b ? null : a < b ? 0 : 1;
  const hp: Pair<number> = [...state.hp];
  if (strike !== null) hp[1 - strike]--;
  const event: ClashEvent = {
    question: {
      prompt: question.prompt,
      answer: question.answer,
      options: question.options.slice(),
    },
    buzzes: [buzzes[0] && { ...buzzes[0] }, buzzes[1] && { ...buzzes[1] }],
    strike,
    hp,
  };
  const log = [...state.log, event];
  const finished = hp.includes(0) || log.length === 5;
  return {
    rules: state.rules,
    hp,
    log,
    result: !finished
      ? null
      : hp[0] === hp[1]
        ? "Draw"
        : hp[0] > hp[1]
          ? "Victory"
          : "Defeat",
  };
}
export function replayClash(events: ClashEvent[]) {
  return events.reduce(
    (s, e) => resolveClash(s, e.question, e.buzzes),
    startClash(),
  );
}
