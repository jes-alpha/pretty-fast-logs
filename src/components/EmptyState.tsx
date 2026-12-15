import { SAMPLE_LOGS } from '../samples.ts';

const FEATURES = [
  'JSON lines (pino, winston, zap, Serilog…)',
  'Spring Boot, Logback and Log4j, with stack traces',
  'HTTP requests with headers',
  'logfmt',
  'Nginx and Apache access logs',
  'Syslog (RFC 5424 and 3164)',
  'Any text with a timestamp and level',
];

export function EmptyState({ onSample }: { onSample: (text: string) => void }) {
  return (
    <div className="mx-auto flex max-w-xl flex-1 flex-col justify-center gap-5 p-8">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Make your logs readable</h2>
        <p className="mt-1 text-slate-600 dark:text-slate-400">
          Paste a log on the left or drop a file anywhere on it. Parsed entries appear here as you
          type, with levels, threads and loggers pulled out, JSON pretty-printed and stack traces
          kept together.
        </p>
      </div>
      <ul className="grid gap-1 text-sm text-slate-600 sm:grid-cols-2 dark:text-slate-400">
        {FEATURES.map((feature) => (
          <li key={feature} className="flex gap-2">
            <span className="text-sky-600 dark:text-sky-400">✓</span>
            {feature}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-slate-500">Try a sample:</span>
        {SAMPLE_LOGS.map((sample) => (
          <button
            key={sample.id}
            type="button"
            onClick={() => {
              onSample(sample.text);
            }}
            className="rounded-full border border-slate-300 px-3 py-0.5 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            {sample.label}
          </button>
        ))}
      </div>
      <p className="text-xs text-slate-500">
        Your logs never leave your browser. Parsing runs on your device and nothing is uploaded.
      </p>
    </div>
  );
}
