import store from "expo-sqlite/kv-store";
const sessionKey = "flexwars.session.v1";
export const read = () => store.getItemSync("flexwars.v1");
export const write = (json: string) => store.setItemSync("flexwars.v1", json);
export const readSession = () => store.getItemSync(sessionKey);
export const writeSession = (token: string | null) =>
  token
    ? store.setItemSync(sessionKey, token)
    : store.removeItemSync(sessionKey);
