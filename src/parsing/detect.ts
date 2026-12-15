import { parseAccessLine } from './access.ts';
import { parseJsonLine } from './json.ts';
import { parseLogfmtLine } from './logfmt.ts';
import { parseSyslogLine } from './syslog.ts';
import type { LogFormat, ParsedLine } from './types.ts';

type StructuredFormat = Exclude<LogFormat, 'plain'>;

export const STRUCTURED_PARSERS: Readonly<
  Record<StructuredFormat, (line: string) => ParsedLine | null>
> = {
  json: parseJsonLine,
  logfmt: parseLogfmtLine,
  access: parseAccessLine,
  syslog: parseSyslogLine,
};

const SAMPLE_SIZE = 200;
// The share of sampled lines a structured parser must understand to be chosen.
const MIN_MATCH_RATIO = 0.6;

/** Guesses the format from the first non-blank lines. */
export function detectFormat(lines: readonly string[]): LogFormat {
  const sample: string[] = [];
  for (const line of lines) {
    if (line.trim() !== '') sample.push(line);
    if (sample.length === SAMPLE_SIZE) break;
  }
  if (sample.length === 0) return 'plain';

  let best: LogFormat = 'plain';
  let bestRatio = 0;

  for (const [format, parse] of Object.entries(STRUCTURED_PARSERS) as [
    StructuredFormat,
    (line: string) => ParsedLine | null,
  ][]) {
    const matches = sample.filter((line) => parse(line) !== null).length;
    const ratio = matches / sample.length;
    if (ratio >= MIN_MATCH_RATIO && ratio > bestRatio) {
      best = format;
      bestRatio = ratio;
    }
  }

  return best;
}
