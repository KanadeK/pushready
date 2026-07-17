import { CheckCircle, ShieldCheck } from '@phosphor-icons/react';
import { useI18n } from '../../i18n';

interface SuccessStateProps {
  readonly partial?: boolean;
}

export function SuccessState({ partial = false }: SuccessStateProps) {
  const { messages } = useI18n();
  return (
    <div className="success-state">
      <span className="success-state__icon" aria-hidden="true">
        <CheckCircle size={34} weight="fill" />
      </span>
      <div>
        <h3>{partial ? messages.success.partialHeading : messages.success.heading}</h3>
        <p>{partial ? messages.success.partialDescription : messages.success.description}</p>
        <small>
          <ShieldCheck size={15} weight="fill" aria-hidden="true" />
          {partial ? messages.success.partialNote : messages.success.note}
        </small>
      </div>
    </div>
  );
}
