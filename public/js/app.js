import { YouTubeEmbedPlayer } from "./player.js";

const NAV_ITEMS = [
  { id: "home", label: "Beranda", symbol: "⌂" },
  { id: "explore", label: "Jelajahi", symbol: "⌕" },
  { id: "library", label: "Perpustakaan", symbol: "▤" },
  { id: "playlists", label: "Playlist", symbol: "≡" },
  { id: "queue", label: "Antrean", symbol: "☷" },
];
const DEFAULT_NAV = ["home", "explore", "library", "playlists"];
const PAGE_COPY = {
  home: ["Dengarkan apa pun.", "Cari lagu dan putar langsung di sini. Musik tetap berada di halaman RYMUSIX."],
  explore: ["Temukan musik.", "Cari lagu, artis, atau album dari katalog YouTube Music."],
  library: ["Musikmu.", "Lagu yang kamu sukai dan riwayat yang tersimpan di perangkat ini."],
  playlists: ["Playlist.", "Susun lagu menjadi koleksi milikmu sendiri."],
  queue: ["Antrean putar.", "Atur lagu yang akan diputar berikutnya."],
};

function readList(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function saveValue(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    announce("Penyimpanan browser penuh atau tidak tersedia.");
  }
}

function loadNavigation() {
  const saved = readList("rymusix.navigation.v1");
  const valid = saved.filter((id) => NAV_ITEMS.some((item) => item.id === id) && id !== "home");
  const unique = [...new Set(valid)];
  const result = ["home", ...unique].slice(0, 5);
  return result.length >= 4 ? result : [...DEFAULT_NAV];
}

const state = {
  page: "home",
  navigation: loadNavigation(),
  editingNavigation: [],
  searchResults: [],
  searchTerm: "",
  currentTrack: null,
  queue: readList("rymusix.queue.v1"),
  liked: readList("rymusix.liked.v1"),
  history: readList("rymusix.history.v1"),
  playlists: readList("rymusix.playlists.v1"),
  libraryTab: "liked",
  activePlaylistId: null,
  pendingPlaylistTrack: null,
  playlistDialogMode: "create",
  isPlaying: false,
  progressTimer: null,
  lastRecordedTrackId: null,
  searchRequestId: 0,
};

const $ = (selector) => document.querySelector(selector);

function announce(message) {
  const status = $("#app-status");
  if (status) status.textContent = message;
}

function escapeDuration(seconds) {
  const value = Math.max(0, Math.floor(Number(seconds) || 0));
  const minutes = Math.floor(value / 60);
  const remainder = String(value % 60).padStart(2, "0");
  return minutes + ":" + remainder;
}

function getTrackDuration(track) {
  if (track?.duration) return track.duration;
  return track?.durationSec ? escapeDuration(track.durationSec) : "";
}

function isLiked(track) {
  return state.liked.some((item) => item.id === track.id);
}

function persistCollection() {
  saveValue("rymusix.queue.v1", state.queue);
  saveValue("rymusix.liked.v1", state.liked);
  saveValue("rymusix.history.v1", state.history.slice(0, 60));
  saveValue("rymusix.playlists.v1", state.playlists);
}

function renderNavigation() {
  document.querySelectorAll("[data-navigation]").forEach((host) => {
    host.replaceChildren();
    const isMobile = host.dataset.navigation === "mobile";
    host.style.gridTemplateColumns = isMobile
      ? "repeat(" + state.navigation.length + ", minmax(0, 1fr))"
      : "";

    state.navigation.forEach((id) => {
      const item = NAV_ITEMS.find((entry) => entry.id === id);
      if (!item) return;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "nav-item" + (state.page === id ? " is-active" : "");
      button.dataset.page = item.id;
      button.setAttribute("aria-current", state.page === id ? "page" : "false");

      const symbol = document.createElement("span");
      symbol.className = "nav-symbol";
      symbol.setAttribute("aria-hidden", "true");
      symbol.textContent = item.symbol;

      const label = document.createElement("span");
      label.textContent = item.label;
      button.append(symbol, label);
      button.addEventListener("click", () => setPage(item.id));
      host.append(button);
    });
  });
}

