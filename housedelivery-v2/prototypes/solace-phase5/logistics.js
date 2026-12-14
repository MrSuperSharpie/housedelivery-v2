import * as T from "three";
import { floorY, footingY, footprint } from "./basement.js";
import { ease } from "./kit.js";

const mix = T.MathUtils.lerp;
// These are display coordinates, independent of construction time.
export function sequence(t) {
  const excavation = ease(t, 24.92, 26.05);
  const footing = ease(t, 26.05, 26.87);
  const walls = ease(t, 26.87, 28.12);
  const slab = ease(t, 28.12, 29.08);
  const ready = excavation === 1 && footing === 1 && walls === 1 && slab === 1;
  return {
    excavation,
    footing,
    walls,
    slab,
    ready,
    join: ease(t, 29.78, 31.21),
    erect: ready ? ease(t, 31.25, 33.15) : 0,
    centre: ease(t, 32.85, 34.38),
    dispatch: [ease(t, 31.6, 33.05), ease(t, 32.37, 33.85), ease(t, 32.95, 34.43)],
  };
}
export function logistics(model, environment) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(0, 1, 1, 0, 0.1, 10000);
  camera.position.z = 5000;
  scene.environment = environment;
  scene.environmentIntensity = 0.61;
  const sky = new T.HemisphereLight(0xfffaff, 0xc8ae94, 1.18);
  const sun = new T.DirectionalLight(0xfff5df, 2.3);
  sun.position.set(-7, 15, 7);
  const rim = new T.DirectionalLight(0xfffaff, 0.9);
  rim.position.set(6, 6, -8);
  scene.add(sky, sun, rim);
  const owned = new Set();
  function keep(asset) {
    owned.add(asset);
    return asset;
  }
  function group(parent = scene) {
    const g = new T.Group();
    parent.add(g);
    return g;
  }
  function block(parent, mat, x, y, z, w, h, d) {
    const m = new T.Mesh(model.shapes.box, model.materials[mat] || mat);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    parent.add(m);
    return m;
  }
  // The original instancing matrices are immutable. No camera movement or
  // packing animation here modifies the interactive residence.
  function fromHouse(parent, select) {
    const batches = new Map();
    for (const g of model.groups.filter(select))
      for (const piece of g.items) {
        const key = piece.mat + "/" + piece.shape;
        if (!batches.has(key)) batches.set(key, []);
        batches.get(key).push(piece);
      }
    for (const parts of batches.values()) {
      const { mat, shape } = parts[0];
      const mesh = keep(new T.InstancedMesh(model.shapes[shape], model.materials[mat], parts.length));
      parts.forEach((part, i) => mesh.setMatrixAt(i, part.matrix));
      parent.add(mesh);
    }
  }
  const shade = document.createElement("canvas");
  shade.width = shade.height = 256;
  const brush = shade.getContext("2d");
  brush.filter = "blur(15px)";
  brush.fillStyle = "#362613";
  brush.fillRect(35, 35, 186, 186);
  const shadow = keep(
    new T.MeshBasicMaterial({
      map: keep(new T.CanvasTexture(shade)),
      opacity: 0.28,
      transparent: true,
      depthWrite: false,
    }),
  );
  const plane = keep(new T.PlaneGeometry());
  function contact(parent, w, d, y) {
    const m = new T.Mesh(plane, shadow);
    m.scale.set(w * 1.4, d * 1.4, 1);
    m.rotation.x = -Math.PI / 2;
    m.position.y = y;
    parent.add(m);
    return m;
  }
  function place(node, x, y, scale, yaw, pitch) {
    node.rotation.set(pitch, yaw, 0);
    node.position.set(x, -y, 0);
    node.scale.setScalar(Math.max(0.0001, scale));
  }
  const ground = group(),
    earth = group(ground),
    excavation = group(earth);
  const perimeter = group(ground),
    shell = group(ground),
    foundation = group(ground);
  // Step the excavation around an undisturbed garage bench. Retain low
  // sectional lips on the two sides facing the viewer.
  contact(ground, 18, 26, footingY - 0.39);
  block(earth, "earth", 0, footingY - 0.21, 0.6, 16.7, 0.41, 24.4);
  block(earth, "batt", 0, footingY - 0.038, 0.6, 16.69, 0.07, 24.38);
  block(earth, "wool", 4.54, -1.89, 7.495, 4.1, 3.16, 6.67);
  // Retained earth establishes the original grade behind the dig.
  for (const [x, z, w, d] of [
    [0, -9.87, 16.69, 2.34],
    [7.58, 0.54, 1.53, 18.62],
  ]) {
    block(earth, "earth", x, -1.92, z, w, 3.08, d);
    block(earth, "moss", x, -0.35, z, w, 0.06, d);
  }
  for (const [l, r, n, s] of footprint) {
    block(excavation, "earth", (l + r) / 2, 1.55, (n + s) / 2, r - l, 3.1, s - n);
    block(excavation, "batt", (l + r) / 2, 3.13, (n + s) / 2, r - l, 0.06, s - n);
  }
  excavation.position.y = footingY;
  fromHouse(perimeter, (g) => g.lane === "footing");
  fromHouse(shell, (g) => ["retaining", "uncut", "bearing"].includes(g.lane));
  fromHouse(foundation, (g) => g.lane === "slab");
  const garage = group(ground);
  fromHouse(garage, (g) => g.garage);
  // A separate camera studies the same exposed lower storey. Furniture
  // never enters the construction simulation.
  const detail = group();
  fromHouse(detail, (g) => g.system === "basement" && g.lane !== "uncut" && !g.terrace);
  // Soft contact beneath joinery and furniture, in the plane of each finish.
  for (const [x, z, w, d, y] of [
    [-4.1, -6.33, 2.42, 2.9, 0.04],
    [-4, 6.27, 3.43, 1.88, 0.045],
    [-3.8, 7.66, 1.2, 1.2, 0.045],
    [-3.8, 1.77, 2.98, 2.98, 0.012],
    [-0.28, 7.63, 1.46, 3.22, 0.012],
    [1.95, 7.33, 1.36, 5.97, 0.01],
    [-0.56, 2.1, 1.7, 4.41, 0.01],
    [3.22, -0.8, 3.54, 1.62, 0.04],
    [4.73, -4.48, 1.73, 7.05, 0.014],
    [-2.25, -5.98, 1.25, 4.33, 0.014],
  ]) {
    const m = contact(detail, w, d, floorY + y);
    m.position.x = x;
    m.position.z = z;
  }
  contact(detail, 15, 21, footingY - 0.032);
  function study(seconds, renderer, w, h, top, bottom) {
    const portrait = w <= h;
    ground.visible = factory.visible = dispatch.visible = false;
    detail.visible = true;
    camera.right = w;
    camera.bottom = -h;
    camera.updateProjectionMatrix();
    const k = ease(seconds, 0, 4);
    const span = bottom - top;
    const size = Math.min(w * (portrait ? 0.041 : 0.0244), span / (portrait ? 20 : 17.5));
    place(
      detail,
      w * (portrait ? 0.5 : 0.675) + size * 1.1,
      (top + bottom) * 0.5 - size * 1.57,
      size * (1 + 0.023 * k),
      0.88 - 0.115 * k,
      0.64 + 0.035 * k,
    );
    renderer.render(scene, camera);
  }
  const stakes = group(earth);
  for (const x of [-7.17, 7.17])
    for (const z of [-9.42, 11.68]) {
      block(stakes, "veneer", x, -0.14, z, 0.105, 1.42, 0.105);
      block(stakes, "oak", x, 0.44, z, 1.24, 0.12, 0.1);
      block(stakes, "oak", x, 0.44, z, 0.1, 0.12, 1.24);
    }
  for (const x of [-6.53, 6.53]) block(stakes, "brass", x, 0.485, 1.13, 0.035, 0.035, 21.1);
  for (const z of [-8.85, 11.08]) block(stakes, "brass", 0, 0.485, z, 14.36, 0.035, 0.035);
  const stages = [];
  for (const predicate of [
    (g) => g.lane === "base" && !g.garage,
    (g) => g.lane === "frame" && !g.deck && g.floor === 0,
    (g) => g.lane === "frame" && g.deck,
    (g) => g.lane === "frame" && !g.deck && g.floor === 1,
    (g) => g.lane === "rafters",
  ]) {
    const storey = group(ground);
    fromHouse(storey, predicate);
    stages.push(storey);
  }
  // Steel wall panels held in a transport rack away from the site.
  const factory = group();
  contact(factory, 7.6, 5.1, -0.37);
  for (const x of [-3.32, 0, 3.32]) block(factory, "veneer", x, -0.14, 0, 0.29, 0.26, 4.91);
  for (let n = -3; n <= 3; n++) block(factory, "oak", 0, 0.04, n * 0.71, 7.52, 0.106, 0.55);
  const panels = [];
  for (let i = 0; i < 5; i++) {
    const rack = group(factory);
    rack.position.set(0, 0.125, -1.84 + i * 0.915);
    const opening = i % 2 === 0;
    const pieces = [];
    for (const y of [0, 3.04]) {
      block(rack, "steel", 0, y, 0, 7.27, 0.08, 0.23);
      block(rack, "brushed", 0, y + 0.036, 0.114, 7.27, 0.045, 0.042);
    }
    for (let j = 0; j <= 14; j++) {
      const post = group(rack),
        x = (j - 7) * 0.512;
      post.position.x = x;
      pieces.push(post);
      const hole = opening && Math.abs(j - 7) < 3;
      for (const [y, h] of hole
        ? [
            [0.34, 0.65],
            [2.75, 0.52],
          ]
        : [[1.52, 3.03]]) {
        block(post, "steel", 0, y, 0, 0.048, h, 0.198);
        block(post, "brushed", 0.022, y, 0.098, 0.099, h, 0.029);
        block(post, "carbon", -0.026, y, 0, 0.008, h, 0.142);
      }
    }
    if (opening) for (const y of [0.67, 2.45]) block(rack, "steel", 0, y, 0, 3.05, 0.112, 0.24);
    panels.push({ rack, pieces });
  }
  for (const x of [-3.21, 3.21]) {
    for (const z of [-2.16, 2.16]) block(factory, "veneer", x, 0.91, z, 0.103, 1.72, 0.146);
    block(factory, "oak", x, 0.19, 0, 0.137, 0.162, 4.66);
  }
  // A glazed assembly and the original kitchen share the inspection platform.
  const dispatch = group(),
    display = group(dispatch);
  contact(display, 8, 6.1, -0.28);
  block(display, "tile", 0, -0.1, 0, 8.5, 0.21, 6.2);
  const kitchen = group(display);
  fromHouse(kitchen, (g) => g.lane === "kitchen");
  kitchen.position.set(-1.33, 0.073, 5.34);
  const windows = group(display);
  windows.position.set(-2.5, 0.03, -0.75);
  for (let j = 0; j < 3; j++) {
    const z = j * 0.34;
    for (const x of [-1.1, 0, 1.1]) block(windows, "black", x, 1.28, z, 0.068, 2.56, 0.103);
    for (const y of [0, 2.56]) block(windows, "black", 0, y, z, 2.26, 0.065, 0.113);
    block(windows, "glass", 0, 1.28, z, 2.19, 2.53, 0.024);
  }
  for (const x of [-3.46, -1.61]) block(display, "oak", x, 0.122, -1.81, 0.19, 0.24, 1.72);
  const bath = group(display);
  fromHouse(bath, (g) => g.lane === "ensuite");
  bath.position.set(1.47, -2.03, 4.82);
  bath.scale.setScalar(0.7);
  // A moving brass inspection light precedes the protective sleeves.
  const inspect = group(display);
  block(inspect, "brass", 0, 0.12, 2.95, 0.059, 0.065, 0.17);
  block(inspect, "lamp", 0, 0.076, 2.95, 0.2, 0.02, 0.11);
  const parcels = [];
  function pack(code, name, w, h, d, x, z) {
    const root = group(dispatch),
      cover = group(root);
    contact(root, w, d, -0.27);
    for (const u of [-1, 0, 1]) block(root, "veneer", u * w * 0.4, -0.13, 0, 0.22, 0.2, d + 0.15);
    block(root, "oak", 0, 0.02, 0, w + 0.16, 0.112, d + 0.16);
    block(cover, "linen", 0, h / 2, 0, w, h, d);
    block(cover, "oak", 0, h, 0, w + 0.09, 0.078, d + 0.095);
    for (const side of [-1, 1]) {
      for (const face of [-1, 1]) {
        block(cover, "oak", side * (w * 0.5 - 0.062), h * 0.5, face * d * 0.5, 0.125, h, 0.1);
        block(cover, "carbon", side * w * 0.362, h * 0.5, face * d * 0.5, 0.064, h, 0.052);
        block(cover, "oak", side * w * 0.5, h * 0.5, face * (d * 0.5 - 0.067), 0.09, h, 0.133);
      }
      block(cover, "carbon", side * w * 0.362, h + 0.05, 0, 0.067, 0.027, d + 0.12);
      block(cover, "veneer", side * w * 0.5, h * 0.55, 0, 0.066, 0.064, d);
    }
    const label = document.createElement("canvas");
    label.width = 512;
    label.height = 256;
    const c = label.getContext("2d");
    c.fillStyle = "#35332f";
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = "#e1c395";
    c.font = "550 43px Geist";
    c.fillText("S O L A C E", 28, 58);
    c.fillStyle = "#fffdf4";
    c.font = "560 100px Geist";
    c.fillText(code, 22, 166);
    c.font = "520 43px Geist";
    c.fillText(name, 28, 228);
    const texture = keep(new T.CanvasTexture(label));
    texture.colorSpace = T.SRGBColorSpace;
    const tag = new T.Mesh(plane, keep(new T.MeshBasicMaterial({ map: texture, toneMapped: false })));
    tag.position.set(0, 0.56 * h, d / 2 + 0.016);
    tag.scale.set(w * 0.65, w * 0.325, 1);
    cover.add(tag);
    parcels.push({ root, cover, x, z });
  }
  pack("W-01", "WINDOWS", 2.72, 3.2, 1.49, -3.02, -0.64);
  pack("K-01", "KITCHEN", 3.39, 2.5, 2.54, 0.16, 0.71);
  pack("B-01", "BATHROOM", 2.45, 2.15, 1.87, 3.4, -0.2);
  function render(t, layout, renderer, houseCamera) {
    const { width: w, height: h, points, span, final, portrait } = layout;
    camera.right = w;
    camera.bottom = -h;
    camera.top = 0;
    camera.updateProjectionMatrix();
    detail.visible = false;
    ground.visible = true;
    dispatch.visible = true;
    const { join, excavation: dig, footing, walls, slab, erect, centre, dispatch: trips } = sequence(t);
    const [left, mid, right] = points;
    const ready = [mix(left[0], mid[0], portrait ? 0.5 : 0.485), mix(left[1], mid[1], 0.5)];
    const gx = mix(mix(left[0], ready[0], join), final[0], centre),
      gy = mix(mix(left[1], ready[1], join), final[1], centre);
    const size = mix(span * (0.035 + (portrait ? 0.001 : 0.009) * join), final[2], centre);
    place(
      ground,
      gx,
      gy + size * (0.16 * join + 1.65 * centre),
      size,
      -0.57 + 1.28 * ease(t, 28.6, 33.95),
      0.48 - 0.18 * join,
    );
    excavation.scale.y = Math.max(0.001, 1 - dig);
    excavation.visible = dig < 1;
    for (const [part, progress, level] of [
      [perimeter, footing, footingY],
      [shell, walls, -3.2],
    ]) {
      part.visible = progress > 0;
      part.scale.y = Math.max(0.001, progress);
      part.position.y = level * (1 - progress);
    }
    stakes.visible = t < 29.03;
    stakes.scale.y = Math.max(0.001, 1 - ease(t, 27.65, 29.03));
    garage.visible = foundation.visible = slab > 0;
    garage.scale.y = Math.max(0.001, slab);
    garage.position.y = -0.31 * (1 - slab);
    foundation.scale.z = Math.max(0.001, slab);
    foundation.position.z = -8.46 * (1 - slab);
    stages.forEach((stage, i) => {
      const f = ease(erect, [0, 0.09, 0.3, 0.49, 0.81][i], [0.09, 0.31, 0.5, 0.82, 1][i]);
      stage.visible = f > 0;
      stage.scale.y = Math.max(0.001, f);
      stage.position.y = [-0.27, 0, 2.68, 2.97, 5.65][i] * (1 - f);
    });

    const move = ease(t, 29.82, 31.25);
    factory.visible = move < 1;
    place(
      factory,
      mix(mid[0], ready[0], move),
      mix(mid[1], ready[1], move) + span * 0.124 * (1 - move),
      span * 0.112 * (1 - move * move),
      -0.59 + 0.23 * ease(t, 25, 30),
      0.34,
    );
    panels.forEach(({ rack, pieces }, i) => {
      const progress = ease(t, 24.25 + 0.8 * i, 25.97 + 0.8 * i);
      rack.scale.y = Math.max(0.001, progress);
      rack.position.z = -2.14 + i * 0.915 + 0.3 * progress;
      pieces.forEach((post, j) => (post.scale.y = 0.08 + 0.92 * ease(progress, j / 30, 0.48 + j / 30)));
    });
    place(dispatch, right[0], right[1] + span * 0.093, span * 0.096, 0.77 - 0.51 * ease(t, 27, 30), 0.34);
    const packed = ease(t, 27.9, 28.79);
    display.visible = packed < 1;
    display.scale.setScalar(Math.max(0.001, 1 - packed));
    display.position.x = 2.94 * packed;
    windows.position.z = -2.88 + ease(t, 25, 27.3) * 0.75;
    kitchen.position.y = 0.073 + (1 - ease(t, 24.7, 26.83)) * 0.59;
    inspect.position.x = mix(-4.01, 4.01, ease(t, 25.25, 28.24));
    for (const [i, { root, cover, x, z }] of parcels.entries()) {
      const appear = ease(t, 28.12 + i * 0.25, 29.0 + i * 0.25),
        trip = trips[i];
      root.visible = appear > 0 && trip < 1;
      cover.scale.y = Math.max(0.001, appear);
      root.scale.setScalar(Math.max(0.001, Math.sqrt(appear) * (1 - trip)));
      // Deliver each consignment on a distinct arc in screen space.
      const destination = new T.Vector3(gx, -gy, 0);
      dispatch.worldToLocal(destination);
      root.position.set(
        mix(x, destination.x, trip),
        mix(0.074, destination.y, trip),
        mix(z, destination.z, trip),
      );
    }
    // Match the parallel scene to the live house camera in clip space.
    // Moving the same floor and roof assemblies into register before the
    // dissolve avoids showing two differently sized frames on top of each other.
    if (t > 34.38) {
      const shift = ease(t, 34.38, 35.31);
      const lift = shift * shift;
      const upper = model.groups.find((g) => g.lane === "frame" && g.floor === 1);
      const roof = model.groups.find((g) => g.lane === "rafters");
      const main = model.groups.find((g) => g.lane === "frame" && g.floor === 0);
      for (const [i, g] of [main, main, upper, upper, roof].entries())
        stages[i].position.y += g.offset.y * lift;
      garage.position.y = main.offset.y * lift;
      ground.updateMatrixWorld(true);
      camera.updateMatrixWorld();
      const target = houseCamera.projectionMatrix.clone().multiply(houseCamera.matrixWorldInverse);
      target.multiplyScalar(1 / target.elements[15]);
      target.multiply(ground.matrixWorld.clone().invert()).multiply(camera.matrixWorld);
      const elements = camera.projectionMatrix.elements;
      for (let i = 0; i < 16; i++) elements[i] = mix(elements[i], target.elements[i], shift);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    renderer.render(scene, camera);
  }
  return {
    render,
    study,
    dispose() {
      for (const item of owned) item.dispose();
    },
  };
}
