import { createContext, useContext } from 'react';

export interface EntryDisplay {
  /** Search matches to highlight. */
  highlight: RegExp | null;
  /** Show JSON found in messages and fields as formatted blocks. */
  prettyJson: boolean;
  /** Whether safe fixes are applied to every flagged line. */
  autoFix: boolean;
  /** Show or hide the fix for one entry. */
  setFixed: (id: number, fixed: boolean) => void;
}

export const EntryDisplayContext = createContext<EntryDisplay>({
  highlight: null,
  prettyJson: true,
  autoFix: false,
  setFixed: () => undefined,
});

export function useEntryDisplay(): EntryDisplay {
  return useContext(EntryDisplayContext);
}
