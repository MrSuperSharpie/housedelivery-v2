import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";

await mkdir("../../artifacts/solace-phase5/refined", { recursive: true });

const {
  outputFiles: [script],
} = await build({
  entryPoints: ["viewer.js"],
  bundle: true,
  tsconfigRaw: { compilerOptions: { strict: true } },
  write: false,
  minify: true,
  target: "es2022",
  legalComments: "inline",
});
const css = await readFile("style.css", "utf8");
const font = await readFile("node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2");
const notices = await Promise.all(
  ["three", "@fontsource-variable/geist"].map((pkg) => readFile("node_modules/" + pkg + "/LICENSE", "utf8")),
);
const logo = await readFile("house-delivery-logo-tan.png");
const photo = await readFile("solace-1a.webp");
const original = await readFile("solace-1a.png");
const html = (await readFile("index.html", "utf8"))
  .replace("ORIGINAL_DATA", original.toString("base64"))
  .replace("PHOTO_DATA", photo.toString("base64"))
  .replaceAll("LOGO_DATA", logo.toString("base64"))
  .replace("/*STYLE*/", () => css.replace("FONT_DATA", font.toString("base64")))
  .replace("/*APP*/", () => script.text.replaceAll("</script", "<\\/script"));
await writeFile(
  "../../artifacts/solace-phase5/refined/Solace-Phase-5.html",
  html + "\n<!--\n" + notices.join("\n").replace(/-{2,}/g, "—") + "\n-->",
);
