import { useEffect, useRef, useState } from 'react';
import { EmptyState } from './components/EmptyState.tsx';
import { Footer } from './components/Footer.tsx';
import { Header } from './components/Header.tsx';
import { InputPanel, type LogSource } from './components/InputPanel.tsx';
import { LogExplorer } from './components/LogExplorer.tsx';
import { InputTooLargeError, assertWithinLimit, byteLength } from './lib/input.ts';
import { useDebouncedEffect } from './lib/useDebouncedEffect.ts';
import { useTheme } from './lib/useTheme.ts';
import { useLogParser } from './worker/useLogParser.ts';

const EMPTY_SOURCE: LogSource = { text: '', file: null };
// Re-parse shortly after typing stops, not on every keystroke.
const PARSE_DELAY_MS = 250;

export function App() {
  const { state, parse, reset } = useLogParser();
  const { theme, setTheme } = useTheme();
  const [source, setSource] = useState<LogSource>(EMPTY_SOURCE);
  const [sizeError, setSizeError] = useState<string | null>(null);
  const [inputHidden, setInputHidden] = useState(false);
  const showInputButton = useRef<HTMLButtonElement>(null);
  const hideInputButton = useRef<HTMLButtonElement>(null);
  const movingFocus = useRef(false);

  // Hiding or showing the panel removes the button that had focus; hand focus to its partner.
  useEffect(() => {
    if (!movingFocus.current) return;
    movingFocus.current = false;
    (inputHidden ? showInputButton : hideInputButton).current?.focus();
  }, [inputHidden]);

  function toggleInput(hidden: boolean) {
    movingFocus.current = true;
    setInputHidden(hidden);
  }

  useDebouncedEffect(source, source.file ? 0 : PARSE_DELAY_MS, ({ text }) => {
    setSizeError(null);
    if (text.trim() === '') {
      reset();
      return;
    }
    try {
      assertWithinLimit(byteLength(text));
    } catch (error) {
      if (!(error instanceof InputTooLargeError)) throw error;
      reset(); // don't leave the previous log's results next to the error
      setSizeError(error.message);
      return;
    }
    parse(text);
  });

  const { result } = state;

  return (
    <div className="flex h-screen flex-col bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Header theme={theme} onThemeChange={setTheme} />
      <main
        className={`grid min-h-0 flex-1 lg:grid-rows-1 ${
          inputHidden
            ? 'grid-rows-[auto_1fr] lg:grid-cols-[auto_1fr]'
            : 'grid-rows-[minmax(14rem,40%)_1fr] lg:grid-cols-[minmax(20rem,2fr)_3fr]'
        }`}
      >
        {inputHidden ? (
          <button
            ref={showInputButton}
            type="button"
            aria-label="Show raw log"
            aria-expanded={false}
            aria-controls="raw-log"
            onClick={() => {
              toggleInput(false);
            }}
            className="border-b border-slate-200 px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 lg:border-r lg:border-b-0 lg:[writing-mode:vertical-rl] dark:border-slate-800 dark:hover:bg-slate-900"
          >
            Show raw log <span className="lg:hidden">↓</span>
            <span className="hidden lg:inline">→</span>
          </button>
        ) : (
          <div className="flex min-h-0 flex-col border-b border-slate-200 lg:border-r lg:border-b-0 dark:border-slate-800">
            <InputPanel
              source={source}
              onChange={setSource}
              error={sizeError ?? state.error}
              hideButtonRef={hideInputButton}
              onHide={() => {
                toggleInput(true);
              }}
            />
          </div>
        )}
        <div className="flex min-h-0 flex-col">
          {result ? (
            <LogExplorer result={result} />
          ) : state.parsing ? (
            <p className="p-8 text-center text-slate-500" role="status">
              Parsing…
            </p>
          ) : (
            <EmptyState
              onSample={(text) => {
                setSource({ text, file: null });
              }}
            />
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
