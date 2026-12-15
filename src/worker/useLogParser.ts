import { useCallback, useRef, useState } from 'react';
import type { ParseOptions, ParseResult } from '../parsing/index.ts';
import { parseInBackground } from './parserClient.ts';

export interface ParserState {
  /** The latest finished result. Kept while a newer parse runs, so the view doesn't flicker. */
  result: ParseResult | null;
  parsing: boolean;
  error: string | null;
}

const INITIAL_STATE: ParserState = { result: null, parsing: false, error: null };

/** React state around the background parser. Only the latest request wins. */
export function useLogParser() {
  const [state, setState] = useState<ParserState>(INITIAL_STATE);
  const latestRequest = useRef(0);

  const parse = useCallback((text: string, options?: ParseOptions) => {
    const request = ++latestRequest.current;
    setState((current) => ({ ...current, parsing: true }));

    parseInBackground(text, options).then(
      (result) => {
        if (request === latestRequest.current) setState({ result, parsing: false, error: null });
      },
      (error: unknown) => {
        if (request === latestRequest.current) {
          const message = error instanceof Error ? error.message : 'Could not parse this log.';
          setState({ result: null, parsing: false, error: message });
        }
      },
    );
  }, []);

  const reset = useCallback(() => {
    latestRequest.current++;
    setState(INITIAL_STATE);
  }, []);

  return { state, parse, reset };
}
