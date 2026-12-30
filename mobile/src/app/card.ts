// The share preview owns the only live canvas on this screen.
export function shareCard(name: string, level: number) {
  const source = document.querySelector("canvas");
  if (!source?.width || !source.height) return;
  const output = document.createElement("canvas");
  output.width = 720;
  output.height = 900;
  const ctx = output.getContext("2d");
  if (!ctx) return;
  const sky = ctx.createLinearGradient(0, 0, 0, 900);
  sky.addColorStop(0, "#65d3ff");
  sky.addColorStop(0.65, "#e7fffb");
  sky.addColorStop(1, "#76e4bb");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 720, 900);
  ctx.fillStyle = "#fff7c2";
  ctx.beginPath();
  ctx.arc(360, 404, 290, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = "center";
  ctx.fillStyle = "#123442";
  ctx.font = "76px italic";
  ctx.fillText("FLEXWARS", 360, 97);
  const width = (568 * source.width) / source.height;
  ctx.drawImage(source, (720 - width) / 2, 125, width, 568);
  ctx.fillStyle = "#10394a";
  ctx.fillRect(0, 690, 720, 210);
  ctx.fillStyle = "white";
  ctx.font = "64px title";
  ctx.fillText("Can you beat " + name + "?", 360, 782, 648);
  ctx.fillStyle = "#74efca";
  ctx.font = "36px body";
  ctx.fillText("Level " + level + "   •   1v1   •   Three turns", 360, 846);
  return output.toDataURL("image/png").split(",")[1];
}
