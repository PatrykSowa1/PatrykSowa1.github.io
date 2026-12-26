"use strict";
// Pixel Messenger - aplikacja na telefon (PWA).
// Łączy się z serwerem MQTT (EMQX) przez szyfrowany WebSocket i wysyła ustawienia do ekranów.
// Dane dostępu przychodzą w linku / kodzie QR (#h=...&u=...&p=...&e=...) i zostają tylko w tym telefonie.

const APP_VERSION = "0.10.24";  // przy zmianie ustaw to samo w version.json i sw.js
const STORE_KEY = "pm_access";
// Adres serwera i nazwa użytkownika nie są tajne - hasło przychodzi z kodu QR na ekranie
const DEFAULT_HOST = "g1277a37.ala.eu-central-1.emqxsl.com";
const DEFAULT_USER = "ekrany";
const DEVICE_KEY = "pm_device";

// Pulpity, które umie pokazać ekran (identyfikatory zgodne z programem płytki)
const PULPITS = {
  zegar:   { name: "Zegar", desc: "Godzina, data i wiadomość" },
  wynik:   { name: "Wynik meczu",       desc: "Wyniki ulubionych drużyn" },
  zdjecie: { name: "Zdjęcie",           desc: "Zdjęcie lub rysunek" },
  qr:      { name: "Kod QR",            desc: "Połączenie nowego telefonu" },
  odliczanie: { name: "Odliczanie",     desc: "Czas do wybranej daty" },
  pogoda:  { name: "Pogoda",            desc: "Teraz, dziś i jutro" },
  efekty:  { name: "Efekty",            desc: "Kolorowe animacje" },
  spotify: { name: "Spotify",           desc: "Co gra u drugiej osoby" },
  kot:     { name: "Kot",               desc: "Pokój Łatka" },
};
// Ikony pulpitów (Material Icons, 24x24) i kolor kafelka
const ICONS = {
  zegar: ["#4fa8ff", "M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"],
  wynik: ["#3ddc84", "M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94.63 1.5 1.98 2.63 3.61 2.96V19H7v2h10v-2h-4v-3.1c1.63-.33 2.98-1.46 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z"],
  zdjecie: ["#ff5fa2", "M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"],
  qr: ["#b07cff", "M3 11h8V3H3v8zm2-6h4v4H5V5zm-2 16h8v-8H3v8zm2-6h4v4H5v-4zm8-12v8h8V3h-8zm6 6h-4V5h4v4zm0 10h2v2h-2zm-6-6h2v2h-2zm2 2h2v2h-2zm-2 2h2v2h-2zm2 2h2v2h-2zm2-2h2v2h-2zm0-4h2v2h-2zm2 2h2v2h-2z"],
  odliczanie: ["#ffb02e", "M6 2v6h.01L6 8.01 10 12l-4 4 .01.01H6V22h12v-5.99h-.01L18 16l-4-4 4-3.99-.01-.01H18V2H6zm10 14.5V20H8v-3.5l4-4 4 4zm-4-5-4-4V4h8v3.5l-4 4z"],
  pogoda: ["#2ec8e6", "M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z"],
  spotify: ["#1ed760", "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.6 14.4a.62.62 0 0 1-.86.2c-2.35-1.43-5.3-1.76-8.79-.96a.62.62 0 1 1-.28-1.21c3.81-.87 7.08-.5 9.72 1.11.29.18.39.57.21.86zm1.22-2.73a.78.78 0 0 1-1.07.26c-2.69-1.65-6.8-2.13-9.98-1.17a.78.78 0 0 1-.45-1.49c3.64-1.1 8.16-.57 11.24 1.33.37.22.48.7.26 1.07zm.11-2.84C14.7 8.92 9.4 8.75 6.33 9.68a.94.94 0 1 1-.54-1.8c3.53-1.07 9.39-.86 13.1 1.34a.94.94 0 0 1-.96 1.61z"],
  kot: ["#ff9ec7", "M4.5 7a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zm4.5-4a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zm6 0a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zm4.5 4a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zm-2.16 7.86c-.87-1.02-1.6-1.89-2.48-2.91-.46-.54-1.05-1.08-1.75-1.32-.11-.04-.22-.07-.33-.09-.25-.04-.52-.04-.78-.04s-.53 0-.79.05c-.11.02-.22.05-.33.09-.7.24-1.28.78-1.75 1.32-.87 1.02-1.6 1.89-2.48 2.91-1.31 1.31-2.92 2.76-2.62 4.79.29 1.02 1.02 2.03 2.33 2.32.73.15 3.06-.44 5.54-.44h.18c2.48 0 4.81.58 5.54.44 1.31-.29 2.04-1.31 2.33-2.32.31-2.04-1.3-3.49-2.61-4.8z"],
  efekty: ["#ff8a3d", "M19 9l1.25-2.75L23 5l-2.75-1.25L19 1l-1.25 2.75L15 5l2.75 1.25L19 9zm-7.5.5L9 4 6.5 9.5 1 12l5.5 2.5L9 20l2.5-5.5L17 12l-5.5-2.5zM19 15l-1.25 2.75L15 19l2.75 1.25L19 23l1.25-2.75L23 19l-2.75-1.25L19 15z"],
};
function iconTile(id) {
  const [c, d] = ICONS[id] || ["#888", ""];
  return `<span class="ico" style="--ic:${c}"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg></span>`;
}
const DEFAULT_ORDER = ["zegar", "wynik", "zdjecie", "qr", "pogoda", "odliczanie", "efekty", "spotify", "kot"];

// Znane ekrany - nazwy przyjazne dla ludzi
const KNOWN = { "6474": "Ekran niebieski", "6300": "Ekran różowy" };

const $ = (id) => document.getElementById(id);
const state = {
  themeBy: {},  // id ekranu -> kolor motywu aplikacji
  teamsBy: {},  // id ekranu -> {teams, al}
  ytBy: {},     // id ekranu -> {items: [...]} (kanały YouTube)
  client: null,
  connected: false,
  device: null,
  devices: {},            // id -> {online, version, ...}
  items: DEFAULT_ORDER.map((id) => ({ id, on: true })),
  haveConfig: false,
  sortable: null,
  timelines: {},          // id -> [{t, night} | {t, v}] (harmonogram jasności zapisany na serwerze)
};

// ---------- dostęp (z linku albo z pamięci telefonu) ----------

// Aplikacja otwarta z ikony na ekranie głównym (a nie w przeglądarce)
const STANDALONE = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

