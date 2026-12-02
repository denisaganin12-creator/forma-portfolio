const levels = /** @type {const} */ ([
  "reduced",
  "low",
  "balanced",
  "high",
  "ultra",
]);
const profiles = {
  reduced: {
    dpr: 1,
    fps: 0,
    segments: 72,
    sides: 18,
    particles: 560,
    webgl: false,
    motion: false,
  },
  low: {
    dpr: 1,
    fps: 24,
    segments: 72,
    sides: 18,
    particles: 700,
    webgl: false,
    motion: true,
  },
  balanced: {
    dpr: 1.25,
    fps: 30,
    segments: 112,
    sides: 32,
    particles: 1250,
    webgl: true,
    motion: true,
  },
  high: {
    dpr: 1.6,
    fps: 45,
    segments: 156,
    sides: 44,
    particles: 1900,
    webgl: true,
    motion: true,
  },
  ultra: {
    dpr: 2,
    fps: 60,
    segments: 204,
    sides: 60,
    particles: 2600,
    webgl: true,
    motion: true,
  },
};

/** @typedef {typeof levels[number]} Level */
/** @typedef {Level | "auto"} Mode */
/** @typedef {{ level: Level } & typeof profiles.balanced} GraphicSettings */

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const coarsePointer = matchMedia("(pointer: coarse)");
const modeKey = "forma-graphics-quality";
const validMode = (mode) => mode === "auto" || levels.includes(mode);

function readMode() {
  try {
    const saved = localStorage.getItem(modeKey);
    return /** @type {Mode} */ (validMode(saved) ? saved : "auto");
  } catch {
    return "auto";
  }
}

function preferredLevel() {
  const hardware =
    /** @type {Navigator & {deviceMemory?: number, connection?: {saveData?: boolean}}} */ (
      navigator
    );
  const memory = hardware.deviceMemory || 4;
  const threads = hardware.hardwareConcurrency || 4;
  if (hardware.connection?.saveData || memory <= 2 || threads <= 2)
    return "low";
  if (coarsePointer.matches || memory < 6 || threads < 6) return "balanced";
  if (memory >= 8 && threads >= 12) return "ultra";
  return "high";
}

/** @type {Mode} */
let mode = readMode();
let cap = levels.length - 1;
let slowFrames = 0;
let changedAt = performance.now();
const subscribers = new Set();

function effectiveProfile() {
  const selected = mode === "auto" ? preferredLevel() : mode;
  const level = reducedMotion.matches
    ? "reduced"
    : levels[Math.min(levels.indexOf(selected), cap)];
  return { level, ...profiles[level] };
}

let current = effectiveProfile();

function publish() {
  current = effectiveProfile();
  document.documentElement.dataset.graphicsQuality = current.level;
  for (const receive of subscribers) receive(current);
}

reduceOnChange(reducedMotion);
reduceOnChange(coarsePointer);
document.documentElement.dataset.graphicsQuality = current.level;

function reduceOnChange(query) {
  query.addEventListener("change", () => {
    slowFrames = 0;
    publish();
  });
}

export const graphicsQuality = {
  get current() {
    return current;
  },
  get mode() {
    return mode;
  },
  /** @param {Mode} next */
  select(next) {
    if (!validMode(next) || mode === next) return;
    mode = next;
    cap = levels.length - 1;
    slowFrames = 0;
    changedAt = performance.now();
    try {
      localStorage.setItem(modeKey, mode);
    } catch {}
    publish();
  },
  /** @param {(settings: GraphicSettings) => void} receive */
  subscribe(receive) {
    subscribers.add(receive);
    receive(current);
    return () => subscribers.delete(receive);
  },
  reportFrame(durationMs, expectedMs) {
    if (
      document.hidden ||
      !current.motion ||
      current.level === "low" ||
      durationMs <= 0 ||
      performance.now() - changedAt < 1200
    )
      return;
    slowFrames =
      durationMs > Math.max(26, expectedMs * 1.5)
        ? slowFrames + 1
        : Math.max(0, slowFrames - 2);
    if (slowFrames < 15) return;
    slowFrames = 0;
    changedAt = performance.now();
    cap = Math.max(1, levels.indexOf(current.level) - 1);
    publish();
  },
};
