/**
 * i18n.js — Reckoner Elite
 * Global translation helper T(ru, en, de) — must load before solver/analyzer/simplifier.
 */

// _currentLang is defined in ui.js but may not be ready yet; we use window._currentLang
function T(ru, en, de) {
  const lang = window._currentLang || 'ru';
  if (lang === 'en') return (en !== undefined && en !== null) ? en : ru;
  if (lang === 'de') return (de !== undefined && de !== null) ? de : ru;
  return ru;
}
