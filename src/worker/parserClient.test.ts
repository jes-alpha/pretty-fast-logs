import springBootLog from '../test/fixtures/spring-boot.log?raw';
import { parseLog } from '../parsing/index.ts';
import { parseInBackground, resetParserClientForTests } from './parserClient.ts';

/** A stand-in Worker whose behaviour each test chooses. */
function stubWorker(onPost: (worker: FakeWorker, data: unknown) => void) {
  class FakeWorker {
    onmessage: ((event: { data: unknown }) => void) | null = null;
    onerror: ((event: { message: string; preventDefault: () => void }) => void) | null = null;
    onmessageerror: (() => void) | null = null;
    terminate = vi.fn();
    postMessage(data: unknown) {
      queueMicrotask(() => {
        onPost(this, data);
      });
    }
  }
  vi.stubGlobal('Worker', FakeWorker);
  resetParserClientForTests();
  return FakeWorker;
}
type FakeWorker = InstanceType<ReturnType<typeof stubWorker>>;

describe('parseInBackground', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    resetParserClientForTests();
  });

  const expected = parseLog(springBootLog);

  it('returns what the worker sends back', async () => {
    stubWorker((worker, data) => {
      const { id, text } = data as { id: number; text: string };
      worker.onmessage?.({ data: { id, ok: true, result: parseLog(text) } });
    });

    await expect(parseInBackground(springBootLog)).resolves.toEqual(expected);
  });

  it('finishes the parse on the main thread when the worker crashes', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    stubWorker((worker) => {
      worker.onerror?.({ message: '', preventDefault: () => undefined });
    });

    await expect(parseInBackground(springBootLog)).resolves.toEqual(expected);
    // Later parses skip the broken worker entirely.
    await expect(parseInBackground('INFO ok')).resolves.toMatchObject({
      entries: [{ message: 'ok' }],
    });
  });

  it('falls back when the worker cannot even be created', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.stubGlobal(
      'Worker',
      vi.fn(() => {
        throw new Error('Workers are blocked here');
      }),
    );
    resetParserClientForTests();

    await expect(parseInBackground(springBootLog)).resolves.toEqual(expected);
  });

  it('still reports real parser errors', async () => {
    stubWorker((worker, data) => {
      const { id } = data as { id: number };
      worker.onmessage?.({ data: { id, ok: false, error: 'boom' } });
    });

    await expect(parseInBackground('x')).rejects.toThrow('boom');
  });
});
