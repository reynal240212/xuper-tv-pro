(function () {
  'use strict';

  var capacitor = window.Capacitor;
  var plugin = capacitor && capacitor.Plugins && capacitor.Plugins.XuperUpdater;
  if (!plugin && capacitor && typeof capacitor.registerPlugin === 'function') {
    plugin = capacitor.registerPlugin('XuperUpdater');
  }
  var button = document.getElementById('btn-app-update');
  var label = document.getElementById('app-update-label');
  if (!plugin || !button || !label) return;

  var release = null;
  var phase = 'checking';
  var pollTimer = 0;
  var installPromptDismissed = false;
  var toastTimer = 0;
  var toast = document.createElement('div');
  toast.className = 'app-update-toast hidden';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  document.body.appendChild(toast);

  function showMessage(message, isError) {
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.remove('is-actionable');
    toast.classList.toggle('is-error', !!isError);
    toast.classList.remove('hidden');
    toastTimer = window.setTimeout(hideToast, 9000);
  }

  function hideToast() {
    window.clearTimeout(toastTimer);
    toast.classList.add('hidden');
  }

  function showInstallPrompt() {
    if (installPromptDismissed) return;
    window.clearTimeout(toastTimer);
    toast.replaceChildren();
    var text = document.createElement('span');
    text.textContent = 'La actualización está lista.';
    var installButton = document.createElement('button');
    installButton.type = 'button';
    installButton.className = 'app-update-toast-action';
    installButton.textContent = 'Instalar ahora';
    installButton.addEventListener('click', async function () {
      installButton.disabled = true;
      try {
        var result = await plugin.installDownloadedUpdate();
        if (result && result.permissionRequired) {
          showMessage('Permite instalar apps desde Xuper TV Pro en los ajustes de Android y vuelve aquí.', true);
        } else {
          installPromptDismissed = true;
          hideToast();
        }
      } catch (error) {
        showMessage((error && error.message) || 'No se pudo abrir el instalador de Android.', true);
      } finally {
        installButton.disabled = false;
      }
    });
    var closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'app-update-toast-close';
    closeButton.setAttribute('aria-label', 'Cerrar aviso');
    closeButton.textContent = '×';
    closeButton.addEventListener('click', function () {
      installPromptDismissed = true;
      hideToast();
    });
    toast.appendChild(text);
    toast.appendChild(installButton);
    toast.appendChild(closeButton);
    toast.classList.add('is-actionable');
    toast.classList.remove('is-error', 'hidden');
    toastTimer = window.setTimeout(hideToast, 12000);
  }

  function setButton(text, title) {
    label.textContent = text;
    button.title = title || text;
    button.setAttribute('aria-label', title || text);
  }

  function revealButton() {
    button.classList.remove('hidden');
  }

  function setPhase(nextPhase) {
    phase = nextPhase;
    button.classList.toggle('is-downloading', nextPhase === 'downloading');
    button.classList.toggle('is-ready', nextPhase === 'downloaded');
  }

  async function checkForUpdate() {
    try {
      var result = await plugin.checkForUpdate();
      if (!result || !result.updateAvailable) {
        release = null;
        setPhase('current');
        setButton('Al día', 'Tienes instalada la versión más reciente');
        revealButton();
        return;
      }
      release = result;
      setPhase('available');
      setButton('Actualizar', 'Descargar actualización ' + result.latestVersion);
      revealButton();
    } catch (error) {
      setPhase('error');
      setButton('Reintentar', 'Volver a comprobar actualizaciones');
      revealButton();
      console.info('[XuperUpdater] No se pudo comprobar la versión:', error && error.message);
    }
  }

  async function refreshDownloadStatus() {
    try {
      var status = await plugin.getDownloadStatus();
      if (!status) return;
      if (status.state === 'downloaded') {
        window.clearInterval(pollTimer);
        setPhase('downloaded');
        setButton('Instalar', 'Instalar actualización descargada');
        showInstallPrompt();
      } else if (status.state === 'downloading' || status.state === 'pending') {
        setPhase('downloading');
        setButton('Descarga', 'Descargando actualización: ' + (status.percent || 0) + '%');
        showMessage('Descargando actualización de Xuper TV Pro: ' + (status.percent || 0) + '%');
      } else if (status.state === 'failed') {
        window.clearInterval(pollTimer);
        setPhase('available');
        setButton('Actualizar', 'Volver a descargar la actualización');
        showMessage('No se completó la descarga. Toca Actualizar para intentarlo de nuevo.', true);
      }
    } catch (error) {
      console.warn('[XuperUpdater] No se pudo consultar la descarga:', error && error.message);
    }
  }

  async function onUpdateTap() {
    button.disabled = true;
    try {
      if (phase === 'downloaded') {
        var install = await plugin.installDownloadedUpdate();
        if (install && install.permissionRequired) {
          showMessage('Activa “Permitir desde esta fuente” para Xuper TV Pro. Al volver, toca Instalar otra vez.');
        } else {
          installPromptDismissed = true;
          hideToast();
        }
        return;
      }

      if (phase === 'downloading') {
        await refreshDownloadStatus();
        return;
      }

      if (!release) {
        showMessage('Buscando una versión disponible…');
        await checkForUpdate();
        if (!release) {
          if (phase === 'current') showMessage('Ya tienes instalada la versión más reciente.');
          else showMessage('No se pudo comprobar la actualización. Revisa tu conexión y vuelve a intentarlo.', true);
          return;
        }
      }

      var started = await plugin.downloadUpdate({ url: release.downloadUrl });
      if (started && started.permissionRequired) {
        showMessage('Activa “Permitir desde esta fuente” para Xuper TV Pro. Al volver, toca Actualizar para descargar.');
        return;
      }

      setPhase('downloading');
      setButton('Descarga', 'Descargando actualización');
      showMessage('Descargando la actualización. Puedes seguir usando la app.');
      window.clearInterval(pollTimer);
      pollTimer = window.setInterval(refreshDownloadStatus, 1800);
      refreshDownloadStatus();
    } catch (error) {
      showMessage((error && error.message) || 'No se pudo iniciar la actualización.', true);
    } finally {
      button.disabled = false;
    }
  }

  button.addEventListener('click', onUpdateTap);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) refreshDownloadStatus();
  });
  window.addEventListener('focus', refreshDownloadStatus);

  setButton('Revisar', 'Comprobar si hay una actualización');
  revealButton();
  checkForUpdate().then(refreshDownloadStatus);
})();
