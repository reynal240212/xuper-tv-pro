(function () {
  'use strict';
  window.XUPER_DESKTOP = true;

  function rewriteHostForLan(obj) {
    if (!obj || typeof obj !== 'object') return obj;
    var host = (window.location && window.location.hostname) || '127.0.0.1';
    if (!host || host === 'localhost' || host === '127.0.0.1') return obj;
    try {
      var str = JSON.stringify(obj).replace(/http:\/\/127\.0\.0\.1:(\d+)/g, 'http://' + host + ':$1');
      return JSON.parse(str);
    } catch (_) {
      return obj;
    }
  }

  // Funciona tanto en Electron (window.desktop) como en cualquier Navegador Web / Smart TV Hisense VIDAA (fetch HTTP)
  var apiBase = (window.location && /^https?:$/i.test(window.location.protocol))
    ? (window.location.origin + '/api/service')
    : 'http://127.0.0.1:8080/api/service';

  window.PalmServiceBridge = function () { this.cancelled = false; };
  window.PalmServiceBridge.prototype.call = function (uri, body) {
    var self = this;
    var method = uri.replace(/\/$/, '').split('/').pop();
    var payload;
    try { payload = JSON.parse(body || '{}'); } catch (_) { payload = {}; }

    if (window.desktop && typeof window.desktop.service === 'function') {
      window.desktop.service(method, payload).then(function (result) {
        if (!self.cancelled && self.onservicecallback) self.onservicecallback(JSON.stringify(result));
      }).catch(function () {
        if (!self.cancelled && self.onservicecallback) self.onservicecallback(JSON.stringify({
          returnValue: false, errorText: 'No se pudo contactar con el servicio local de Windows'
        }));
      });
      return;
    }

    fetch(apiBase, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ method: method, payload: payload })
    })
      .then(function (r) { return r.json(); })
      .then(function (result) {
        result = rewriteHostForLan(result);
        if (!self.cancelled && self.onservicecallback) self.onservicecallback(JSON.stringify(result));
      })
      .catch(function () {
        if (!self.cancelled && self.onservicecallback) self.onservicecallback(JSON.stringify({
          returnValue: false, errorText: 'No se pudo contactar con el servidor Xuper Web (127.0.0.1:8080)'
        }));
      });
  };
  window.PalmServiceBridge.prototype.cancel = function () { this.cancelled = true; };

  if (window.desktop && typeof window.desktop.onAction === 'function') {
    window.desktop.onAction(function (action) {
      if (!window.__xuper) return;
      if (action === 'back') window.__xuper.key(27);
      else window.__xuper.show(action);
    });
  }

  // Default to Directo (normal), preserving a later user choice.
  try {
    if (!localStorage.getItem('xuper_global_playback_v1')) {
      localStorage.setItem('xuper_global_playback_v1', JSON.stringify({ streamMode: 'normal', screen: 0,
        audio: 0, subLang: 0, size: 0, style: 0, subtitle: true }));
    }
  } catch (_) { /* storage may be disabled by the host */ }

  document.addEventListener('DOMContentLoaded', function () {
    document.body.classList.add('desktop');
    var badge = document.createElement('div');
    badge.id = 'desktop-status';
    badge.textContent = 'Catálogo guardado · conectando con el servicio…';
    badge.hidden = !!document.getElementById('credit-status');
    document.body.appendChild(badge);
    var playback = document.createElement('div');
    playback.id = 'desktop-playback-message';
    playback.setAttribute('role', 'status');
    playback.setAttribute('aria-live', 'polite');
    playback.hidden = true;
    document.body.appendChild(playback);
    var guard = null;
    document.addEventListener('xuper:player-status', function (event) {
      var info = event.detail || {};
      var app = window.__xuper;
      var visible = info.mode === 'vod' && info.text && (!app || app.state.screen === 'detail' || app.state.screen === 'player');
      playback.hidden = !visible;
      playback.textContent = visible ? info.text : '';
      playback.classList.toggle('is-error', !!info.error);
      if (guard) { clearTimeout(guard); guard = null; }
      if (visible && !info.error && info.loading) {
        guard = setTimeout(function () {
          playback.hidden = false;
          playback.classList.add('is-error');
          playback.textContent = 'El servicio no completó la carga del vídeo. Abre Diagnóstico para ver el último intento.';
          document.dispatchEvent(new CustomEvent('xuper:playback-timeout'));
        }, 30000);
      }
    });
    document.addEventListener('playing', function (event) {
      if (event.target && event.target.id === 'player-video') {
        if (guard) { clearTimeout(guard); guard = null; }
        playback.hidden = true;
      }
    }, true);
    setInterval(function () {
      var app = window.__xuper;
      if (!app) return;
      if (app.state.screen !== 'player' && app.state.screen !== 'detail') playback.hidden = true;
      var status = document.getElementById('credit-status');
      var text, cls;
      if (app.portal && app.portal.error) { text = 'Catálogo guardado · sin conexión al servicio'; cls = 'is-bad'; }
      else if (app.portal && app.portal.lastSync) { text = 'Catálogo actualizado'; cls = 'is-ok'; }
      else { text = 'Conectando…'; cls = 'is-wait'; }
      badge.textContent = text;
      if (status) {
        badge.hidden = true;
        if (status.textContent !== text) status.textContent = text;
        status.className = 'credit-status ' + cls;
      } else {
        badge.hidden = app.state.screen !== 'home';
      }
    }, 1200);
  });
})();