function setPage(page) {
  if (!PAGE_COPY[page]) return;
  state.page = page;
  document.querySelectorAll("[data-view]").forEach((view) => {
    view.hidden = view.dataset.view !== page;
  });

  $("#page-title").textContent = PAGE_COPY[page][0];
  $("#page-description").textContent = PAGE_COPY[page][1];
  document.title = "RYMUSIX — " + PAGE_COPY[page][0];

  renderNavigation();
  if (page === "home") renderHome();
  if (page === "library") renderLibrary();
  if (page === "playlists") renderPlaylists();
  if (page === "queue") renderQueue();
}

function makeArtwork(track, className = "track-artwork") {
  const image = document.createElement("img");
  image.className = className;
  image.alt = "";
  image.loading = "lazy";
  image.src = track.artworkUrl || ("https://i.ytimg.com/vi/" + encodeURIComponent(track.id) + "/hqdefault.jpg");
  image.addEventListener("error", () => {
    image.removeAttribute("src");
    image.classList.add("artwork-fallback");
  }, { once: true });
  return image;
}

function makeTrackRow(track, options = {}) {
  const row = document.createElement("article");
  row.className = "track-row";
  row.append(makeArtwork(track));

  const main = document.createElement("button");
  main.type = "button";
  main.className = "track-main";
  main.title = "Putar " + track.title;

  const title = document.createElement("strong");
  title.textContent = track.title;
  const artist = document.createElement("small");
  artist.textContent = track.artist || "Unknown artist";
  main.append(title, artist);
  main.addEventListener("click", () => playTrack(track));

  const duration = document.createElement("span");
  duration.className = "track-duration";
  duration.textContent = getTrackDuration(track);

  const actions = document.createElement("div");
  actions.className = "track-actions";

  const playButton = makeAction("▶", "Putar lagu", () => playTrack(track));
  const queueButton = makeAction("+", "Tambahkan ke antrean", () => addToQueue(track));
  const likeButton = makeAction(isLiked(track) ? "♥" : "♡", "Sukai lagu", () => toggleLike(track));
  if (isLiked(track)) likeButton.classList.add("is-liked");

  actions.append(playButton, queueButton, likeButton);

  if (options.playlistId) {
    actions.append(makeAction("×", "Hapus dari playlist", () => {
      const playlist = state.playlists.find((item) => item.id === options.playlistId);
      if (!playlist) return;
      playlist.tracks = playlist.tracks.filter((item) => item.id !== track.id);
      saveValue("rymusix.playlists.v1", state.playlists);
      renderPlaylists();
      announce("Lagu dihapus dari playlist.");
    }));
  } else {
    actions.append(makeAction("＋", "Tambahkan ke playlist", () => openPlaylistDialog(track)));
  }

  row.append(main, duration, actions);
  return row;
}

function makeAction(label, title, callback) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "track-action";
  button.textContent = label;
  button.title = title;
  button.setAttribute("aria-label", title);
  button.addEventListener("click", callback);
  return button;
}

function renderTrackList(host, tracks, emptyMessage, options = {}) {
  host.replaceChildren();
  if (!tracks.length) {
    host.classList.add("empty-message");
    host.textContent = emptyMessage;
    return;
  }
  host.classList.remove("empty-message");
  tracks.forEach((track) => host.append(makeTrackRow(track, options)));
}

function renderHome() {
  renderTrackList(
    $("#home-recent"),
    state.history.slice(0, 6),
    "Riwayat lagu akan muncul setelah kamu mulai memutar musik.",
  );
}

function renderLibrary() {
  document.querySelectorAll("[data-library-tab]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.libraryTab === state.libraryTab);
  });
  const tracks = state.libraryTab === "liked" ? state.liked : state.history;
  const message = state.libraryTab === "liked"
    ? "Belum ada lagu yang disukai. Tekan ikon hati pada lagu untuk menyimpannya."
    : "Belum ada riwayat pemutaran.";
  renderTrackList($("#library-list"), tracks, message);
}

