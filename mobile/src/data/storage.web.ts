const key = "flexwars.v1";
// Some file viewers and browser privacy modes block storage altogether.
// Keep the session playable and tell the player it won't survive closing.
let memory: string | null = null;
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
