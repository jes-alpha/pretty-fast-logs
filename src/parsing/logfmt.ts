import { normalizeLevel } from './levels.ts';
import type { ParsedLine } from './types.ts';

interface Token {
  key: string;
  value: string;
  /** A key written without `=value`, which logfmt treats as a boolean flag. */
  bare: boolean;
}

const TIMESTAMP_KEYS = new Set(['time', 'ts', 'timestamp', 't']);
const LEVEL_KEYS = new Set(['level', 'lvl', 'severity']);
const MESSAGE_KEYS = new Set(['msg', 'message']);

/** Splits a logfmt line into key/value pairs. Bare keys become `"true"`. */
export function tokenizeLogfmt(line: string): [string, string][] {
  return tokenize(line).map(({ key, value }) => [key, value]);
}

/** Parses a logfmt line such as `level=info msg="user signed in" user=42`. */
export function parseLogfmtLine(line: string): ParsedLine | null {
  const tokens = tokenize(line);
  const pairs = tokens.filter((token) => !token.bare);

  // Prose like "Setting x=1 because..." contains an equals sign but isn't logfmt.
  // Require a couple of real pairs, and that they outnumber stray words.
  if (pairs.length < 2 || tokens.length - pairs.length > pairs.length / 2) {
    return null;
  }

  let timestamp: string | null = null;
  let level: ParsedLine['level'] = null;
  let message = '';
  const fields: Record<string, string> = {};

  for (const { key, value } of tokens) {
    const lowerKey = key.toLowerCase();
    if (timestamp === null && TIMESTAMP_KEYS.has(lowerKey)) {
      timestamp = value;
    } else if (level === null && LEVEL_KEYS.has(lowerKey) && normalizeLevel(value)) {
      level = normalizeLevel(value);
    } else if (message === '' && MESSAGE_KEYS.has(lowerKey)) {
      message = value;
    } else {
      fields[key] = value;
    }
  }

  return { timestamp, level, message, fields };
}

function tokenize(line: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < line.length) {
    while (line[i] === ' ' || line[i] === '\t') i++;
    if (i >= line.length) break;

    const keyStart = i;
    while (i < line.length && line[i] !== '=' && line[i] !== ' ' && line[i] !== '\t') i++;
    const key = line.slice(keyStart, i);

    if (line[i] !== '=') {
      tokens.push({ key, value: 'true', bare: true });
      continue;
    }
    i++; // skip "="

    if (line[i] === '"') {
      const [value, end] = readQuoted(line, i + 1);
      tokens.push({ key, value, bare: false });
      i = end;
    } else {
      const valueStart = i;
      while (i < line.length && line[i] !== ' ' && line[i] !== '\t') i++;
      tokens.push({ key, value: line.slice(valueStart, i), bare: false });
    }
  }

  return tokens.filter((token) => token.key !== '');
}

/** Reads a quoted value starting just after the opening quote. Returns the value and the index after it. */
function readQuoted(line: string, start: number): [string, number] {
  let value = '';
  let i = start;
  while (i < line.length && line[i] !== '"') {
    if (line[i] === '\\' && i + 1 < line.length) i++;
    value += line.charAt(i);
    i++;
  }
  return [value, i + 1];
}
