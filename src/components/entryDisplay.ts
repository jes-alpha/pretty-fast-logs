import { createContext, useContext } from 'react';

export interface EntryDisplay {
  /** Search matches to highlight. */
  highlight: RegExp | null;
  /** Show JSON found in messages and fields as formatted blocks. */
  prettyJson: boolean;
}

export const EntryDisplayContext = createContext<EntryDisplay>({
  highlight: null,
  prettyJson: true,
});

export function useEntryDisplay(): EntryDisplay {
  return useContext(EntryDisplayContext);
}
