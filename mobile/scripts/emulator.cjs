// Isolated emulator only. Do not run this against a personal phone.
const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const serial = process.env.FLEX_AVD || "emulator-5580";
if (!/^emulator-\d+$/.test(serial)) throw Error("Use an emulator");
const pkg = "com.joshmango.flexwars";
const adb = (...args) =>
  execFileSync("adb", ["-s", serial, ...args], { maxBuffer: 25 * 1024 * 1024 });
const shell = (...args) =>
  adb("shell", ...args)
    .toString()
    .trim();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function dump() {
  shell("uiautomator", "dump", "/sdcard/flex-test.xml");
  const xml = shell("cat", "/sdcard/flex-test.xml");
  return Array.from(xml.matchAll(/<node [^>]+>/g), (m) =>
    Object.fromEntries(
      Array.from(m[0].matchAll(/([a-z-]+)="([^"]*)"/g), (a) => [a[1], a[2]]),
    ),
  );
}
function tap(x, y) {
  shell("input", "tap", String(x), String(y));
}
async function main() {
  for (const arg of process.argv.slice(2)) {
    const [cmd, value] = arg.split("=");
    if (cmd === "install")
      console.log(
        adb(
          "install",
          "-r",
          "android/app/build/outputs/apk/release/app-release.apk",
        ).toString(),
      );
    else if (cmd === "air") {
      shell("cmd", "connectivity", "airplane-mode", "enable");
      shell("svc", "wifi", "disable");
      console.log(
        "Airplane",
        shell("settings", "get", "global", "airplane_mode_on"),
        "WiFi",
        shell("settings", "get", "global", "wifi_on"),
      );
    } else if (cmd === "start") {
      console.log(shell("am", "start", "-W", "-n", pkg + "/.MainActivity"));
      await sleep(2400);
    } else if (cmd === "stop") shell("am", "force-stop", pkg);
    else if (cmd === "wait") await sleep(Number(value));
    else if (cmd === "tap") tap(...value.split(","));
    else if (cmd === "input") shell("input", "text", value);
    else if (cmd === "key") shell("input", "keyevent", value);
    else if (cmd === "swipe") shell("input", "swipe", ...value.split(","));
    else if (cmd === "shot") {
      fs.mkdirSync("../evidence", { recursive: true });
      fs.writeFileSync(
        "../evidence/" + value + "-android.png",
        adb("exec-out", "screencap", "-p"),
      );
    } else if (cmd === "list")
      console.log(
        dump()
          .filter((n) => n.text || n["content-desc"])
          .map((n) => [n.text || n["content-desc"], n.bounds].join(" "))
          .join("\n"),
      );
    else if (cmd === "click" || cmd === "assert") {
      const nodes = dump();
      const node = nodes.find((n) =>
        [n.text, n["content-desc"]].includes(value),
      );
      if (!node)
        throw Error(
          "Missing " +
            value +
            " in " +
            nodes.map((n) => n.text || n["content-desc"]).join(" "),
        );
      if (cmd === "click") {
        const [x, y, u, v] = node.bounds.match(/\d+/g).map(Number);
        tap((x + u) >> 1, (y + v) >> 1);
      }
      console.log(cmd, value);
    } else throw Error(cmd);
    await sleep(250);
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
