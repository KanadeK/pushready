import { Browser, Database, LockKey, WifiSlash, X } from '@phosphor-icons/react';
import { useEffect, useRef } from 'react';
import { useI18n } from '../i18n';

interface PrivacyDialogProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

export function PrivacyDialog({ open, onClose }: PrivacyDialogProps) {
  const { messages } = useI18n();
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;

      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      const first = focusable[0];
      const last = focusable.at(-1);
      if (!first || !last) {
        event.preventDefault();
        return;
      }

      const active = document.activeElement;
      if (event.shiftKey && (active === first || !dialogRef.current.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previous?.focus();
    };
  }, [onClose, open]);

  if (!open) return null;

  const details = [
    [LockKey, messages.privacy.localTitle, messages.privacy.localBody],
    [Database, messages.privacy.storageTitle, messages.privacy.storageBody],
    [WifiSlash, messages.privacy.networkTitle, messages.privacy.networkBody],
    [Browser, messages.privacy.boundaryTitle, messages.privacy.boundaryBody],
  ] as const;

  return (
    <div
      className="dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={dialogRef}
        className="privacy-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="privacy-title"
        aria-describedby="privacy-description"
      >
        <button
          ref={closeRef}
          className="icon-button privacy-dialog__close"
          type="button"
          onClick={onClose}
          aria-label={messages.common.close}
        >
          <X size={19} weight="bold" aria-hidden="true" />
        </button>
        <div className="privacy-dialog__heading">
          <span aria-hidden="true">
            <LockKey size={25} weight="fill" />
          </span>
          <h2 id="privacy-title">{messages.privacy.heading}</h2>
          <p id="privacy-description">{messages.privacy.intro}</p>
        </div>
        <div className="privacy-dialog__details">
          {details.map(([Icon, title, body]) => (
            <article key={title}>
              <Icon size={20} weight="duotone" aria-hidden="true" />
              <div>
                <h3>{title}</h3>
                <p>{body}</p>
              </div>
            </article>
          ))}
        </div>
        <button className="button button--primary" type="button" onClick={onClose}>
          {messages.privacy.dismiss}
        </button>
      </section>
    </div>
  );
}
