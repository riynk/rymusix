/* Google sign-in for RYMUSIX via Firebase Authentication (compat SDK). */
"use strict";

(() => {
  const config = window.RYMUSIX_FIREBASE_CONFIG || {};
  const required = ["apiKey", "authDomain", "projectId", "appId"];
  const configured = required.every((key) => {
    const value = config[key];
    return typeof value === "string" && value.length > 0 && !value.startsWith("YOUR_");
  });

  const status = (message, kind = "info") => {
    const node = document.querySelector("#auth-status");
    if (!node) return;
    node.textContent = message;
    node.dataset.kind = kind;
  };

  window.RymusixAuth = Object.freeze({
    isConfigured: configured,
    async initialize() {
      const button = document.querySelector("#google-sign-in");
      const signOut = document.querySelector("#google-sign-out");
      const account = document.querySelector("#account-summary");
      const prompt = document.querySelector("#account-prompt");
      if (!button || !signOut || !account) return;

      if (!configured) {
        button.disabled = true;
        status("Google login belum aktif: konfigurasi Firebase belum diisi.", "setup");
        return;
      }

      if (!window.firebase) {
        button.disabled = true;
        status("Layanan autentikasi gagal dimuat. Periksa koneksi internet.", "error");
        return;
      }

      try {
        if (!firebase.apps.length) firebase.initializeApp(config);
        const auth = firebase.auth();
        const provider = new firebase.auth.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });

        auth.onAuthStateChanged((user) => {
          if (user) {
            account.hidden = false;
            if (prompt) prompt.hidden = true;
            account.textContent = user.displayName || user.email || "Google account";
            button.hidden = true;
            signOut.hidden = false;
            status("Berhasil masuk dengan Google.", "success");
          } else {
            account.hidden = true;
            if (prompt) prompt.hidden = false;
            button.hidden = false;
            signOut.hidden = true;
            status("Belum masuk. Gunakan akun Google untuk melanjutkan.");
          }
        });

        button.disabled = false;
        button.addEventListener("click", async () => {
          button.disabled = true;
          status("Menghubungkan ke Google…");
          try {
            await auth.signInWithPopup(provider);
          } catch (error) {
            const messages = {
              "auth/popup-blocked": "Popup diblokir browser. Izinkan popup lalu coba lagi.",
              "auth/unauthorized-domain": "Domain aplikasi belum diizinkan di Firebase Authentication.",
              "auth/operation-not-allowed": "Aktifkan penyedia Google di Firebase Authentication.",
              "auth/invalid-api-key": "Firebase API key tidak valid. Periksa konfigurasi."
            };
            status(messages[error.code] || "Login gagal: " + (error.message || error.code), "error");
          } finally {
            button.disabled = false;
          }
        });

        signOut.addEventListener("click", async () => {
          try {
            await auth.signOut();
          } catch (error) {
            status("Tidak dapat keluar: " + (error.message || error.code), "error");
          }
        });
      } catch (error) {
        button.disabled = true;
        status("Autentikasi tidak dapat diinisialisasi: " + (error.message || error), "error");
      }
    }
  });
})();
