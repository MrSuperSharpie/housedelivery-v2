import * as T from "three";

export function randomStream(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

// All grain, joints and veining are generated in model space. One repeat is two metres.
function swatch(kind) {
  const random = randomStream(83),
    size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d"),
    img = ctx.createImageData(size, size);
  const noise = Array.from({ length: 65536 }, () => random() - 0.5);
  function field(x, y, n) {
    x *= n;
    y *= n;
    const i = Math.floor(x),
      j = Math.floor(y),
      a = x - i,
      b = y - j;
    const sample = (u, v) => noise[(u & (n - 1)) + 256 * (v & (n - 1))];
    return (
      (1 - b) * ((1 - a) * sample(i, j) + a * sample(i + 1, j)) +
      b * ((1 - a) * sample(i, j + 1) + a * sample(i + 1, j + 1))
    );
  }
  for (let i = 0; i < size * size; i++) {
    const x = (i % size) / size,
      y = Math.floor(i / size) / size;
    const low = field(x, y, 8),
      mid = field(x, y, 32),
      hi = field(x, y, 128);
    let v = 232 + low * 11 + mid * 9 + hi * 8 + (random() - 0.5) * 16;
    if (kind === "wood" || kind === "boards") {
      const u = x + 0.008 * field(x, y, 4) + 0.004 * field(x, y, 16);
      v =
        214 +
        field(u, y * 0.08, 128) * 43 +
        field(u, y * 0.05, 256) * 32 +
        Math.sin(u * 470) * 7 +
        noise[Math.floor(x * 16)] * 43 +
        random() * 16;
      if (kind === "boards" && (x * 16) % 1 < 0.05) v *= 0.49;
    }
    if (kind === "brushed") v = 231 + field(x * 0.06, y, 256) * 31 + random() * 6;
    if (kind === "stone") {
      const row = Math.floor(10 * y),
        col = Math.floor(x * 4 + (row % 2) * 0.5);
      v += noise[row * 5 + col] * 21 + field(x, y * 5, 32) * 33 + hi * 31 + field(x, y * 4, 8) * 23;
      if ((y * 10) % 1 < 0.019 || (4 * x + (row % 2) * 0.5) % 1 < 0.008) v *= 0.69;
    }
    if (kind === "marble") {
      const line = Math.abs(Math.sin((x + y + low * 0.17 + mid * 0.05 + hi * 0.016) * Math.PI * 2));
      v += 11 - 65 * Math.exp(-line * 22) - 24 * Math.exp(-line * 4);
    }
    if (kind === "tile" && ((x * 4) % 1 < 0.01 || (y * 4) % 1 < 0.01)) v *= 0.72;
    if (kind === "cloth") v += (random() - 0.5) * 45;
    img.data.set([v, v, v, 255], 4 * i);
  }
  ctx.putImageData(img, 0, 0);
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

export function studio(renderer, scene) {
  const env = new T.Scene();
  env.background = new T.Color(0xb8bfcc);
  const card = new T.PlaneGeometry(1, 1);
  for (const [x, y, z, w, h, l] of [
    [-8, 6, 3, 7, 9, 5],
    [4, 9, 0, 10, 8, 3],
    [3, 2, -7, 8, 4, 2],
    [0, -5, 0, 28, 28, 0.23],
    [2, 1, 8, 4, 6, 2],
    [-2, 0, 7, 3, 3, 0.08],
  ]) {
    const panel = new T.Mesh(card, new T.MeshBasicMaterial({ color: new T.Color(l, l * 0.97, l * 0.91) }));
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    panel.scale.set(w, h, 1);
    env.add(panel);
  }
  const generator = new T.PMREMGenerator(renderer);
  const reflection = generator.fromScene(env, 0.03, 0.1, 50, { size: 128 });
  scene.environment = reflection.texture;
  scene.environmentIntensity = 0.52;
  generator.dispose();
  card.dispose();
  env.children.forEach((o) => o.material.dispose());
  const sun = new T.DirectionalLight(0xfff1d8, 2.04);
  sun.position.set(-13, 23, 16);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -22, right: 22, bottom: -19, top: 20, near: 1, far: 65 });
  sun.shadow.mapSize.setScalar(innerWidth < 700 ? 1024 : 2048);
  sun.shadow.bias = -0.00018;
  sun.shadow.normalBias = 0.018;
  sun.shadow.radius = 3;
  const sky = new T.HemisphereLight(0xfffaff, 0xc3afa0, 0.88);
  const fill = new T.DirectionalLight(0xe7efff, 1.1);
  fill.position.set(8, 6, -8);
  scene.add(sun, sky, fill);
  const pool = new T.PointLight(0xffbf79, 4, 3);
  pool.position.set(-1.56, 2.35, 11.18);
  scene.add(pool);
  const room = new T.PointLight(0xffcd91, 9, 5.5);
  room.position.set(0.64, 2, 9.22);
  scene.add(room);
  const windows = [
    [-4.43, 1.85, 9.6],
    [-4.51, 4.58, 9.23],
    [0.77, 4.83, 9.54],
    [3.3, 4.69, 9.11],
  ].map(([x, y, z]) => {
    const point = new T.PointLight(0xffc891, 6, 4.8);
    point.position.set(x, y, z);
    scene.add(point);
    return point;
  });
  const ground = new T.Mesh(new T.PlaneGeometry(150, 150), new T.ShadowMaterial({ opacity: 0.14 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.69;
  ground.receiveShadow = true;
  scene.add(ground);
  const shade = document.createElement("canvas");
  shade.width = shade.height = 256;
  const ctx = shade.getContext("2d");
  ctx.filter = "blur(12px)";
  ctx.fillStyle = "#342b20";
  ctx.fillRect(22, 22, 212, 212);
  const contact = new T.Mesh(
    new T.PlaneGeometry(19, 31),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(shade),
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.set(0, -0.68, 1);
  scene.add(contact);
  return {
    update(p, whole, exposure = 0) {
      pool.intensity = (1 - p) * 5;
      room.intensity = whole ? (1 - p) * 16 : 0;
      windows.forEach((l) => (l.intensity = whole ? (1 - Math.min(1, p * 4)) * 18 : 0));
      contact.visible = ground.visible = whole;
      ground.material.opacity = 0.025 - 0.011 * p;
      ground.position.y = -0.65 - Math.min(1, p) * 2 - exposure * 2.9;
      contact.position.y = -0.68 - exposure * 2.82;
      contact.material.opacity = 0.65 - 0.41 * p;
      contact.position.z = 1.1;
    },
    dispose() {
      reflection.dispose();
      sun.shadow.dispose();
      ground.geometry.dispose();
      ground.material.dispose();
      contact.geometry.dispose();
      contact.material.map.dispose();
      contact.material.dispose();
    },
  };
}

const finishes = {
  chalk: [0xfffbf1, "plaster"],
  ash: [0x75736e, "plaster"],
  carbon: [0x393939, "plaster"],
  basalt: [0x393735, "plaster"],
  concrete: [0xbab8b2, "plaster"],
  limestone: [0xb2aeaa, "stone"],
  walnut: [0x724330, "boards"],
  oak: [0xd4a274, "wood"],
  veneer: [0xa36b42, "wood"],
  marble: [0xfffdf6, "marble", 0.28],
  ceramic: [0xeeeae1, null, 0.24],
  tile: [0xb4ada3, "tile"],
  linen: [0xebe3d4, "cloth"],
  wool: [0x8a8175, "cloth"],
  batt: [0xdbc195, "cloth"],
  moss: [0x4d5b36, "cloth"],
  leaf: [0x788743],
  pine: [0x324029],
  earth: [0x534334, "cloth"],
  brushed: [0xe0ded8, "brushed", 0.34, 0.64],
  smoke: [0x39434b, null, 0.16, 0.49],
  steel: [0x9da8af, null, 0.32, 0.76],
  brass: [0xc6a275, null, 0.26, 0.74],
  chrome: [0xd1cbc2, null, 0.18, 0.93],
  black: [0x242424, null, 0.33, 0.42],
  enamel: [0x191919, null, 0.12, 0.3],
  glass: [0xabb7ba, null, 0.095, 0.52, 0.215],
  clear: [0xb2c3c5, null, 0.07, 0.42, 0.24],
  foam: [0xd9d7bf, "cloth"],
  air: [0x798a90],
  film: [0xc9c7bd],
  rain: [0x66747c],
  felt: [0x716e67, "cloth"],
  copper: [0xc27c51, null, 0.36, 0.48],
  water: [0x508498],
  drain: [0x58615f],
  cable: [0xd2a34e],
  lamp: [0xffe0ac],
  mirror: [0xbac2c4, null, 0.1, 0.94],
};
export function palette() {
  const maps = {},
    materials = {};
  for (const [key, [color, kind, roughness = 0.79, metalness = 0, opacity = 1]] of Object.entries(finishes)) {
    const map = kind ? (maps[kind] ??= swatch(kind)) : null;
    const m = new T.MeshStandardMaterial({
      name: key,
      color,
      map,
      roughness,
      metalness,
      opacity,
      transparent: opacity < 1,
      depthWrite: opacity === 1,
    });
    if (key === "lamp") {
      m.emissive.set(0xffc277);
      m.emissiveIntensity = 2.4;
    }
    if (map) {
      m.bumpMap = map;
      m.bumpScale = kind === "stone" ? 0.015 : 0.003;
      m.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader.replace(
          "#include <uv_vertex>",
          `#include <uv_vertex>
          #ifdef USE_INSTANCING
          vec3 local=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
          vec3 n=abs(normal);
          vec2 st=n.y>.6?local.xz:(n.x>.6?local.zy:local.xy);
          vMapUv=vBumpMapUv=st*.5+vec2(.5);
          #endif`,
        );
      };
    }
    materials[key] = m;
  }
  return {
    materials,
    dispose() {
      Object.values(maps).forEach((m) => m.dispose());
      Object.values(materials).forEach((m) => m.dispose());
    },
  };
}
