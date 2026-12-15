import { MAX_INPUT_BYTES } from '../config.ts';
import {
  InputTooLargeError,
  assertWithinLimit,
  byteLength,
  formatBytes,
  readLogFile,
} from './input.ts';

describe('input helpers', () => {
  it('counts bytes, not characters', () => {
    expect(byteLength('abc')).toBe(3);
    expect(byteLength('é')).toBe(2);
  });

  it('accepts input up to the limit and rejects anything over it', () => {
    expect(() => {
      assertWithinLimit(MAX_INPUT_BYTES);
    }).not.toThrow();
    expect(() => {
      assertWithinLimit(MAX_INPUT_BYTES + 1);
    }).toThrow(InputTooLargeError);
  });

  it('reads small files', async () => {
    const file = new File(['line one\nline two'], 'app.log');
    await expect(readLogFile(file)).resolves.toBe('line one\nline two');
  });

  it('refuses large files before reading them', async () => {
    const file = new File(['x'], 'huge.log');
    Object.defineProperty(file, 'size', { value: MAX_INPUT_BYTES + 1 });
    await expect(readLogFile(file)).rejects.toThrow('The limit is 10.0 MB');
  });

  it('formats sizes for people', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB');
  });
});
