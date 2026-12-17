/**
 * A forgiving JSON reader for log lines that are almost JSON: a lost quote, a trailing comma,
 * single quotes, bare keys, a line cut off mid-way. It never guesses silently: every repair it
 * makes is listed in `changes`, so the UI can show exactly what was changed.
 *
 * It only accepts an object with at least one key. Anything that needs more guessing than the
 * repairs below (a missing colon, prose in braces) is left alone and returns null.
 */

export interface JsonRepair {
  value: Record<string, unknown>;
  /** The repaired JSON, compact. */
  text: string;
  /** Plain-English list of what was changed, empty when the input was already valid. */
  changes: string[];
}

/** Lines longer than this aren't worth repairing character by character. */
const MAX_REPAIR_LENGTH = 200_000;
// Deeper than this is not a log line; stop before the call stack runs out.
const MAX_DEPTH = 200;

const IDENTIFIER = /[A-Za-z_$@][\w$@.-]*/y;
const NUMBER = /-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/y;
const STRICT_NUMBER = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/;
const PYTHON_LITERALS: Readonly<Record<string, unknown>> = { True: true, False: false, None: null };
const JSON_LITERALS: Readonly<Record<string, unknown>> = { true: true, false: false, null: null };
// Lines can end in a stray "}" or "," after the real object: those are safe to drop.
const SAFE_TRAILING_TEXT = /^[\s}\],]*$/;

class Unrepairable extends Error {}

interface Notes {
  openingKeyQuotes: string[];
  closingKeyQuotes: string[];
  bareKeys: string[];
  bareValues: string[];
  singleQuoted: number;
  pythonLiterals: number;
  missingCommas: number;
  trailingCommas: number;
  numbers: number;
  duplicateKeys: string[];
  trailingBackslash: boolean;
  controlCharacters: number;
  badEscapes: number;
  unterminatedString: boolean;
  droppedField: string | null;
  missingBraces: number;
  missingBrackets: number;
  extraText: string;
}

export function repairJson(input: string): JsonRepair | null {
  const source = input.trim();
  const result = readRepair(source);
  if (!result) return null;

  const rest = source.slice(result.length);
  if (!SAFE_TRAILING_TEXT.test(rest)) return null;
  result.notes.extraText = rest.trim();
  return toRepair(result.value, result.notes);
}

/**
 * Repairs the JSON object at the start of `text` (which must start with "{") and ignores
 * whatever follows it, for JSON inside a longer message. `length` is how much text it used.
 */
export function repairJsonPrefix(text: string): { repair: JsonRepair; length: number } | null {
  const result = readRepair(text);
  return result && { repair: toRepair(result.value, result.notes), length: result.length };
}

function readRepair(
  source: string,
): { value: Record<string, unknown>; notes: Notes; length: number } | null {
  if (!source.startsWith('{') || source.length > MAX_REPAIR_LENGTH) return null;

  const reader = new Reader(source);
  let value: unknown;
  try {
    value = reader.readValue();
  } catch {
    // Unrepairable, or anything unexpected: no fix is always a safe answer.
    return null;
  }
  return isNonEmptyObject(value) ? { value, notes: reader.notes, length: reader.index } : null;
}

function toRepair(value: Record<string, unknown>, notes: Notes): JsonRepair {
  return { value, text: JSON.stringify(value), changes: describe(notes) };
}

class Reader {
  index = 0;
  private depth = 0;
  readonly notes: Notes = {
    openingKeyQuotes: [],
    closingKeyQuotes: [],
    bareKeys: [],
    bareValues: [],
    singleQuoted: 0,
    pythonLiterals: 0,
    missingCommas: 0,
    trailingCommas: 0,
    numbers: 0,
    duplicateKeys: [],
    trailingBackslash: false,
    controlCharacters: 0,
    badEscapes: 0,
    unterminatedString: false,
    droppedField: null,
    missingBraces: 0,
    missingBrackets: 0,
    extraText: '',
  };

  constructor(private readonly text: string) {}

  readValue(): unknown {
    this.skipSpace();
    const char = this.text[this.index];
    if (char === '{' || char === '[') {
      if (++this.depth > MAX_DEPTH) throw new Unrepairable();
      const value = char === '{' ? this.readObject() : this.readArray();
      this.depth--;
      return value;
    }
    if (char === '"' || char === "'") return this.readString();

    const number = this.match(NUMBER);
    if (number !== null) {
      const value = Number(number);
      // Long ids would come back rounded (12345678901234567890 → …7000): refuse, don't change data.
      if (Number.isInteger(value) && !Number.isSafeInteger(value)) throw new Unrepairable();
      if (!STRICT_NUMBER.test(number)) this.notes.numbers++;
      return value;
    }

    const word = this.match(IDENTIFIER);
    if (word === null) throw new Unrepairable();
    if (Object.hasOwn(JSON_LITERALS, word)) return JSON_LITERALS[word];
    if (Object.hasOwn(PYTHON_LITERALS, word)) {
      this.notes.pythonLiterals++;
      return PYTHON_LITERALS[word];
    }
    this.notes.bareValues.push(word);
    return word;
  }

