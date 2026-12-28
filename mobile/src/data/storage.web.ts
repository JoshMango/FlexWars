export const read = () => localStorage.getItem("flexwars.v1");
export const write = (json: string) =>
  localStorage.setItem("flexwars.v1", json);
