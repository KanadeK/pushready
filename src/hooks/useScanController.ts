import { useCallback, useRef, useState } from 'react';
import {
  exportReportAsJson,
  exportReportAsMarkdown,
  scanDemoProject,
  scanProject,
  type ScanProgress,
  type ScanReport,
} from '../core';
import type { BrowserProject } from '../utils/browserFiles';

export type ScanControllerPhase = 'idle' | 'scanning' | 'complete' | 'cancelled' | 'error';

const emptyProgress: ScanProgress = {
  phase: 'preparing',
  completedFiles: 0,
  totalFiles: 0,
  percentage: 0,
};

function downloadText(content: string, mimeType: string, filename: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.hidden = true;
  try {
    document.body.append(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}

export function useScanController() {
  const [phase, setPhase] = useState<ScanControllerPhase>('idle');
  const [progress, setProgress] = useState<ScanProgress>(emptyProgress);
  const [report, setReport] = useState<ScanReport | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const runIdRef = useRef(0);

  const runScan = useCallback(
    async (
      totalFiles: number,
      scan: (
        signal: AbortSignal,
        onProgress: (nextProgress: ScanProgress) => void,
      ) => Promise<ScanReport>,
    ) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      const runId = runIdRef.current + 1;
      abortRef.current = controller;
      runIdRef.current = runId;
      setPhase('scanning');
      setReport(null);
      setError(null);
      setProgress({ ...emptyProgress, totalFiles });

      try {
        const nextReport = await scan(controller.signal, (nextProgress) => {
          if (runIdRef.current === runId) setProgress(nextProgress);
        });
        if (runIdRef.current !== runId) return;
        if (nextReport.metadata.cancelled) {
          setReport(null);
          setPhase('cancelled');
          setProgress((current) => ({ ...current, phase: 'cancelled' }));
          return;
        }
        setReport(nextReport);
        setPhase('complete');
        setProgress({
          phase: 'complete',
          completedFiles: nextReport.stats.processedFiles,
          totalFiles: nextReport.stats.totalFiles,
          percentage: 100,
        });
      } catch (cause) {
        if (runIdRef.current !== runId) return;
        if (controller.signal.aborted) {
          setPhase('cancelled');
          setProgress((current) => ({ ...current, phase: 'cancelled' }));
          return;
        }
        setError(cause instanceof Error ? cause : new Error('Scan failed'));
        setPhase('error');
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
      }
    },
    [],
  );

  const scanBrowserProject = useCallback(
    (project: BrowserProject) =>
      runScan(project.files.length, (signal, onProgress) =>
        scanProject(project.files, {
          projectName: project.projectName,
          signal,
          onProgress,
        }),
      ),
    [runScan],
  );

  const scanDemo = useCallback(
    () => runScan(0, (signal, onProgress) => scanDemoProject({ signal, onProgress })),
    [runScan],
  );

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    setPhase('cancelled');
    setProgress((current) => ({ ...current, phase: 'cancelled' }));
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    runIdRef.current += 1;
    setPhase('idle');
    setProgress(emptyProgress);
    setReport(null);
    setError(null);
  }, []);

  const downloadMarkdown = useCallback(() => {
    if (!report) return;
    downloadText(
      exportReportAsMarkdown(report),
      'text/markdown;charset=utf-8',
      'pushready-report.md',
    );
  }, [report]);

  const downloadJson = useCallback(() => {
    if (!report) return;
    downloadText(
      exportReportAsJson(report),
      'application/json;charset=utf-8',
      'pushready-report.json',
    );
  }, [report]);

  return {
    phase,
    progress,
    report,
    error,
    scanBrowserProject,
    scanDemo,
    cancel,
    reset,
    downloadMarkdown,
    downloadJson,
  };
}
