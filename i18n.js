/**
 * i18n.js — Reckoner Elite (updated)
 * ──────────────────────────────────────────────────────────────────────────
 * Глобальная функция локализации T(key, params?).
 *
 * Требует: translations.js должен быть подключён ДО этого файла.
 *
 * Совместимость:
 *   • Новый API  — T('det_formula_2x2')
 *   • Параметры  — T('inv_invertible', { det: '2' })  →  «det(A) = 2 ≠ 0 → …»
 *   • Старый API — T(ru, en, de)  — по-прежнему работает (строки вместо ключа).
 *
 * window._currentLang всегда синхронизирован с текущим языком.
 * ──────────────────────────────────────────────────────────────────────────
 */

/**
 * Подставляет параметры вида {name} в строку-шаблон.
 * @param {string} tpl   Например: 'Матрица {n}×{m}'
 * @param {Object} params Например: { n: 3, m: 4 }
 * @returns {string}
 */
function _interpolate(tpl, params) {
  if (!params) return tpl;
  return tpl.replace(/\{(\w+)\}/g, (_, k) => (k in params ? params[k] : `{${k}}`));
}

/**
 * Основная функция локализации.
 *
 * @param {string}  keyOrRu   Ключ из TRANSLATIONS  ИЛИ  RU-строка (старый API).
 * @param {string|Object|undefined}  enOrParams
 *   • Если keyOrRu — ключ  →  объект параметров подстановки (необязательно).
 *   • Если keyOrRu — строка старого API  →  EN-строка.
 * @param {string|undefined}  de   DE-строка (только старый API).
 * @returns {string}
 */
function T(keyOrRu, enOrParams, de) {
  const lang = window._currentLang || 'ru';

  // ── Новый API: T('translation_key') или T('key', { param: val }) ────────
  if (typeof TRANSLATIONS !== 'undefined' && typeof TRANSLATIONS[keyOrRu] === 'object') {
    const entry  = TRANSLATIONS[keyOrRu];
    const params = (enOrParams && typeof enOrParams === 'object') ? enOrParams : undefined;
    const raw    = entry[lang] ?? entry.ru ?? keyOrRu;
    return _interpolate(raw, params);
  }

  // ── Старый API: T('RU-строка', 'EN-строка', 'DE-строка') ───────────────
  const en = (typeof enOrParams === 'string') ? enOrParams : keyOrRu;
  const deStr = (typeof de === 'string') ? de : keyOrRu;
  if (lang === 'en') return en !== undefined ? en : keyOrRu;
  if (lang === 'de') return deStr !== undefined ? deStr : keyOrRu;
  return keyOrRu; // ru
}

// Синхронизируем window._currentLang с реальным языком,
// который устанавливает ui.js через setLanguage().
// ui.js должен вызывать _syncLang(lang) при каждой смене языка.
function _syncLang(lang) {
  window._currentLang = lang;
}
