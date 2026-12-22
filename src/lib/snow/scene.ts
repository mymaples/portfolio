/**
 * The winter Backdrop scene (ADR-0003): snow falling on a plain 2D canvas,
 * in three depth layers. No Three.js and no WebGL, so it is small and also
 * runs on phones. Like the leaves, it takes no pointer or scroll input and
 * pauses when off-screen or when the tab is hidden.
 */
import { startSceneLoop } from "../scene-loop";
import { currentTheme, THEME_SWITCHING_ATTR } from "../theme";

/** One depth layer: radius and fall speed ranges (CSS px, px/s), opacity, share of flakes. */
interface Layer {
  r: readonly [number, number];
  speed: readonly [number, number];
  alpha: readonly [number, number];
  share: number;
}

export const SNOW_CONFIG = {
  /** CSS px² of Backdrop per flake. */
  areaPerFlake: 6000,
  maxFlakes: 220,
  /** Far to near. Shares add up to 1. */
  layers: [
    { r: [0.6, 1.2], speed: [16, 28], alpha: [0.3, 0.5], share: 0.5 },
    { r: [1.3, 2], speed: [30, 46], alpha: [0.55, 0.7], share: 0.32 },
    { r: [2.1, 3.2], speed: [50, 72], alpha: [0.75, 0.95], share: 0.18 },
  ] satisfies Layer[],
  /** Steady sideways wind, px/s. */
  wind: 6,
  /** Side-to-side sway: rad/s range and px/s range. */
  sway: [0.4, 1.2],
  drift: [6, 18],
  /** Flake colour per theme, and an overall opacity. */
  colours: {
    dark: { rgb: [255, 255, 255], alpha: 0.85 },
    light: { rgb: [143, 163, 184], alpha: 0.9 },
  },
  /** How fast the colour eases to the new theme, per second. */
  themeEase: 4,
  maxPixelRatio: 2,
} as const;

/** The scene's size in CSS px. */
export interface Area {
  w: number;
  h: number;
}

export interface Flake {
  x: number;
  y: number;
  r: number;
  /** Fall speed, px/s. */
  speed: number;
  /** Sway rate, rad/s. */
  sway: number;
  /** Sway strength, px/s. */
  drift: number;
  phase: number;
  alpha: number;
}

/** Pure: how many flakes a Backdrop of this size gets. */
export function flakeCount({ w, h }: Area): number {
  return Math.min(SNOW_CONFIG.maxFlakes, Math.max(0, Math.round((w * h) / SNOW_CONFIG.areaPerFlake)));
}

const between = (rand: () => number, [lo, hi]: readonly [number, number]) => lo + rand() * (hi - lo);

/** A flake somewhere in `area`, in a depth layer picked by share. */
export function createFlake(area: Area, rand: () => number): Flake {
  const { w, h } = area;
  const pick = rand();
  let acc = 0;
  const layers = SNOW_CONFIG.layers;
  const layer = layers.find((l) => (acc += l.share) >= pick) ?? layers[layers.length - 1];
  return {
    x: rand() * w,
    y: rand() * h,
    r: between(rand, layer.r),
    speed: between(rand, layer.speed),
    sway: between(rand, SNOW_CONFIG.sway),
    drift: between(rand, SNOW_CONFIG.drift),
    phase: rand() * Math.PI * 2,
    alpha: between(rand, layer.alpha),
  };
}

/**
 * Moves `f` on by `dt` seconds: down by its speed, sideways by the wind and
 * its sway. A flake below the bottom goes back above the top at a new x; one
 * past a side comes in from the other.
 */
export function stepFlake(f: Flake, dt: number, area: Area, rand: () => number): void {
  const { w, h } = area;
  f.phase += f.sway * dt;
  f.y += f.speed * dt;
  f.x += (SNOW_CONFIG.wind + Math.sin(f.phase) * f.drift) * dt;
  if (f.y - f.r > h) {
    f.y = -f.r;
    f.x = rand() * w;
  }
  if (f.x < -f.r) f.x += w + 2 * f.r;
  else if (f.x > w + f.r) f.x -= w + 2 * f.r;
}

export interface SnowScene {
  /** Stops the scene for good and removes its canvas. */
  dispose(): void;
}

type Rgb = [number, number, number];

/**
 * Mounts the scene's canvas in `container` and starts it. Throws if a 2D
 * context can't be had, so the caller keeps the fallback. Sets
 * `data-backdrop="ready"` on `container` once the first frame is drawn.
 */
export function startSnowScene(container: HTMLElement): SnowScene {
  const root = document.documentElement;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No 2D canvas context");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  container.append(canvas);

  const area: Area = { w: 0, h: 0 };
  let flakes: Flake[] = [];

  // Colour, eased toward the theme's.
  const target = () => SNOW_CONFIG.colours[currentTheme(root)];
  const colour = { rgb: [...target().rgb] as Rgb, alpha: target().alpha as number };
  const easeColour = (dt: number) => {
    const t = target();
    const k = Math.min(1, dt * SNOW_CONFIG.themeEase);
    colour.rgb = colour.rgb.map((c, i) => c + (t.rgb[i] - c) * k) as Rgb;
    colour.alpha += (t.alpha - colour.alpha) * k;
  };

  const draw = () => {
    ctx.clearRect(0, 0, area.w, area.h);
    const [r, g, b] = colour.rgb.map(Math.round);
    ctx.fillStyle = `rgb(${r} ${g} ${b})`;
    for (const f of flakes) {
      ctx.globalAlpha = f.alpha * colour.alpha;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (firstFrame) {
      firstFrame = false;
      container.dataset.backdrop = "ready";
    }
  };

  // Layout: keep the flakes where they were, relative to the size, and
  // add or drop some so the density stays the same.
  const resize = () => {
    const nw = container.clientWidth;
    const nh = container.clientHeight;
    if (!nw || !nh) return;
    const ratio = Math.min(window.devicePixelRatio || 1, SNOW_CONFIG.maxPixelRatio);
    canvas.width = Math.round(nw * ratio);
    canvas.height = Math.round(nh * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (area.w && area.h) {
      for (const f of flakes) {
        f.x *= nw / area.w;
        f.y *= nh / area.h;
      }
    }
    area.w = nw;
    area.h = nh;
    const count = flakeCount(area);
    if (flakes.length > count) flakes.length = count;
    while (flakes.length < count) flakes.push(createFlake(area, Math.random));
  };
  const resizeObserver = new ResizeObserver(() => {
    // Resizing clears the canvas after this frame was drawn, so draw it again before it is painted.
    resize();
    draw();
  });
  resizeObserver.observe(container);

  const themeObserver = new MutationObserver(() => {
    // Eased only while the theme switch animates: a page brought back with Back changes at once.
    // A paused scene still shows the new colour, without moving the flakes.
    if (!loop.running || !root.hasAttribute(THEME_SWITCHING_ATTR)) {
      easeColour(1);
      draw();
    }
  });
  themeObserver.observe(root, { attributes: true, attributeFilter: ["data-theme"] });

  let firstFrame = true;
  const frame = (dt: number) => {
    for (const f of flakes) stepFlake(f, dt, area, Math.random);
    easeColour(dt);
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
