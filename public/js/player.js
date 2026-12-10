let apiPromise;

function loadIFrameApi() {
  if (window.YT?.Player) return Promise.resolve();
  if (apiPromise) return apiPromise;

  apiPromise = new Promise((resolve, reject) => {
    const previousReady = window.onYouTubeIframeAPIReady;
    const script = document.createElement("script");
    let timeoutId;

    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousReady === "function") previousReady();
      window.clearTimeout(timeoutId);
      resolve();
    };

    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = () => {
      window.clearTimeout(timeoutId);
      reject(new Error("YouTube Player API tidak dapat dimuat."));
    };
    timeoutId = window.setTimeout(() => {
      reject(new Error("Waktu tunggu pemutar YouTube habis."));
    }, 20_000);
    document.head.append(script);
  }).catch((error) => {
    apiPromise = undefined;
    throw error;
  });

  return apiPromise;
}

export class YouTubeEmbedPlayer {
  constructor(containerId, callbacks = {}) {
    this.containerId = containerId;
    this.callbacks = callbacks;
    this.player = null;
    this.ready = false;
    this.initializing = null;
  }

  async ensureReady() {
    if (this.ready && this.player) return;
    if (this.initializing) return this.initializing;

    this.initializing = (async () => {
      await loadIFrameApi();
      await new Promise((resolve, reject) => {
        const container = document.getElementById(this.containerId);
        if (!container) {
          reject(new Error("Area pemutar tidak ditemukan."));
          return;
        }

        const timeoutId = window.setTimeout(() => {
          reject(new Error("Pemutar YouTube tidak merespons."));
        }, 20_000);

        this.player = new window.YT.Player(container, {
          width: "100%",
          height: "100%",
          playerVars: {
            autoplay: 0,
            controls: 1,
            enablejsapi: 1,
            playsinline: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              window.clearTimeout(timeoutId);
              this.ready = true;
              this.callbacks.onReady?.(event);
              resolve();
            },
            onStateChange: (event) => this.callbacks.onStateChange?.(event.data, event),
            onError: (event) => this.callbacks.onError?.(event.data, event),
          },
        });
      });
    })().catch((error) => {
      this.initializing = null;
      this.callbacks.onError?.(error);
      throw error;
    });

    return this.initializing;
  }

  async load(videoId) {
    if (!/^[A-Za-z0-9_-]{11}$/.test(String(videoId))) {
      throw new Error("ID video YouTube tidak valid.");
    }
    await this.ensureReady();
    this.player.loadVideoById(videoId);
  }

  toggle() {
    if (!this.ready || !this.player) return;
    const playing = window.YT.PlayerState.PLAYING;
    if (this.player.getPlayerState() === playing) this.player.pauseVideo();
    else this.player.playVideo();
  }

  replay() {
    if (!this.ready || !this.player) return;
    this.player.seekTo(0, true);
    this.player.playVideo();
  }

  seek(seconds) {
    if (!this.ready || !this.player || !Number.isFinite(seconds)) return;
    this.player.seekTo(Math.max(0, seconds), true);
  }

  setVolume(value) {
    if (!this.ready || !this.player) return;
    const volume = Math.min(100, Math.max(0, Number(value) || 0));
    this.player.setVolume(volume);
    if (volume === 0) this.player.mute();
    else this.player.unMute();
  }

  getCurrentTime() {
    return this.ready && this.player ? this.player.getCurrentTime() || 0 : 0;
  }

  getDuration() {
    return this.ready && this.player ? this.player.getDuration() || 0 : 0;
  }
}
