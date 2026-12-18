
(function () {
  'use strict';

  function resizeViewer(name) {
    if (typeof window[name] !== 'function') return;

    try {
      window[name]();
    } catch (error) {
      console.error(name + ':', error);
    }
  }

  function activateTab(name) {
    if (!['item', 'block', 'armor'].includes(name)) return;

    var panel = document.getElementById('tab-' + name);

    if (!panel) {
      console.error('Tab panel not found:', name);
      return;
    }

    document.querySelectorAll('.tabs .tab[data-tab]').forEach(function(tab) {
      var active = tab.getAttribute('data-tab') === name;

      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    document.querySelectorAll('.tab-content').forEach(function(content) {
      content.classList.toggle(
        'active',
        content.id === 'tab-' + name
      );
    });

    requestAnimationFrame(function() {
      requestAnimationFrame(function() {
        if (name === 'item') {
          resizeViewer('resizeItemViewer');
        }

        if (name === 'block') {
          resizeViewer('resizeBlockViewer');
        }

        if (name === 'armor') {
          if (typeof window.initArmorViewer === 'function') {
            window.initArmorViewer();
          }

          resizeViewer('resizeArmorViewer');
        }
      });
    });
  }

  document.addEventListener('click', function(event) {
    var button = event.target.closest &&
      event.target.closest('.tabs .tab[data-tab]');

    if (!button) return;

    event.preventDefault();
    activateTab(button.getAttribute('data-tab'));
  });

  window.activateNovaRigTab = activateTab;

  window.addEventListener('resize', function() {
    var active = document.querySelector('.tab-content.active');

    if (!active) return;

    if (active.id === 'tab-item') {
      resizeViewer('resizeItemViewer');
    }

    if (active.id === 'tab-block') {
      resizeViewer('resizeBlockViewer');
    }

    if (active.id === 'tab-armor') {
      resizeViewer('resizeArmorViewer');
    }
  });

  function initialize() {
    var active = document.querySelector(
      '.tabs .tab.active[data-tab]'
    );

    activateTab(
      active ? active.getAttribute('data-tab') : 'item'
    );
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize);
  } else {
    initialize();
  }
})();
