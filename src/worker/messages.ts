import type { ParseOptions, ParseResult } from '../parsing/index.ts';

export interface ParseRequest {
  id: number;
  text: string;
  options: ParseOptions;
}

export type ParseResponse =
  { id: number; ok: true; result: ParseResult } | { id: number; ok: false; error: string };
