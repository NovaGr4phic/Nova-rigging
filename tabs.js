// ===== Nova Rigs tab initialization fix =====
(function () {
  'use strict';

  function resizeViewer(name) {
    var fn = window[name];

    if (typeof fn === 'function') {
      try {
        fn();
      } catch (error) {
        console.warn(name + ' failed:', error);
      }
    }
  }

  function activateTab(tabName) {
    var name = String(tabName || '').toLowerCase();

    if (
      name.indexOf('armor') !== -1 ||
      name.indexOf('آرمور') !== -1
    ) {
      if (typeof window.initArmorViewer === 'function') {
        window.initArmorViewer();
      } else if (
        typeof window.loadArmorTextures === 'function'
      ) {
        window.loadArmorTextures();
      }

      setTimeout(function() {
        resizeViewer('resizeArmorViewer');
      }, 80);
    }

    if (name.indexOf('item') !== -1) {
      setTimeout(function() {
        resizeViewer('resizeItemViewer');
      }, 80);
    }

    if (name.indexOf('block') !== -1) {
      setTimeout(function() {
        resizeViewer('resizeBlockViewer');
      }, 80);
    }
  }

  window.activateNovaRigTab = activateTab;

  document.addEventListener('click', function(event) {
    var button = event.target && event.target.closest
      ? event.target.closest(
          '[data-tab], [data-bs-target], .tab-btn, .tab-button, .nav-link'
        )
      : null;

    if (!button) return;

    var target =
      button.getAttribute('data-tab') ||
      button.getAttribute('data-bs-target') ||
      button.getAttribute('href') ||
      '';

    var label =
      (button.textContent || '') + ' ' + target;

    if (/armor|آرمور/i.test(label)) {
      activateTab('armor');
    } else if (/item|آیتم/i.test(label)) {
      activateTab('item');
    } else if (/block|بلاک/i.test(label)) {
      activateTab('block');
    }
  });

  window.addEventListener('resize', function() {
    resizeViewer('resizeArmorViewer');
    resizeViewer('resizeItemViewer');
    resizeViewer('resizeBlockViewer');
  });
})();