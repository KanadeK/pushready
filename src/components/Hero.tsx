import { LockKey, ShieldCheck } from '@phosphor-icons/react';
import { useI18n } from '../i18n';

interface HeroProps {
  readonly onOpenPrivacy: () => void;
  readonly children: React.ReactNode;
}

export function Hero({ onOpenPrivacy, children }: HeroProps) {
  const { locale, messages } = useI18n();

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero__copy">
        <div className="hero__seal" aria-hidden="true">
          <ShieldCheck size={24} weight="fill" />
        </div>
        <h1 id="hero-title">{messages.hero.title}</h1>
        <p className="hero__counterpart" lang={locale === 'en' ? 'zh-CN' : 'en'}>
          {messages.hero.counterpart}
        </p>
        <p className="hero__description">{messages.hero.description}</p>
        <button className="privacy-inline" type="button" onClick={onOpenPrivacy}>
          <LockKey size={17} weight="fill" aria-hidden="true" />
          <span>{messages.hero.privacy}</span>
          <span className="privacy-inline__action">{messages.hero.privacyAction}</span>
        </button>
      </div>
      <div className="hero__scanner">{children}</div>
    </section>
  );
}
