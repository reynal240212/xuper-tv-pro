/**
 * XUPER TV PRO · MÓDULO DE DISEÑO ORDENADO Y BÚSQUEDA AVANZADA (organized.js)
 * - Barra de búsqueda rápida en la cabecera de Inicio
 * - Panel de filtros organizados por Tipo (Todo, Películas, Series, Infantil/Anime, TV en Vivo)
 * - Ordenamiento por Relevancia, Mejor Puntuación (★) y Alfabético (A-Z)
 * - Explorador de Géneros y Búsquedas Rápidas de 1 Clic
 * - Integración de Canales de TV en Vivo dentro de los resultados del buscador
 */

(function () {
  'use strict';

  var filterState = {
    type: 'all',       // 'all' | 'movie' | 'series' | 'kids' | 'live'
    sort: 'relevance', // 'relevance' | 'score' | 'az'
    genre: '',         // '' o nombre de género
    showKeyboard: false
  };

  var GENRE_FILTERS = [
    { label: 'Todos', value: '' },
    { label: '💥 Acción', value: 'Action', es: 'Acción' },
    { label: '🧭 Aventura', value: 'Adventure', es: 'Aventura' },
    { label: '🧸 Animación', value: 'Animation', es: 'Animación' },
    { label: '😂 Comedia', value: 'Comedy', es: 'Comedia' },
    { label: '👻 Terror', value: 'Horror', es: 'Terror' },
    { label: '🚀 Sci-Fi', value: 'Sci-Fi', es: 'Ciencia ficción' },
    { label: '🎭 Drama', value: 'Drama', es: 'Drama' },
    { label: '🔪 Thriller', value: 'Thriller', es: 'Suspenso' },
    { label: '❤️ Romance', value: 'Romance', es: 'Romance' },
    { label: '🕵️ Crimen', value: 'Crime', es: 'Crimen' },
    { label: '🪄 Fantasía', value: 'Fantasy', es: 'Fantasía' }
  ];

  var QUICK_TAGS = [
    'Cartoon', 'Spider-Man', 'Halloween', 'F1', 'Chainsaw Man',
    'One Piece', 'Revenant', 'Drácula', 'Tron', 'ESPN', 'HBO', 'Disney'
  ];

  function normText(s) {
    return String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  // 1. Inyectar píldora de búsqueda rápida en la barra superior de Inicio (#screen-home)
  function injectTopSearchPill() {
    var homeScreen = document.getElementById('screen-home');
    if (!homeScreen || document.getElementById('xuper-top-search-pill')) return;

    var pill = document.createElement('div');
    pill.id = 'xuper-top-search-pill';
    pill.className = 'xuper-top-search-pill focusable';
    pill.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="11" cy="11" r="7"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>' +
      '<span>Buscar película, serie o canal…</span>' +
      '<span class="xuper-top-search-shortcut">Ctrl+F</span>';

    var openSearchNow = function () {
      if (window.__xuper && typeof window.__xuper.openSearch === 'function') {
        window.__xuper.openSearch();
      }
    };
    pill._activate = openSearchNow;
    pill.addEventListener('click', openSearchNow);
    homeScreen.appendChild(pill);
  }

  // 2. Construir el Panel de Filtros Organizados en la pantalla de Búsqueda (#screen-search)
  function injectOrganizedSearchPanel() {
    var searchScreen = document.getElementById('screen-search');
    var searchKeyboard = document.getElementById('search-keyboard');
    if (!searchScreen || !searchKeyboard || document.getElementById('xuper-filter-panel')) return;

    searchScreen.classList.add('is-clean-search');

    var input = document.getElementById('desktop-search-input');
    if (input) {
      input.placeholder = '🔍 Buscar películas, series, anime o canales de TV...';
    }

    var panel = document.createElement('div');
    panel.id = 'xuper-filter-panel';
    panel.className = 'xuper-filter-panel scrollable';

    // --- SECCIÓN A: TIPO DE CONTENIDO ---
    var secType = document.createElement('div');
    secType.className = 'xf-section';
    secType.innerHTML = '<div class="xf-title"><span>1. Filtrar por Tipo</span></div>';
    var typeChips = document.createElement('div');
    typeChips.className = 'xf-chips';
    typeChips.id = 'xf-type-chips';

    var types = [
      { id: 'all', label: '🌟 Todo' },
      { id: 'movie', label: '🎬 Películas' },
      { id: 'series', label: '📺 Series' },
      { id: 'kids', label: '🧸 Infantil & Anime' },
      { id: 'live', label: '📡 Canales TV en Vivo' }
    ];

    types.forEach(function (t) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'xf-chip focusable' + (filterState.type === t.id ? ' is-active' : '');
      btn.dataset.typeId = t.id;
      btn.innerHTML = '<span>' + t.label + '</span>';
      var selectType = function () {
        filterState.type = t.id;
        updateFilterPanelUI();
        // Si el usuario elige "Canales TV en Vivo" sin haber escrito nada, mostrar todos los canales en vivo
        if (t.id === 'live' && (!input || !input.value.trim())) {
          triggerQuickQuery(' ');
        }
        applyOrganizedFiltersAndSort();
      };
      btn._activate = selectType;
      btn.addEventListener('click', selectType);
      typeChips.appendChild(btn);
    });
    secType.appendChild(typeChips);
    panel.appendChild(secType);

    // --- SECCIÓN B: ORDENAR POR ---
    var secSort = document.createElement('div');
    secSort.className = 'xf-section';
    secSort.innerHTML = '<div class="xf-title"><span>2. Ordenar Resultados</span></div>';
    var sortChips = document.createElement('div');
    sortChips.className = 'xf-chips';
    sortChips.id = 'xf-sort-chips';

    var sorts = [
      { id: 'relevance', label: '🔥 Relevancia' },
      { id: 'score', label: '⭐ Mejor Calificación (★)' },
      { id: 'az', label: '🔤 Nombre (A - Z)' }
    ];

    sorts.forEach(function (s) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'xf-chip focusable' + (filterState.sort === s.id ? ' is-active' : '');
      btn.dataset.sortId = s.id;
      btn.textContent = s.label;
      var selectSort = function () {
        filterState.sort = s.id;
        updateFilterPanelUI();
        applyOrganizedFiltersAndSort();
      };
      btn._activate = selectSort;
      btn.addEventListener('click', selectSort);
      sortChips.appendChild(btn);
    });
    secSort.appendChild(sortChips);
    panel.appendChild(secSort);

    // --- SECCIÓN C: FILTRAR POR GÉNERO ---
    var secGenre = document.createElement('div');
    secGenre.className = 'xf-section';
    secGenre.innerHTML = '<div class="xf-title"><span>3. Géneros Populares</span></div>';
    var genreChips = document.createElement('div');
    genreChips.className = 'xf-chips';
    genreChips.id = 'xf-genre-chips';

    GENRE_FILTERS.forEach(function (g) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'xf-chip focusable' + (filterState.genre === g.value ? ' is-active' : '');
      btn.dataset.genreVal = g.value;
      btn.textContent = g.label;
      var selectGenre = function () {
        filterState.genre = filterState.genre === g.value ? '' : g.value;
        updateFilterPanelUI();
        // Si no hay búsqueda activa y selecciona un género, cargar el catálogo local filtrando por ese género
        if (filterState.genre && input && !input.value.trim()) {
          renderLocalCatalogByGenre(filterState.genre);
        } else {
          applyOrganizedFiltersAndSort();
        }
      };
      btn._activate = selectGenre;
      btn.addEventListener('click', selectGenre);
      genreChips.appendChild(btn);
    });
    secGenre.appendChild(genreChips);
    panel.appendChild(secGenre);

    // --- SECCIÓN D: BÚSQUEDAS RÁPIDAS DE 1 CLIC ---
    var secQuick = document.createElement('div');
    secQuick.className = 'xf-section';
    secQuick.innerHTML = '<div class="xf-title"><span>4. Búsquedas Rápidas (1 Clic)</span></div>';
    var quickChips = document.createElement('div');
    quickChips.className = 'xf-chips';

    QUICK_TAGS.forEach(function (tag) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'xf-chip focusable';
      btn.textContent = '🔎 ' + tag;
      var runTag = function () {
        filterState.genre = '';
        updateFilterPanelUI();
        triggerQuickQuery(tag);
      };
      btn._activate = runTag;
      btn.addEventListener('click', runTag);
      quickChips.appendChild(btn);
    });
    secQuick.appendChild(quickChips);
    panel.appendChild(secQuick);

    // --- BOTÓN PARA ALTERNAR TECLADO EN PANTALLA (MODO TV) ---
    var kbToggle = document.createElement('button');
    kbToggle.type = 'button';
    kbToggle.className = 'xf-kb-toggle focusable';
    kbToggle.textContent = '⌨️ Mostrar Teclado en Pantalla (Modo Control Remoto TV)';
    var toggleKb = function () {
      filterState.showKeyboard = !filterState.showKeyboard;
      searchScreen.classList.toggle('is-clean-search', !filterState.showKeyboard);
    };
    kbToggle._activate = toggleKb;
    kbToggle.addEventListener('click', toggleKb);
    panel.appendChild(kbToggle);

    searchKeyboard.appendChild(panel);

    // Botón flotante para volver a los filtros cuando el teclado virtual está abierto
    var actionsBar = searchKeyboard.querySelector('.kb-actions');
    if (actionsBar && !document.getElementById('xf-back-to-filters')) {
      actionsBar.addEventListener('dblclick', function () {
        filterState.showKeyboard = false;
        searchScreen.classList.add('is-clean-search');
      });
    }
  }

  function triggerQuickQuery(q) {
    if (window.__xuper && typeof window.__xuper.search === 'function') {
      window.__xuper.search(q);
    } else {
      var input = document.getElementById('desktop-search-input');
      if (input) {
        input.value = q;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
  }

  function updateFilterPanelUI() {
    document.querySelectorAll('#xf-type-chips .xf-chip').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.typeId === filterState.type);
    });
    document.querySelectorAll('#xf-sort-chips .xf-chip').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.sortId === filterState.sort);
    });
    document.querySelectorAll('#xf-genre-chips .xf-chip').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.genreVal === filterState.genre);
    });
  }

  // Permite explorar todo el catálogo local por género sin necesidad de escribir texto
  function renderLocalCatalogByGenre(genreVal) {
    if (!window.__xuper || !Array.isArray(window.__xuper.vod)) return;
    var gNorm = normText(genreVal);
    var gObj = GENRE_FILTERS.find(function (g) { return g.value === genreVal; });
    var esNorm = gObj && gObj.es ? normText(gObj.es) : gNorm;

    var matches = window.__xuper.vod.filter(function (item) {
      var genres = Array.isArray(item.genres) ? item.genres.join(' ') : String(item.genres || '');
      var gn = normText(genres);
      return gn.indexOf(gNorm) !== -1 || gn.indexOf(esNorm) !== -1;
    });

    if (matches.length > 0 && window.__xuper.search) {
      // Mostrar usando la primera palabra clave o renderizar en la vista de búsqueda
      var input = document.getElementById('desktop-search-input');
      if (input) input.value = gObj ? gObj.es : genreVal;
      window.__xuper.search(gObj ? gObj.es : genreVal);
    }
  }

  // 3. Buscar y mezclar Canales de TV en Vivo dentro de los resultados de búsqueda
  function injectLiveChannelResultsIntoSearch(srBody) {
    if (!srBody || !window.__xuper) return;

    // Eliminar tarjetas en vivo previas antes de re-inyectar
    srBody.querySelectorAll('.sr-card.is-live-channel-card').forEach(function (n) { n.remove(); });

    if (filterState.type === 'movie' || filterState.type === 'series') return;

    var input = document.getElementById('desktop-search-input');
    var rawQ = input ? input.value.trim() : '';
    var q = normText(rawQ);
    if (!q && filterState.type !== 'live') return;

    var channels = Array.isArray(window.__xuper.channels) ? window.__xuper.channels : [];
    var matchedChannels = channels.filter(function (ch) {
      if (!q) return true;
      var text = normText((ch.name || ch.title || '') + ' ' + (ch.group || ch.category || ''));
      return text.indexOf(q) !== -1;
    }).slice(0, 40);

    if (matchedChannels.length === 0) return;

    var frag = document.createDocumentFragment();
    matchedChannels.forEach(function (ch, idx) {
      var card = document.createElement('div');
      card.className = 'sr-card is-live-channel-card focusable';
      card._isLiveChannel = true;
      card._channelData = ch;
      card._item = {
        id: ch.id || ch.code || ('live-' + idx),
        title: ch.name || ch.title || ('Canal ' + (idx + 1)),
        kind: 'live',
        score: 'LIVE',
        genres: [ch.group || ch.category || 'TV en Vivo']
      };

      var art = document.createElement('div');
      art.className = 'sr-art is-live-art';
      if (ch.logo || ch.poster || ch.icon) {
        var img = document.createElement('img');
        img.className = 'sr-poster';
        img.loading = 'lazy';
        img.src = ch.logo || ch.poster || ch.icon;
        img.onerror = function () { this.style.display = 'none'; };
        art.appendChild(img);
      }

      var badgeRow = document.createElement('div');
      badgeRow.className = 'sr-badge-row';
      badgeRow.innerHTML = '<span class="sr-type-pill is-live">📡 EN VIVO</span>';
      art.appendChild(badgeRow);
      card.appendChild(art);

      var info = document.createElement('div');
      info.className = 'sr-info';
      info.innerHTML =
        '<div class="sr-title">' + escapeHtml(card._item.title) + '</div>' +
        '<div class="sr-meta">Canal de TV en Vivo · ' + escapeHtml(ch.group || ch.category || 'Directo') + '</div>';
      card.appendChild(info);

      var playChannel = function () {
        var allCh = window.__xuper.channels || [];
        var chIdx = allCh.indexOf(ch);
        if (chIdx !== -1 && window.__xuper.state) {
          window.__xuper.state.channel = chIdx;
        }
        if (window.__xuper && typeof window.__xuper.selectTab === 'function') {
          window.__xuper.selectTab(0);
        }
      };
      card._activate = playChannel;
      card.addEventListener('click', playChannel);
      frag.appendChild(card);
    });

    srBody.insertBefore(frag, srBody.firstChild);
  }

  // 4. Decorar tarjetas de búsqueda con insignias (★ Score y Tipo) y aplicar Filtros / Ordenamiento
  var isApplyingFilters = false;

  function applyOrganizedFiltersAndSort() {
    if (isApplyingFilters) return;
    var srBody = document.querySelector('#screen-search .sr-body');
    if (!srBody) return;

    isApplyingFilters = true;
    try {
      injectLiveChannelResultsIntoSearch(srBody);

      var cards = Array.prototype.slice.call(srBody.querySelectorAll(':scope > .sr-card'));
      var visibleCount = 0;

      cards.forEach(function (card) {
        var item = card._item || {};
        decorateSearchCard(card, item);

        var matchesType = checkCardType(card, item, filterState.type);
        var matchesGenre = checkCardGenre(item, filterState.genre);
        var show = matchesType && matchesGenre;

        card.style.display = show ? '' : 'none';
        if (show) visibleCount++;
      });

      // Ordenar tarjetas si el usuario eligió Mejor Calificación (score) o Alfabético (az)
      if (filterState.sort === 'score' || filterState.sort === 'az') {
        var sorted = cards.slice().sort(function (a, b) {
          var itemA = a._item || {};
          var itemB = b._item || {};
          if (filterState.sort === 'score') {
            var sA = parseFloat(itemA.score) || 0;
            var sB = parseFloat(itemB.score) || 0;
            return sB - sA;
          }
          var tA = String(itemA.title || '').toLowerCase();
          var tB = String(itemB.title || '').toLowerCase();
          return tA.localeCompare(tB, 'es');
        });

        var frag = document.createDocumentFragment();
        sorted.forEach(function (c) { frag.appendChild(c); });
        srBody.appendChild(frag);
      }

      // Actualizar contador visual de resultados filtrados
      var srCount = document.querySelector('#screen-search .sr-count');
      if (srCount && (filterState.type !== 'all' || filterState.genre || filterState.sort !== 'relevance')) {
        srCount.textContent = visibleCount + (visibleCount === 1 ? ' resultado filtrado' : ' resultados filtrados');
      }
    } finally {
      isApplyingFilters = false;
    }
  }

  function decorateSearchCard(card, item) {
    if (!card || card._decorated || card._isLiveChannel) return;
    card._decorated = true;

    var art = card.querySelector('.sr-art');
    if (!art) return;

    var badgeRow = document.createElement('div');
    badgeRow.className = 'sr-badge-row';

    var scoreNum = parseFloat(item.score);
    if (!isNaN(scoreNum) && scoreNum > 0) {
      var scorePill = document.createElement('span');
      scorePill.className = 'sr-score-pill';
      scorePill.textContent = '★ ' + scoreNum.toFixed(1);
      badgeRow.appendChild(scorePill);
    }

    var isSeries = /serie/i.test(String(item.kind || item.type || '')) || (item.episodes && item.episodes.length > 0);
    var typePill = document.createElement('span');
    typePill.className = 'sr-type-pill';
    typePill.textContent = isSeries ? 'SERIE' : 'PELÍCULA';
    badgeRow.appendChild(typePill);

    art.appendChild(badgeRow);
  }

  function checkCardType(card, item, typeFilter) {
    if (!typeFilter || typeFilter === 'all') return true;
    if (typeFilter === 'live') return !!card._isLiveChannel;
    if (card._isLiveChannel) return false;

    var kindStr = normText((item.kind || '') + ' ' + (item.type || '') + ' ' + (item.category || ''));
    var genresStr = normText(Array.isArray(item.genres) ? item.genres.join(' ') : String(item.genres || ''));
    var isSeries = /serie|tv|season/i.test(kindStr) || (item.episodes && item.episodes.length > 0);

    if (typeFilter === 'movie') return !isSeries;
    if (typeFilter === 'series') return isSeries;
    if (typeFilter === 'kids') {
      return /infantil|kids|anime|animation|animacion|family|familiar|cartoon/i.test(kindStr + ' ' + genresStr);
    }
    return true;
  }

  function checkCardGenre(item, genreVal) {
    if (!genreVal) return true;
    var gNorm = normText(genreVal);
    var gObj = GENRE_FILTERS.find(function (g) { return g.value === genreVal; });
    var esNorm = gObj && gObj.es ? normText(gObj.es) : gNorm;
    var itemGenres = normText(Array.isArray(item.genres) ? item.genres.join(' ') : String(item.genres || ''));
    return itemGenres.indexOf(gNorm) !== -1 || itemGenres.indexOf(esNorm) !== -1;
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function setupObservers() {
    injectTopSearchPill();
    injectOrganizedSearchPanel();

    var searchResults = document.getElementById('search-results');
    if (searchResults) {
      var obs = new MutationObserver(function () {
        if (!isApplyingFilters) {
          applyOrganizedFiltersAndSort();
        }
      });
      obs.observe(searchResults, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      setTimeout(setupObservers, 150);
    });
  } else {
    setTimeout(setupObservers, 150);
  }
})();
