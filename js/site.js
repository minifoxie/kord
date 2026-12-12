/* Kord's download page: versions and notes from GitHub, 7 languages, loops that load when seen. No libraries. */
(() => {
  "use strict";

  const REPO = "minifoxie/kord";
  const API = `https://api.github.com/repos/${REPO}/releases?per_page=100`;
  const CACHE_KEY = "kord-releases-v2";
  const CACHE_MS = 60 * 60 * 1000;      // the API's answer is kept for an hour
  const API_TIMEOUT_MS = 8000;
  const LANGS = ["en", "pt-BR", "es", "fr", "de", "it", "ru"];
  const WORDS = window.KORD_WORDS || {};
  const root = document.documentElement;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // ---- Language ----------------------------------------------------------------------------------------------------
  function detect() {
    const list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "en"];
    for (const raw of list) {
      const c = String(raw).toLowerCase();
      if (c.startsWith("pt")) return "pt-BR";
      const base = c.slice(0, 2);
      if (LANGS.includes(base)) return base;
    }
    return "en";
  }
  let lang = (() => {
    let saved = null;
    try { saved = localStorage.getItem("kord-lang"); } catch (e) { /* private mode */ }
    return LANGS.includes(saved) ? saved : LANGS.includes(root.lang) ? root.lang : detect();
  })();

  const t = (key, vars) => {
    let s = (WORDS[lang] && WORDS[lang][key]) || (WORDS.en && WORDS.en[key]) || key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
    return s;
  };
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else n.setAttribute(k, v === true ? "" : v);
    }
    for (const k of kids) if (k != null) n.append(k);
    return n;
  };
  let ICON_NAMES = new Set(["AutoAwesome"]);
  const icon = (name, cls = "ic") => {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", cls); svg.setAttribute("aria-hidden", "true");
    const use = document.createElementNS(ns, "use");
    use.setAttribute("href", `img/icons.svg#i-${ICON_NAMES.has(name) ? name : "AutoAwesome"}`);
    svg.append(use);
    return svg;
  };

  /** The text of a notes map for the page's language: exact tag, same language, English, anything. */
  const localized = (texts) => {
    if (!texts) return "";
    if (texts[lang]) return texts[lang];
    const base = lang.split("-")[0];
    const same = Object.keys(texts).find((k) => k.split("-")[0] === base);
    return texts[same] || texts.en || Object.values(texts)[0] || "";
  };
  const fmtSize = (bytes) => new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(bytes / 1048576) + " MB";
  const fmtDate = (iso) => new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
    const semver = (v) => v.replace(/^v/, "").split(".").map((n) => parseInt(n, 10) || 0);
  const newer = (a, b) => { const x = semver(a), y = semver(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };

  // ---- Versions from GitHub ----------------------------------------------------------------------------------------
  let releases = [];
  let total = 0;        // downloads of every .apk of every release
  let exact = false;    // the total came from GitHub's API itself (this visit or the hour's cache); otherwise a saved lower bound
  let fromSaved = false;
  const notesCache = new Map();

  const isApk = (a) => /\.apk$/i.test(a.name);

  /** Downloads of every .apk asset across ALL releases (drafts and pre-releases too: they are downloads all the same). */
  const countApk = (list) => list.reduce((n, r) => n + (r.assets || []).filter(isApk).reduce((m, a) => m + (Number(a.download_count) || 0), 0), 0);

  function shape(list) {
    return list
      .filter((r) => !r.draft && !r.prerelease)
      .map((r) => {
        const version = r.tag_name.replace(/^v/, "");
        const apk = (r.assets || []).find(isApk);
        const sha = (r.assets || []).find((a) => a.name.endsWith(".sha256"));
        return {
          version, date: r.published_at, body: r.body || "", page: r.html_url,
          apk: apk && { url: apk.browser_download_url, size: apk.size },
          sha: sha && sha.browser_download_url, shaValue: r.sha256 || null,
        };
      })
      .filter((r) => r.apk)
      .sort((a, b) => (newer(a.version, b.version) ? -1 : newer(b.version, a.version) ? 1 : 0));
  }

  /** What is kept of an API answer: only the fields the page reads. */
  const slim = (list) => list.map((r) => ({
    tag_name: r.tag_name, published_at: r.published_at, body: r.body, html_url: r.html_url, draft: r.draft, prerelease: r.prerelease,
    assets: (r.assets || []).map((a) => ({ name: a.name, size: a.size, download_count: a.download_count, browser_download_url: a.browser_download_url })),
  }));

  /** The saved list (same site): the fallback, and the SHA-256 of each version (GitHub's files can't be read here). */
  const snapshot = fetch("data/releases.json", { cache: "no-cache" }).then((r) => r.json()).catch(() => []);
  let shas = new Map();
  const withSha = (list) => list.map((r) => ({ ...r, sha256: r.sha256 || shas.get(r.tag_name) }));

  function readCache() {
    try {
      const c = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
      if (c && Array.isArray(c.data) && Date.now() - c.at < CACHE_MS) return c.data;
    } catch (e) { /* no cache */ }
    return null;
  }

  /** Asks GitHub's API (unauthenticated); resolves with the list or null. Never throws. */
  async function askApi() {
    const ctl = "AbortController" in window ? new AbortController() : null;
    const timer = setTimeout(() => ctl && ctl.abort(), API_TIMEOUT_MS);
    try {
      const res = await fetch(API, { headers: { Accept: "application/vnd.github+json" }, signal: ctl ? ctl.signal : undefined });
      if (!res.ok) throw new Error(res.status);       // 403/429: rate limited
      const data = slim(await res.json());
      if (!Array.isArray(data) || !data.length) throw new Error("empty");
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data })); } catch (e) { /* full */ }
      return data;
    } catch (e) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  function use(list, isExact, isSaved) {
    releases = shape(withSha(list));
    total = countApk(list);
    exact = isExact;
    fromSaved = isSaved;
  }

  async function notesOf(version) {
    if (notesCache.has(version)) return notesCache.get(version);
    const p = fetch(`notes/v${version}.json`, { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    notesCache.set(version, p);
    return p;
  }

  /** A version's pages: from its notes, or from the release text's bullet lines. */
  async function pagesOf(rel) {
    const notes = await notesOf(rel.version);
    if (notes && notes.pages && notes.pages.length) {
      return notes.pages.map((p) => ({ kind: p.kind || "new", icon: p.icon, title: localized(p.title), body: localized(p.body) }));
    }
    return rel.body.split("\n").map((l) => l.replace(/^[-*]\s*/, "").trim()).filter(Boolean)
      .map((title) => ({ kind: "new", icon: "AutoAwesome", title, body: "" }));
  }

  function pageCard(p) {
    const kinds = { new: t("new"), fixed: t("fixed"), changed: t("changed") };
    return el("article", { class: "page" },
      el("div", { class: "badge" }, icon(p.icon)),
      el("div", {},
        el("span", { class: "kind", text: kinds[p.kind] || kinds.new }),
        el("h3", { text: p.title }),
        p.body ? el("p", { text: p.body }) : null));
  }

  // ---- Rendering ---------------------------------------------------------------------------------------------------
  function applyWords() {
    root.lang = lang;
    $$("[data-i18n]").forEach((n) => { n.textContent = t(n.dataset.i18n); });
    $$("[data-i18n-alt]").forEach((n) => { n.alt = t(n.dataset.i18nAlt); });
    $$("[data-i18n-label]").forEach((n) => { n.setAttribute("aria-label", t(n.dataset.i18nLabel)); });
    $("#lang").value = lang;
    document.title = `Kord · ${t("tagline")}`;
  }

  /** "11", "1.2K+", "40+": a count GitHub just gave is shown as it is; a saved one is a lower bound, rounded down. */
  function fmtCount(n, isExact) {
    const compact = (v) => new Intl.NumberFormat(lang, { notation: "compact", maximumFractionDigits: 1 }).format(v);
    if (isExact && n < 10000) return new Intl.NumberFormat(lang).format(n);
    if (n < 10) return `${n}+`;
    if (n < 100) return `${Math.floor(n / 10) * 10}+`;
    const step = 10 ** (Math.floor(Math.log10(n)) - 1);          // two significant digits, rounded down
    return `${compact(Math.floor(n / step) * step)}+`;
  }

  function renderHeader() {
    const latest = releases[0];
    const fact = (id, value) => {
      const li = $(`#${id}`);
      li.hidden = !value;
      if (value) $("b", li).textContent = value;
    };
    if (latest) {
      $("#download").href = latest.apk.url;
      $("#download").setAttribute("download", "");
      $("#top-dl").href = latest.apk.url;
      $("#download-end").href = latest.apk.url;
      $("#download-end").setAttribute("download", "");
      fact("fact-version", latest.version);
      fact("fact-size", fmtSize(latest.apk.size));
      const sha = $("#sha");
      if (latest.shaValue) sha.textContent = `${t("sha_label", { v: latest.version })} ${latest.shaValue}`;
      else if (latest.sha) sha.replaceChildren(el("a", { href: latest.sha, text: `Kord-v${latest.version}.apk.sha256` }));
    }
    // Never a zero or a broken number: without a real count the fact is simply not shown.
    fact("fact-count", Number.isFinite(total) && total >= 1 ? fmtCount(total, exact) : "");
  }

  function renderVersions() {
    const list = $("#versions-list");
    list.replaceChildren(...releases.map((rel, i) => {
      const body = el("div", { class: "version-inner" });
      const head = el("button", { class: "version-head", type: "button", "aria-expanded": "false" },
        el("span", { class: "version-title" },
          el("strong", { text: `Kord ${rel.version}` }),
          i === 0 ? el("span", { class: "pill", text: t("latest") }) : null,
          el("span", { class: "date", text: fmtDate(rel.date) })),
        icon("ExpandMore", "ic chev"));
      const item = el("li", { class: "version" }, head, el("div", { class: "version-body" }, el("div", {}, body)));
      let filled = false;
      const toggle = async (want) => {
        const open = want == null ? !item.classList.contains("open") : want;
        if (open && !filled) {
          filled = true;
          const pages = await pagesOf(rel);
          const gh = el("a", { class: "btn", href: rel.page, target: "_blank", rel: "noopener" }, icon("OpenInNew"), t("page_on_github"));
          // The newest version is the button at the top; an older one gets its own.
          const dl = i === 0 ? null : el("a", { class: "btn", href: rel.apk.url, download: true }, icon("Download"), t("download_this", { v: rel.version }));
          body.replaceChildren(
            ...(pages.length ? pages.slice(0, 5).map(pageCard) : [el("p", { class: "muted", text: t("no_notes") })]),
            el("div", { class: "version-actions" }, dl, gh));
        }
        item.classList.toggle("open", open);
        head.setAttribute("aria-expanded", String(open));
      };
      head.addEventListener("click", () => toggle());
      if (i === 0) item.openLater = () => toggle(true);
      return item;
    }));
    $("#source-note").textContent = releases.length && fromSaved ? t("offline_list") : "";
    openLatestWhenNear();
  }

  // The newest version opens by itself, but its notes (the biggest file) are fetched only when the list comes near the screen.
  let latestWatch = null;
  function openLatestWhenNear() {
    if (latestWatch) latestWatch.disconnect();
    const first = $("#versions-list .version");
    if (!first || !first.openLater || first.classList.contains("open")) return;
    if (!("IntersectionObserver" in window)) { first.openLater(); return; }
    latestWatch = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { latestWatch.disconnect(); first.openLater(); }
    }, { rootMargin: "300px 0px" });
    latestWatch.observe(first);
  }

  function renderAll() {
    applyWords();
    renderHeader();
    renderVersions();
  }

  // ---- Loops -----------------------------------------------------------------------------------------
  // The page carries a still of every loop; the loop itself is fetched only when its card comes near the screen,
  // and never when the visitor asks for less motion.
  function watchClips() {
    const clips = $$("img.clip");
    const conn = navigator.connection;
    if (reduceMotion || (conn && conn.saveData) || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        const img = e.target;
        const probe = new Image();
        probe.onload = () => { img.src = img.dataset.clip; };
        probe.src = img.dataset.clip;
      });
    }, { rootMargin: "0px 120px" });
    clips.forEach((c) => io.observe(c));
  }

  // ---- Wiring ------------------------------------------------------------------------------------------------------
  function wire() {
    $("#lang").addEventListener("change", (e) => {
      lang = e.target.value;
      try { localStorage.setItem("kord-lang", lang); } catch (err) { /* private mode */ }
      renderAll();
    });
    const bar = $("#topbar");
    addEventListener("scroll", () => bar.classList.toggle("scrolled", scrollY > 8), { passive: true });
    // The quick download in the top bar shows once the big button has scrolled away.
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => bar.classList.toggle("show-dl", !e.isIntersecting && e.boundingClientRect.top < 0)).observe($("#download"));
    }
  }

  async function start() {
    wire();
    applyWords();
    watchClips();
    try {
      const names = await fetch("img/icons.json").then((r) => r.json());
      ICON_NAMES = new Set(names);
    } catch (e) { /* the fallback icon only */ }
    // Rendering never waits for GitHub: first the saved list (a lower bound for the count), then the hour's cache or the API.
    const saved = await snapshot;
    shas = new Map(saved.map((r) => [r.tag_name, r.sha256]));
    const cached = readCache();
    if (cached) { use(cached, true, false); renderAll(); return; }
    use(saved, false, true);
    renderAll();
    const data = await askApi();
    if (data) { use(data, true, false); renderAll(); }
  }

  start();
})();
