import { useRef, useState, type DragEvent, type KeyboardEvent } from 'react';
import { MAX_INPUT_BYTES } from '../config.ts';
import { assertWithinLimit, byteLength, formatBytes, readLogFile } from '../lib/input.ts';
import { SAMPLE_LOGS } from '../samples.ts';

interface InputPanelProps {
  onSubmit: (text: string) => void;
  busy: boolean;
  error: string | null;
}

export function InputPanel({ onSubmit, busy, error: parseError }: InputPanelProps) {
  const [text, setText] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const error = inputError ?? parseError;

  function submit(value: string) {
    if (value.trim() === '') {
      setInputError('Paste some log text or choose a file first.');
      return;
    }
    try {
      assertWithinLimit(byteLength(value));
    } catch (err) {
      setInputError(errorMessage(err));
      return;
    }
    setInputError(null);
    onSubmit(value);
  }

  async function loadFile(file: File | undefined) {
    if (!file) return;
    try {
      // Large files go straight to the parser: putting megabytes into a textarea is slow.
      submit(await readLogFile(file));
    } catch (err) {
      setInputError(errorMessage(err));
    }
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    void loadFile(event.dataTransfer.files[0]);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      submit(text);
    }
  }

  return (
    <section
      className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 p-4 sm:p-8"
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => {
        setDragging(false);
      }}
      onDrop={handleDrop}
    >
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Make your logs readable</h2>
        <p className="mt-1 text-slate-600 dark:text-slate-400">
          Paste a log, drop a file or try a sample. JSON lines, logfmt, Nginx/Apache access logs,
          syslog and plain text are detected automatically.
        </p>
      </div>

      <label htmlFor="log-input" className="sr-only">
        Log text
      </label>
      <textarea
        id="log-input"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
        }}
        onKeyDown={handleKeyDown}
        spellCheck={false}
        placeholder={
          dragging
            ? 'Drop the file to open it'
            : 'Paste log lines here, or drag a file onto the page'
        }
        className={`min-h-64 flex-1 resize-none rounded-lg border bg-white p-3 font-mono text-[13px] outline-none focus:ring-2 focus:ring-sky-500 dark:bg-slate-900 ${
          dragging ? 'border-sky-500 ring-2 ring-sky-500' : 'border-slate-300 dark:border-slate-700'
        }`}
      />

      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            submit(text);
          }}
          disabled={busy}
          className="rounded-md bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-500 disabled:opacity-60"
        >
          {busy ? 'Formatting…' : 'Format'}
        </button>
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          disabled={busy}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          Open file…
        </button>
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
        <span className="text-xs text-slate-500">
          Up to {formatBytes(MAX_INPUT_BYTES)} · Ctrl+Enter to format
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-slate-500">Try a sample:</span>
        {SAMPLE_LOGS.map((sample) => (
          <button
            key={sample.id}
            type="button"
            disabled={busy}
            onClick={() => {
              setText(sample.text);
              submit(sample.text);
            }}
            className="rounded-full border border-slate-300 px-3 py-0.5 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            {sample.label}
          </button>
        ))}
      </div>

      <p className="text-xs text-slate-500">
        Your logs never leave your browser. Parsing runs on your device and nothing is uploaded.
      </p>
    </section>
  );
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong reading that input.';
}
