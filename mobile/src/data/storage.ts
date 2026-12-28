import store from "expo-sqlite/kv-store";
export const read = () => store.getItemSync("flexwars.v1");
export const write = (json: string) => store.setItemSync("flexwars.v1", json);
