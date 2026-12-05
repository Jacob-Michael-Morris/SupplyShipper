/* Shared SupplyShipper theme. Applied before the stylesheet to avoid a light-theme flash (really irritating). */
(() => {
  'use strict';
  const STORAGE_KEY = 'supplyshipper-theme';
  const normalize = (value) => value === 'dark' ? 'dark' : 'light';

  function savedTheme() {
    try {
      return normalize(window.localStorage.getItem(STORAGE_KEY));
    } catch {
      return 'light'; // Storage may be disabled by the browser.
    }
  }

  function applyTheme(value) {
    const theme = normalize(value);
    document.documentElement.dataset.theme = theme;
    const browserTheme = document.querySelector('meta[name="theme-color"]');
    if (browserTheme) browserTheme.setAttribute('content', theme === 'dark' ? '#081724' : '#173354');
    return theme;
  }

  function setTheme(value) {
    const theme = applyTheme(value);
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // The switch still works on this page even if browser storage is unavailable.
    }
    return theme;
  }

  window.SupplyShipperTheme = Object.freeze({
    get: () => normalize(document.documentElement.dataset.theme),
    set: setTheme,
    refresh: () => applyTheme(savedTheme())
  });

  applyTheme(savedTheme());
})();
