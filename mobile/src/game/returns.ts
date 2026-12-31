import { Defense, invitation, parseInvite } from "../characters/catalog";
import type { Match, Save } from "../data/profile";
import { replay } from "./duel";

// A return contains only the two builds and intentions. No asserted outcome,
// currency or account identifiers cross the local challenge boundary.
function canonical(d: Defense) {
  const normalized = parseInvite(invitation(d.fighter, d.plan));
  if (!normalized) throw Error("Unsupported snapshot");
  return invitation(normalized.fighter, normalized.plan);
}
function encode(defender: Defense, challenger: Defense) {
  return (
    "FR1-" + canonical(defender).slice(4) + "~" + canonical(challenger).slice(4)
  );
}
export function returnCode(m: Match) {
  if (m.mode !== "local defense" || !m.log.at(-1)?.result) return null;
  return encode(m.enemy, {
    rules: "duel.v1",
    fighter: m.player,
    plan: m.log.map((r) => r.actions[0]),
  });
}
export function saveDefense(s: Save, defense: Defense): Save {
  const previous = [s.defense, ...(s.previousDefenses ?? [])];
  const history = previous
    .filter((d) => canonical(d) !== canonical(defense))
    .slice(0, 9);
  return { ...s, defense, previousDefenses: history };
}
export function readReturn(s: Save, raw: string) {
  if (raw.length > 3200 || !raw.startsWith("FR1-")) return null;
  const parts = raw.slice(4).split("~");
  if (parts.length !== 2) return null;
  const defender = parseInvite("FW1-" + parts[0]),
    attacker = parseInvite("FW1-" + parts[1]);
  if (!defender || !attacker) return null;
  const saved = [s.defense, ...(s.previousDefenses ?? [])].find(
    (d) => canonical(d) === canonical(defender),
  );
  if (!saved) return null;
  const code = encode(saved, attacker);
  // Present the defense owner's fighter on the left.
  const match: Match = {
    id: 0,
    mode: "local defense",
    player: saved.fighter,
    enemy: attacker,
    earned: false,
    log: replay(saved.plan.map((move, i) => [move, attacker.plan[i]])),
  };
  return { code, match };
}
export function receive(
  s: Save,
  raw: string,
  limit: number | undefined = 20,
): Save {
  const result = readReturn(s, raw);
  if (!result || s.inbox?.some((item) => item.code === result.code)) return s;
  return { ...s, inbox: [result, ...(s.inbox ?? [])].slice(0, limit) };
}