function renderPlaylists() {
  const grid = $("#playlist-grid");
  const detail = $("#playlist-detail");
  grid.replaceChildren();

  const activePlaylist = state.playlists.find((item) => item.id === state.activePlaylistId);
  if (activePlaylist) {
    grid.hidden = true;
    detail.hidden = false;
    $("#playlist-detail-title").textContent = activePlaylist.name;
    renderTrackList(
      $("#playlist-track-list"),
      activePlaylist.tracks,
      "Playlist ini belum berisi lagu.",
      { playlistId: activePlaylist.id },
    );
    return;
  }

  detail.hidden = true;
  grid.hidden = false;
  if (!state.playlists.length) {
    const empty = document.createElement("p");
    empty.className = "empty-message";
    empty.textContent = "Belum ada playlist. Buat satu, lalu tambahkan lagu dari hasil pencarian.";
    grid.append(empty);
    return;
  }

  state.playlists.forEach((playlist) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "playlist-card";
    const title = document.createElement("strong");
    title.textContent = playlist.name;
    const count = document.createElement("small");
    count.textContent = playlist.tracks.length + " lagu";
    button.append(title, count);
    button.addEventListener("click", () => {
      state.activePlaylistId = playlist.id;
      renderPlaylists();
    });
    grid.append(button);
  });
}

function renderQueue() {
  renderTrackList(
    $("#queue-list"),
    state.queue,
    "Antrean kosong. Tambahkan lagu dari hasil pencarian.",
  );

  const nextHost = $("#up-next-list");
  nextHost.replaceChildren();
  if (!state.queue.length) {
    nextHost.classList.add("empty-message");
    nextHost.textContent = "Belum ada lagu dalam antrean.";
    return;
  }

  nextHost.classList.remove("empty-message");
  state.queue.slice(0, 4).forEach((track, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "up-next-row";
    button.append(makeArtwork(track, ""));
    const copy = document.createElement("span");
    const title = document.createElement("strong");
    title.textContent = track.title;
    const artist = document.createElement("small");
    artist.textContent = track.artist || "Unknown artist";
    copy.append(title, artist);
    button.append(copy);
    button.addEventListener("click", () => playQueuedAt(index));
    nextHost.append(button);
  });
}

function renderCurrentTrack() {
  const track = state.currentTrack;
  const dock = $("#playback-dock");
  dock.hidden = !track;

  if (!track) {
    $("#current-title").textContent = "Belum ada lagu";
    $("#current-artist").textContent = "Cari lagu untuk mulai mendengarkan.";
    $("#dock-title").textContent = "Belum ada lagu";
    $("#dock-artist").textContent = "";
    $("#current-artwork").hidden = true;
    $("#dock-artwork").hidden = true;
    $("#player-status").textContent = "Pilih lagu dari hasil pencarian.";
    return;
  }

  $("#current-title").textContent = track.title;
  $("#current-artist").textContent = track.artist || "Unknown artist";
  $("#dock-title").textContent = track.title;
  $("#dock-artist").textContent = track.artist || "Unknown artist";

  const currentImage = $("#current-artwork");
  const dockImage = $("#dock-artwork");
  currentImage.src = track.artworkUrl || ("https://i.ytimg.com/vi/" + encodeURIComponent(track.id) + "/hqdefault.jpg");
  dockImage.src = currentImage.src;
  currentImage.hidden = false;
  dockImage.hidden = false;
  $("#dock-toggle").textContent = state.isPlaying ? "Ⅱ" : "▶";
  $("#dock-toggle").setAttribute("aria-label", state.isPlaying ? "Jeda" : "Putar");
  renderQueue();
}

