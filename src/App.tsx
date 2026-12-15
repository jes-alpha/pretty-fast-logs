import { Header } from './components/Header.tsx';
import { InputPanel } from './components/InputPanel.tsx';
import { LogView } from './components/LogView.tsx';
import { ResultSummary } from './components/ResultSummary.tsx';
import { useLogParser } from './worker/useLogParser.ts';

export function App() {
  const { state, parse, reset } = useLogParser();

  return (
    <div className="flex h-screen flex-col bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Header />
      <main className="flex min-h-0 flex-1 flex-col">
        {state.status === 'done' ? (
          <>
            <ResultSummary result={state.result} onReset={reset} />
            <LogView entries={state.result.entries} />
          </>
        ) : (
          <InputPanel
            onSubmit={parse}
            busy={state.status === 'parsing'}
            error={state.status === 'error' ? state.message : null}
          />
        )}
      </main>
    </div>
  );
}
