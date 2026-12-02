/**
 * The Backdrop scene: sugar maple leaves drifting and tumbling slowly down
 * behind the Personal background, kept clear of the name and headline.
 * Ported from the Maple Backdrop prototype (playground/maple-backdrop.html)
 * with its tuned config; the playground-only controls are not ported.
 *
 * This module imports Three.js, so it must only ever be reached through a
 * dynamic import, after the load decision passes (ADR-0001). It is ambient
 * only: it listens to no pointer or scroll input, and it pauses when off
 * screen or when the tab is hidden.
 */
import * as THREE from "three";
import { mapleOutline, rng, veinPaths, type Point, type VeinSegment } from "./outline";

/** The tuned defaults chosen in the playground (issue 09). */
export const MAPLE_CONFIG = {
  count: 7,
  size: 1,
  sizeVar: 0.3,
  palette: "mixed",
  veins: 0.35,
  curl: 0.21,
  arch: 0.11,
  crinkle: 0.4,
  thickness: 0.026,
  fall: 0.7,
  sway: 1.45,
  swayFreq: 0.5,
  tumble: 1.7,
  flutter: 1.15,
  wind: 0.09,
  gust: 0.6,
  depth: 6,
  clearW: 0.46,
  clearH: 0.34,
  clearStrength: 0.7,
  detail: 1,
  seed: 739465,
} as const;

/** The highest device pixel ratio rendered at (the playground's default). */
const MAX_PIXEL_RATIO = 1.5;

type Config = typeof MAPLE_CONFIG;

// ---------- Autumn colours: the same in both themes ----------
const SWATCHES = {
  blush: { inner: "#e7b93a", mid: "#e0782a", outer: "#b8261b" }, // classic: gold heart, scarlet margin
  scarlet: { inner: "#d8452a", mid: "#bf2a1d", outer: "#8f1416" },
  ember: { inner: "#f0a226", mid: "#e3651d", outer: "#c63a16" },
  gold: { inner: "#f3d04a", mid: "#eab22e", outer: "#d9831c" },
  turning: { inner: "#a7a53a", mid: "#d99a2a", outer: "#d4561e" },
};
type SwatchName = keyof typeof SWATCHES;
const PALETTES: Record<Config["palette"], SwatchName[]> = {
  mixed: ["blush", "scarlet", "ember", "gold", "turning"],
};

// ---------- Theme: only lighting changes (night vs day); the sky is CSS ----------
type SceneTheme = "night" | "day";
const THEMES = {
  night: { fog: "#161d2b", sky: "#8a9cd0", ground: "#4a3040", sun: "#c3d0ff", hemiI: 1.9, sunI: 2.1, rimI: 0.9, exposure: 1.15 },
  day: { fog: "#e2eaec", sky: "#dfeaf2", ground: "#b49a72", sun: "#fff0d4", hemiI: 1.4, sunI: 2.6, rimI: 0.25, exposure: 1.05 },
};
const COLOR_KEYS = ["fog", "sky", "ground", "sun"] as const;
const LEVEL_KEYS = ["hemiI", "sunI", "rimI", "exposure"] as const;

const themeOf = (root: HTMLElement): SceneTheme => (root.dataset.theme === "light" ? "day" : "night");

// ---------- Leaf shape and textures ----------
const OUTLINE = mapleOutline();
const VEINS = veinPaths(OUTLINE);
const TEX = 512;
const BOX = OUTLINE.pts.reduce(
  (b, [x, y]) => ({ x0: Math.min(b.x0, x), x1: Math.max(b.x1, x), y0: Math.min(b.y0, y), y1: Math.max(b.y1, y) }),
  { x0: 0, x1: 0, y0: 0, y1: 0 },
);
const SPAN = Math.max(BOX.x1 - BOX.x0, BOX.y1 - BOX.y0) * 1.04;
const PIVOT_Y = (BOX.y0 + BOX.y1) / 2;
const uvOf = (x: number, y: number): Point => [0.5 + x / SPAN, 0.5 + (y - PIVOT_Y) / SPAN];
const cv = (x: number, y: number): Point => {
  const [u, v] = uvOf(x, y);
  return [u * TEX, (1 - v) * TEX];
};

