/* ==========================================================================
   1 in 4.6 Billion v2.0 — Unified Data Facade (Assembles Modular Subsystems)
   Modules: i18n.js -> specimens.js -> economy.js -> gacha.js -> data.js
   ========================================================================== */

window.GEO_DATA = Object.assign(
  { I18N: window.GEO_I18N },
  window.GEO_SPECIMENS,
  window.GEO_ECONOMY,
  window.GEO_GACHA
);
