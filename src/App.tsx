import { Footer } from './components/Footer.tsx';
import { Header } from './components/Header.tsx';
import { InputPanel } from './components/InputPanel.tsx';
import { LogExplorer } from './components/LogExplorer.tsx';
import { useTheme } from './lib/useTheme.ts';
import { useLogParser } from './worker/useLogParser.ts';

export function App() {
  const { state, parse, reset } = useLogParser();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="flex h-screen flex-col bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Header theme={theme} onToggleTheme={toggleTheme} />
      <main className="flex min-h-0 flex-1 flex-col">
        {state.status === 'done' ? (
          <LogExplorer result={state.result} onReset={reset} />
        ) : (
          <InputPanel
            onSubmit={parse}
            busy={state.status === 'parsing'}
            error={state.status === 'error' ? state.message : null}
          />
        )}
      </main>
      <Footer />
    </div>
  );
}
