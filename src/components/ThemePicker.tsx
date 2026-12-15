import { useEffect, useRef, useState } from 'react';
import { THEMES, themeInfo, type ThemeId } from '../lib/theme.ts';

interface ThemePickerProps {
  theme: ThemeId;
  onChange: (theme: ThemeId) => void;
}

export function ThemePicker({ theme, onChange }: ThemePickerProps) {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const current = themeInfo(theme);

  // Close on a click outside or on Escape.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={container} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Colour theme: ${current.label}`}
        onClick={() => {
          setOpen((value) => !value);
        }}
        className="flex items-center gap-2 rounded-md border border-slate-300 px-2.5 py-1 text-sm hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
      >
        <Swatch colors={current.swatch} />
        {current.label}
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Colour themes"
          className="absolute right-0 z-20 mt-2 w-64 rounded-lg border border-slate-200 bg-white p-1 shadow-xl dark:border-slate-700 dark:bg-slate-900"
        >
          {THEMES.map((option) => (
            <button
              key={option.id}
              type="button"
              role="menuitemradio"
              aria-checked={option.id === theme}
              onClick={() => {
                onChange(option.id);
                setOpen(false);
              }}
              className="flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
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
