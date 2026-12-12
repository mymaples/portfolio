// Shared shell for the Entrance playgrounds. Each page defines EFFECT before loading this file:
//   EFFECT.title, EFFECT.note, EFFECT.schema (control groups), EFFECT.play(layer, state, kit).
// kit: t(ms) scales design time by the Speed control; anim(el, keyframes, options) runs a Web
// Animation with fill "both"; alive() is false once a newer replay has started; site is the frame.
(() => {
  const PAGES = [
    ["01-masked-rise.html", "1 Masked rise"],
    ["02-decode.html", "2 Decode"],
    ["03-name-to-place.html", "3 Name to place"],
  ];
  // The real home page content (src/data/profile.json).
  const PROFILE = {
    name: "Chris Goh",
    headline: "IT Support Engineer",
    intro: [
      "I build practical IT automation and AI-powered tools that solve real operational problems, from self-healing support scripts to internal knowledge assistants my team relies on every day.",
      "I care about the details people feel without noticing: reliable infrastructure, workflows that cut out repetitive tickets, and AI integrations that actually save time instead of adding noise. This space is where I document the systems I build and break.",
    ],
    photo: "../../src/img/images.jpeg",
  };
  const COMMON = [{
    legend: "Preview",
    items: [
      { key: "speed", type: "range", label: "Speed", min: 0.25, max: 2, step: 0.05, value: 1, unit: "×" },
      { key: "width", type: "seg", label: "Width", options: [["desktop", "Desktop"], ["phone", "Phone"]], value: "desktop" },
      { key: "snow", type: "check", label: "Snow Backdrop (fades in like the real one)", value: true },
      { key: "reduced", type: "check", label: "Reduced motion (no Entrance)", value: false },
    ],
  }];
  const SCHEMA = [...EFFECT.schema, ...COMMON];

  const current = location.pathname.split("/").pop();
  document.title = `Entrance playground · ${EFFECT.title}`;
  document.body.innerHTML = `
    <header><h1>Entrance playground</h1>
      <nav aria-label="Effects">${PAGES.map(([href, label]) =>
        `<a href="${href}"${href === current ? ' aria-current="page"' : ""}>${label}</a>`).join("")}</nav></header>
    <div class="app">
      <main class="stage" id="stage"><div class="site" id="site">
        <div class="sky"></div><canvas class="snow" aria-hidden="true"></canvas><div class="layer" id="layer"></div>
      </div></main>
      <aside>
        <div class="bar"><button class="primary" id="replay">Replay (R)</button><button id="theme"></button>
          <button id="reset">Reset</button><button id="copy">Copy config</button></div>
        <p class="note">${EFFECT.note}</p>
        <div id="controls"></div>
      </aside>
    </div>`;

  const stage = document.getElementById("stage"), site = document.getElementById("site");
  const layer = document.getElementById("layer"), canvas = site.querySelector(".snow");
  const state = {};
  let run = 0, building = false;

  function layerMarkup() {
    return `
      <div class="curtain"></div>
      <nav class="site-nav" aria-label="Site"><a href="#" aria-current="page">Home</a><a href="#">Projects</a><a href="#">Scripts</a>
        <svg class="toggle" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11Z"/></svg></nav>
      <div class="hero">
        <div class="text">
          <div class="name-wrap"><h1 class="name">${PROFILE.name}</h1><p class="headline">${PROFILE.headline}</p></div>
          <div class="intro">${PROFILE.intro.map(p => `<p>${p}</p>`).join("")}</div>
          <ul class="cta"><li><a class="primary" href="#">View my projects</a></li><li><a class="secondary" href="#">GitHub</a></li></ul>
        </div>
        <img class="photo" src="${PROFILE.photo}" alt="">
      </div>`;
  }

  function replay() {
    const mine = ++run;
    stage.dataset.width = state.width;
    layer.innerHTML = layerMarkup();
    canvas.getAnimations().forEach(a => a.cancel());
    canvas.style.display = state.snow && !state.reduced ? "" : "none";
    if (state.reduced) return;
    const t = ms => ms / state.speed;
    const anim = (el, keyframes, options) => el.animate(keyframes, { fill: "both", ...options });
    // The real Backdrop starts once the page is usable, then fades in over 1 s.
    anim(canvas, [{ opacity: 0 }, { opacity: 1 }], { duration: t(1000), delay: t(300) });
    EFFECT.play(layer, state, { t, anim, alive: () => mine === run, site });
  }

  // ---------- controls ----------
  function apply(c, v) {
    state[c.key] = v;
    if (!building) replay();
  }
  function row(c) {
    const id = `c-${c.key}`, el = document.createElement("div");
    if (c.type === "range") {
      el.className = "row";
      el.innerHTML = `<label for="${id}">${c.label}</label><output for="${id}"></output>
        <input type="range" id="${id}" min="${c.min}" max="${c.max}" step="${c.step}" value="${c.value}">`;
      const input = el.querySelector("input"), out = el.querySelector("output");
      const show = () => (out.textContent = input.value + (c.unit || ""));
      input.addEventListener("input", show);
      input.addEventListener("change", () => apply(c, +input.value));
      show(); apply(c, c.value);
    } else if (c.type === "seg") {
      el.className = "row";
      el.innerHTML = `<span class="lbl" id="${id}">${c.label}</span><div class="seg" role="radiogroup" aria-labelledby="${id}">${
        c.options.map(([v, l]) => `<label><input type="radio" name="${id}" value="${v}"${v === c.value ? " checked" : ""}>${l}</label>`).join("")}</div>`;
      el.addEventListener("change", e => apply(c, e.target.value));
      apply(c, c.value);
    } else {
      el.innerHTML = `<label class="check"><input type="checkbox" id="${id}"${c.value ? " checked" : ""}>${c.label}</label>`;
      el.addEventListener("change", e => apply(c, e.target.checked));
      apply(c, c.value);
    }
    return el;
  }
  function build() {
    building = true;
    document.getElementById("controls").replaceChildren(...SCHEMA.map(g => {
      const fs = document.createElement("fieldset");
      fs.innerHTML = `<legend>${g.legend}</legend>`;
      g.items.forEach(c => fs.append(row(c)));
      return fs;
    }));
    building = false;
    replay();
  }

  document.getElementById("replay").addEventListener("click", replay);
  document.getElementById("reset").addEventListener("click", build);
  document.getElementById("copy").addEventListener("click", async e => {
    const btn = e.currentTarget;
    try { await navigator.clipboard.writeText(JSON.stringify(state, null, 2)); btn.textContent = "Copied"; }
    catch { btn.textContent = "Copy failed"; }
    setTimeout(() => (btn.textContent = "Copy config"), 1600);
  });
  addEventListener("keydown", e => {
    if ((e.key === "r" || e.key === "R") && !e.target.closest("input, button")) replay();
  });

  const root = document.documentElement, themeBtn = document.getElementById("theme");
  const setTheme = th => {
    root.dataset.theme = th;
    themeBtn.textContent = th === "dark" ? "Light theme" : "Dark theme";
    localStorage.setItem("entrance-playground-theme", th);
  };
  setTheme(new URLSearchParams(location.search).get("theme") || localStorage.getItem("entrance-playground-theme") || "dark");
  themeBtn.addEventListener("click", () => setTheme(root.dataset.theme === "dark" ? "light" : "dark"));

  // ---------- snow, a light stand-in for the real Backdrop ----------
  const ctx = canvas.getContext("2d");
  let w = 0, h = 0, dpr = 1, last = performance.now();
  const flakes = Array.from({ length: 90 }, () => ({
    x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 1.8, v: 18 + Math.random() * 40, phase: Math.random() * 6.28,
  }));
  new ResizeObserver(() => {
    const r = site.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio, 2); w = r.width; h = r.height;
    canvas.width = w * dpr; canvas.height = h * dpr;
  }).observe(site);
  (function frame(now) {
    const dt = Math.min(now - last, 50) / 1000; last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = root.dataset.theme === "dark" ? "rgb(255 255 255 / .7)" : "rgb(90 110 140 / .5)";
    for (const f of h ? flakes : []) { // h is 0 until the first resize: dividing by it would make y NaN for good
      f.y += (f.v * dt) / h; f.phase += dt;
      if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
      ctx.beginPath();
      ctx.arc(f.x * w + Math.sin(f.phase) * 8, f.y * h, f.r, 0, 6.283);
      ctx.fill();
    }
    requestAnimationFrame(frame);
  })(last);

  build();
})();
