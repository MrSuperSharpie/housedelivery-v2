import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { palette } from "./surfaces.js";

export const ease = (p, a, b) => {
  const f = Math.min(1, Math.max(0, (p - a) / (b - a)));
  return f * f * (3 - 2 * f);
};
const zero = [0, 0, 0];
// Grade stays fixed. The stack separates from its supporting walls only
// during the final structural study and seats again on the return.
export const exposure = (p, returning) => (returning ? ease(p, 0.08, 0.49) : ease(p, 0.8, 0.965));
export const separation = (p, returning) => 2.35 * (returning ? ease(p, 0.34, 1) : ease(p, 0.836, 1));
export function kit(scene) {
  const { materials, dispose } = palette(),
    groups = [],
    batches = new Map();
  const shapes = {
    box: new T.BoxGeometry(),
    soft: new RoundedBoxGeometry(1, 1, 1, 1, 0.055),
    cylinder: new T.CylinderGeometry(0.5, 0.5, 1, 20),
    sphere: new T.SphereGeometry(0.5, 20, 12),
    leaf: new T.ConeGeometry(0.5, 1, 5),
    spray: new T.IcosahedronGeometry(0.5, 0),
    wire: new T.TorusGeometry(0.44, 0.008, 6, 48),
    ring: new T.TorusGeometry(0.44, 0.06, 8, 32),
    tub: new T.LatheGeometry(
      [
        [0, -0.5],
        [0.29, -0.5],
        [0.35, -0.48],
        [0.39, -0.4],
        [0.49, 0.37],
        [0.5, 0.48],
        [0.49, 0.5],
        [0.46, 0.5],
        [0.45, 0.47],
        [0.34, -0.27],
        [0.3, -0.35],
        [0, -0.35],
      ].map((v) => new T.Vector2(...v)),
      48,
    ),
  };
  // Batch by choreography so the finishes can recede without fading the steel.
  function assembly(s, name, o) {
    if (o.variant === "timber" || s === "services") return null;
    if (s === "climate") return o.utility ? "laundry" : "pump";
    if (s === "context") return o.grade ? "grade" : "site";
    if (s === "kitchen" || s === "appliances") return "kitchen";
    if (o.primary) return "ensuite";
    if (s === "basement") return o.lane;
    if (s === "foundation") return "base";
    if (s === "roof") return o.variant ? "rafters" : "roof";
    if (s === "skin") return "cladding";
    if (o.shell) return "envelope";
    if (name === "Dining pendants") return "dining";
    if (o.ceiling) return "ceiling";
    if (s === "windows" && !name.startsWith("Interior")) return "glazing";
    if (s === "frame") return name === "Stair stringers" ? "rooms" : "frame";
    if (name === "Engineered oak flooring") return "floor";
    return "rooms";
  }
  function group(system, name, floor = 0, options = {}) {
    const lane = assembly(system, name, options);
    if (!lane) return { add() {}, line() {} };
    const g = {
      lane,
      system,
      name,
      floor,
      ...options,
      items: [],
      bounds: new T.Box3(),
      offset: new T.Vector3(),
    };
    groups.push(g);
    function add(mat, pos, size, shape = "box", rotation = zero) {
      const q = rotation.isQuaternion ? rotation : new T.Quaternion().setFromEuler(new T.Euler(...rotation));
      const matrix = new T.Matrix4().compose(new T.Vector3(...pos), q, new T.Vector3(...size));
      const key = mat + "/" + shape + "/" + lane;
      if (!batches.has(key)) batches.set(key, { mat, shape, lane, parts: [] });
      const part = { matrix, g, mat, shape };
      g.items.push(part);
      batches.get(key).parts.push(part);
      const geom = shapes[shape];
      if (!geom.boundingBox) geom.computeBoundingBox();
      g.bounds.union(geom.boundingBox.clone().applyMatrix4(matrix));
    }
    function line(mat, a, b, r, shape = "cylinder", width = r) {
      const start = new T.Vector3(...a),
        end = new T.Vector3(...b),
        dir = end.clone().sub(start);
      add(
        mat,
        start.lerp(end, 0.5).toArray(),
        [r, dir.length(), width],
        shape,
        new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()),
      );
    }
    return { add, line, g };
  }
  const meshes = [],
    extras = [];
  function build() {
    for (const batch of batches.values()) {
      const src = materials[batch.mat],
        m = src.clone();
      m.onBeforeCompile = src.onBeforeCompile;
      extras.push(m);
      const mesh = new T.InstancedMesh(shapes[batch.shape], m, batch.parts.length);
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      // Only upload an instanced batch if one of its rigid groups moved.
      batch.transforms = [...new Set(batch.parts.map((part) => part.g))].map((group) => ({
        group,
        scale: NaN,
        offset: new T.Vector3(),
      }));
      batch.mesh = mesh;
      meshes.push(mesh);
      scene.add(mesh);
    }
  }

  // All positions are absolute functions of the presentation coordinate.
  // The two rooms move as rigid groups and retain their own floor and lighting.
  const matrix = new T.Matrix4();
  function layout(progress, portrait = false, returning = false) {
    // Hold the storeys apart while the two side studies come forward.
    // During the four-second return, stow both rooms directly. Replaying
    // the utility interlude backwards would flash the appliances for a few frames.
    const p = returning ? progress : 1.25 * (Math.min(progress, 0.6) + Math.max(0, progress - 0.8));
    const focus = returning ? 0 : ease(progress, 0.6, 0.79) * (1 - ease(progress, 0.8, 0.98));
    const equipment = returning ? 0 : ease(progress, 0.663, 0.742) * (1 - ease(progress, 0.862, 0.947));
    const bath = returning ? 1 : 1 - ease(progress, 0.605, 0.66) + ease(progress, 0.945, 0.999);
    const roof = ease(p, 0, 0.24),
      finish = ease(p, 0.048, 0.25),
      glass = ease(p, 0.24, 0.475),
      wrap = ease(p, 0.27, 0.5),
      inside = ease(p, 0.5, 0.75),
      steel = ease(p, 0.75, 0.966);
    const rise = inside * 2.65 + steel * 1.48,
      lift = rise + roof * 2.58 + inside * 0.74 + steel * 0.94;
    const shell = 1 - 0.935 * ease(p, 0.502, 0.65) - 0.045 * steel;
    // Recede in place behind the envelope, then bring out the two room studies
    // beyond the outer panels. Never show them passing through a closed wall.
    const roomReveal = ease(p, 0.61, 0.745);
    const appear = 1 - ease(p, 0.495, 0.541) + ease(p, 0.61, 0.67);
    const travel = 0.814 * ease(p, 0.541, 0.609) + 0.186 * roomReveal;
    const reveal = exposure(progress, returning);
    const gap = separation(progress, returning);
    const alpha = {
      grade: 1 - ease(reveal, 0, 0.69),
      footing: reveal,
      slab: reveal,
      retaining: reveal,
      bearing: reveal,
      outside: reveal,
      suite: reveal,
      uncut: 0,
      site: 1 - ease(p, 0.012, 0.179),
      cladding: shell,
      glazing: 1 - 0.92 * ease(p, 0.517, 0.665) - 0.045 * steel,
      kitchen: appear,
      ensuite: appear * bath,
      laundry: 1 - ease(progress, 0.36, 0.426) + equipment,
      pump: 1 - ease(progress, 0.016, 0.14) + equipment,
      envelope: 1 - 0.985 * ease(p, 0.485, 0.627),
      rooms: 1 - 0.92 * steel,
      ceiling: 1 - ease(p, 0.31, 0.71),
      dining: 1 - ease(p, 0.36, 0.59),
      floor: 1 - 0.65 * steel,
    };
    const visible = [];
    for (const g of groups) {
      const { lane: k, floor: f, move = zero } = g;
      g.opacity = alpha[k] ?? 1;
      g.scale = 1;
      g.offset.set(0, f === 1 ? rise : 0, 0);
      if (k === "roof") g.offset.y = lift + roof * (g.move[1] > 3.4 ? 0.8 : 0);
      if (k === "rafters") g.offset.y = lift - 1.17 * roof;
      if (k === "ceiling") g.offset.y = f === 1 ? lift - 1.17 * roof : rise;
      if (k === "cladding" || k === "glazing" || k === "envelope") {
        const d = k === "cladding" ? finish * 0.58 : k === "glazing" ? glass * 0.475 : wrap * 0.51;
        g.offset.x = move[0] * d;
        g.offset.z = move[2] * d;
        if (k === "cladding" && move[1]) g.offset.y += rise;
        if (k === "cladding" || k === "glazing") g.offset.y -= inside * (f === 1 ? 1.18 : 0.61);
      }
      if (k === "kitchen" || k === "ensuite") {
        // Ease the coordinated room studies into the two foreground positions.
        const cook = k === "kitchen",
          factor = cook ? (portrait ? 1.55 : 1.58) + (portrait ? 0.3 : 0.64) * focus : 1.72;
        const x = cook ? 3.05 : -4.84,
          z = cook ? -5.34 : -5.04;
        const dx = portrait ? (cook ? -8.5 : -9.86) : cook ? 10.55 - 2 * focus : -11.45;
        const dz = portrait ? (cook ? 20.5 : 11.25) : cook ? 17.45 + 4.3 * focus : 2.85;
        g.scale = 1 + (factor - 1) * roomReveal;
        g.offset.set(
          dx * travel - x * (g.scale - 1),
          (portrait ? -6.7 : cook ? 0.38 : 1.35) * travel - f * 2.97 * (g.scale - 1 + travel),
          dz * travel - z * (g.scale - 1),
        );
      }
      if (k === "laundry" || k === "pump") {
        const pump = k === "pump";
        // The side-wall pad and laundry alcove each remain rigid, including
        // their supporting architecture. Transfer occurs outside the visible interval.
        const travel = ease(progress, 0.445, 0.644);
        const targetX = portrait ? -14.9 : -17.3;
        const targetZ = portrait ? 4.3 : -3.85;
        const scale = portrait ? 2.1 : 2.82;
        g.scale = 1 + (scale - 1) * travel;
        g.offset.set(
          (targetX - (pump ? -7.1 : 4.33) * scale) * travel,
          ((portrait ? -6.7 : 0.6) + (pump ? 0.255 * scale : 0)) * travel,
          (targetZ + (pump ? 1.68 * scale : 0) - (pump ? 5.5 : 2.94) * scale) * travel,
        );
      }
      if (g.system !== "basement" && !["kitchen", "ensuite", "pump", "laundry", "site", "grade"].includes(k))
        g.offset.y += gap;
      if (
        g.items.length &&
        (g.opacity > 0.001 ||
          k === "site" ||
          k === "kitchen" ||
          k === "ensuite" ||
          k === "laundry" ||
          k === "pump")
      )
        visible.push(g);
    }
    return { visible, alpha };
  }
  let shadowsChanged;
  function pose(progress, portrait, returning) {
    shadowsChanged = false;
    const { visible, alpha } = layout(progress, portrait, returning);
    for (const { mesh, parts, mat, lane, transforms } of batches.values()) {
      const opacity = alpha[lane] ?? 1;
      const cast = mesh.visible && mesh.castShadow;
      mesh.visible = opacity > 0.001;
      mesh.count = mesh.visible ? parts.length : 0;
      if (!mesh.visible) {
        if (cast) shadowsChanged = true;
        continue;
      }
      const surface = mesh.material;
      surface.opacity = materials[mat].opacity * opacity;
      const transparent = surface.opacity < 1;
      if (surface.transparent !== transparent) {
        surface.transparent = transparent;
        // Keep the overlapping site surfaces depth-tested as the court fades.
        // Otherwise the lawn paints over the paving at partial opacity.
        surface.depthWrite = !transparent || lane === "site";
        surface.needsUpdate = true;
      }
      mesh.castShadow = opacity > 0.72 && !materials[mat].transparent;
      mesh.renderOrder = lane === "glazing" ? 2 : lane === "cladding" ? 3 : 0;
      if (mat === "lamp") surface.emissiveIntensity = 2.2;
      let moved = false;
      for (const state of transforms) {
        const { scale, offset } = state.group;
        if (state.scale === scale && state.offset.equals(offset)) continue;
        state.scale = scale;
        state.offset.copy(offset);
        moved = true;
      }
      if (cast !== mesh.castShadow || (moved && mesh.castShadow)) shadowsChanged = true;
      if (!moved) continue;
      let n = 0;
      for (const part of parts) {
        const { scale, offset } = part.g;
        matrix.copy(part.matrix);
        const e = matrix.elements;
        if (scale !== 1) for (let j = 0; j < 15; j++) e[j] *= scale;
        e[12] += offset.x;
        e[13] += offset.y;
        e[14] += offset.z;
        mesh.setMatrixAt(n++, matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
    return visible;
  }
  return {
    group,
    build,
    meshes,
    groups,
    shapes,
    materials,
    pose,
    get shadowsChanged() {
      return shadowsChanged;
    },
    layout,
    dispose() {
      dispose();
      extras.forEach((m) => m.dispose());
      meshes.forEach((m) => m.dispose());
      Object.values(shapes).forEach((g) => g.dispose());
    },
  };
}