function recordHistory(track) {
  if (!track || state.lastRecordedTrackId === track.id) return;
  state.lastRecordedTrackId = track.id;
  state.history = [track, ...state.history.filter((item) => item.id !== track.id)].slice(0, 60);
  saveValue("rymusix.history.v1", state.history);
  renderHome();
  if (state.page === "library" && state.libraryTab === "history") renderLibrary();
}

function playTrack(track) {
  if (!track?.id) return;
  state.currentTrack = track;
  state.isPlaying = false;
  state.lastRecordedTrackId = null;
  state.queue = state.queue.filter((item) => item.id !== track.id);
  persistCollection();
  renderCurrentTrack();
  $("#player-status").textContent = "Memuat " + track.title + "…";
  player.load(track.id);
  announce("Memutar " + track.title + ".");
}

function addToQueue(track) {
  if (!track?.id || track.id === state.currentTrack?.id) return;
  if (state.queue.some((item) => item.id === track.id)) {
    announce("Lagu sudah ada di antrean.");
    return;
  }
  state.queue.push(track);
  persistCollection();
  renderQueue();
  announce(track.title + " ditambahkan ke antrean.");
  if (!state.currentTrack) playQueuedAt(0);
}

function playQueuedAt(index) {
  const track = state.queue[index];
  if (!track) return;
  state.queue = state.queue.slice(index + 1);
  playTrack(track);
}

function playNext() {
  if (!state.queue.length) {
    state.isPlaying = false;
    renderCurrentTrack();
    announce("Antrean selesai.");
    return;
  }
  playQueuedAt(0);
}

function toggleLike(track) {
  if (isLiked(track)) {
    state.liked = state.liked.filter((item) => item.id !== track.id);
    announce("Lagu dihapus dari daftar disukai.");
  } else {
    state.liked = [track, ...state.liked];
    announce("Lagu disimpan ke daftar disukai.");
  }
  saveValue("rymusix.liked.v1", state.liked);
  if (state.page === "library") renderLibrary();
  if (state.searchResults.length) renderSearchResults();
  renderHome();
}

function openPlaylistDialog(track = null) {
  state.pendingPlaylistTrack = track;
  state.playlistDialogMode = track && state.playlists.length ? "add" : "create";

  const createFields = $("#playlist-create-fields");
  const selectFields = $("#playlist-select-fields");
  const title = $("#playlist-dialog-title");
  const submit = $("#playlist-submit");

  if (state.playlistDialogMode === "add") {
    createFields.hidden = true;
    selectFields.hidden = false;
    title.textContent = "Tambahkan ke playlist";
    submit.textContent = "Tambahkan";
    const select = $("#playlist-target");
    select.replaceChildren();
    state.playlists.forEach((playlist) => {
      const option = document.createElement("option");
      option.value = playlist.id;
      option.textContent = playlist.name;
      select.append(option);
    });
  } else {
    createFields.hidden = false;
    selectFields.hidden = true;
    title.textContent = "Buat playlist";
    submit.textContent = "Buat playlist";
    $("#playlist-name").value = "";
  }

  $("#playlist-dialog").showModal();
  if (state.playlistDialogMode === "create") $("#playlist-name").focus();
}

function renderSearchResults() {
  renderTrackList(
    $("#search-results"),
    state.searchResults,
    "Tidak ada lagu yang cocok dengan pencarian ini.",
  );
}

