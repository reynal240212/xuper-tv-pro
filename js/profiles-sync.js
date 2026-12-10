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

  let currentAccount = null;
  let profilesList = [];
  let activeProfile = null;
  let syncTimer = null;
  let authAccessToken = "";
  try { authAccessToken = localStorage.getItem(STORAGE_AUTH_TOKEN) || ""; } catch (e) {}
  window.xuperIsKidsProfileActive = () => Boolean(activeProfile && activeProfile.is_kids);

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
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      method: opts.method || "GET",
      headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined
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
      console.error("Supabase request failed", { status: res.status, path, detail });
      throw error;
    }
    return txt ? JSON.parse(txt) : null;
  }

  function genSyncCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
  }

  function applyProfileToAppState(prof) {
    if (!prof || typeof state === "undefined") return;
    activeProfile = prof;
    try { localStorage.setItem(STORAGE_PROFILE_ID, prof.id); } catch (e) {}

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
    if (typeof filterAndRenderBento === "function" && state.currentSection !== "tv") {
      filterAndRenderBento();
    }
  }

  function updateProfileButtonUI() {
    const btn = document.getElementById("btn-profile-switcher");
    if (!btn) return;
    const nameEl = btn.querySelector(".profile-btn-name");
    const dotEl = btn.querySelector(".profile-btn-dot");
    if (activeProfile) {
      if (nameEl) nameEl.textContent = activeProfile.name;
      if (dotEl) dotEl.style.background = activeProfile.avatar_color || "#007aff";
    } else {
      if (nameEl) nameEl.textContent = "Perfiles";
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
        return true;
      }
      if (authAccessToken) {
        sbFetch(`xuper_profile_preferences?profile_id=eq.${prof.id}&select=preferences`)
          .then((rows) => { if (rows && rows[0] && rows[0].preferences) prof.recommendation_preferences = rows[0].preferences; })
          .catch((err) => console.warn("No se pudieron cargar preferencias", err));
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
    return true;
  }

  window.syncProfileToCloud = function () {
    if (!activeProfile || typeof state === "undefined") return;
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(async () => {
      try {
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
      } catch (e) {}
    }, 1500);
  };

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
    async toggleWatchlist(item, listName = "Ver después") {
      if (!activeProfile || !authAccessToken || !item) return false;
      const contentId = String(item.id || item.portalId || item.name);
      try {
        const existing = await sbFetch(`xuper_watchlist?profile_id=eq.${activeProfile.id}&content_id=eq.${encodeURIComponent(contentId)}&list_name=eq.${encodeURIComponent(listName)}&select=id`);
        if (existing && existing.length) await sbFetch(`xuper_watchlist?id=eq.${existing[0].id}`, { method: "DELETE", headers: { Prefer: "return=minimal" } });
        else await sbFetch("xuper_watchlist", { method: "POST", headers: { Prefer: "return=minimal" }, body: { profile_id: activeProfile.id, content_id: contentId, content_title: item.name || "", list_name: listName } });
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
            <button type="button" id="profiles-close-btn" class="detail-nf-close" aria-label="Cerrar">✕</button>
          </div>
          <div id="profiles-grid" class="profiles-grid"></div>
          <button type="button" id="profiles-guest-btn" class="profiles-guest-btn">Continuar sin iniciar sesión</button>
          <div class="profiles-sync-panel" id="profiles-sync-panel">
            <div class="profiles-sync-code-box">
              <span>Código para vincular tu TV o Celular:</span>
              <strong id="profiles-sync-code-val">------</strong>
            </div>
            <div id="profiles-auth-status" class="profiles-auth-status hidden">
              <span>Cuenta: <strong id="profiles-auth-email-label"></strong></span>
              <button type="button" id="profiles-logout-btn" class="player-btn player-btn-danger" style="padding:4px 10px;font-size:0.78rem;">Cerrar sesión</button>
            </div>
            <div id="profiles-auth-form" class="profiles-auth-form">
              <input type="email" id="profiles-auth-email" placeholder="Correo electrónico" autocomplete="email" />
              <input type="password" id="profiles-auth-pass" placeholder="Contraseña (mín. 6 caracteres)" autocomplete="current-password" />
              <div class="profiles-auth-btns">
                <button type="button" id="profiles-login-btn" class="player-btn player-btn-orange">Iniciar sesión</button>
              </div>
              <div id="profiles-auth-msg" class="profiles-auth-msg"></div>
            </div>
            <div class="profiles-link-row">
              <input type="text" id="profiles-link-input" maxlength="6" placeholder="Código de otro dispositivo (ej. XUP482)" />
              <button type="button" id="profiles-link-btn" class="player-btn player-btn-orange">Vincular</button>
            </div>
            <div class="profiles-add-row">
              <input type="text" id="profiles-new-name" maxlength="18" placeholder="Nuevo perfil (ej. Invitado)" />
              <button type="button" id="profiles-add-btn" class="player-btn player-btn-secondary">Elegir avatar</button>
            </div>
          </div>
          <section class="profile-avatar-picker hidden" id="profile-avatar-picker" aria-label="Elegir avatar">
              <div class="profile-avatar-picker-head"><button type="button" class="profile-avatar-back" id="profile-avatar-back" aria-label="Volver">‹</button><h3>Elige un avatar</h3><span></span></div>
              ${Object.entries(profileAvatarCollections).map(([collection, names], groupIndex) => `<section class="profile-avatar-collection"><h4>${collection}</h4><div class="profile-avatar-options">${names.map((name, localIndex) => {
                const i = Object.keys(profileAvatarCollections).slice(0, groupIndex).reduce((n, key) => n + profileAvatarCollections[key].length, 0) + localIndex;
                return `<button type="button" class="profile-avatar-option ${i === 0 ? "is-selected" : ""}" data-avatar="avatar-${i}" aria-label="${name}" title="${name}" aria-pressed="${i === 0}">${profileAvatarGraphic(`avatar-${i}`)}</button>`;
              }).join("")}</div></section>`).join("")}
              <button type="button" id="profile-avatar-confirm" class="player-btn player-btn-orange">Usar este avatar y crear perfil</button>
          </section>
        </div>
      `;
      document.body.appendChild(modal);
      modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.classList.add("hidden");
      });
      modal.querySelector("#profiles-close-btn").addEventListener("click", () => {
        modal.classList.add("hidden");
      });
      modal.querySelector("#profiles-guest-btn").addEventListener("click", () => {
        modal.classList.add("hidden");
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
          else if (currentAccount) {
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
          } else if (currentAccount) {
            await sbFetch(`xuper_accounts?id=eq.${currentAccount.id}`, {
              method: "PATCH",
              body: { auth_user_id: uid, email }
            });
            currentAccount.auth_user_id = uid;
            currentAccount.email = email;
            try { localStorage.setItem(STORAGE_AUTH_EMAIL, email); } catch (e) {}
          }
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
      modal.querySelector("#profiles-add-btn").addEventListener("click", () => {
        modal.querySelector("#profile-avatar-picker").classList.remove("hidden");
        modal.querySelector("#profiles-sync-panel").classList.add("hidden");
        modal.querySelector(".profiles-modal-box").classList.add("is-choosing-avatar");
      });
      modal.querySelector("#profile-avatar-back").addEventListener("click", () => {
        modal.querySelector("#profile-avatar-picker").classList.add("hidden");
        modal.querySelector("#profiles-sync-panel").classList.remove("hidden");
        modal.querySelector(".profiles-modal-box").classList.remove("is-choosing-avatar");
      });
      modal.querySelector("#profile-avatar-confirm").addEventListener("click", async () => {
        const inp = modal.querySelector("#profiles-new-name");
        const name = (inp && inp.value || "").trim();
        if (!name || !currentAccount) return;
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
            profilesList.push(created[0]);
            if (inp) inp.value = "";
            renderProfilesGrid(modal);
          }
        } catch (e) {}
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
  }

  function renderProfilesGrid(modal) {
    const grid = modal.querySelector("#profiles-grid");
    const codeEl = modal.querySelector("#profiles-sync-code-val");
    if (codeEl) codeEl.textContent = (currentAccount && currentAccount.sync_code) || "------";
    if (!grid) return;
    grid.innerHTML = "";

    profilesList.forEach((p) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = `profile-card-btn ${activeProfile && activeProfile.id === p.id ? "is-active" : ""}`;
      const initial = String(p.name || "U").trim().charAt(0).toUpperCase();
      const avatar = profileAvatarGraphic(p.avatar_url);
      card.innerHTML = `
        <div class="profile-avatar-box">${avatar}</div>
        <span>${p.name}</span>
      `;
      card.addEventListener("click", () => {
        applyProfileToAppState(p);
        modal.classList.add("hidden");
        if (p.is_kids && typeof selectSection === "function") {
          selectSection("kids");
        }
      });
      grid.appendChild(card);
    });
  }

  function injectProfileButton() {
    const topRight = document.querySelector(".topbar-right");
    if (!topRight || document.getElementById("btn-profile-switcher")) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "btn-profile-switcher";
    btn.className = "pill-btn profile-switcher-btn focusable";
    btn.title = "Perfiles y Sincronización";
    btn.innerHTML = `<span class="profile-btn-dot"></span><span class="profile-btn-name">Perfiles</span>`;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      openProfilesModal();
    });
    const clock = topRight.querySelector(".topbar-clock");
    if (clock) topRight.insertBefore(btn, clock);
    else topRight.appendChild(btn);
    updateProfileButtonUI();
  }

  async function initProfilesSync() {
    injectProfileButton();
    try {
      await loadOrCreateAccount();
      let savedProfId = "";
      try { savedProfId = localStorage.getItem(STORAGE_PROFILE_ID) || ""; } catch (e) {}
      const picked = profilesList.find((p) => p.id === savedProfId) || profilesList[0];
      if (picked) applyProfileToAppState(picked);
    } catch (e) {}
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(initProfilesSync, 400));
  } else {
    setTimeout(initProfilesSync, 400);
  }
})();
