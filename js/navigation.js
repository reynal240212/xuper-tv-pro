"use strict";

  // =========================================================================
  // 7. NAVEGACIÓN ESPACIAL D-PAD (CONTROL REMOTO Y TECLADO)
  // =========================================================================
  function getZoneElements(zoneName) {
    return Array.from(document.querySelectorAll(`.focusable[data-zone="${zoneName}"]`));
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
      target.focus({ preventScroll: true });

      if (zoneName === "grid" || zoneName === "sidebar" || zoneName === "filters" || zoneName === "detail" || zoneName === "modal") {
        const isFirstInTrack = Boolean(target.parentElement && target.parentElement.firstElementChild === target);
        const inlineMode = (target.classList.contains("netflix-card") && !isFirstInTrack) ? "center" : "nearest";
        if (isFirstInTrack && target.parentElement && target.parentElement.classList.contains("netflix-row-track")) {
          target.parentElement.scrollLeft = 0;
        }
        target.scrollIntoView({ behavior: "smooth", block: "nearest", inline: inlineMode });
      }
    }
  }

  document.addEventListener("backbutton", (e) => {
    if (!dom.playerOverlay.classList.contains("hidden")) {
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

      const activeEl = document.activeElement;
      const activeTag = activeEl ? activeEl.tagName : "";
      const isTypingInSearch = activeEl === dom.searchInput;
      const isTypingInModal = state.activeZone === "modal" && (activeTag === "INPUT" || activeTag === "TEXTAREA");

      if (isTypingInSearch) {
        if (key === "ArrowDown" || code === 40) {
          event.preventDefault();
          if (state.filteredChannels.length > 0) setFocus("grid", 0);
          return;
        }
        if (key === "ArrowLeft" || code === 37) {
          if (dom.searchInput.selectionStart === 0) {
            event.preventDefault();
            setFocus("header", 2);
            return;
          }
        }
        if (key === "ArrowRight" || code === 39) {
          if (dom.searchInput.selectionStart === dom.searchInput.value.length) {
            event.preventDefault();
            setFocus("header", 4);
            return;
          }
        }
        if (key === "Escape" || code === 27 || code === 461) {
          event.preventDefault();
          clearSearchInput();
          if (state.filteredChannels.length > 0) setFocus("grid", 0);
          return;
        }
        return;
      }

      if (isTypingInModal) {
        if (key === "Escape" || code === 27 || code === 461) {
          event.preventDefault();
          closeM3uModal();
          return;
        }
        if (key === "ArrowUp" || code === 38 || key === "ArrowDown" || code === 40) {
          event.preventDefault();
          const isUpKey = key === "ArrowUp" || code === 38;
          handleModalKey({ isLeft: false, isRight: false, isUp: isUpKey, isDown: !isUpKey, isEnter: false });
          return;
        }
        return;
      }

      if (state.activeZone !== "modal" && state.activeZone !== "detail" && /^[0-9]$/.test(key)) {
        event.preventDefault();
        handleNumericInput(key);
        return;
      }

      const isLeft = key === "ArrowLeft" || code === 37;
      const isUp = key === "ArrowUp" || code === 38;
      const isRight = key === "ArrowRight" || code === 39;
      const isDown = key === "ArrowDown" || code === 40;
      const isEnter = key === "Enter" || code === 13;
      const isBack =
        key === "Escape" ||
        key === "Backspace" ||
        key === "BrowserBack" ||
        key === "GoBack" ||
        code === 27 ||
        code === 8 ||
        code === 461 ||
        code === 10009;

      const isPageNext = key === "PageDown" || key === "ChannelDown" || code === 34 || code === 428;
      const isPagePrev = key === "PageUp" || key === "ChannelUp" || code === 33 || code === 427;
      const isFavoriteShortcut = key === "f" || key === "F" || key === "ColorF0Red" || code === 403;
      const isFitShortcut = key === "z" || key === "Z";

      if (isLeft || isRight || isUp || isDown || isEnter || isBack || isPageNext || isPagePrev || isFavoriteShortcut || isFitShortcut) {
        event.preventDefault();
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
          handleSidebarNavigation({ isUp, isDown, isRight, isEnter });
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
    if (action === "reset-home") {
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
    } else if (action === "toggle-view-mode") {
      toggleViewMode();
    } else if (action === "toggle-cors-mode") {
      cycleCorsMode();
    } else if (action === "open-m3u-modal") {
      openM3uModal();
    }
  }

  function handleSidebarNavigation({ isUp, isDown, isRight, isEnter }) {
    const items = getZoneElements("sidebar");
    let idx = state.focusIndex.sidebar;

    if (isUp) {
      if (idx > 0) {
        setFocus("sidebar", idx - 1);
        const targetSection = items[idx - 1].dataset.section;
        if (targetSection) selectSection(targetSection);
      } else {
        setFocus("header", 0);
      }
    } else if (isDown) {
      if (idx < items.length - 1) {
        setFocus("sidebar", idx + 1);
        const targetSection = items[idx + 1].dataset.section;
        if (targetSection) selectSection(targetSection);
      }
    } else if (isRight) {
      if (state.currentSection === "tv" && !state.searchQuery && getZoneElements("live").length > 0) {
        setFocus("live", state.currentLivePanelIdx || 0);
      } else if (state.filteredChannels.length > 0) {
        setFocus("grid", 0);
      } else if (getZoneElements("filters").length > 0) {
        setFocus("filters", 0);
      }
    } else if (isEnter) {
      const btn = items[idx];
      if (btn && btn.dataset.section) {
        selectSection(btn.dataset.section);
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

