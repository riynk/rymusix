import { YouTubeEmbedPlayer } from "./player.js";
import { loadCollections, loadNavigation, saveCollections, saveNavigation, sanitizeTrack } from "./storage.js";

const NAV = [
  { id: "home", label: "Beranda", icon: "⌂", title: "Temukan ruang untuk musik.", description: "Cari lagu. Pilih. Dengarkan di sini." },
  { id: "explore", label: "Jelajahi", icon: "⌕", title: "Temukan musik.", description: "Jelajahi lagu dari katalog YouTube Music." },
  { id: "library", label: "Perpustakaan", icon: "♡", title: "Musik yang kamu simpan.", description: "Lagu disukai dan riwayat di browser ini." },
  { id: "playlists", label: "Playlist", icon: "▤", title: "Susun koleksimu.", description: "Buat playlist sederhana dari lagu yang ditemukan." },
  { id: "queue", label: "Antrean", icon: "≋", title: "Urutan berikutnya.", description: "Atur lagu yang menunggu untuk diputar." },
];
const NAV_IDS = NAV.map((item) => item.id);
const DEFAULT_NAV = ["home", "explore", "library", "playlists"];
const $ = (selector) => document.querySelector(selector);
const state = {
  ...loadCollections(),
  page: "home",
  navigation: loadNavigation(NAV_IDS, DEFAULT_NAV),
  libraryTab: "liked",
  current: null,
  playing: false,
  searchToken: 0,
  searchType: "song",
  lastQuery: "",
  settingsDraft: [],
  settingsCount: 4,
  playlistOpen: null,
};
const playerStatus = $("#player-status");
const player = new YouTubeEmbedPlayer("youtube-player", {
  onStateChange: (code) => {
    state.playing = code === 1;
    $("#dock-toggle").textContent = state.playing ? "Ⅱ" : "▶";
    $("#playing-mark").classList.toggle("is-playing", state.playing);
    if (code === 0) playNext();
    if (code === 1) {
      playerStatus.textContent = "Sedang diputar melalui YouTube.";
      if (state.current) {
        state.history = [state.current, ...state.history.filter((item) => item.id !== state.current.id)].slice(0, 60);
        saveAll();
        renderHome();
        renderLibrary();
      }
    }
    if (code === 2) playerStatus.textContent = "Pemutaran dijeda.";
  },
  onError: (error) => {
    playerStatus.textContent = error instanceof Error ? error.message : "Pemutar YouTube tidak dapat digunakan.";
  },
});
let progressTimer;

