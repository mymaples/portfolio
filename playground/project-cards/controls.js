// Shared control panel for the Project card playgrounds.
// Each page defines SCHEMA (groups of controls) before loading this file. A control writes a
// CSS custom property (css) or a data attribute (attr) on #frame, and may call on(value).
(() => {
  const frame = document.getElementById("frame");
  const host = document.getElementById("controls");
  const state = {};

  function apply(c, v) {
    state[c.key] = v;
    if (c.css) frame.style.setProperty(c.css, c.type === "check" ? (v ? 1 : 0) : v + (c.unit || ""));
    if (c.attr) frame.dataset[c.attr] = c.type === "check" ? (v ? "on" : "off") : v;
    c.on?.(v);
  }

  function row(c) {
    const id = `c-${c.key}`;
    const el = document.createElement("div");
    if (c.type === "range") {
      el.className = "row";
      el.innerHTML = `<label for="${id}">${c.label}</label><output for="${id}"></output>
        <input type="range" id="${id}" min="${c.min}" max="${c.max}" step="${c.step}" value="${c.value}">`;
      const input = el.querySelector("input"), out = el.querySelector("output");
      const set = () => { out.textContent = input.value + (c.unit || ""); apply(c, +input.value); };
      input.addEventListener("input", set); set();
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
    host.replaceChildren(...SCHEMA.map(g => {
      const fs = document.createElement("fieldset");
      fs.innerHTML = `<legend>${g.legend}</legend>`;
      g.items.forEach(c => fs.append(row(c)));
      return fs;
    }));
  }
  build();

  document.getElementById("reset").addEventListener("click", build);
  document.getElementById("copy").addEventListener("click", async e => {
    const btn = e.currentTarget;
    try { await navigator.clipboard.writeText(JSON.stringify(state, null, 2)); btn.textContent = "Copied"; }
    catch { btn.textContent = "Copy failed"; }
    setTimeout(() => (btn.textContent = "Copy config"), 1600);
  });

  const root = document.documentElement, themeBtn = document.getElementById("theme");
  const setTheme = t => { root.dataset.theme = t; themeBtn.textContent = t === "dark" ? "Light theme" : "Dark theme"; localStorage.setItem("card-playground-theme", t); };
  setTheme(new URLSearchParams(location.search).get("theme") || localStorage.getItem("card-playground-theme") || "dark");
  themeBtn.addEventListener("click", () => setTheme(root.dataset.theme === "dark" ? "light" : "dark"));
})();
