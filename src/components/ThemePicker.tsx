import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { THEMES, themeInfo, type ThemeId } from '../lib/theme.ts';

interface ThemePickerProps {
  theme: ThemeId;
  onChange: (theme: ThemeId) => void;
}

/** A menu button following the WAI-ARIA menu pattern: arrows, Home/End, Escape, Tab. */
export function ThemePicker({ theme, onChange }: ThemePickerProps) {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const current = themeInfo(theme);

  // Opening moves focus to the current theme.
  useEffect(() => {
    if (!open) return;
    const selected = THEMES.findIndex((option) => option.id === theme);
    items.current[Math.max(selected, 0)]?.focus();
  }, [open, theme]);

  // A click anywhere else closes the menu.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  function close({ returnFocus }: { returnFocus: boolean }) {
    setOpen(false);
    if (returnFocus) trigger.current?.focus();
  }

  function choose(id: ThemeId) {
    onChange(id);
    close({ returnFocus: true });
  }

  function onMenuKeyDown(event: KeyboardEvent) {
    const index = items.current.findIndex((item) => item === document.activeElement);
    const last = THEMES.length - 1;
    const target: Record<string, number> = {
      ArrowDown: index >= last ? 0 : index + 1,
      ArrowUp: index <= 0 ? last : index - 1,
      Home: 0,
      End: last,
    };
    const next = target[event.key];
    if (next !== undefined) {
      event.preventDefault();
      items.current[next]?.focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      close({ returnFocus: true });
    } else if (event.key === 'Tab') {
      close({ returnFocus: false });
    }
  }

  return (
    <div ref={container} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="theme-menu"
        aria-label={`Colour theme: ${current.label}`}
        onClick={() => {
          setOpen((value) => !value);
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className="flex items-center gap-2 rounded-md border border-slate-300 px-2.5 py-1 text-sm hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
      >
        <Swatch colors={current.swatch} />
        {current.label}
      </button>

      {open && (
        <div
          id="theme-menu"
          role="menu"
          aria-label="Colour themes"
          onKeyDown={onMenuKeyDown}
          className="absolute right-0 z-20 mt-2 w-64 rounded-lg border border-slate-200 bg-white p-1 shadow-xl dark:border-slate-700 dark:bg-slate-900"
        >
          {THEMES.map((option, index) => (
            <button
              key={option.id}
              ref={(element) => {
                items.current[index] = element;
              }}
              type="button"
              role="menuitemradio"
              aria-checked={option.id === theme}
              tabIndex={-1}
              onClick={() => {
                choose(option.id);
              }}
              className="flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left outline-none hover:bg-slate-100 focus:bg-slate-100 focus-visible:ring-2 focus-visible:ring-sky-500 dark:hover:bg-slate-800 dark:focus:bg-slate-800"
            >
              <Swatch colors={option.swatch} />
              <span className="flex-1">
                <span className="block text-sm font-medium">{option.label}</span>
                <span className="block text-xs text-slate-500">{option.description}</span>
              </span>
              {option.id === theme && <span aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Swatch({ colors: [background, accent] }: { colors: readonly [string, string] }) {
  return (
    <span
      aria-hidden="true"
      className="relative inline-block size-4 shrink-0 rounded-full border border-slate-400/50"
      style={{ background }}
    >
      <span className="absolute inset-1 rounded-full" style={{ background: accent }} />
    </span>
  );
}