function announce(message) {
  $("#app-status").textContent = message;
}
function saveAll() {
  if (!saveCollections(state)) announce("Penyimpanan browser penuh atau tidak tersedia.");
}
function timeLabel(value) {
  const seconds = Math.max(0, Math.floor(Number(value) || 0));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
function artwork(track) {
  return track.artworkUrl || `https://i.ytimg.com/vi/${track.id}/hqdefault.jpg`;
}
function isLiked(track) {
  return state.liked.some((item) => item.id === track.id);
}
function actionButton(label, title, handler, extra = "") {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `track-action ${extra}`.trim();
  button.textContent = label;
  button.title = title;
  button.setAttribute("aria-label", title);
  button.addEventListener("click", handler);
  return button;
}
function trackRow(track, options = {}, index = 0) {
  const row = document.createElement("article");
  row.className = "track-row";
  const img = document.createElement("img");
  img.className = "track-artwork";
  img.src = artwork(track);
  img.alt = "";
  img.loading = "lazy";
  img.referrerPolicy = "no-referrer";
  img.onerror = () => { img.removeAttribute("src"); img.classList.add("artwork-fallback"); };
  const main = document.createElement("button");
  main.type = "button";
  main.className = "track-main";
  const title = document.createElement("strong");
  title.textContent = track.title;
  const subtitle = document.createElement("span");
  subtitle.textContent = [track.artist, track.album].filter(Boolean).join(" · ") || "Artis tidak diketahui";
  main.append(title, subtitle);
  main.addEventListener("click", () => {
    if (options.queue) {
      state.queue.splice(index, 1);
      saveAll();
      renderQueue();
    }
    playTrack(track);
  });
  const duration = document.createElement("span");
  duration.className = "track-duration";
  duration.textContent = track.duration || (track.durationSec ? timeLabel(track.durationSec) : "");
  const actions = document.createElement("div");
  actions.className = "track-actions";
  if (options.queue) {
    actions.append(actionButton("↑", "Naikkan lagu dalam antrean", () => moveQueueItem(index, -1)));
    actions.append(actionButton("↓", "Turunkan lagu dalam antrean", () => moveQueueItem(index, 1)));
    actions.append(actionButton("×", "Hapus dari antrean", () => removeQueueItem(track.id)));
  } else {
    actions.append(actionButton("＋", "Tambahkan ke antrean", () => addToQueue(track)));
    const liked = actionButton(isLiked(track) ? "♥" : "♡", "Sukai lagu", () => toggleLike(track), isLiked(track) ? "is-liked" : "");
    actions.append(liked);
    if (options.playlistId) {
      actions.append(actionButton("×", "Hapus dari playlist", () => removeFromPlaylist(options.playlistId, track.id)));
    } else {
      actions.append(actionButton("▤", "Tambahkan ke playlist", () => addTrackToPlaylist(track)));
    }
  }
  row.append(img, main, duration, actions);
  return row;
}
function renderList(host, tracks, emptyText, options) {
  host.replaceChildren();
  host.classList.toggle("empty-message", tracks.length === 0);
  if (!tracks.length) {
    host.textContent = emptyText;
    return;
  }
  tracks.forEach((track, index) => host.append(trackRow(track, options, index)));
}
function renderNav() {
  for (const host of [$("#desktop-nav"), $("#mobile-nav")]) {
    host.replaceChildren();
    host.style.gridTemplateColumns = `repeat(${state.navigation.length}, minmax(0, 1fr))`;
    for (const id of state.navigation) {
      const item = NAV.find((entry) => entry.id === id);
      if (!item) continue;
      const button = document.createElement("button");
      button.type = "button";
      button.className = `nav-item ${state.page === id ? "is-active" : ""}`;
      button.dataset.page = id;
      button.setAttribute("aria-current", state.page === id ? "page" : "false");
      const icon = document.createElement("span");
      icon.className = "nav-symbol";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = item.icon;
      const label = document.createElement("span");
      label.textContent = item.label;
      button.append(icon, label);
      host.append(button);
    }
  }
}
function setPage(page) {
  const item = NAV.find((entry) => entry.id === page);
  if (!item) return;
  state.page = page;
  document.querySelectorAll("[data-view]").forEach((view) => { view.hidden = view.dataset.view !== page; });
  $("#page-title").textContent = item.title;
  $("#page-description").textContent = item.description;
  $("#page-index").textContent = `${String(state.navigation.indexOf(page) + 1).padStart(2, "0")} / ${String(state.navigation.length).padStart(2, "0")}`;
  document.title = `RYMUSIX — ${item.label}`;
  renderNav();
  if (page === "home") renderHome();
  if (page === "library") renderLibrary();
  if (page === "playlists") renderPlaylists();
  if (page === "queue") renderQueue();
}
function renderHome() {
  renderList($("#home-recent"), state.history.slice(0, 4), "Riwayat akan muncul setelah kamu memutar lagu.");
}
function renderLibrary() {
  const tracks = state.libraryTab === "liked" ? state.liked : state.history;
  renderList($("#library-list"), tracks, state.libraryTab === "liked" ? "Belum ada lagu yang disukai." : "Belum ada riwayat pemutaran.");
  document.querySelectorAll("[data-library-tab]").forEach((button) => button.classList.toggle("active", button.dataset.libraryTab === state.libraryTab));
}
function renderQueue() {
  renderList($("#queue-list"), state.queue, "Antrean masih kosong.", { queue: true });
  renderNext();
}
function renderNext() {
  const host = $("#up-next-list");
  host.replaceChildren();
  host.classList.toggle("empty-message", state.queue.length === 0);
  if (!state.queue.length) { host.textContent = "Belum ada lagu di antrean."; return; }
  state.queue.slice(0, 4).forEach((track, index) => {
    const button = document.createElement("button");
    button.className = "up-next-row";
    button.type = "button";
    const img = document.createElement("img");
    img.className = "up-next-artwork";
    img.src = artwork(track);
    img.alt = "";
    const copy = document.createElement("span");
    const title = document.createElement("strong");
    title.textContent = track.title;
    const artist = document.createElement("small");
    artist.textContent = track.artist || "Artis tidak diketahui";
    copy.append(title, artist);
    button.append(img, copy);
    button.addEventListener("click", () => {
      state.queue.splice(index, 1);
      saveAll();
      playTrack(track);
      renderNext();
    });
    host.append(button);
  });
}
function renderPlaylists() {
  const grid = $("#playlist-grid");
  grid.replaceChildren();
  grid.hidden = Boolean(state.playlistOpen);
  $("#playlist-detail").hidden = !state.playlistOpen;
  state.playlists.forEach((playlist, index) => {
    const card = document.createElement("button");
    card.className = "playlist-card";
    card.type = "button";
    const number = document.createElement("small");
    number.textContent = `KOLEKSI ${String(index + 1).padStart(2, "0")}`;
    const name = document.createElement("strong");
    name.textContent = playlist.name;
    const count = document.createElement("small");
    count.textContent = `${playlist.tracks.length} lagu`;
    card.append(number, name, count);
    card.addEventListener("click", () => openPlaylist(playlist.id));
    grid.append(card);
  });
  if (!state.playlists.length) {
    const empty = document.createElement("p");
    empty.className = "empty-message";
    empty.textContent = "Buat playlist pertamamu dari lagu yang kamu temukan.";
    grid.append(empty);
  }
  if (state.playlistOpen) {
    const playlist = state.playlists.find((item) => item.id === state.playlistOpen);
    if (!playlist) { state.playlistOpen = null; renderPlaylists(); return; }
    $("#playlist-title").textContent = playlist.name;
    $("#playlist-count").textContent = `${playlist.tracks.length} lagu`;
    renderList($("#playlist-tracks"), playlist.tracks, "Playlist ini belum berisi lagu.", { playlistId: playlist.id });
  }
}
function openPlaylist(id) {
  state.playlistOpen = id;
  renderPlaylists();
}
function addToQueue(track) {
  if (state.queue.some((item) => item.id === track.id)) {
    announce("Lagu sudah ada di antrean.");
    return;
  }
  state.queue.push(track);
  saveAll();
  renderNext();
  if (state.page === "queue") renderQueue();
  announce("Lagu ditambahkan ke antrean.");
}
function removeQueueItem(trackId) {
  state.queue = state.queue.filter((item) => item.id !== trackId);
  saveAll();
  renderQueue();
  announce("Lagu dihapus dari antrean.");
}
function moveQueueItem(index, direction) {
  const target = index + direction;
  if (target < 0 || target >= state.queue.length) return;
  [state.queue[index], state.queue[target]] = [state.queue[target], state.queue[index]];
  saveAll();
  renderQueue();
}
function toggleLike(track) {
  state.liked = isLiked(track) ? state.liked.filter((item) => item.id !== track.id) : [track, ...state.liked].slice(0, 200);
  saveAll();
  renderLibrary();
  renderHome();
  if (state.page === "explore") renderResults(state.searchResults || [], state.searchType);
  announce(isLiked(track) ? "Lagu disukai." : "Lagu dihapus dari daftar disukai.");
}
function addTrackToPlaylist(track) {
  state.pendingTrack = track;
  if (!state.playlists.length) {
    openPlaylistDialog();
    return;
  }
  if (state.playlists.length === 1) {
    addPendingTrackToPlaylist(state.playlists[0].id);
    return;
  }
  const host = $("#playlist-picker-options");
  host.replaceChildren();
  for (const playlist of state.playlists) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "playlist-picker-option";
    const name = document.createElement("strong");
    name.textContent = playlist.name;
    const count = document.createElement("span");
    count.textContent = `${playlist.tracks.length} lagu`;
    button.append(name, count);
    button.addEventListener("click", () => addPendingTrackToPlaylist(playlist.id));
    host.append(button);
  }
  $("#playlist-picker-dialog").showModal();
}
function addPendingTrackToPlaylist(playlistId) {
  const playlist = state.playlists.find((item) => item.id === playlistId);
  const track = state.pendingTrack;
  if (!playlist || !track) return;
  if (!playlist.tracks.some((item) => item.id === track.id)) playlist.tracks.push(track);
  state.pendingTrack = null;
  saveAll();
  $("#playlist-picker-dialog").close();
  announce(`Ditambahkan ke ${playlist.name}.`);
  renderPlaylists();
}
function removeFromPlaylist(playlistId, trackId) {
  const playlist = state.playlists.find((item) => item.id === playlistId);
  if (!playlist) return;
  playlist.tracks = playlist.tracks.filter((track) => track.id !== trackId);
  saveAll();
  renderPlaylists();
}
async function playTrack(track) {
  const safeTrack = sanitizeTrack(track);
  if (!safeTrack) { announce("Data lagu tidak valid."); return; }
  state.current = safeTrack;
  $("#player-placeholder").hidden = true;
  $("#playback-dock").hidden = false;
  $("#current-title").textContent = safeTrack.title;
  $("#current-artist").textContent = safeTrack.artist || "Artis tidak diketahui";
  $("#dock-title").textContent = safeTrack.title;
  $("#dock-artist").textContent = safeTrack.artist || "";
  $("#dock-artwork").src = artwork(safeTrack);
  $("#dock-artwork").hidden = false;
  playerStatus.textContent = "Menghubungkan pemutar YouTube…";
  try {
    await player.load(safeTrack.id);
    playerStatus.textContent = "Pemutar YouTube siap. Gunakan kontrol pada pemutar.";
    $("#dock-toggle").textContent = "▶";
    announce(`Memuat ${safeTrack.title}.`);
  } catch {
    playerStatus.textContent = "Pemutar tidak dapat dimuat. Periksa koneksi atau ketersediaan embed.";
  }
}
function playPrevious() {
  const previous = state.history.find((track) => track.id !== state.current?.id);
  if (previous) playTrack(previous);
  else if (state.current) player.replay();
}
function playNext() {
  const next = state.queue.shift();
  if (next) {
    saveAll();
    renderQueue();
    playTrack(next);
  } else {
    state.playing = false;
    $("#dock-toggle").textContent = "▶";
  }
}
function renderResults(items, type = state.searchType) {
  state.searchResults = items;
  const labels = { song: "lagu", album: "album", artist: "artis", playlist: "playlist" };
  $("#result-count").textContent = items.length ? items.length + " " + (labels[type] || "hasil") : "";
  const host = $("#search-results");
  if (type === "song") {
    renderList(host, items, "Tidak ada hasil. Coba kata pencarian lain.");
    return;
  }
  host.replaceChildren();
  host.classList.toggle("empty-message", items.length === 0);
  if (!items.length) {
    host.textContent = "Tidak ada hasil. Coba kata pencarian lain.";
    return;
  }
  for (const item of items) {
    const row = document.createElement("article");
    row.className = "track-row catalog-entity";
    const img = document.createElement("img");
    img.className = "track-artwork";
    img.alt = "";
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";
    if (item.artworkUrl) img.src = item.artworkUrl;
    img.onerror = () => { img.removeAttribute("src"); img.classList.add("artwork-fallback"); };
    const copy = document.createElement("div");
    copy.className = "track-main";
    const title = document.createElement("strong");
    title.textContent = item.title;
    const subtitle = document.createElement("span");
    subtitle.textContent = item.subtitle || labels[type];
    copy.append(title, subtitle);
    const related = document.createElement("button");
    related.type = "button";
    related.className = "text-button catalog-open";
    related.textContent = "Cari lagu terkait →";
    related.setAttribute("aria-label", "Cari lagu terkait dengan " + item.title);
    related.addEventListener("click", () => {
      const query = [item.title, item.subtitle].filter(Boolean).join(" ");
      $("#search-input").value = query;
      searchMusic(query, "song");
    });
    row.append(img, copy, related);
    host.append(row);
  }
}
async function searchMusic(query, type = state.searchType) {
  const clean = query.trim().slice(0, 100);
  if (!clean) return;
  const token = ++state.searchToken;
  state.searchType = type;
  state.lastQuery = clean;
  document.querySelectorAll("[data-search-type]").forEach((button) => {
    const active = button.dataset.searchType === type;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  setPage("explore");
  $("#search-heading").textContent = "Hasil untuk “" + clean + "”";
  const typeLabels = { song: "lagu", album: "album", artist: "artis", playlist: "playlist" };
  $("#search-message").textContent = "Mencari " + (typeLabels[type] || "musik") + " di YouTube Music…";
  $("#search-results").replaceChildren();
  try {
    const response = await fetch("/api/search?q=" + encodeURIComponent(clean) + "&type=" + encodeURIComponent(type), {
      headers: { Accept: "application/json" },
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || "Pencarian tidak berhasil.");
    if (token !== state.searchToken) return;
    const results = type === "song"
      ? (Array.isArray(body.results) ? body.results : []).map(sanitizeTrack).filter(Boolean)
      : (Array.isArray(body.results) ? body.results : []);
    $("#search-message").textContent = body.cached
      ? "Hasil katalog (cache singkat)."
      : "Hasil dari katalog YouTube Music.";
    renderResults(results, type);
  } catch (error) {
    if (token !== state.searchToken) return;
    $("#search-message").textContent = error instanceof Error ? error.message : "Katalog belum dapat dijangkau.";
    renderResults([], type);
  }
}
function openPlaylistDialog() {
  $("#playlist-name").value = "";
  $("#playlist-dialog").showModal();
  $("#playlist-name").focus();
}
function createPlaylist(name) {
  const playlist = { id: globalThis.crypto?.randomUUID?.() || `pl-${Date.now()}`, name: name.trim().slice(0, 48), tracks: [] };
  if (!playlist.name) return;
  state.playlists.unshift(playlist);
  if (state.pendingTrack) {
    playlist.tracks.push(state.pendingTrack);
    state.pendingTrack = null;
  }
  state.playlistOpen = playlist.id;
  saveAll();
  $("#playlist-dialog").close();
  setPage("playlists");
  announce("Playlist dibuat.");
}
function renderSettings() {
  const host = $("#nav-options");
  host.replaceChildren();
  const limit = Number($("#nav-count").value);
  const selected = state.settingsDraft;
  const choices = NAV.filter((item) => item.id !== "home");
  for (const item of choices) {
    const row = document.createElement("div");
    row.className = "nav-option";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = selected.includes(item.id);
    input.disabled = !input.checked && selected.length >= limit - 1;
    input.id = `nav-${item.id}`;
    input.addEventListener("change", () => {
      if (input.checked) state.settingsDraft.push(item.id);
      else state.settingsDraft = state.settingsDraft.filter((id) => id !== item.id);
      renderSettings();
    });
    const label = document.createElement("label");
    label.htmlFor = input.id;
    label.textContent = item.label;
    const order = document.createElement("div");
    order.className = "order-controls";
    const index = selected.indexOf(item.id);
    for (const [direction, symbol] of [[-1, "↑"], [1, "↓"]]) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = symbol;
      button.disabled = index < 0 || index + direction < 0 || index + direction >= selected.length;
      button.setAttribute("aria-label", `${direction < 0 ? "Naikkan" : "Turunkan"} ${item.label}`);
      button.addEventListener("click", () => {
        const target = index + direction;
        [state.settingsDraft[index], state.settingsDraft[target]] = [state.settingsDraft[target], state.settingsDraft[index]];
        renderSettings();
      });
      order.append(button);
    }
    row.append(input, label, order);
    host.append(row);
  }
}
function openSettings() {
  state.settingsDraft = state.navigation.filter((id) => id !== "home");
  $("#nav-count").value = String(state.navigation.length);
  renderSettings();
  $("#settings-dialog").showModal();
}
function updateProgress() {
  if (!state.current) return;
  const current = player.getCurrentTime();
  const total = player.getDuration();
  $("#current-time").textContent = timeLabel(current);
  $("#total-time").textContent = timeLabel(total);
  $("#progress-range").max = String(Math.max(1, total));
  $("#progress-range").value = String(Math.min(current, total || 0));
}
function bindEvents() {
  $("#search-form").addEventListener("submit", (event) => {
    event.preventDefault();
    searchMusic($("#search-input").value, state.searchType);
  });
  document.querySelectorAll("[data-search-type]").forEach((button) => {
    button.addEventListener("click", () => {
      const type = button.dataset.searchType;
      if (state.lastQuery) searchMusic(state.lastQuery, type);
      else {
        state.searchType = type;
        document.querySelectorAll("[data-search-type]").forEach((entry) => {
          const active = entry.dataset.searchType === type;
          entry.classList.toggle("active", active);
          entry.setAttribute("aria-pressed", String(active));
        });
        $("#search-message").textContent = "Masukkan kata pencarian untuk melihat hasil.";
      }
    });
  });
  document.addEventListener("click", (event) => {
    const pageButton = event.target.closest("[data-page]");
    if (pageButton) setPage(pageButton.dataset.page);
    const mood = event.target.closest("[data-search]");
    if (mood) {
      $("#search-input").value = mood.dataset.search;
      searchMusic(mood.dataset.search, "song");
    }
  });
  document.querySelectorAll("[data-library-tab]").forEach((button) => button.addEventListener("click", () => {
    state.libraryTab = button.dataset.libraryTab;
    renderLibrary();
  }));
  $("#create-playlist").addEventListener("click", openPlaylistDialog);
  $("#back-playlists").addEventListener("click", () => { state.playlistOpen = null; renderPlaylists(); });
  $("#playlist-form").addEventListener("submit", (event) => {
    event.preventDefault();
    createPlaylist($("#playlist-name").value);
  });
  $("#close-playlist").addEventListener("click", () => { state.pendingTrack = null; $("#playlist-dialog").close(); });
  $("#cancel-playlist").addEventListener("click", () => { state.pendingTrack = null; $("#playlist-dialog").close(); });
  $("#close-playlist-picker").addEventListener("click", () => { state.pendingTrack = null; $("#playlist-picker-dialog").close(); });
  $("#cancel-playlist-picker").addEventListener("click", () => { state.pendingTrack = null; $("#playlist-picker-dialog").close(); });
  $("#new-playlist-from-picker").addEventListener("click", () => { $("#playlist-picker-dialog").close(); openPlaylistDialog(); });
  $("#clear-queue").addEventListener("click", () => { state.queue = []; saveAll(); renderQueue(); });
  $("#open-settings").addEventListener("click", openSettings);
  $("#nav-count").addEventListener("change", renderSettings);
  $("#cancel-settings").addEventListener("click", () => $("#settings-dialog").close());
  $("#save-settings").addEventListener("click", () => {
    const count = Number($("#nav-count").value);
    const items = ["home", ...state.settingsDraft.slice(0, count - 1)];
    if (items.length !== count) {
      announce(`Pilih tepat ${count} menu.`);
      return;
    }
    state.navigation = items;
    saveNavigation(items);
    $("#settings-dialog").close();
    setPage(items.includes(state.page) ? state.page : "home");
  });
  $("#dock-toggle").addEventListener("click", () => player.toggle());
  $("#dock-previous").addEventListener("click", playPrevious);
  $("#dock-next").addEventListener("click", playNext);
  $("#progress-range").addEventListener("change", (event) => player.seek(Number(event.target.value)));
  document.addEventListener("keydown", (event) => {
    if (event.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) {
      event.preventDefault();
      $("#search-input").focus();
    }
  });
}

bindEvents();
renderNav();
setPage("home");
progressTimer = window.setInterval(updateProgress, 1000);
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
