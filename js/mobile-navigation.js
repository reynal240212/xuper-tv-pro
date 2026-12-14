(function () {
  'use strict';

  var nav = document.querySelector('.xuper-topbar .xuper-sidebar');
  var moreButton = document.getElementById('mobile-more-button');
  if (!nav || !moreButton) return;

  var searchInput = document.getElementById('search-input');
  var liveSource = nav.querySelector('[data-section="tv"]');
  var searchLanding = document.getElementById('mobile-search-landing');
  var homeCategories = document.getElementById('mobile-home-categories');
  var sectionHeading = document.getElementById('mobile-section-heading');
  var sectionTitle = document.getElementById('mobile-section-title');
  var favoriteAction = document.querySelector('.topbar-right [data-action="go-favorites"]');
  var searchButton = document.createElement('button');
  searchButton.type = 'button';
  searchButton.className = 'mobile-dock-item focusable';
  searchButton.dataset.zone = 'sidebar';
  searchButton.dataset.index = '2';
  searchButton.setAttribute('aria-label', 'Buscar');
  searchButton.setAttribute('aria-current', 'false');
  searchButton.innerHTML = '<span class="side-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27A6.5 6.5 0 1 0 14 15.5l.27.28v.79l5 5 1.49-1.49-5-5zm-6 0A4.5 4.5 0 1 1 9.5 5a4.5 4.5 0 0 1 0 9z"/></svg></span><span class="side-label">Buscar</span>';
  searchButton.addEventListener('click', toggleMobileSearch);

  var favoritesButton = document.createElement('button');
  favoritesButton.type = 'button';
  favoritesButton.className = 'mobile-dock-item focusable';
  favoritesButton.dataset.zone = 'sidebar';
  favoritesButton.dataset.index = '3';
  favoritesButton.setAttribute('aria-label', 'Mi lista');
  favoritesButton.innerHTML = '<span class="side-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1zm1 2v12.6l5-2.85 5 2.85V5H7z"/></svg></span><span class="side-label">Mi lista</span>';
  favoritesButton.addEventListener('click', function () {
    closeMobileSearch(true);
    if (favoriteAction) favoriteAction.click();
  });

  var liveButton = document.createElement('button');
  liveButton.type = 'button';
  liveButton.className = 'mobile-dock-item mobile-live-dock-item focusable';
  liveButton.dataset.zone = 'sidebar';
  liveButton.dataset.index = '1';
  liveButton.setAttribute('aria-label', 'TV en vivo');
  liveButton.innerHTML = '<span class="side-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M21 3H3c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h5v2h8v-2h5c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 14H3V5h18v12z"/></svg></span><span class="side-label">TV en Vivo</span>';
  liveButton.addEventListener('click', function () {
    if (document.body.classList.contains('mobile-search-open')) closeMobileSearch(true);
    if (liveSource) liveSource.click();
  });

  nav.insertBefore(liveButton, moreButton);
  nav.insertBefore(searchButton, moreButton);
  nav.insertBefore(favoritesButton, moreButton);

  var searchBack = document.createElement('button');
  searchBack.type = 'button';
  searchBack.className = 'mobile-search-back';
  searchBack.setAttribute('aria-label', 'Cerrar búsqueda');
  searchBack.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>';
  searchBack.addEventListener('click', function () { closeMobileSearch(true); });
  var brandGroup = document.querySelector('.topbar-left.topbar-brand-group');
  if (brandGroup && brandGroup.parentNode) brandGroup.parentNode.insertBefore(searchBack, brandGroup.nextSibling);

  function clearSearch() {
    if (!searchInput) return;
    searchInput.value = '';
    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function toggleMobileSearch() {
    if (document.body.classList.contains('mobile-search-open')) {
      closeMobileSearch(true);
      return;
    }
    var homeButton = nav.querySelector('[data-section="featured"]');
    if (homeButton && !homeButton.classList.contains('active-section')) homeButton.click();
    document.body.classList.add('mobile-search-open');
    searchButton.classList.add('active-section');
    searchButton.setAttribute('aria-current', 'page');
    var hasQuery = Boolean(searchInput && searchInput.value.trim());
    document.body.classList.toggle('mobile-search-has-query', hasQuery);
    if (searchLanding) searchLanding.classList.toggle('hidden', hasQuery);
    var content = document.getElementById('content-scroll');
    if (content) content.scrollTop = 0;
    if (searchInput) window.setTimeout(function () { searchInput.focus({ preventScroll: true }); }, 40);
  }

  function closeMobileSearch(clearValue) {
    document.body.classList.remove('mobile-search-open');
    document.body.classList.remove('mobile-search-has-query');
    searchButton.classList.remove('active-section');
    searchButton.setAttribute('aria-current', 'false');
    if (searchInput) searchInput.blur();
    if (clearValue) clearSearch();
  }

  if (searchInput) {
    searchInput.addEventListener('focus', function () {
      document.body.classList.add('mobile-keyboard-open');
    });
    searchInput.addEventListener('blur', function () {
      window.setTimeout(function () {
        if (document.activeElement !== searchInput) document.body.classList.remove('mobile-keyboard-open');
      }, 120);
    });
    searchInput.addEventListener('input', function () {
      var hasQuery = Boolean(searchInput.value.trim());
      document.body.classList.toggle('mobile-search-has-query', hasQuery);
      if (searchLanding) searchLanding.classList.toggle('hidden', hasQuery);
    });
  }

  if (searchLanding) {
    searchLanding.querySelectorAll('[data-mobile-section]').forEach(function (button) {
      button.addEventListener('click', function () {
        var target = nav.querySelector('[data-section="' + button.dataset.mobileSection + '"]');
        closeMobileSearch(true);
        if (target) target.click();
      });
    });
  }

  if (homeCategories) {
    homeCategories.querySelectorAll('[data-mobile-section]').forEach(function (button) {
      button.addEventListener('click', function () {
        var target = nav.querySelector('[data-section="' + button.dataset.mobileSection + '"]');
        if (target) target.click();
      });
    });
  }

  var sectionLabels = {
    featured: 'Inicio',
    tv: 'TV en vivo',
    movies: 'Películas',
    series: 'Series',
    kids: 'Infantil',
    anime: 'Anime',
    sports: 'Deportes',
    explore: 'Explorar',
    history: 'Historial',
    favorites: 'Mi Lista'
  };
  var headingTimer = 0;

  function syncSectionHeading() {
    if (!sectionTitle) return;
    var section = document.body.classList.contains('mobile-search-open')
      ? 'Buscar'
      : (sectionLabels[document.body.getAttribute('data-section')] || 'Xuper TV');
    if (sectionTitle.textContent === section) return;
    if (sectionHeading) sectionHeading.classList.add('is-changing');
    window.clearTimeout(headingTimer);
    headingTimer = window.setTimeout(function () {
      sectionTitle.textContent = section;
      if (sectionHeading) {
        sectionHeading.classList.remove('is-changing');
        sectionHeading.classList.add('did-change');
        window.setTimeout(function () { sectionHeading.classList.remove('did-change'); }, 260);
      }
    }, 100);
  }

  if (sectionHeading) {
    sectionHeading.addEventListener('click', function () {
      closeMobileSearch(true);
      var homeButton = nav.querySelector('[data-section="featured"]');
      if (homeButton) homeButton.click();
    });
    new MutationObserver(syncSectionHeading).observe(document.body, {
      attributes: true,
      attributeFilter: ['class', 'data-section']
    });
    syncSectionHeading();
  }

  var contentScroll = document.getElementById('content-scroll');
  if (contentScroll) {
    contentScroll.addEventListener('scroll', function () {
      document.body.classList.toggle('mobile-content-scrolled', contentScroll.scrollTop > 24);
    }, { passive: true });
  }

  var moreSections = [
    { id: 'movies', label: 'Películas' },
    { id: 'series', label: 'Series' },
    { id: 'kids', label: 'Infantil' },
    { id: 'anime', label: 'Anime' },
    { id: 'sports', label: 'Deportes' },
    { id: 'explore', label: 'Explorar todo' },
    { id: 'history', label: 'Historial' }
  ];
  var overlay = document.createElement('div');
  overlay.id = 'mobile-more-overlay';
  overlay.className = 'mobile-more-overlay hidden';
  overlay.hidden = true;
  overlay.innerHTML = '<section class="mobile-more-sheet" role="dialog" aria-modal="true" aria-labelledby="mobile-more-title">' +
    '<div class="mobile-more-grabber" aria-hidden="true"></div>' +
    '<header class="mobile-more-head"><div><span class="mobile-more-kicker">XUPER TV</span><h2 id="mobile-more-title">Explora más</h2></div>' +
    '<button type="button" class="mobile-more-close" aria-label="Cerrar menú">×</button></header>' +
    '<div class="mobile-more-grid"></div></section>';
  document.body.appendChild(overlay);

  var grid = overlay.querySelector('.mobile-more-grid');
  var closeButton = overlay.querySelector('.mobile-more-close');

  moreSections.forEach(function (item) {
    var source = nav.querySelector('[data-section="' + item.id + '"]');
    if (!source) return;
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'mobile-more-link';
    button.innerHTML = '<span class="mobile-more-icon" aria-hidden="true">' +
      (source.querySelector('.side-icon') ? source.querySelector('.side-icon').innerHTML : '') +
      '</span><span>' + item.label + '</span><span class="mobile-more-arrow" aria-hidden="true">›</span>';
    button.addEventListener('click', function () {
      closeMenu(false);
      source.click();
    });
    grid.appendChild(button);
  });

  [
    { label: 'Perfiles', selector: '#btn-profile-switcher' },
    { label: 'Listas M3U', selector: '.topbar-right [data-action="open-m3u-modal"]' }
  ].forEach(function (item) {
    var source = document.querySelector(item.selector);
    if (!source) return;
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'mobile-more-link';
    var icon = source.querySelector('svg');
    button.innerHTML = '<span class="mobile-more-icon" aria-hidden="true">' +
      (icon ? icon.outerHTML : '') + '</span><span>' + item.label + '</span><span class="mobile-more-arrow" aria-hidden="true">›</span>';
    button.addEventListener('click', function () {
      closeMenu(false);
      source.click();
    });
    grid.appendChild(button);
  });

  var moreFooter = document.createElement('div');
  moreFooter.className = 'mobile-more-footer';
  moreFooter.innerHTML = '<span class="mobile-more-footer-brand">XUPER TV PRO</span>' +
    '<span class="mobile-more-footer-note">Tu entretenimiento, en un solo lugar</span>';
  grid.parentNode.appendChild(moreFooter);

  function syncMoreState() {
    var active = moreSections.some(function (item) {
      var source = nav.querySelector('[data-section="' + item.id + '"]');
      return source && source.classList.contains('active-section');
    });
    moreButton.classList.toggle('active-section', active);
    moreButton.setAttribute('aria-current', active ? 'page' : 'false');
  }

  function openMenu() {
    if (document.body.classList.contains('mobile-search-open')) closeMobileSearch(true);
    overlay.hidden = false;
    overlay.classList.remove('hidden');
    overlay.classList.add('is-open');
    moreButton.setAttribute('aria-expanded', 'true');
    closeButton.focus({ preventScroll: true });
  }

  function closeMenu(returnFocus) {
    overlay.classList.remove('is-open');
    overlay.classList.add('hidden');
    overlay.hidden = true;
    moreButton.setAttribute('aria-expanded', 'false');
    if (returnFocus) moreButton.focus({ preventScroll: true });
  }

  moreButton.addEventListener('click', openMenu);
  closeButton.addEventListener('click', function () { closeMenu(true); });
  overlay.addEventListener('click', function (event) {
    if (event.target === overlay) closeMenu(true);
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !overlay.hidden) closeMenu(true);
    if (event.key === 'Escape' && document.body.classList.contains('mobile-search-open')) closeMobileSearch(true);
  });

  new MutationObserver(syncMoreState).observe(nav, {
    subtree: true,
    attributes: true,
    attributeFilter: ['class']
  });
  syncMoreState();
})();
