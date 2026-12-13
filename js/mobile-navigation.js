(function () {
  'use strict';

  var nav = document.querySelector('.xuper-topbar .xuper-sidebar');
  var moreButton = document.getElementById('mobile-more-button');
  if (!nav || !moreButton) return;

  var moreSections = [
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
    { label: 'Favoritos', selector: '.topbar-right [data-action="go-favorites"]' },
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

  function syncMoreState() {
    var active = moreSections.some(function (item) {
      var source = nav.querySelector('[data-section="' + item.id + '"]');
      return source && source.classList.contains('active-section');
    });
    moreButton.classList.toggle('active-section', active);
    moreButton.setAttribute('aria-current', active ? 'page' : 'false');
  }

  function openMenu() {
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
  });

  new MutationObserver(syncMoreState).observe(nav, {
    subtree: true,
    attributes: true,
    attributeFilter: ['class']
  });
  syncMoreState();
})();
