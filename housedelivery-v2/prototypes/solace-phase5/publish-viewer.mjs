// Generate the two standalone assets consumed by /experiences/solace.
import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";
const dest = "../../public/solace-preview/";
await build({
  entryPoints: ["viewer.js"],
  bundle: true,
  outfile: dest + "viewer.js",
  target: "es2022",
  tsconfigRaw: { compilerOptions: { strict: true } },
  legalComments: "inline",
});
await writeFile(
  dest + "viewer.css",
  (await readFile("style.css", "utf8")).replace(
    "data:font/woff2;base64,FONT_DATA",
    "/solace-preview/geist.woff2",
  ),
);
