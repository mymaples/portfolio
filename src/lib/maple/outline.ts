/**
 * The sugar maple (Acer saccharum) leaf outline and its veins, generated in
 * code: the Backdrop ships no 3D model file. Ported from the Maple Backdrop
 * prototype (playground/maple-backdrop.html). Pure and Three.js-free, so it
 * can be tested and is only bundled with the scene.
 */

export type Point = [x: number, y: number];

/** A marked point on the outline: a primary lobe tip (`P`) or a large marginal tooth (`T`). */
export interface OutlineMark {
  type: "P" | "T";
  x: number;
  y: number;
}

export interface LeafOutline {
  /** The closed outline, petiole at (0, 0), tip of the terminal lobe at (0, 1). */
  pts: Point[];
  marks: OutlineMark[];
}

/** A seeded random generator (mulberry32) returning values in [0, 1). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One side profile point: distance along the vein, half-width, and `T` for a sharp tooth. */
type Profile = [u: number, v: number, mark?: "T"];

interface Lobe {
  /** Angle of the lobe's primary vein from the petiole, in degrees. */
  deg: number;
  len: number;
  /** The edge on the side facing the terminal lobe (or the right of the terminal lobe). */
  side: Profile[];
  /** The edge on the side facing the base. */
  under?: Profile[];
}

/*
 * Five palmate lobes: a squarish terminal lobe, two broad laterals and two
 * small basal lobes (the right half is described; the left mirrors it). Each
 * lobe is built around its primary vein. T marks one of the few large,
 * sharp-tipped marginal teeth; the edges between teeth sag into shallow
 * concave curves. Lobes are joined by deep, rounded U-sinuses, and the base is
 * broad and nearly truncate.
 */
const TERMINAL: Lobe = {
  deg: 90,
  len: 1.0,
  side: [[0.4, 0.11], [0.53, 0.15], [0.65, 0.24, "T"], [0.69, 0.16], [0.78, 0.14], [0.84, 0.15, "T"], [0.9, 0.07]],
};
const LATERAL: Lobe = {
  deg: 40,
  len: 0.88,
  side: [[0.42, 0.11], [0.55, 0.15], [0.66, 0.23, "T"], [0.71, 0.15], [0.8, 0.12], [0.85, 0.13, "T"], [0.92, 0.06]],
  under: [[0.46, 0.12], [0.6, 0.15], [0.69, 0.22, "T"], [0.75, 0.13], [0.86, 0.08], [0.93, 0.05]],
};
const BASAL: Lobe = {
  deg: -16,
  len: 0.48,
  side: [[0.58, 0.09], [0.71, 0.12], [0.8, 0.18, "T"], [0.86, 0.1], [0.94, 0.05]],
  under: [[0.32, 0.05], [0.62, 0.08], [0.86, 0.06]],
};

/** How far each U-sinus dips toward the petiole. */
const SINUS = 0.16;

type Ctrl = [x: number, y: number, sharp: boolean];

const dirOf = (lobe: Lobe): Point => {
  const a = (lobe.deg * Math.PI) / 180;
  return [Math.cos(a), Math.sin(a)];
};

