import { parseLog, type ParseOptions, type ParseResult } from '../parsing/index.ts';
import type { ParseRequest, ParseResponse } from './messages.ts';

interface Pending {
  resolve: (result: ParseResult) => void;
  reject: (error: Error) => void;
}

let worker: Worker | null = null;
let nextId = 0;
const pending = new Map<number, Pending>();

/**
 * Parses log text off the main thread. Where workers are unavailable (tests,
 * very old browsers) it parses synchronously instead, so callers never need to care.
 */
export function parseInBackground(text: string, options: ParseOptions = {}): Promise<ParseResult> {
  if (typeof Worker === 'undefined') {
    return Promise.resolve().then(() => parseLog(text, options));
  }

  const id = nextId++;
  const request: ParseRequest = { id, text, options };
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    getWorker().postMessage(request);
  });
}

function getWorker(): Worker {
  if (worker) return worker;

  worker = new Worker(new URL('./parser.worker.ts', import.meta.url), { type: 'module' });

  worker.onmessage = (event: MessageEvent<ParseResponse>) => {
    const response = event.data;
    const request = pending.get(response.id);
    if (!request) return;
    pending.delete(response.id);

    if (response.ok) {
      request.resolve(response.result);
    } else {
      request.reject(new Error(response.error));
    }
  };

  worker.onerror = (event) => {
    // A crashed worker fails every request in flight; the next call starts a fresh one.
    const error = new Error(event.message || 'The parser stopped unexpectedly.');
    for (const request of pending.values()) request.reject(error);
    pending.clear();
    worker?.terminate();
    worker = null;
  };

  return worker;
}