  private readObject(): Record<string, unknown> {
    this.index++; // "{"
    const object: Record<string, unknown> = {};

    for (;;) {
      this.skipSpace();
      if (this.atEnd()) {
        this.notes.missingBraces++;
        return object;
      }
      if (this.peek() === '}') {
        this.index++;
        return object;
      }

      const key = this.readKey();
      if (key === null) {
        this.notes.missingBraces++;
        return object;
      }

      this.skipSpace();
      if (this.atEnd()) {
        this.dropField(key);
        this.notes.missingBraces++;
        return object;
      }
      const value = this.readValue();
      if (Object.hasOwn(object, key)) this.notes.duplicateKeys.push(key);
      // defineProperty, so a "__proto__" key is kept as data instead of changing the prototype.
      Object.defineProperty(object, key, {
        value,
        enumerable: true,
        writable: true,
        configurable: true,
      });

      if (!this.readSeparator('}')) {
        this.notes.missingBraces++;
        return object;
      }
    }
  }

  private readArray(): unknown[] {
    this.index++; // "["
    const array: unknown[] = [];

    for (;;) {
      this.skipSpace();
      if (this.atEnd()) {
        this.notes.missingBrackets++;
        return array;
      }
      if (this.peek() === ']') {
        this.index++;
        return array;
      }
      array.push(this.readValue());
      if (!this.readSeparator(']')) {
        this.notes.missingBrackets++;
        return array;
      }
    }
  }

  /**
   * After a member: a comma, the closing character, or (repaired) a missing comma.
   * Returns false when the text ends here, so the caller closes the container.
   */
  private readSeparator(close: '}' | ']'): boolean {
    this.skipSpace();
    if (this.atEnd()) return false;

    const char = this.peek();
    if (char === close) return true;
    if (char === ',') {
      this.index++;
      this.skipSpace();
      if (this.peek() === close) this.notes.trailingCommas++;
      // A comma at the very end of a cut-off line is fine: the caller closes the container.
      return true;
    }
    if (this.canStartMember(close)) {
      this.notes.missingCommas++;
      return true;
    }
    throw new Unrepairable();
  }

  private canStartMember(close: '}' | ']'): boolean {
    const char = this.peek();
    if (char === '"' || char === "'") return true;
    if (close === ']') return char === '{' || char === '[' || /[\d-]/.test(char);
    IDENTIFIER.lastIndex = this.index;
    return IDENTIFIER.test(this.text);
  }

  /** Reads a key and its colon. Returns null when the line ends inside the key. */
  private readKey(): string | null {
    const char = this.peek();
    let key: string;

    if (char === '"' || char === "'") {
      const start = this.index;
      key = this.readString();
      if (this.notes.unterminatedString) {
        this.notes.unterminatedString = false;
        this.dropField(key);
        return null;
      }
      this.skipSpace();
      // {"level:"info"}: the key's closing quote went missing, so the quote we took as its
      // end is really the start of the value.
      if (this.peek() !== ':' && /^[^:]+:\s*$/.test(key)) {
        key = key.slice(0, key.indexOf(':'));
        this.notes.closingKeyQuotes.push(key);
        this.index = this.text.lastIndexOf(char, this.index - 1);
        if (this.index <= start) throw new Unrepairable();
        return key;
      }
    } else {
      const word = this.match(IDENTIFIER);
      if (word === null) throw new Unrepairable();
      key = word;
      if (this.peek() === '"' || this.peek() === "'") {
        // {"a":1,status":200}: the key lost its opening quote.
        this.index++;
        this.notes.openingKeyQuotes.push(key);
      } else {
        this.notes.bareKeys.push(key);
      }
    }

    this.skipSpace();
    if (this.atEnd()) {
      this.dropField(key);
      return null;
    }
    if (this.peek() !== ':') throw new Unrepairable();
    this.index++;
    return key;
  }

