/* ==========================================================================
   ScreenshotIQ Theme & Language Preferences (Loaded early in <head>)
   ========================================================================== */

(() => {
  const THEME_KEY = 'screenshotiq_theme';
  const LANG_KEY = 'screenshotiq_lang';

  const getTheme = () => {
    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  };

  const getLanguage = () => {
    try {
      const saved = window.localStorage.getItem(LANG_KEY);
      return saved === 'ta' ? 'ta' : 'en';
    } catch {
      return 'en';
    }
  };

  const applyTheme = (theme) => {
    const valid = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', valid);
    try {
      window.localStorage.setItem(THEME_KEY, valid);
    } catch {
      // Ignore storage errors
    }
    return valid;
  };

  const applyLanguageAttr = (lang) => {
    const valid = lang === 'ta' ? 'ta' : 'en';
    document.documentElement.setAttribute('lang', valid);
    try {
      window.localStorage.setItem(LANG_KEY, valid);
    } catch {
      // Ignore storage errors
    }
    return valid;
  };

  applyTheme(getTheme());
  applyLanguageAttr(getLanguage());

  window.ScreenshotIQPrefs = {
    getTheme,
    setTheme: applyTheme,
    getLanguage,
    setLanguage: (lang) => {
      const valid = applyLanguageAttr(lang);
      if (window.ScreenshotIQI18n && typeof window.ScreenshotIQI18n.applyTranslations === 'function') {
        window.ScreenshotIQI18n.applyTranslations();
      }
      window.dispatchEvent(new CustomEvent('screenshotiq:langchange', { detail: { lang: valid } }));
      return valid;
    }
  };
})();