// Zapisuje dostęp z fragmentu linku ("#6474.haslo" albo "#h=..&u=..&p=..&e=.."). true = był w nim dostęp.
function saveAccessFromHash(h) {
  const qr = h.match(/^#?(\d+)(?:\.(.+))?$/);
  if (qr) {
    localStorage.setItem(DEVICE_KEY, qr[1]);
    if (qr[2]) {
      localStorage.setItem(STORE_KEY, JSON.stringify({ h: DEFAULT_HOST, u: DEFAULT_USER, p: decodeURIComponent(qr[2]) }));
      return true;
    }
    return false;
  }
  const hash = new URLSearchParams(h.replace(/^#/, ""));
  if (hash.get("e")) localStorage.setItem(DEVICE_KEY, hash.get("e"));  // sam numer ekranu (np. z tagu NFC)
  if (hash.get("h") && hash.get("u") && hash.get("p")) {
    localStorage.setItem(STORE_KEY, JSON.stringify({ h: hash.get("h"), u: hash.get("u"), p: hash.get("p") }));
    return true;
  }
  return false;
}

function readAccess() {
  if (location.hash.length > 1) saveAccessFromHash(location.hash);
  let acc = null;
  try { acc = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { acc = null; }
  const dev = localStorage.getItem(DEVICE_KEY);
  if (STANDALONE || !acc) {
    if (location.hash) history.replaceState(null, "", location.pathname);
  } else if (acc.h === DEFAULT_HOST && acc.u === DEFAULT_USER && dev) {
    // W przeglądarce dostęp zostaje w adresie: iPhone przy "Dodaj do ekranu początkowego" zapamiętuje
    // adres strony, a aplikacja z ikony ma osobną pamięć - bez tego nie miałaby dostępu do ekranu.
    history.replaceState(null, "", `${location.pathname}#${dev}.${encodeURIComponent(acc.p)}`);
  }
  return acc;
}

// ---------- skanowanie kodu QR aparatem (gdy aplikacja nie ma jeszcze dostępu) ----------

let scanStream = null;

function stopScan() {
  if (scanStream) scanStream.getTracks().forEach((t) => t.stop());
  scanStream = null;
  $("scan-wrap").classList.add("hidden");
  $("btn-scan").classList.remove("hidden");
}

async function startScan() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast("Ten telefon nie pozwala na użycie aparatu"); return; }
  try {
    scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
  } catch (e) {
    toast("Brak zgody na aparat");
    return;
  }
  const video = $("scan-video");
  video.srcObject = scanStream;
  await video.play().catch(() => {});
  $("btn-scan").classList.add("hidden");
  $("scan-wrap").classList.remove("hidden");
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const tick = () => {
    if (!scanStream) return;
    if (video.readyState >= 2 && video.videoWidth) {
      const s = Math.min(640 / video.videoWidth, 1);
      canvas.width = Math.round(video.videoWidth * s);
      canvas.height = Math.round(video.videoHeight * s);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      // ekran LED świeci jasnymi kropkami na czarnym tle - próbujemy też wersji odwróconej
      const code = jsQR(img.data, img.width, img.height, { inversionAttempts: "attemptBoth" });
      if (code && code.data) {
        const i = code.data.indexOf("#");
        if (i >= 0 && saveAccessFromHash(code.data.slice(i))) {
          stopScan();
          location.reload();  // start z nowym dostępem
          return;
        }
        toast("To nie jest kod PIXEL");
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function deviceName(id) {
  return KNOWN[id] || `Ekran ${id}`;
}

// ---------- połączenie z serwerem ----------

function connect(acc) {
  const client = mqtt.connect(`wss://${acc.h}:8084/mqtt`, {
    username: acc.u,
    password: acc.p,
    clientId: "app-" + Math.random().toString(16).slice(2, 10),
    reconnectPeriod: 3000,
    connectTimeout: 10000,
    clean: true,
  });
  state.client = client;

  client.on("connect", () => {
    state.connected = true;
    client.subscribe("pm/dev/+/status", { qos: 1 });
    // UWAGA: serwer pozwala na 10 subskrypcji w jednym połączeniu (11. odrzuca) - teraz 8 + podgląd ekranów albo (w rysowaniu) wspólne rysunki + 1 na chwilę
    client.subscribe("pm/shared/+", { qos: 1 });  // text, countdown, alerts
    client.subscribe("pm/dev/+/teams", { qos: 1 });
    client.subscribe("pm/dev/+/yt", { qos: 1 });
    client.subscribe("pm/dev/+/theme", { qos: 1 });
    client.subscribe("pm/dev/+/event", { qos: 1 });
    client.subscribe("pm/dev/+/timeline", { qos: 1 });
    if (state.device) client.subscribe(`pm/dev/${state.device}/pulpits`, { qos: 1 });
    if (live.open) liveStart();
    gal.sub = false;
    if (dr.open) galSubscribe(true);
    sp.sub = false;
    if (sp.open) spSubscribe(true);
    renderConn();
  });
  client.on("close", () => { state.connected = false; renderConn(); });
  client.on("error", (e) => { console.warn("MQTT", e); });

  client.on("message", (topic, payload) => {
    const parts = topic.split("/");  // pm/dev/<id>/<what>
    const id = parts[2], what = parts[3];
    if (what === "screen") { liveFrame(id, payload); return; }  // surowe piksele, nie JSON
    if (parts[1] === "gallery") { galMessage(topic, payload); return; }
    if (what === "image_cur" || (what === "under_img" && gal.wait)) return;  // obsługuje saveFromScreen
    let data;
    try { data = JSON.parse(new TextDecoder().decode(payload)); } catch (e) { return; }

    if (topic === "pm/shared/alerts") {
      alertsCfg = normAlerts(data);
      if (alertsOpen) renderAlerts();
      renderCats();
      if (state.openId === "odliczanie") renderCdAlertStyle();
      return;
    }
    if (what === "spotify") { spMessage(id, data); return; }
    if (what === "event") {
      onScreenEvent(id, data);
      return;
    }
    if (what === "theme") {  // kolor aplikacji dla tego ekranu (wspólny dla wszystkich telefonów)
      if (data && /^#[0-9a-f]{6}$/i.test(data.c || "")) {
        state.themeBy[id] = data.c;
        localStorage.setItem(`pm_theme_${id}`, data.c);
        if (id === state.device) applyTheme();
        renderTheme();
        renderDevices();
      }
      return;
    }
    if (what === "yt") {  // alerty YouTube - osobne dla każdego ekranu
      if (yt.saveTimers[id]) return;  // właśnie zmieniamy - nie cofaj do poprzedniego zapisu
      state.ytBy[id] = data && typeof data === "object" ? data : {};
      renderCats();
      return;
    }
    if (what === "teams") {  // ulubione drużyny - osobne dla każdego ekranu
      if (tm.saveTimers[id]) return;  // właśnie zmieniamy - nie cofaj do poprzedniego zapisu
      state.teamsBy[id] = data && Array.isArray(data.teams) ? data : { teams: [], al: {} };
      renderCats();
      if (state.openId === "wynik" && id === state.device) fillWynik();
      return;
    }
    if (topic === "pm/shared/countdown") {
      state.countdown = data;
      if (state.openId === "odliczanie") fillOdliczanie();
      return;
    }
    if (topic === "pm/shared/text") {
      state.sharedText = data;
      if (state.openId === "zegar") fillZegar(false);
    } else if (what === "timeline") {
      state.timelines[id] = Array.isArray(data.points) ? data.points : [];
      if (id === state.device) {
        renderScheduleSummary();
        if (tl.open && !tl.dirty) loadSchedule();
      }
    } else if (what === "status") {
      const prevClock = state.devices[id] && state.devices[id].clock_color;
      state.devices[id] = data;
      if (alertsOpen && id === state.device) renderAlertsPending();
      if (sendOpen) renderSendActive();
      if (!state.device && data.online) selectDevice(id);  // pierwszy ekran, jaki się zgłosi
      renderDevices();
      renderHeader();
      // tylko przy zmianie koloru - przerysowanie zamknęłoby otwartą paletę barw
      if (id === state.device && state.openId === "zegar" && data.clock_color !== prevClock) renderSwatches("clock-colors", data.clock_color, sendClockColor);
      if (id === state.device && state.openId === "zegar") { renderUnder(); renderDeco(); }
      if (dr.open) renderDrawDelete();
      if (id === state.device && state.openId === "pogoda") fillPogoda();
      if (id === state.device && state.openId === "zdjecie") fillVivid();
      if (id === state.device && state.openId === "efekty") fillFx();
    } else if (what === "pulpits" && id === state.device) {
      applyConfig(data);
    }
  });
}

function selectDevice(id) {
  if (state.client && state.device) state.client.unsubscribe(`pm/dev/${state.device}/pulpits`);
  state.device = id;
  localStorage.setItem(DEVICE_KEY, id);
  state.haveConfig = false;
  if (!loadItems(id)) listWait();
  if (state.client && state.connected) state.client.subscribe(`pm/dev/${id}/pulpits`, { qos: 1 });
  renderList();
  renderHeader();
  renderDevices();
  applyTheme();
  renderTheme();
  if (state.openId === "wynik") fillWynik();
}

// ---------- kolor aplikacji (osobny dla każdego ekranu: pm/dev/<id>/theme, retained) ----------
const THEME_DEFAULT = "#4fa8ff";

function themeOf(id) {
  return state.themeBy[id] || localStorage.getItem(`pm_theme_${id}`) || THEME_DEFAULT;
}

function applyTheme(override) {
  const c = override || (state.device ? themeOf(state.device) : THEME_DEFAULT);
  const r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16);
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  const root = document.documentElement.style;
  root.setProperty("--accent", c);
  root.setProperty("--accent-rgb", `${r}, ${g}, ${b}`);
  root.setProperty("--on-accent", lum > 140 ? "#0b0b0b" : "#ffffff");
}

function setTheme(c) {
  if (!state.device) { toast("Najpierw wybierz ekran"); return; }
  state.themeBy[state.device] = c;
  localStorage.setItem(`pm_theme_${state.device}`, c);
  applyTheme();
  renderTheme();
  if (state.client && state.connected) {
    state.client.publish(`pm/dev/${state.device}/theme`, JSON.stringify({ c }), { qos: 1, retain: true });
  }
}

function renderTheme() {
  if (!$("theme-row")) return;
  const cur = state.device ? themeOf(state.device).toLowerCase() : THEME_DEFAULT;
  renderSwatches("theme-row", cur, setTheme, (c) => applyTheme(c));
}

// Kolejność aplikacji zapamiętana w telefonie: przy starcie od razu właściwa (serwer potwierdza chwilę później)
const ITEMS_KEY = (id) => `pm_pulpits_${id}`;
function cachedItems(id) {
  try {
    const d = JSON.parse(localStorage.getItem(ITEMS_KEY(id)) || "null");
    return d && Array.isArray(d.items) ? d : null;
  } catch (e) { return null; }
}
function cacheItems() {
  if (state.device) localStorage.setItem(ITEMS_KEY(state.device), JSON.stringify({ items: state.items }));
}
// Lista czeka (kółko ładowania), aż kolejność będzie znana - najwyżej 3 s
let listWaitTimer = 0;
function listReady() {
  clearTimeout(listWaitTimer);
  const ul = $("pulpit-list");
  if (!ul.classList.contains("waiting")) return;
  ul.classList.remove("waiting");
  ul.classList.add("ready");
  $("pulpit-loading").classList.add("hidden");
}
function listWait() {
  $("pulpit-list").classList.add("waiting");
  $("pulpit-list").classList.remove("ready");
  $("pulpit-loading").classList.remove("hidden");
  clearTimeout(listWaitTimer);
  listWaitTimer = setTimeout(listReady, 3000);
}
function loadItems(id) {  // z pamięci telefonu; false = trzeba poczekać na serwer
  const c = id ? cachedItems(id) : null;
  if (!c) { state.items = DEFAULT_ORDER.map((p) => ({ id: p, on: true })); return false; }
  applyConfig(c, true);
  return true;
}

// Konfiguracja przyszła z serwera (zapamiętana dla tego ekranu)
function applyConfig(data, fromCache) {
  if (!data || !Array.isArray(data.items)) return;
  const seen = new Set();
  const items = [];
  for (const it of data.items) {
    if (PULPITS[it.id] && !seen.has(it.id)) {
      seen.add(it.id);
      items.push({ id: it.id, on: it.on !== false });
    }
  }
  for (const id of DEFAULT_ORDER) if (!seen.has(id)) items.push({ id, on: true });
  state.items = items;
  if (!fromCache) {
    state.haveConfig = true;
    cacheItems();
  }
  renderList();
  listReady();
}

let saveTimer = null;
function save() {
  if (!state.device) return;
  if (!state.items.some((i) => i.on)) {  // przynajmniej jeden pulpit musi zostać włączony
    toast("Przynajmniej jedna aplikacja musi być włączona");
    state.items.find((i) => i.id === "zegar").on = true;
    renderList();
  }
  cacheItems();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    if (!state.client) return;
    const msg = JSON.stringify({ items: state.items });
    // retained: ekran dostanie ustawienia także po włączeniu, nawet jeśli był offline
    state.client.publish(`pm/dev/${state.device}/pulpits`, msg, { qos: 1, retain: true }, (err) => {
      toast(err ? "Nie udało się zapisać" : "Zapisano na ekranie ✓");
    });
  }, 300);
}

// ---------- widoki ----------

const CHECK_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#fff" d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>';

function renderList() {
  const ul = $("pulpit-list");
  ul.innerHTML = "";
  renderCats();
  for (const it of state.items) {
    const p = PULPITS[it.id];
    const li = document.createElement("li");
    li.className = "item" + (it.on ? "" : " off");
    li.dataset.id = it.id;
    li.innerHTML = `
      <span class="handle" aria-label="Przeciągnij, aby zmienić kolejność">⠿</span>
      <div class="item-body tap" role="button" aria-label="Opcje pulpitu">
        ${iconTile(it.id)}
        <div class="item-text">
          <div class="item-name"></div>
          <div class="item-desc"></div>
        </div>
        <span class="chev">›</span>
      </div>
      <label class="check" aria-label="Pokazuj ten pulpit">
        <input type="checkbox" ${it.on ? "checked" : ""}>
        <span class="box">${CHECK_SVG}</span>
      </label>`;
    li.querySelector(".item-name").textContent = p.name;
    li.querySelector(".item-desc").textContent = p.desc;
    li.querySelector(".item-body").addEventListener("click", () => openPulpit(it.id));
    li.querySelector("input").addEventListener("change", (e) => {
      it.on = e.target.checked;
      li.classList.toggle("off", !it.on);
      save();
    });
    ul.appendChild(li);
  }
}

function setupSortable() {
  state.sortable = Sortable.create($("pulpit-list"), {
    handle: ".handle",
    animation: 160,
    ghostClass: "sortable-ghost",
    chosenClass: "sortable-chosen",
    onEnd: () => {
      const order = [...$("pulpit-list").children].map((li) => li.dataset.id);
      state.items.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
      save();
    },
  });
}

// Nazwa pulpitu ze stanu ekranu ("ZEGAR", "KOD QR"...) -> nazwa w aplikacji małymi literami
const SCREEN_NAMES = { "ZEGAR": "zegar", "WYNIK": "wynik meczu", "ZDJĘCIE": "zdjęcie", "KOD QR": "kod QR", "POGODA": "pogodę", "ODLICZANIE": "odliczanie", "EFEKTY": "efekty", "SPOTIFY": "Spotify" };

function renderHeader() {
  const d = state.device ? state.devices[state.device] : null;
  $("dev-name").textContent = state.device ? deviceName(state.device) : "Wybierz ekran w ustawieniach";
  $("dev-dot").classList.toggle("on", !!(d && d.online && state.connected));
  // co jest teraz na drugim ekranie (tym, którym ten telefon nie steruje)
  const others = [...new Set([...Object.keys(KNOWN), ...Object.keys(state.devices)])].filter((id) => id !== state.device);
  const parts = others.map((id) => {
    const o = state.devices[id];
    const name = others.length > 1 ? deviceName(id) : "Drugi ekran";
    if (!o) return state.connected ? `${name}: brak danych` : "";
    if (!o.online) return `${name}: odłączony`;
    if (o.screen_off) return `${name}: wyłączony`;
    if (o.dim_phase === "night" && o.pulpit === "ZEGAR") return `${name} pokazuje zegar (tryb nocny)`;
    return `${name} pokazuje ${SCREEN_NAMES[o.pulpit] || (o.pulpit || "?").toLowerCase()}`;
  }).filter(Boolean);
  $("other-info").textContent = parts.join(" · ");
}

function renderConn() {
  $("conn-dot").classList.toggle("on", state.connected);
  $("conn-text").textContent = state.connected ? "Połączono z serwerem" : "Łączenie z serwerem…";
  $("offline-note").classList.toggle("hidden", state.connected);
  renderHeader();
}

function renderDevices() {
  const ul = $("device-list");
  ul.innerHTML = "";
  const ids = new Set([...Object.keys(KNOWN), ...Object.keys(state.devices)]);
  for (const id of ids) {
    const d = state.devices[id];
    const li = document.createElement("li");
    li.className = "item device" + (id === state.device ? " selected" : "");
    li.innerHTML = `<span class="radio"></span>
      <div class="item-body"><div class="item-name"></div><div class="item-desc"></div></div>
      <span class="dot"></span>`;
    li.querySelector(".item-name").textContent = deviceName(id);
    const td = document.createElement("span");  // kolor aplikacji tego ekranu
    td.className = "theme-dot";
    td.style.background = themeOf(id);
    li.querySelector(".item-name").prepend(td);
    li.querySelector(".item-desc").textContent = d && d.online
      ? `Online · wersja ${d.version || "?"}${d.temp_board ? ` · ${d.temp_board.toFixed(1)} °C` : ""}`
      : "Offline";
    li.querySelector(".dot").classList.toggle("on", !!(d && d.online));
    const up0 = updating[id];
    // ekran wrócił z inną wersją niż przed aktualizacją (może być nowsza niż na przycisku - pobiera najnowszą)
    if (up0 && d && d.version && d.version !== up0.from) {
      delete updating[id];
      toast(`${deviceName(id)}: zaktualizowano do ${d.version} ✓`);
    } else if (up0 && Date.now() - up0.at > UPD_TIMEOUT) {
      delete updating[id];  // nie udało się - przycisk wraca
      toast(`${deviceName(id)}: aktualizacja się nie udała`);
    }
    if (updating[id]) {
      const w = document.createElement("div");
      w.className = "upd-busy";
      w.innerHTML = '<span class="upd-spin"></span>';
      w.append("Aktualizuję… nie odłączaj");
      li.querySelector(".item-body").appendChild(w);
    } else if (d && d.online && d.ota_auto === false && d.ota_avail) {  // ten ekran aktualizuje się tylko przyciskiem
      const up = document.createElement("button");
      up.type = "button";
      up.className = "upd-btn";
      up.textContent = `Aktualizuj do ${d.ota_avail}`;
      up.addEventListener("click", (e) => { e.stopPropagation(); updateOne(id, d.ota_avail); });
      li.querySelector(".item-body").appendChild(up);
    }
    li.addEventListener("click", () => { selectDevice(id); toast(`Sterujesz: ${deviceName(id)}`); });
    ul.appendChild(li);
  }
  renderWifi();
}

// ---------- sieci Wi-Fi ekranu (do 5; hasła idą tylko do ekranu) ----------

function renderWifi() {
  const ul = $("wifi-list");
  const d = state.device ? state.devices[state.device] : null;
  ul.innerHTML = "";
  if (!d) return;
  if (!Array.isArray(d.wifi_list)) {
    const li = document.createElement("li");
    li.textContent = "Ten ekran ma starszy program – zaktualizuj go";
    ul.appendChild(li);
    return;
  }
  for (const ssid of d.wifi_list) {
    const li = document.createElement("li");
    const name = document.createElement("span");
    name.className = "w-name";
    name.textContent = ssid;
    li.appendChild(name);
    if (ssid === d.wifi_ssid) {
      const on = document.createElement("span");
      on.className = "w-on";
      on.textContent = "połączony";
      li.appendChild(on);
    } else {
      const del = document.createElement("button");
      del.type = "button";
      del.textContent = "Usuń";
      del.addEventListener("click", () => {
        if (!confirm(`Usunąć sieć „${ssid}” z ekranu ${deviceName(state.device)}?`)) return;
        sendCmd({ cmd: "wifi_remove", ssid }, "Sieć usunięta ✓");
      });
      li.appendChild(del);
    }
    ul.appendChild(li);
  }
  if (d.wifi_list.length >= 5) {
    const li = document.createElement("li");
    li.className = "row-desc";
    li.textContent = "Lista pełna (5) – nowa zastąpi najstarszą.";
    ul.appendChild(li);
  }
}

function addWifi(all) {
  const ssid = $("wifi-ssid").value.trim();
  const pass = $("wifi-pass").value;
  if (!ssid) { toast("Wpisz nazwę sieci"); return; }
  if (pass && pass.length < 8) { toast("Hasło Wi-Fi ma zwykle co najmniej 8 znaków"); return; }
  const cmd = { cmd: "wifi_add", ssid, pass };
  if (all) cmdAll(cmd, `Sieć „${ssid}” dodana do wszystkich ekranów ✓`);
  else sendCmd(cmd, `Sieć „${ssid}” dodana ✓`);
  $("wifi-ssid").value = "";
  $("wifi-pass").value = "";
}

// ---------- ręczna aktualizacja ekranu (ekrany z ota_auto = false) ----------

// Ekrany z ręcznymi aktualizacjami: przy wejściu w Ustawienia niech od razu sprawdzą nową wersję
// (bez instalacji - ponowne "ota_auto: false" budzi samo sprawdzenie), żeby przycisk nie czekał 30 minut.
let askedUpdatesAt = 0;
function askManualUpdates() {
  if (!state.client || !state.connected || Date.now() - askedUpdatesAt < 60000) return;
  askedUpdatesAt = Date.now();
  for (const [id, d] of Object.entries(state.devices)) {
    if (d && d.online && d.ota_auto === false) state.client.publish(`pm/dev/${id}/cmd`, JSON.stringify({ cmd: "ota_auto", on: false }), { qos: 1 });
  }
}

const updating = {};  // id -> { ver, at }: trwa aktualizacja (zamiast przycisku napis)
const UPD_TIMEOUT = 5 * 60 * 1000;
function updateOne(id, ver) {
  if (!state.client || !state.connected) { toast("Brak połączenia z serwerem"); return; }
  if (!confirm(`Zaktualizować ${deviceName(id)} do ${ver}?\nNie odłączaj ekranu przez 2 minuty.`)) return;
  updating[id] = { ver, from: (state.devices[id] || {}).version, at: Date.now() };
  renderDevices();
  state.client.publish(`pm/dev/${id}/cmd`, JSON.stringify({ cmd: "ota_check" }), { qos: 1 }, (err) => {
    if (!err) return;
    delete updating[id];
    renderDevices();
    toast("Nie udało się wysłać");
  });
  setTimeout(renderDevices, UPD_TIMEOUT + 1000);  // gdyby ekran nie wrócił - przycisk wraca
}


// ---------- harmonogram jasności ----------

const TL_LEVELS = [1, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
const tl = { open: false, dirty: false, points: [] };
const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

const hhmm = (t) => `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
const tlLabel = (p) => (p.night ? "Tryb nocny" : `${p.v}%`);
const tlColor = (p) => (p.night ? "#1d2a55" : `hsl(45, 100%, ${Math.round(22 + p.v * 0.43)}%)`);

function tlSorted() {
  return [...tl.points].sort((a, b) => a.t - b.t);
}

// Co obowiązuje o danej minucie doby
function tlAt(points, minute) {
  if (!points.length) return null;
  let cur = points[points.length - 1];
  for (const p of points) if (p.t <= minute) cur = p;
  return cur;
}

function renderScheduleSummary() {
  const pts = state.timelines[state.device] || [];
  $("schedule-summary").textContent = pts.length
    ? `${pts.length} ${pts.length === 1 ? "zmiana" : pts.length < 5 ? "zmiany" : "zmian"} jasności w ciągu doby`
    : "Automatyczna (wg słońca)";
}

function renderTimeline() {
  const box = $("timeline");
  box.innerHTML = "";
  const pts = tlSorted();
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  if (!pts.length) {
    $("timeline-now").textContent = "Jasność automatyczna";
  } else {
    // odcinki: [0, pierwszy) = ostatni punkt z poprzedniej doby, dalej od punktu do punktu
    const segs = [];
    if (pts[0].t > 0) segs.push({ from: 0, to: pts[0].t, p: pts[pts.length - 1] });
    pts.forEach((p, i) => segs.push({ from: p.t, to: i + 1 < pts.length ? pts[i + 1].t : 1440, p }));
    for (const s of segs) {
      if (s.to <= s.from) continue;
      const d = document.createElement("div");
      d.className = "seg" + (s.p.night ? " night" : "");
      d.style.left = `${(s.from / 1440) * 100}%`;
      d.style.width = `${((s.to - s.from) / 1440) * 100}%`;
      if (!s.p.night) d.style.background = tlColor(s.p);
      if (s.to - s.from >= 120) d.textContent = s.p.night ? "☾" : `${s.p.v}%`;
      box.appendChild(d);
    }
    $("timeline-now").textContent = `Teraz (${hhmm(nowMin)}): ${tlLabel(tlAt(pts, nowMin))}`;
  }
  const m = document.createElement("div");
  m.className = "now";
  m.style.left = `calc(${(nowMin / 1440) * 100}% - 1px)`;
  box.appendChild(m);
}

function renderTlList() {
  const ul = $("tl-list");
  ul.innerHTML = "";
  const pts = tlSorted();
  $("tl-empty").classList.toggle("hidden", pts.length > 0);
  for (const p of pts) {
    const li = document.createElement("li");
    li.className = "item tl-row";
    const opts = [`<option value="night"${p.night ? " selected" : ""}>☾ Tryb nocny</option>`]
      .concat(TL_LEVELS.map((v) => `<option value="${v}"${!p.night && p.v === v ? " selected" : ""}>Jasność ${v}%</option>`));
    if (!p.night && !TL_LEVELS.includes(p.v)) opts.push(`<option value="${p.v}" selected>Jasność ${p.v}%</option>`);
    li.innerHTML = `<span class="tl-swatch"></span>
      <input type="time" step="300" value="${hhmm(p.t)}" aria-label="Od godziny">
      <select aria-label="Jasność">${opts.join("")}</select>
      <button class="tl-del" aria-label="Usuń">✕</button>`;
    li.querySelector(".tl-swatch").style.background = tlColor(p);
    li._point = p;
    if (tl.flash === p) {
      li.classList.add("flash");
      tl.flash = null;
    }
    const inp = li.querySelector("input");
    // Godzina zmienia się od razu (oś czasu też), a lista układa się chronologicznie po zakończeniu
    // wybierania godziny - przestawianie wierszy w trakcie zamykałoby iPhone'owi kółko wyboru.
    const applyTime = () => {
      if (!inp.value) return;
      const [h, mi] = inp.value.split(":").map(Number);
      const t = h * 60 + mi;
      if (t === p.t) return;
      if (tl.points.some((o) => o !== p && o.t === t)) { toast("O tej godzinie jest już zmiana"); inp.value = hhmm(p.t); return; }
      p.t = t;
      tl.dirty = true;
      renderTimeline();
    };
    const resort = () => {
      applyTime();
      const order = tlSorted();
      const shown = [...ul.children].map((row) => row._point);
      if (order.some((o, i) => o !== shown[i])) {
        tl.flash = p;  // wiersz, który się przesunął, mignie
        renderTlList();
      }
    };
    // Godzina liczy się dopiero po zatwierdzeniu wyboru:
    //  iPhone - kółko zgłasza każdą zmianę, więc czekamy aż zamkniesz kółko ("Gotowe" / dotknięcie obok);
    //  Android i komputer - okienko wyboru zgłasza zmianę dopiero po "OK".
    if (!IS_IOS) inp.addEventListener("change", resort);
    inp.addEventListener("blur", resort);
    li.querySelector("select").addEventListener("change", (e) => {
      if (e.target.value === "night") { p.night = true; delete p.v; } else { p.night = false; p.v = Number(e.target.value); }
      tl.dirty = true;
      renderSchedule();
    });
    li.querySelector(".tl-del").addEventListener("click", () => {
      tl.points = tl.points.filter((o) => o !== p);
      tl.dirty = true;
      renderSchedule();
    });
    ul.appendChild(li);
  }
}

function renderSchedule() {
  renderTimeline();
  renderTlList();
}

function loadSchedule() {
  tl.points = (state.timelines[state.device] || []).map((p) => (p.night ? { t: p.t, night: true } : { t: p.t, night: false, v: p.v }));
  tl.dirty = false;
  renderSchedule();
}

function openSchedule() {
  if (!state.device) { toast("Najpierw wybierz ekran"); return; }
  $("schedule-sub").textContent = deviceName(state.device);
  tl.open = true;
  loadSchedule();
  history.pushState({ schedule: true }, "");
  show("view-schedule");
}

// ---------- alerty (wspólne: pm/shared/alerts, retained) ----------
// Ustawienia → Alerty: ogólne i próbny alert. Kanały YouTube i drużyny: kategoria "Alerty" na stronie głównej.
const ALERT_TEST = { c: ["#ff0000", "#0040ff"], snd: "gwizdek", p: "", text: "Start meczu Polska - Japonia" };
const ALERT_SOUNDS = [["gwizdek", "Gwizdek"], ["dzwonek", "Dzwonek"], ["pip", "Pip"], ["podwojny", "Podwójny pip"],
  ["melodia", "Melodia"], ["moneta", "Moneta"], ["harfa", "Harfa"], ["fanfara", "Fanfara"], ["kukulka", "Kukułka"],
  ["ptaszek", "Ptaszek"], ["telefon", "Telefon"], ["laser", "Laser"], ["syrena", "Syrena"], ["alarm", "Alarm"], ["brak", "Bez dźwięku"]];
const ALERT_FX = [["pasy", "Pasy"], ["waz", "Wąż"], ["miganie", "Miganie"], ["puls", "Pulsowanie"], ["iskry", "Iskry"], ["tecza", "Tęcza"]];
const ALERT_PULPITS = [["", "Nic"], ["zegar", "Zegar"], ["wynik", "Wynik"], ["pogoda", "Pogoda"],
  ["odliczanie", "Odliczanie"], ["zdjecie", "Zdjęcie"]];
let alertsCfg = null, alertsOpen = false, alertsTimer = null;

// domyślne kolory/dźwięki (takie same jak w programie ekranu)
const ALERT_DEFAULTS = {
  proba: { c: ALERT_TEST.c, snd: ALERT_TEST.snd, p: ALERT_TEST.p },
  odliczanie: { c: ["#ffd000", "#a040ff"], snd: "melodia", p: "odliczanie" },
  mecz: { c: ["#ff0000", "#0040ff"], snd: "gwizdek", p: "wynik" },
  youtube: { c: ["#ff0000", "#ffffff"], snd: "dzwonek", p: "", dur: 30 },
  wyslane: { c: ["#ffffff", "#ffffff"], snd: "moneta", p: "" },  // sam dźwięk: zdjęcie, rysunek, napis na zegarze
};

// Zachowuje wszystkie rodzaje z serwera (każda zakładka zmienia tylko swój)
function normAlerts(d) {
  d = d && typeof d === "object" ? d : {};
  const src = d.types && typeof d.types === "object" ? d.types : {};
  const types = {};
  for (const id of new Set([...Object.keys(ALERT_DEFAULTS), ...Object.keys(src)])) {
    const x = src[id] || {}, def = ALERT_DEFAULTS[id] || ALERT_DEFAULTS.proba;
    types[id] = {
      c: Array.isArray(x.c) && x.c.length === 2 ? x.c.slice() : def.c.slice(),
      snd: typeof x.snd === "string" ? x.snd : def.snd,
      p: typeof x.p === "string" ? x.p : def.p,
      fx: typeof x.fx === "string" ? x.fx : "pasy",
    };
    if (Number.isFinite(x.dur)) types[id].dur = x.dur;  // własny czas napisu (0 = do zamknięcia)
    else if (def.dur !== undefined) types[id].dur = def.dur;
  }
  return { vol: Number.isFinite(d.vol) ? d.vol : 50, dur: Number.isFinite(d.dur) ? d.dur : 10, types };
}

function alertType(id) {
  if (!alertsCfg) alertsCfg = normAlerts(null);
  if (!alertsCfg.types[id]) alertsCfg.types[id] = normAlerts({ types: { [id]: {} } }).types[id];
  return alertsCfg.types[id];
}

// ---------- podgląd efektu ramki (ten sam wzór co na ekranie: fx_color w alerts.c) ----------
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function fxColor(fx, c, p, x, y, t) {
  const a = c[0], b = c[1];
  switch (fx) {
    case "waz": return ((p - t * 4) & 127) >= 80 ? a : b;
    case "miganie": return (Math.floor(t / 6) & 1) ? b : a;
    case "puls": {
      const k = (t * 16) & 511, m = (k < 256 ? k : 512 - k) / 256;
      return a.map((v, i) => v + (b[i] - v) * m);
    }
    case "iskry": {
      let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(t >> 1, 2246822519)) >>> 0;
      h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
      return ((h >>> 16) & 7) < 2 ? a : b.map((v) => v * 80 / 256);
    }
    case "tecza": {
      const r = ((p - t * 6) & 255) * 6, f = r & 255;
      return [[255, f, 0], [255 - f, 255, 0], [0, 255, f], [0, 255 - f, 255], [f, 0, 255], [255, 0, 255 - f]][r >> 8];
    }
    default: return (Math.floor((x + y + t) / 4) & 1) ? a : b;
  }
}

// cv._look = obiekt z polami c i fx (czytany na bieżąco); ring = ramka dookoła, inaczej sam pasek
function fxPaint(cv, t) {
  const ctx = cv.getContext("2d"), w = cv.width, h = cv.height, img = ctx.createImageData(w, h);
  const c = cv._look.c.map(hexRgb), ring = cv._ring, len = 2 * (w + h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (ring && x && y && x < w - 1 && y < h - 1) continue;
    const p = !ring ? x * 2 : Math.floor((y === 0 ? x : x === w - 1 ? w + y : y === h - 1 ? 2 * w + h - 1 - x : len - 1 - y) * 256 / len);
    const o = (y * w + x) * 4;
    img.data.set(fxColor(cv._look.fx, c, p, x, y, t), o);
    img.data[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}
let fxT = 0;
setInterval(() => {  // co 90 ms, jak na ekranie; tylko widoczne podglądy
  if (document.hidden) return;
  fxT++;
  for (const cv of document.querySelectorAll("canvas.fx-cv")) if (cv._look && cv.offsetParent) fxPaint(cv, fxT);
}, 90);

// pasek podglądu + dwa kolory (zmiana zapisuje się sama)
function alertColorsEls(cfg, save = saveAlerts) {
  const prev = document.createElement("canvas");
  prev.className = "al-preview fx-cv";
  prev.width = 64; prev.height = 2;
  prev._look = cfg;
  const paint = () => fxPaint(prev, fxT);
  paint();
  const colors = document.createElement("div");
  colors.className = "al-colors";
  cfg.c.forEach((c, i) => {
    const lab = document.createElement("label");
    lab.className = "al-color";
    lab.textContent = `Kolor ${i + 1} `;
    const inp = document.createElement("input");
    inp.type = "color";
    inp.value = c;
    inp.addEventListener("input", () => { cfg.c[i] = inp.value; paint(); save(); });
    lab.appendChild(inp);
    colors.appendChild(lab);
  });
  return [prev, colors];
}

// ---------- podgląd dźwięku na telefonie (te same tony, które gra ekran - alerts.c) ----------
const SOUND_SEQ = {
  pip: [[1000, 160]],
  podwojny: [[1200, 120], [0, 90], [1200, 120]],
  dzwonek: [[880, 350, 0, 1], [660, 600, 0, 1]],
  melodia: [[523, 120], [659, 120], [784, 120], [1047, 300, 0, 1]],
  gwizdek: [[2800, 180, 28], [0, 120], [2800, 180, 28], [0, 120], [2800, 550, 28]],
  alarm: [[900, 150], [700, 150], [900, 150], [700, 150], [900, 150], [700, 150], [900, 150], [700, 150]],
  moneta: [[988, 90], [1319, 420, 0, 1]],
  harfa: [[523, 90, 0, 1], [659, 90, 0, 1], [784, 90, 0, 1], [1047, 90, 0, 1], [1319, 90, 0, 1], [1568, 450, 0, 1]],
  fanfara: [[784, 110], [0, 30], [784, 110], [0, 30], [784, 110], [0, 30], [1047, 260], [880, 130], [1047, 500, 0, 1]],
  kukulka: [[784, 250], [659, 400, 0, 1], [0, 200], [784, 250], [659, 400, 0, 1]],
  ptaszek: [[2600, 70], [3100, 70], [2600, 70], [3100, 70], [0, 120], [2900, 60], [3400, 60], [2900, 60], [3400, 160, 0, 1]],
  telefon: [[1400, 450, 22], [0, 250], [1400, 450, 22]],
  laser: [2400, 2000, 1650, 1350, 1100, 900, 700, 500, 0, 2400, 2000, 1650, 1350, 1100, 900, 700, 500].map((f) => [f, f ? 35 : 60]),
  syrena: [600, 700, 800, 900, 1000, 900, 800, 700, 600, 700, 800, 900, 1000, 900, 800, 700].map((f) => [f, 70]),
};
let previewAudio = null, previewUrl = null;

// Tony liczymy tak jak ekran, zapisujemy jako zwykły plik WAV i odtwarzamy elementem <audio>.
// (Web Audio na iPhonie bywa wyciszony przez system - zwykły odtwarzacz gra jak muzyka.)
function playAlertSound(name) {
  const seq = SOUND_SEQ[name];
  if (!seq) { if (name === "brak") toast("Bez dźwięku"); return; }
  const volPct = alertsCfg ? alertsCfg.vol : 50;
  if (!volPct) { toast("Głośność powiadomień jest na 0 (Ustawienia)"); return; }
  try {
    const sr = 22050;
    const total = seq.reduce((n, [, ms]) => n + Math.round(sr * ms / 1000), 0) + Math.round(sr * 0.05);
    const buf = new ArrayBuffer(44 + total * 2);
    const v = new DataView(buf);
    const str = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
    str(0, "RIFF"); v.setUint32(4, 36 + total * 2, true); str(8, "WAVE");
    str(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    str(36, "data"); v.setUint32(40, total * 2, true);
    const amp = 0.85 * Math.max(volPct, 20) / 100;  // przy bardzo cichym ustawieniu i tak słychać podgląd
    let pos = 0;
    for (const [f, ms, trill, decay] of seq) {
      const n = Math.round(sr * ms / 1000), fade = Math.round(sr * 0.006);
      for (let i = 0; i < n; i++) {
        let x = 0;
        if (f) {
          const t = i / sr;
          let env = 1;
          if (i < fade) env = i / fade;
          if (n - i < fade) env = (n - i) / fade;
          if (decay) env *= Math.exp(-4 * i / n);
          if (trill) env *= 0.55 + 0.45 * Math.sin(2 * Math.PI * trill * t);
          x = Math.sin(2 * Math.PI * f * t) * env * amp;
        }
        v.setInt16(44 + (pos + i) * 2, Math.round(x * 32767), true);
      }
      pos += n;
    }
    if (previewAudio) previewAudio.pause();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
    if (!previewAudio) previewAudio = new Audio();
    previewAudio.src = previewUrl;
    const pr = previewAudio.play();
    if (pr && pr.catch) pr.catch((e) => { console.warn("audio", e); toast("Telefon nie pozwolił zagrać dźwięku"); });
  } catch (e) {
    console.warn("audio", e);
    toast("Nie udało się zagrać dźwięku");
  }
}

function fxSelect(look, onChange = () => {}, save = saveAlerts) {
  return alertSelect("Efekt", ALERT_FX, look.fx || "pasy", (v) => { look.fx = v; onChange(v); }, save);
}

function alertSelect(label, opts, val, onChange, save = saveAlerts) {
  const lab = document.createElement("label");
  lab.className = "field";
  const sp = document.createElement("span");
  sp.textContent = label;
  const sel = document.createElement("select");
  sel.className = "text-in";
  for (const [v, n] of opts) {
    const o = document.createElement("option");
    o.value = v; o.textContent = n;
    if (v === val) o.selected = true;
    sel.appendChild(o);
  }
  sel.addEventListener("change", () => {
    onChange(sel.value);
    save();
    if (opts === ALERT_SOUNDS) playAlertSound(sel.value);  // posłuchaj od razu na telefonie
  });
  if (opts === ALERT_SOUNDS) {
    const row = document.createElement("div");
    row.className = "al-sound-row";
    const play = document.createElement("button");
    play.type = "button";
    play.className = "file-btn al-play";
    play.textContent = "▶";
    play.setAttribute("aria-label", "Posłuchaj");
    play.addEventListener("click", (e) => { e.preventDefault(); playAlertSound(sel.value); });
    row.append(sel, play);
    lab.append(sp, row);
  } else {
    lab.append(sp, sel);
  }
  return lab;
}

// próbny alert; najpierw aktualne ustawienia (ta sama kolejka na serwerze)
function sendTestAlert(dev, obj) {
  clearTimeout(alertsTimer);
  if (!state.client || !state.connected) { toast("Brak połączenia z serwerem"); return; }
  state.client.publish("pm/shared/alerts", JSON.stringify(alertsCfg), { qos: 1, retain: true });
  state.client.publish(`pm/dev/${dev}/cmd`, JSON.stringify(Object.assign({ cmd: "alert" }, obj)), { qos: 1 }, (err) => toast(err ? "Nie udało się wysłać" : "Powiadomienie wysłane ✓"));
}

function saveAlerts() {
  clearTimeout(alertsTimer);
  alertsTimer = setTimeout(() => {
    if (!state.client || !state.connected) { toast("Brak połączenia z serwerem"); return; }
    // retained: ekrany dostaną ustawienia także po włączeniu
    state.client.publish("pm/shared/alerts", JSON.stringify(alertsCfg), { qos: 1, retain: true }, (err) => {
      toast(err ? "Nie udało się zapisać" : "Zapisano ✓");
    });
  }, 600);
}

function renderAlertsPending() {
  const d = state.devices[state.device] || {};
  const pend = Array.isArray(d.alerts) ? d.alerts : [];
  $("al-pending").textContent = pend.length
    ? "Na paskach: " + pend.map((x) => x.text || x.type).join(", ")
    : "";
}

// Rodzaje do wypróbowania na wybranym ekranie: [klucz, nazwa, komenda] (własny = null)
function testKinds(dev) {
  const cd = (state.countdown && state.countdown.title) || "";
  const look = (a) => ({ c: a.c, snd: a.snd, dur: a.dur, fx: a.fx || "pasy" });
  return [["", "Własny", null],
    ...ytItems(dev).map((x) => [`yt:${x.ch}`, x.n, Object.assign({ type: "youtube", text: `${x.n} wrzucił nowy film\nPrzykładowy tytuł filmu` }, look(x))]),
    ...teamCfg(dev).teams.map((t) => [`tm:${t.id}`, t.n, Object.assign({ type: "mecz", text: `GOL! ${t.n} 1:0`, pulpit: `wynik:${t.id}` }, look(teamAl(dev, t)))]),
    ["cd", "Odliczanie", { type: "odliczanie", text: cd ? `Za godzinę: ${cd}` : "Za godzinę koniec odliczania", pulpit: "odliczanie" }]];
}

const testSel = { dev: null, kind: "" };
function renderAlerts() {
  if (!alertsCfg) alertsCfg = normAlerts(null);
  const a = alertsCfg;
  $("al-vol").value = a.vol; $("al-vol-val").textContent = a.vol ? `${a.vol} %` : "wyciszone";
  if (!$("al-dur").contains(document.activeElement)) {
    const durs = YT_DUR.filter(([v]) => v !== 0 && v <= 60);
    if (!durs.some(([v]) => v === a.dur)) durs.push([a.dur, `${a.dur} s`]);
    $("al-dur").replaceChildren(alertSelect("Czas napisu", durs, a.dur, (v) => { alertsCfg.dur = +v; }));
  }
  renderAlertsPending();
  const recv = alertType("wyslane");
  if (!$("al-recv").contains(document.activeElement)) {
    $("al-recv").replaceChildren(alertSelect("Zdjęcie, rysunek", ALERT_SOUNDS, recv.snd, (v) => { alertType("wyslane").snd = v; }));
  }
  const box = $("al-types"), act = document.activeElement;
  if (box.contains(act) && (act.type === "color" || act.type === "text")) return;  // nie przerywaj pisania / wyboru koloru
  const cfg = alertType("proba"), dev = testSel.dev || state.device;
  const kinds = testKinds(dev);
  if (!kinds.some(([k]) => k === testSel.kind)) testSel.kind = "";
  box.innerHTML = "";
  const card = document.createElement("div");
  card.className = "card stack";
  card.append(
    alertSelect("Na", allDeviceIds().map((id) => [id, deviceName(id)]), dev, (v) => { testSel.dev = v; renderAlerts(); }, () => {}),
    alertSelect("Rodzaj", kinds, testSel.kind, (v) => { testSel.kind = v; renderAlerts(); }, () => {}));
  const txt = document.createElement("input");
  if (!testSel.kind) {
    txt.className = "text-in";
    txt.type = "text";
    txt.maxLength = 90;
    txt.placeholder = "Napis";
    txt.value = localStorage.getItem("pm_alert_text") || ALERT_TEST.text;
    txt.addEventListener("input", () => localStorage.setItem("pm_alert_text", txt.value));
    const [prev, colors] = alertColorsEls(cfg);
    card.append(txt, prev, colors, fxSelect(cfg),
      alertSelect("Dźwięk", ALERT_SOUNDS, cfg.snd, (v) => { cfg.snd = v; }),
      alertSelect("Potem pokaż", ALERT_PULPITS, cfg.p, (v) => { cfg.p = v; }));
  }
  const send = document.createElement("button");
  send.className = "primary";
  send.type = "button";
  send.textContent = "Wyślij";
  send.addEventListener("click", () => {
    const k = testKinds(dev).find(([id]) => id === testSel.kind);
    let obj = k && k[2];
    if (!obj) {
      const text = txt.value.trim();
      if (!text) { toast("Wpisz napis"); return; }
      obj = { type: "proba", text, pulpit: cfg.p };
    }
    sendTestAlert(dev, obj);
  });
  card.appendChild(send);
  box.appendChild(card);
}

// ---------- alerty z kanałów YouTube ----------
// Kanały osobno dla ekranu: pm/dev/<id>/yt (retained) {"items":[{ch,n,h,img,on,v,l,c,snd,fx,dur}]}.
// Limit YouTube jest wspólny dla wszystkich ekranów, więc miejsca liczymy razem.
const YT_MAX = 10;
// -n = tekst przejeżdża n razy, 0 = do zamknięcia, reszta: sekundy
const LAPS = [[-1, "1 przejazd"], [-2, "2 przejazdy"], [-3, "3 przejazdy"], [-5, "5 przejazdów"], [-10, "10 przejazdów"]];
const YT_DUR = [...LAPS, [10, "10 s"], [15, "15 s"], [30, "30 s"], [60, "1 min"], [120, "2 min"], [300, "5 min"], [0, "Do zamknięcia"]];
const yt = { open: null, rid: null, timer: 0, saveTimers: {} };

function ytItems(dev) {
  const d = state.ytBy[dev] || {};
  if (Array.isArray(d.items)) return d.items;
  if (!d.ch) return [];
  const a = alertType("youtube");  // zapis sprzed 0.5.0: jeden kanał, wygląd wspólny dla ekranów
  return [{ ch: d.ch, n: d.n || "Kanał", on: !!d.on, v: !!d.v, l: !!d.l, c: a.c.slice(), snd: a.snd, dur: Number.isFinite(a.dur) ? a.dur : 30 }];
}

function ytUsed() {
  return allDeviceIds().reduce((n, id) => n + ytItems(id).length, 0);
}

function ytSave(dev, items, now) {
  if (!state.client || !state.connected) { toast("Brak połączenia z serwerem"); renderYt(); return false; }
  state.ytBy[dev] = { items };
  clearTimeout(yt.saveTimers[dev]);
  yt.saveTimers[dev] = setTimeout(() => {
    delete yt.saveTimers[dev];
    state.client.publish(`pm/dev/${dev}/yt`, JSON.stringify(state.ytBy[dev]), { qos: 1, retain: true }, (err) => toast(err ? "Nie udało się zapisać" : "Zapisano ✓"));
  }, now ? 0 : 600);
  return true;
}

function ytSet(dev, ch, patch, now) {
  return ytSave(dev, ytItems(dev).map((x) => (x.ch === ch ? Object.assign({}, x, patch) : x)), now);
}

function toggleRow(name, checked, onChange) {
  const lab = document.createElement("label");
  lab.className = "row-toggle";
  const txt = document.createElement("span");
  const nm = document.createElement("span");
  nm.className = "row-name";
  nm.textContent = name;
  txt.appendChild(nm);
  lab.append(txt, switchEl(checked, onChange));
  return lab;
}

// Tapnięcie w dowolne miejsce przełącznika go przełącza (Safari potrafi zmniejszyć niewidoczne pole dotyku).
// W wierszach będących etykietą (label) robi to już sama przeglądarka.
document.addEventListener("click", (e) => {
  const sw = e.target.closest && e.target.closest(".switch");
  if (sw && e.target.tagName !== "INPUT" && !sw.closest("label")) sw.querySelector("input").click();
});

function switchEl(checked, onChange) {
  const sw = document.createElement("span");
  sw.className = "switch";
  const inp = document.createElement("input");
  inp.type = "checkbox";
  inp.checked = checked;
  const sl = document.createElement("span");
  sl.className = "slider";
  sw.append(inp, sl);
  inp.addEventListener("change", () => onChange(inp.checked));
  return sw;
}

function ytAvatar(x) {
  const ok = /^https:\/\/[\w.-]+\.(ggpht|googleusercontent)\.com\//.test(x.img || "");
  const el = document.createElement(ok ? "img" : "span");
  el.className = "yt-ava";
  if (ok) { el.src = x.img; el.alt = ""; el.referrerPolicy = "no-referrer"; } else el.textContent = (x.n || "?").trim().charAt(0).toUpperCase();
  return el;
}

function ytSettings(dev, x) {
  const box = document.createElement("div");
  box.className = "stack yt-more";
  const look = { c: x.c.slice(), fx: x.fx };
  const [prev, colors] = alertColorsEls(look, () => ytSet(dev, x.ch, { c: look.c.slice() }));
  const del = document.createElement("button");
  del.className = "danger";
  del.type = "button";
  del.textContent = "Usuń kanał";
  del.addEventListener("click", () => {
    if (ytSave(dev, ytItems(dev).filter((i) => i.ch !== x.ch), true)) { yt.open = null; renderYt(); }
  });
  box.append(
    toggleRow("Nowe filmy", x.v, (v) => ytSet(dev, x.ch, { v }, true)),
    toggleRow("Transmisje na żywo", x.l, (l) => ytSet(dev, x.ch, { l }, true)),
    prev, colors,
    fxSelect(look, (fx) => ytSet(dev, x.ch, { fx }, true), () => {}),
    alertSelect("Dźwięk", ALERT_SOUNDS, x.snd, (snd) => ytSet(dev, x.ch, { snd }, true), () => {}),
    alertSelect("Czas napisu", YT_DUR, x.dur, (v) => ytSet(dev, x.ch, { dur: +v }, true), () => {}),
    del);
  return box;
}

function renderYt() {
  const used = ytUsed(), dev = state.device;
  $("yt-count").textContent = `${used}/${YT_MAX}`;
  $("yt-dev").textContent = dev ? deviceName(dev) : "";
  $("yt-q").disabled = $("yt-find").disabled = used >= YT_MAX;
  $("yt-q").placeholder = used >= YT_MAX ? "Wszystkie miejsca zajęte" : "Nazwa kanału";
  const box = $("yt-box"), act = document.activeElement;
  // nie przerywaj wyboru koloru / z listy
  if (box.contains(act) && (act.type === "color" || act.tagName === "SELECT")) return;
  box.innerHTML = "";
  const items = dev ? ytItems(dev) : [];
  box.classList.toggle("hidden", !items.length);
  for (const x of items) {
    box.appendChild(alertCard(ytAvatar(x), x.n, !!x.on, yt.open === x.ch,
      () => { yt.open = yt.open === x.ch ? null : x.ch; renderYt(); },
      (on) => ytSet(dev, x.ch, { on }, true),
      () => ytSettings(dev, x)));
  }
}

// wiersz z obrazkiem, nazwą (rozwija ustawienia) i włącznikiem
function alertCard(pic, title, on, open, onTap, onSwitch, more) {
  const card = document.createElement("div");
  card.className = "card yt-card";
  const row = document.createElement("div");
  row.className = "yt-row";
  const name = document.createElement("button");
  name.type = "button";
  name.className = "yt-name";
  name.setAttribute("aria-expanded", open);
  const t = document.createElement("span");
  t.textContent = title;
  const arrow = document.createElement("i");
  arrow.textContent = "›";
  name.append(pic, t, arrow);
  name.addEventListener("click", onTap);
  const sw = switchEl(on, onSwitch);
  sw.querySelector("input").setAttribute("aria-label", title);
  row.append(name, sw);
  card.appendChild(row);
  if (open) card.appendChild(more());
  return card;
}

// link, @nazwa albo id kanału = dokładne trafienie; zwykły tekst = wyszukiwanie po nazwie
function ytQuery(s) {
  let m = s.match(/(?:^|youtube\.com\/channel\/)(UC[\w-]{22})(?:$|[/?#])/);
  if (m) return { id: m[1] };
  m = s.match(/(?:^|youtube\.com\/)@([^/?#\s]+)/i);
  if (m) {
    let h = m[1];
    try { h = decodeURIComponent(h); } catch (e) { /* zostaje jak jest */ }
    return { h: h.slice(0, 30) };
  }
  return { q: s.slice(0, 30) };
}

function ytFind() {
  const s = $("yt-q").value.trim();
  if (!s) { toast("Wpisz nazwę kanału"); return; }
  if (ytUsed() >= YT_MAX) { toast("Wszystkie miejsca zajęte"); return; }
  if (!state.client || !state.connected) { toast("Brak połączenia z serwerem"); return; }
  // szuka ekran (tylko on ma klucz YouTube) - wybrany albo inny, który jest włączony
  const ready = (id) => { const d = state.devices[id]; return d && d.online && d.yt && d.yt.key; };
  const via = ready(state.device) ? state.device : allDeviceIds().find(ready);
  if (!via) { toast("Żaden ekran nie jest teraz połączony"); return; }
  $("yt-q").blur();
  yt.rid = Math.random().toString(36).slice(2, 10);
  ytResults(null, "Szukam…");
  clearTimeout(yt.timer);
  yt.timer = setTimeout(() => { yt.rid = null; ytResults(null, "Ekran nie odpowiedział. Spróbuj ponownie."); }, 25000);
  state.client.publish(`pm/dev/${via}/cmd`, JSON.stringify(Object.assign({ cmd: "yt_find", rid: yt.rid }, ytQuery(s))), { qos: 1 });
}

function ytFound(d) {
  if (!yt.rid || d.rid !== yt.rid) return;  // odpowiedź dla innego telefonu
  clearTimeout(yt.timer);
  yt.rid = null;
  const items = Array.isArray(d.items) ? d.items : [];
  ytResults(items, d.err === "limit" ? "Limit wyszukiwań na dziś. Wklej link do kanału." : d.err ? "Nie udało się wyszukać" : items.length ? "" : "Nie znaleziono kanału");
}

function ytSubs(n) {
  n = +n;
  if (!Number.isFinite(n)) return "";
  return n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(".", ",")} mln` : n >= 1e3 ? `${Math.round(n / 1e3)} tys.` : String(n);
}

function ytResults(items, note) {
  const box = $("yt-res");
  box.innerHTML = "";
  if (note) {
    const p = document.createElement("p");
    p.className = "row-desc";
    p.textContent = note;
    box.appendChild(p);
  }
  for (const r of items || []) {
    const row = document.createElement("div");
    row.className = "yt-row";
    const t = document.createElement("span");
    t.className = "yt-found";
    const n = document.createElement("b"), s = document.createElement("small");
    n.textContent = r.n;
    s.textContent = [r.h, ytSubs(r.subs)].filter(Boolean).join(" · ");
    t.append(n, s);
    const add = document.createElement("button");
    add.type = "button";
    add.className = "file-btn yt-add";
    add.textContent = "Dodaj";
    add.addEventListener("click", () => ytAdd(r));
    row.append(ytAvatar(r), t, add);
    box.appendChild(row);
  }
}

function ytAdd(r) {
  const dev = state.device;
  if (!dev) { toast("Najpierw wybierz ekran"); return; }
  const items = ytItems(dev);
  if (items.some((x) => x.ch === r.ch)) { toast("Ten kanał już jest na liście"); return; }
  if (ytUsed() >= YT_MAX) { toast("Wszystkie miejsca zajęte"); return; }
  const x = { ch: r.ch, n: String(r.n).slice(0, 60), on: true, v: true, l: true, c: ["#ff0000", "#ffffff"], snd: "dzwonek", dur: 30 };
  if (r.img) x.img = r.img;
  if (!ytSave(dev, items.concat(x), true)) return;
  yt.open = x.ch;
  $("yt-q").value = "";
  ytResults(null, "");
  renderYt();
}

// ---------- alerty drużyn (osobno dla drużyny: pole "al" w pm/dev/<id>/teams) ----------
const tm = { open: null, saveTimers: {} };

function teamCfg(dev) {
  const t = state.teamsBy[dev] || {};
  return { teams: Array.isArray(t.teams) ? t.teams : [], al: t.al || {} };
}

// ustawienia drużyny; czego nie zapisano - ze wspólnych ustawień sprzed 0.6.0
function teamAl(dev, t) {
  const g = teamCfg(dev).al, a = alertType("mecz");
  return Object.assign({ on: true, start: g.start !== false, goal: g.goal !== false, end: g.end !== false,
    c: a.c.slice(), snd: a.snd, fx: a.fx || "pasy", dur: Number.isFinite(a.dur) ? a.dur : alertsCfg.dur }, t.al || {});
}

function teamSet(dev, id, patch, now) {
  if (!state.client || !state.connected) { toast("Brak połączenia z serwerem"); renderTeams(); return; }
  const c = teamCfg(dev);
  state.teamsBy[dev] = { teams: c.teams.map((t) => (t.id === id ? Object.assign({}, t, { al: Object.assign(teamAl(dev, t), patch) }) : t)), al: c.al };
  clearTimeout(tm.saveTimers[dev]);
  tm.saveTimers[dev] = setTimeout(() => {
    delete tm.saveTimers[dev];
    state.client.publish(`pm/dev/${dev}/teams`, JSON.stringify(state.teamsBy[dev]), { qos: 1, retain: true }, (err) => toast(err ? "Nie udało się zapisać" : "Zapisano ✓"));
  }, now ? 0 : 600);
}

function teamSettings(dev, t) {
  const box = document.createElement("div");
  box.className = "stack yt-more";
  const al = teamAl(dev, t), look = { c: al.c.slice(), fx: al.fx };
  const [prev, colors] = alertColorsEls(look, () => teamSet(dev, t.id, { c: look.c.slice() }));
  const durs = YT_DUR.some(([v]) => v === al.dur) ? YT_DUR : [...YT_DUR, [al.dur, `${al.dur} s`]];
  box.append(
    ...[["start", "Start meczu"], ["goal", "Gol"], ["end", "Koniec meczu"]].map(([k, name]) => toggleRow(name, al[k], (v) => teamSet(dev, t.id, { [k]: v }, true))),
    prev, colors,
    fxSelect(look, (fx) => teamSet(dev, t.id, { fx }, true), () => {}),
    alertSelect("Dźwięk", ALERT_SOUNDS, al.snd, (snd) => teamSet(dev, t.id, { snd }, true), () => {}),
    alertSelect("Czas napisu", durs, al.dur, (v) => teamSet(dev, t.id, { dur: +v }, true), () => {}));
  return box;
}

function renderTeams() {
  const dev = state.device, box = $("tm-box"), act = document.activeElement;
  const teams = dev ? teamCfg(dev).teams : [];
  $("tm-count").textContent = `${teams.length}/6`;
  $("tm-dev").textContent = dev ? deviceName(dev) : "";
  if (box.contains(act) && (act.type === "color" || act.tagName === "SELECT")) return;
  box.innerHTML = "";
  box.classList.toggle("hidden", !teams.length);
  for (const t of teams) {
    const img = document.createElement(t.lg ? "img" : "span");
    img.className = t.lg ? "fav-logo" : "yt-ava";
    if (t.lg) { img.src = logoUrl(t); img.alt = ""; } else img.textContent = t.n.charAt(0);
    box.appendChild(alertCard(img, t.n, teamAl(dev, t).on, tm.open === t.id,
      () => { tm.open = tm.open === t.id ? null : t.id; renderTeams(); },
      (on) => teamSet(dev, t.id, { on }, true),
      () => teamSettings(dev, t)));
  }
}

// ---------- kategoria "Alerty" na stronie głównej ----------
let cat = null;  // otwarty widok: "yt" | "teams"

function renderCats() {
  const n = state.device ? teamCfg(state.device).teams.length : 0;
  $("btn-cat-yt-desc").textContent = `${ytUsed()}/${YT_MAX}`;
  $("btn-cat-teams-desc").textContent = `${n}/6`;
  if (cat === "yt") renderYt();
  if (cat === "teams") renderTeams();
}

function openCat(name) {
  if (!state.device) { toast("Najpierw wybierz ekran"); return; }
  cat = name;
  yt.open = tm.open = null;
  if (name === "yt") ytResults(null, "");
  else { $("tm-add-slot").appendChild($("fav-add")); fillWynik(); }  // ten sam wybór drużyny co w pulpicie "Wynik"
  renderCats();
  history.pushState({ cat: name }, "");
  show(`view-${name}`);
}

function closeCat() {
  cat = null;
  $("fav-add-home").appendChild($("fav-add"));
  show(state.openId ? "view-pulpit" : "view-main");
}

function openAlerts() {
  alertsOpen = true;
  testSel.dev = state.device;
  renderAlerts();
  history.pushState({ alerts: true }, "");
  show("view-alerts");
}

function closeAlerts() {
  alertsOpen = false;
  show("view-settings");
}

function closeSchedule() {
  tl.open = false;
  show("view-settings");
}

function addTlPoint() {
  const pts = tlSorted();
  let t = pts.length ? (pts[pts.length - 1].t + 60) % 1440 : 6 * 60;
  while (tl.points.some((p) => p.t === t)) t = (t + 60) % 1440;
  const np = { t, night: false, v: 100 };
  tl.points.push(np);
  tl.flash = np;  // nowa pozycja mignie na swoim miejscu na liście
  tl.dirty = true;
  renderSchedule();
}

function publishSchedule(ids, points, okText) {
  if (!state.client || !state.connected) { toast("Brak połączenia z serwerem"); return; }
  const msg = JSON.stringify({ points: points.map((p) => (p.night ? { t: p.t, night: true } : { t: p.t, v: p.v })) });
  let left = ids.length, failed = 0;
  for (const id of ids) {
    // retained: ekran dostanie harmonogram także po włączeniu
    state.client.publish(`pm/dev/${id}/timeline`, msg, { qos: 1, retain: true }, (err) => {
      if (err) failed++;
      if (--left === 0) {
        if (!failed) tl.dirty = false;
        toast(failed ? "Nie udało się zapisać" : okText);
      }
    });
  }
}

function allDeviceIds() {
  return [...new Set([...Object.keys(KNOWN), ...Object.keys(state.devices)])];
}

// ---------- opcje jednego pulpitu ----------

function sendCmd(obj, okText) {
  if (!state.client || !state.connected || !state.device) { toast("Brak połączenia z serwerem"); return; }
  state.client.publish(`pm/dev/${state.device}/cmd`, JSON.stringify(obj), { qos: 1 }, (err) => {
    toast(err ? "Nie udało się wysłać" : okText);
  });
}

// Kolor: jedno kółko - dotknięcie otwiera systemową paletę barw (jak przy ramce wiadomości)
function colorPicker(label, current, onPick, live) {
  const lab = document.createElement("label");
  lab.className = "field color-field";
  const name = document.createElement("span");
  name.textContent = label;
  const right = document.createElement("span");
  right.className = "cpick";
  const hex = document.createElement("span");
  hex.className = "cpick-hex";
  const inp = document.createElement("input");
  inp.type = "color";
  inp.value = /^#[0-9a-f]{6}$/i.test(current || "") ? current.toLowerCase() : "#ffffff";
  hex.textContent = inp.value.toUpperCase();
  inp.addEventListener("input", () => { hex.textContent = inp.value.toUpperCase(); if (live) live(inp.value.toLowerCase()); });
  // "change" = po zatwierdzeniu wyboru w palecie (nie przy każdym ruchu palcem)
  inp.addEventListener("change", () => { hex.textContent = inp.value.toUpperCase(); onPick(inp.value.toLowerCase()); });
  right.append(hex, inp);
  lab.append(name, right);
  return lab;
}

function renderSwatches(boxId, current, onPick, live) {
  const box = $(boxId);
  if (!box || box.contains(document.activeElement)) return;  // nie przerywaj wyboru koloru
  box.innerHTML = "";
  box.appendChild(colorPicker(box.dataset.label || "Kolor", current, onPick, live));
}

// "Mniej bieli" w zdjęciach i rysunkach: liczy to ekran (vivid.c), więc działa też na już wysłane
let vividAt = 0;  // zaraz po zmianie nie cofaj suwaka starszym statusem
function fillVivid() {
  if (Date.now() - vividAt < 3000) return;
  const v = (state.devices[state.device] || {}).vivid;
  $("vivid").value = Number.isFinite(v) ? v : 50;
  $("vivid-val").textContent = `${$("vivid").value}%`;
}
function sendVivid() {
  if (!state.client || !state.connected) { toast("Brak połączenia z serwerem"); return; }
  vividAt = Date.now();
  const value = +$("vivid").value;
  for (const id of allDeviceIds()) state.client.publish(`pm/dev/${id}/cmd`, JSON.stringify({ cmd: "vivid", value }), { qos: 1 });
  toast("Zapisano ✓");
}

let msgColor = "#ffffff";
function fillZegar(withText = true) {
  const t = state.sharedText || {};
  if (withText) $("msg-text").value = t.text || "";
  msgColor = (t.color || msgColor).toLowerCase();
  renderSwatches("msg-colors", msgColor, (c) => { msgColor = c; }, (c) => { msgColor = c; });
  const d = state.devices[state.device];
  renderSwatches("clock-colors", d && d.clock_color, sendClockColor);
  renderUnder();
  decoAt = 0;
  renderDeco();
}

// ozdoby na zegarze: [klucz, bit] (bity jak w main/deco_core.h)
const DECO = [["lights", 1], ["snow", 2], ["fireworks", 4], ["rain", 8], ["storm", 16], ["stars", 32], ["fireflies", 64], ["hearts", 128], ["leaves", 256]];
let decoAt = 0;  // kiedy ostatnio zmienione w telefonie
function renderDeco() {
  if (Date.now() - decoAt < 3000) return;  // ekran jeszcze nie potwierdził zmiany
  const m = (state.devices[state.device] || {}).deco || 0;
  for (const [k, bit] of DECO) $("deco-" + k).checked = !!(m & bit);
  decoHead();
}
function decoHead() {
  const n = DECO.filter(([k]) => $("deco-" + k).checked).length;
  $("deco-count").textContent = n ? `Włączone: ${n}` : "Wyłączone";
}
function sendDeco() {
  decoAt = Date.now();
  decoHead();
  sendCmd({ cmd: "deco", on: DECO.reduce((m, [k, bit]) => m | ($("deco-" + k).checked ? bit : 0), 0) }, "Zapisano ✓");
}

// co ekran pokazuje pod zegarem, gdy nie ma wiadomości (bit 1 = pogoda, bit 2 = mecz na żywo)
// Pod zegarem na zmianę: [klucz, bit w statusie, miejsce w under_s]
const UNDER = [["w", 1, 0], ["m", 2, 1], ["d", 4, 2], ["s", 8, 3]];
function underSec(d, i) { return Array.isArray(d.under_s) && d.under_s[i] >= 1 ? d.under_s[i] : 10; }
function renderUnder() {
  const d = state.devices[state.device] || {};
  const u = Number.isFinite(d.under) ? d.under : 0;
  for (const [k, bit, i] of UNDER) {
    $("under-" + k).checked = !!(u & bit);
    const s = $(`under-${k}s`);
    if (document.activeElement !== s) s.value = underSec(d, i);  // nie nadpisuj w trakcie wpisywania
  }
}
function sendUnder() {
  const d = state.devices[state.device] || {};
  const cmd = { cmd: "under" }, secs = [];
  let under = 0;
  for (const [k, bit, i] of UNDER) {
    const s = $(`under-${k}s`), n = parseInt(s.value, 10);
    secs[i] = n >= 1 ? Math.min(n, 3600) : underSec(d, i);
    s.value = secs[i];
    cmd[k] = $("under-" + k).checked;
    cmd[k + "s"] = secs[i];
    if (cmd[k]) under |= bit;
  }
  if (state.connected) { d.under = under; d.under_s = secs; }
  sendCmd(cmd, under ? "Zapisano ✓" : "Pod zegarem pusto");
}

function sendClockColor(c) {
  sendCmd({ cmd: "clock_color", value: c }, "Kolor zegara zmieniony ✓");
}

function sendMessage() {
  const text = $("msg-text").value.trim();
  if (new TextEncoder().encode(text).length > 250) { toast("Wiadomość jest za długa"); return; }
  if (!state.client || !state.connected) { toast("Brak połączenia z serwerem"); return; }
  // retained: ekran dostanie wiadomość także po włączeniu
  state.client.publish("pm/shared/text", JSON.stringify({ text, color: msgColor }), { qos: 1, retain: true }, (err) => {
    toast(err ? "Nie udało się wysłać" : (text ? "Wiadomość wysłana ✓" : "Wiadomość usunięta ✓"));
  });
}

function openPulpit(id) {
  const it = state.items.find((i) => i.id === id);
  if (!it) return;
  state.openId = id;
  $("pulpit-title").textContent = PULPITS[id].name;
  $("pulpit-sub").textContent = state.device ? deviceName(state.device) : "";
  $("pulpit-on").checked = it.on;
  for (const el of document.querySelectorAll(".opts")) el.classList.toggle("hidden", el.dataset.for !== id);
  if (id === "zegar") fillZegar();
  if (id === "zdjecie") fillVivid();
  if (id === "pogoda") fillPogoda();
  if (id === "efekty") { fx.at = 0; fillFx(); }
  if (id === "odliczanie") fillOdliczanie();
  if (id === "wynik") fillWynik();
  if (id === "spotify") openSpotify();
  history.pushState({ pulpit: id }, "");  // żeby systemowe "wstecz" wracało do listy, a nie zamykało aplikację
  show("view-pulpit");
}

function closePulpit() {
  if (sp.open) closeSpotify();
  state.openId = null;
  show("view-main");
}

// ---------- efekty (numery zgodne z main/fx_core.c; obrazki: fx.png z tools/fx_thumbs.py) ----------
const FX_NAMES = ["Zorza", "Mydło", "Chmury", "Krople", "Bąble", "Fale", "Wstęga", "Plamy", "Ogień", "Słońce",
  "Ośmiornica", "Róża", "Świetliki", "DNA", "Spirala", "Matrix", "Kosmos", "Hipnoza", "Plazma", "Fraktal"];
const FX_PALS = [["Własne", ""], ["Ocean", "#001858,#0070b8,#10c0a8"], ["Zachód", "#500070,#e02830,#ff9400"], ["Las", "#004010,#18941c,#98cc08"],
  ["Ogień", "#780000,#ff3c00,#ffa000"], ["Lawenda", "#300080,#8418d8,#e048a8"], ["Zorza", "#007c50,#40dc50,#601c90"],
  ["Tęcza", "#ff0000,#c8a400,#00c430,#0078d0,#9800c8"]];
const fx = { cur: 0, speed: 1, pal: 0, on: 0xFFFFF, at: 0 };  // at: kiedy ostatnio zmienione w telefonie

function sendFx(obj) {
  if (!state.client || !state.connected || !state.device) { toast("Brak połączenia z serwerem"); return; }
  fx.at = Date.now();
  state.client.publish(`pm/dev/${state.device}/cmd`, JSON.stringify(Object.assign({ cmd: "fx" }, obj)), { qos: 1 }, (err) => { if (err) toast("Nie udało się wysłać"); });
}

function fillFx() {
  const d = state.devices[state.device] || {};
  // chwilę po zmianie w telefonie przychodzi jeszcze stary stan ekranu - nie cofaj nim wyboru
  if (Array.isArray(d.fx) && Date.now() - fx.at > 3000) [fx.cur, fx.speed, fx.pal, fx.on] = d.fx;
  const grid = $("fx-grid");
  if (!grid.children.length) {
    FX_NAMES.forEach((name, i) => {
      const el = document.createElement("div");
      el.className = "fx-tile";
      el.innerHTML = `<button type="button" class="fx-pic"></button><button type="button" class="fx-tick" aria-label="Zmieniaj przyciskami"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg></button><span></span>`;
      const [pic, tick, label] = el.children;
      pic.setAttribute("aria-label", name);
      pic.style.backgroundPosition = `${(i % 5) * 25}% ${Math.floor(i / 5) * 100 / 3}%`;
      label.textContent = name;
      pic.addEventListener("click", () => { fx.cur = i; sendFx({ id: i, show: true }); fillFx(); });
      tick.addEventListener("click", () => {
        const on = fx.on ^ (1 << i);
        if (!on) { toast("Zostaw choć jeden"); return; }
        fx.on = on;
        sendFx({ on });
        fillFx();
      });
      grid.appendChild(el);
    });
    FX_PALS.forEach(([name, c], i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "fx-pal";
      b.innerHTML = "<i></i><span></span>";
      b.children[0].style.background = c ? `linear-gradient(90deg, ${c})` : "conic-gradient(#ff5c5c, #ffb02e, #3ddc84, #4fa8ff, #b07cff, #ff5c5c)";
      b.children[1].textContent = name;
      b.addEventListener("click", () => { fx.pal = i; sendFx({ pal: i }); fillFx(); });
      $("fx-pals").appendChild(b);
    });
    ["Wolno", "Normalnie", "Szybko"].forEach((name, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = name;
      b.addEventListener("click", () => { fx.speed = i; sendFx({ speed: i }); fillFx(); });
      $("fx-speed").appendChild(b);
    });
  }
  [...grid.children].forEach((el, i) => {
    el.classList.toggle("on", i === fx.cur);
    el.children[1].classList.toggle("on", !!(fx.on & (1 << i)));
    el.children[1].setAttribute("aria-pressed", !!(fx.on & (1 << i)));
  });
  [...$("fx-pals").children].forEach((el, i) => el.classList.toggle("on", i === fx.pal));
  [...$("fx-speed").children].forEach((el, i) => { el.className = "seg-btn" + (i === fx.speed ? " on" : ""); });
}

// ---------- wynik: ulubione drużyny (wspólne: pm/shared/teams, retained) ----------
let teamGroups = null;

async function loadTeams() {
  if (teamGroups) return teamGroups;
  try {
    const r = await fetch("teams.json");
    teamGroups = await r.json();
  } catch (e) { teamGroups = []; }
  return teamGroups;
}

function favCfg() {
  const t = state.teamsBy[state.device] || {};
  return { teams: Array.isArray(t.teams) ? t.teams.slice() : [], al: Object.assign({ start: true, goal: true, end: true }, t.al || {}) };
}

function sendTeams(cfg, okText) {
  if (!state.client || !state.connected || !state.device) { toast("Brak połączenia z serwerem"); return; }
  // retained: ekran dostanie drużyny także po włączeniu
  state.client.publish(`pm/dev/${state.device}/teams`, JSON.stringify(cfg), { qos: 1, retain: true }, (err) => {
    toast(err ? "Nie udało się zapisać" : okText);
  });
  state.teamsBy[state.device] = cfg;
  fillWynik();
  renderCats();
}

function logoUrl(t) {
  return t && t.lg ? `https://a.espncdn.com/combiner/i?img=${t.lg}&w=64&h=64` : "";
}

function renderFavList() {
  const ul = $("fav-list");
  const cfg = favCfg();
  ul.innerHTML = "";
  if (!cfg.teams.length) {
    const li = document.createElement("li");
    li.className = "row-desc";
    li.textContent = "Nie wybrano drużyn.";
    ul.appendChild(li);
  }
  cfg.teams.forEach((t, i) => {
    const li = document.createElement("li");
    li.className = "fav-row";
    if (t.lg) {
      const img = document.createElement("img");
      img.src = logoUrl(t);
      img.alt = "";
      img.className = "fav-logo";
      li.appendChild(img);
    }
    const nm = document.createElement("span");
    nm.className = "fav-name";
    nm.textContent = `${i + 1}. ${t.n}`;
    li.appendChild(nm);
    if (i > 0) {
      const up = document.createElement("button");
      up.type = "button";
      up.className = "file-btn fav-btn";
      up.textContent = "↑";
      up.setAttribute("aria-label", "Wyżej");
      up.addEventListener("click", () => {
        const c = favCfg();
        [c.teams[i - 1], c.teams[i]] = [c.teams[i], c.teams[i - 1]];
        sendTeams(c, "Kolejność zapisana ✓");
      });
      li.appendChild(up);
    }
    const del = document.createElement("button");
    del.type = "button";
    del.className = "file-btn fav-btn";
    del.textContent = "✕";
    del.setAttribute("aria-label", "Usuń");
    del.addEventListener("click", () => {
      const c = favCfg();
      c.teams.splice(i, 1);
      sendTeams(c, "Drużyna usunięta");
    });
    li.appendChild(del);
    ul.appendChild(li);
  });
}

function fillFavTeams() {
  const g = (teamGroups || [])[+$("fav-league").value];
  const sel = $("fav-team");
  sel.innerHTML = "";
  for (const t of g ? g.t : []) {
    const o = document.createElement("option");
    o.value = t.id;
    o.textContent = t.n;
    sel.appendChild(o);
  }
}

async function fillWynik() {
  renderFavList();
  const groups = await loadTeams();
  const ls = $("fav-league");
  if (!ls.options.length) {
    groups.forEach((g, i) => {
      const o = document.createElement("option");
      o.value = i;
      o.textContent = g.l;
      ls.appendChild(o);
    });
    fillFavTeams();
  }
}

function setupWynik() {
  $("fav-league").addEventListener("change", fillFavTeams);
  $("btn-fav-add").addEventListener("click", () => {
    const g = (teamGroups || [])[+$("fav-league").value];
    const t = g && g.t.find((x) => x.id === $("fav-team").value);
    if (!t) return;
    const c = favCfg();
    if (c.teams.some((x) => x.id === t.id)) { toast("Ta drużyna już jest na liście"); return; }
    if (c.teams.length >= 6) { toast("Najwyżej 6 drużyn"); return; }
    c.teams.push({ id: t.id, n: t.n, a: t.a, lg: t.lg });
    tm.open = t.id;
    sendTeams(c, `${t.n} dodana ✓`);
  });
}

// ---------- odliczanie (wspólne: pm/shared/countdown, retained) ----------

function pad2(n) { return String(n).padStart(2, "0"); }

// minuty przed końcem (0 = po zakończeniu); ekran zna dokładnie te wartości
const CD_ALERTS = [[0, "Na koniec"], [15, "15 minut przed"], [30, "30 minut przed"],
  [60, "Godzinę przed"], [1440, "Dzień przed"], [10080, "Tydzień przed"]];

function cdAlertsNow() {
  const c = state.countdown || {};
  return Array.isArray(c.al) ? c.al.filter((m) => CD_ALERTS.some(([v]) => v === m)) : [];
}

// lista odliczań: [{t, title, hms, up}] (stary zapis: jedno odliczanie w polach t/title/hms)
const CD_MAX = 10;
const CD_CN = "#ffb040", CD_CT = "#c8c8c8";  // domyślne kolory: cyfry, napis (jak na ekranie)
const cd = { tab: 0, edit: -1, ymd: false, cn: CD_CN, ct: CD_CT, sortable: null };
const hexToNum = (h) => parseInt(h.slice(1), 16);
const numToHex = (n, def) => (Number.isFinite(n) ? "#" + (n & 0xffffff).toString(16).padStart(6, "0") : def);
function cdList() {
  const c = state.countdown || {};
  const items = Array.isArray(c.list) ? c.list : c.t ? [{ t: c.t, title: c.title, hms: c.hms }] : [];
  return items.filter((x) => x && x.t > 0).map((x) => ({
    t: x.t, title: x.title || "", hms: x.hms !== false, up: !!x.up, ymd: !!x.ymd, tot: !!x.tot, dt: x.dt !== false, an: !!x.an,
    cn: Number.isFinite(x.cn) ? x.cn : hexToNum(CD_CN), ct: Number.isFinite(x.ct) ? x.ct : hexToNum(CD_CT),
  }));
}
// zapis: lista + pola pierwszego odliczania "do daty" dla ekranów ze starszą wersją
function cdSave(list, al, okText) {
  const first = list.find((x) => !x.up) || { t: 0, title: "", hms: true };
  sendCountdown({ list, al, t: first.t, title: first.title, hms: first.hms }, okText);
}

// kolory i dźwięk alertów odliczania (rodzaj "odliczanie" we wspólnej konfiguracji alertów)
function renderCdAlertStyle() {
  const box = $("cd-alert-style");
  if (box.contains(document.activeElement)) return;  // nie przerywaj wyboru koloru
  const cfg = alertType("odliczanie");
  box.innerHTML = "";
  const [prev, colors] = alertColorsEls(cfg);
  const snd = alertSelect("Dźwięk", ALERT_SOUNDS, cfg.snd, (v) => { cfg.snd = v; });
  box.append(prev, colors, fxSelect(cfg), snd);
}

function cdToggleRow(name, checked, onChange) {
  const lab = document.createElement("label");
  lab.className = "row-toggle";
  const txt = document.createElement("span");
  const nm = document.createElement("span");
  nm.className = "row-name";
  nm.textContent = name;
  txt.appendChild(nm);
  const sw = document.createElement("span");
  sw.className = "switch";
  const inp = document.createElement("input");
  inp.type = "checkbox";
  inp.checked = checked;
  const sl = document.createElement("span");
  sl.className = "slider";
  sw.append(inp, sl);
  lab.append(txt, sw);
  inp.addEventListener("change", () => onChange(inp.checked));
  return lab;
}

function renderCdAlerts() {
  renderCdAlertStyle();
  const box = $("cd-alerts");
  const on = cdAlertsNow();
  box.innerHTML = "";
  if (cd.tab === 1) {  // od daty: powiadomienie w każdą rocznicę (o 10:00), osobno dla każdego odliczania
    const list = cdList();
    list.forEach((x, i) => {
      if (!x.up) return;
      box.appendChild(cdToggleRow(`${x.title || "Od daty"} – rocznica`, x.an, (v) => {
        const l = cdList();
        l[i].an = v;
        cdSave(l, cdAlertsNow(), v ? "Powiadomienie włączone ✓" : "Powiadomienie wyłączone");
      }));
    });
    if (!box.children.length) {
      const p = document.createElement("p");
      p.className = "row-desc";
      p.textContent = "Brak odliczań od daty";
      box.appendChild(p);
    }
    return;
  }
  for (const [m, name] of CD_ALERTS) {
    const lab = document.createElement("label");
    lab.className = "row-toggle";
    const txt = document.createElement("span");
    const nm = document.createElement("span");
    nm.className = "row-name";
    nm.textContent = name;
    txt.appendChild(nm);
    const sw = document.createElement("span");
    sw.className = "switch";
    const inp = document.createElement("input");
    inp.type = "checkbox";
    inp.checked = on.includes(m);
    const sl = document.createElement("span");
    sl.className = "slider";
    sw.append(inp, sl);
    lab.append(txt, sw);
    inp.addEventListener("change", () => {
      const al = cdAlertsNow().filter((x) => x !== m);
      if (inp.checked) al.push(m);
      al.sort((a, b) => a - b);
      cdSave(cdList(), al, inp.checked ? "Powiadomienie włączone ✓" : "Powiadomienie wyłączone");
    });
    box.appendChild(lab);
  }
}

function cdDateStr(t) {
  const d = new Date(t * 1000);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function cdResetForm() {
  cd.edit = -1;
  cd.ymd = false;
  cd.cn = CD_CN;
  cd.ct = CD_CT;
  $("cd-title").value = "";
  $("cd-date").value = "";
  $("cd-hms").checked = cd.tab === 0;
  $("cd-tot").checked = true;
  $("cd-dt").checked = true;
}

function cdRenderForm() {
  for (let i = 0; i < 2; i++) $(`cd-mode-${i}`).classList.toggle("on", cd.ymd === (i === 1));
  $("cd-hms-row").classList.toggle("hidden", cd.ymd);
  $("cd-tot-row").classList.toggle("hidden", !cd.ymd);
  // data nie mieści się pod minutami i sekundami (tryb "Dni")
  $("cd-dt-row").classList.toggle("hidden", !cd.ymd && $("cd-hms").checked);
  for (const [id, label, key] of [["cd-cn", "Kolor cyfr", "cn"], ["cd-ct", "Kolor napisu", "ct"]]) {
    const box = $(id);
    if (box.contains(document.activeElement)) continue;  // nie przerywaj wyboru koloru
    box.innerHTML = "";
    box.appendChild(colorPicker(label, cd[key], (v) => { cd[key] = v; }, (v) => { cd[key] = v; }));
  }
}

function fillOdliczanie() {
  renderCdAlerts();
  const list = cdList();
  if (cd.edit >= list.length) cd.edit = -1;
  for (let i = 0; i < 2; i++) $(`cd-tab-${i}`).classList.toggle("on", cd.tab === i);
  $("cd-title").placeholder = cd.tab === 0 ? "Do czego? np. Wakacje" : "Od czego? np. Razem";
  $("btn-cd-save").textContent = cd.edit >= 0 ? "Zapisz" : "Dodaj";
  $("btn-cd-cancel").classList.toggle("hidden", cd.edit < 0);
  cdRenderForm();
  const box = $("cd-list");
  box.innerHTML = "";
  list.forEach((x, i) => {
    const row = document.createElement("div");
    row.className = "cd-row" + (cd.edit === i ? " edit" : "");
    row.dataset.i = i;
    const handle = document.createElement("span");
    handle.className = "handle";
    handle.textContent = "⠿";
    handle.setAttribute("aria-label", "Przeciągnij, aby zmienić kolejność");
    handle.addEventListener("click", (e) => e.stopPropagation());
    const kind = document.createElement("span");
    kind.className = "cd-kind";
    kind.textContent = x.up ? "od" : "do";
    const txt = document.createElement("div");
    txt.className = "cd-txt";
    const b = document.createElement("b");
    b.textContent = x.title || (x.up ? "Od daty" : "Do daty");
    b.style.color = numToHex(x.ct, CD_CT);  // kolory jak na ekranie
    const sm = document.createElement("small");
    sm.textContent = new Date(x.t * 1000).toLocaleString("pl-PL", { dateStyle: "long", timeStyle: "short" });
    txt.append(b, sm);
    const ms = x.up ? Date.now() - x.t * 1000 : x.t * 1000 - Date.now();
    const n = document.createElement("span");
    n.className = "cd-n";
    n.style.color = numToHex(x.cn, CD_CN);
    n.textContent = ms < 0 ? (x.up ? "0 dni" : "już") : `${Math.floor(ms / 86400000)} dni`;
    const del = document.createElement("button");
    del.type = "button";
    del.className = "cd-del";
    del.textContent = "✕";
    del.setAttribute("aria-label", "Usuń");
    del.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!confirm(`Usunąć „${b.textContent}” ze wszystkich ekranów?`)) return;
      const l = cdList();
      l.splice(i, 1);
      cdResetForm();
      cdSave(l, cdAlertsNow(), "Usunięto");
    });
    row.addEventListener("click", () => {  // edycja
      cd.edit = i;
      cd.tab = x.up ? 1 : 0;
      cd.ymd = x.ymd;
      cd.cn = numToHex(x.cn, CD_CN);
      cd.ct = numToHex(x.ct, CD_CT);
      $("cd-title").value = x.title;
      $("cd-date").value = cdDateStr(x.t);
      $("cd-hms").checked = x.hms;
      $("cd-tot").checked = x.tot;
      $("cd-dt").checked = x.dt;
      fillOdliczanie();
    });
    row.append(handle, kind, txt, n, del);
    box.appendChild(row);
  });
  if (!cd.sortable && typeof Sortable !== "undefined") {  // kolejność kart na ekranie = kolejność na liście
    cd.sortable = Sortable.create(box, {
      handle: ".handle", animation: 160, ghostClass: "sortable-ghost", chosenClass: "sortable-chosen",
      onEnd: () => {
        const l = cdList();
        const order = [...box.children].map((r) => +r.dataset.i);
        if (order.every((v, k) => v === k)) return;
        cdResetForm();
        cdSave(order.map((k) => l[k]), cdAlertsNow(), "Kolejność zapisana ✓");
      },
    });
  }
}

function sendCountdown(obj, okText) {
  if (!state.client || !state.connected) { toast("Brak połączenia z serwerem"); return; }
  state.client.publish("pm/shared/countdown", JSON.stringify(obj), { qos: 1, retain: true }, (err) => {
    toast(err ? "Nie udało się wysłać" : okText);
  });
  state.countdown = obj;
  fillOdliczanie();
}

function setupOdliczanie() {
  for (let i = 0; i < 2; i++) {
    $(`cd-tab-${i}`).addEventListener("click", () => {
      if (cd.tab === i) return;
      cd.tab = i;
      cdResetForm();
      fillOdliczanie();
    });
  }
  $("btn-cd-save").addEventListener("click", () => {
    const v = $("cd-date").value;
    if (!v) { toast("Wybierz datę i godzinę"); return; }
    const t = Math.floor(new Date(v).getTime() / 1000);  // czas lokalny telefonu -> sekundy UTC
    if (!t) { toast("Nieprawidłowa data"); return; }
    const l = cdList();
    const editing = cd.edit >= 0 && cd.edit < l.length;
    const item = { t, title: $("cd-title").value.trim(), hms: $("cd-hms").checked, up: cd.tab === 1,
      ymd: cd.ymd, tot: $("cd-tot").checked, dt: $("cd-dt").checked,
      an: editing ? !!l[cd.edit].an && cd.tab === 1 : false,
      cn: hexToNum(cd.cn), ct: hexToNum(cd.ct) };
    if (!editing && l.length >= CD_MAX) { toast(`Najwyżej ${CD_MAX} odliczań`); return; }
    if (editing) l[cd.edit] = item; else l.push(item);
    cdResetForm();
    cdSave(l, cdAlertsNow(), editing ? "Zapisano ✓" : "Dodano ✓");
  });
  $("btn-cd-cancel").addEventListener("click", () => { cdResetForm(); fillOdliczanie(); });
  for (let i = 0; i < 2; i++) $(`cd-mode-${i}`).addEventListener("click", () => { cd.ymd = i === 1; cdRenderForm(); });
  $("cd-hms").addEventListener("change", cdRenderForm);
}

// ---------- pogoda ----------

function wxDesc(code) {
  if (code === 0) return "bezchmurnie";
  if (code <= 2) return "małe zachmurzenie";
  if (code === 3) return "pochmurno";
  if (code === 45 || code === 48) return "mgła";
  if (code >= 51 && code <= 55) return "mżawka";
  if ([56, 57, 66, 67].includes(code)) return "marznący opad";
  if ([65, 82].includes(code)) return "ulewa";
  if ((code >= 61 && code <= 63) || (code >= 80 && code <= 81)) return "deszcz";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "śnieg";
  if (code >= 95) return "burza";
  return "";
}

function fillPogoda() {
  const d = state.devices[state.device];
  const w = d && d.weather;
  if (!w) {
    $("wx-now").textContent = d ? "Ten ekran ma starszy program – zaktualizuj go w ustawieniach" : "Brak danych z ekranu";
    $("wx-loc").textContent = "";
    return;
  }
  $("wx-now").textContent = w.ok ? `Teraz ${Math.round(w.t)}° – ${wxDesc(w.code)}` : "Pobieram pogodę…";
  $("wx-loc").textContent = w.city
    ? `Lokalizacja: ${w.city} (${w.auto ? "ustalona automatycznie" : "ustawiona ręcznie"})`
    : "Ekran szuka swojej lokalizacji…";
}

async function searchCity() {
  const q = $("wx-city").value.trim();
  const box = $("wx-results");
  box.innerHTML = "";
  if (q.length < 2) { toast("Wpisz nazwę miasta"); return; }
  try {
    const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=pl&format=json`);
    const j = await r.json();
    const res = j.results || [];
    if (!res.length) { toast("Nie znaleziono takiego miejsca"); return; }
    for (const c of res) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "file-btn";
      b.textContent = [c.name, c.admin1, c.country].filter(Boolean).join(", ");
      b.addEventListener("click", () => {
        sendCmd({ cmd: "weather_loc", lat: c.latitude, lon: c.longitude, name: c.name }, `Lokalizacja: ${c.name} ✓`);
        box.innerHTML = "";
        $("wx-city").value = "";
      });
      box.appendChild(b);
    }
  } catch (e) {
    toast("Brak połączenia z wyszukiwarką miast");
  }
}

function setupPogoda() {
  $("btn-wx-search").addEventListener("click", searchCity);
  $("wx-city").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); searchCity(); } });
  $("btn-wx-auto").addEventListener("click", () => sendCmd({ cmd: "weather_loc", auto: true }, "Ekran sam ustali lokalizację ✓"));
}

// ---------- zdjęcie: przycięcie do 64x64 i zamiana na format ekranu (RGB565) ----------

let photoBytes = null;
let photoBase = null;  // ImageData 64x64 przed obróbką

// Obróbka pod diody LED - ustawiana suwakami pod "Dostosuj obraz" (zapamiętane w telefonie).
// Diody świecą dużo mocniej niż ekran telefonu, dlatego domyślnie zdjęcie jest wyraźnie przyciemnione:
//  gain  - jasność całości (%)
//  curve - półcienie: krzywa x100 (100 = bez zmian, więcej = ciemniejsze półcienie, biel zostaje bielą)
//  sat   - nasycenie (%); kolor poza skalą jest proporcjonalnie przyciemniany, nie obcinany
//  black - głębia czerni: ile najciemniejszych odcieni zamienić na czarne (szara czerń = "mgła")
//  warm  - barwa: + cieplej (mniej niebieskiego), - zimniej (mniej czerwonego)
const PHOTO_DEFAULTS = { gain: 85, curve: 180, sat: 200, black: 60, warm: 0 };
const PA_KEYS = ["gain", "curve", "sat", "black", "warm"];
let photoAdj = { ...PHOTO_DEFAULTS };

function paLabel(k, v) {
  if (k === "curve") return (v / 100).toFixed(1);
  if (k === "black") return String(v);
  if (k === "warm") return v === 0 ? "neutralna" : v > 0 ? `cieplej +${v}` : `zimniej ${v}`;
  return `${v}%`;
}

function processPhoto() {
  if (!photoBase) return;
  const { gain, curve, sat, black, warm } = photoAdj;
  const src = photoBase.data;
  const n = src.length / 4;
  const lum = new Float32Array(n);
  for (let i = 0; i < n; i++) lum[i] = 0.299 * src[i * 4] + 0.587 * src[i * 4 + 1] + 0.114 * src[i * 4 + 2];
  const sorted = Float32Array.from(lum).sort();
  // najciemniejsze 2% -> czarne, ale najwyżej do poziomu "głębi czerni" (0..100 -> 0..100 z 255)
  const lo = Math.min(sorted[Math.floor(n * 0.02)], black);
  const px = new ImageData(new Uint8ClampedArray(src), 64, 64);
  const d = px.data;
  const bytes = new Uint8Array(n * 2);
  const clamp = (x) => Math.max(0, Math.min(255, Math.round(x)));
  const cv = curve / 100, sv = sat / 100, gv = gain / 100;
  const wr = 1 - Math.max(0, -warm) / 100, wb = 1 - Math.max(0, warm) / 100;  // barwa
  const level = (c) => 255 * Math.pow(Math.max(0, Math.min(1, (c - lo) / (255 - lo))), cv);
  for (let i = 0, j = 0; i < d.length; i += 4, j += 2) {
    let r = level(d[i]) * wr, g = level(d[i + 1]), b = level(d[i + 2]) * wb;
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    r = Math.max(0, l + (r - l) * sv);
    g = Math.max(0, l + (g - l) * sv);
    b = Math.max(0, l + (b - l) * sv);
    const m = Math.max(r, g, b);
    const k = (m > 255 ? 255 / m : 1) * gv;  // przyciemnij zamiast obcinać
    r = clamp(r * k);
    g = clamp(g * k);
    b = clamp(b * k);
    d[i] = r; d[i + 1] = g; d[i + 2] = b;
    const v = ((r >> 3) << 11) | ((g >> 2) << 5) | (b >> 3);
    bytes[j] = v & 0xff;
    bytes[j + 1] = v >> 8;
  }
  drawLedPreview(d, $("photo-preview"));
  photoBytes = bytes;
}

// Podgląd jak na matrycy: każda dioda to kwadracik 4x4 px z 1 px czarnej przerwy (płytka 320x320 px)
function drawLedPreview(rgba, cv) {
  const ctx = cv.getContext("2d");
  const cell = cv.width / 64, dot = cell - 1;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, cv.width, cv.height);
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const i = (y * 64 + x) * 4;
      ctx.fillStyle = `rgb(${rgba[i]},${rgba[i + 1]},${rgba[i + 2]})`;
      ctx.fillRect(x * cell, y * cell, dot, dot);
    }
  }
}

function setupPhotoAdjust() {
  try { Object.assign(photoAdj, JSON.parse(localStorage.getItem("pm_photo_adj") || "{}")); } catch (e) { /* brak */ }
  const sync = () => {
    for (const k of PA_KEYS) {
      $(`pa-${k}`).value = photoAdj[k];
      $(`pa-${k}-val`).textContent = paLabel(k, photoAdj[k]);
    }
  };
  for (const k of PA_KEYS) {
    $(`pa-${k}`).addEventListener("input", (e) => {
      photoAdj[k] = Number(e.target.value);
      $(`pa-${k}-val`).textContent = paLabel(k, photoAdj[k]);
      try { localStorage.setItem("pm_photo_adj", JSON.stringify(photoAdj)); } catch (err) { /* brak */ }
      processPhoto();
    });
  }
  $("btn-photo-adjust").addEventListener("click", () => {
    const open = $("photo-adjust").classList.toggle("hidden") === false;
    $("btn-photo-adjust").textContent = open ? "Dostosuj obraz ▴" : "Dostosuj obraz ▾";
  });
  $("btn-photo-reset").addEventListener("click", () => {
    photoAdj = { ...PHOTO_DEFAULTS };
    try { localStorage.removeItem("pm_photo_adj"); } catch (e) { /* brak */ }
    sync();
    processPhoto();
  });
  sync();
}

function loadPhoto(file) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    URL.revokeObjectURL(url);
    // środek zdjęcia, kwadrat
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    let src = document.createElement("canvas");
    let size = side;
    src.width = src.height = size;
    src.getContext("2d").drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, side, side);
    // zmniejszanie po połowie = gładszy wynik niż od razu do 64 px
    while (size / 2 >= 64) {
      const next = document.createElement("canvas");
      next.width = next.height = Math.floor(size / 2);
      const ctx = next.getContext("2d");
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(src, 0, 0, next.width, next.height);
      src = next;
      size = next.width;
    }
    const work = document.createElement("canvas");
    work.width = work.height = 64;
    const ctx = work.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(src, 0, 0, 64, 64);
    const base = ctx.getImageData(0, 0, 64, 64);  // oryginał 64x64 - suwaki liczą zawsze od niego
    clearPhotoChoice();
    photoBase = base;
    processPhoto();
    $("photo-preview-wrap").classList.remove("hidden");
    $("btn-photo-send").disabled = $("sd-ph-send").disabled = false;
  };
  img.onerror = () => { URL.revokeObjectURL(url); toast("Nie udało się otworzyć zdjęcia"); };
  img.src = url;
}

// Nic nie wybrane: podgląd znika (po usunięciu z ekranów albo przed pokazaniem nowego wyboru)
function clearPhotoChoice() {
  photoBytes = photoBase = null;
  $("photo-preview-wrap").classList.add("hidden");
  $("btn-photo-send").disabled = $("sd-ph-send").disabled = true;
}

// Z pulpitu "Zdjęcie": na wszystkie ekrany; z "Wyślij na ekran": na wybrany albo oba
function sendPhoto(ids, btn) {
  if (!photoBytes) return;
  if (!state.client || !state.connected) { toast("Brak połączenia z serwerem"); return; }
  btn.disabled = true;
  let left = ids.length, failed = 0;
  for (const id of ids) {
    state.client.publish(`pm/dev/${id}/image`, photoBytes, { qos: 1 }, (err) => {
      if (err) failed++;
      if (--left === 0) {
        btn.disabled = !photoBytes;
        toast(failed ? "Nie udało się wysłać" : "Zdjęcie wysłane ✓");
      }
    });
  }
}

function cmdAll(obj, okText) {
  if (!state.client || !state.connected) { toast("Brak połączenia z serwerem"); return; }
  const ids = allDeviceIds();
  let left = ids.length, failed = 0;
  for (const id of ids) {
    state.client.publish(`pm/dev/${id}/cmd`, JSON.stringify(obj), { qos: 1 }, (err) => {
      if (err) failed++;
      if (--left === 0) toast(failed ? "Nie udało się wysłać do wszystkich ekranów" : okText);
    });
  }
}

function show(view) {
  for (const v of ["view-main", "view-settings", "view-pulpit", "view-schedule", "view-alerts", "view-yt", "view-teams", "view-send", "view-live", "view-draw", "view-nokey"]) $(v).classList.toggle("hidden", v !== view);
  window.scrollTo(0, 0);
}

let toastTimer = null;
function toast(text) {
  const t = $("toast");
  t.textContent = text;
  t.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add("hidden"), 1800);
}

// ---------- samoaktualizacja aplikacji ----------
// Telefon (zwłaszcza iPhone z ikoną na ekranie głównym) potrafi długo trzymać starą wersję.
// Przy starcie i przy każdym powrocie do aplikacji sprawdzamy version.json; inna wersja = wyczyść i przeładuj.

async function checkAppVersion() {
  try {
    const r = await fetch(`version.json?t=${Date.now()}`, { cache: "no-store" });
    const v = (await r.json()).v;
    if (!v || v === APP_VERSION) return;
    if (sessionStorage.getItem("pm_reloaded_for") === v) return;  // już próbowaliśmy - bez pętli
    sessionStorage.setItem("pm_reloaded_for", v);
    if ("serviceWorker" in navigator) {
      for (const reg of await navigator.serviceWorker.getRegistrations()) await reg.unregister();
    }
    if (window.caches) for (const k of await caches.keys()) await caches.delete(k);
    location.reload();
  } catch (e) { /* bez internetu - zostaje obecna wersja */ }
}


// ---------- wiadomości i pytania na ekran (ikonka samolotu u góry) ----------
// Komenda {"cmd":"msg",...} na pm/dev/<ekran>/cmd (format w alerts.c). Ekran po zamknięciu / odpowiedzi
// publikuje pm/dev/<ekran>/event i - gdy włączone - sam wysyła powiadomienie na ten telefon (Web Push).
const VAPID_PUB = "BMvVsXOB_qJj7v0euGYEAndY_RGTSM0f2JbtVU2FmXV4KXvo50sTJGmOTk7YvqdbeHmCeVU9k2xUelXIVlG3wAA";
const SEND_DUR = [...LAPS, [10, "10 s"], [30, "30 s"], [60, "1 min"], [300, "5 min"], [900, "15 min"],
  [3600, "1 godz."], [0, "Do zamknięcia"]];
const SEND_REP = [[0, "Nie"], [30, "Co 30 s"], [60, "Co 1 min"], [120, "Co 2 min"], [300, "Co 5 min"],
  [600, "Co 10 min"], [900, "Co 15 min"], [1800, "Co 30 min"], [3600, "Co godzinę"]];
const SEND_ACT = [["nic", "Zamknij"], ["tekst", "Pokaż napis"], ["znowu", "Zapytaj ponownie"]];
const SEND_AGAIN = [[0, "Od razu"], [5, "Za 5 minut"], [15, "Za 15 minut"], [30, "Za 30 minut"],
  [60, "Za godzinę"], [180, "Za 3 godziny"]];
const SEND_KEY = "pm_send", SEND_LOG_KEY = "pm_send_log";
let sendCfg = null, sendOpen = false;

function sendDefaults() {
  return { kind: "msg", text: "", tc: "#ffffff", c: ["#ff40a0", "#ffffff"], snd: "dzwonek", fx: "pasy", dur: 0, rep: 0, notify: false,
    yes: { a: "tekst", t: "Super!", m: 0 }, no: { a: "znowu", t: "", m: 15 } };
}
function loadSendCfg() {
  try {
    const d = sendDefaults(), x = JSON.parse(localStorage.getItem(SEND_KEY) || "{}");
    return Object.assign(d, x, { yes: Object.assign(d.yes, x.yes || {}), no: Object.assign(d.no, x.no || {}) });
  } catch (e) { return sendDefaults(); }
}
function saveSendCfg() { localStorage.setItem(SEND_KEY, JSON.stringify(sendCfg)); }

function fillSelect(sel, opts, val) {
  sel.innerHTML = "";
  for (const [v, n] of opts) {
    const o = document.createElement("option");
    o.value = String(v); o.textContent = n;
    if (String(v) === String(val)) o.selected = true;
    sel.appendChild(o);
  }
}

function otherDevice() {
  const ids = allDeviceIds();
  return ids.find((i) => i !== state.device) || state.device || ids[0];
}

function renderSendPreview() {
  const c = sendCfg;
  const p = $("sd-preview");
  $("sd-fx-cv")._look = c; $("sd-fx-cv")._ring = true;
  fxPaint($("sd-fx-cv"), fxT);
  p.style.color = c.tc;
  $("sd-preview-text").textContent = $("sd-text").value || "Treść";
}

function renderSendKind() {
  const q = sendCfg.kind === "q", photo = sendCfg.kind === "photo";
  $("sd-kind-msg").classList.toggle("on", !q && !photo);
  $("sd-kind-q").classList.toggle("on", q);
  $("sd-kind-photo").classList.toggle("on", photo);
  $("sd-photo-box").classList.toggle("hidden", !photo);
  $("sd-form").classList.toggle("hidden", photo);
  // ten sam edytor zdjęcia co na pulpicie "Zdjęcie" (jeden element, przenoszony tu na czas wysyłania)
  if (sendOpen) $("sd-photo-slot").appendChild($("photo-editor"));
  $("sd-q-box").classList.toggle("hidden", !q);
  $("sd-notify-name").textContent = q ? "Powiadom o odpowiedzi" : "Powiadom, gdy zamknie";
  for (const k of ["yes", "no"]) {
    $(`sd-${k}-t`).classList.toggle("hidden", sendCfg[k].a !== "tekst");
    $(`sd-${k}-m`).classList.toggle("hidden", sendCfg[k].a !== "znowu");
  }
}

function renderSendActive() {
  const box = $("sd-active");
  box.innerHTML = "";
  for (const id of allDeviceIds()) {
    const m = (state.devices[id] || {}).msg;
    if (!m) continue;
    const row = document.createElement("div");
    row.className = "card sd-item";
    const sp = document.createElement("span");
    sp.innerHTML = `<span class="row-name"></span><span class="row-desc"></span>`;
    sp.firstChild.textContent = `${deviceName(id)}: „${m.text}”`;
    sp.lastChild.textContent = m.q ? (m.wait ? "Pytanie – zapyta jeszcze raz" : "Pytanie – czeka na odpowiedź") : "Wiadomość – nie zamknięta";
    const b = document.createElement("button");
    b.className = "danger";
    b.textContent = "Zamknij";
    b.addEventListener("click", () => {
      if (!state.client || !state.connected) { toast("Brak połączenia z serwerem"); return; }
      state.client.publish(`pm/dev/${id}/cmd`, JSON.stringify({ cmd: "msg_close" }), { qos: 1 }, (err) => toast(err ? "Nie udało się" : "Zamknięto na ekranie ✓"));
    });
    row.append(sp, b);
    box.appendChild(row);
  }
  $("sd-active-wrap").classList.toggle("hidden", !box.children.length);
}

function sendLog() { try { return JSON.parse(localStorage.getItem(SEND_LOG_KEY) || "[]"); } catch (e) { return []; } }
function addSendLog(e) {
  const l = sendLog();
  l.unshift(Object.assign({ t: Date.now() }, e));
  localStorage.setItem(SEND_LOG_KEY, JSON.stringify(l.slice(0, 15)));
  if (sendOpen) renderSendLog();
}
function renderSendLog() {
  const box = $("sd-log");
  box.innerHTML = "";
  const l = sendLog();
  $("sd-log-wrap").classList.toggle("hidden", !l.length);
  if (!l.length) return;
  for (const e of l) {
    const d = new Date(e.t);
    const row = document.createElement("div");
    row.className = "sd-log-row";
    const what = e.ev === "sent" ? (e.q ? "Wysłano pytanie" : "Wysłano wiadomość")
      : e.ev === "answer" ? `Odpowiedź: ${e.a === "tak" ? "TAK" : "NIE"}`
      : e.by === "aplikacja" ? "Zamknięto z aplikacji" : "Zamknięto przyciskiem";
    row.innerHTML = `<span class="row-name"></span><span class="row-desc"></span>`;
    row.firstChild.textContent = `${what} – „${e.text}”`;
    if (e.ev === "answer") row.firstChild.className = "row-name " + (e.a === "tak" ? "yes-c" : "no-c");
    row.lastChild.textContent = `${deviceName(e.dev)} · ${pad2(d.getHours())}:${pad2(d.getMinutes())}, ${d.getDate()}.${pad2(d.getMonth() + 1)}`;
    box.appendChild(row);
  }
}

function renderSend() {
  const c = sendCfg;
  fillSelect($("sd-target"), allDeviceIds().map((id) => [id, deviceName(id)]), $("sd-target").value || otherDevice());
  $("sd-text").value = c.text;
  $("sd-tc").value = c.tc; $("sd-c1").value = c.c[0]; $("sd-c2").value = c.c[1];
  fillSelect($("sd-snd"), ALERT_SOUNDS, c.snd);
  fillSelect($("sd-fx"), ALERT_FX, c.fx);
  fillSelect($("sd-rep"), SEND_REP, c.rep);
  fillSelect($("sd-dur"), SEND_DUR, c.dur);
  for (const k of ["yes", "no"]) {
    fillSelect($(`sd-${k}-a`), SEND_ACT, c[k].a);
    $(`sd-${k}-t`).value = c[k].t;
    fillSelect($(`sd-${k}-m`), SEND_AGAIN, c[k].m);
  }
  $("sd-notify").checked = !!c.notify;
  renderSendKind();
  renderSendPreview();
  renderSendActive();
  renderSendLog();
}

function b64uToBytes(s) {
  const b = atob((s + "===".slice((s.length + 3) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(b, (ch) => ch.charCodeAt(0));
}

// Zgoda na powiadomienia + "adres" tego telefonu dla ekranu
async function pushSubscription() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    throw new Error(IS_IOS && !STANDALONE ? "ios" : "nosupport");
  }
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error("denied");
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(VAPID_PUB) });
  const j = sub.toJSON();
  return { e: j.endpoint, p: j.keys.p256dh, k: j.keys.auth };
}

function pushErrorText(e) {
  const m = e && e.message;
  if (m === "ios") return "Na iPhonie powiadomienia działają tylko w aplikacji otwartej z ikony na ekranie głównym";
  if (m === "denied") return "Powiadomienia są zablokowane – zezwól na nie w ustawieniach telefonu";
  if (m === "nosupport") return "Ten telefon / przeglądarka nie obsługuje powiadomień";
  return "Nie udało się włączyć powiadomień";
}

async function sendToScreen() {
  const c = sendCfg;
  const text = $("sd-text").value.trim();
  if (!text) { toast("Wpisz treść"); return; }
  if (!state.client || !state.connected) { toast("Brak połączenia z serwerem"); return; }
  const target = $("sd-target").value;
  const q = c.kind === "q";
  const obj = { cmd: "msg", id: Math.random().toString(36).slice(2, 10), tn: deviceName(target), text, tc: c.tc, c: c.c.slice(),
    snd: c.snd, fx: c.fx, dur: +c.dur, rep: +c.rep, q };
  if (q) for (const k of ["yes", "no"]) obj[k] = { a: c[k].a, t: c[k].t, m: +c[k].m };
  if (c.notify) {
    try { obj.push = await pushSubscription(); } catch (e) { toast(pushErrorText(e)); }
  }
  state.client.publish(`pm/dev/${target}/cmd`, JSON.stringify(obj), { qos: 1 }, (err) => {
    if (err) { toast("Nie udało się wysłać"); return; }
    toast(`Wysłano na ${deviceName(target).toLowerCase()} ✓`);
    addSendLog({ ev: "sent", q, dev: target, text });
  });
}

function setupSend() {
  sendCfg = loadSendCfg();
  const upd = (fn) => (e) => { fn(e.target.value); saveSendCfg(); renderSendKind(); renderSendPreview(); };
  $("sd-kind-msg").addEventListener("click", () => { sendCfg.kind = "msg"; saveSendCfg(); renderSendKind(); });
  $("sd-kind-q").addEventListener("click", () => { sendCfg.kind = "q"; saveSendCfg(); renderSendKind(); });
  $("sd-kind-photo").addEventListener("click", () => { sendCfg.kind = "photo"; saveSendCfg(); renderSendKind(); });
  $("sd-kind-draw").addEventListener("click", () => openDraw("full"));  // "wstecz" wraca tutaj
  $("sd-ph-send").addEventListener("click", (e) => {
    const t = $("sd-ph-target").value;
    sendPhoto(t === "all" ? allDeviceIds() : [t], e.currentTarget);
  });
  $("sd-text").addEventListener("input", upd((v) => { sendCfg.text = v; }));
  $("sd-tc").addEventListener("input", upd((v) => { sendCfg.tc = v; }));
  $("sd-c1").addEventListener("input", upd((v) => { sendCfg.c[0] = v; }));
  $("sd-c2").addEventListener("input", upd((v) => { sendCfg.c[1] = v; }));
  $("sd-snd").addEventListener("change", upd((v) => { sendCfg.snd = v; playAlertSound(v); }));
  $("sd-fx").addEventListener("change", upd((v) => { sendCfg.fx = v; }));
  $("sd-play").addEventListener("click", (e) => { e.preventDefault(); playAlertSound($("sd-snd").value); });
  $("sd-rep").addEventListener("change", upd((v) => { sendCfg.rep = +v; }));
  $("sd-dur").addEventListener("change", upd((v) => { sendCfg.dur = +v; }));
  for (const k of ["yes", "no"]) {
    $(`sd-${k}-a`).addEventListener("change", upd((v) => { sendCfg[k].a = v; }));
    $(`sd-${k}-t`).addEventListener("input", upd((v) => { sendCfg[k].t = v; }));
    $(`sd-${k}-m`).addEventListener("change", upd((v) => { sendCfg[k].m = +v; }));
  }
  $("sd-notify").addEventListener("change", async (e) => {
    sendCfg.notify = e.target.checked;
    saveSendCfg();
    if (!sendCfg.notify) return;
    try { await pushSubscription(); toast("Powiadomienia włączone ✓"); } catch (err) {
      toast(pushErrorText(err));
      sendCfg.notify = false; saveSendCfg(); e.target.checked = false;
    }
  });
  $("sd-send").addEventListener("click", sendToScreen);
  for (const [k] of UNDER) {
    const s = $(`under-${k}s`);
    $("under-" + k).addEventListener("change", sendUnder);
    s.addEventListener("change", sendUnder);
    s.addEventListener("focus", () => s.select());
    s.addEventListener("keydown", (e) => { if (e.key === "Enter") s.blur(); });
  }
  $("btn-send").addEventListener("click", openSend);
  $("btn-live").addEventListener("click", openLive);
  $("btn-live-back").addEventListener("click", () => history.back());  // -> popstate -> closeLive
  $("btn-send-back").addEventListener("click", () => history.back());  // -> popstate -> closeSend
}

function openSend() {
  sendOpen = true;
  $("sd-target").value = "";
  fillSelect($("sd-ph-target"), [["all", "Oba ekrany"], ...allDeviceIds().map((id) => [id, deviceName(id)])], $("sd-ph-target").value || "all");
  renderSend();
  history.pushState({ send: true }, "");
  show("view-send");
}

function closeSend() {
  sendOpen = false;
  $("photo-home").appendChild($("photo-editor"));
  show("view-main");
}

// ---------- podgląd obu ekranów na żywo (format klatki: live_view.h) ----------
// Ekran wysyła obraz tylko, gdy co kilka sekund dostaje "screen_watch".
const live = { open: false, timer: 0, el: {} };

function liveWatch(first) {
  if (!state.client || !state.connected) return;
  for (const id of Object.keys(live.el)) state.client.publish(`pm/dev/${id}/cmd`, JSON.stringify({ cmd: "screen_watch", first }), { qos: 0 });
}
function liveNotes() {
  for (const [id, e] of Object.entries(live.el)) {
    const online = (state.devices[id] || {}).online;
    e.note.textContent = !state.connected ? "Łączenie…" : !online ? "Offline" : e.off ? "Wyłączony" : e.got ? "" : "Wczytywanie…";
    e.cv.classList.toggle("dim", !!e.note.textContent);
  }
}
function liveStart() {
  liveStop();
  if (state.client && state.connected) state.client.subscribe("pm/dev/+/screen", { qos: 0 }, (err) => {
    if (err) toast("Nie udało się włączyć podglądu"); else liveWatch(true);
  });
  let n = 0;
  live.timer = setInterval(() => {
    if (++n % 5 === 0) liveWatch(Object.values(live.el).some((e) => !e.got));
    liveNotes();
  }, 1000);
  liveNotes();
}
function liveStop() {
  clearInterval(live.timer);
  if (state.client && state.connected) state.client.unsubscribe("pm/dev/+/screen");
}
function liveFrame(id, b) {
  const e = live.el[id];
  if (!live.open || !e || b.length < 2 || b[0] !== 1) return;
  e.off = b[1] === 1;
  if (!e.off) {
    const d = new Uint8ClampedArray(64 * 64 * 4);
    let p = 0;
    const put = (i) => {
      const v = b[i] | (b[i + 1] << 8);
      d[p++] = (v >> 11) * 255 / 31; d[p++] = ((v >> 5) & 63) * 255 / 63; d[p++] = (v & 31) * 255 / 31; d[p++] = 255;
    };
    for (let i = 2; i < b.length;) {
      const n = b[i++];
      if (n < 128) for (let k = 0; k <= n; k++, i += 2) put(i);
      else { for (let k = 0; k < n - 126; k++) put(i); i += 2; }
    }
    if (p !== d.length) return;  // uszkodzona klatka
    drawLedPreview(d, e.cv);
    e.got = true;
  }
  liveNotes();
}
function openLive() {
  live.open = true;
  live.el = {};
  $("lv-box").replaceChildren(...allDeviceIds().map((id) => {
    const card = document.createElement("div"), name = document.createElement("span"), wrap = document.createElement("div");
    const cv = document.createElement("canvas"), note = document.createElement("span");
    card.className = "card lv-card";
    name.className = "row-name";
    name.textContent = deviceName(id);
    wrap.className = "lv-wrap";
    cv.width = cv.height = 320;
    wrap.append(cv, note);
    card.append(name, wrap);
    live.el[id] = { cv, note, got: false, off: false };
    return card;
  }));
  history.pushState({ live: true }, "");
  show("view-live");
  liveStart();
}
function closeLive() {
  live.open = false;
  liveStop();
  show("view-main");
}

// zdarzenie z ekranu: zamknięcie wiadomości albo odpowiedź na pytanie
function onScreenEvent(id, d) {
  if (d && d.ev === "yt_find") { ytFound(d); return; }
  if (!d || (d.ev !== "closed" && d.ev !== "answer")) return;
  addSendLog({ ev: d.ev, a: d.a, by: d.by, dev: id, text: d.text || "" });
  if (d.ev === "answer") toast(`${deviceName(id)}: ${d.a === "tak" ? "TAK" : "NIE"} – „${d.text}”`);
  else if (d.by !== "aplikacja") toast(`${deviceName(id)}: zamknięto „${d.text}”`);
}

// ---------- rysowanie: cały ekran 64x64 (jak zdjęcie) albo pod zegarem 64x35 ----------
// Cały ekran: pm/dev/<id>/image. Pod zegarem: pm/dev/<id>/under_img (retained, "0" = usuń). Piksele RGB565.
const DRAW_W = 64, DRAW_H = { full: 64, under: 35 }, DRAW_SIZES = [1, 2, 3, 5], DRAW_UNDO = 50;
const dr = { open: false, mode: "full", tool: "pen", color: "#ffffff", size: 1, art: {}, z: 1, ox: 0, oy: 0, ptrs: new Map(), stroke: null, pinch: null };
const drH = () => DRAW_H[dr.mode];
const drArt = () => dr.art[dr.mode];

function loadDrawing(mode) {
  const n = DRAW_W * DRAW_H[mode];
  let px = null;
  try {
    const a = JSON.parse(localStorage.getItem(`pm_draw_${mode}`) || "null");
    if (Array.isArray(a) && a.length === n) px = Uint32Array.from(a);
    else if (mode === "under" && Array.isArray(a) && a.length === DRAW_W * 27) {  // rysunek sprzed 0.4.2: na środek (tak samo robi ekran)
      px = new Uint32Array(n);
      px.set(a, DRAW_W * 4);
    }
  } catch (e) { /* brak */ }
  return { px: px || new Uint32Array(n), undo: [], redo: [] };
}

function saveDrawing() {
  try { localStorage.setItem(`pm_draw_${dr.mode}`, JSON.stringify(Array.from(drArt().px))); } catch (e) { /* brak miejsca */ }
}

// Zapisane rysunki - wspólna lista dla wszystkich telefonów, osobno dla całego ekranu i spod zegara.
// Każdy rysunek to osobna wiadomość na serwerze (retained): pm/gallery/<full|under>/<id>, surowe RGB565
// (jak wysyłka na ekran); pusta wiadomość = usunięty. Pobieramy je tylko, gdy rysowanie jest otwarte.
const DRAW_SAVED_MAX = 12;
const gal = { full: new Map(), under: new Map(), sub: false, wait: null };
const GAL_TOPIC = "pm/gallery/#";

function galSubscribe(on) {
  if (!state.client || !state.connected) { gal.sub = false; return; }
  if (on && !gal.sub) state.client.subscribe(GAL_TOPIC, { qos: 1 });
  if (!on && gal.sub) state.client.unsubscribe(GAL_TOPIC);
  gal.sub = on;
}

function galMessage(topic, payload) {
  const [, , mode, id] = topic.split("/");
  if (!gal[mode] || !id) return;
  if (payload.length === DRAW_W * DRAW_H[mode] * 2) gal[mode].set(id, new Uint8Array(payload));
  else gal[mode].delete(id);
  if (dr.open && mode === dr.mode) renderSaved();
}

function pxTo565(px) {
  const bytes = new Uint8Array(px.length * 2);
  px.forEach((c, i) => {
    const v = ((c >> 19) & 31) << 11 | ((c >> 10) & 63) << 5 | ((c >> 3) & 31);
    bytes[2 * i] = v & 255; bytes[2 * i + 1] = v >> 8;
  });
  return bytes;
}
function px565ToRgb(b) {
  const px = new Uint32Array(b.length / 2);
  for (let i = 0; i < px.length; i++) {
    const v = b[2 * i] | b[2 * i + 1] << 8, r = v >> 11, g = (v >> 5) & 63, bl = v & 31;
    px[i] = ((r << 3) | (r >> 2)) << 16 | ((g << 2) | (g >> 4)) << 8 | ((bl << 3) | (bl >> 2));
  }
  return px;
}

function galSave(mode, bytes, okText) {
  if (!state.client || !state.connected) { toast("Brak połączenia z serwerem"); return; }
  if (bytes.every((v) => !v)) { toast("Pusty rysunek"); return; }
  const list = gal[mode];
  for (const b of list.values()) if (b.length === bytes.length && b.every((v, i) => v === bytes[i])) { toast("Już zapisany"); return; }
  if (list.size >= DRAW_SAVED_MAX) { toast(`Maks. ${DRAW_SAVED_MAX} – usuń któryś`); return; }
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  state.client.publish(`pm/gallery/${mode}/${id}`, bytes, { qos: 1, retain: true }, (err) => {
    if (err) { toast("Nie udało się zapisać"); return; }
    list.set(id, bytes);
    if (dr.open && mode === dr.mode) renderSaved();
    toast(okText);
  });
}

function saveDrawingCopy() { galSave(dr.mode, pxTo565(drArt().px), "Zapisano ✓"); }

// To, co jest teraz na ekranie: pod zegarem - kopia na serwerze, cały ekran - ekran odsyła swoje zdjęcie
function saveFromScreen(id) {
  if (!state.client || !state.connected) { toast("Brak połączenia z serwerem"); return; }
  if (gal.wait) return;
  const mode = dr.mode, topic = mode === "under" ? `pm/dev/${id}/under_img` : `pm/dev/${id}/image_cur`;
  const done = (bytes) => {
    if (!gal.wait) return;
    clearTimeout(gal.wait.timer);
    state.client.removeListener("message", gal.wait.fn);
    state.client.unsubscribe(topic);
    gal.wait = null;
    if (bytes === null) toast(mode === "under" ? "Brak rysunku pod zegarem" : "Ekran nie odpowiada – zaktualizuj go");
    else if (bytes.length !== DRAW_W * DRAW_H[mode] * 2) toast(mode === "under" ? "Brak rysunku pod zegarem" : "Brak zdjęcia na ekranie");
    else galSave(mode, bytes, `Zapisano z ekranu ✓`);
  };
  const fn = (t, payload) => { if (t === topic) done(new Uint8Array(payload)); };
  gal.wait = { fn, timer: setTimeout(() => done(null), mode === "under" ? 4000 : 7000) };
  state.client.on("message", fn);
  state.client.subscribe(topic, { qos: 1 }, () => {
    if (mode === "full") state.client.publish(`pm/dev/${id}/cmd`, JSON.stringify({ cmd: "image_get" }), { qos: 1 });
  });
}

function loadSavedDrawing(bytes) {
  if (bytes.length !== DRAW_W * drH() * 2) return;
  const before = drArt().px.slice();
  drArt().px.set(px565ToRgb(bytes));
  drawCommit(before);  // "Cofnij" wraca do tego, co było narysowane
  renderDrawUi();
  toast("Wczytano – możesz wysłać");
}

function deleteSavedDrawing(id) {
  if (!confirm("Usunąć zapisany rysunek? (z obu telefonów)")) return;
  if (!state.client || !state.connected) { toast("Brak połączenia z serwerem"); return; }
  const mode = dr.mode;
  state.client.publish(`pm/gallery/${mode}/${id}`, new Uint8Array(0), { qos: 1, retain: true }, (err) => {
    if (err) { toast("Nie udało się usunąć"); return; }
    gal[mode].delete(id);
    renderSaved();
  });
}

// rysunki zapisane w tym telefonie przez wersję 0.10.4 - przenieś na wspólną listę
function galMigrate() {
  for (const mode of ["full", "under"]) {
    const key = `pm_draw_saved_${mode}`;
    let list;
    try { list = JSON.parse(localStorage.getItem(key) || "null"); } catch (e) { list = null; }
    if (!Array.isArray(list) || !state.client || !state.connected) continue;
    const n = DRAW_W * DRAW_H[mode];
    list.slice().reverse().forEach((p, k) => {
      let bin;
      try { bin = atob(p); } catch (e) { return; }
      if (bin.length !== n * 3) return;
      const px = new Uint32Array(n);
      for (let i = 0; i < n; i++) px[i] = bin.charCodeAt(3 * i) << 16 | bin.charCodeAt(3 * i + 1) << 8 | bin.charCodeAt(3 * i + 2);
      const id = (Date.now() + k).toString(36) + "m" + k;
      state.client.publish(`pm/gallery/${mode}/${id}`, pxTo565(px), { qos: 1, retain: true });
    });
    localStorage.removeItem(key);
  }
}

function renderSaved() {
  const box = $("dr-saved"), h = drH(), n = DRAW_W * h;
  box.innerHTML = "";
  const ids = [...gal[dr.mode].keys()].sort().reverse();  // najnowsze pierwsze
  for (const id of ids) {
    const bytes = gal[dr.mode].get(id);
    if (bytes.length !== n * 2) continue;
    const px = px565ToRgb(bytes);
    const b = document.createElement("button");
    b.type = "button"; b.className = "dr-th"; b.setAttribute("aria-label", "Wczytaj rysunek");
    const cv = document.createElement("canvas");
    cv.width = DRAW_W; cv.height = h;
    const ctx = cv.getContext("2d"), img = ctx.createImageData(DRAW_W, h);
    px.forEach((c, i) => { img.data[4 * i] = c >> 16; img.data[4 * i + 1] = (c >> 8) & 255; img.data[4 * i + 2] = c & 255; img.data[4 * i + 3] = 255; });
    ctx.putImageData(img, 0, 0);
    const x = document.createElement("span");
    x.className = "x"; x.textContent = "×"; x.setAttribute("aria-label", "Usuń");
    x.addEventListener("click", (e) => { e.stopPropagation(); deleteSavedDrawing(id); });
    b.append(cv, x);
    b.addEventListener("click", () => loadSavedDrawing(bytes));
    box.appendChild(b);
  }
  const from = $("dr-from");
  from.innerHTML = "";
  for (const id of allDeviceIds()) {
    const c = document.createElement("button");
    c.type = "button"; c.className = "dr-from-btn";
    c.textContent = deviceName(id).replace(/^Ekran\s+/i, "");
    c.addEventListener("click", () => saveFromScreen(id));
    from.appendChild(c);
  }
}

function drawDot(x, y, color) {
  const px = drArt().px, o = (dr.size - 1) >> 1;
  for (let j = y - o; j < y - o + dr.size; j++) {
    for (let i = x - o; i < x - o + dr.size; i++) {
      if (i >= 0 && j >= 0 && i < DRAW_W && j < drH()) px[j * DRAW_W + i] = color;
    }
  }
}

function drawLine(x0, y0, x1, y1, color) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let k = 0; k <= n; k++) drawDot(Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), color);
}

function drawEllipse(x0, y0, x1, y1, color) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = Math.abs(x1 - x0) / 2, ry = Math.abs(y1 - y0) / 2;
  const n = Math.max(8, Math.ceil((rx + ry) * 8));
  for (let k = 0; k < n; k++) {
    const a = 2 * Math.PI * k / n;
    drawDot(Math.round(cx + rx * Math.cos(a)), Math.round(cy + ry * Math.sin(a)), color);
  }
}

function drawFill(x, y, color) {
  const px = drArt().px, h = drH(), from = px[y * DRAW_W + x];
  if (from === color) return;
  const todo = [[x, y]];
  while (todo.length) {
    const [i, j] = todo.pop();
    if (i < 0 || j < 0 || i >= DRAW_W || j >= h || px[j * DRAW_W + i] !== from) continue;
    px[j * DRAW_W + i] = color;
    todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
}

function renderDraw() {
  const cv = $("dr-canvas"), w = cv.clientWidth, h = w * drH() / DRAW_W, dpr = window.devicePixelRatio || 1;
  if (!w) return;
  const bw = Math.round(w * dpr), bh = Math.round(h * dpr);
  if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
  const ctx = cv.getContext("2d"), cell = bw / DRAW_W * dr.z, gap = cell >= 6 ? Math.max(1, Math.round(dpr / 2)) : 0;
  const px = drArt().px;
  ctx.fillStyle = "#1b1d24";  // siatka między diodami
  ctx.fillRect(0, 0, bw, bh);
  for (let y = Math.floor(dr.oy); y < Math.min(drH(), dr.oy + drH() / dr.z); y++) {
    for (let x = Math.floor(dr.ox); x < Math.min(DRAW_W, dr.ox + DRAW_W / dr.z); x++) {
      const l = Math.round((x - dr.ox) * cell), t = Math.round((y - dr.oy) * cell);
      ctx.fillStyle = "#" + px[y * DRAW_W + x].toString(16).padStart(6, "0");
      ctx.fillRect(l, t, Math.round((x + 1 - dr.ox) * cell) - l - gap, Math.round((y + 1 - dr.oy) * cell) - t - gap);
    }
  }
  $("dr-zoom").classList.toggle("hidden", dr.z === 1);
}

function renderDrawUi() {
  $("dr-full").classList.toggle("on", dr.mode === "full");
  $("dr-under").classList.toggle("on", dr.mode === "under");
  $("dr-canvas").style.aspectRatio = `${DRAW_W} / ${drH()}`;
  for (const b of document.querySelectorAll("[data-tool]")) b.classList.toggle("on", b.dataset.tool === dr.tool);
  for (const b of $("dr-sizes").children) b.classList.toggle("on", +b.dataset.size === dr.size);
  $("dr-undo").disabled = !drArt().undo.length;
  $("dr-redo").disabled = !drArt().redo.length;
  renderDrawDelete();
  renderDraw();
  renderSaved();
}

function drawTargets() {
  const t = $("dr-target").value;
  return t === "all" ? allDeviceIds() : [t];
}

function renderDrawDelete() {
  $("dr-delete").classList.toggle("hidden", dr.mode !== "under" || !drawTargets().some((id) => (state.devices[id] || {}).draw));
}

function renderDrawColor() {
  const set = (c) => { dr.color = c; if (dr.tool === "eraser" || dr.tool === "pick") dr.tool = "pen"; renderDrawUi(); };
  renderSwatches("dr-color", dr.color, set, set);
}

// miejsce dotknięcia -> dioda (poza krawędzią: wartości spoza zakresu, żeby kreska nie "kleiła się" do brzegu)
function drawCell(p) {
  const r = $("dr-canvas").getBoundingClientRect(), k = DRAW_W / dr.z / r.width;
  return [Math.floor(dr.ox + (p.x - r.left) * k), Math.floor(dr.oy + (p.y - r.top) * k)];
}

function drawStrokeTo(x, y) {
  const s = dr.stroke, px = drArt().px;
  const color = dr.tool === "eraser" ? 0 : parseInt(dr.color.slice(1), 16);
  const inside = x >= 0 && y >= 0 && x < DRAW_W && y < drH();
  if (dr.tool === "pick") {
    if (inside) s.picked = px[y * DRAW_W + x];
    return;
  }
  if (dr.tool === "fill") {
    if (!s.filled && inside) drawFill(x, y, color);
    s.filled = true;
  } else if (dr.tool === "pen" || dr.tool === "eraser") {
    drawLine(s.x, s.y, x, y, color);
    s.x = x; s.y = y;
  } else {
    px.set(s.before);
    if (dr.tool === "line") drawLine(s.x, s.y, x, y, color);
    else if (dr.tool === "circle") drawEllipse(s.x, s.y, x, y, color);
    else {
      drawLine(s.x, s.y, x, s.y, color); drawLine(x, s.y, x, y, color);
      drawLine(x, y, s.x, y, color); drawLine(s.x, y, s.x, s.y, color);
    }
  }
  renderDraw();
}

function drawCommit(before) {
  const a = drArt();
  if (before.every((v, i) => v === a.px[i])) return;
  a.undo.push(before);
  if (a.undo.length > DRAW_UNDO) a.undo.shift();
  a.redo = [];
  saveDrawing();
}

function drawView(z, ox, oy) {
  dr.z = Math.max(1, Math.min(8, z));
  if (dr.z < 1.05) dr.z = 1;
  dr.ox = Math.max(0, Math.min(DRAW_W - DRAW_W / dr.z, ox));
  dr.oy = Math.max(0, Math.min(drH() - drH() / dr.z, oy));
  renderDraw();
}

function pinchInfo() {
  const [a, b] = [...dr.ptrs.values()], r = $("dr-canvas").getBoundingClientRect();
  return { d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), mx: ((a.x + b.x) / 2 - r.left) / r.width * DRAW_W, my: ((a.y + b.y) / 2 - r.top) / r.width * DRAW_W };
}

function drawEnd(e) {
  if (!dr.ptrs.delete(e.pointerId)) return;
  if (dr.ptrs.size) return;  // po powiększaniu nie rysuj, dopóki nie puszczą oba palce
  dr.pinch = null;
  const s = dr.stroke;
  dr.stroke = null;
  if (!s) return;
  if (e.type === "pointercancel") { drArt().px.set(s.before); renderDraw(); return; }
  if (dr.tool === "pick" && s.picked !== undefined) {
    dr.color = "#" + s.picked.toString(16).padStart(6, "0");
    dr.tool = "pen";
    renderDrawColor();
  } else drawCommit(s.before);
  renderDrawUi();
}

function drawHistory(from, to) {
  const a = drArt();
  if (dr.stroke || !a[from].length) return;
  a[to].push(a.px.slice());
  a.px.set(a[from].pop());
  saveDrawing();
  renderDrawUi();
}

function setDrawMode(mode) {
  dr.mode = mode;
  if (!dr.art[mode]) dr.art[mode] = loadDrawing(mode);
  dr.z = 1; dr.ox = 0; dr.oy = 0; dr.stroke = null; dr.pinch = null; dr.ptrs.clear();
  renderDrawUi();
}

function openDraw(mode) {
  dr.open = true;
  fillSelect($("dr-target"), [["all", "Oba ekrany"], ...allDeviceIds().map((id) => [id, deviceName(id)])], $("dr-target").value || "all");
  history.pushState({ draw: true }, "");
  show("view-draw");
  galSubscribe(true);
  galMigrate();
  renderDrawColor();
  setDrawMode(mode);
}

function closeDraw() {
  dr.open = false;
  galSubscribe(false);
  show(state.openId ? "view-pulpit" : sendOpen ? "view-send" : "view-main");
}

function publishDrawing(payload, okText) {
  if (!state.client || !state.connected) { toast("Brak połączenia z serwerem"); return; }
  const under = dr.mode === "under", ids = drawTargets();
  let left = ids.length, failed = 0;
  $("dr-send").disabled = true;
  for (const id of ids) {
    const u = (state.devices[id] || {}).under;
    if (under && payload !== "0" && Number.isFinite(u) && !(u & 4)) {  // "Rysunek" wyłączony – włącz
      state.client.publish(`pm/dev/${id}/cmd`, JSON.stringify({ cmd: "under", d: true }), { qos: 1 });
    }
    state.client.publish(`pm/dev/${id}/${under ? "under_img" : "image"}`, payload, { qos: 1, retain: under }, (err) => {
      if (err) failed++;
      if (--left) return;
      $("dr-send").disabled = false;
      toast(failed ? "Nie udało się wysłać" : okText);
    });
  }
}

function sendDrawing() {
  const bytes = pxTo565(drArt().px);
  const hidden = dr.mode === "under" && state.sharedText && state.sharedText.text;
  publishDrawing(bytes, hidden ? "Wysłano – najpierw usuń wiadomość" : "Rysunek wysłany ✓");
}

function setupDraw() {
  for (const n of DRAW_SIZES) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "dr-btn"; b.dataset.size = n;
    b.setAttribute("aria-label", `Grubość ${n}`);
    b.innerHTML = `<i style="width:${2 + n * 3}px;height:${2 + n * 3}px"></i>`;
    b.addEventListener("click", () => { dr.size = n; renderDrawUi(); });
    $("dr-sizes").appendChild(b);
  }
  for (const b of document.querySelectorAll("[data-tool]")) b.addEventListener("click", () => { dr.tool = b.dataset.tool; renderDrawUi(); });
  const cv = $("dr-canvas");
  cv.addEventListener("pointerdown", (e) => {
    if (e.button || dr.ptrs.size >= 2) return;
    e.preventDefault();
    if (document.activeElement) document.activeElement.blur();
    cv.setPointerCapture(e.pointerId);
    dr.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (dr.ptrs.size === 2) {  // dwa palce: powiększanie i przesuwanie
      if (dr.stroke) { drArt().px.set(dr.stroke.before); dr.stroke = null; }
      const p = pinchInfo();
      dr.pinch = { d: p.d, z: dr.z, ax: dr.ox + p.mx / dr.z, ay: dr.oy + p.my / dr.z };
      renderDraw();
      return;
    }
    const [x, y] = drawCell({ x: e.clientX, y: e.clientY });
    dr.stroke = { x, y, before: drArt().px.slice() };
    drawStrokeTo(x, y);
  });
  cv.addEventListener("pointermove", (e) => {
    if (!dr.ptrs.has(e.pointerId)) return;
    dr.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (dr.pinch) {
      if (dr.ptrs.size < 2) return;
      const p = pinchInfo(), z = Math.max(1, Math.min(8, dr.pinch.z * p.d / dr.pinch.d));
      drawView(z, dr.pinch.ax - p.mx / z, dr.pinch.ay - p.my / z);
    } else if (dr.stroke) drawStrokeTo(...drawCell({ x: e.clientX, y: e.clientY }));
  });
  cv.addEventListener("pointerup", drawEnd);
  cv.addEventListener("pointercancel", drawEnd);
  $("dr-zoom").addEventListener("click", () => drawView(1, 0, 0));
  $("dr-undo").addEventListener("click", () => drawHistory("undo", "redo"));
  $("dr-redo").addEventListener("click", () => drawHistory("redo", "undo"));
  $("dr-clear").addEventListener("click", () => {
    const before = drArt().px.slice();
    drArt().px.fill(0);
    drawCommit(before);
    renderDrawUi();
  });
  $("dr-full").addEventListener("click", () => setDrawMode("full"));
  $("dr-under").addEventListener("click", () => setDrawMode("under"));
  $("dr-target").addEventListener("change", renderDrawDelete);
  $("dr-send").addEventListener("click", sendDrawing);
  $("dr-save").addEventListener("click", saveDrawingCopy);
  $("dr-delete").addEventListener("click", () => publishDrawing("0", "Rysunek usunięty ✓"));
  $("btn-draw-full").addEventListener("click", () => openDraw("full"));
  $("btn-draw-back").addEventListener("click", () => history.back());  // -> popstate -> closeDraw
  window.addEventListener("resize", () => { if (dr.open) renderDraw(); });
}

// ---------- Spotify: podgląd, co gra (bez sterowania) ----------
// Ekran pyta Spotify swojego właściciela i wysyła stan na pm/dev/<id>/spotify (spotify.h).
// Logowanie (PKCE) robi aplikacja, a klucz odświeżania wysyła tylko do ekranu (komenda spotify_token).
const SPOTIFY_CLIENT_ID = "99e1dc0e93474317ae6f20d8006ebc21";  // Client ID aplikacji z developer.spotify.com (publiczny, nie jest hasłem)
const SP_REDIRECT = location.origin + "/";
const SP_PKCE_KEY = "pm_sp_pkce";
const sp = { open: false, tab: 0, sub: false, data: {}, timer: 0, bg: {} };

function spIds() {
  const own = state.device || allDeviceIds()[0];
  const other = allDeviceIds().find((id) => id !== own) || own;
  return [other, own];  // najpierw druga osoba, potem moje
}

function spSubscribe(on) {
  if (!state.client || !state.connected) { sp.sub = false; return; }
  if (on && !sp.sub) state.client.subscribe("pm/dev/+/spotify", { qos: 1 });
  if (!on && sp.sub) state.client.unsubscribe("pm/dev/+/spotify");
  sp.sub = on;
}

function spMessage(id, data) {
  sp.data[id] = data && typeof data === "object" ? data : null;
  if (sp.open) renderSpotify();
}

// podgląd jest od razu w opcjach aplikacji ekranu "Spotify" (pod "Pokaż na wszystkich ekranach")
function openSpotify() {
  sp.open = true;
  sp.tab = 0;
  spSubscribe(true);
  renderSpotify();
  clearInterval(sp.timer);
  sp.timer = setInterval(spTick, 1000);
}

function closeSpotify() {
  sp.open = false;
  clearInterval(sp.timer);
  spSubscribe(false);
}

const spTime = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

const SP_OWNERS = { "6474": "Patryk", "6300": "Madzia" };  // imiona właścicieli ekranów
function spName(id) {
  const d = sp.data[id];
  return SP_OWNERS[id] || (d && d.u) || deviceName(id).replace(/^Ekran\s+/i, "").replace(/^./, (c) => c.toUpperCase());
}

// postęp utworu liczony w telefonie od chwili pomiaru (ekran wysyła stan tylko przy zmianach)
function spProgress(d) {
  if (!d || !d.d) return 0;
  const p = (d.p || 0) + (d.on && d.ts ? Date.now() - d.ts : 0);
  return Math.min(p, d.d);
}

function spTick() {
  if (!sp.open) return;
  const d = sp.data[spIds()[sp.tab]];
  const bar = document.querySelector(".sp-bar i"), cur = $("sp-cur");
  if (!bar || !cur || !d || !d.on) return;
  const p = spProgress(d);
  bar.style.width = `${(100 * p / d.d).toFixed(2)}%`;
  cur.textContent = spTime(p);
}

// kolor tła z okładki (jak w Spotify); gdy serwer okładek nie pozwala odczytać pikseli - szary
function spCoverColor(url) {
  if (!url || sp.bg[url]) return;
  sp.bg[url] = "pending";
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    try {
      const c = document.createElement("canvas");
      c.width = c.height = 16;
      const x = c.getContext("2d");
      x.drawImage(img, 0, 0, 16, 16);
      const px = x.getImageData(0, 0, 16, 16).data;
      let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < px.length; i += 4) {
        const mx = Math.max(px[i], px[i + 1], px[i + 2]), mn = Math.min(px[i], px[i + 1], px[i + 2]);
        const w = 1 + (mx - mn) / 32;  // kolorowe piksele ważą więcej niż szare
        r += px[i] * w; g += px[i + 1] * w; b += px[i + 2] * w; n += w;
      }
      r /= n; g /= n; b /= n;
      const k = 150 / Math.max(r, g, b, 1);  // przyciemnione, żeby biały tekst był czytelny
      sp.bg[url] = `rgb(${Math.round(Math.min(r * k, 150))}, ${Math.round(Math.min(g * k, 150))}, ${Math.round(Math.min(b * k, 150))})`;
    } catch (e) { sp.bg[url] = "#4a4a4a"; }
    if (sp.open) renderSpotify();
  };
  img.onerror = () => { sp.bg[url] = "#4a4a4a"; if (sp.open) renderSpotify(); };
  img.src = url;
}

function spEl(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function renderSpotify() {
  const ids = spIds();
  for (let i = 0; i < 2; i++) {
    const t = $(`sp-tab-${i}`);
    t.textContent = spName(ids[i]);
    t.classList.toggle("on", sp.tab === i);
  }
  const id = ids[sp.tab], own = sp.tab === 1, d = sp.data[id];
  const card = $("sp-card");
  card.innerHTML = "";
  card.style.removeProperty("--sp-bg");
  const st = d ? d.st : "brak";
  const msg = (text, btn) => {
    const box = spEl("div", "sp-empty");
    box.append(spEl("div", "sp-logo"), spEl("p", "", text));
    if (btn) box.appendChild(btn);
    card.appendChild(box);
  };
  const loginBtn = (label) => {
    const b = spEl("button", "sp-login", label);
    b.type = "button";
    b.addEventListener("click", () => spLogin(id));
    return b;
  };
  if (st === "brak" || st === "login") {
    if (own) msg(st === "login" ? "Połączenie wygasło" : "Nie połączono", loginBtn(st === "login" ? "Połącz ponownie" : "Połącz ze Spotify"));
    else msg(st === "login" ? "Połączenie wygasło" : "Nie połączono");
    return;
  }
  if (!d.t) {
    msg(st === "limit" ? "Spotify chwilowo ogranicza zapytania" : st === "err" ? "Brak połączenia ze Spotify" : "Nic nie gra");
    if (own) card.appendChild(spOffBtn(id));
    return;
  }
  const stale = d.on && d.ts && Date.now() - d.ts > 3 * 60 * 1000;  // ekran przestał wysyłać
  const on = d.on && !stale, ended = !!d.end;
  if (d.img) spCoverColor(d.img);
  const bg = sp.bg[d.img];
  if (bg && bg !== "pending") card.style.setProperty("--sp-bg", bg);
  const top = spEl("div", "sp-top");
  top.append(spEl("span", "", on ? (d.ty === "episode" ? "PODCAST U" : "GRA TERAZ U") : ended ? "OSTATNIO U" : "WSTRZYMANE U"), spEl("b", "", spName(id)));
  const cover = spEl("div", "sp-cover");
  if (d.img) {
    const im = spEl("img");
    im.src = d.img; im.alt = "";
    cover.appendChild(im);
  }
  if (!on) cover.appendChild(spEl("div", "sp-ov pause"));  // jak na ekranie: nie gra = znak pauzy
  const info = spEl("div", "sp-info");
  const txt = spEl("div", "sp-txt");
  txt.append(spEl("div", "sp-title", d.t), spEl("div", "sp-artist", d.a || d.al || ""));
  info.appendChild(txt);
  if (on) {
    const eq = spEl("div", "sp-eq");
    eq.append(spEl("i"), spEl("i"), spEl("i"));
    info.appendChild(eq);
  }
  const p = spProgress(d);
  const bar = spEl("div", "sp-bar");
  const fill = spEl("i");
  fill.style.width = d.d ? `${(100 * p / d.d).toFixed(2)}%` : "0";
  bar.appendChild(fill);
  const times = spEl("div", "sp-times");
  const cur = spEl("span", "", spTime(p));
  cur.id = "sp-cur";
  times.append(cur, spEl("span", "", d.d ? spTime(d.d) : ""));
  const state_ = spEl("div", "sp-state" + (on ? " on" : ""), on ? "Odtwarzanie" : ended ? "Nic nie gra" : stale ? "Brak nowych danych" : "Wstrzymane");
  card.append(top, cover, info, bar, times, state_);
  if (d.al && d.ty !== "episode") card.appendChild(spEl("div", "sp-album", d.al));
  if (own) card.appendChild(spOffBtn(id));
}

function spOffBtn(id) {
  const b = spEl("button", "sp-off", "Odłącz Spotify");
  b.type = "button";
  b.addEventListener("click", () => {
    if (!confirm("Odłączyć Spotify od tego ekranu?")) return;
    sendCmdTo(id, { cmd: "spotify_off" }, "Odłączono");
  });
  return b;
}

function sendCmdTo(id, obj, okText) {
  if (!state.client || !state.connected) { toast("Brak połączenia z serwerem"); return; }
  state.client.publish(`pm/dev/${id}/cmd`, JSON.stringify(obj), { qos: 1 }, (err) => toast(err ? "Nie udało się wysłać" : okText));
}

const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function spLogin(dev) {
  if (!SPOTIFY_CLIENT_ID) { toast("Brak Client ID Spotify w aplikacji"); return; }
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(48)));
  const challenge = b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
  const st = b64url(crypto.getRandomValues(new Uint8Array(12)));
  localStorage.setItem(SP_PKCE_KEY, JSON.stringify({ v: verifier, st, dev, t: Date.now() }));
  const q = new URLSearchParams({
    response_type: "code", client_id: SPOTIFY_CLIENT_ID, redirect_uri: SP_REDIRECT, state: st,
    scope: "user-read-currently-playing user-read-playback-state", code_challenge_method: "S256", code_challenge: challenge,
  });
  location.href = `https://accounts.spotify.com/authorize?${q}`;
}

// Powrót ze strony Spotify: ?code=...&state=... -> klucz odświeżania -> do ekranu (tylko tam jest zapisany)
async function spHandleRedirect() {
  const q = new URLSearchParams(location.search);
  if (!q.has("state") || !(q.has("code") || q.has("error"))) return;
  history.replaceState(null, "", location.pathname + location.hash);
  let pk = null;
  try { pk = JSON.parse(localStorage.getItem(SP_PKCE_KEY) || "null"); } catch (e) { pk = null; }
  localStorage.removeItem(SP_PKCE_KEY);
  if (q.has("error")) { toast("Spotify: anulowano"); return; }
  if (!pk || pk.st !== q.get("state")) { toast("Spotify: spróbuj połączyć jeszcze raz"); return; }
  let rt = "";
  try {
    const r = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "authorization_code", code: q.get("code"), redirect_uri: SP_REDIRECT, client_id: SPOTIFY_CLIENT_ID, code_verifier: pk.v }),
    });
    const j = await r.json();
    rt = j.refresh_token || "";
    if (!rt) throw new Error(j.error_description || j.error || r.status);
  } catch (e) { toast(`Spotify: błąd logowania (${e.message})`); return; }
  for (let i = 0; i < 60 && !(state.client && state.connected); i++) await new Promise((res) => setTimeout(res, 500));
  if (!state.client || !state.connected) { toast("Brak połączenia z serwerem – połącz ponownie"); return; }
  state.client.publish(`pm/dev/${pk.dev}/cmd`, JSON.stringify({ cmd: "spotify_token", rt, cid: SPOTIFY_CLIENT_ID }), { qos: 1 }, (err) => {
    toast(err ? "Nie udało się wysłać do ekranu" : "Spotify połączone ✓");
  });
  if (state.openId !== "spotify") openPulpit("spotify");
  sp.tab = 1;
  renderSpotify();
}

