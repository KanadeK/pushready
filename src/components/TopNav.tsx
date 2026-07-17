import { Desktop, GithubLogo, GlobeSimple, Moon, ShieldCheck, Sun } from '@phosphor-icons/react';
import type { ThemePreference } from '../hooks/usePreferences';
import { useI18n } from '../i18n';
import { Brand } from './Brand';

interface TopNavProps {
  readonly theme: ThemePreference;
  readonly onThemeChange: (theme: ThemePreference) => void;
  readonly onOpenPrivacy: () => void;
}

function ThemeIcon({ theme }: { readonly theme: ThemePreference }) {
  if (theme === 'light') return <Sun size={17} aria-hidden="true" />;
  if (theme === 'system') return <Desktop size={17} aria-hidden="true" />;
  return <Moon size={17} aria-hidden="true" />;
}

export function TopNav({ theme, onThemeChange, onOpenPrivacy }: TopNavProps) {
  const { locale, messages, setLocale } = useI18n();
  const nextTheme: ThemePreference =
    theme === 'dark' ? 'light' : theme === 'light' ? 'system' : 'dark';

  return (
    <header className="topbar">
      <nav className="topbar__inner" aria-label={messages.common.appName}>
        <Brand />
        <div className="topbar__actions">
          <button className="nav-action nav-action--privacy" type="button" onClick={onOpenPrivacy}>
            <ShieldCheck size={17} aria-hidden="true" />
            <span>{messages.navigation.privacy}</span>
          </button>
          <a
            className="nav-action"
            href="https://github.com/KanadeK/pushready"
            target="_blank"
            rel="noreferrer"
            aria-label={messages.navigation.github}
            title={messages.navigation.github}
          >
            <GithubLogo size={18} weight="fill" aria-hidden="true" />
          </a>
          <button
            className="nav-toggle"
            data-testid="locale-toggle"
            type="button"
            title={messages.navigation.locale}
            aria-label={`${messages.navigation.locale}: ${locale === 'en' ? messages.navigation.english : messages.navigation.chinese}`}
            onClick={() => setLocale(locale === 'en' ? 'zh-CN' : 'en')}
          >
            <GlobeSimple size={17} aria-hidden="true" />
            <span>
              {locale === 'en'
                ? messages.navigation.englishShort
                : messages.navigation.chineseShort}
            </span>
          </button>
          <button
            className="nav-toggle"
            data-testid="theme-toggle"
            type="button"
            title={messages.navigation.theme}
            aria-label={`${messages.navigation.theme}: ${messages.navigation[theme]}`}
            onClick={() => onThemeChange(nextTheme)}
          >
            <ThemeIcon theme={theme} />
            <span>{messages.navigation[theme]}</span>
          </button>
        </div>
      </nav>
    </header>
  );
}