function taperLine(ctx: CanvasRenderingContext2D, { from, to }: VeinSegment, w0: number, w1: number) {
  const [ax, ay] = cv(from.x, from.y);
  const [bx, by] = cv(to.x, to.y);
  for (let i = 0; i < 10; i++) {
    const t0 = i / 10;
    const t1 = (i + 1) / 10;
    ctx.lineWidth = w0 + (w1 - w0) * t0;
    ctx.beginPath();
    ctx.moveTo(ax + (bx - ax) * t0, ay + (by - ay) * t0);
    ctx.lineTo(ax + (bx - ax) * t1, ay + (by - ay) * t1);
    ctx.stroke();
  }
}

function outlinePath(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  OUTLINE.pts.forEach(([x, y], i) => {
    const [X, Y] = cv(x, y);
    if (i) ctx.lineTo(X, Y);
    else ctx.moveTo(X, Y);
  });
  ctx.closePath();
}

function drawLeafTexture(ctx: CanvasRenderingContext2D, sw: (typeof SWATCHES)[SwatchName], veinAmt: number, r: () => number) {
  const [ox, oy] = cv(0, 0);
  ctx.clearRect(0, 0, TEX, TEX);
  const g = ctx.createRadialGradient(ox, oy, 4, ox, oy, TEX * 0.55);
  g.addColorStop(0, sw.inner);
  g.addColorStop(0.4, sw.mid);
  g.addColorStop(1, sw.outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, TEX, TEX);
  for (let i = 0; i < 70; i++) {
    // mottling
    ctx.fillStyle = `rgba(${r() < 0.5 ? "90,20,10" : "255,210,90"},${0.04 + r() * 0.06})`;
    ctx.beginPath();
    ctx.arc(r() * TEX, r() * TEX, 6 + r() * 30, 0, 7);
    ctx.fill();
  }
  ctx.save();
  outlinePath(ctx);
  ctx.lineWidth = 10;
  ctx.strokeStyle = "rgba(70,15,8,.35)";
  ctx.filter = "blur(4px)";
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = `rgba(255,228,170,${0.15 + veinAmt * 0.6})`;
  ctx.lineCap = "round";
  VEINS.primary.forEach((s) => taperLine(ctx, s, 6, 1.2));
  VEINS.secondary.forEach((s) => taperLine(ctx, s, 2.6, 0.7));
}

function drawBump(ctx: CanvasRenderingContext2D, veinAmt: number) {
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, TEX, TEX);
  ctx.strokeStyle = `rgba(255,255,255,${veinAmt})`;
  ctx.lineCap = "round";
  VEINS.primary.forEach((s) => taperLine(ctx, s, 7, 1.5));
  VEINS.secondary.forEach((s) => taperLine(ctx, s, 3, 0.8));
}

const canvas2d = () => Object.assign(document.createElement("canvas"), { width: TEX, height: TEX });

// ---------- Geometry: traced outline -> subdivided, extruded, curled ----------
interface ShapeVariant {
  /** Curl, arch and crinkle phase variation, so leaves are not identical. */
  c: number;
  a: number;
  ph: number;
}

type Face = [number, number, number];

