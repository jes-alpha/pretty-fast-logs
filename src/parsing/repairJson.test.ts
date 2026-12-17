import { describe, expect, it } from 'vitest';
import { repairJson } from './repairJson.ts';

describe('repairJson', () => {
  it('adds the missing opening quote before a key (the case Jes found)', () => {
    const line =
      '{"time":"2026-03-01T10:15:04.002Z","level":"info","msg":"GET /api/orders",status":200,"durationMs":18,"requestId":"req_7f3a"}';
    const result = repairJson(line);
    expect(result?.value).toEqual({
      time: '2026-03-01T10:15:04.002Z',
      level: 'info',
      msg: 'GET /api/orders',
      status: 200,
      durationMs: 18,
      requestId: 'req_7f3a',
    });
    expect(result?.changes).toEqual(['Added the missing opening quote of key "status"']);
  });

  it('adds a missing closing quote after a key', () => {
    expect(repairJson('{"level:"info"}')?.changes).toEqual([
      'Added the missing closing quote of key "level"',
    ]);
    expect(repairJson('{"level:"info"}')?.value).toEqual({ level: 'info' });
  });

  it('quotes bare keys', () => {
    const result = repairJson('{level: "info", count: 2}');
    expect(result?.value).toEqual({ level: 'info', count: 2 });
    expect(result?.changes).toEqual(['Quoted 2 bare keys (level, count)']);
  });

  it('removes trailing commas in objects and arrays', () => {
    const result = repairJson('{"tags": ["a", "b",], "n": 1,}');
    expect(result?.value).toEqual({ tags: ['a', 'b'], n: 1 });
    expect(result?.changes).toEqual(['Removed 2 trailing commas']);
  });

  it('turns single quotes into double quotes', () => {
    const result = repairJson("{'level': 'warn', 'msg': 'it\\'s \"fine\"'}");
    expect(result?.value).toEqual({ level: 'warn', msg: 'it\'s "fine"' });
    expect(result?.changes).toEqual(['Changed single quotes to double quotes (4 strings)']);
  });

  it('closes a string that was never closed', () => {
    const result = repairJson('{"level":"error","msg":"disk full');
    expect(result?.value).toEqual({ level: 'error', msg: 'disk full' });
    expect(result?.changes).toEqual(['Closed an unterminated string', 'Closed 1 missing brace']);
  });

  it('closes braces and brackets cut off at the end (truncated lines)', () => {
    const result = repairJson('{"a":{"b":[1,2');
    expect(result?.value).toEqual({ a: { b: [1, 2] } });
    expect(result?.changes).toEqual(['Closed 1 missing bracket and 2 missing braces']);
  });

  it('adds missing commas between members', () => {
    const result = repairJson('{"a":1 "b":2}');
    expect(result?.value).toEqual({ a: 1, b: 2 });
    expect(result?.changes).toEqual(['Added 1 missing comma']);
  });

  it('fixes Python-style literals', () => {
    const result = repairJson("{'ok': True, 'err': None, 'retry': False}");
    expect(result?.value).toEqual({ ok: true, err: null, retry: false });
    expect(result?.changes).toContain('Changed Python True/False/None to true/false/null');
  });

  it('escapes raw tabs and newlines inside strings', () => {
    const result = repairJson('{"msg":"a\tb"}');
    expect(result?.value).toEqual({ msg: 'a\tb' });
    expect(result?.changes).toEqual(['Escaped control characters inside strings']);
  });

  it('removes extra closing braces at the end', () => {
    const result = repairJson('{"a":1}}');
    expect(result?.value).toEqual({ a: 1 });
    expect(result?.changes).toEqual(['Removed extra text after the JSON: "}"']);
  });

  it('drops a field cut off in its key and says so', () => {
    const result = repairJson('{"a":1,"b');
    expect(result?.value).toEqual({ a: 1 });
    expect(result?.changes).toEqual(['Dropped the cut-off field "b"', 'Closed 1 missing brace']);
  });

  it('keeps invalid escapes as literal backslashes', () => {
    const result = repairJson(String.raw`{"path":"C:\q"}`);
    expect(result?.value).toEqual({ path: String.raw`C:\q` });
    expect(result?.changes).toEqual(['Fixed 1 invalid escape']);
  });

  it('refuses to round long numeric ids', () => {
    expect(repairJson('{"id":12345678901234567890,}')).toBeNull();
  });

  it('keeps a "__proto__" key as data', () => {
    expect(repairJson('{"__proto__":1,}')?.text).toBe('{"__proto__":1}');
  });

  it('says when a key appears twice', () => {
    expect(repairJson('{"a":1,"a":2,}')?.changes).toContain(
      'Key "a" appears more than once: kept the last value',
    );
  });

  it('drops a lone backslash at a cut-off end', () => {
    expect(repairJson('{"path":"C:\\')?.value).toEqual({ path: 'C:' });
  });

  it('treats bare words like toString as strings', () => {
    expect(repairJson('{a: toString}')?.value).toEqual({ a: 'toString' });
  });

  it('returns the repaired text as valid JSON', () => {
    const result = repairJson("{a: 'x',}");
    expect(result?.text).toBe('{"a":"x"}');
    expect(JSON.parse(result?.text ?? '')).toEqual({ a: 'x' });
  });

  it('gives up on things that are not JSON at all', () => {
    expect(repairJson('hello world')).toBeNull();
    expect(repairJson('{this is just prose in braces}')).toBeNull();
    expect(repairJson('{}')).toBeNull();
    expect(repairJson('{"a" 1}')).toBeNull();
    expect(repairJson('[ROLE_USER]')).toBeNull();
  });

  it('returns no changes for valid JSON', () => {
    expect(repairJson('{"a":1}')?.changes).toEqual([]);
  });
});
