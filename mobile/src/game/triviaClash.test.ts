import { duration, replayClash, resolveClash, startClash } from "./triviaClash";
const q = { prompt: "What is 6 + 3?", options: ["9", "8", "7"], answer: 0 };
const buzz = (ms: number, option = 0) => ({ ms, option });
test("fastest correct strike, wrong buzz locks out, ties and late taps draw", () => {
  const turn = (a: number, b: number, wrong = 0) =>
    resolveClash(startClash(), q, [buzz(a, wrong), buzz(b)]).hp;
  expect(turn(10, 20)).toEqual([3, 2]);
  expect(turn(30, 20)).toEqual([2, 3]);
  expect(turn(10, 20, 1)).toEqual([2, 3]);
  expect(turn(10, 10)).toEqual([3, 3]);
  expect(turn(duration, duration + 5)).toEqual([3, 3]);
  expect(resolveClash(startClash(), q, [null, null]).log[0].strike).toBeNull();
});
test("KO ends immediately. Replay recomputes from frozen prompts and times", () => {
  let s = startClash();
  const question = { ...q, options: [...q.options] };
  for (let i = 0; i < 3; i++) s = resolveClash(s, question, [buzz(200), null]);
  question.options[0] = "edited";
  expect(s.log[0].question.options[0]).toBe("9");
  expect(s.result).toBe("Victory");
  expect(resolveClash(s, q, [null, buzz(5)])).toBe(s);
  expect(replayClash(JSON.parse(JSON.stringify(s.log)))).toEqual(s);
});
test("five rounds cap ties and missed turns", () => {
  let s = startClash();
  for (let i = 0; i < 5; i++) s = resolveClash(s, q, [buzz(200, 1), null]);
  expect(s.result).toBe("Draw");
  expect(s.hp).toEqual([3, 3]);
});
