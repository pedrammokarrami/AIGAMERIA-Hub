/**
 * AIGAMERIA — Social Phone (GTA 6 style)
 * Lazy-loads real Petros-connection from /social/ only when opened
 * Mobile-optimized: fullscreen iframe, touch-friendly, works on iOS/Android
 */
(function() {
  'use strict';

  let phoneEl = null;
  let iframe = null;
  let isOpen = false;

  function init() {
    phoneEl = document.getElementById('social-phone');
    if (!phoneEl) {
      phoneEl = document.createElement('div');
      phoneEl.id = 'social-phone';
      phoneEl.className = 'social-phone phone-closed';
      phoneEl.setAttribute('role', 'dialog');
      phoneEl.setAttribute('aria-modal', 'true');
      phoneEl.setAttribute('aria-label', 'Social phone');
      phoneEl.innerHTML = `
        <div class="phone-overlay"></div>
        <div class="phone-wrapper">
          <div class="phone-body">
            <div class="phone-topbar">
              <button class="phone-btn phone-btn--close" aria-label="Close phone">✕</button>
              <span class="phone-title">Social</span>
              <button class="phone-btn phone-btn--minimize" aria-label="Minimize phone">−</button>
            </div>
            <div class="phone-display" id="phone-display">
              <div class="phone-loading" style="display:flex;align-items:center;justify-content:center;height:100%;color:#f7f4ff;font-family:'Chakra Petch',sans-serif;">
                <div>در حال لود شبکه اجتماعی...</div>
              </div>
            </div>
          </div>
        </div>`;
      document.body.appendChild(phoneEl);
    }

    const closeBtn = phoneEl.querySelector('.phone-btn--close');
    const minBtn = phoneEl.querySelector('.phone-btn--minimize');
    const overlay = phoneEl.querySelector('.phone-overlay');

    if (closeBtn) closeBtn.addEventListener('click', (e) => { e.preventDefault(); close(); });
    if (minBtn) minBtn.addEventListener('click', (e) => { e.preventDefault(); close(); });
    if (overlay) overlay.addEventListener('click', (e) => { e.preventDefault(); close(); });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen) close();
    });

    const socialBtn = document.querySelector('button[data-tab="social"]');
    if (socialBtn) {
      socialBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        open();
      });
    }

    // Also handle touch on social button for mobile
    if (socialBtn) {
      socialBtn.addEventListener('touchend', (e) => {
        e.preventDefault();
        open();
      }, { passive: false });
    }
  }

  function open() {
    if (!phoneEl || isOpen) return;
    isOpen = true;

    // LAZY LOAD: create iframe only now
    const display = phoneEl.querySelector('#phone-display');
    if (display && !iframe) {
      iframe = document.createElement('iframe');
      iframe.className = 'petros-iframe';
      iframe.src = '/social/?embed=1&autostart=1&v=3&t=' + Date.now();
      iframe.title = 'Petros-connection Social';
      iframe.setAttribute('allow', 'autoplay; clipboard-read; clipboard-write; camera; microphone; display-capture');
      iframe.setAttribute('sandbox', 'allow-same-origin allow-scripts allow-popups allow-forms');
      iframe.style.width = '100%';
      iframe.style.height = '100%';
      iframe.style.border = 'none';
      iframe.style.background = '#07040f';
      iframe.loading = 'eager';
      display.appendChild(iframe);

      // Handle iframe load
      iframe.addEventListener('load', () => {
        const loading = display.querySelector('.phone-loading');
        if (loading) loading.style.display = 'none';
      });

      iframe.addEventListener('error', () => {
        const loading = display.querySelector('.phone-loading');
        if (loading) loading.innerHTML = '<div style="color:#ff6b6b;">خطا در لود شبکه اجتماعی. دوباره امتحان کنید.</div>';
      });
    }

    // Show phone fullscreen
    phoneEl.classList.remove('phone-closed');
    phoneEl.classList.add('phone-visible', 'phone-open');
    document.body.classList.add('phone-mode');
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
  }

  function close() {
    if (!phoneEl || !isOpen) return;
    isOpen = false;
    phoneEl.classList.remove('phone-visible', 'phone-open');
    phoneEl.classList.add('phone-closed');
    document.body.classList.remove('phone-mode');
    document.body.style.overflow = '';
    document.documentElement.style.overflow = '';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.__phoneOpen = open;
  window.__phoneClose = close;
  window.__phoneState = () => isOpen;
})();

// ===== UI UPDATE SYSTEM =====
window.updateUI = (theme) => {
  const root = document.documentElement;
  const themes = {
    dark: { '--void': '#07040f', '--accent': '#ff9f43', '--accent-2': '#ff3e8a', '--ink': '#f7f4ff' },
    neon: { '--void': '#0a0a0f', '--accent': '#00ff88', '--accent-2': '#0088ff', '--ink': '#ffffff' },
    sunset: { '--void': '#1a0a1a', '--accent': '#ff6b6b', '--accent-2': '#feca57', '--ink': '#ffd3b6' },
    ocean: { '--void': '#0a1a2a', '--accent': '#4facfe', '--accent-2': '#00f2fe', '--ink': '#ffffff' }
  };

  if (themes[theme]) {
    Object.entries(themes[theme]).forEach(([prop, val]) => {
      root.style.setProperty(prop, val);
    });

    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: 'UPDATE_UI',
        version: '2.0',
        theme: theme
      });
    }

    console.log('UI updated to theme:', theme);
    return true;
  }
  return false;
};

window.__updateUI = window.updateUI;
