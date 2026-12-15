export type MessagePart =
  { kind: 'text'; text: string } | { kind: 'json'; value: object; raw: string };

/**
 * Splits a log message into text and the JSON objects or arrays embedded in it,
 * e.g. `Loaded user: {"id": 7}`. Anything that isn't valid JSON stays text, so
 * `[ROLE_USER]` or `[traceId=abc]` are left alone.
 */
export function splitEmbeddedJson(text: string): MessagePart[] {
  const parts: MessagePart[] = [];
  let textStart = 0;
  let index = 0;

  while (index < text.length) {
    const char = text[index];
    if (char !== '{' && char !== '[') {
      index++;
      continue;
    }

    const end = findClosingBracket(text, index);
    const candidate = end === -1 ? null : parseJsonValue(text.slice(index, end + 1));
    if (end === -1 || candidate === null) {
      index++;
      continue;
    }

    if (index > textStart) parts.push({ kind: 'text', text: text.slice(textStart, index) });
    parts.push({ kind: 'json', value: candidate, raw: text.slice(index, end + 1) });
    index = end + 1;
    textStart = index;
  }

  if (textStart < text.length) parts.push({ kind: 'text', text: text.slice(textStart) });
  return parts;
}

export function hasEmbeddedJson(text: string): boolean {
  return splitEmbeddedJson(text).some((part) => part.kind === 'json');
}

/** Index of the bracket that closes the one at `start`, skipping brackets inside strings. */
function findClosingBracket(text: string, start: number): number {
  let depth = 0;
  let inString = false;

  for (let i = start; i < text.length; i++) {
    const char = text[i];
    if (inString) {
      if (char === '\\') i++;
      else if (char === '"') inString = false;
    } else if (char === '"') {
      inString = true;
    } else if (char === '{' || char === '[') {
      depth++;
    } else if (char === '}' || char === ']') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/** Objects with at least one key, or arrays holding objects/arrays. Trivial values are noise. */
function parseJsonValue(raw: string): object | null {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (Array.isArray(value)) {
    return value.some((item) => typeof item === 'object' && item !== null) ? value : null;
  }
  if (typeof value === 'object' && value !== null && Object.keys(value).length > 0) {
    return value;
  }
  return null;
}
