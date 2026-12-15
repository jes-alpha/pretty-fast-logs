import '@testing-library/jest-dom/vitest';

// jsdom has no ResizeObserver; the list virtualizer only needs it to exist.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (!('ResizeObserver' in globalThis)) {
  globalThis.ResizeObserver = ResizeObserverStub;
}

// jsdom lays nothing out, so every element measures 0×0 and the virtualized log
// list would render no rows. Give elements a viewport-sized box instead.
const VIEWPORT = { width: 1024, height: 800 };
Object.defineProperties(HTMLElement.prototype, {
  clientHeight: { configurable: true, get: () => VIEWPORT.height },
  clientWidth: { configurable: true, get: () => VIEWPORT.width },
});
