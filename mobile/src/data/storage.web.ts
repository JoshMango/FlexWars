let key = "flexwars.v1";
export function saveKey() {
  return key;
}
export function selectProfile(id?: string) {
  const next = id ? "flexwars.v1." + id : "flexwars.v1";
  if (next !== key) memory = null;
  key = next;
}
const sessionKey = "flexwars.session.v1";
// Some file viewers and browser privacy modes block storage altogether.
// Keep the session playable and tell the player it won't survive closing.
let memory: string | null = null;
let sessionMemory: string | null = null;
export let temporary = false;
export function read() {
  try {
    return localStorage.getItem(key);
  } catch {
    temporary = true;
    return memory;
  }
}
export function write(json: string) {
  if (temporary) {
    memory = json;
    return;
  }
  try {
    localStorage.setItem(key, json);
  } catch (error) {
    if (!memory && localStorage.getItem(key) === null) {
      temporary = true;
      memory = json;
      return;
    }
    throw error;
  }
}
export function readSession(): string | null {
  if (temporary) return sessionMemory;
  try {
    return localStorage.getItem(sessionKey);
  } catch {
    return sessionMemory;
  }
}
export function writeSession(token: string | null) {
  sessionMemory = token;
  if (temporary) return;
  try {
    if (token) localStorage.setItem(sessionKey, token);
    else localStorage.removeItem(sessionKey);
  } catch {
    // Keep token in memory if browser blocks localStorage.
  }
}
