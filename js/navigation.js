"use strict";

  // =========================================================================
  // 7. NAVEGACIÓN ESPACIAL D-PAD (CONTROL REMOTO Y TECLADO)
  // =========================================================================
  function getZoneElements(zoneName) {
    const shell = document.getElementById("app-container");
    const phoneBottomNav = window.matchMedia("(max-width: 640px)").matches;
    if (zoneName === "sidebar" && !phoneBottomNav && window.matchMedia("(max-width: 960px)").matches && !shell?.classList.contains("is-mobile-nav-open")) return [];
    return Array.from(document.querySelectorAll(`.focusable[data-zone="${zoneName}"]`)).filter((el) => {
      if (el.disabled || el.closest(".hidden, [hidden], [aria-hidden='true']")) return false;
      const style = window.getComputedStyle(el);
      return style.display !== "none" && style.visibility !== "hidden" && el.getClientRects().length > 0;
    });
  }

  function setFocus(zoneName, index) {
    const elements = getZoneElements(zoneName);
    if (elements.length === 0) return;

    const clampedIndex = Math.max(0, Math.min(index, elements.length - 1));
    state.activeZone = zoneName;
    state.focusIndex[zoneName] = clampedIndex;

    document.querySelectorAll(".tv-focused").forEach((el) => el.classList.remove("tv-focused"));

    const target = elements[clampedIndex];
    if (target) {
      target.classList.add("tv-focused");
      try { target.focus({ preventScroll: true }); } catch (err) { target.focus(); }

      if (zoneName === "grid" || zoneName === "sidebar" || zoneName === "filters" || zoneName === "detail" || zoneName === "modal") {
        const inlineMode = target.classList.contains("netflix-card") ? "center" : "nearest";
        target.scrollIntoView({ behavior: "smooth", block: "nearest", inline: inlineMode });
      }
    }
  }

  document.addEventListener("backbutton", (e) => {
    const profilesModal = document.getElementById("xuper-profiles-modal");
    if (profilesModal && !profilesModal.classList.contains("hidden")) {
      e.preventDefault();
      const avatarPicker = profilesModal.querySelector("#profile-avatar-picker");
      if (avatarPicker && !avatarPicker.classList.contains("hidden")) profilesModal.querySelector("#profile-avatar-back")?.click();
      else profilesModal.querySelector("#profiles-close-btn")?.click();
    } else if (document.getElementById("app-container")?.classList.contains("is-mobile-nav-open")) {
      e.preventDefault();
      document.getElementById("mobile-menu-toggle")?.click();
      const menuIndex = getZoneElements("header").findIndex((el) => el.dataset.action === "toggle-mobile-menu");
      if (menuIndex >= 0) setFocus("header", menuIndex);
    } else if (!dom.playerOverlay.classList.contains("hidden")) {
      e.preventDefault();
      closePlayer();
    } else if (!dom.detailModal.classList.contains("hidden")) {
      e.preventDefault();
      closeDetailModal();
    } else if (dom.m3uModal && !dom.m3uModal.classList.contains("hidden")) {
      e.preventDefault();
      closeM3uModal();
    }
  });

  function setupKeyboardNavigation() {
    // Mouse and touch scrolling must not be hijacked by the TV/D-pad focus.
    // Keep spatial focus for keyboard/remote navigation, but let pointer users
    // scroll the catalog naturally after leaving the player.
    if (!window.__xuperPointerFocusReleased) {
      const releaseSpatialFocus = (event) => {
        const scrollHost = dom.contentScroll;
        if (!scrollHost || !scrollHost.contains(event.target)) return;
        document.querySelectorAll(".tv-focused").forEach((el) => el.classList.remove("tv-focused"));
        state.activeZone = null;
      };
      dom.contentScroll?.addEventListener("pointerdown", releaseSpatialFocus, { passive: true });
      dom.contentScroll?.addEventListener("wheel", releaseSpatialFocus, { passive: true });
      window.__xuperPointerFocusReleased = true;
    }

    window.addEventListener("keydown", (event) => {
      const key = event.key;
      const code = event.keyCode || event.which;
      const isLeft = key === "ArrowLeft" || key === "DPAD_LEFT" || key === "Left" || code === 21 || code === 37;
      const isUp = key === "ArrowUp" || key === "DPAD_UP" || key === "Up" || code === 19 || code === 38;
      const isRight = key === "ArrowRight" || key === "DPAD_RIGHT" || key === "Right" || code === 22 || code === 39;
      const isDown = key === "ArrowDown" || key === "DPAD_DOWN" || key === "Down" || code === 20 || code === 40;
      const isEnter = key === "Enter" || key === "Select" || key === "DPAD_CENTER" || key === " " || code === 23 || code === 66 || code === 13;
      const isBack = key === "Escape" || key === "Backspace" || key === "BrowserBack" || key === "GoBack" || key === "Back" || code === 4 || code === 8 || code === 27 || code === 111 || code === 461 || code === 10009;

      const activeEl = document.activeElement;
      const activeTag = activeEl ? activeEl.tagName : "";
      const profilesModal = document.getElementById("xuper-profiles-modal");
      const isTypingInSearch = activeEl === dom.searchInput;
      const isTypingInModal = state.activeZone === "modal" && (activeTag === "INPUT" || activeTag === "TEXTAREA");

      if (isTypingInSearch) {
        if (isDown) {
          event.preventDefault();
          if (state.filteredChannels.length > 0) setFocus("grid", 0);
          return;
        }
        if (isLeft) {
          if (dom.searchInput.selectionStart === 0) {
            event.preventDefault();
            setFocus("header", 2);
            return;
          }
        }
        if (isRight) {
          if (dom.searchInput.selectionStart === dom.searchInput.value.length) {
            event.preventDefault();
            setFocus("header", 4);
            return;
          }
        }
        if (isBack) {
          event.preventDefault();
          clearSearchInput();
          if (state.filteredChannels.length > 0) setFocus("grid", 0);
          return;
        }
        return;
      }

      if (isTypingInModal) {
        if (isBack) {
          event.preventDefault();
          if (profilesModal && !profilesModal.classList.contains("hidden")) {
            profilesModal.querySelector("#profiles-close-btn")?.click();
          } else {
            closeM3uModal();
          }
          return;
        }
        if (isUp || isDown) {
          event.preventDefault();
          handleModalKey({ isLeft: false, isRight: false, isUp, isDown, isEnter: false });
          return;
        }
        if (isEnter && profilesModal && !profilesModal.classList.contains("hidden")) {
          event.preventDefault();
          handleModalKey({ isLeft: false, isRight: false, isUp: false, isDown: false, isEnter: true });
          return;
        }
        return;
      }

      if (state.activeZone !== "modal" && state.activeZone !== "detail" && /^[0-9]$/.test(key)) {
        event.preventDefault();
        handleNumericInput(key);
        return;
      }

      const isPageNext = key === "PageDown" || key === "ChannelDown" || code === 34 || code === 428;
      const isPagePrev = key === "PageUp" || key === "ChannelUp" || code === 33 || code === 427;
      const isFavoriteShortcut = key === "f" || key === "F" || key === "ColorF0Red" || code === 403;
      const isFitShortcut = key === "z" || key === "Z";

      if (isLeft || isRight || isUp || isDown || isEnter || isBack || isPageNext || isPagePrev || isFavoriteShortcut || isFitShortcut) {
        event.preventDefault();
      }

      const shell = document.getElementById("app-container");
      if (isBack && shell?.classList.contains("is-mobile-nav-open")) {
        document.getElementById("mobile-menu-toggle")?.click();
        const menuIndex = getZoneElements("header").findIndex((el) => el.dataset.action === "toggle-mobile-menu");
        if (menuIndex >= 0) setFocus("header", menuIndex);
        return;
      }
      if (isBack && profilesModal && !profilesModal.classList.contains("hidden")) {
        const avatarPicker = profilesModal.querySelector("#profile-avatar-picker");
        if (avatarPicker && !avatarPicker.classList.contains("hidden")) profilesModal.querySelector("#profile-avatar-back")?.click();
        else profilesModal.querySelector("#profiles-close-btn")?.click();
        return;
      }
      if (!state.activeZone || getZoneElements(state.activeZone).length === 0) {
        const activeTarget = document.activeElement?.closest?.(".focusable[data-zone]");
        const activeZone = activeTarget?.dataset.zone;
        const activeItems = activeZone ? getZoneElements(activeZone) : [];
        if (activeTarget && activeItems.includes(activeTarget)) setFocus(activeZone, activeItems.indexOf(activeTarget));
        else if (profilesModal && !profilesModal.classList.contains("hidden")) setFocus("modal", 0);
        else if (shell?.classList.contains("is-mobile-nav-open")) setFocus("sidebar", 0);
        else if (!dom.playerOverlay.classList.contains("hidden")) setFocus("player", 0);
        else if (!dom.detailModal.classList.contains("hidden")) setFocus("detail", 0);
        else if (state.filteredChannels.length > 0) setFocus("grid", Math.max(0, state.focusIndex.grid));
        else setFocus("header", 0);
      }

      if (isEnter && state.numpadBuffer.length > 0) {
        commitNumericTuning();
        return;
      }

      if (isFavoriteShortcut) {
        handleQuickFavorite();
        return;
      }

      if (isFitShortcut && state.activeZone === "player") {
        cycleFitMode();
        return;
      }

      if (isPageNext || isPagePrev) {
        handlePageFlip(isPageNext ? 1 : -1);
        return;
      }

      if (isBack) {
        handleBackButton();
        return;
      }

      switch (state.activeZone) {
        case "header":
          handleHeaderNavigation({ isLeft, isRight, isDown, isEnter });
          break;
        case "sidebar":
          handleSidebarNavigation({ isLeft, isUp, isDown, isRight, isEnter });
          break;
        case "filters":
          handleFiltersNavigation({ isLeft, isRight, isUp, isDown, isEnter });
          break;
        case "grid":
          handleBentoGridNavigation({ isLeft, isRight, isUp, isDown, isEnter });
          break;
        case "live":
          handleLiveListNavigation({ isLeft, isUp, isDown, isEnter });
          break;
        case "detail":
          handleDetailNavigation({ isLeft, isRight, isUp, isDown, isEnter });
          break;
        case "player":
          handlePlayerNavigation({ isLeft, isRight, isUp, isDown, isEnter });
          break;
        case "error":
          handleErrorNavigation({ isLeft, isRight, isUp, isDown, isEnter });
          break;
        case "modal":
          handleModalKey({ isLeft, isRight, isUp, isDown, isEnter });
          break;
      }
    });
  }

  function handleHeaderNavigation({ isLeft, isRight, isDown, isEnter }) {
    const items = getZoneElements("header");
    let idx = state.focusIndex.header;

    if (isLeft && idx > 0) {
      setFocus("header", idx - 1);
    } else if (isRight && idx < items.length - 1) {
      setFocus("header", idx + 1);
    } else if (isDown) {
      const focused = items[idx];
      if (focused && focused.dataset.action === "toggle-mobile-menu") {
        focused.click();
        setFocus("sidebar", 0);
        return;
      }
      const filterItems = getZoneElements("filters");
      if (filterItems.length > 0) {
        setFocus("filters", 0);
      } else if (state.filteredChannels.length > 0) {
        setFocus("grid", 0);
      } else {
        setFocus("sidebar", state.focusIndex.sidebar);
      }
    } else if (isEnter) {
      const btn = items[idx];
      if (!btn) return;
      executeHeaderAction(btn.dataset.action);
    }
  }

  function executeHeaderAction(action) {
    if (action === "toggle-mobile-menu") {
      const btn = document.getElementById("mobile-menu-toggle");
      if (btn) btn.click();
    } else if (action === "reset-home") {
      clearSearchInput(false);
      state.activeGenre = "ALL";
      state.sortBy = "default";
      syncSortPillsUI();
      selectSection("featured");
      setFocus("grid", 0);
    } else if (action === "go-history") {
      selectSection("history");
    } else if (action === "go-favorites") {
      selectSection("favorites");
    } else if (action === "go-my-list") {
      selectSection("myList");
    } else if (action === "toggle-view-mode") {
      toggleViewMode();
    } else if (action === "toggle-cors-mode") {
      cycleCorsMode();
    } else if (action === "open-m3u-modal") {
      openM3uModal();
    } else if (action === "open-profiles-modal") {
      if (typeof window.openXuperProfilesModal === "function") window.openXuperProfilesModal();
    } else if (action === "toggle-search") {
      const wrap = document.getElementById("search-box-wrap");
      const input = document.getElementById("search-input");
      if (wrap) {
        const opening = !wrap.classList.contains("is-open");
        wrap.classList.toggle("is-open", opening);
        if (opening && input) input.focus();
      }
    } else if (action === "go-kids") {
      selectSection("kids");
    }
  }

  function handleSidebarNavigation({ isLeft, isUp, isDown, isRight, isEnter }) {
    const items = getZoneElements("sidebar");
    let idx = state.focusIndex.sidebar;
    const shell = document.getElementById("app-container");
    const drawerOpen = Boolean(shell?.classList.contains("is-mobile-nav-open"));

    if (!items.length) {
      if (isUp || isDown || isLeft || isRight) setFocus("header", 0);
      return;
    }

    if (isUp) {
      if (idx > 0) {
        setFocus("sidebar", idx - 1);
        const targetSection = items[idx - 1].dataset.section;
        if (targetSection && !drawerOpen) selectSection(targetSection);
      } else {
        setFocus("header", 0);
      }
    } else if (isDown) {
      if (idx < items.length - 1) {
        setFocus("sidebar", idx + 1);
        const targetSection = items[idx + 1].dataset.section;
        if (targetSection && !drawerOpen) selectSection(targetSection);
      }
    } else if (isLeft && drawerOpen) {
      document.getElementById("mobile-menu-toggle")?.click();
      const menuIndex = getZoneElements("header").findIndex((el) => el.dataset.action === "toggle-mobile-menu");
      if (menuIndex >= 0) setFocus("header", menuIndex);
    } else if (isRight) {
      if (drawerOpen) document.getElementById("mobile-menu-toggle")?.click();
      if (state.currentSection === "tv" && !state.searchQuery && getZoneElements("live").length > 0) {
        setFocus("live", state.currentLivePanelIdx || 0);
      } else if (state.filteredChannels.length > 0) {
        setFocus("grid", 0);
      } else if (getZoneElements("filters").length > 0) {
        setFocus("filters", 0);
      }
    } else if (isEnter) {
      const btn = items[idx];
      if (btn?.dataset.mobileAction) {
        btn.click();
        return;
      }
      if (btn && btn.dataset.section) {
        selectSection(btn.dataset.section);
        if (drawerOpen) document.getElementById("mobile-menu-toggle")?.click();
        if (btn.dataset.section === "tv" && getZoneElements("live").length > 0) {
          setFocus("live", 0);
        } else if (state.filteredChannels.length > 0) {
          setFocus("grid", 0);
        }
      }
    }
  }

  function handleLiveListNavigation({ isLeft, isUp, isDown, isEnter }) {
    const items = getZoneElements("live");
    let idx = state.focusIndex.live;

    if (isLeft) {
      setFocus("sidebar", state.focusIndex.sidebar);
    } else if (isUp && idx > 0) {
      setFocus("live", idx - 1);
      playChannelInLivePreview(idx - 1);
    } else if (isDown && idx < items.length - 1) {
      setFocus("live", idx + 1);
      playChannelInLivePreview(idx + 1);
    } else if (isEnter) {
      if (state.currentLivePanelIdx === idx) {
        openCurrentLivePreviewFullscreen();
      } else {
        playChannelInLivePreview(idx);
      }
    }
  }

  function handleFiltersNavigation({ isLeft, isRight, isUp, isDown, isEnter }) {
    const items = getZoneElements("filters");
    let idx = state.focusIndex.filters;

    if (isLeft) {
      if (idx > 0) setFocus("filters", idx - 1);
      else setFocus("sidebar", state.focusIndex.sidebar);
    } else if (isRight && idx < items.length - 1) {
      setFocus("filters", idx + 1);
    } else if (isUp) {
      setFocus("header", 0);
    } else if (isDown) {
      if (state.filteredChannels.length > 0) setFocus("grid", 0);
    } else if (isEnter) {
      const btn = items[idx];
      if (btn && btn.dataset.genre) {
        state.activeGenre = btn.dataset.genre;
        filterAndRenderBento();
        setFocus("filters", idx);
      }
    }
  }

  function handleBentoGridNavigation({ isLeft, isRight, isUp, isDown, isEnter }) {
    const cards = getZoneElements("grid");
    const count = cards.length;
    if (count === 0) {
      setFocus("sidebar", state.focusIndex.sidebar);
      return;
    }

    let idx = state.focusIndex.grid;
    const uniform = isUniformGridActive();

    if (uniform) {
      // Navegación exacta para cuadrícula uniforme de 4 columnas
      if (isLeft) {
        if (idx % 4 === 0) {
          setFocus("sidebar", state.focusIndex.sidebar);
        } else {
          setFocus("grid", idx - 1);
        }
      } else if (isRight) {
        if (idx < count - 1) {
          setFocus("grid", idx + 1);
        } else if (state.currentPage < state.totalPages - 1) {
          state.currentPage++;
          renderCurrentBentoPage();
          setFocus("grid", 0);
        }
      } else if (isUp) {
        if (idx < 4) {
          const filterItems = getZoneElements("filters");
          if (filterItems.length > 0) setFocus("filters", 0);
          else setFocus("header", 0);
        } else {
          setFocus("grid", idx - 4);
        }
      } else if (isDown) {
        if (idx + 4 < count) {
          setFocus("grid", idx + 4);
        } else if (state.renderedEndIdx < state.filteredChannels.length) {
          appendMoreCardsToGrid(16);
          const updatedCount = getZoneElements("grid").length;
          if (idx + 4 < updatedCount) setFocus("grid", idx + 4);
        } else if (state.currentPage < state.totalPages - 1) {
          state.currentPage++;
          renderCurrentBentoPage();
          setFocus("grid", 0);
        }
      } else if (isEnter) {
        const targetCard = cards[idx];
        const globalIdx = targetCard && targetCard.dataset.globalIndex
          ? parseInt(targetCard.dataset.globalIndex, 10)
          : state.currentPage * PAGE_SIZE + idx;
        handleCardActivation(globalIdx);
      }
      return;
    }

    // Navegación Bento (2 Hero + filas de 4 tarjetas)
    if (isLeft) {
      if (idx === 0 || (idx >= 2 && (idx - 2) % 4 === 0)) {
        setFocus("sidebar", state.focusIndex.sidebar);
      } else if (idx > 0) {
        setFocus("grid", idx - 1);
      }
    } else if (isRight) {
      if (idx < count - 1) {
        setFocus("grid", idx + 1);
      } else if (state.currentPage < state.totalPages - 1) {
        state.currentPage++;
        renderCurrentBentoPage();
        setFocus("grid", 0);
      }
    } else if (isUp) {
      if (idx === 0 || idx === 1) {
        const filterItems = getZoneElements("filters");
        if (filterItems.length > 0) setFocus("filters", 0);
        else setFocus("header", idx === 0 ? 0 : 3);
      } else if (idx === 2 || idx === 3) {
        setFocus("grid", 0);
      } else if (idx === 4 || idx === 5) {
        setFocus("grid", Math.min(1, count - 1));
      } else if (idx >= 6) {
        setFocus("grid", idx - 4);
      }
    } else if (isDown) {
      if (idx === 0) {
        if (count > 2) setFocus("grid", 2);
      } else if (idx === 1) {
        if (count > 4) setFocus("grid", 4);
        else if (count > 2) setFocus("grid", count - 1);
      } else if (idx >= 2) {
        if (idx + 4 < count) {
          setFocus("grid", idx + 4);
        } else if (state.renderedEndIdx < state.filteredChannels.length) {
          appendMoreCardsToGrid(16);
          const updatedCount = getZoneElements("grid").length;
          if (idx + 4 < updatedCount) {
            setFocus("grid", idx + 4);
          } else if (state.currentPage < state.totalPages - 1) {
            state.currentPage++;
            renderCurrentBentoPage();
            setFocus("grid", 0);
          }
        } else if (state.currentPage < state.totalPages - 1) {
          state.currentPage++;
          renderCurrentBentoPage();
          setFocus("grid", 0);
        }
      }
    } else if (isEnter) {
      const targetCard = cards[idx];
      const globalIdx = targetCard && targetCard.dataset.globalIndex
        ? parseInt(targetCard.dataset.globalIndex, 10)
        : state.currentPage * PAGE_SIZE + idx;
      handleCardActivation(globalIdx);
    }
  }

  function handleDetailNavigation({ isLeft, isRight, isUp, isDown, isEnter }) {
    const items = getZoneElements("detail");
    if (items.length === 0) return;
    let idx = items.indexOf(document.activeElement);
    if (idx < 0) idx = Math.max(0, Math.min(state.focusIndex.detail || 0, items.length - 1));

    if (isLeft && idx > 0) setFocus("detail", idx - 1);
    else if (isRight && idx < items.length - 1) setFocus("detail", idx + 1);
    else if (isUp && idx > 0) {
      const currentRect = items[idx].getBoundingClientRect();
      let bestIdx = idx - 1;
      for (let i = idx - 1; i >= 0; i--) {
        if (items[i].getBoundingClientRect().bottom <= currentRect.top + 8) {
          bestIdx = i;
          break;
        }
      }
      setFocus("detail", bestIdx);
    } else if (isDown && idx < items.length - 1) {
      const currentRect = items[idx].getBoundingClientRect();
      let bestIdx = idx + 1;
      for (let i = idx + 1; i < items.length; i++) {
        if (items[i].getBoundingClientRect().top >= currentRect.bottom - 8) {
          bestIdx = i;
          break;
        }
      }
      setFocus("detail", bestIdx);
    } else if (isEnter) {
      const btn = items[idx];
      if (!btn) return;
      if (btn.dataset.action) executeDetailAction(btn.dataset.action);
      else btn.click();
    }
  }

  function executeDetailAction(action) {
    if (action === "play-detail-item") {
      playPortalVodItem(state.detailItem);
    } else if (action === "fav-detail-item") {
      if (state.detailItem) {
        toggleChannelFavorite(state.detailItem.id);
        const isFav = state.favorites.includes(state.detailItem.id);
        dom.btnDetailFav.textContent = isFav ? "✓" : "+";
        dom.btnDetailFav.classList.toggle("is-fav", isFav);
        renderCurrentBentoPage();
      }
    } else if (action === "list-detail-item") {
      if (state.detailItem) {
        toggleMyList(state.detailItem.id);
        const inList = state.myList.includes(String(state.detailItem.id));
        dom.btnDetailList.textContent = inList ? "✓" : "+";
        dom.btnDetailList.classList.toggle("is-fav", inList);
        dom.btnDetailList.title = inList ? "Quitar de Mi Lista" : "Agregar a Mi Lista";
      }
    } else if (action === "close-detail-modal") {
      closeDetailModal();
    }
  }

  function handlePageFlip(delta) {
    if (state.activeZone === "player") {
      changeChannelRelative(delta > 0 ? -1 : 1);
      return;
    }
    if (state.totalPages <= 1) return;
    const nextPage = Math.max(0, Math.min(state.currentPage + delta, state.totalPages - 1));
    if (nextPage !== state.currentPage) {
      state.currentPage = nextPage;
      renderCurrentBentoPage();
      setFocus("grid", 0);
    }
  }

  // =========================================================================
  // 8. SINTONIZACIÓN POR TECLADO NUMÉRICO (0-9)
  // =========================================================================
  function handleNumericInput(digitChar) {
    if (state.numpadBuffer.length >= 4) state.numpadBuffer = "";
    state.numpadBuffer += digitChar;

    dom.numpadDigits.textContent = state.numpadBuffer;
    const targetNum = parseInt(state.numpadBuffer, 10);

    const matchIndex = state.allChannels.findIndex((c, idx) => parseInt(c.number || String(idx + 1), 10) === targetNum);
    if (matchIndex >= 0) {
      dom.numpadPreview.textContent = state.allChannels[matchIndex].name;
      dom.numpadPreview.style.color = "#22c55e";
    } else {
      dom.numpadPreview.textContent = "No encontrado";
      dom.numpadPreview.style.color = "#ff6b00";
    }

    dom.numpadOsd.classList.remove("hidden");

    if (state.numpadTimer) clearTimeout(state.numpadTimer);
    state.numpadTimer = setTimeout(() => {
      commitNumericTuning();
    }, 1300);
  }

  function commitNumericTuning() {
    if (state.numpadTimer) {
      clearTimeout(state.numpadTimer);
      state.numpadTimer = null;
    }
    const raw = state.numpadBuffer;
    state.numpadBuffer = "";
    dom.numpadOsd.classList.add("hidden");

    if (!raw) return;
    const targetNum = parseInt(raw, 10);
    if (isNaN(targetNum) || targetNum <= 0) return;

    let idxInFiltered = state.filteredChannels.findIndex(
      (c, i) => parseInt(c.number || String(i + 1), 10) === targetNum
    );

    if (idxInFiltered === -1) {
      const existsInAll = state.allChannels.some((c, i) => parseInt(c.number || String(i + 1), 10) === targetNum);
      if (existsInAll) {
        clearSearchInput(false);
        state.activeGenre = "ALL";
        selectSection("explore");
        idxInFiltered = state.filteredChannels.findIndex(
          (c, i) => parseInt(c.number || String(i + 1), 10) === targetNum
        );
      }
    }

    if (idxInFiltered >= 0) {
      if (state.activeZone === "player" || state.activeZone === "error") {
        playChannelAtGlobalIndex(idxInFiltered, false);
      } else {
        goToGlobalGridIndex(idxInFiltered);
        handleCardActivation(idxInFiltered);
      }
    }
  }

