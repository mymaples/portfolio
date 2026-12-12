// Shared shell for the Photo shadow playgrounds. Styles come from ../entrance/shell.css.
// Each page defines EFFECT before loading this file:
//   EFFECT.title, EFFECT.note, EFFECT.schema (control groups),
//   EFFECT.shadow(state, theme, px): the box-shadow layers, as an array of strings.
// px(n) is a length tuned for the 288px desktop Photo, scaled to the Photo's current size.
(() => {
  const PAGES = [
    ["01-floating.html", "A Floating"],
    ["02-maple-glow.html", "B Maple glow"],
    ["03-halo.html", "C Halo"],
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
      { key: "on", type: "check", label: "Shadow on (turn off to compare with today)", value: true },
      { key: "width", type: "seg", label: "Width", options: [["desktop", "Desktop"], ["phone", "Phone"]], value: "desktop" },
      { key: "snow", type: "check", label: "Snow Backdrop", value: true },
    ],
  }];
  const SCHEMA = [...COMMON, ...EFFECT.schema];
  const DESKTOP_PHOTO = 288;
  const RING = "0 0 0 2px var(--line-strong)"; // the Photo's outline today (ring-2 ring-line-strong)

  const current = location.pathname.split("/").pop();
  document.title = `Photo shadow playground · ${EFFECT.title}`;
  document.body.innerHTML = `
    <header><h1>Photo shadow playground</h1>
      <nav aria-label="Shadows">${PAGES.map(([href, label]) =>
        `<a href="${href}"${href === current ? ' aria-current="page"' : ""}>${label}</a>`).join("")}</nav></header>
    <div class="app">
      <main class="stage" id="stage"><div class="site" id="site">
        <div class="sky"></div><canvas class="snow" aria-hidden="true"></canvas>
        <div class="layer">
          <nav class="site-nav" aria-label="Site"><a href="#" aria-current="page">Home</a><a href="#">Projects</a><a href="#">Scripts</a></nav>
          <div class="hero">
            <div class="text">
              <div class="name-wrap"><h1 class="name">${PROFILE.name}</h1><p class="headline">${PROFILE.headline}</p></div>
              <div style="height:2px;width:64px;margin-top:20px;background:var(--accent)"></div>
              <div class="intro">${PROFILE.intro.map(p => `<p>${p}</p>`).join("")}</div>
              <ul class="cta"><li><a class="primary" href="#">View my projects</a></li><li><a class="secondary" href="#">GitHub</a></li></ul>
            </div>
            <img class="photo" src="${PROFILE.photo}" alt="">
          </div>
        </div>
      </div></main>
      <aside>
        <div class="bar"><button class="primary" id="theme"></button><button id="reset">Reset</button><button id="copy">Copy config</button></div>
        <p class="note">${EFFECT.note}</p>
        <div id="controls"></div>
      </aside>
    </div>`;

  const root = document.documentElement;
  const stage = document.getElementById("stage"), site = document.getElementById("site");
  const photo = site.querySelector(".photo"), canvas = site.querySelector(".snow");
  const state = {};
  let building = false;

  function update() {
    stage.dataset.width = state.width;
    canvas.style.display = state.snow ? "" : "none";
    const scale = photo.offsetWidth / DESKTOP_PHOTO;
    const px = n => `${+(n * scale).toFixed(2)}px`;
    photo.style.boxShadow = [RING, ...(state.on ? EFFECT.shadow(state, root.dataset.theme, px) : [])].join(", ");
  }

  // ---------- controls ----------
  function apply(c, v) {
    state[c.key] = v;
    if (!building) update();
  }
  function row(c) {
    const id = `c-${c.key}`, el = document.createElement("div");
    if (c.type === "range") {
      el.className = "row";
      el.innerHTML = `<label for="${id}">${c.label}</label><output for="${id}"></output>
        <input type="range" id="${id}" min="${c.min}" max="${c.max}" step="${c.step}" value="${c.value}">`;
      const input = el.querySelector("input"), out = el.querySelector("output");
      const show = () => {
        out.textContent = input.value + (c.unit || "");
        apply(c, +input.value);
      };
      input.addEventListener("input", show);
      show();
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
    update();
  }

  document.getElementById("reset").addEventListener("click", build);
  document.getElementById("copy").addEventListener("click", async e => {
    const btn = e.currentTarget;
    try {
      await navigator.clipboard.writeText(JSON.stringify({ effect: EFFECT.title, ...state }, null, 2));
      btn.textContent = "Copied";
    } catch { btn.textContent = "Copy failed"; }
    setTimeout(() => (btn.textContent = "Copy config"), 1600);
  });

  const themeBtn = document.getElementById("theme");
  const setTheme = th => {
    root.dataset.theme = th;
    themeBtn.textContent = th === "dark" ? "Light theme" : "Dark theme";
    localStorage.setItem("photo-shadow-playground-theme", th);
  };
  setTheme(new URLSearchParams(location.search).get("theme") || localStorage.getItem("photo-shadow-playground-theme") || "dark");
  themeBtn.addEventListener("click", () => {
    setTheme(root.dataset.theme === "dark" ? "light" : "dark");
    update();
  });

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
  // The Photo changes size with the width, and the shadow follows it.
  new ResizeObserver(update).observe(photo);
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