const BASE_FACES: Face[] = (() => {
  const contour = OUTLINE.pts.map(([x, y]) => new THREE.Vector2(x, y));
  const area = ([i, j, k]: number[]) => {
    const [a, b, c] = [OUTLINE.pts[i], OUTLINE.pts[j], OUTLINE.pts[k]];
    return (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
  };
  // Front faces counter-clockwise (+z).
  return THREE.ShapeUtils.triangulateShape(contour, []).map((f): Face => (area(f) < 0 ? [f[0], f[2], f[1]] : [f[0], f[1], f[2]]));
})();

function subdivide(verts: number[], faces: Face[], levels: number): Face[] {
  for (let l = 0; l < levels; l++) {
    const cache = new Map<string, number>();
    const next: Face[] = [];
    const mid = (a: number, b: number) => {
      const k = a < b ? `${a}_${b}` : `${b}_${a}`;
      let m = cache.get(k);
      if (m === undefined) {
        m = verts.length / 2;
        verts.push((verts[2 * a] + verts[2 * b]) / 2, (verts[2 * a + 1] + verts[2 * b + 1]) / 2);
        cache.set(k, m);
      }
      return m;
    };
    for (const [a, b, c] of faces) {
      const ab = mid(a, b);
      const bc = mid(b, c);
      const ca = mid(c, a);
      next.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
    }
    faces = next;
  }
  return faces;
}

function deform(cfg: Config, x: number, y: number, v: ShapeVariant) {
  return (
    cfg.curl * (0.75 + 0.5 * v.c) * x * x -
    cfg.arch * (0.75 + 0.5 * v.a) * (y - 0.3) * (y - 0.3) * Math.sign(y - 0.3) +
    cfg.crinkle * 0.035 * Math.sin(x * 8 + v.ph) * Math.cos(y * 7 - v.ph * 0.7)
  );
}

function buildLeafGeometry(cfg: Config, v: ShapeVariant) {
  const verts = OUTLINE.pts.flat();
  const faces = subdivide(verts, BASE_FACES, cfg.detail);
  const V = verts.length / 2;
  const t = cfg.thickness / 2;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const push = (x: number, y: number, side: number) => {
    pos.push(x, y - PIVOT_Y, side * t + deform(cfg, x, y, v));
    uv.push(...uvOf(x, y));
  };
  for (let i = 0; i < V; i++) push(verts[2 * i], verts[2 * i + 1], 1);
  for (let i = 0; i < V; i++) push(verts[2 * i], verts[2 * i + 1], -1);
  for (const [a, b, c] of faces) idx.push(a, b, c);
  const nFront = idx.length;
  for (const [a, b, c] of faces) idx.push(a + V, c + V, b + V);
  const nBack = idx.length - nFront;
  // Side walls along the boundary: edges used by exactly one face.
  const key = (p: number, q: number) => (p < q ? `${p}_${q}` : `${q}_${p}`);
  const uses = new Map<string, number>();
  const edges = (f: Face): [number, number][] => [[f[0], f[1]], [f[1], f[2]], [f[2], f[0]]];
  for (const f of faces) for (const [p, q] of edges(f)) uses.set(key(p, q), (uses.get(key(p, q)) ?? 0) + 1);
  for (const f of faces)
    for (const [p, q] of edges(f)) {
      if (uses.get(key(p, q)) !== 1) continue;
      const base = pos.length / 3;
      push(verts[2 * p], verts[2 * p + 1], 1);
      push(verts[2 * p], verts[2 * p + 1], -1);
      push(verts[2 * q], verts[2 * q + 1], 1);
      push(verts[2 * q], verts[2 * q + 1], -1);
      idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.addGroup(0, nFront, 0);
  g.addGroup(nFront, nBack, 1);
  g.addGroup(nFront + nBack, idx.length - nFront - nBack, 2);
  g.computeVertexNormals();
  return g;
}

function buildPetiole(cfg: Config, v: ShapeVariant) {
  const z0 = deform(cfg, 0, 0, v);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.03 - PIVOT_Y, z0),
    new THREE.Vector3(0.015, -0.14 - PIVOT_Y, z0 + 0.02),
    new THREE.Vector3(-0.01, -0.32 - PIVOT_Y, z0 + 0.07),
  ]);
  return new THREE.TubeGeometry(curve, 10, 0.013, 5, false);
}

// ---------- The running scene ----------
interface Leaf {
  group: THREE.Group;
  x: number;
  y: number;
  z: number;
  baseX: number;
  phase: number;
  freq: number;
  amp: number;
  spin: THREE.Vector3;
  rot: THREE.Vector3;
  scale: number;
  flip: number;
}

