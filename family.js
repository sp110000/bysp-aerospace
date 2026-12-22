// One navigation bar for all entry points. No engineering records are copied between designs.
const Family = (() => {
  const home = !!document.getElementById("fleet"),
    nav = document.createElement("nav");
  nav.id = "flightNav";
  nav.setAttribute("aria-label", "Secciones");
  const links = [
    ["coleccion", "Colección"],
    ["ingenieria", "Ingeniería"],
    ["estudio", "Estudio"],
    ["taller", "Taller"],
    ["maquetas", "Maquetas"],
    ["banco", "Banco"],
    ["inventario", "Operaciones"],
  ];
  nav.innerHTML =
    '<a class="wordmark" href="./#coleccion"><svg width="38" height="35" viewBox="0 0 40 36" aria-hidden="true"><path fill="currentColor" d="M0 32 20 2 40 32 20 24Z"/><path fill="#f7f9fc" d="M9 26 20 12 30 26 20 20Z"/></svg>BySP <span>Aerospace</span></a><div class="navlinks"></div><div class="country"><i></i> Colombia</div>';
  function get(k, f) {
    try {
      return localStorage.getItem(k) ?? f;
    } catch {
      return f;
    }
  }
  const color = () => {
    const c = Number(get("bsp.visual.v8", 3));
    return [0, 1, 2, 3].includes(c) ? c : 3;
  };
  const active = () =>
    Aero.catalog.find((r) => r[0] === get("bsp.fleet11", "O1")) ||
    Aero.catalog[0];
  function remember(code) {
    if (Aero.catalog.some((r) => r[0] === code))
      try {
        localStorage.setItem("bsp.fleet11", code);
      } catch {}
  }
  for (const [key, title] of links) {
    const el = document.createElement("a");
    el.href =
      key === "taller" || key === "maquetas"
        ? "./" + key + ".html"
        : (home ? "" : "./") + "#" + key;
    el.dataset.section = key;
    el.textContent = title;
    nav.querySelector(".navlinks").append(el);
  }
  document.body.prepend(nav);
  function page(key) {
    document.body.dataset.screen = key;
    for (const el of nav.querySelectorAll(".navlinks a")) {
      if (el.dataset.section === key) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    }
    const item = nav.querySelector("[aria-current]"),
      bar = nav.querySelector(".navlinks");
    if (item)
      bar.scrollLeft =
        item.offsetLeft -
        bar.offsetLeft -
        (bar.clientWidth - item.clientWidth) / 2;
    const title = links.find((r) => r[0] === key)?.[1] || "Estudio";
    document.title = title + " · BySP Aerospace";
    if (document.getElementById("screenTitle"))
      document.getElementById("screenTitle").textContent =
        {
          estudio: "Estudio de chasis",
          banco: "Banco de ensayos",
          inventario: "Operaciones",
          limpiar: "Datos locales",
        }[key] || title;
  }
  if (!home)
    page(document.body.classList.contains("gallery") ? "maquetas" : "taller");
  return { page, active, remember, color };
})();
