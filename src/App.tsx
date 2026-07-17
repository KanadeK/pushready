import { Info, WarningCircle } from '@phosphor-icons/react';
import { useState } from 'react';
import { FolderDropzone } from './components/FolderDropzone';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { HowItWorks } from './components/HowItWorks';
import { PrivacyDialog } from './components/PrivacyDialog';
import { ScanProgressPanel } from './components/ScanProgressPanel';
import { TopNav } from './components/TopNav';
import { ResultsSection } from './components/results';
import { useScanController } from './hooks/useScanController';
import { useThemePreference } from './hooks/usePreferences';
import { useI18n } from './i18n';
import type { BrowserImportFailure } from './utils/browserFiles';

export default function App() {
  const { messages } = useI18n();
  const { theme, setTheme } = useThemePreference();
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [inputError, setInputError] = useState<string | null>(null);
  const [importFailures, setImportFailures] = useState<readonly BrowserImportFailure[]>([]);
  const scanner = useScanController();
  const errorMessage = inputError || (scanner.error ? messages.errors.generic : null);

  return (
    <div className="app" data-testid="app-root" id="top">
      <a className="skip-link" href="#main-content">
        {messages.navigation.skipToContent}
      </a>
      <TopNav theme={theme} onThemeChange={setTheme} onOpenPrivacy={() => setPrivacyOpen(true)} />
      <main id="main-content">
        <Hero onOpenPrivacy={() => setPrivacyOpen(true)}>
          {scanner.phase === 'scanning' ? (
            <ScanProgressPanel progress={scanner.progress} onCancel={scanner.cancel} />
          ) : (
            <FolderDropzone
              onProject={(project) => {
                setInputError(null);
                setImportFailures(project.failures);
                void scanner.scanBrowserProject(project);
              }}
              onDemo={() => {
                setInputError(null);
                setImportFailures([]);
                void scanner.scanDemo();
              }}
              onError={setInputError}
            />
          )}
        </Hero>

        {errorMessage ? (
          <div className="page-error" role="alert">
            <WarningCircle size={19} weight="fill" aria-hidden="true" />
            <p>{errorMessage}</p>
          </div>
        ) : null}

        {scanner.phase === 'cancelled' ? (
          <div className="page-notice" role="status" aria-live="polite">
            <Info size={18} weight="fill" aria-hidden="true" />
            <p>{messages.scan.cancelled}</p>
          </div>
        ) : null}

        {importFailures.length > 0 ? (
          <div className="page-notice page-notice--warning" role="status" aria-live="polite">
            <WarningCircle size={18} weight="fill" aria-hidden="true" />
            <p>
              {importFailures.length} {messages.errors.entryReadFailures}
            </p>
          </div>
        ) : null}

        {scanner.report ? (
          <ResultsSection
            report={scanner.report}
            importFailures={importFailures}
            onReset={() => {
              setInputError(null);
              setImportFailures([]);
              scanner.reset();
            }}
            onExportMarkdown={scanner.downloadMarkdown}
            onExportJson={scanner.downloadJson}
          />
        ) : null}

        <HowItWorks />
      </main>
      <Footer />
      <PrivacyDialog open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </div>
  );
}
