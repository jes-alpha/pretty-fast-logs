import { useMemo } from 'react';
import { splitEmbeddedJson } from '../lib/embeddedJson.ts';
import { useEntryDisplay } from './entryDisplay.ts';
import { Highlight } from './Highlight.tsx';
import { JsonBlock } from './JsonBlock.tsx';

/** A log message, with any embedded JSON shown as formatted blocks when Pretty JSON is on. */
export function MessageText({ text }: { text: string }) {
  const { highlight, prettyJson } = useEntryDisplay();
  const parts = useMemo(() => (prettyJson ? splitEmbeddedJson(text) : null), [text, prettyJson]);

  if (!text) return <span className="text-slate-500 italic">(no message)</span>;
  if (!parts) return <Highlight text={text} pattern={highlight} />;

  return parts.map((part, index) =>
    part.kind === 'text' ? (
      <Highlight key={index} text={part.text} pattern={highlight} />
    ) : (
      <JsonBlock key={index} value={part.value} raw={part.raw} />
    ),
  );
}