async function runSearch(rawQuery) {
  const query = String(rawQuery || "").trim();
  if (!query) {
    $("#search-input").focus();
    announce("Masukkan judul lagu, artis, atau album.");
    return;
  }
  if (query.length > 120) return;

  const requestId = ++state.searchRequestId;
  state.searchTerm = query;
  setPage("explore");
  $("#search-heading").textContent = "Hasil untuk “" + query + "”";
  $("#search-message").textContent = "Sedang mencari di YouTube Music…";
  $("#search-results").replaceChildren();

  try {
    const response = await fetch("/api/search?q=" + encodeURIComponent(query), {
      headers: { accept: "application/json" },
    });
    const payload = await response.json();
    if (requestId !== state.searchRequestId) return;
    if (!response.ok) throw new Error(payload.error || "Pencarian gagal.");

    state.searchResults = Array.isArray(payload.tracks) ? payload.tracks : [];
    $("#search-message").textContent = state.searchResults.length
      ? state.searchResults.length + " hasil ditemukan. Pilih lagu untuk memutarnya di halaman ini."
      : "Tidak ada lagu yang ditemukan. Coba kata pencarian lain.";
    renderSearchResults();
  } catch (error) {
    if (requestId !== state.searchRequestId) return;
    state.searchResults = [];
    $("#search-message").textContent = error.message || "Pencarian tidak tersedia.";
    $("#search-results").replaceChildren();
    announce($("#search-message").textContent);
  }
}

function openNavigationSettings() {
  state.editingNavigation = [...state.navigation];
  renderNavigationOptions();
  $("#nav-settings-dialog").showModal();
}

function renderNavigationOptions() {
  const host = $("#nav-options");
  host.replaceChildren();

  NAV_ITEMS.forEach((item) => {
    const selected = state.editingNavigation.includes(item.id);
    const row = document.createElement("div");
    row.className = "nav-option";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = selected;
    checkbox.disabled = item.id === "home";
    checkbox.id = "nav-option-" + item.id;
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) {
        if (state.editingNavigation.length >= 5) {
          checkbox.checked = false;
          announce("Navigasi maksimal lima menu.");
          return;
        }
        state.editingNavigation.push(item.id);
      } else {
        if (state.editingNavigation.length <= 4) {
          checkbox.checked = true;
          announce("Pilih minimal empat menu.");
          return;
        }
        state.editingNavigation = state.editingNavigation.filter((id) => id !== item.id);
      }
      state.editingNavigation = ["home", ...state.editingNavigation.filter((id) => id !== "home")];
      renderNavigationOptions();
    });

    const label = document.createElement("label");
    label.htmlFor = checkbox.id;
    label.textContent = item.label + (item.id === "home" ? " (tetap pertama)" : "");

    const controls = document.createElement("div");
    controls.className = "order-controls";
    const position = state.editingNavigation.indexOf(item.id);
    if (selected && item.id !== "home") {
      const up = document.createElement("button");
      up.type = "button";
      up.textContent = "↑";
      up.title = "Naikkan";
      up.disabled = position <= 1;
      up.addEventListener("click", () => moveNavigation(item.id, -1));

      const down = document.createElement("button");
      down.type = "button";
      down.textContent = "↓";
      down.title = "Turunkan";
      down.disabled = position === state.editingNavigation.length - 1;
      down.addEventListener("click", () => moveNavigation(item.id, 1));
      controls.append(up, down);
    }

    row.append(checkbox, label, controls);
    host.append(row);
  });
}

function moveNavigation(id, direction) {
  const index = state.editingNavigation.indexOf(id);
  const nextIndex = index + direction;
  if (index <= 0 || nextIndex <= 0 || nextIndex >= state.editingNavigation.length) return;
  const next = [...state.editingNavigation];
  [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
  state.editingNavigation = next;
  renderNavigationOptions();
}

function saveNavigation() {
  if (state.editingNavigation.length < 4 || state.editingNavigation.length > 5) {
    announce("Pilih empat atau lima menu.");
    return;
  }
  state.navigation = ["home", ...state.editingNavigation.filter((id) => id !== "home")];
  saveValue("rymusix.navigation.v1", state.navigation);
  renderNavigation();
  $("#nav-settings-dialog").close();

  if (!state.navigation.includes(state.page)) setPage("home");
  announce("Navigasi diperbarui.");
}

const player = new YouTubeEmbedPlayer({
  onReady: () => {
    $("#player-status").textContent = "Pemutar siap. Pilih lagu untuk mulai.";
  },
  onStateChange: (playerState) => {
    if (!window.YT?.PlayerState) return;
    state.isPlaying = playerState === window.YT.PlayerState.PLAYING;
    if (state.isPlaying) recordHistory(state.currentTrack);
    renderCurrentTrack();

    if (playerState === window.YT.PlayerState.ENDED) playNext();
  },
  onError: (error) => {
    const message = typeof error === "number"
      ? "Lagu ini tidak dapat diputar melalui pemutar sematan YouTube (kode " + error + ")."
      : (error?.message || "Pemutar YouTube tidak dapat dimuat.");
    $("#player-status").textContent = message;
    announce(message);
  },
});

$("#search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  runSearch($("#search-input").value);
});

