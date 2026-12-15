import { parseLog, type ParseOptions, type ParseResult } from '../parsing/index.ts';
import type { ParseRequest, ParseResponse } from './messages.ts';

interface Pending {
  request: ParseRequest;
  resolve: (result: ParseResult) => void;
  reject: (error: Error) => void;
}

let worker: Worker | null = null;
// Set once the worker has failed to load or crashed. From then on we parse on the main thread.
let workerUnavailable = typeof Worker === 'undefined';
let nextId = 0;
const pending = new Map<number, Pending>();

/**
 * Parses log text off the main thread. If workers are missing (tests, old browsers) or the
 * worker can't load or crashes (for example the page outlived the dev server that served it),
 * it parses on the main thread instead, so a parse never fails just because of the worker.
 */
export function parseInBackground(text: string, options: ParseOptions = {}): Promise<ParseResult> {
  if (workerUnavailable) return parseOnMainThread(text, options);

  const request: ParseRequest = { id: nextId++, text, options };
  return new Promise((resolve, reject) => {
    pending.set(request.id, { request, resolve, reject });
    try {
      getWorker().postMessage(request);
    } catch (error) {
      handleWorkerFailure(error);
    }
  });
}

function parseOnMainThread(text: string, options: ParseOptions): Promise<ParseResult> {
  // Deferred so callers see the same asynchronous behaviour as with the worker.
  return Promise.resolve().then(() => parseLog(text, options));
}

function getWorker(): Worker {
  if (worker) return worker;

  worker = new Worker(new URL('./parser.worker.ts', import.meta.url), { type: 'module' });

  worker.onmessage = (event: MessageEvent<ParseResponse>) => {
    const response = event.data;
    const entry = pending.get(response.id);
    if (!entry) return;
    pending.delete(response.id);

    if (response.ok) {
      entry.resolve(response.result);
    } else {
      // The parser itself threw: that's a real error, not a worker problem.
      entry.reject(new Error(response.error));
    }
  };

  worker.onerror = (event) => {
    event.preventDefault();
    handleWorkerFailure(event.message);
  };
  worker.onmessageerror = () => {
    handleWorkerFailure('A message from the parser could not be read.');
  };

  return worker;
}

/** Retires the worker and finishes every request in flight on the main thread. */
function handleWorkerFailure(reason: unknown): void {
  console.warn('Log parser worker unavailable, parsing on the main thread instead.', reason);
  workerUnavailable = true;
  worker?.terminate();
  worker = null;

  const inFlight = [...pending.values()];
  pending.clear();
  for (const { request, resolve, reject } of inFlight) {
    parseOnMainThread(request.text, request.options).then(resolve, (error: unknown) => {
      reject(error instanceof Error ? error : new Error(String(error)));
    });
  }
}

/** Test hook: forget any worker state so each test starts fresh. */
export function resetParserClientForTests(): void {
  worker?.terminate();
  worker = null;
  workerUnavailable = typeof Worker === 'undefined';
  pending.clear();
}
