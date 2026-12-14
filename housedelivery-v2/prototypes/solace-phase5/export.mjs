import { build } from "esbuild";
import { chromium } from "playwright-core";

import { writeFile, appendFile, unlink } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
const dir = "../../artifacts/solace-phase5/refined/",
  raw = dir + "sequence.h264";
const width = 3840,
  height = 2160,
  fps = 24;
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({
  viewport: { width: width / 2, height: height / 2 },
  deviceScaleFactor: 2,
});
page.on("console", (m) => console.log(m.text().slice(0, 500)));
page.on("pageerror", (m) => console.error(m));
try {
  await page.goto("http://127.0.0.1:4183/experiences/solace?capture");
  await page.locator("#loading").waitFor({ state: "hidden" });
  await page.evaluate(async () => {
    document.body.classList.add("recording");
    await Promise.all([...document.images].map((i) => i.decode()));
  });
  if (process.argv.includes("model")) {
    const {
      outputFiles: [bundle],
    } = await build({
      stdin: {
        contents: `
    import * as T from 'three';
    import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
    window.saveModel=async (p)=>{
      const scene=new T.Scene();
      capture.pose(p);
      const systems={};
      for(const g of capture.visible){
        if (g.opacity < .001) continue;
        const k=g.system+' / '+['Ground','Upper','Roof'][g.floor];
        if(!systems[k]){const node=new T.Group();node.name=k;systems[k]=node;scene.add(node)}
        const node=new T.Group();node.name=g.name;
        node.position.copy(g.offset);node.scale.setScalar(g.scale);
        systems[k].add(node);
        const byShape=new Map();
        for(const piece of g.items){
          const key=piece.mat+'/'+piece.shape;
          if(!byShape.has(key))byShape.set(key,[]);
          byShape.get(key).push(piece);
        }
        for(const members of byShape.values()){
          const {mat,shape}=members[0];
          const material=capture.model.materials[mat].clone();
          material.opacity*=g.opacity;
          material.transparent=material.opacity<1;
          const mesh=new T.InstancedMesh(capture.model.shapes[shape],material,members.length);
          members.forEach((m,i)=>mesh.setMatrixAt(i,m.matrix));
          mesh.name=g.name+' / '+mat;
          node.add(mesh);
        }
      }
      const binary=await new GLTFExporter().parseAsync(scene,{binary:true});
      return new Promise(resolve=>{
        const f=new FileReader();f.onload=()=>resolve(f.result.split(',')[1]);f.readAsDataURL(new Blob([binary]));
      })
    }`,
        resolveDir: process.cwd(),
      },
      bundle: true,
      write: false,
    });
    await page.addScriptTag({ content: bundle.text });
    for (const p of [0, 1]) {
      const data = Buffer.from(await page.evaluate((p) => window.saveModel(p), p), "base64");
      const json = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString());
      console.log("GLB", data.length, json.nodes.length, json.meshes.length, json.extensionsUsed);
      if (data.toString("ascii", 0, 4) !== "glTF" || data.readUInt32LE(8) !== data.length)
        throw Error("Invalid GLB");
      await writeFile(dir + (p ? "Solace-Phase-5-Exploded.glb" : "Solace-Phase-5-Assembled.glb"), data);
    }
  }
  if (process.argv.includes("stills")) {
    for (const [file, t, angle] of [
      ["Opening", 0],
      ["Imagine", 3.3],
      ["Opening-Midpoint", 5],
      ["Front", 6],
      ["Assembled", 8.5],
      ["Exterior", 12.3],
      ["Envelope", 16.3],
      ["Interior", 19.7],
      ["Climate", 22.7],
      ["Structure", 26],
      ["Design", 28.3],
      ["Pathways", 32.7],
      ["Convergence", 38],
      ["Home", 40.4],
      ["Reassembly", 44],
      ["Reassembled", 46.5],
      ["Aligned", 51.25],
      ["Midpoint", 52.15],
      ["Residence", 53.1],
      ["Signature", 56],
      ["Closing", 64],
    ]) {
      if (process.env.SHOTS && !process.env.SHOTS.split(",").includes(file)) continue;
      await page.evaluate(
        ([t, a]) => {
          capture.pose(0);
          if (a != null) capture.pose(t > 0 ? 0.8 : 0, a, t > 0 ? 0.26 : 0.06);
          else capture.film(t);
        },
        [t, angle],
      );
      await page.screenshot({ path: dir + "Solace-Phase-5-" + file + ".png" });
      console.log(file);
    }
  }
  if (process.argv.includes("movie")) {
    // Render the UI overlays with the same font, logo and typography as the browser.
    // Keep each full-resolution 3D frame on the GPU.
    await page.evaluate(() => capture.pose(0));
    await page.addStyleTag({
      content: "html,body,main{background:transparent!important}#scene,#delivery,#reveal{visibility:hidden}",
    });
    // Capture the native glyphs just once, separately from the exposure.
    // Replay their exact film-clock opacities in the WebCodecs compositor.
    const isolate = await page.addStyleTag({
      content: "main > :not(#intro){visibility:hidden!important}#intro .sample{opacity:1!important}",
    });
    await page.evaluate(() => {
      window.introLayers = [];
    });
    for (const element of await page.locator("#intro-tone, #intro p").all()) {
      await element.evaluate((node) => node.classList.add("sample"));
      const bounds = await element.boundingBox();
      const y = Math.max(0, Math.floor(bounds.y) - 6);
      const bottom = Math.min(height / 2, Math.ceil(bounds.y + bounds.height) + 6);
      const png = await page.screenshot({
        omitBackground: true,
        clip: { x: 0, y, width: width / 2, height: bottom - y },
      });
      await element.evaluate(
        async (node, { src, y }) => {
          node.classList.remove("sample");
          const image = new Image();
          image.src = src;
          await image.decode();
          window.introLayers.push({ node, image, y: y * devicePixelRatio });
        },
        { src: "data:image/png;base64," + png.toString("base64"), y },
      );
    }
    await isolate.evaluate((style) => style.remove());
    await page.evaluate(() => {
      window.overlays = [];
    });
    for (const t of await page.evaluate(() => capture.cues.map((t) => t + 0.65))) {
      await page.evaluate((t) => capture.film(t), t);
      const png = await page.screenshot({ omitBackground: true });
      await page.evaluate(
        async (src) => {
          const image = new Image();
          image.src = src;
          await image.decode();
          window.overlays.push(image);
        },
        "data:image/png;base64," + png.toString("base64"),
      );
    }
    await page.addStyleTag({ content: "#scene,#delivery,#reveal{visibility:visible}" });
    await writeFile(raw, "");
    await page.exposeFunction("sendChunk", (base64) => appendFile(raw, Buffer.from(base64, "base64")));
    await page.evaluate(
      async ({ width, height, fps }) => {
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d", { alpha: false });
        const background = ctx.createRadialGradient(
          width * 0.47,
          height * 0.36,
          100,
          width * 0.47,
          height * 0.36,
          width * 0.64,
        );
        background.addColorStop(0, "#fffefa");
        background.addColorStop(0.57, "#f7f6f2");
        background.addColorStop(1, "#e9e7e0");
        let error,
          chain = Promise.resolve(),
          encoded = 0;
        const encoder = new VideoEncoder({
          output: (chunk) => {
            encoded++;
            const bytes = new Uint8Array(chunk.byteLength);
            chunk.copyTo(bytes);
            let data = "";
            for (let i = 0; i < bytes.length; i += 32768)
              data += String.fromCharCode(...bytes.subarray(i, i + 32768));
            chain = chain.then(() => window.sendChunk(btoa(data)));
          },
          error: (e) => {
            error = e;
          },
        });
        const config = {
          codec: "avc1.640033",
          width,
          height,
          framerate: fps,
          bitrate: 32e6,
          avc: { format: "annexb" },
          latencyMode: "realtime",
        };
        console.log("H264", JSON.stringify(await VideoEncoder.isConfigSupported(config)));
        encoder.configure(config);
        // Separate the caption band from the stationary logo and disclosure.
        // Fade outgoing text completely before the next line appears.
        const band = document.getElementById("caption").getBoundingClientRect();
        const y0 = Math.floor((band.top * height) / innerHeight) - 12;
        const y1 = Math.ceil((band.bottom * height) / innerHeight) + 12;
        const strip = (index, top, bottom, opacity = 1) => {
          ctx.globalAlpha = opacity;
          ctx.drawImage(window.overlays[index], 0, top, width, bottom - top, 0, top, width, bottom - top);
        };
        const total = Math.ceil(fps * capture.duration);
        for (let i = 0; i < total; i++) {
          if (error) throw error;
          const t = i / fps;
          capture.film(t);
          ctx.globalAlpha = 1;
          ctx.fillStyle = background;
          ctx.fillRect(0, 0, width, height);
          const canvas3d = document.getElementById("scene"),
            artwork = document.getElementById("delivery");
          ctx.globalAlpha = Number(canvas3d.style.opacity);
          if (ctx.globalAlpha > 0 && Number(document.getElementById("reveal").style.opacity) < 1) {
            const blur = parseFloat(canvas3d.style.filter.slice(5));
            if (blur) ctx.filter = "blur(" + (blur * width) / innerWidth + "px)";
            ctx.drawImage(canvas3d, 0, 0, width, height);
            ctx.filter = "none";
          }
          ctx.globalAlpha = 1;
          if (!artwork.hidden) ctx.drawImage(artwork, 0, 0, width, height);
          const layer = document.getElementById("reveal");
          ctx.globalAlpha = Number(layer.style.opacity);
          if (ctx.globalAlpha) ctx.drawImage(layer, 0, 0, width, height);
          for (const { node, image, y } of window.introLayers) {
            const alpha = Number(node.style.opacity);
            if (alpha > 0) {
              ctx.globalAlpha = alpha;
              ctx.drawImage(image, 0, y);
            }
          }
          strip(1, 0, y0, Number(document.getElementById("mark").style.opacity));
          const caption = Number(document.getElementById("caption").style.opacity);
          if (caption)
            strip(
              capture.cues.findLastIndex((s) => s <= t),
              y0,
              y1,
              caption,
            );
          strip(document.body.classList.contains("photograph") ? 0 : 1, y1, height);
          const frame = new VideoFrame(canvas, {
            timestamp: Math.round((i * 1e6) / fps),
            duration: Math.round(1e6 / fps),
          });
          encoder.encode(frame, { keyFrame: i % (fps * 2) === 0 });
          frame.close();
          if (i % 48 === 0) {
            await encoder.flush();
            await chain;
            console.log("Frame", i, encoded);
          }
          while (encoder.encodeQueueSize > 5) await new Promise((resolve) => setTimeout(resolve, 5));
        }
        await encoder.flush();
        await chain;
        encoder.close();
        if (encoded !== total) throw Error("Incomplete encode " + encoded);
      },
      { width, height, fps },
    );
    const ff = "node_modules/@ffmpeg-installer/darwin-x64/ffmpeg";
    execFileSync(existsSync(ff) ? ff : "ffmpeg", [
      "-loglevel",
      "error",
      "-y",
      "-r",
      String(fps),
      "-i",
      raw,
      "-an",
      "-c:v",
      "copy",
      "-movflags",
      "+faststart",
      dir + "Solace-Phase-5-4K.mp4",
    ]);
    await unlink(raw);
  }
} finally {
  await browser.close();
}
