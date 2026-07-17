import { ArrowRight, FolderOpen, MagnifyingGlass, Wrench } from '@phosphor-icons/react';
import { useI18n } from '../i18n';

export function HowItWorks() {
  const { messages } = useI18n();
  const steps = [
    [FolderOpen, messages.how.selectTitle, messages.how.selectBody],
    [MagnifyingGlass, messages.how.scanTitle, messages.how.scanBody],
    [Wrench, messages.how.fixTitle, messages.how.fixBody],
  ] as const;

  return (
    <section className="how-section" aria-labelledby="how-title">
      <div className="how-section__heading">
        <h2 id="how-title">{messages.how.heading}</h2>
        <p>{messages.how.description}</p>
      </div>
      <ol className="process-list">
        {steps.map(([Icon, title, body], index) => (
          <li key={title}>
            <span className="process-list__icon" aria-hidden="true">
              <Icon size={22} weight="duotone" />
            </span>
            <div>
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
            {index < steps.length - 1 ? (
              <ArrowRight className="process-list__arrow" size={18} aria-hidden="true" />
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