document.querySelectorAll("[data-search]").forEach((button) => {
  button.addEventListener("click", () => {
    $("#search-input").value = button.dataset.search;
    runSearch(button.dataset.search);
  });
});

document.querySelectorAll("[data-page]").forEach((button) => {
  if (button.dataset.page) button.addEventListener("click", () => setPage(button.dataset.page));
});

document.querySelectorAll("[data-library-tab]").forEach((button) => {
  button.addEventListener("click", () => {
    state.libraryTab = button.dataset.libraryTab;
    renderLibrary();
  });
});

$("#create-playlist-button").addEventListener("click", () => openPlaylistDialog());
$("#close-playlist-dialog").addEventListener("click", () => $("#playlist-dialog").close());
$("#cancel-playlist-dialog").addEventListener("click", () => $("#playlist-dialog").close());
$("#back-to-playlists").addEventListener("click", () => {
  state.activePlaylistId = null;
  renderPlaylists();
});

$("#playlist-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (state.playlistDialogMode === "add") {
    const playlist = state.playlists.find((item) => item.id === $("#playlist-target").value);
    const track = state.pendingPlaylistTrack;
    if (playlist && track && !playlist.tracks.some((item) => item.id === track.id)) {
      playlist.tracks.push(track);
      saveValue("rymusix.playlists.v1", state.playlists);
      announce("Lagu ditambahkan ke " + playlist.name + ".");
    }
  } else {
    const name = $("#playlist-name").value.trim();
    if (!name) {
      $("#playlist-name").focus();
      return;
    }
    const playlist = {
      id: (window.crypto?.randomUUID?.() || String(Date.now())),
      name,
      tracks: state.pendingPlaylistTrack ? [state.pendingPlaylistTrack] : [],
    };
    state.playlists.push(playlist);
    saveValue("rymusix.playlists.v1", state.playlists);
    announce("Playlist " + name + " dibuat.");
  }

  state.pendingPlaylistTrack = null;
  $("#playlist-dialog").close();
  renderPlaylists();
});

$("#open-nav-settings").addEventListener("click", openNavigationSettings);
$("#cancel-nav-settings").addEventListener("click", () => $("#nav-settings-dialog").close());
$("#save-nav-settings").addEventListener("click", saveNavigation);

$("#clear-queue-button").addEventListener("click", () => {
  state.queue = [];
  persistCollection();
  renderQueue();
  announce("Antrean dikosongkan.");
});

$("#dock-toggle").addEventListener("click", () => player.toggle());
$("#dock-next").addEventListener("click", playNext);
$("#dock-previous").addEventListener("click", () => player.replay());
$("#progress-range").addEventListener("change", (event) => {
  player.seek(Number(event.target.value));
});
$("#volume-range").addEventListener("input", (event) => {
  player.setVolume(event.target.value);
});

window.setInterval(() => {
  if (!state.currentTrack || !state.isPlaying) return;
  const duration = player.getDuration();
  const current = player.getCurrentTime();
  const range = $("#progress-range");
  if (duration > 0) {
    range.max = String(Math.floor(duration));
    range.value = String(Math.min(Math.floor(current), Math.floor(duration)));
  }
  $("#current-time").textContent = escapeDuration(current);
  $("#total-time").textContent = escapeDuration(duration);
}, 1000);

renderNavigation();
setPage("home");
renderCurrentTrack();
renderQueue();
renderLibrary();
renderPlaylists();