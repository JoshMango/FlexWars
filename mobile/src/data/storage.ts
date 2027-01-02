import store from "expo-sqlite/kv-store";
const sessionKey = "flexwars.session.v1";
export const read = () => store.getItemSync("flexwars.v1");
export const write = (json: string) => store.setItemSync("flexwars.v1", json);
export const readSession = () => store.getItemSync(sessionKey);
export const writeSession = (token: string | null) =>
  token
    ? store.setItemSync(sessionKey, token)
    : store.removeItemSync(sessionKey);

// Only the web client uses account-scoped saves.
export function selectProfile(_id?: string) {}
export const saveKey = () => "flexwars.v1";
