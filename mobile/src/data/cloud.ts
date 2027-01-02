import { useEffect, useState } from "react";
import { Platform } from "react-native";
import type { Session } from "../app/Social";
import type { Save } from "./profile";
import { read, write, selectProfile } from "./storage";
import { migrate } from "../game/challenge";

type Marker = { base: number; saved: number };
type Queue = Marker & {
  id: string;
  token: string;
  busy: boolean;
  conflict: boolean;
  current: Save;
};
let queue: Queue | undefined;
const mark = (id: string) => "flexwars.cloud.v1." + id;
const web = Platform.OS === "web";
function acknowledge(q: Queue) {
  try {
    localStorage.setItem(
      mark(q.id),
      JSON.stringify({ base: q.base, saved: q.saved }),
    );
  } catch {
    /* Browser storage can be disabled. The session still works. */
  }
}

// Use separate save keys so a new account never inherits the last signed-in player's cache.
export function switchProfile(session: Session | undefined, guest: Save) {
  if (!web) return;
  if (!session) {
    queue = undefined;
    selectProfile();
    const raw = read();
    return raw ? migrate(JSON.parse(raw)) : undefined;
  }
  if (session.cloud === undefined || queue?.token === session.token) return;
  selectProfile(session.id);
  const raw = read();
  const cache: Save | undefined = raw ? migrate(JSON.parse(raw)) : undefined;
  const remote = session.cloud;
  let stamp: Marker | undefined;
  try {
    stamp = JSON.parse(localStorage.getItem(mark(session.id)) || "null");
  } catch {
    /* unavailable */
  }
  const pending = !!cache && !!stamp && cache.revision > stamp.saved;
  const base = remote?.revision ?? 0;
  const conflict = pending && base !== stamp?.base;
  // Never discard an unsynced copy when a different device updates the account.
  if (conflict && cache)
    localStorage.setItem(
      "flexwars.recovery." + session.id,
      JSON.stringify(cache),
    );
  const current: Save =
    pending && !conflict && cache
      ? cache
      : remote
        ? migrate(remote.data)
        : (cache ?? guest);
  queue = {
    id: session.id,
    token: session.token,
    current,
    base,
    saved: pending && !conflict ? stamp!.saved : remote ? current.revision : -1,
    busy: false,
    conflict: false,
  };
  write(JSON.stringify(current));
  acknowledge(queue);
  return current;
}
export function useCloudSave(s: Save, session?: Session) {
  const [status, set] = useState("");
  const token = session?.token;
  useEffect(() => {
    const q = queue;
    if (!web || !q || q.token !== token) return;
    q.current = s;
    let stopped = false;
    const sync = async () => {
      if (stopped || queue !== q) return;
      if (q.conflict) {
        set(
          "Newer progress exists on another device. Reload to review the saved game.",
        );
        return;
      }
      if (q.busy) return;
      q.busy = true;
      try {
        while (queue === q && q.current.revision > q.saved) {
          const progress = q.current;
          set("Saving progress…");
          const result = await fetch("/social", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer " + q.token,
            },
            body: JSON.stringify({
              action: "save",
              baseRevision: q.base,
              progress,
            }),
          });
          if (queue !== q) return;
          if (result.status === 409) {
            // Another tab can acknowledge this same write before its storage event arrives.
            const latest: Marker | null = JSON.parse(
              localStorage.getItem(mark(q.id)) || "null",
            );
            if (
              latest &&
              latest.base > q.base &&
              latest.saved >= progress.revision
            ) {
              q.base = latest.base;
              q.saved = latest.saved;
              continue;
            }
            q.conflict = true;
            set(
              "Another device saved first. Reload to use its save and keep a local backup.",
            );
            return;
          }
          if (!result.ok) throw new Error();
          q.base = (await result.json()).revision;
          q.saved = progress.revision;
          acknowledge(q);
        }
        if (queue === q) set("Progress saved to your account");
      } catch {
        if (queue === q)
          set(
            "Sync paused. Your progress is on this device. Reconnect to retry.",
          );
      } finally {
        q.busy = false;
      }
    };
    queueMicrotask(sync);
    window.addEventListener("online", sync);
    const retry = window.setInterval(sync, 30000);
    return () => {
      stopped = true;
      window.removeEventListener("online", sync);
      window.clearInterval(retry);
    };
  }, [s, token]);
  return token ? status : "";
}
