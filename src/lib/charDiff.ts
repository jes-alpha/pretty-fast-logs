export interface DiffSegment {
  text: string;
  /** Removed (in the original) or added (in the fixed text). */
  changed: boolean;
}

export interface CharDiff {
  original: DiffSegment[];
  fixed: DiffSegment[];
}

// Above this many cells the exact diff costs too much; the differing middle is marked as a whole.
const MAX_TABLE_CELLS = 4_000_000;

/**
 * A character-level diff of two texts, for showing exactly what a fix changed. Common start and
 * end are trimmed first (fixes are usually small), then the middle is compared exactly.
 */
export function diffChars(original: string, fixed: string): CharDiff {
  let start = 0;
  while (start < original.length && start < fixed.length && original[start] === fixed[start]) {
    start++;
  }
  let end = 0;
  while (
    end < original.length - start &&
    end < fixed.length - start &&
    original[original.length - 1 - end] === fixed[fixed.length - 1 - end]
  ) {
    end++;
  }

  const a = original.slice(start, original.length - end);
  const b = fixed.slice(start, fixed.length - end);
  const [middleA, middleB] =
    (a.length + 1) * (b.length + 1) <= MAX_TABLE_CELLS
      ? lcsDiff(a, b)
      : [[{ text: a, changed: true }], [{ text: b, changed: true }]];

  return {
    original: merge([
      { text: original.slice(0, start), changed: false },
      ...middleA,
      { text: original.slice(original.length - end), changed: false },
    ]),
    fixed: merge([
      { text: fixed.slice(0, start), changed: false },
      ...middleB,
      { text: fixed.slice(fixed.length - end), changed: false },
    ]),
  };
}

/** Longest-common-subsequence diff; everything outside the subsequence is a change. */
function lcsDiff(a: string, b: string): [DiffSegment[], DiffSegment[]] {
  const width = b.length + 1;
  const table = new Uint32Array((a.length + 1) * width);
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i * width + j] =
        a[i] === b[j]
          ? (table[(i + 1) * width + j + 1] ?? 0) + 1
          : Math.max(table[(i + 1) * width + j] ?? 0, table[i * width + j + 1] ?? 0);
    }
  }

  const left: DiffSegment[] = [];
  const right: DiffSegment[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      left.push({ text: a.charAt(i++), changed: false });
      right.push({ text: b.charAt(j++), changed: false });
    } else if (
      j < b.length &&
      (i === a.length || (table[i * width + j + 1] ?? 0) >= (table[(i + 1) * width + j] ?? 0))
    ) {
      right.push({ text: b.charAt(j++), changed: true });
    } else {
      left.push({ text: a.charAt(i++), changed: true });
    }
  }
  return [left, right];
}

/** Joins neighbouring segments of the same kind and drops empty ones. */
function merge(segments: readonly DiffSegment[]): DiffSegment[] {
  const merged: DiffSegment[] = [];
  for (const segment of segments) {
    if (segment.text === '') continue;
    const last = merged.at(-1);
    if (last && last.changed === segment.changed) last.text += segment.text;
    else merged.push({ ...segment });
  }
  return merged;
}
