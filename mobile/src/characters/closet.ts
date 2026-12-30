import type { Fighter } from "./catalog";
import type { Save } from "../data/profile";
export const slots = [
  "Head",
  "Face",
  "Torso",
  "Arms",
  "Legs",
  "Shoulders",
] as const;
export type Slot = (typeof slots)[number];
export type Outfit = Partial<Record<Slot, number>>;
export const forms = [
  "Pip",
  "Chibi",
  "Animal",
  "Short girl",
  "Short boy",
  "Medium girl",
  "Medium boy",
  "Tall girl",
  "Tall boy",
] as const;
export type Form = (typeof forms)[number];
export interface Bundle {
  name: string;
  form: Form;
  main: string;
  trim: string;
  hair: string;
  cost: number;
  parts: string[];
}
export const collection: Bundle[] = [
  {
    name: "Berry Bounce",
    form: "Chibi",
    main: "#ff5289",
    trim: "#fff2ca",
    hair: "#74234e",
    cost: 0,
    parts: [
      "Berry bow",
      "Heart specs",
      "Berry dress",
      "Jam mitts",
      "Rose boots",
      "Petal puffs",
    ],
  },
  {
    name: "Moon Mallow",
    form: "Animal",
    main: "#7568e5",
    trim: "#86f5ff",
    hair: "#e9e1ff",
    cost: 0,
    parts: [
      "Moon halo",
      "Star patch",
      "Night vest",
      "Lunar cuffs",
      "Cloud shoes",
      "Moon wings",
    ],
  },
  {
    name: "Tide Scout",
    form: "Short boy",
    main: "#008ba6",
    trim: "#ffe163",
    hair: "#193758",
    cost: 0,
    parts: [
      "Pilot cap",
      "Goggles",
      "Sailor jacket",
      "Wave bands",
      "Deck shoes",
      "Fin pads",
    ],
  },
  {
    name: "Honey Bloom",
    form: "Short girl",
    main: "#ff962a",
    trim: "#fbff9c",
    hair: "#9c4524",
    cost: 0,
    parts: [
      "Honey flower",
      "Freckles",
      "Petal skirt",
      "Flower gloves",
      "Bee boots",
      "Sun petals",
    ],
  },
  {
    name: "Mint Circuit",
    form: "Medium boy",
    main: "#18b699",
    trim: "#162f59",
    hair: "#193f59",
    cost: 15,
    parts: [
      "Radio plugs",
      "Circuit visor",
      "Track suit",
      "Power gloves",
      "Turbo shoes",
      "Jet fins",
    ],
  },
  {
    name: "Cloud Dancer",
    form: "Medium girl",
    main: "#518bff",
    trim: "#ffeaf1",
    hair: "#432e84",
    cost: 15,
    parts: [
      "Cloud bow",
      "Bubble specs",
      "Sky tunic",
      "Silk cuffs",
      "Dance shoes",
      "Cloud wings",
    ],
  },
  {
    name: "Ember Finch",
    form: "Tall boy",
    main: "#ec4a36",
    trim: "#ffc644",
    hair: "#552447",
    cost: 25,
    parts: [
      "Ember horns",
      "Sun mask",
      "Flame coat",
      "Blaze bracers",
      "Coal boots",
      "Fire feathers",
    ],
  },
  {
    name: "Star Sorbet",
    form: "Tall girl",
    main: "#c848ee",
    trim: "#74ffce",
    hair: "#713ba0",
    cost: 30,
    parts: [
      "Orbit ring",
      "Star shades",
      "Comet gown",
      "Nebula cuffs",
      "Nova boots",
      "Star fins",
    ],
  },
];
export function validOutfit(o: unknown): o is Outfit {
  return (
    !!o &&
    typeof o === "object" &&
    !Array.isArray(o) &&
    Object.entries(o).every(
      ([k, v]) =>
        slots.includes(k as Slot) && Number.isInteger(v) && !!collection[v],
    )
  );
}
export function price(s: Save, id: number, slot?: Slot) {
  const cost = collection[id].cost * 2;
  if (!cost || s.owned?.includes(id)) return 0;
  const owned = slots.filter((k) => s.pieces?.includes(id + "-" + k));
  const part = Math.ceil(cost / 6);
  return slot && owned.includes(slot)
    ? 0
    : Math.min(slot ? part : cost, Math.max(0, cost - owned.length * part));
}
export function dress(f: Fighter, id: number, slot?: Slot): Fighter {
  const outfit = { ...f.outfit };
  if (!slot)
    return {
      ...f,
      form: "Pip",
      outfit: Object.fromEntries(slots.map((k) => [k, id])),
      crown: false,
      shades: false,
    };
  if (outfit[slot] === id) delete outfit[slot];
  else outfit[slot] = id;
  return {
    ...f,
    outfit,
    crown: slot === "Head" ? false : f.crown,
    shades: slot === "Face" ? false : f.shades,
  };
}
export function wear(s: Save, id: number, slot?: Slot): Save {
  if (!collection[id] || s.points < price(s, id, slot)) return s;
  const cost = price(s, id, slot);
  return {
    ...s,
    points: s.points - cost,
    pieces: cost && slot ? [...(s.pieces ?? []), id + "-" + slot] : s.pieces,
    owned: cost && !slot ? [...(s.owned ?? []), id] : s.owned,
    fighter: dress(s.fighter, id, slot),
  };
}