export interface MapleSceneOptions {
  /**
   * The name and headline. The clear zone (a share of the view set by
   * `clearW`/`clearH`) is centred on it; without it, on the view's centre.
   */
  clearElement?: Element | null;
  config?: Config;
}

export interface MapleScene {
  /** Stops the scene for good and releases the GPU resources. */
  dispose(): void;
}

/**
 * Mounts the scene's canvas in `container` and starts it. Throws if WebGL
 * can't be used, so the caller can keep the fallback. Sets
 * `data-backdrop="ready"` on `container` once the first frame is drawn, and
 * back to `fallback` if the GPU context is later lost.
 */
export function startMapleScene(container: HTMLElement, options: MapleSceneOptions = {}): MapleScene {
  const cfg = options.config ?? MAPLE_CONFIG;
  const root = document.documentElement;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  container.append(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0, 10);
  const fog = new THREE.Fog("#161d2b", 9, 12 + cfg.depth * 1.6);
  scene.fog = fog;
  const hemi = new THREE.HemisphereLight("#7083b8", "#2a2030", 1);
  const sun = new THREE.DirectionalLight("#a9bcff", 1.4);
  sun.position.set(-3, 5, 6);
  const rim = new THREE.DirectionalLight("#ffb27a", 0.4);
  rim.position.set(4, -2, -5);
  scene.add(hemi, sun, rim);

  // Textures and materials, one set per swatch.
  const paint = rng(cfg.seed * 31 + 3);
  const bumpCanvas = canvas2d();
  drawBump(bumpCanvas.getContext("2d")!, cfg.veins);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  const disposables: { dispose(): void }[] = [bumpMap];
  const materials = {} as Record<SwatchName, THREE.Material[]>;
  for (const [name, sw] of Object.entries(SWATCHES) as [SwatchName, (typeof SWATCHES)[SwatchName]][]) {
    const c = canvas2d();
    drawLeafTexture(c.getContext("2d")!, sw, cfg.veins, paint);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const list = [
      new THREE.MeshStandardMaterial({ map, bumpMap, bumpScale: 1.2, roughness: 0.58 }), // front
      new THREE.MeshStandardMaterial({ map, bumpMap, bumpScale: 2, roughness: 0.85, color: "#e9d9bf" }), // back
      new THREE.MeshStandardMaterial({ color: sw.outer, roughness: 0.8 }), // edge
    ];
    materials[name] = list;
    disposables.push(map, ...list);
  }
  const petioleMat = new THREE.MeshStandardMaterial({ color: "#7d2617", roughness: 0.7 });
  disposables.push(petioleMat);

  // A few shape variants shared by all leaves.
  const VARIANTS = 3;
  const shape = rng(cfg.seed * 13 + 1);
  const geos: THREE.BufferGeometry[] = [];
  const petGeos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < VARIANTS; i++) {
    const v = { c: shape(), a: shape(), ph: shape() * 6.28 };
    geos.push(buildLeafGeometry(cfg, v));
    petGeos.push(buildPetiole(cfg, v));
  }
  disposables.push(...geos, ...petGeos);

  // Leaves.
  const rand = rng(cfg.seed);
  const visH = (z: number) => 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (camera.position.z - z);
  const visW = (z: number) => visH(z) * camera.aspect;
  /** Centre of the clear zone, as a share of the view from its centre (x right, y up). */
  const clear = { x: 0, y: 0 };

  const spawn = (L: Leaf, initial: boolean) => {
    L.z = -cfg.depth + rand() * (cfg.depth + 1.5);
    const h = visH(L.z);
    const w = visW(L.z);
    L.y = initial ? (rand() - 0.5) * h : h / 2 + 1 + rand() * 1.5;
    L.baseX = (rand() - 0.5) * w * 1.05;
    // Spawn bias: start outside the clear zone in x, so leaves rarely cross the headline.
    const cx = clear.x * w;
    const hw = (cfg.clearW * w) / 2;
    const dx = L.baseX - cx;
    if (Math.abs(dx) < hw && rand() < Math.min(1, cfg.clearStrength * 0.7)) {
      const s = Math.sign(dx || 1);
      L.baseX = cx + s * (hw + rand() * Math.max(0, w / 2 - s * cx - hw));
    }
    L.phase = rand() * 6.28;
    L.freq = 0.75 + rand() * 0.5;
    L.amp = 0.6 + rand() * 0.8;
    L.spin = new THREE.Vector3((rand() - 0.5) * 1.4, (rand() - 0.5) * 1.8, (rand() - 0.5) * 0.6);
    L.rot = new THREE.Vector3(rand() * 6.28, rand() * 6.28, rand() * 6.28);
    L.scale = cfg.size * 0.55 * (1 + (rand() * 2 - 1) * cfg.sizeVar);
    L.flip = rand() < 0.5 ? -1 : 1;
    L.x = L.baseX;
  };

  const leaves: Leaf[] = [];
  const palette = PALETTES[cfg.palette];
  const placeLeaves = () => {
    for (let i = 0; i < cfg.count; i++) {
      const gv = Math.floor(rand() * VARIANTS);
      const sw = palette[Math.floor(rand() * palette.length)];
      const group = new THREE.Group();
      group.add(new THREE.Mesh(geos[gv], materials[sw]), new THREE.Mesh(petGeos[gv], petioleMat));
      scene.add(group);
      const L = { group } as Leaf;
      spawn(L, true);
      leaves.push(L);
    }
  };

  // Simulation.
  const gustAt = (t: number) => (Math.sin(t * 0.37) + 0.6 * Math.sin(t * 0.91 + 1.3) + 0.3 * Math.sin(t * 1.73 + 4.1)) / 1.9;
  let simT = 0;
  const step = (dt: number) => {
    simT += dt;
    const wind = cfg.wind + cfg.gust * 0.6 * gustAt(simT);
    for (const L of leaves) {
      L.phase += dt * cfg.swayFreq * L.freq * Math.PI;
      const swing = Math.sin(L.phase);
      // Pendulum fall: fastest through the middle of a swing, slowest at the ends.
      L.y -= dt * cfg.fall * (0.45 + 0.9 * Math.abs(Math.cos(L.phase))) * (0.8 + 0.4 * L.freq);
      L.baseX += dt * wind * (1 + 0.3 * Math.cos(L.phase * 0.5));
      const h = visH(L.z);
      const w = visW(L.z);
      const x = L.baseX + swing * cfg.sway * L.amp;
      // Steer leaves sideways out of the clear zone.
      const hw = (cfg.clearW * w) / 2;
      const hh = (cfg.clearH * h) / 2;
      const dx = x - clear.x * w;
      const dy = L.y - clear.y * h;
      if (hw > 0 && hh > 0 && Math.abs(dx) < hw + 0.4 && Math.abs(dy) < hh + 0.6) {
        const pen = 1 - Math.min(1, Math.abs(dx) / (hw + 0.4));
        L.baseX += Math.sign(dx || L.baseX - clear.x * w || 1) * cfg.clearStrength * 3 * pen * dt;
      }
      L.rot.x += dt * cfg.tumble * L.spin.x;
      L.rot.y += dt * cfg.tumble * L.spin.y;
      L.rot.z += dt * cfg.tumble * L.spin.z;
      if (L.y < -h / 2 - 1.5) spawn(L, false);
      if (L.baseX > w / 2 + 1.5) L.baseX -= w + 3;
      else if (L.baseX < -w / 2 - 1.5) L.baseX += w + 3;
      L.x = x;
    }
  };
  const place = () => {
    for (const L of leaves) {
      L.group.position.set(L.x, L.y, L.z);
      const bank = cfg.flutter * 0.7 * Math.sin(L.phase);
      const pitch = cfg.flutter * 0.35 * Math.sin(L.phase * 2 + 0.8);
      L.group.rotation.set(L.rot.x + pitch, L.rot.y, L.rot.z + bank);
      L.group.scale.set(L.scale * L.flip, L.scale, L.scale);
    }
  };

  // Theme: eased in place when the page's theme changes, never restarted.
  type Levels = Record<(typeof LEVEL_KEYS)[number], number>;
  type Colors = Record<(typeof COLOR_KEYS)[number], THREE.Color>;
  const colors = (): Colors => ({ fog: new THREE.Color(), sky: new THREE.Color(), ground: new THREE.Color(), sun: new THREE.Color() });
  const cur = { ...colors(), hemiI: 1, sunI: 1, rimI: 0.4, exposure: 1 } as Colors & Levels;
  const tgt = { ...colors(), hemiI: 1, sunI: 1, rimI: 0.4, exposure: 1 } as Colors & Levels;
  const setThemeTarget = (snap: boolean) => {
    const th = THEMES[themeOf(root)];
    for (const k of COLOR_KEYS) tgt[k].set(th[k]);
    for (const k of LEVEL_KEYS) tgt[k] = th[k];
    if (snap) {
      for (const k of COLOR_KEYS) cur[k].copy(tgt[k]);
      for (const k of LEVEL_KEYS) cur[k] = tgt[k];
    }
  };
  const lerpTheme = (dt: number) => {
    const k = 1 - Math.exp(-dt * 4);
    for (const n of COLOR_KEYS) cur[n].lerp(tgt[n], k);
    for (const n of LEVEL_KEYS) cur[n] += (tgt[n] - cur[n]) * k;
    fog.color.copy(cur.fog);
    hemi.color.copy(cur.sky);
    hemi.groundColor.copy(cur.ground);
    hemi.intensity = cur.hemiI;
    sun.color.copy(cur.sun);
    sun.intensity = cur.sunI;
    rim.intensity = cur.rimI;
    renderer.toneMappingExposure = cur.exposure;
  };
  const themeObserver = new MutationObserver(() => {
    setThemeTarget(false);
    // A paused scene still shows the new lighting, without moving the leaves.
    if (!rafId) renderStill();
  });
  themeObserver.observe(root, { attributes: true, attributeFilter: ["data-theme"] });

  // Layout.
  const resize = () => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const el = options.clearElement;
    if (el) {
      const box = container.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      clear.x = (r.left + r.width / 2 - box.left) / box.width - 0.5;
      clear.y = 0.5 - (r.top + r.height / 2 - box.top) / box.height;
    }
  };
  const resizeObserver = new ResizeObserver(() => {
    resize();
    if (!rafId) renderStill();
  });
  resizeObserver.observe(container);

  // Run state: only while on screen and the tab is visible.
  let rafId = 0;
  let last = 0;
  let onScreen = true;
  let firstFrame = true;
  const draw = () => {
    renderer.render(scene, camera);
    if (firstFrame) {
      firstFrame = false;
      container.dataset.backdrop = "ready";
    }
  };
  const renderStill = () => {
    lerpTheme(10); // jump straight to the target lighting
    place();
    draw();
  };
  const frame = (now: number) => {
    rafId = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    place();
    lerpTheme(dt);
    draw();
  };
  const syncRun = () => {
    const run = onScreen && !document.hidden && !disposed;
    if (run && !rafId) {
      last = performance.now();
      rafId = requestAnimationFrame(frame);
    } else if (!run && rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };
  const intersection = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    syncRun();
  });
  intersection.observe(container);
  document.addEventListener("visibilitychange", syncRun);

  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    syncRun();
    themeObserver.disconnect();
    resizeObserver.disconnect();
    intersection.disconnect();
    document.removeEventListener("visibilitychange", syncRun);
    disposables.forEach((d) => d.dispose());
    renderer.dispose();
    canvas.remove();
  };
  canvas.addEventListener("webglcontextlost", () => {
    container.dataset.backdrop = "fallback";
    dispose();
  });

  resize();
  placeLeaves();
  setThemeTarget(true);
  syncRun();
  return { dispose };
}
