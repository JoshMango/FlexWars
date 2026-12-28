type Row = [string, string, string, string, string];
export const packs: Record<string, Row[]> = {
  Nature: [
    [
      "Which part of a plant takes in most of its water?",
      "Roots",
      "Petals",
      "Fruit",
      "Tiny root hairs absorb water from the soil.",
    ],
    [
      "Which of these animals is a mammal?",
      "Dolphin",
      "Shark",
      "Trout",
      "Dolphins breathe air and feed their young milk.",
    ],
    [
      "Which gas do plants take in for photosynthesis?",
      "Carbon dioxide",
      "Hydrogen",
      "Helium",
      "Light helps plants turn carbon dioxide and water into sugars.",
    ],
    [
      "Which animal starts life as a tadpole?",
      "Frog",
      "Turtle",
      "Dragonfly",
      "A frog grows legs as it changes from a tadpole.",
    ],
    [
      "Which animal has eight arms?",
      "Octopus",
      "Jellyfish",
      "Crab",
      "An octopus has four pairs of arms lined with suckers.",
    ],
    [
      "What do honeybees collect to make honey?",
      "Nectar",
      "Dew",
      "Tree bark",
      "Bees reduce the water in nectar to thicken it into honey.",
    ],
  ],
  Space: [
    [
      "Which planet is closest to the Sun?",
      "Mercury",
      "Venus",
      "Mars",
      "Mercury orbits inside the paths of all the other planets.",
    ],
    [
      "What lights up the Moon at night?",
      "Reflected sunlight",
      "Volcanoes",
      "Clouds",
      "The bright part of the Moon faces the Sun.",
    ],
    [
      "Which planet has the Great Red Spot?",
      "Jupiter",
      "Saturn",
      "Mars",
      "The spot is a huge storm in the atmosphere of Jupiter.",
    ],
    [
      "What causes day and night on Earth?",
      "Earth spins",
      "The Sun moves away",
      "The Moon blocks light",
      "Our side of Earth rotates into and out of sunlight.",
    ],
    [
      "What type of object is the Sun?",
      "Star",
      "Planet",
      "Comet",
      "Fusion in its core powers the Sun, as in other stars.",
    ],
    [
      "Which galaxy is home to Earth?",
      "Milky Way",
      "Andromeda",
      "Whirlpool",
      "Our solar system sits in the Orion Spur of the Milky Way.",
    ],
  ],
  Words: [
    [
      "Which word means the opposite of scarce?",
      "Plentiful",
      "Rare",
      "Limited",
      "Scarce means hard to find. Plentiful means abundant.",
    ],
    [
      "Which word reads the same backwards?",
      "Level",
      "Lever",
      "Lemon",
      "LEVEL is a palindrome. The letters mirror each other.",
    ],
    [
      "Which word names a place for books?",
      "Library",
      "Librarian",
      "Literature",
      "A librarian helps readers in a library.",
    ],
    [
      "Which word sounds like “sea”?",
      "See",
      "Say",
      "Sigh",
      "Sea and see sound alike but have different meanings.",
    ],
    [
      "Which word is an action in “Owls hunt mice”?",
      "Hunt",
      "Owls",
      "Mice",
      "Hunt is the verb. It tells us what the owls do.",
    ],
    [
      "What does “rebuild” mean?",
      "Build again",
      "Build higher",
      "Stop building",
      "The prefix re- means again here.",
    ],
  ],
  Shapes: [
    [
      "How many edges does a cube have?",
      "12",
      "8",
      "6",
      "Four on top, four below and four upright make twelve.",
    ],
    [
      "How many sides does a hexagon have?",
      "6",
      "5",
      "8",
      "Hexa means six. Honeycomb cells are hexagonal.",
    ],
    [
      "What is half of a full turn?",
      "180°",
      "90°",
      "270°",
      "One full turn is 360 degrees. Half is 180.",
    ],
    [
      "Which shape always has three corners?",
      "Triangle",
      "Trapezoid",
      "Pentagon",
      "Three straight sides meet at three corners.",
    ],
    [
      "Which solid has one curved surface and no flat faces?",
      "Sphere",
      "Cylinder",
      "Cone",
      "Every point on a sphere is equally far from its center.",
    ],
    [
      "Which line crosses a circle through its center from edge to edge?",
      "Diameter",
      "Radius",
      "Tangent",
      "A diameter spans the circle. A radius reaches only halfway.",
    ],
  ],
};
export type Task = {
  topic: string;
  prompt: string;
  options: string[];
  answer: number;
  why: string;
  flash?: string;
};
function choice(
  topic: string,
  [prompt, correct, b, c, why]: Row,
  n: number,
): Task {
  const options = [b, c];
  const answer = n % 3;
  options.splice(answer, 0, correct);
  return { topic, prompt, options, answer, why };
}
export type Mode = "Quick" | "Chill" | "Memory";
export function tasks(mode: Mode, id: number): Task[] {
  let seed = (id + 7) * 971;
  function pick(max: number) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed % max;
  }
  if (mode === "Memory")
    return [3, 4, 5].map((size) => {
      const flash = Array.from({ length: size }, () => pick(9) + 1).join("");
      return {
        ...choice(
          "Recall",
          [
            "Which code did you see?",
            flash,
            flash.slice(1) + "0",
            "0" + flash.slice(1),
            "The code was " + flash + ". Try grouping digits in pairs.",
          ],
          pick(3),
        ),
        flash,
      };
    });
  if (mode === "Chill")
    return [0, 1, 2].map((i) => {
      const [a, b] = [
        ["▲", "▼"],
        ["◆", "■"],
        ["●", "◎"],
        ["✚", "✖"],
        ["◀", "▶"],
      ][(id + i) % 5];
      const answer = pick(9);
      return {
        topic: "Odd tile",
        prompt: "Spot the different tile",
        options: Array.from({ length: 9 }, (_, j) => (answer === j ? b : a)),
        answer,
        why: b + " stands out among the " + a + " tiles.",
      };
    });
  const topic = Object.keys(packs)[id % 4];
  const x = 4 + pick(16),
    y = 2 + pick(8),
    product = id % 2 === 1;
  const sum = product ? x * y : x + y,
    calc = x + (product ? " × " : " + ") + y;
  const a = pick(12) + 1,
    d = pick(5) + 2,
    end = a + 3 * d;
  return [
    choice(topic, packs[topic][Math.floor(id / 4) % 6], pick(3)),
    choice(
      "Math",
      [
        "What is " + calc + "?",
        String(sum),
        String(sum + 1),
        String(sum - 2),
        product
          ? y + " groups of " + x + " give " + sum + "."
          : "Start at " + x + " and count up " + y + " to reach " + sum + ".",
      ],
      pick(3),
    ),
    choice(
      "Logic",
      [
        "Add " +
          d +
          " each time. What comes next?\n" +
          [a, a + d, a + 2 * d, "?"].join("   ·   "),
        String(end),
        String(end + 1),
        String(end - d + 1),
        "Add " + d + " to " + (end - d) + " to get " + end + ".",
      ],
      pick(3),
    ),
  ];
}
export function begin(mode: Mode, id: number, now: number) {
  return {
    mode,
    id,
    items: tasks(mode, id),
    index: 0,
    score: 0,
    pick: null as number | null,
    deadline: mode === "Quick" ? now + 20000 : null,
    show: mode === "Memory",
  };
}
export type SetState = ReturnType<typeof begin>;
export function answer(set: SetState, value: number, now: number) {
  if (set.show || set.pick !== null) return set;
  const pick = set.deadline !== null && now >= set.deadline ? -1 : value;
  if (pick !== -1 && !set.items[set.index].options[pick]) return set;
  return {
    ...set,
    pick,
    score: set.score + Number(set.items[set.index].answer === pick),
  };
}
