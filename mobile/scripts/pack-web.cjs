/* global __dirname */
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const root = path.resolve(__dirname, "..");
const out = path.join(root, "dist");
const read = (name) => fs.readFileSync(path.join(out, name));
const put = (name, value) => fs.writeFileSync(path.join(out, name), value);
for (const name of ["app.webmanifest", "pip-192.png", "pip-512.png"]) {
  fs.copyFileSync(path.join(root, "web", name), path.join(out, name));
}
fs.copyFileSync(
  path.join(root, "assets/Barlow-OFL.txt"),
  path.join(out, "Barlow-OFL.txt"),
);
const html = read("index.html")
  .toString()
  .replace("shrink-to-fit=no", "shrink-to-fit=no, viewport-fit=cover")
  .replace(
    "</head>",
    `
  <meta name="theme-color" content="#f4fbfa">
  <meta name="description" content="Train, customize your fighter and battle a saved defense in FlexWars.">
  <style>
    html,body{margin:0;background:#f4fbfa}
    #root{height:100dvh}
    :focus-visible{outline:3px solid #9684ff;outline-offset:2px}
    @media(hover:hover){[role=button]:not([aria-disabled=true]):hover,[role=tab]:hover{filter:brightness(1.13)}}
  </style>
</head>`,
  );
const entry = html.match(
  /<script src="(\/_expo\/static\/js\/web\/[^"]+)" defer><\/script>/,
);
if (!entry)
  throw Error(
    "Unexpected Expo export. Run expo export -p web before packaging.",
  );
const manifest = `<link rel="manifest" href="./app.webmanifest">
<link rel="icon" href="./pip-192.png">
<link rel="apple-touch-icon" href="./pip-192.png">
<script>
  if("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).catch(error=>console.warn("Offline installation failed",error));
  }
</script>`;
const page = html.replace("</head>", manifest + "</head>");
put("index.html", page);
// The previous worker intercepts "/" even with a query string. A new path
// bypasses that cache without changing the origin that owns the guest save.
put("play.html", page);
const files = fs
  .readdirSync(out, { recursive: true })
  .filter(
    (f) =>
      fs.statSync(path.join(out, f)).isFile() &&
      !["sw.js", "metadata.json"].includes(f),
  )
  .map((f) => f.split(path.sep).join("/"))
  .sort();
const worker = fs.readFileSync(path.join(root, "web/worker.js"), "utf8");
const hash = createHash("sha256").update(worker);
for (const file of files) hash.update(file).update(read(file));
put(
  "sw.js",
  "const RELEASE=" +
    JSON.stringify(hash.digest("hex").slice(0, 16)) +
    ", FILES=" +
    JSON.stringify(files) +
    ";\n" +
    worker,
);

// Same Metro bundle, with all original assets embedded for direct file opening.
const uri = (file, mime) =>
  "data:" + mime + ";base64," + read(file).toString("base64");
let bundle = read(entry[1].slice(1)).toString();
for (const file of files.filter((f) => f.startsWith("assets/"))) {
  const mime = { ".wav": "audio/wav", ".ttf": "font/ttf" }[path.extname(file)];
  if (!mime || !bundle.includes("/" + file))
    throw Error("Unrecognized web asset " + file);
  bundle = bundle.replaceAll("/" + file, uri(file, mime));
}
const portable = html
  .replace(
    "</head>",
    '<link rel="icon" href="' + uri("pip-192.png", "image/png") + '"></head>',
  )
  .replace(
    entry[0],
    () =>
      "<script>" + bundle.replace(/<\/script/gi, "<\\/script") + "</script>",
  )
  .replace(
    "</body>",
    () =>
      "<!-- " +
      read("Barlow-OFL.txt").toString().replaceAll("--", "- -") +
      " -->\n</body>",
  );
const builds = path.resolve(root, "../builds");
fs.mkdirSync(builds, { recursive: true });
fs.writeFileSync(path.join(builds, "FlexWars.html"), portable);
console.log(
  "Built the installable site in dist and portable game in ../builds/FlexWars.html",
);
