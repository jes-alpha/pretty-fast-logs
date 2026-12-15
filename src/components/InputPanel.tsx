import { useDeferredValue, useMemo, useRef, useState, type DragEvent, type Ref } from 'react';
import { MAX_INPUT_BYTES } from '../config.ts';
import { formatBytes, readLogFile } from '../lib/input.ts';
import { SAMPLE_LOGS } from '../samples.ts';

/** Files bigger than this are parsed but not put in the textarea, which gets slow. */
const EDITABLE_FILE_BYTES = 1024 * 1024;

export interface LogSource {
  text: string;
  /** Set when the text came from a file. */
  file: { name: string; size: number } | null;
}

interface InputPanelProps {
  source: LogSource;
  onChange: (source: LogSource) => void;
  error: string | null;
  onHide: () => void;
  hideButtonRef?: Ref<HTMLButtonElement>;
}

const toolButton =
  'rounded-md border border-slate-300 px-2 py-0.5 text-xs hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800';

/** The raw log: type or paste into it, open or drop a file, or load a sample. */
export function InputPanel({
  source,
  onChange,
  error: parseError,
  onHide,
  hideButtonRef,
}: InputPanelProps) {
  const [inputError, setInputError] = useState<string | null>(null);
  // dragenter/dragleave also fire for every child element, so count them instead of toggling.
  const [dragDepth, setDragDepth] = useState(0);
  const dragging = dragDepth > 0;
  const fileInput = useRef<HTMLInputElement>(null);

  const error = inputError ?? parseError;
  const editable = !source.file || source.file.size <= EDITABLE_FILE_BYTES;
  const stats = useTextStats(source.text);

  function setText(text: string) {
    setInputError(null);
    onChange({ text, file: null });
  }

  async function loadFile(file: File | undefined) {
    if (!file) return;
    try {
      const text = await readLogFile(file);
      setInputError(null);
      onChange({ text, file: { name: file.name, size: file.size } });
    } catch (err) {
      setInputError(errorMessage(err));
    }
  }

  async function pasteFromClipboard() {
    try {
      setText(await navigator.clipboard.readText());
    } catch {
      setInputError(
        'The browser blocked clipboard access. Click the box and press Ctrl+V instead.',
      );
    }
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setDragDepth(0);
    void loadFile(event.dataTransfer.files[0]);
  }

  return (
    <section
      id="raw-log"
      aria-label="Raw log"
      className="flex min-h-0 flex-1 flex-col"
      onDragEnter={() => {
        setDragDepth((depth) => depth + 1);
      }}
      onDragOver={(event) => {
        event.preventDefault();
      }}
      onDragLeave={() => {
        setDragDepth((depth) => Math.max(0, depth - 1));
      }}
      onDrop={handleDrop}
    >
      <div className="space-y-2 border-b border-slate-200 px-4 py-2 dark:border-slate-800">
        <div className="flex items-center gap-2 text-sm">
          <h2 className="font-medium">Raw log</h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {stats.lines.toLocaleString()} lines, {stats.chars.toLocaleString()} chars
          </span>
          <button
            ref={hideButtonRef}
            type="button"
            aria-label="Hide raw log"
            aria-expanded={true}
            aria-controls="raw-log"
            onClick={onHide}
            className="ml-auto text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
          >
            Hide ←
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" className={toolButton} onClick={() => fileInput.current?.click()}>
            Open file…
          </button>
          <button type="button" className={toolButton} onClick={() => void pasteFromClipboard()}>
            Paste
          </button>
          <button
            type="button"
            className={toolButton}
            disabled={source.text === ''}
            onClick={() => {
              setText('');
            }}
          >
            Clear
          </button>
          <label className="ml-auto flex items-center gap-1 text-xs text-slate-500">
            Sample
            <select
              value=""
              onChange={(event) => {
                const sample = SAMPLE_LOGS.find((s) => s.id === event.target.value);
                if (sample) setText(sample.text);
              }}
              className="rounded-md border border-slate-300 bg-white px-1 py-0.5 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="">Choose…</option>
              {SAMPLE_LOGS.map((sample) => (
                <option key={sample.id} value={sample.id}>
                  {sample.label}
                </option>
              ))}
            </select>
          </label>
          <input
            ref={fileInput}
            type="file"
            accept=".log,.txt,.json,.jsonl,.ndjson,text/*"
            className="hidden"
            data-testid="file-input"
            onChange={(event) => {
              void loadFile(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="px-4 pt-2 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <div className="flex min-h-0 flex-1 flex-col p-3">
        <label htmlFor="log-input" className="sr-only">
          Log text
        </label>
        {editable ? (
          <textarea
            id="log-input"
            value={source.text}
            onChange={(event) => {
              setText(event.target.value);
            }}
            spellCheck={false}
            placeholder={
              dragging
                ? 'Drop the file to open it'
                : 'Paste log lines here, or drop a file.\n\nJSON lines, logfmt, Spring Boot, Logback, Log4j, Nginx/Apache access logs, syslog and plain text are detected automatically. Up to ' +
                  formatBytes(MAX_INPUT_BYTES) +
                  '.'
            }
            className={`min-h-48 flex-1 resize-none rounded-lg border bg-white p-3 font-mono text-[12px] leading-5 outline-none focus:ring-2 focus:ring-sky-500 dark:bg-slate-900 ${
              dragging
                ? 'border-sky-500 ring-2 ring-sky-500'
                : 'border-slate-300 dark:border-slate-700'
            }`}
          />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm dark:border-slate-700">
            <p className="font-medium break-all">{source.file?.name}</p>
            <p className="text-slate-500">
              {formatBytes(source.file?.size ?? 0)}. Too big to edit here, but it is fully parsed.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

function useTextStats(text: string) {
  const deferred = useDeferredValue(text);
  return useMemo(() => {
    if (deferred === '') return { lines: 0, chars: 0 };
    let lines = 1;
    for (let i = deferred.indexOf('\n'); i !== -1; i = deferred.indexOf('\n', i + 1)) lines++;
    if (deferred.endsWith('\n')) lines--;
    return { lines, chars: deferred.length };
  }, [deferred]);
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong reading that file.';
}
