/* Progressive Web App registration & Android Chrome install prompt controller
 * for GPLT Digital Skills & CPD Academy.
 * Requires HTTPS (or localhost / 127.0.0.1 for local verification).
 */
(() => {
  'use strict';

  // Optional: set this single HTTPS URL once your signed Android .apk is uploaded to GitHub Releases.
  // Leave empty ("") if distributing solely as a PWA or via the instructions below.
  const APK_DOWNLOAD_URL = '';

  let deferredInstallPrompt = null;

  const isLocalHost =
    location.hostname === 'localhost' ||
    location.hostname === '127.0.0.1' ||
    location.hostname === '[::1]';
  const isSecureContextReady = location.protocol === 'https:' || isLocalHost;

  const isStandalone = () =>
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

  function setInstallStatus(message, tone) {
    const statusEl = document.getElementById('gplt-install-status');
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.dataset.tone = tone || 'info';
  }

  function showManualGuide(show) {
    const guide = document.getElementById('gplt-manual-install');
    if (guide) guide.hidden = !show;
  }

  function updateInstallButtonUI() {
    const btn = document.getElementById('gplt-install-btn');
    if (!btn) return;

    if (isStandalone()) {
      btn.disabled = true;
      btn.textContent = 'Installed on this device';
      btn.dataset.state = 'installed';
      setInstallStatus('You are running GPLT Digital Skills & CPD Academy in standalone app mode.', 'success');
      showManualGuide(false);
      return;
    }

    if (!isSecureContextReady) {
      btn.disabled = false;
      btn.dataset.state = 'https-required';
      setInstallStatus('Host this folder on an HTTPS address to enable one-tap Android Chrome installation.', 'warning');
      return;
    }

    btn.disabled = false;
    btn.dataset.state = deferredInstallPrompt ? 'ready' : 'manual';
  }

  window.addEventListener('load', () => {
    if ('serviceWorker' in navigator && isSecureContextReady) {
      navigator.serviceWorker.register('./sw.js', { scope: './' })
        .then(() => {
          if (!isStandalone()) {
            setInstallStatus('Ready to install on Android Chrome, Edge, or compatible mobile browsers.', 'info');
          }
        })
        .catch(() => {
          setInstallStatus('Offline caching could not start. You can still access all academy links online.', 'warning');
        });
    }

    const apkBtn = document.getElementById('gplt-apk-btn');
    if (apkBtn) {
      if (APK_DOWNLOAD_URL && APK_DOWNLOAD_URL.startsWith('https://')) {
        apkBtn.href = APK_DOWNLOAD_URL;
        apkBtn.hidden = false;
      } else {
        apkBtn.hidden = true;
      }
    }

    const installBtn = document.getElementById('gplt-install-btn');
    if (installBtn) {
      installBtn.addEventListener('click', async () => {
        if (isStandalone()) return;

        if (deferredInstallPrompt) {
          try {
            deferredInstallPrompt.prompt();
            const choice = await deferredInstallPrompt.userChoice;
            if (choice && choice.outcome === 'accepted') {
              deferredInstallPrompt = null;
              setInstallStatus('Installing GPLT Academy… look for the GPLT icon on your home screen.', 'success');
              showManualGuide(false);
            } else {
              // Keep guide visible so user can install anytime without losing the button.
              setInstallStatus('Installation dismissed. Tap "Install Academy" again anytime or follow the menu steps below.', 'info');
              showManualGuide(true);
            }
          } catch {
            showManualGuide(true);
          }
          updateInstallButtonUI();
        } else {
          showManualGuide(true);
          setInstallStatus('Tap the Chrome menu (⋮) in the top-right corner and choose "Install app" or "Add to Home screen".', 'info');
        }
      });
    }

    updateInstallButtonUI();
  });

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    showManualGuide(false);
    setInstallStatus('One-tap installation is ready. Tap "Install Academy" below.', 'success');
    updateInstallButtonUI();
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    showManualGuide(false);
    updateInstallButtonUI();
    setInstallStatus('GPLT Digital Skills & CPD Academy is now installed on your phone.', 'success');
  });
})();
