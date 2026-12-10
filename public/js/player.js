let apiPromise;

function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve();

  if (!apiPromise) {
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
        reject(new Error("YouTube Player API gagal dimuat."));
      };
      timeoutId = window.setTimeout(() => {
        reject(new Error("Waktu tunggu YouTube Player API habis."));
      }, 20000);
      document.head.append(script);
    }).catch((error) => {
      apiPromise = null;
      throw error;
    });
  }

  return apiPromise;
}

export class YouTubeEmbedPlayer {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.player = null;
    this.ready = false;
    this.pendingVideoId = null;

    loadYouTubeApi()
      .then(() => {
        this.player = new window.YT.Player("youtube-player", {
          width: 480,
          height: 270,
          playerVars: {
            autoplay: 0,
            controls: 1,
            enablejsapi: 1,
            playsinline: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              this.ready = true;
              this.callbacks.onReady?.();
              if (this.pendingVideoId) {
                const videoId = this.pendingVideoId;
                this.pendingVideoId = null;
                this.player.loadVideoById(videoId);
              }
            },
            onStateChange: (event) => {
              this.callbacks.onStateChange?.(event.data);
            },
            onError: (event) => {
              this.callbacks.onError?.(event.data);
            },
          },
        });
      })
      .catch((error) => {
        this.callbacks.onError?.(error);
      });
  }

  load(videoId) {
    if (!/^[A-Za-z0-9_-]{6,20}$/.test(String(videoId))) return;
    if (!this.ready || !this.player) {
      this.pendingVideoId = videoId;
      return;
    }
    this.player.loadVideoById(videoId);
  }

  toggle() {
    if (!this.ready || !this.player) return;
    const playingState = window.YT.PlayerState.PLAYING;
    if (this.player.getPlayerState() === playingState) {
      this.player.pauseVideo();
    } else {
      this.player.playVideo();
    }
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