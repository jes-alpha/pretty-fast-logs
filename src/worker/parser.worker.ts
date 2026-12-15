import { parseLog } from '../parsing/index.ts';
import type { ParseRequest, ParseResponse } from './messages.ts';

self.onmessage = (event: MessageEvent<ParseRequest>) => {
  const { id, text, options } = event.data;
  let response: ParseResponse;
  try {
    response = { id, ok: true, result: parseLog(text, options) };
  } catch (error) {
    response = { id, ok: false, error: error instanceof Error ? error.message : String(error) };
  }
  self.postMessage(response);
};
