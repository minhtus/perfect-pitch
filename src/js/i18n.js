// Translations. Every user-visible string goes through I18n.t(key, vars).
//   t('hear.yoursTitle', { answer: 'Cm' })   → "Hear Cm"        ({name} placeholders)
//   t('opt.octaves', { count: 2, … })        → uses 'opt.octaves.other' (plural forms via Intl.PluralRules)
// A missing key falls back to English, then to the key itself, so a gap never breaks the page.
// Not translated: note names (C, C♯/D♭) and chord symbols (Cm, C°7), which are notation.
//
// Language: ?lang=xx in the URL, then the saved choice, then the browser language, then English.
// It is fixed when the page loads, and the URL always shows it (?lang=xx), so a link keeps the
// language. Switching saves the choice and reloads with the new ?lang.
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const FALLBACK = 'en';
  const SAVE_KEY = 'perfectPitch.lang';
  const dicts = {};
  let locale = FALLBACK;
  let plural = null;
  let ready = false; // the language is picked on first use, after all locale files have loaded

  function add(lang, dict) { dicts[lang] = Object.assign(dicts[lang] || {}, dict); }

  function lookup(key) {
    const d = dicts[locale] || {}, f = dicts[FALLBACK] || {};
    return key in d ? d[key] : key in f ? f[key] : undefined;
  }

  function t(key, vars) {
    if (!ready) init();
    let s;
    if (vars && typeof vars.count === 'number') {
      if (!plural) plural = new Intl.PluralRules(locale);
      s = lookup(key + '.' + plural.select(vars.count));
      if (s === undefined) s = lookup(key + '.other');
    }
    if (s === undefined) s = lookup(key);
    if (s === undefined) return key;
    return fill(s, vars);
  }

  function fill(s, vars) {
    return vars ? s.replace(/\{(\w+)\}/g, function (m, k) { return k in vars ? String(vars[k]) : m; }) : s;
  }

  // A string from one specific language (e.g. each language's own name in the language menu).
  function tIn(lang, key) {
    const d = dicts[lang] || {};
    return key in d ? d[key] : t(key);
  }

  // Pick the first language we have a dictionary for.
  function choose(candidates) {
    for (let i = 0; i < candidates.length; i++) {
      const c = (candidates[i] || '').toLowerCase();
      if (dicts[c]) return c;
      const base = c.split('-')[0];
      if (dicts[base]) return base;
    }
    return FALLBACK;
  }

  function init() {
    const wanted = [];
    try { wanted.push(new URLSearchParams(root.location.search).get('lang')); } catch (e) { /* no URL */ }
    try { wanted.push(root.localStorage.getItem(SAVE_KEY)); } catch (e) { /* storage blocked */ }
    if (root.navigator) wanted.push.apply(wanted, root.navigator.languages || [root.navigator.language]);
    setLocale(choose(wanted));
    showInUrl();
  }

  // Keep ?lang= in the address bar equal to the language in use (tab #hash and other params kept).
  function urlFor(lang) {
    const u = new URL(root.location.href);
    u.searchParams.set('lang', lang);
    return u.toString();
  }
  function showInUrl() {
    try {
      if (new URL(root.location.href).searchParams.get('lang') !== locale) root.history.replaceState(root.history.state, '', urlFor(locale));
    } catch (e) { /* no URL or history (tests) */ }
  }

  function setLocale(lang) {
    ready = true;
    locale = dicts[lang] ? lang : FALLBACK;
    plural = null;
    if (root.document) root.document.documentElement.lang = locale;
  }

  // Fill static HTML: <el data-i18n="key"> sets text, data-i18n-attr="attr:key;attr:key" sets attributes.
  function apply(scope) {
    Array.prototype.forEach.call(scope.querySelectorAll('[data-i18n]'), function (el) { el.textContent = t(el.dataset.i18n); });
    Array.prototype.forEach.call(scope.querySelectorAll('[data-i18n-attr]'), function (el) {
      el.dataset.i18nAttr.split(';').forEach(function (pair) {
        const p = pair.split(':');
        if (p.length === 2) el.setAttribute(p[0].trim(), t(p[1].trim()));
      });
    });
  }

  // Save a new language and reload with it in the URL, so every string (including ones built at load) switches.
  function switchTo(lang) {
    try { root.localStorage.setItem(SAVE_KEY, lang); } catch (e) { /* ignore */ }
    root.location.assign(urlFor(lang));
  }

  const api = {
    t: t, tIn: tIn, add: add, init: init, apply: apply, switchTo: switchTo, setLocale: setLocale,
    locale: function () { return locale; },
    locales: function () { return Object.keys(dicts); },
    keys: function (lang) { return Object.keys(dicts[lang || FALLBACK] || {}); },
  };

  if (isNode) {
    module.exports = api;
    add('en', require('./locales/en.js'));
    add('vi', require('./locales/vi.js'));
  } else {
    root.I18n = api;
  }
})(typeof window !== 'undefined' ? window : this);
