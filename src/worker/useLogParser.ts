import { useCallback, useRef, useState } from 'react';
import type { ParseOptions, ParseResult } from '../parsing/index.ts';
import { parseInBackground } from './parserClient.ts';

export type ParserState =
  | { status: 'idle' }
  | { status: 'parsing' }
  | { status: 'done'; result: ParseResult }
  | { status: 'error'; message: string };

/** React state around the background parser. Only the latest request wins. */
export function useLogParser() {
  const [state, setState] = useState<ParserState>({ status: 'idle' });
  const latestRequest = useRef(0);

  const parse = useCallback((text: string, options?: ParseOptions) => {
    const request = ++latestRequest.current;
    setState({ status: 'parsing' });

    parseInBackground(text, options).then(
      (result) => {
        if (request === latestRequest.current) setState({ status: 'done', result });
      },
      (error: unknown) => {
        if (request === latestRequest.current) {
          const message = error instanceof Error ? error.message : 'Could not parse this log.';
          setState({ status: 'error', message });
        }
      },
    );
  }, []);

  const reset = useCallback(() => {
    latestRequest.current++;
    setState({ status: 'idle' });
  }, []);

  return { state, parse, reset };
}
