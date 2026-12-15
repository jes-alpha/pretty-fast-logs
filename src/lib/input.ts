import { MAX_INPUT_BYTES } from '../config.ts';

export class InputTooLargeError extends Error {
  constructor(bytes: number) {
    super(`That's ${formatBytes(bytes)}. The limit is ${formatBytes(MAX_INPUT_BYTES)}.`);
    this.name = 'InputTooLargeError';
  }
}

export function byteLength(text: string): number {
  return new Blob([text]).size;
}

export function assertWithinLimit(bytes: number): void {
  if (bytes > MAX_INPUT_BYTES) throw new InputTooLargeError(bytes);
}

/** Reads a dropped or chosen file as text, refusing anything over the size limit. */
export async function readLogFile(file: File): Promise<string> {
  assertWithinLimit(file.size);
  return file.text();
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