const cubic = (p0: Point, c1: Point, c2: Point, p3: Point, t: number): Point => {
  const u = 1 - t;
  const at = (k: 0 | 1) => u * u * u * p0[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t * t * t * p3[k];
  return [at(0), at(1)];
};

/** Builds the full outline: the right half from control points, mirrored. */
export function mapleOutline(): LeafOutline {
  const ctrl: Ctrl[] = [];
  const marks: OutlineMark[] = [];
  const at = (lobe: Lobe, u: number, v: number): Point => {
    const d = dirOf(lobe);
    const n: Point = [-d[1], d[0]];
    return [d[0] * u * lobe.len + n[0] * v, d[1] * u * lobe.len + n[1] * v];
  };
  const add = (p: Point, type?: "P" | "T") => {
    ctrl.push([p[0], p[1], !!type]);
    if (type) marks.push({ type, x: p[0], y: p[1] });
  };
  const last = (): Point => [ctrl[ctrl.length - 1][0], ctrl[ctrl.length - 1][1]];
  // A U curve: back down lobe A's axis, in, and up lobe B's.
  const sinus = (from: Point, to: Point, a: Lobe, b: Lobe) => {
    const ax = dirOf(a);
    const bx = dirOf(b);
    const dip = Math.min(SINUS, 0.6 * Math.hypot(to[0] - from[0], to[1] - from[1]));
    const c1: Point = [from[0] - ax[0] * dip, from[1] - ax[1] * dip];
    const c2: Point = [to[0] - bx[0] * dip, to[1] - bx[1] * dip];
    for (let i = 1; i < 6; i++) ctrl.push([...cubic(from, c1, c2, to, i / 6), false]);
  };
  const lobe = (l: Lobe) => {
    l.side.forEach(([u, v, m]) => add(at(l, u, v), m));
    add(at(l, 1, 0), "P");
    [...(l.under ?? [])].reverse().forEach(([u, v, m]) => add(at(l, u, -v), m));
  };

  // Right half, clockwise from the terminal tip down to the petiole.
  add(at(TERMINAL, 1, 0), "P");
  [...TERMINAL.side].reverse().forEach(([u, v, m]) => add(at(TERMINAL, u, -v), m));
  sinus(last(), at(LATERAL, LATERAL.side[0][0], LATERAL.side[0][1]), TERMINAL, LATERAL);
  lobe(LATERAL);
  sinus(last(), at(BASAL, BASAL.side[0][0], BASAL.side[0][1]), LATERAL, BASAL);
  lobe(BASAL);
  // Broad, nearly truncate base: the edge runs almost level back in to the petiole.
  const e = last();
  const c1: Point = [e[0] * 0.55, e[1] * 0.2];
  const c2: Point = [0.05, 0];
  for (let i = 1; i < 6; i++) ctrl.push([...cubic(e, c1, c2, [0, 0], i / 6), false]);
  ctrl.push([0, 0, true]);

  const right = smooth(ctrl); // tip -> petiole
  const left = right
    .slice(1, -1)
    .reverse()
    .map(([x, y]): Point => [-x, y]);
  const full = [right[right.length - 1], ...left, ...right.slice(0, -1)];
  const mirrored = marks.filter((m) => m.x > 1e-6).map((m) => ({ ...m, x: -m.x }));
  return { pts: densify(full, 0.03), marks: [...marks, ...mirrored] };
}

/** Catmull-Rom through the control points, with a hard corner (zero tangent) at every sharp point. */
function smooth(ctrl: Ctrl[], steps = 6): Point[] {
  const out: Point[] = [];
  const tan = (i: number): Point => {
    if (ctrl[i][2] || i === 0 || i === ctrl.length - 1) return [0, 0];
    return [(ctrl[i + 1][0] - ctrl[i - 1][0]) / 2, (ctrl[i + 1][1] - ctrl[i - 1][1]) / 2];
  };
  for (let i = 0; i < ctrl.length - 1; i++) {
    const a = ctrl[i];
    const b = ctrl[i + 1];
    const ta = tan(i);
    const tb = tan(i + 1);
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const h00 = 2 * t3 - 3 * t2 + 1;
      const h10 = t3 - 2 * t2 + t;
      const h01 = -2 * t3 + 3 * t2;
      const h11 = t3 - t2;
      const at = (k: 0 | 1) => h00 * a[k] + h10 * ta[k] + h01 * b[k] + h11 * tb[k];
      out.push([at(0), at(1)]);
    }
  }
  const end = ctrl[ctrl.length - 1];
  out.push([end[0], end[1]]);
  return out;
}

/** Splits the closed polygon's edges so none is longer than `maxLen`. */
function densify(pts: Point[], maxLen: number): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / maxLen));
    for (let j = 0; j < n; j++) out.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]);
  }
  return out;
}

export interface VeinSegment {
  from: { x: number; y: number };
  to: { x: number; y: number };
}

/**
 * Palmate veins: a primary vein from the petiole to each lobe tip, and a
 * secondary from the nearest primary to each large tooth.
 */
export function veinPaths(outline: LeafOutline): { primary: VeinSegment[]; secondary: VeinSegment[] } {
  const tips = outline.marks.filter((m) => m.type === "P");
  const nearestOnPrimary = (m: OutlineMark) => {
    let best = { x: 0, y: 0, d: Infinity };
    for (const t of tips) {
      const len2 = t.x * t.x + t.y * t.y;
      const k = Math.max(0.15, Math.min(0.9, (m.x * t.x + m.y * t.y) / len2 - 0.14));
      const px = t.x * k;
      const py = t.y * k;
      const d = Math.hypot(m.x - px, m.y - py);
      if (d < best.d) best = { x: px, y: py, d };
    }
    return { x: best.x, y: best.y };
  };
  return {
    primary: tips.map((t) => ({ from: { x: 0, y: 0 }, to: t })),
    secondary: outline.marks.filter((m) => m.type === "T").map((m) => ({ from: nearestOnPrimary(m), to: m })),
  };
}
