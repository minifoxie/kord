/* Kord's download page: versions and notes from GitHub, themes and languages, tabs, screens. No libraries. */
(() => {
  "use strict";

  const REPO = "minifoxie/kord";
  const API = `https://api.github.com/repos/${REPO}/releases?per_page=100`;
  const CACHE_KEY = "kord-releases-v1";
  const CACHE_MS = 10 * 60 * 1000;
  const THEMES = ["onyx", "ink", "dune", "fjord", "moss"];
  const root = document.documentElement;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // ---- Words -------------------------------------------------------------------------------------------------------
  const T = {
    "pt-BR": {
      skip: "Pular para o conteúdo", get: "Baixar", tagline: "Player de música para Android",
      st_version: "Versão", st_size: "Tamanho", st_android: "Android", st_downloads: "Downloads",
      download: "Baixar o Kord", download_v: "Baixar o Kord {v}", all_versions: "Todas as versões", how_install: "Como instalar",
      lede: "Letras que acompanham cada palavra, busca no YouTube e no Spotify, playlists importadas, músicas offline e um visual que você monta do seu jeito.",
      themes_label: "Experimente os temas do Kord",
      tab_overview: "Visão geral", tab_features: "Recursos", tab_news: "Novidades", tab_versions: "Versões", tab_install: "Instalar",
      about: "Sobre o Kord",
      about_text: "O Kord toca as músicas do seu celular e as que você encontra no YouTube e no Spotify, num app só. As letras andam junto com a música, as playlists ficam organizadas e sincronizadas, e tudo pode ser baixado para ouvir sem internet.",
      features: "Recursos", also: "E também", news: "Novidades",
      versions: "Versões", versions_text: "A mais recente é a recomendada. Toque numa versão para ver o que ela trouxe.",
      install: "Instalar", step1: "Baixe o APK", step1_text: "Toque em Baixar no celular. O arquivo tem o nome Kord-vX.Y.Z.apk.",
      step2: "Abra o arquivo", step2_text: "Quando o Android pedir, permita instalar apps desta fonte.",
      step3: "Pronto", step3_text: "As próximas versões chegam pelo próprio Kord: ele avisa e atualiza com um toque.",
      protect: "Aviso do Play Protect",
      protect_text: "O Kord não está na Play Store, então o Play Protect pode avisar na primeira instalação. Baixe somente por esta página ou pelo GitHub do Kord.",
      verify: "Conferir o download",
      verify_text: "Cada versão traz o SHA-256 do APK. O Kord também confere o hash e a assinatura antes de instalar uma atualização.",
      requires: "Requer Android 8.0 ou mais novo.", rights: "© Kord. Todos os direitos reservados.",
      footer_note: "As versões e as novidades vêm direto do GitHub do Kord. Fonte Nunito (SIL Open Font License).",
      latest: "Mais recente", released: "Lançada em {d}", whats_new_in: "O que há de novo no Kord {v}",
      see_all_news: "Ver todas as novidades", download_this: "Baixar {v}", page_on_github: "Página no GitHub",
      new: "Novo", fixed: "Corrigido", changed: "Mudou", close: "Fechar", screens: "Telas",
      live: "Lista atualizada agora pelo GitHub.", offline_list: "Não deu para falar com o GitHub agora: mostrando a última lista salva.",
      no_notes: "Sem detalhes para esta versão.", downloads_n: "{n} downloads", sha_label: "SHA-256 do Kord {v}:",
    },
    en: {
      skip: "Skip to content", get: "Download", tagline: "Music player for Android",
      st_version: "Version", st_size: "Size", st_android: "Android", st_downloads: "Downloads",
      download: "Download Kord", download_v: "Download Kord {v}", all_versions: "All versions", how_install: "How to install",
      lede: "Lyrics that follow every word, search across YouTube and Spotify, imported playlists, offline songs and a look you put together yourself.",
      themes_label: "Try Kord's themes",
      tab_overview: "Overview", tab_features: "Features", tab_news: "What's new", tab_versions: "Versions", tab_install: "Install",
      about: "About Kord",
      about_text: "Kord plays the music on your phone and what you find on YouTube and Spotify, in one app. Lyrics move with the song, playlists stay organised and in sync, and everything can be downloaded to play without internet.",
      features: "Features", also: "And also", news: "What's new",
      versions: "Versions", versions_text: "The newest one is the one to get. Tap a version to see what it brought.",
      install: "Install", step1: "Download the APK", step1_text: "Tap Download on your phone. The file is called Kord-vX.Y.Z.apk.",
      step2: "Open the file", step2_text: "When Android asks, allow installing apps from this source.",
      step3: "Done", step3_text: "Later versions arrive through Kord itself: it tells you and updates with one tap.",
      protect: "Play Protect warning",
      protect_text: "Kord is not on the Play Store, so Play Protect may warn on the first install. Download only from this page or Kord's GitHub.",
      verify: "Check the download",
      verify_text: "Every version carries the APK's SHA-256. Kord also checks the hash and the signature before installing an update.",
      requires: "Needs Android 8.0 or newer.", rights: "© Kord. All rights reserved.",
      footer_note: "Versions and notes come straight from Kord's GitHub. Nunito font (SIL Open Font License).",
      latest: "Latest", released: "Released {d}", whats_new_in: "What's new in Kord {v}",
      see_all_news: "See everything new", download_this: "Download {v}", page_on_github: "Page on GitHub",
      new: "New", fixed: "Fixed", changed: "Changed", close: "Close", screens: "Screens",
      live: "List just updated from GitHub.", offline_list: "Couldn't reach GitHub right now: showing the last saved list.",
      no_notes: "No details for this version.", downloads_n: "{n} downloads", sha_label: "SHA-256 of Kord {v}:",
    },
  };

  // Each feature: an icon (Kord's own), its words, and the screen drawn by the app's demo renderer.
  const FEATURES = [
    { icon: "Lyrics", shot: "lyrics", t: {
      "pt-BR": ["Letras dinâmicas", "A letra acompanha a música palavra por palavra, com animações que seguem o ritmo. Pule para qualquer parte e ela vai junto na hora."],
      en: ["Dynamic lyrics", "Lyrics follow the song word by word, with motion that moves to the beat. Jump anywhere and they keep up at once."] } },
    { icon: "Search", shot: "search", t: {
      "pt-BR": ["Busca no YouTube e no Spotify", "Encontre músicas, artistas e playlists numa busca só, ou cole um link e toque."],
      en: ["Search YouTube and Spotify", "Find songs, artists and playlists in one search, or paste a link and play."] } },
    { icon: "QueueMusic", shot: "import", t: {
      "pt-BR": ["Importe suas playlists", "Traga playlists inteiras do YouTube e do Spotify. Elas ficam sincronizadas: o que entra lá aparece aqui."],
      en: ["Import your playlists", "Bring whole playlists from YouTube and Spotify. They stay in sync: what's added there shows up here."] } },
    { icon: "DownloadForOffline", shot: "offline", t: {
      "pt-BR": ["Ouça sem internet", "Baixe músicas ou playlists inteiras de uma vez. A fila de downloads segue sozinha e se recupera se travar."],
      en: ["Listen offline", "Download songs or whole playlists in one go. The download queue keeps going on its own and recovers if it stalls."] } },
    { icon: "Palette", shot: "customize", t: {
      "pt-BR": ["Do seu jeito", "Temas e cor própria, 10 pacotes de ícones, 15 animações de abertura, 15 barras de progresso, fontes, cantos e papéis de parede."],
      en: ["Your way", "Themes and your own colour, 10 icon packs, 15 opening animations, 15 progress bars, fonts, corners and wallpapers."] } },
    { icon: "LibraryMusic", shot: "playlists", t: {
      "pt-BR": ["Playlists completas", "Capas, cores e ícones, pastas para agrupar, a ordem que você quiser e playlists ligadas à internet que se atualizam sozinhas."],
      en: ["Complete playlists", "Covers, colours and icons, folders to group them, any order you like, and linked playlists that update themselves."] } },
    { icon: "Equalizer", shot: "equalizer", t: {
      "pt-BR": ["Som no ponto", "Equalizador com presets, volume equilibrado entre as músicas, crossfade e timer para dormir."],
      en: ["Sound just right", "Equalizer with presets, balanced volume between songs, crossfade and a sleep timer."] } },
    { icon: "Timer", shot: "sync", t: {
      "pt-BR": ["Sincronize letras", "Letra fora do tempo? Toque no ritmo e o Kord ajusta, com contagem regressiva, ouvir de novo e desfazer."],
      en: ["Sync lyrics", "Lyrics off the beat? Tap along and Kord fixes it, with a countdown, hear it again and undo."] } },
    { icon: "RocketLaunch", shot: "update", t: {
      "pt-BR": ["Sempre na versão mais nova", "O Kord avisa quando sai uma versão nova e atualiza com um toque, conferindo hash e assinatura."],
      en: ["Always the newest version", "Kord tells you when a new version is out and updates with one tap, checking hash and signature."] } },
  ];
  const EXTRAS = [
    ["Home", "Widgets na tela inicial", "Home screen widgets"],
    ["Language", "7 idiomas", "7 languages"],
    ["Backup", "Backup e restauração", "Backup and restore"],
    ["BarChart", "Estatísticas do que você ouve", "Listening stats"],
    ["Category", "12 ícones de app", "12 app icons"],
    ["Bedtime", "Timer para dormir", "Sleep timer"],
    ["Headphones", "Músicas do celular", "Songs on your phone"],
    ["PhoneAndroid", "Android 8.0 ou mais novo", "Android 8.0 or newer"],
  ];

  let lang = root.lang === "en" ? "en" : "pt-BR";
  let theme = THEMES.includes(root.dataset.theme) ? root.dataset.theme : "onyx";
  let releases = [];
  let fromCache = false;
  const notesCache = new Map();

  const t = (key, vars) => {
    let s = (T[lang] && T[lang][key]) || T.en[key] || key;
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
  const icon = (name, cls = "ic") => {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", cls); svg.setAttribute("aria-hidden", "true");
    const use = document.createElementNS(ns, "use");
    use.setAttribute("href", `img/icons.svg#i-${ICON_NAMES.has(name) ? name : "AutoAwesome"}`);
    svg.append(use);
    return svg;
  };
  let ICON_NAMES = new Set(["AutoAwesome"]);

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
  const fmtNum = (n) => new Intl.NumberFormat(lang).format(n);
  const semver = (v) => v.replace(/^v/, "").split(".").map((n) => parseInt(n, 10) || 0);
  const newer = (a, b) => { const x = semver(a), y = semver(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };

  // ---- Versions from GitHub ----------------------------------------------------------------------------------------
  function shape(list) {
    return list
      .filter((r) => !r.draft && !r.prerelease)
      .map((r) => {
        const version = r.tag_name.replace(/^v/, "");
        const apk = (r.assets || []).find((a) => a.name.endsWith(".apk"));
        const sha = (r.assets || []).find((a) => a.name.endsWith(".sha256"));
        return {
          version, date: r.published_at, body: r.body || "", page: r.html_url,
          apk: apk && { url: apk.browser_download_url, size: apk.size, downloads: apk.download_count || 0 },
          sha: sha && sha.browser_download_url, shaValue: r.sha256 || null,
        };
      })
      .filter((r) => r.apk)
      .sort((a, b) => (newer(a.version, b.version) ? -1 : newer(b.version, a.version) ? 1 : 0));
  }

  /** The saved list (same site): the fallback, and the SHA-256 of each version (GitHub's files can't be read here). */
  const snapshot = fetch("data/releases.json", { cache: "no-cache" }).then((r) => r.json()).catch(() => []);

  async function loadReleases() {
    const saved = await snapshot;
    const shas = new Map(saved.map((r) => [r.tag_name, r.sha256]));
    const withSha = (list) => list.map((r) => ({ ...r, sha256: r.sha256 || shas.get(r.tag_name) }));
    try {
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
      if (cached && Date.now() - cached.at < CACHE_MS) return { list: shape(withSha(cached.data)), live: true };
    } catch (e) { /* no cache */ }
    try {
      const res = await fetch(API, { headers: { Accept: "application/vnd.github+json" } });
      if (!res.ok) throw new Error(res.status);
      const data = await res.json();
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data })); } catch (e) { /* full */ }
      return { list: shape(withSha(data)), live: true };
    } catch (e) {
      return { list: shape(saved), live: false };
    }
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
    $("#lang").textContent = lang === "en" ? "PT" : "EN";
    $("#lang").setAttribute("aria-label", lang === "en" ? "Ver em português" : "View in English");
    $("#viewer-close").setAttribute("aria-label", t("close"));
    document.title = lang === "en" ? "Kord · Music player for Android" : "Kord · Player de música para Android";
  }

  function renderHeader() {
    const latest = releases[0];
    if (!latest) return;
    const total = releases.reduce((n, r) => n + r.apk.downloads, 0);
    $("#st-version").textContent = latest.version;
    $("#st-size").textContent = fmtSize(latest.apk.size);
    $("#st-downloads").textContent = total ? fmtNum(total) : "–";
    $("#download").href = latest.apk.url;
    $("#download").setAttribute("download", "");
    $("#dl-label").textContent = t("download_v", { v: latest.version });
    $("#dl-sub").textContent = `APK · ${fmtSize(latest.apk.size)}`;
    $("#top-dl").href = latest.apk.url;
    if (latest.shaValue) $("#sha").textContent = `${t("sha_label", { v: latest.version })} ${latest.shaValue}`;
    else if (latest.sha) $("#sha").replaceChildren(el("a", { href: latest.sha, text: `Kord-v${latest.version}.apk.sha256` }));
  }

  function shotSrc(scene) {
    return scene === "lyrics" ? heroSrc() : `img/shots/${scene}-${theme}-${lang}.webp`;
  }
  function heroSrc() { return `img/hero/lyrics-${theme}${reduceMotion ? "-still" : ""}.webp`; }

  function renderShots() {
    const track = $("#shots");
    track.replaceChildren(...FEATURES.map((f) => {
      const [title] = f.t[lang];
      const b = el("button", { class: "shot", type: "button", "aria-label": title },
        el("div", { class: "shot-frame" }, el("img", { src: shotSrc(f.shot), alt: "", loading: "lazy", width: 540, height: 1000, "data-shot": f.shot })),
        el("span", { text: title }));
      b.addEventListener("click", () => openViewer(f));
      return b;
    }));
  }

  function renderFeatures() {
    $("#features").replaceChildren(...FEATURES.map((f) => {
      const [title, text] = f.t[lang];
      return el("article", { class: "feature" },
        el("div", { class: "feature-text" },
          el("div", { class: "feature-icon" }, icon(f.icon)),
          el("h3", { text: title }), el("p", { text: text })),
        el("div", { class: "feature-shot" }, el("img", { src: shotSrc(f.shot), alt: title, loading: "lazy", width: 540, height: 1000, "data-shot": f.shot })));
    }));
    $("#extras").replaceChildren(...EXTRAS.map(([ic, pt, en]) => el("li", {}, icon(ic), lang === "en" ? en : pt)));
    $("#glance").replaceChildren(...FEATURES.slice(0, 8).map((f) => {
      const b = el("button", { type: "button" }, icon(f.icon), f.t[lang][0]);
      b.addEventListener("click", () => selectTab("recursos", true));
      return b;
    }));
    observeFeatures();
  }

  async function renderNews() {
    const latest = releases[0];
    if (!latest) return;
    const pages = await pagesOf(latest);
    $("#news-meta").textContent = `Kord ${latest.version} · ${t("released", { d: fmtDate(latest.date) })}`;
    $("#news").replaceChildren(...pages.map(pageCard));
    const card = $("#latest-card");
    const all = el("button", { class: "text-btn", type: "button", text: t("see_all_news") });
    all.addEventListener("click", () => selectTab("novidades", true));
    card.replaceChildren(
      el("h3", { text: t("whats_new_in", { v: latest.version }) }),
      el("p", { class: "muted small", text: t("released", { d: fmtDate(latest.date) }) }),
      el("ul", {}, ...pages.slice(0, 4).map((p) => el("li", {}, icon(p.icon), p.title))),
      all);
  }

  function renderVersions() {
    const list = $("#versions");
    list.replaceChildren(...releases.map((rel, i) => {
      const body = el("div", { class: "version-inner" });
      const head = el("button", { class: "version-head", type: "button", "aria-expanded": "false" },
        el("span", { class: "version-title" },
          el("strong", { text: `Kord ${rel.version}` }),
          i === 0 ? el("span", { class: "pill", text: t("latest") }) : null,
          el("span", { class: "date", text: fmtDate(rel.date) })),
        el("span", { class: "version-size", text: fmtSize(rel.apk.size) }),
        icon("ExpandMore", "ic chev"));
      const item = el("li", { class: "version" }, head, el("div", { class: "version-body" }, el("div", {}, body)));
      let filled = false;
      head.addEventListener("click", async () => {
        const open = !item.classList.contains("open");
        if (open && !filled) {
          filled = true;
          const pages = await pagesOf(rel);
          const dl = el("a", { class: i === 0 ? "btn primary" : "btn", href: rel.apk.url, download: true }, icon("Download"), t("download_this", { v: rel.version }));
          const gh = el("a", { class: "btn", href: rel.page, target: "_blank", rel: "noopener" }, icon("OpenInNew"), t("page_on_github"));
          body.replaceChildren(
            ...(pages.length ? pages.map(pageCard) : [el("p", { class: "muted", text: t("no_notes") })]),
            el("div", { class: "version-actions" }, dl, gh),
            rel.apk.downloads ? el("p", { class: "old-note", text: t("downloads_n", { n: fmtNum(rel.apk.downloads) }) }) : null);
        }
        item.classList.toggle("open", open);
        head.setAttribute("aria-expanded", String(open));
      });
      return item;
    }));
    $("#source-note").textContent = fromCache ? t("offline_list") : t("live");
  }

  function renderAll() {
    applyWords();
    renderHeader();
    renderShots();
    renderFeatures();
    renderVersions();
    renderNews();
    moveInk();
  }

  // ---- Themes ------------------------------------------------------------------------------------------------------
  function setTheme(next, animate) {
    const apply = () => {
      theme = next;
      root.dataset.theme = next;
      try { localStorage.setItem("kord-theme", next); } catch (e) { /* private mode */ }
      $$("[data-theme-pick]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.themePick === next)));
      $("#hero-img").src = heroSrc();
      $$("img[data-shot]").forEach((img) => { img.src = shotSrc(img.dataset.shot); });
      $('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue("--bg").trim() || "#000";
    };
    if (animate && document.startViewTransition && !reduceMotion) document.startViewTransition(apply); else apply();
  }

  // ---- Tabs --------------------------------------------------------------------------------------------------------
  const TABS = ["geral", "recursos", "novidades", "versoes", "instalar"];
  function moveInk() {
    const sel = $('[role="tab"][aria-selected="true"]');
    const ink = $(".tab-ink");
    if (!sel || !ink) return;
    ink.style.width = `${sel.offsetWidth - 16}px`;
    ink.style.transform = `translateX(${sel.offsetLeft + 8}px)`;
  }
  function selectTab(id, scroll) {
    if (!TABS.includes(id)) id = "geral";
    $$('[role="tab"]').forEach((b) => {
      const on = b.dataset.tab === id;
      b.setAttribute("aria-selected", String(on));
      b.tabIndex = on ? 0 : -1;
    });
    $$(".panel").forEach((p) => { p.hidden = p.id !== id; });
    moveInk();
    const tab = $(`[data-tab="${id}"]`);
    tab.scrollIntoView({ block: "nearest", inline: "center", behavior: reduceMotion ? "auto" : "smooth" });
    if (history.replaceState) history.replaceState(null, "", id === "geral" ? location.pathname : `#${id}`);
    if (scroll) {
      const top = $(".tabs").getBoundingClientRect().top + scrollY - $(".topbar").offsetHeight;
      if (scrollY > top || scroll === "force") scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
      else scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
    }
    if (id === "recursos") observeFeatures();
  }

  // Features' screens rise as they come into view.
  let featureObserver;
  function observeFeatures() {
    if (reduceMotion || !("IntersectionObserver" in window)) { $$(".feature").forEach((f) => f.classList.add("seen")); return; }
    featureObserver = featureObserver || new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("seen"); featureObserver.unobserve(e.target); } });
    }, { threshold: 0.25 });
    $$(".feature:not(.seen)").forEach((f) => featureObserver.observe(f));
  }

  // ---- Big view of a screen ----------------------------------------------------------------------------------------
  function openViewer(f) {
    const v = $("#viewer");
    $("#viewer-img").src = shotSrc(f.shot);
    $("#viewer-img").alt = f.t[lang][0];
    $("#viewer-cap").textContent = f.t[lang][0];
    if (v.showModal) v.showModal();
  }

  // ---- Wiring ------------------------------------------------------------------------------------------------------
  function wire() {
    $$("[data-theme-pick]").forEach((b) => b.addEventListener("click", () => setTheme(b.dataset.themePick, true)));
    $(".theme-dots").addEventListener("keydown", (e) => {
      if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      const i = THEMES.indexOf(theme) + (e.key === "ArrowRight" ? 1 : -1);
      const next = THEMES[(i + THEMES.length) % THEMES.length];
      setTheme(next, true);
      $(`[data-theme-pick="${next}"]`).focus();
    });
    $("#lang").addEventListener("click", () => {
      lang = lang === "en" ? "pt-BR" : "en";
      try { localStorage.setItem("kord-lang", lang); } catch (e) { /* private mode */ }
      renderAll();
    });
    $$('[role="tab"]').forEach((b) => b.addEventListener("click", () => selectTab(b.dataset.tab, true)));
    $("#tablist").addEventListener("keydown", (e) => {
      if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      const cur = TABS.indexOf($('[role="tab"][aria-selected="true"]').dataset.tab);
      const next = TABS[(cur + (e.key === "ArrowRight" ? 1 : -1) + TABS.length) % TABS.length];
      selectTab(next, false);
      $(`[data-tab="${next}"]`).focus();
    });
    $$("[data-tab-link]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); selectTab(a.dataset.tabLink, "force"); }));
    $("#viewer-close").addEventListener("click", () => $("#viewer").close());
    $("#viewer").addEventListener("click", (e) => { if (e.target.id === "viewer") $("#viewer").close(); });
    addEventListener("resize", moveInk);
    addEventListener("hashchange", () => selectTab(location.hash.slice(1), "force"));

    // The quick download in the top bar shows once the big button has scrolled away.
    const bar = $(".topbar");
    const big = $("#download");
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => bar.classList.toggle("show-dl", !e.isIntersecting && e.boundingClientRect.top < 0)).observe(big);
    }
    addEventListener("scroll", () => bar.classList.toggle("scrolled", scrollY > 8), { passive: true });

    // The hero phone leans a little toward the pointer (wide screens with a mouse).
    const phone = $("#hero-img");
    if (!reduceMotion && matchMedia("(hover: hover) and (pointer: fine)").matches) {
      $(".hero").addEventListener("pointermove", (e) => {
        const r = phone.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / innerWidth;
        const dy = (e.clientY - (r.top + r.height / 2)) / innerHeight;
        phone.style.transform = `perspective(1200px) rotateY(${dx * 10}deg) rotateX(${-dy * 8}deg)`;
      });
      $(".hero").addEventListener("pointerleave", () => { phone.style.transform = ""; });
    }

    // Drag the screens sideways with a mouse too.
    const track = $("#shots");
    let down = null;
    track.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") down = { x: e.clientX, left: track.scrollLeft, moved: false }; });
    addEventListener("pointermove", (e) => {
      if (!down) return;
      const dx = e.clientX - down.x;
      if (Math.abs(dx) > 4) { down.moved = true; track.style.scrollSnapType = "none"; }
      track.scrollLeft = down.left - dx;
    });
    addEventListener("pointerup", () => { if (down) { track.style.scrollSnapType = ""; } setTimeout(() => { down = null; }); });
    track.addEventListener("click", (e) => { if (down && down.moved) { e.stopPropagation(); e.preventDefault(); } }, true);
  }

  async function start() {
    if (!reduceMotion) document.body.classList.add("intro");
    wire();
    setTheme(theme, false);
    selectTab(location.hash.slice(1) || new URLSearchParams(location.search).get("tab") || "geral", false);
    try {
      const names = await fetch("img/icons.json").then((r) => r.json());
      ICON_NAMES = new Set(names);
    } catch (e) { /* the fallback icon only */ }
    applyWords();
    renderShots();
    renderFeatures();
    try {
      const { list, live } = await loadReleases();
      releases = list;
      fromCache = !live;
    } catch (e) {
      releases = [];
    }
    renderAll();
  }

  start();
})();
