// Choreography coordinates retain the approved camera keys and the original
// easing within the parallel scene. Playback seconds are mapped separately.
import { ease } from "./kit.js";
// All times are seconds on the film clock, including the clear beats.
// Keep the original display metrics as the reference for responsive sizing.
const headline = { enter: 1.15, hold: 1.45, exit: 1.05, gap: 0.25 };
const manufacturing = { enter: 0.85, hold: 1, exit: 0.85, gap: 0.2 };
const declaration = { enter: 0.95, hold: 1.15, exit: 0.95, gap: 0.2 };
let nextTitle = 2.69;
function title(lines, width, referenceWeight, { enter, hold, exit, gap }) {
  const text = lines.replace("/", lines.includes("-/") ? "" : " ");
  const at = nextTitle;
  const end = at + enter + hold + exit;
  nextTitle = end + gap;
  return { at, end, text, lines, width, referenceWeight, enter, exit };
}
export const introduction = [
  { at: 0, text: "House Delivery" },
  title("You see a/beautiful home.", 0.64, 555, headline),
  title("We see the future/of homebuilding.", 0.85, 630, headline),
  title("Precision-/engineered.", 0.76, 595, manufacturing),
  title("Factory-/manufactured.", 0.81, 595, manufacturing),
  title("Intelligently/coordinated.", 0.86, 605, manufacturing),
  title("Thousands of/components.", 0.76, 560, declaration),
  title("One integrated/system.", 0.86, 650, declaration),
];
export function cinematicEase(t) {
  const x = Math.max(0, Math.min(1, t));
  return 0.5 - 0.5 * Math.cos(Math.PI * x);
}
export function titleOpacity(clock, cue) {
  if (clock <= cue.at || clock >= cue.end) return 0;
  if (clock < cue.at + cue.enter) return cinematicEase((clock - cue.at) / cue.enter);
  return 1 - cinematicEase((clock - (cue.end - cue.exit)) / cue.exit);
}
// Preserve the model pullback and the 1.4 seconds of lift under the last cue.
export const opening = { start: 4.35, model: 6.35, wide: 8.5, seconds: nextTitle - 3.55, end: nextTitle };
const message = 53.65;
// Halve the former 9.85 s of visibility, retaining both original fade curves.
const fadeOut = 1.5;
const fade = message + 4.925 - fadeOut;
const brand = fade + fadeOut + 0.65;
export const ending = {
  move: 48,
  align: 51.25,
  photo: 53.05,
  message,
  fade,
  fadeOut,
  brand,
  end: brand + 3.5,
};
// Each rate starts at a stationary boundary, in the same source coordinates.
// A single invertible mapping keeps playback, scrubbing and frame review in sync.
// Extend only the stationary frame hold. The existing component and
// delivery clocks retain their rates and their original key positions.
export const study = {
  start: 26.16,
  end: 26.5,
  seconds: 4,
  title: "More living space.\nMore possibilities.",
};
export const studyTime = (t) => ((t - study.start) * study.seconds) / (study.end - study.start);
const segments = [
  [0, opening.start / (opening.seconds - (opening.model - opening.start))],
  [opening.start, 1],
  [opening.wide, 0.85],
  [25.4, ((study.start - 25.4) * 0.85) / (26.5 - 25.4)],
  [study.start, (study.end - study.start) / study.seconds],
  [26.5, 0.8],
  [42, 0.85],
  [46, 1],
];
const schedule = [];
for (const [scene, rate] of segments) {
  const last = schedule.at(-1);
  const elapsed = last ? last.elapsed + (scene - last.scene) / last.rate : 0;
  schedule.push({ scene, elapsed, rate });
}
export function secondsAt(t) {
  const segment = schedule.findLast((item) => item.scene <= t);
  return segment.elapsed + (t - segment.scene) / segment.rate;
}
export const duration = secondsAt(ending.end);
export function sceneAt(seconds) {
  if (seconds >= duration) return ending.end;
  const segment = schedule.findLast((item) => item.elapsed <= seconds);
  return segment.scene + (seconds - segment.elapsed) * segment.rate;
}
export const storyTime = (t) => t - 4.5 - 1.5 * ease(t, 26.5, 39);
export const phases = [
  introduction[0].text,
  "Roofing. Cladding. Exterior finishes.",
  "Windows. Doors. Insulation.",
  "Kitchens. Bathrooms. Flooring.\nCabinetry. Lighting.",
  "Appliances. Heating. Cooling. Ventilation.",
  "Precision-engineered structural framing.",
  "Once your design is finalized,\nthree coordinated pathways begin.",
  "Working simultaneously to help save time,\nreduce costs and increase efficiency.",
  "Three pathways.\nOne destination.",
  "Your home.",
  "Thousands of components.\nOne beautifully coordinated home.",
  "We Deliver It All.",
  "Architecture Delivered.",
];
function clock(local) {
  let lo = 26.5,
    hi = 42;
  for (let i = 0; i < 32; i++) {
    const mid = (lo + hi) / 2;
    if (storyTime(mid) < local) lo = mid;
    else hi = mid;
  }
  return hi;
}
export const cues = [
  0,
  sceneAt(opening.end), // Let the first lift begin beneath the last title.
  12.6,
  16.6,
  20.6,
  23.6,
  26.5,
  clock(25.23),
  clock(30.5),
  clock(33.04),
  42.22,
  ending.message,
  ending.brand,
];
