import { CheckCircle, Info, Warning, XCircle } from '@phosphor-icons/react';
import type { Severity } from '../../types';
import { useI18n } from '../../i18n';

interface SeverityBadgeProps {
  readonly severity: Severity;
}

export function SeverityBadge({ severity }: SeverityBadgeProps) {
  const { messages } = useI18n();
  const Icon =
    severity === 'critical'
      ? XCircle
      : severity === 'warning'
        ? Warning
        : severity === 'notice'
          ? Info
          : CheckCircle;

  return (
    <span className="severity-badge" data-severity={severity}>
      <Icon size={15} weight="fill" aria-hidden="true" />
      {messages.severity[severity]}
    </span>
  );
}
