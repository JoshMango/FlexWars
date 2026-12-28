import { act, fight, fresh } from "../data/profile";
import { parseInvite, invitation } from "../characters/catalog";
import { readReturn, receive, returnCode, saveDefense } from "./returns";

test("friend can send a completed challenge back to an older defense without rewards", () => {
  const owner = fresh();
  const defense = parseInvite(invitation(owner.fighter, owner.defense.plan))!;
  let friend = fresh();
  friend.fighter = { ...friend.fighter, name: "Rae" };
  let match = fight(friend, defense);
  expect(returnCode(match)).toBeNull();
  for (const move of ["basic", "basic", "ultimate"] as const) {
    friend = act(friend, match, move);
    match = friend.battle!;
  }
  const code = returnCode(match)!;
  expect(match.log[2].result).toBe("Defeat");
  const changed = saveDefense(owner, {
    ...defense,
    plan: ["basic", "basic", "ultimate"],
  });
  const got = receive(changed, code);
  expect(got.inbox?.[0].match.log[2].result).toBe("Victory");
  expect(got.inbox?.[0].match.enemy.fighter.name).toBe("Rae");
  expect(receive(got, code)).toBe(got);
  expect({ ...got, inbox: undefined }).toEqual({
    ...changed,
    inbox: undefined,
  });
  expect(readReturn({ ...changed, previousDefenses: [] }, code)).toBeNull();
  expect(readReturn(owner, code.replace("skill", "ultimate"))).toBeNull();
  expect(receive(owner, code + "~")).toBe(owner);
  expect(receive(owner, "FR1-%~junk")).toBe(owner);
});
