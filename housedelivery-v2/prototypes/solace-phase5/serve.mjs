import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { build } from "esbuild";

// Preview the working source. Keep the approved standalone file and all
// marketing exports independent of the local review server.
const {
  outputFiles: [bundle],
} = await build({
  entryPoints: ["viewer.js"],
  bundle: true,
  write: false,
  target: "es2022",
  tsconfigRaw: { compilerOptions: { strict: true } },
  legalComments: "inline",
});
const css = (await readFile("style.css", "utf8")).replace(
  "data:font/woff2;base64,FONT_DATA",
  "/solace-preview/geist.woff2",
);
const page = (await readFile("index.html", "utf8"))
  .replace("data:image/png;base64,ORIGINAL_DATA", "/solace-preview/solace-1a.png")
  .replace("data:image/png;base64,LOGO_DATA", "/solace-preview/logo.png")
  .replace("<style>/*STYLE*/</style>", '<link rel="stylesheet" href="/solace-preview/viewer.css">')
  .replace("<script>/*APP*/</script>", '<script src="/solace-preview/viewer.js"></script>');
const assets = new Map([
  ["/solace-preview/viewer.css", ["text/css; charset=utf-8", css]],
  ["/solace-preview/viewer.js", ["text/javascript; charset=utf-8", bundle.contents]],
  [
    "/solace-preview/geist.woff2",
    [
      "font/woff2",
      await readFile("node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2"),
    ],
  ],
  ["/solace-preview/solace-1a.png", ["image/png", await readFile("solace-1a.png")]],
  ["/solace-preview/logo.png", ["image/png", await readFile("house-delivery-logo-tan.png")]],
]);
for (const route of ["/", "/experiences/solace", "/solace-model.html"])
  assets.set(route, ["text/html; charset=utf-8", page]);
createServer((req, res) => {
  const path = req.url.split("?")[0];
  if (path === "/solace-preview/solace.m4a") {
    readFile("../../artifacts/solace-cinematic-edition/master/solace.m4a").then(
      (bytes) => res.writeHead(200, { "Content-Type": "audio/mp4", "Cache-Control": "no-store" }).end(bytes),
      () => res.writeHead(404).end(),
    );
    return;
  }
  const asset = assets.get(path);
  if (!asset) return res.writeHead(path === "/favicon.ico" ? 204 : 404).end();
  res.writeHead(200, { "Content-Type": asset[0], "Cache-Control": "no-store" }).end(asset[1]);
}).listen(4183, "127.0.0.1", () => console.log("http://127.0.0.1:4183/experiences/solace"));
