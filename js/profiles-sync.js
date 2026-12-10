"use strict";

// ============================================================================
// XUPER TV PRO - Perfiles tipo Netflix y Sincronización en la Nube (Supabase)
// ============================================================================
(function () {
  const SUPABASE_URL = "https://rjdipuwequtdwfslqsea.supabase.co";
  const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJqZGlwdXdlcXV0ZHdmc2xxc2VhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxODIzNTAsImV4cCI6MjExMTc1ODM1MH0.gXIBHCQbLhKHKQbgVy_WcGthxOmwJoZEuIZdk84EITA";

  const STORAGE_SYNC_CODE = "xuper_sync_code_v1";
  const STORAGE_PROFILE_ID = "xuper_active_profile_id_v1";
  const STORAGE_AUTH_EMAIL = "xuper_auth_email_v1";
  const STORAGE_AUTH_TOKEN = "xuper_auth_access_token_v1";
  const STORAGE_CACHED_PROFILES = "xuper_cached_profiles_v1";
  const STORAGE_CACHED_ACCOUNT = "xuper_cached_account_v1";

  let currentAccount = null;
  let profilesList = [];
  let activeProfile = null;
  let syncTimer = null;
  let accountLoadPromise = null;
  let authAccessToken = "";
  let supabaseOffline = false;
  try { authAccessToken = localStorage.getItem(STORAGE_AUTH_TOKEN) || ""; } catch (e) {}
  window.xuperActiveProfileId = () => activeProfile ? String(activeProfile.id || "") : "";
  window.xuperIsKidsProfileActive = () => Boolean(activeProfile && activeProfile.is_kids);

  function saveProfilesCache() {
    try {
      if (currentAccount) localStorage.setItem(STORAGE_CACHED_ACCOUNT, JSON.stringify(currentAccount));
      if (Array.isArray(profilesList) && profilesList.length > 0) {
        localStorage.setItem(STORAGE_CACHED_PROFILES, JSON.stringify(profilesList));
      }
    } catch (e) {}
  }

  function restoreCachedProfilesState() {
    try {
      const cachedAcc = localStorage.getItem(STORAGE_CACHED_ACCOUNT);
      if (cachedAcc && !currentAccount) currentAccount = JSON.parse(cachedAcc);
      const cachedProfs = localStorage.getItem(STORAGE_CACHED_PROFILES);
      if (cachedProfs && profilesList.length === 0) {
        const parsed = JSON.parse(cachedProfs);
        if (Array.isArray(parsed) && parsed.length > 0) profilesList = parsed;
      }
    } catch (e) {}

    if (profilesList.length === 0) {
      profilesList = [
        { id: "local-principal", name: "Principal", avatar_url: "avatar-0", avatar_color: "#007aff", is_kids: false, is_local_fallback: true },
        { id: "local-kids", name: "Niños", avatar_url: "avatar-2", avatar_color: "#edb709", is_kids: true, is_local_fallback: true }
      ];
    }

    let savedProfId = "";
    try { savedProfId = localStorage.getItem(STORAGE_PROFILE_ID) || ""; } catch (e) {}
    const picked = profilesList.find((p) => String(p.id) === String(savedProfId)) || profilesList[0];
    if (picked) {
      applyProfileToAppState(picked, { skipRender: true });
    }
  }

  async function sbAuthFetch(endpoint, body) {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/${endpoint}`, {
      method: "POST",
      headers: {
        "apikey": SUPABASE_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.msg || data.error_description || data.message || `Auth HTTP ${res.status}`);
    }
    return data;
  }

  async function sbFetch(path, opts = {}) {
    const headers = Object.assign({
      "apikey": SUPABASE_KEY,
      "Authorization": `Bearer ${authAccessToken || SUPABASE_KEY}`,
      "Content-Type": "application/json",
      "Prefer": "return=representation"
    }, opts.headers || {});
    const timeoutMs = Number(opts.timeoutMs) > 0 ? Number(opts.timeoutMs) : 6500;
    let controller = null;
    let timer = null;
    try {
      if (typeof AbortController !== "undefined") {
        controller = new AbortController();
        timer = setTimeout(() => controller.abort(), timeoutMs);
      }
      const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
        method: opts.method || "GET",
        headers,
        body: opts.body ? JSON.stringify(opts.body) : undefined,
        signal: controller ? controller.signal : undefined
      });
      const txt = await res.text();
      if (!res.ok) {
        let detail = txt;
        try {
          const payload = JSON.parse(txt);
          detail = payload.message || payload.details || payload.hint || payload.error || txt;
        } catch (e) {}
        const error = new Error(`Supabase HTTP ${res.status}: ${detail || res.statusText}`);
        error.status = res.status;
        error.path = path;
        console.warn("Supabase request failed", { status: res.status, path, detail });
        throw error;
      }
      supabaseOffline = false;
      return txt ? JSON.parse(txt) : null;
    } catch (err) {
      if (err && err.name === "AbortError") {
        supabaseOffline = true;
        throw new Error("Supabase timeout: el catálogo continúa en modo local.");
      }
      throw err;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function genSyncCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
  }

  function applyProfileToAppState(prof, options = {}) {
    if (!prof || typeof state === "undefined") return;
    activeProfile = prof;
    try { localStorage.setItem(STORAGE_PROFILE_ID, prof.id); } catch (e) {}
    if (typeof STORAGE_KEYS !== "undefined") {
      let profileList = null;
      try { profileList = localStorage.getItem(`${STORAGE_KEYS.MY_LIST}:${prof.id}`); } catch (e) {}
      if (profileList !== null) {
        try { state.myList = JSON.parse(profileList).map(String); } catch (e) { state.myList = []; }
      } else if (Array.isArray(prof.my_list)) {
        state.myList = prof.my_list.map(String);
      } else {
        state.myList = [];
      }
      try { localStorage.setItem(STORAGE_KEYS.MY_LIST, JSON.stringify(state.myList)); } catch (e) {}
    }

    if (Array.isArray(prof.favorites)) {
      state.favorites = prof.favorites;
      try { localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(state.favorites)); } catch (e) {}
    }
    if (Array.isArray(prof.history_ids)) {
      state.historyIds = prof.history_ids;
      try { localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(state.historyIds)); } catch (e) {}
    }
    if (prof.playback_progress && typeof prof.playback_progress === "object") {
      state.playbackProgress = prof.playback_progress;
      try { localStorage.setItem("xuper_vidaa_progress_v1", JSON.stringify(state.playbackProgress)); } catch (e) {}
    }
    if (prof.watched_episodes && typeof prof.watched_episodes === "object") {
      state.watchedEpisodes = prof.watched_episodes;
      try { localStorage.setItem("xuper_vidaa_watched_eps_v1", JSON.stringify(state.watchedEpisodes)); } catch (e) {}
    }

    if (typeof updateBadges === "function") updateBadges();
    updateProfileButtonUI();
    if (!options.skipRender && typeof filterAndRenderBento === "function" && state.currentSection !== "tv") {
      filterAndRenderBento();
    }
  }

  function updateProfileButtonUI() {
    const btn = document.getElementById("btn-profile-switcher");
    if (!btn) return;
    const nameEl = btn.querySelector(".profile-btn-name");
    const avatarEl = btn.querySelector(".profile-btn-avatar");
    if (activeProfile) {
      if (nameEl) nameEl.textContent = activeProfile.name;
      if (avatarEl) {
        avatarEl.innerHTML = profileAvatarGraphic(activeProfile.avatar_url);
        const avatarImage = avatarEl.querySelector("img");
        if (avatarImage) avatarImage.loading = "eager";
      }
    } else {
      if (nameEl) nameEl.textContent = "Perfiles";
      if (avatarEl) avatarEl.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>`;
    }
  }

  async function loadOrCreateAccount(forcedCode = null) {
    let code = forcedCode || "";
    if (!code) {
      try { code = localStorage.getItem(STORAGE_SYNC_CODE) || ""; } catch (e) {}
    }
    code = String(code || "").trim().toUpperCase();

    if (code) {
      const found = await sbFetch(`xuper_accounts?sync_code=eq.${encodeURIComponent(code)}&select=*`);
      if (Array.isArray(found) && found[0]) {
        currentAccount = found[0];
        try { localStorage.setItem(STORAGE_SYNC_CODE, currentAccount.sync_code); } catch (e) {}
        profilesList = await sbFetch(`xuper_profiles?account_id=eq.${currentAccount.id}&order=updated_at.asc&select=*`) || [];
        saveProfilesCache();
        return true;
      }
      if (forcedCode) return false;
    }

    // Crear cuenta nueva con código de 6 dígitos + 2 perfiles iniciales
    const newCode = genSyncCode();
    const createdAcc = await sbFetch("xuper_accounts", {
      method: "POST",
      body: { sync_code: newCode, label: "Mi Hogar" }
    });
    currentAccount = Array.isArray(createdAcc) ? createdAcc[0] : createdAcc;
    try { localStorage.setItem(STORAGE_SYNC_CODE, currentAccount.sync_code); } catch (e) {}

    const initialProfiles = await sbFetch("xuper_profiles", {
      method: "POST",
      body: [
        {
          account_id: currentAccount.id,
          name: "Principal",
          avatar_color: "#007aff",
          is_kids: false,
          favorites: (typeof state !== "undefined" && state.favorites) || [],
          history_ids: (typeof state !== "undefined" && state.historyIds) || [],
          playback_progress: (typeof state !== "undefined" && state.playbackProgress) || {},
          watched_episodes: (typeof state !== "undefined" && state.watchedEpisodes) || {}
        },
        {
          account_id: currentAccount.id,
          name: "Niños",
          avatar_color: "#edb709",
          is_kids: true,
          favorites: [],
          history_ids: [],
          playback_progress: {},
          watched_episodes: {}
        }
      ]
    });
    profilesList = Array.isArray(initialProfiles) ? initialProfiles : [];
    saveProfilesCache();
    return true;
  }

  function ensureAccountLoaded() {
    if (accountLoadPromise) return accountLoadPromise;
    if (currentAccount) return Promise.resolve(true);
    if (!accountLoadPromise) {
      accountLoadPromise = loadOrCreateAccount().finally(() => { accountLoadPromise = null; });
    }
    return accountLoadPromise;
  }

  window.syncProfileToCloud = function () {
    if (!activeProfile || activeProfile.is_local_fallback || typeof state === "undefined") return;
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(async () => {
      try {
        activeProfile.favorites = state.favorites || [];
        activeProfile.history_ids = state.historyIds || [];
        activeProfile.playback_progress = state.playbackProgress || {};
        activeProfile.watched_episodes = state.watchedEpisodes || {};
        saveProfilesCache();
        await sbFetch(`xuper_profiles?id=eq.${activeProfile.id}`, {
          method: "PATCH",
          body: {
            favorites: state.favorites || [],
            history_ids: state.historyIds || [],
            playback_progress: state.playbackProgress || {},
            watched_episodes: state.watchedEpisodes || {},
            updated_at: new Date().toISOString()
          }
        });
      } catch (e) {
        supabaseOffline = true;
      }
    }, 1500);
  };

  window.xuperProfileIsAuthenticated = () => Boolean(authAccessToken && activeProfile);

  window.xuperCloud = {
    async recordEvent(item, eventType, progressSeconds = 0, durationSeconds = 0) {
      if (!activeProfile || !authAccessToken || !item) return;
      try {
        await sbFetch("xuper_watch_events", { method: "POST", headers: { Prefer: "return=minimal" }, body: {
          profile_id: activeProfile.id, content_id: String(item.id || item.portalId || item.name),
          content_title: item.name || "", content_type: item.isAnimeFlv ? "anime" : item.isSeries ? "series" : item.isVod ? "movie" : "live",
          event_type: eventType, progress_seconds: Math.max(0, Math.floor(progressSeconds)), duration_seconds: Math.max(0, Math.floor(durationSeconds)),
          device_type: /Android/i.test(navigator.userAgent) ? "android_tv" : /Mobile/i.test(navigator.userAgent) ? "mobile" : "web"
        } });
      } catch (err) { console.warn("No se pudo sincronizar el evento de reproducción", err); }
    },
    async syncPreferences(preferences) {
      if (!activeProfile || !authAccessToken) return;
      try { await sbFetch(`xuper_profile_preferences?profile_id=eq.${activeProfile.id}`, { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: { profile_id: activeProfile.id, preferences, updated_at: new Date().toISOString() } }); } catch (err) { console.warn("No se pudieron sincronizar preferencias", err); }
    },
    async setWatchlistItem(item, listName = "Ver después", shouldExist = true) {
      if (!activeProfile || !authAccessToken || !item) return false;
      const contentId = String(item.id || item.portalId || item.name);
      try {
        const existing = await sbFetch(`xuper_watchlist?profile_id=eq.${activeProfile.id}&content_id=eq.${encodeURIComponent(contentId)}&list_name=eq.${encodeURIComponent(listName)}&select=id`);
        if (!shouldExist && existing && existing.length) await sbFetch(`xuper_watchlist?id=eq.${existing[0].id}`, { method: "DELETE", headers: { Prefer: "return=minimal" } });
        else if (shouldExist && !(existing && existing.length)) await sbFetch("xuper_watchlist", { method: "POST", headers: { Prefer: "return=minimal" }, body: { profile_id: activeProfile.id, content_id: contentId, content_title: item.name || "", list_name: listName } });
        return true;
      } catch (err) { console.warn("No se pudo actualizar la lista", err); return false; }
    }
  };

  const profileAvatarCollections = {
    "Héroes Xúper": ["Xúper 1", "Xúper 2", "Xúper 3", "Xúper 4", "Xúper 5", "Xúper 6", "Xúper 7", "Xúper 8"],
    "Aventura": ["Órbita", "Cometa", "Nebulosa", "Aurora", "Explorador", "Viajero", "Pionero", "Nómada"],
    "Naturaleza": ["Océano", "Bosque", "Sol", "Nube"],
  };
  const profileAvatarNames = Object.values(profileAvatarCollections).flat();
  const profileAvatarFiles = ["xuper-1", "xuper-2", "xuper-3", "xuper-4", "xuper-5", "xuper-6", "xuper-7", "xuper-8", "orbita", "cometa", "nebulosa", "aurora", "explorador", "viajero", "pionero", "nomada", "oceano", "bosque", "sol", "nube"];
  function profileAvatarGraphic(value) {
    const index = /^avatar-(?:[0-9]|1[0-9])$/.test(value || "") ? Number(value.slice(7)) : 0;
    return `<img src="profile-avatars/${profileAvatarFiles[index]}.webp" alt="" loading="lazy" />`;
  }

  function openProfilesModal() {
    const restoreModalFocus = () => requestAnimationFrame(() => {
      const gridItems = getZoneElements("grid");
      if (gridItems.length) setFocus("grid", Math.min(state.focusIndex.grid || 0, gridItems.length - 1));
      else {
        const sidebarItems = getZoneElements("sidebar");
        if (sidebarItems.length) setFocus("sidebar", Math.min(state.focusIndex.sidebar || 0, sidebarItems.length - 1));
        else setFocus("header", 0);
      }
    });
    let modal = document.getElementById("xuper-profiles-modal");
    if (!modal) {
      let selectedAvatar = "avatar-0";
      modal = document.createElement("div");
      modal.id = "xuper-profiles-modal";
      modal.className = "modal-overlay hidden";
      modal.innerHTML = `
        <div class="profiles-modal-box">
          <div class="profiles-modal-head">
            <div>
              <span class="profiles-modal-kicker">XUPER TV</span>
              <h2>¿Quién está viendo ahora?</h2>
              <p class="profiles-modal-intro">Elige un perfil para personalizar recomendaciones y continuar donde lo dejaste.</p>
            </div>
            <button type="button" id="profiles-close-btn" class="detail-nf-close focusable" data-zone="modal" aria-label="Cerrar">✕</button>
          </div>
          <div id="profiles-grid" class="profiles-grid"></div>
          <div class="profiles-sync-panel" id="profiles-sync-panel">
            <div class="profiles-tabs" role="tablist" aria-label="Opciones de perfiles">
              <button type="button" class="profiles-tab is-active focusable" data-zone="modal" id="profiles-tab-account" role="tab" aria-selected="true" aria-controls="profiles-pane-account">Cuenta y Vinculación</button>
              <button type="button" class="profiles-tab focusable" data-zone="modal" id="profiles-tab-quick" role="tab" aria-selected="false" aria-controls="profiles-pane-quick">Opciones rápidas</button>
            </div>
            <section class="profiles-tab-pane is-active" id="profiles-pane-account" role="tabpanel" aria-labelledby="profiles-tab-account">
              <div class="profiles-sync-code-box">
                <span><small>Código para vincular tu TV o celular</small><strong id="profiles-sync-code-val">------</strong></span>
                <button type="button" id="profiles-copy-code" class="profiles-copy-code focusable" data-zone="modal" aria-label="Copiar código de vinculación" title="Copiar código">⧉</button>
              </div>
              <div id="profiles-auth-status" class="profiles-auth-status hidden">
                <span>Cuenta: <strong id="profiles-auth-email-label"></strong></span>
                <button type="button" id="profiles-logout-btn" class="player-btn player-btn-danger focusable" data-zone="modal" style="padding:4px 10px;font-size:0.78rem;">Cerrar sesión</button>
              </div>
              <div id="profiles-auth-form" class="profiles-auth-form">
                <input type="email" id="profiles-auth-email" class="focusable" data-zone="modal" placeholder="Correo electrónico" autocomplete="email" />
                <input type="password" id="profiles-auth-pass" class="focusable" data-zone="modal" placeholder="Contraseña" autocomplete="current-password" />
                <button type="button" id="profiles-login-btn" class="player-btn player-btn-orange focusable" data-zone="modal">Iniciar sesión</button>
                <div id="profiles-auth-msg" class="profiles-auth-msg" role="status" aria-live="polite"></div>
              </div>
              <button type="button" id="profiles-guest-btn" class="profiles-guest-btn focusable" data-zone="modal">Continuar sin iniciar sesión</button>
            </section>
            <section class="profiles-tab-pane" id="profiles-pane-quick" role="tabpanel" aria-labelledby="profiles-tab-quick" hidden>
              <div class="profiles-link-row">
                <input type="text" id="profiles-link-input" class="focusable" data-zone="modal" maxlength="6" placeholder="Código de otro dispositivo" />
                <button type="button" id="profiles-link-btn" class="player-btn player-btn-orange focusable" data-zone="modal">Vincular</button>
              </div>
              <div class="profiles-quick-links" aria-label="Más opciones">
                <button type="button" id="profiles-open-explore" class="profiles-quick-link focusable" data-zone="modal"><span aria-hidden="true">⌕</span>Explorar catálogo</button>
                <button type="button" id="profiles-open-history" class="profiles-quick-link focusable" data-zone="modal"><span aria-hidden="true">◷</span>Historial</button>
                <button type="button" id="profiles-open-m3u" class="profiles-quick-link focusable" data-zone="modal"><span aria-hidden="true">＋</span>Importar lista M3U</button>
              </div>
            </section>
            <div class="profiles-add-row" hidden>
              <input type="text" id="profiles-new-name" class="focusable" data-zone="modal" maxlength="18" placeholder="Nombre del perfil" />
              <button type="button" id="profiles-add-btn" class="player-btn player-btn-secondary focusable" data-zone="modal">Elegir avatar</button>
            </div>
          </div>
          <section class="profile-avatar-picker hidden" id="profile-avatar-picker" aria-label="Elegir avatar">
              <div class="profile-avatar-picker-head"><button type="button" class="profile-avatar-back focusable" data-zone="modal" id="profile-avatar-back" aria-label="Volver">‹</button><h3>Elige un avatar</h3><span></span></div>
              <div id="profile-avatar-feedback" class="profile-avatar-feedback" role="status" aria-live="polite"></div>
              ${Object.entries(profileAvatarCollections).map(([collection, names], groupIndex) => `<section class="profile-avatar-collection"><h4>${collection}</h4><div class="profile-avatar-options">${names.map((name, localIndex) => {
                const i = Object.keys(profileAvatarCollections).slice(0, groupIndex).reduce((n, key) => n + profileAvatarCollections[key].length, 0) + localIndex;
                return `<button type="button" class="profile-avatar-option focusable ${i === 0 ? "is-selected" : ""}" data-zone="modal" data-avatar="avatar-${i}" aria-label="${name}" title="${name}" aria-pressed="${i === 0}">${profileAvatarGraphic(`avatar-${i}`)}</button>`;
              }).join("")}</div></section>`).join("")}
              <button type="button" id="profile-avatar-confirm" class="player-btn player-btn-orange focusable" data-zone="modal">Usar este avatar y crear perfil</button>
          </section>
        </div>
      `;
      document.body.appendChild(modal);
      modal.addEventListener("click", (e) => {
        if (e.target === modal) {
          modal.classList.add("hidden");
          restoreModalFocus();
        }
      });
      modal.querySelector("#profiles-close-btn").addEventListener("click", () => {
        modal.classList.add("hidden");
        restoreModalFocus();
      });
      modal.querySelector("#profiles-guest-btn").addEventListener("click", () => {
        modal.classList.add("hidden");
        restoreModalFocus();
      });
      const activateProfilesTab = (tabName) => {
        const accountActive = tabName === "account";
        modal.querySelector("#profiles-tab-account").classList.toggle("is-active", accountActive);
        modal.querySelector("#profiles-tab-account").setAttribute("aria-selected", String(accountActive));
        modal.querySelector("#profiles-tab-quick").classList.toggle("is-active", !accountActive);
        modal.querySelector("#profiles-tab-quick").setAttribute("aria-selected", String(!accountActive));
        modal.querySelector("#profiles-pane-account").classList.toggle("is-active", accountActive);
        modal.querySelector("#profiles-pane-account").hidden = !accountActive;
        modal.querySelector("#profiles-pane-quick").classList.toggle("is-active", !accountActive);
        modal.querySelector("#profiles-pane-quick").hidden = accountActive;
      };
      modal.querySelector("#profiles-tab-account").addEventListener("click", () => activateProfilesTab("account"));
      modal.querySelector("#profiles-tab-quick").addEventListener("click", () => activateProfilesTab("quick"));
      modal.querySelector("#profiles-copy-code").addEventListener("click", async (event) => {
        const code = modal.querySelector("#profiles-sync-code-val").textContent.trim();
        if (!code || code === "------") return;
        const button = event.currentTarget;
        try {
          await navigator.clipboard.writeText(code);
          button.textContent = "✓";
          button.setAttribute("aria-label", "Código copiado");
          setTimeout(() => { button.textContent = "⧉"; button.setAttribute("aria-label", "Copiar código de vinculación"); }, 1400);
        } catch (err) {
          setAuthMsg("No se pudo copiar el código en este navegador.", true);
        }
      });
      modal.querySelector("#profiles-grid").addEventListener("click", (event) => {
        if (event.target.closest(".profile-card-btn:not(.profile-card-new)")) modal.classList.add("hidden");
      });

      const setAuthMsg = (txt, isErr = false) => {
        const msgEl = modal.querySelector("#profiles-auth-msg");
        if (!msgEl) return;
        msgEl.textContent = txt || "";
        msgEl.style.color = isErr ? "#f87171" : "#34d399";
      };

      const refreshAuthUI = () => {
        const email = (currentAccount && currentAccount.email) || localStorage.getItem(STORAGE_AUTH_EMAIL) || "";
        const stEl = modal.querySelector("#profiles-auth-status");
        const fmEl = modal.querySelector("#profiles-auth-form");
        const lbl = modal.querySelector("#profiles-auth-email-label");
        if (email) {
          if (stEl) stEl.classList.remove("hidden");
          if (fmEl) fmEl.classList.add("hidden");
          if (lbl) lbl.textContent = email;
        } else {
          if (stEl) stEl.classList.add("hidden");
          if (fmEl) fmEl.classList.remove("hidden");
        }
      };

      modal.querySelector("#profiles-login-btn").addEventListener("click", async () => {
        const email = (modal.querySelector("#profiles-auth-email").value || "").trim().toLowerCase();
        const password = modal.querySelector("#profiles-auth-pass").value || "";
        if (!email || password.length < 6) return setAuthMsg("Ingresa correo y contraseña (mín. 6 caracteres).", true);
        setAuthMsg("Iniciando sesión...");
        try {
          const authRes = await sbAuthFetch("token?grant_type=password", { email, password });
          const uid = authRes && authRes.user && authRes.user.id;
          if (!uid) throw new Error("No se pudo verificar el usuario.");
          authAccessToken = authRes.access_token || "";
          try { if (authAccessToken) localStorage.setItem(STORAGE_AUTH_TOKEN, authAccessToken); } catch (e) {}
          const accs = await sbFetch(`xuper_accounts?auth_user_id=eq.${uid}&select=*`);
          if (Array.isArray(accs) && accs[0]) {
            currentAccount = accs[0];
            try {
              localStorage.setItem(STORAGE_SYNC_CODE, currentAccount.sync_code);
              localStorage.setItem(STORAGE_AUTH_EMAIL, email);
            } catch (e) {}
            profilesList = await sbFetch(`xuper_profiles?account_id=eq.${currentAccount.id}&order=updated_at.asc&select=*`) || [];
            if (profilesList[0]) applyProfileToAppState(profilesList[0]);
          } else if (currentAccount) {
            const syncCode = (localStorage.getItem(STORAGE_SYNC_CODE) || "").toUpperCase();
            if (syncCode) {
              const linked = await sbFetch(`xuper_accounts?sync_code=eq.${encodeURIComponent(syncCode)}&select=id`);
              if (linked && linked[0]) {
                await sbFetch(`xuper_accounts?id=eq.${linked[0].id}`, { method: "PATCH", body: { auth_user_id: uid, email } });
                currentAccount = Object.assign({}, currentAccount, linked[0], { auth_user_id: uid, email });
                profilesList = await sbFetch(`xuper_profiles?account_id=eq.${currentAccount.id}&order=updated_at.asc&select=*`) || [];
                if (profilesList[0]) applyProfileToAppState(profilesList[0]);
              }
            }
          }
          if (!currentAccount) throw new Error("No se encontró la cuenta vinculada a este correo. Vincula primero el código de tu TV.");
          setAuthMsg("Sesión iniciada correctamente.");
          refreshAuthUI();
          renderProfilesGrid(modal);
        } catch (err) {
          setAuthMsg(err.message || "Error al iniciar sesión.", true);
        }
      });

      modal.querySelector("#profiles-logout-btn").addEventListener("click", () => {
        try { localStorage.removeItem(STORAGE_AUTH_EMAIL); } catch (e) {}
        try { localStorage.removeItem(STORAGE_AUTH_TOKEN); } catch (e) {}
        authAccessToken = "";
        if (currentAccount) currentAccount.email = "";
        setAuthMsg("");
        refreshAuthUI();
      });

      refreshAuthUI();
      modal.querySelector("#profiles-link-btn").addEventListener("click", async () => {
        const inp = modal.querySelector("#profiles-link-input");
        const code = (inp && inp.value || "").trim().toUpperCase();
        if (code.length < 4) return;
        const ok = await loadOrCreateAccount(code);
        if (ok && profilesList[0]) {
          applyProfileToAppState(profilesList[0]);
          renderProfilesGrid(modal);
          if (inp) inp.value = "";
        } else {
          alert("No se encontró ninguna cuenta con ese código.");
        }
      });
      modal.querySelector("#profiles-open-explore").addEventListener("click", () => {
        modal.classList.add("hidden");
        if (typeof selectSection === "function") selectSection("explore");
        requestAnimationFrame(() => setFocus("grid", 0));
      });
      modal.querySelector("#profiles-open-history").addEventListener("click", () => {
        modal.classList.add("hidden");
        if (typeof selectSection === "function") selectSection("history");
        requestAnimationFrame(() => setFocus("grid", 0));
      });
      modal.querySelector("#profiles-open-m3u").addEventListener("click", () => {
        modal.classList.add("hidden");
        if (typeof window.openXuperM3uModal === "function") window.openXuperM3uModal();
      });
      modal.querySelector("#profiles-add-btn").addEventListener("click", () => {
        const feedback = modal.querySelector("#profile-avatar-feedback");
        if (feedback) { feedback.textContent = ""; feedback.className = "profile-avatar-feedback"; }
        const inp = modal.querySelector("#profiles-new-name");
        if (inp && !inp.value.trim()) {
          inp.focus();
          const authMsg = modal.querySelector("#profiles-auth-msg");
          if (authMsg) { authMsg.textContent = "Escribe un nombre para el perfil y luego elige su avatar."; authMsg.style.color = "#fbbf24"; }
          return;
        }
        const accountEmail = currentAccount && (currentAccount.email || localStorage.getItem(STORAGE_AUTH_EMAIL));
        if (!authAccessToken || !accountEmail) {
          const authMsg = modal.querySelector("#profiles-auth-msg");
          if (authMsg) {
            authMsg.textContent = "Inicia sesión para guardar perfiles y elegir su avatar. Puedes continuar como invitado sin crear uno.";
            authMsg.style.color = "#fbbf24";
          }
          modal.querySelector("#profiles-auth-email").focus();
          return;
        }
        modal.querySelector("#profile-avatar-picker").classList.remove("hidden");
        modal.querySelector("#profiles-sync-panel").classList.add("hidden");
        modal.querySelector(".profiles-modal-box").classList.add("is-choosing-avatar");
        const avatarOptions = getZoneElements("modal");
        const firstAvatar = modal.querySelector(".profile-avatar-option");
        if (firstAvatar) setFocus("modal", avatarOptions.indexOf(firstAvatar));
      });
      modal.querySelector("#profile-avatar-back").addEventListener("click", () => {
        modal.querySelector("#profile-avatar-picker").classList.add("hidden");
        modal.querySelector("#profiles-sync-panel").classList.remove("hidden");
        modal.querySelector(".profiles-modal-box").classList.remove("is-choosing-avatar");
        const addButton = modal.querySelector("#profiles-add-btn");
        const modalItems = getZoneElements("modal");
        if (addButton && modalItems.includes(addButton)) setFocus("modal", modalItems.indexOf(addButton));
      });
      modal.querySelector("#profile-avatar-confirm").addEventListener("click", async () => {
        const inp = modal.querySelector("#profiles-new-name");
        const name = (inp && inp.value || "").trim();
        const feedback = modal.querySelector("#profile-avatar-feedback");
        const confirm = modal.querySelector("#profile-avatar-confirm");
        const showFeedback = (message, isError = false) => {
          if (!feedback) return;
          feedback.textContent = message;
          feedback.className = `profile-avatar-feedback${isError ? " is-error" : " is-success"}`;
        };
        if (!name) {
          showFeedback("Vuelve y escribe un nombre para el perfil.", true);
          modal.querySelector("#profile-avatar-back").focus();
          return;
        }
        if (!currentAccount || !authAccessToken) {
          showFeedback("Inicia sesión para guardar este perfil y su avatar.", true);
          return;
        }
        if (profilesList.some((profile) => String(profile.name || "").toLocaleLowerCase() === name.toLocaleLowerCase())) {
          showFeedback("Ya existe un perfil con ese nombre. Elige otro.", true);
          return;
        }
        if (confirm) { confirm.disabled = true; confirm.textContent = "Creando perfil…"; }
        showFeedback("Guardando tu perfil…");
        try {
          const created = await sbFetch("xuper_profiles", {
            method: "POST",
            body: {
              account_id: currentAccount.id,
              name,
              avatar_color: "#22c55e",
              avatar_url: selectedAvatar,
              is_kids: /niñ|kid/i.test(name)
            }
          });
          if (Array.isArray(created) && created[0]) {
            const profile = created[0];
            profilesList.push(profile);
            if (Array.isArray(state.favorites)) profile.favorites = state.favorites.slice();
            if (Array.isArray(state.historyIds)) profile.history_ids = state.historyIds.slice();
            if (state.playbackProgress && typeof state.playbackProgress === "object") profile.playback_progress = Object.assign({}, state.playbackProgress);
            if (state.watchedEpisodes && typeof state.watchedEpisodes === "object") profile.watched_episodes = Object.assign({}, state.watchedEpisodes);
            try { localStorage.setItem(`${STORAGE_KEYS.MY_LIST}:${profile.id}`, JSON.stringify(state.myList || [])); } catch (e) {}
            applyProfileToAppState(profile);
            if (inp) inp.value = "";
            modal.querySelector(".profiles-add-row").hidden = true;
            modal.querySelector("#profile-avatar-picker").classList.add("hidden");
            modal.querySelector("#profiles-sync-panel").classList.remove("hidden");
            modal.querySelector(".profiles-modal-box").classList.remove("is-choosing-avatar");
            renderProfilesGrid(modal);
            requestAnimationFrame(() => {
              const cards = getZoneElements("modal");
              const activeCard = modal.querySelector(".profile-card-btn.is-active");
              if (activeCard && cards.includes(activeCard)) setFocus("modal", cards.indexOf(activeCard));
            });
            const authMsg = modal.querySelector("#profiles-auth-msg");
            if (authMsg) { authMsg.textContent = `Perfil «${profile.name}» creado y seleccionado.`; authMsg.style.color = "#34d399"; }
          } else {
            showFeedback("No se recibió confirmación al guardar. Revisa la conexión e inténtalo de nuevo.", true);
          }
        } catch (e) {
          const detail = String(e && e.message || "");
          const friendly = /row-level security|violates row|permission denied/i.test(detail)
            ? "Supabase no permitió crear el perfil. Revisa las políticas de acceso de xuper_profiles."
            : /duplicate|unique/i.test(detail)
              ? "Ya existe un perfil con ese nombre. Elige otro."
              : "No se pudo guardar el perfil. Comprueba la conexión e inténtalo de nuevo.";
          showFeedback(friendly, true);
          console.error("No se pudo crear el perfil", e);
        } finally {
          if (confirm) { confirm.disabled = false; confirm.textContent = "Usar este avatar y crear perfil"; }
        }
      });
      modal.querySelectorAll(".profile-avatar-option").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedAvatar = btn.dataset.avatar || "avatar-0";
          modal.querySelectorAll(".profile-avatar-option").forEach((option) => option.setAttribute("aria-pressed", String(option === btn)));
          modal.querySelectorAll(".profile-avatar-option").forEach((option) => option.classList.toggle("is-selected", option === btn));
        });
      });
    }
    renderProfilesGrid(modal);
    modal.classList.remove("hidden");
    modal.setAttribute("aria-hidden", "false");
    requestAnimationFrame(() => setFocus("modal", 0));
  }
  window.openXuperProfilesModal = openProfilesModal;

  function renderProfilesGrid(modal) {
    const grid = modal.querySelector("#profiles-grid");
    const codeEl = modal.querySelector("#profiles-sync-code-val");
    if (codeEl) codeEl.textContent = (currentAccount && currentAccount.sync_code) || "------";
    if (!grid) return;
    grid.innerHTML = "";

    profilesList.forEach((p) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = `profile-card-btn focusable ${activeProfile && activeProfile.id === p.id ? "is-active" : ""}`;
      card.dataset.zone = "modal";
      const initial = String(p.name || "U").trim().charAt(0).toUpperCase();
      const avatar = profileAvatarGraphic(p.avatar_url || (p.is_kids || /niñ|kid/i.test(p.name || "") ? "avatar-2" : "avatar-0"));
      card.innerHTML = `
        <div class="profile-avatar-box">${avatar}</div>
        <span>${p.name}</span>
      `;
      card.addEventListener("click", () => {
        applyProfileToAppState(p);
        modal.classList.add("hidden");
        requestAnimationFrame(() => {
          const gridItems = getZoneElements("grid");
          if (gridItems.length) setFocus("grid", Math.min(state.focusIndex.grid || 0, gridItems.length - 1));
          else setFocus("header", 0);
        });
        if (p.is_kids && typeof selectSection === "function") {
          selectSection("kids");
        }
      });
      grid.appendChild(card);
    });
    const newProfile = document.createElement("button");
    newProfile.type = "button";
    newProfile.id = "profiles-new-profile-btn";
    newProfile.className = "profile-card-btn profile-card-new focusable";
    newProfile.dataset.zone = "modal";
    newProfile.innerHTML = '<span class="profile-avatar-box" aria-hidden="true">+</span><span>Nuevo perfil</span>';
    newProfile.addEventListener("click", () => {
      const row = modal.querySelector(".profiles-add-row");
      row.hidden = false;
      newProfile.hidden = true;
      const nameInput = modal.querySelector("#profiles-new-name");
      const modalItems = getZoneElements("modal");
      if (nameInput && modalItems.includes(nameInput)) setFocus("modal", modalItems.indexOf(nameInput));
    });
    grid.appendChild(newProfile);
  }

  function injectProfileButton() {
    const topRight = document.querySelector(".topbar-right");
    if (!topRight || document.getElementById("btn-profile-switcher")) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "btn-profile-switcher";
    btn.className = "pill-btn profile-switcher-btn focusable";
    btn.dataset.zone = "header";
    btn.dataset.index = "3";
    btn.dataset.action = "open-profiles-modal";
    btn.title = "Perfiles y Sincronización";
    btn.innerHTML = `<span class="profile-btn-avatar" aria-hidden="true"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg></span><span class="profile-btn-name">Perfiles</span>`;
    topRight.appendChild(btn);
    document.querySelectorAll('.xuper-topbar .focusable[data-zone="header"]').forEach((el, index) => { el.dataset.index = String(index); });
    updateProfileButtonUI();
  }

  async function initProfilesSync() {
    injectProfileButton();
    restoreCachedProfilesState();
    try {
      await ensureAccountLoaded();
      let savedProfId = "";
      try { savedProfId = localStorage.getItem(STORAGE_PROFILE_ID) || ""; } catch (e) {}
      const picked = profilesList.find((p) => String(p.id) === String(savedProfId)) || profilesList[0];
      if (picked) applyProfileToAppState(picked);
    } catch (e) {
      supabaseOffline = true;
      console.warn("Sincronización de perfiles en modo local (Supabase no disponible):", e && e.message ? e.message : e);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => { initProfilesSync(); });
  } else {
    initProfilesSync();
  }
})();
