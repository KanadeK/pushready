import { type PropsWithChildren, useEffect, useMemo, useState } from 'react';
import { I18nContext, type I18nContextValue } from './context';
import { messages, type Locale } from './messages';

const LOCALE_STORAGE_KEY = 'pushready.locale';

function isLocale(value: string | null): value is Locale {
  return value === 'en' || value === 'zh-CN';
}

function detectInitialLocale(): Locale {
  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isLocale(stored)) return stored;
  } catch {
    // Storage can be unavailable in private or restricted browser contexts.
  }

  return navigator.language.toLowerCase().startsWith('zh') ? 'zh-CN' : 'en';
}

export function I18nProvider({ children }: PropsWithChildren) {
  const [locale, updateLocale] = useState<Locale>(detectInitialLocale);

  const setLocale = (nextLocale: Locale) => {
    updateLocale(nextLocale);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, nextLocale);
    } catch {
      // The in-memory preference still applies for this tab.
    }
  };

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo<I18nContextValue>(
    () => ({ locale, messages: messages[locale], setLocale }),
    [locale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
