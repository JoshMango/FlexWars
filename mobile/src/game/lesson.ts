import type { Save } from "../data/profile";
import { kit } from "./duel";
export const lessons = {
  Trivia: [
    [
      "Which animal makes honey?",
      "A bee",
      "A frog",
      "Look for the tiny pollinator.",
    ],
    [
      "Which planet is called the Red Planet?",
      "Mars",
      "Earth",
      "Its rusty rocks look red.",
    ],
    [
      "How many sides does a triangle have?",
      "Three",
      "Four",
      "Tri means three.",
    ],
  ],
  Math: [
    ["What is 3 + 2?", "5", "6", "Count two steps from three."],
    ["Double 4", "8", "6", "Add four to itself."],
    [
      "Continue by adding 3 each time. 2, 5, 8, …",
      "11",
      "12",
      "Start at eight and count up three.",
    ],
  ],
  Colors: [
    [
      "Which two paints make green?",
      "Blue + yellow",
      "Red + blue",
      "Think of a sunny sky.",
    ],
    ["Which is a warm color?", "Orange", "Blue", "Think of a campfire."],
    [
      "Mix white paint with red. What do you get?",
      "Pink",
      "Purple",
      "White makes the red lighter.",
    ],
  ],
};
export type Lesson = keyof typeof lessons;
export function power(lifetime: number) {
  return kit.basic.power + Math.min(9, Math.floor(lifetime / 10));
}
export function finishIntro(s: Save, lesson: Lesson): Save {
  if (s.intro !== true) return s;
  return {
    ...s,
    intro: "rematch",
    lifetime: s.lifetime + 30,
    points: s.points + 30,
    receipts: [
      {
        id: s.receipts.length + 1,
        score: 3,
        mode: lesson,
        lifetime: 30,
        points: 30,
      },
      ...s.receipts,
    ],
  };
}
