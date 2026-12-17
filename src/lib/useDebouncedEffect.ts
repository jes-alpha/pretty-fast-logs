import { useEffect, useRef } from 'react';

/** Runs `effect` once `value` has stopped changing for `delayMs`. */
export function useDebouncedEffect<T>(value: T, delayMs: number, effect: (value: T) => void) {
  const latestEffect = useRef(effect);

  useEffect(() => {
    latestEffect.current = effect;
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      latestEffect.current(value);
    }, delayMs);
    return () => {
      clearTimeout(timer);
    };
  }, [value, delayMs]);
}
