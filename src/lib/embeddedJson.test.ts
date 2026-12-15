import { hasEmbeddedJson, splitEmbeddedJson } from './embeddedJson.ts';

describe('splitEmbeddedJson', () => {
  it('finds a JSON object after some text', () => {
    expect(splitEmbeddedJson('Loaded user: {"id": 7, "tags": ["a"]}')).toEqual([
      { kind: 'text', text: 'Loaded user: ' },
      { kind: 'json', value: { id: 7, tags: ['a'] }, raw: '{"id": 7, "tags": ["a"]}' },
    ]);
  });

  it('finds several JSON values and keeps the text between them', () => {
    const parts = splitEmbeddedJson('a {"x":1} b [{"y":2}] c');
    expect(parts.map((p) => p.kind)).toEqual(['text', 'json', 'text', 'json', 'text']);
  });

  it('ignores brackets inside strings', () => {
    expect(splitEmbeddedJson('{"note": "a } b ] c"}')).toEqual([
      { kind: 'json', value: { note: 'a } b ] c' }, raw: '{"note": "a } b ] c"}' },
    ]);
  });

  it('leaves bracketed text that is not JSON alone', () => {
    const text =
      'Processing request [traceId=a81f, reqId=req_9921] for [ROLE_USER] with buffer [1, 2]';
    expect(splitEmbeddedJson(text)).toEqual([{ kind: 'text', text }]);
  });

  it('skips a broken fragment but still finds JSON after it', () => {
    expect(splitEmbeddedJson('bad {oops} good {"ok":true}')).toEqual([
      { kind: 'text', text: 'bad {oops} good ' },
      { kind: 'json', value: { ok: true }, raw: '{"ok":true}' },
    ]);
  });

  it('leaves a truncated payload as text instead of splitting it up', () => {
    const text = 'Response: {"items":[{"id":1},{"id":2},{"id":3';
    expect(splitEmbeddedJson(text)).toEqual([{ kind: 'text', text }]);
  });

  it('does not scan very long messages', () => {
    const text = `${'x'.repeat(100_001)} {"a":1}`;
    expect(splitEmbeddedJson(text)).toEqual([{ kind: 'text', text }]);
  });

  it('ignores empty objects and unclosed brackets', () => {
    expect(hasEmbeddedJson('nothing here {}')).toBe(false);
    expect(hasEmbeddedJson('truncated {"a": 1')).toBe(false);
    expect(hasEmbeddedJson('')).toBe(false);
  });
});
