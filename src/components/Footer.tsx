import { CheckCircle, Code, WifiSlash } from '@phosphor-icons/react';
import { useI18n } from '../i18n';
import { Brand } from './Brand';

export function Footer() {
  const { messages } = useI18n();
  return (
    <footer className="footer">
      <div className="footer__main">
        <div>
          <Brand />
          <p>{messages.footer.tagline}</p>
        </div>
        <div className="footer__facts">
          <span>
            <CheckCircle size={17} weight="fill" aria-hidden="true" />
            {messages.footer.license}
          </span>
          <span>
            <WifiSlash size={17} weight="fill" aria-hidden="true" />
            {messages.footer.noUpload}
          </span>
          <span>
            <Code size={17} weight="fill" aria-hidden="true" />
            {messages.footer.developers}
          </span>
        </div>
      </div>
    </footer>
  );
}
