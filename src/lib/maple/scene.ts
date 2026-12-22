/**
 * The autumn Backdrop scene (ADR-0004): sugar maple leaves drifting and
 * turning slowly down on a plain 2D canvas, in three depth layers, kept clear
 * of the name and headline. No Three.js and no WebGL, so it is small and also
 * runs on phones. Like the snow, it takes no pointer or scroll input and
 * pauses when off-screen or when the tab is hidden.
 */
import { startSceneLoop } from "../scene-loop";
import { currentTheme, THEME_SWITCHING_ATTR } from "../theme";
import { mapleOutline } from "./outline";

/** One depth layer: leaf span and fall speed ranges (CSS px, px/s), opacity, share of leaves. */
interface Layer {
  size: readonly [number, number];
  speed: readonly [number, number];
  alpha: readonly [number, number];
  share: number;
}

export const LEAF_CONFIG = {
  /** CSS px² of Backdrop per leaf. */
  areaPerLeaf: 65000,
  maxLeaves: 12,
  /** Far to near. Shares add up to 1. */
  layers: [
    { size: [18, 26], speed: [22, 32], alpha: [0.45, 0.6], share: 0.45 },
    { size: [28, 38], speed: [34, 46], alpha: [0.7, 0.8], share: 0.35 },
    { size: [40, 52], speed: [50, 66], alpha: [0.85, 0.95], share: 0.2 },
  ] satisfies Layer[],
  /** Steady sideways wind, px/s. */
  wind: 8,
  /** Side-to-side sway: rad/s range and px/s range. */
  sway: [0.5, 1.1],
  drift: [14, 30],
  /** Turning rate, rad/s. */
  spin: [-0.8, 0.8],
  /** One flat colour per leaf: the autumn swatches' mid colours, the same in both themes. */
  colours: ["#e0782a", "#bf2a1d", "#e3651d", "#eab22e", "#d99a2a"],
  /** Overall opacity per theme. */
  themeAlpha: { dark: 0.85, light: 1 },
  /** How fast the opacity eases to the new theme, per second. */
  themeEase: 4,
  /** The zone kept clear of leaves, as a share of the Backdrop. */
  clearW: 0.46,
  clearH: 0.34,
  /** Sideways push on a leaf at the zone's centre line, px/s. */
  clearPush: 60,
  /** Chance that a leaf respawning inside the zone's band is moved out of it. */
  clearBias: 0.5,
  maxPixelRatio: 2,
} as const;

/** The scene's size in CSS px. */
export interface Area {
  w: number;
  h: number;
}

/** The zone leaves steer around: its centre and half-extents, in CSS px. */
export interface ClearZone {
  x: number;
  y: number;
  hw: number;
  hh: number;
}

export interface Leaf {
  x: number;
  y: number;
  /** The leaf's span, px. */
  size: number;
  /** Fall speed, px/s. */
  speed: number;
  /** Sway rate, rad/s. */
  sway: number;
  /** Sway strength, px/s. */
  drift: number;
  phase: number;
  /** Turn, rad. */
  angle: number;
  /** Turning rate, rad/s. */
  spin: number;
  alpha: number;
  colour: string;
}

/** Pure: how many leaves a Backdrop of this size gets. */
export function leafCount({ w, h }: Area): number {
  return Math.min(LEAF_CONFIG.maxLeaves, Math.max(0, Math.round((w * h) / LEAF_CONFIG.areaPerLeaf)));
}

const between = (rand: () => number, [lo, hi]: readonly [number, number]) => lo + rand() * (hi - lo);

/** A leaf somewhere in `area`, in a depth layer picked by share. */
export function createLeaf(area: Area, rand: () => number): Leaf {
  const { w, h } = area;
  const pick = rand();
  let acc = 0;
  const layers = LEAF_CONFIG.layers;
  const layer = layers.find((l) => (acc += l.share) >= pick) ?? layers[layers.length - 1];
  const colours = LEAF_CONFIG.colours;
  return {
    x: rand() * w,
    y: rand() * h,
    size: between(rand, layer.size),
    speed: between(rand, layer.speed),
    sway: between(rand, LEAF_CONFIG.sway),
    drift: between(rand, LEAF_CONFIG.drift),
    phase: rand() * Math.PI * 2,
    angle: rand() * Math.PI * 2,
    spin: between(rand, LEAF_CONFIG.spin),
    alpha: between(rand, layer.alpha),
    colour: colours[Math.min(colours.length - 1, Math.floor(rand() * colours.length))],
  };
}

/**
 * A random x for a leaf coming in at the top. With the chance `clearBias`, one
 * that lands in the zone's band is moved out of it, on the same side, or the
 * other if that has no room; with no room either side it stays.
 */
function respawnX(w: number, clear: ClearZone | null, rand: () => number): number {
  const x = rand() * w;
  if (!clear || Math.abs(x - clear.x) >= clear.hw || rand() >= LEAF_CONFIG.clearBias) return x;
  const rightRoom = w - (clear.x + clear.hw);
  const leftRoom = clear.x - clear.hw;
  const sameSideRight = x >= clear.x;
  if (sameSideRight ? rightRoom > 0 : leftRoom > 0) {
    return sameSideRight ? clear.x + clear.hw + rand() * rightRoom : rand() * leftRoom;
  }
  if (sameSideRight ? leftRoom > 0 : rightRoom > 0) {
    return sameSideRight ? rand() * leftRoom : clear.x + clear.hw + rand() * rightRoom;
  }
  return x;
}

/**
 * Moves `l` on by `dt` seconds: down by its speed, sideways by the wind, its
 * sway and a push out of the clear zone, and round by its spin. A leaf below
 * the bottom goes back above the top at a new x; one past a side comes in
 * from the other.
 */
