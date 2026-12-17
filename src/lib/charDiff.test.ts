import { diffChars } from './charDiff.ts';

describe('diffChars', () => {
  it('marks an added quote', () => {
    const diff = diffChars('{"a":1,b":2}', '{"a":1,"b":2}');
    expect(diff.original).toEqual([{ text: '{"a":1,b":2}', changed: false }]);
    expect(diff.fixed).toEqual([
      { text: '{"a":1,', changed: false },
      { text: '"', changed: true },
      { text: 'b":2}', changed: false },
    ]);
  });

  it('marks removed and added characters in several places', () => {
    const diff = diffChars("{'a':1,}", '{"a":1}');
    expect(diff.original.filter((s) => s.changed).map((s) => s.text)).toEqual(["'", "'", ',']);
    expect(diff.fixed.filter((s) => s.changed).map((s) => s.text)).toEqual(['"', '"']);
  });

  it('handles identical texts', () => {
    expect(diffChars('same', 'same').fixed).toEqual([{ text: 'same', changed: false }]);
  });

  it('falls back to marking the whole middle for huge inputs', () => {
    const a = `x${'a'.repeat(3000)}y`;
    const b = `x${'b'.repeat(3000)}y`;
    expect(diffChars(a, b).fixed).toHaveLength(3);
  });
});
