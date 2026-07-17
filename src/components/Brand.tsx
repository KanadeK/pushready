import { ShieldCheck } from '@phosphor-icons/react';
import { useI18n } from '../i18n';

export function Brand() {
  const { messages } = useI18n();
  return (
    <a className="brand" href="#top" aria-label={messages.common.appName}>
      <span className="brand__mark" aria-hidden="true">
        <ShieldCheck size={20} weight="fill" />
      </span>
      <span>{messages.common.appName}</span>
    </a>
  );
}