export function stepLeaf(l: Leaf, dt: number, area: Area, clear: ClearZone | null, rand: () => number): void {
  const { w, h } = area;
  l.phase += l.sway * dt;
  l.y += l.speed * dt;
  l.x += (LEAF_CONFIG.wind + Math.sin(l.phase) * l.drift) * dt;
  l.angle += l.spin * dt;
  if (clear) {
    const dx = l.x - clear.x;
    const reach = clear.hw + l.size;
    if (Math.abs(dx) < reach && Math.abs(l.y - clear.y) < clear.hh + l.size) {
      l.x += (dx < 0 ? -1 : 1) * LEAF_CONFIG.clearPush * (1 - Math.abs(dx) / reach) * dt;
    }
  }
  if (l.y - l.size > h) {
    l.y = -l.size;
    l.x = respawnX(w, clear, rand);
  }
  if (l.x < -l.size) l.x += w + 2 * l.size;
  else if (l.x > w + l.size) l.x -= w + 2 * l.size;
}

export interface MapleSceneOptions {
  /**
   * The name and headline. The clear zone (a share of the view set by
   * `clearW`/`clearH`) is centred on it; without it, there is no zone.
   */
  clearElement?: Element | null;
}

export interface MapleScene {
  /** Stops the scene for good and removes its canvas. */
  dispose(): void;
}

/** The leaf outline as one path, centred on its box, spanning 1 and with y down. */
function leafPath(): Path2D {
  const { pts } = mapleOutline();
  const xs = pts.map(([x]) => x);
  const ys = pts.map(([, y]) => y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const span = Math.max(x1 - x0, y1 - y0);
  const path = new Path2D();
  pts.forEach(([x, y], i) => {
    const px = (x - (x0 + x1) / 2) / span;
    const py = -(y - (y0 + y1) / 2) / span;
    if (i) path.lineTo(px, py);
    else path.moveTo(px, py);
  });
  path.closePath();
  return path;
}

/**
 * Mounts the scene's canvas in `container` and starts it. Throws if a 2D
 * context can't be had, so the caller keeps the fallback. Sets
 * `data-backdrop="ready"` on `container` once the first frame is drawn.
 */
export function startMapleScene(container: HTMLElement, options: MapleSceneOptions = {}): MapleScene {
  const root = document.documentElement;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No 2D canvas context");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  container.append(canvas);

  const shape = leafPath();
  const area: Area = { w: 0, h: 0 };
  let ratio = 1;
  let leaves: Leaf[] = [];
  let clear: ClearZone | null = null;

  // Opacity, eased toward the theme's.
  const target = () => LEAF_CONFIG.themeAlpha[currentTheme(root)];
  let themeAlpha: number = target();
  const easeAlpha = (dt: number) => {
    themeAlpha += (target() - themeAlpha) * Math.min(1, dt * LEAF_CONFIG.themeEase);
  };

  const draw = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const l of leaves) {
      const s = ratio * l.size;
      const cos = Math.cos(l.angle);
      const sin = Math.sin(l.angle);
      ctx.setTransform(s * cos, s * sin, -s * sin, s * cos, ratio * l.x, ratio * l.y);
      ctx.fillStyle = l.colour;
      ctx.globalAlpha = l.alpha * themeAlpha;
      ctx.fill(shape);
    }
    ctx.globalAlpha = 1;
    if (firstFrame) {
      firstFrame = false;
      container.dataset.backdrop = "ready";
    }
  };

  // Layout: keep the leaves where they were, relative to the size, and
  // add or drop some so the density stays the same.
  const resize = () => {
    const nw = container.clientWidth;
    const nh = container.clientHeight;
    if (!nw || !nh) return;
    ratio = Math.min(window.devicePixelRatio || 1, LEAF_CONFIG.maxPixelRatio);
    canvas.width = Math.round(nw * ratio);
    canvas.height = Math.round(nh * ratio);
    if (area.w && area.h) {
      for (const l of leaves) {
        l.x *= nw / area.w;
        l.y *= nh / area.h;
      }
    }
    area.w = nw;
    area.h = nh;
    const count = leafCount(area);
    if (leaves.length > count) leaves.length = count;
    while (leaves.length < count) leaves.push(createLeaf(area, Math.random));
    const el = options.clearElement;
    if (el) {
      const box = container.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      clear = {
        x: r.left + r.width / 2 - box.left,
        y: r.top + r.height / 2 - box.top,
        hw: (LEAF_CONFIG.clearW * nw) / 2,
        hh: (LEAF_CONFIG.clearH * nh) / 2,
      };
    }
  };
  const resizeObserver = new ResizeObserver(() => {
    // Resizing clears the canvas after this frame was drawn, so draw it again before it is painted.
    resize();
    draw();
  });
  resizeObserver.observe(container);

  const themeObserver = new MutationObserver(() => {
    // Eased only while the theme switch animates: a page brought back with Back changes at once.
    // A paused scene still shows the new opacity, without moving the leaves.
    if (!loop.running || !root.hasAttribute(THEME_SWITCHING_ATTR)) {
      easeAlpha(1);
      draw();
    }
  });
  themeObserver.observe(root, { attributes: true, attributeFilter: ["data-theme"] });

  let firstFrame = true;
  const frame = (dt: number) => {
    for (const l of leaves) stepLeaf(l, dt, area, clear, Math.random);
    easeAlpha(dt);
    draw();
  };

  const dispose = () => {
    loop.dispose();
    themeObserver.disconnect();
    resizeObserver.disconnect();
    canvas.remove();
  };

  resize();
  // Run state: only while on screen and the tab is visible.
  const loop = startSceneLoop(container, frame);
  return { dispose };
}
