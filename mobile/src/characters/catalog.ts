import { Form, forms, Outfit, validOutfit } from "./closet";
import { Move, planValid } from "../game/duel";
export const coats = ["#ffb423", "#ff5574", "#2ddcc9", "#9980ff"];
export const colors = ["#72faff", "#ff659c", "#ffce39", "#b5ff58"];
export const effects = ["Tempest", "Nova"] as const;
export type Fighter = {
  version: 1;
  body: "pear" | "knight";
  name: string;
  signature: string;
  coat: number;
  color: number;
  effect: (typeof effects)[number];
  crown: boolean;
  shades?: boolean;
  form?: Form;
  outfit?: Outfit;
};
export const starter: Fighter = {
  version: 1,
  body: "pear",
  name: "Pip",
  signature: "Cloudburst",
  coat: 0,
  color: 0,
  effect: "Tempest",
  crown: false,
};
export const rival: Fighter = {
  ...starter,
  body: "knight",
  name: "Vesper",
  signature: "Nightfall",
  coat: 3,
  color: 1,
  effect: "Nova",
};
export function clean(s: string, max: number) {
  return s.replace(/[^\p{L}\p{N} .!?'-]/gu, "").slice(0, max);
}
export type Defense = { rules: "duel.v1"; fighter: Fighter; plan: Move[] };
export function invitation(fighter: Fighter, plan: Move[]) {
  if (!planValid(plan)) throw Error("Illegal defense");
  return (
    "FW1-" +
    encodeURIComponent(JSON.stringify({ rules: "duel.v1", fighter, plan }))
  );
}
export function parseInvite(input: string): Defense | null {
  if (!input.startsWith("FW1-") || input.length > 1600) return null;
  try {
    const {
      fighter: f,
      plan,
      rules,
    } = JSON.parse(decodeURIComponent(input.slice(4)));
    if (
      rules !== "duel.v1" ||
      !Array.isArray(plan) ||
      !planValid(plan) ||
      f.version !== 1 ||
      f.body !== "pear" ||
      (f.form !== undefined && !forms.includes(f.form)) ||
      (f.outfit !== undefined && !validOutfit(f.outfit)) ||
      typeof f.crown !== "boolean" ||
      (f.shades !== undefined && typeof f.shades !== "boolean") ||
      !Number.isInteger(f.coat) ||
      !coats[f.coat] ||
      !Number.isInteger(f.color) ||
      !colors[f.color] ||
      !effects.includes(f.effect)
    )
      return null;
    const {
      version,
      body,
      name,
      signature,
      coat,
      color,
      effect,
      crown,
      shades,
    } = f;
    if (
      typeof name !== "string" ||
      typeof signature !== "string" ||
      !name.trim() ||
      !signature.trim() ||
      clean(name, 12) !== name ||
      clean(signature, 20) !== signature
    )
      return null;
    return {
      rules,
      plan,
      fighter: {
        version,
        body,
        name,
        signature,
        coat,
        color,
        effect,
        crown,
        shades,
        form: f.form,
        outfit: f.outfit,
      },
    };
  } catch {
    return null;
  }
}