// ---------- start ----------

function init() {
  applyTheme();  // kolor zapamiętany dla ostatnio wybranego ekranu - od razu, bez mignięcia
  $("app-version").textContent = APP_VERSION;
  $("app-version-2").textContent = APP_VERSION + (STANDALONE ? " · z ikony" : " · w przeglądarce");
  $("btn-settings").addEventListener("click", () => { askManualUpdates(); renderDevices(); renderScheduleSummary(); renderTheme(); show("view-settings"); });
  $("btn-back").addEventListener("click", () => show("view-main"));
  $("btn-pulpit-back").addEventListener("click", () => history.back());  // -> popstate -> closePulpit
  $("pulpit-on").addEventListener("change", (e) => {
    const it = state.items.find((i) => i.id === state.openId);
    if (!it) return;
    it.on = e.target.checked;
    save();
    renderList();
    e.target.checked = it.on;  // save() może z powrotem włączyć zegar
  });
  $("btn-show-now").addEventListener("click", () => {
    sendCmd({ cmd: "pulpit", value: state.openId }, "Pokazano na ekranie ✓");
  });
  $("btn-show-all").addEventListener("click", () => {
    if (!state.client || !state.connected) { toast("Brak połączenia z serwerem"); return; }
    const ids = [...new Set([...Object.keys(KNOWN), ...Object.keys(state.devices)])];
    let left = ids.length, failed = 0;
    for (const id of ids) {
      state.client.publish(`pm/dev/${id}/cmd`, JSON.stringify({ cmd: "pulpit", value: state.openId }), { qos: 1 }, (err) => {
        if (err) failed++;
        if (--left === 0) toast(failed ? "Nie udało się wysłać do wszystkich ekranów" : "Pokazano na wszystkich ekranach ✓");
      });
    }
  });
  $("btn-msg-send").addEventListener("click", sendMessage);
  $("photo-file").addEventListener("change", (e) => {
    if (e.target.files && e.target.files[0]) loadPhoto(e.target.files[0]);
    e.target.value = "";
  });
  $("btn-deco").addEventListener("click", () => {
    const open = $("deco-list").classList.toggle("hidden") === false;
    $("btn-deco").setAttribute("aria-expanded", open);
  });
  for (const [k] of DECO) $("deco-" + k).addEventListener("change", sendDeco);
  $("btn-photo-send").addEventListener("click", (e) => sendPhoto(allDeviceIds(), e.currentTarget));
  setupPhotoAdjust();
  setupDraw();
  setupPogoda();
  setupOdliczanie();
  setupWynik();
  setupSend();
  $("btn-wifi-add").addEventListener("click", () => addWifi(false));
  $("btn-wifi-add-all").addEventListener("click", () => addWifi(true));
  $("vivid").addEventListener("input", (e) => { vividAt = Date.now(); $("vivid-val").textContent = `${e.target.value}%`; });
  $("vivid").addEventListener("change", sendVivid);
  $("btn-photo-delete").addEventListener("click", () => {
    if (!confirm("Usunąć ze wszystkich ekranów?")) return;
    if (state.client && state.connected) clearPhotoChoice();
    cmdAll({ cmd: "photo_delete" }, "Usunięte z ekranów ✓");
  });
  // harmonogram jasności
  $("btn-schedule").addEventListener("click", openSchedule);
  $("btn-alerts").addEventListener("click", openAlerts);
  $("btn-cat-yt").addEventListener("click", () => openCat("yt"));
  $("btn-cat-teams").addEventListener("click", () => openCat("teams"));
  $("sp-tab-0").addEventListener("click", () => { sp.tab = 0; renderSpotify(); });
  $("sp-tab-1").addEventListener("click", () => { sp.tab = 1; renderSpotify(); });
  spHandleRedirect();
  $("btn-fav-alerts").addEventListener("click", () => openCat("teams"));
  $("btn-yt-back").addEventListener("click", () => history.back());  // -> popstate -> closeCat
  $("btn-teams-back").addEventListener("click", () => history.back());
  $("yt-find").addEventListener("click", ytFind);
  $("yt-q").addEventListener("keydown", (e) => { if (e.key === "Enter") ytFind(); });
  $("btn-alerts-back").addEventListener("click", () => history.back());  // -> popstate -> closeAlerts
  $("al-vol").addEventListener("change", () => playAlertSound(alertType("proba").snd));
  $("al-vol").addEventListener("input", (e) => { alertsCfg.vol = +e.target.value; $("al-vol-val").textContent = alertsCfg.vol ? `${alertsCfg.vol} %` : "wyciszone"; saveAlerts(); });
  $("btn-schedule-back").addEventListener("click", () => history.back());  // -> popstate -> closeSchedule
  $("btn-tl-add").addEventListener("click", addTlPoint);
  $("btn-tl-save").addEventListener("click", () => publishSchedule([state.device], tlSorted(), "Zapisano na ekranie ✓"));
  $("btn-tl-save-all").addEventListener("click", () => publishSchedule(allDeviceIds(), tlSorted(), "Zapisano na wszystkich ekranach ✓"));
  $("btn-tl-clear").addEventListener("click", () => {
    if (!confirm("Usunąć harmonogram z tego ekranu? Jasność będzie ustawiać się automatycznie.")) return;
    tl.points = [];
    publishSchedule([state.device], [], "Harmonogram usunięty ✓");
    renderSchedule();
  });

  // systemowy przycisk/gest "wstecz" wraca z podstron
  // tag NFC / link zeskanowany, gdy aplikacja jest już otwarta: zmienia się tylko końcówka adresu
  window.addEventListener("hashchange", () => { if (location.hash.length > 1) location.reload(); });
  window.addEventListener("popstate", () => {
    if (dr.open) closeDraw();
    else if (cat) closeCat();
    else if (state.openId) closePulpit();
    else if (sendOpen) closeSend();
    else if (live.open) closeLive();
    else if (alertsOpen) closeAlerts();
    else if (tl.open) {
      if (tl.dirty && !confirm("Zmiany w harmonogramie nie są zapisane. Wyjść bez zapisywania?")) {
        history.pushState({ schedule: true }, "");
        return;
      }
      closeSchedule();
    }
  });
  $("btn-forget").addEventListener("click", () => {
    if (!confirm("Usunąć dostęp do ekranów z tego telefonu? Żeby wrócić, trzeba będzie znowu zeskanować kod QR.")) return;
    localStorage.removeItem(STORE_KEY);
    localStorage.removeItem(DEVICE_KEY);
    history.replaceState(null, "", location.pathname);  // dostęp z adresu też znika
    if (state.client) state.client.end(true);
    show("view-nokey");
  });

  checkAppVersion();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) checkAppVersion(); });
  document.addEventListener("visibilitychange", () => {  // telefon zablokowany = nie pobieraj obrazu
    if (!live.open) return;
    if (document.hidden) liveStop(); else liveStart();
  });
  $("btn-scan").addEventListener("click", startScan);
  $("btn-scan-stop").addEventListener("click", stopScan);

  const acc = readAccess();
  if (!acc) { show("view-nokey"); return; }

  state.device = localStorage.getItem(DEVICE_KEY);
  if (!loadItems(state.device)) listWait();
  renderList();
  setupSortable();
  renderHeader();
  renderConn();
  show("view-main");
  connect(acc);

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}


init();