  private readString(): string {
    const quote = this.peek();
    if (quote === "'") this.notes.singleQuoted++;
    this.index++;

    let body = '';
    while (!this.atEnd() && this.peek() !== quote) {
      const char = this.peek();
      if (char === '\\') {
        if (this.index + 1 < this.text.length) {
          body += this.readEscape(quote);
        } else {
          // The line was cut off right after a backslash: drop it.
          this.notes.trailingBackslash = true;
          this.index++;
        }
        continue;
      }
      if (char === '"') {
        body += '\\"'; // a double quote inside a single-quoted string
      } else if (char.charCodeAt(0) < 0x20) {
        this.notes.controlCharacters++;
        body += JSON.stringify(char).slice(1, -1);
      } else {
        body += char;
      }
      this.index++;
    }

    if (this.atEnd()) this.notes.unterminatedString = true;
    else this.index++; // closing quote

    return JSON.parse(`"${body}"`) as string;
  }

  /** Copies one escape sequence as valid JSON, fixing ones JSON doesn't allow. */
  private readEscape(quote: string): string {
    const next = this.text.charAt(this.index + 1);
    this.index += 2;
    if (next === quote && quote === "'") return "'";
    if (/["\\/bfnrt]/.test(next)) return `\\${next}`;
    if (next === 'u' && /^[\da-fA-F]{4}$/.test(this.text.slice(this.index, this.index + 4))) {
      return '\\u';
    }
    this.notes.badEscapes++;
    return `\\\\${next}`; // keep the backslash as a literal character
  }

  private dropField(key: string) {
    this.notes.droppedField = key;
  }

  private match(pattern: RegExp): string | null {
    pattern.lastIndex = this.index;
    const result = pattern.exec(this.text);
    if (!result) return null;
    this.index = pattern.lastIndex;
    return result[0];
  }

  private skipSpace() {
    while (/\s/.test(this.text.charAt(this.index))) this.index++;
  }

  private peek(): string {
    return this.text.charAt(this.index);
  }

  private atEnd(): boolean {
    return this.index >= this.text.length;
  }
}

function describe(notes: Notes): string[] {
  const changes: string[] = [];
  for (const key of notes.openingKeyQuotes) {
    changes.push(`Added the missing opening quote of key "${key}"`);
  }
  for (const key of notes.closingKeyQuotes) {
    changes.push(`Added the missing closing quote of key "${key}"`);
  }
  if (notes.bareKeys.length > 0) {
    changes.push(
      `Quoted ${plural(notes.bareKeys.length, 'bare key')} (${listPreview(notes.bareKeys)})`,
    );
  }
  if (notes.bareValues.length > 0) {
    changes.push(
      `Quoted ${plural(notes.bareValues.length, 'bare value')} (${listPreview(notes.bareValues)})`,
    );
  }
  if (notes.singleQuoted > 0) {
    changes.push(
      `Changed single quotes to double quotes (${plural(notes.singleQuoted, 'string')})`,
    );
  }
  if (notes.pythonLiterals > 0) changes.push('Changed Python True/False/None to true/false/null');
  if (notes.missingCommas > 0) {
    changes.push(`Added ${plural(notes.missingCommas, 'missing comma')}`);
  }
  if (notes.trailingCommas > 0) {
    changes.push(`Removed ${plural(notes.trailingCommas, 'trailing comma')}`);
  }
  if (notes.numbers > 0) {
    changes.push(`Fixed ${plural(notes.numbers, 'number')} that weren't valid JSON`);
  }
  for (const key of new Set(notes.duplicateKeys)) {
    changes.push(`Key "${key}" appears more than once: kept the last value`);
  }
  if (notes.trailingBackslash) changes.push('Dropped a lone backslash at the cut-off end');
  if (notes.controlCharacters > 0) changes.push('Escaped control characters inside strings');
  if (notes.badEscapes > 0) changes.push(`Fixed ${plural(notes.badEscapes, 'invalid escape')}`);
  if (notes.unterminatedString) changes.push('Closed an unterminated string');
  if (notes.droppedField !== null) {
    changes.push(`Dropped the cut-off field "${notes.droppedField}"`);
  }

  const closers = [
    notes.missingBrackets > 0 ? plural(notes.missingBrackets, 'missing bracket') : '',
    notes.missingBraces > 0 ? plural(notes.missingBraces, 'missing brace') : '',
  ].filter(Boolean);
  if (closers.length > 0) changes.push(`Closed ${closers.join(' and ')}`);

  if (notes.extraText !== '') {
    changes.push(`Removed extra text after the JSON: "${notes.extraText.slice(0, 20)}"`);
  }
  return changes;
}

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

function listPreview(items: readonly string[]): string {
  const shown = items.slice(0, 3).join(', ');
  return items.length > 3 ? `${shown}, …` : shown;
}

function isNonEmptyObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.keys(value).length > 0
  );
}
