import { useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileJson,
  RotateCcw,
  Upload,
} from 'lucide-react';
import type { SprintState } from '../types/sprint';
import { generateMarkdownReport, triggerFileDownload } from '../utils/report';
import { computeSprintStats, formatMinutesAsHours, hydrateSprintState } from '../utils/storage';

interface SettingsViewProps {
  state: SprintState;
  onImportState: (next: SprintState) => void;
  onResetAll: () => void;
}

export function SettingsView({
  state,
  onImportState,
  onResetAll,
}: SettingsViewProps) {
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stats = useMemo(() => computeSprintStats(state), [state]);
  const markdown = useMemo(() => generateMarkdownReport(state), [state]);

  const handleDownloadMarkdown = () => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      markdown,
      `ipmc-21-day-sprint-report-${dateStamp}.md`,
      'text/markdown;charset=utf-8'
    );
    setFeedback({ kind: 'success', text: 'Markdown progress report downloaded.' });
  };

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setFeedback({ kind: 'success', text: 'Markdown report copied to clipboard.' });
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Clipboard access was blocked by the browser. Use Download Markdown instead.',
      });
    }
  };

  const handleExportJson = () => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      JSON.stringify(state, null, 2),
      `ipmc-sprint-backup-${dateStamp}.json`,
      'application/json;charset=utf-8'
    );
    setFeedback({ kind: 'success', text: 'JSON backup exported.' });
  };

  const handleImportFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const hydrated = hydrateSprintState(parsed);
        onImportState(hydrated);
        setFeedback({ kind: 'success', text: 'Backup imported and saved locally.' });
      } catch {
        setFeedback({
          kind: 'error',
          text: 'Could not read that JSON file. Select a valid iPMC sprint backup.',
        });
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleConfirmReset = () => {
    onResetAll();
    setConfirmResetOpen(false);
    setFeedback({ kind: 'success', text: 'All sprint progress has been reset.' });
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-[#64748B]">
          Browser-local persistence · Markdown report & JSON backup
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A]">
          Export & Settings
        </h1>
      </div>

      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className={`flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-sm ${
            feedback.kind === 'success'
              ? 'border-[#15803D]/25 bg-[#F0FDF4] text-[#14532D]'
              : 'border-[#B91C1C]/25 bg-[#FEF2F2] text-[#7F1D1D]'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-medium hover:underline whitespace-nowrap shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Report Export */}
      <section className="rounded-xl border border-[#E4E7EC] bg-white p-6 space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#E4E7EC] pb-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              Sprint progress report (Markdown)
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B] tabular-nums">
              Includes {stats.completedDays}/21 deliverables · {stats.completedTasks}/{stats.totalTasks} tasks · {formatMinutesAsHours(stats.loggedMinutesTotal)} logged · {stats.notesCount} days with notes
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="inline-flex items-center gap-2 rounded-lg border border-[#CFD5DF] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8F9FB] whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#15803D]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#475569]" />
                  Copy Markdown
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] px-4 py-2 text-xs font-medium text-white hover:bg-[#162D4B] whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Download .md
            </button>
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-[#475569] mb-2">Preview</p>
          <pre className="max-h-72 overflow-auto rounded-lg border border-[#E4E7EC] bg-[#F8F9FB] p-4 font-mono text-xs leading-relaxed text-[#0F172A] whitespace-pre-wrap">
            {markdown}
          </pre>
        </div>
      </section>

      {/* JSON Backup & Restore */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[#E4E7EC] bg-white p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              Permanent backup (JSON)
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              Because progress is saved in your browser&apos;s local storage, keep a JSON backup if you switch devices or clear site data.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-2 rounded-lg border border-[#CFD5DF] bg-white px-4 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8F9FB] whitespace-nowrap"
            >
              <FileJson className="h-4 w-4 text-[#475569]" />
              Export backup JSON
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              aria-label="Import sprint backup JSON file"
              onChange={(e) => handleImportFile(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-[#CFD5DF] bg-white px-4 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8F9FB] whitespace-nowrap"
            >
              <Upload className="h-4 w-4 text-[#475569]" />
              Import backup JSON
            </button>
          </div>
        </div>

        {/* Reset progress (confirmation-guarded) */}
        <div className="rounded-xl border border-[#E4E7EC] bg-white p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              Reset sprint progress
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              Clears all checked tasks, deliverable statuses, logged hours, engineering notes, and checklist selections in this browser.
            </p>
          </div>

          {!confirmResetOpen ? (
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#B91C1C]/35 bg-white px-4 py-2 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              Reset progress
            </button>
          ) : (
            <div className="rounded-lg border border-[#B91C1C]/30 bg-[#FEF2F2] p-4 space-y-3">
              <p className="text-xs font-medium text-[#7F1D1D]">
                Are you sure? Export a Markdown report or JSON backup first if you want to keep a copy.
              </p>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="rounded-lg bg-[#B91C1C] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#991B1B] whitespace-nowrap"
                >
                  Yes, reset everything
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(false)}
                  className="rounded-lg border border-[#CFD5DF] bg-white px-3.5 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F8F9FB] whitespace-nowrap"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* GitHub Pages Deployment reference */}
      <section className="rounded-xl border border-[#E4E7EC] bg-[#F1F4F8] p-6 space-y-2.5">
        <h2 className="font-display text-base font-semibold text-[#0F172A]">
          GitHub Pages CI/CD workflow included
        </h2>
        <p className="text-sm leading-relaxed text-[#475569]">
          This workspace includes <code className="font-mono text-xs text-[#0F172A] bg-white px-1.5 py-0.5 rounded border border-[#E4E7EC]">.github/workflows/deploy.yml</code> to type-check, build with the repository&apos;s base path, add an SPA <code className="font-mono text-xs text-[#0F172A] bg-white px-1.5 py-0.5 rounded border border-[#E4E7EC]">404.html</code> fallback, and deploy <code className="font-mono text-xs text-[#0F172A] bg-white px-1.5 py-0.5 rounded border border-[#E4E7EC]">dist/</code> to GitHub Pages on every push to <code className="font-mono text-xs text-[#0F172A] bg-white px-1.5 py-0.5 rounded border border-[#E4E7EC]">main</code>.
        </p>
        <p className="text-xs text-[#64748B]">
          After pushing the repository to GitHub, open Settings → Pages → Build and deployment and select Source: GitHub Actions.
        </p>
      </section>
    </div>
  );
}
