import { splitEmbeddedJson } from '../lib/embeddedJson.ts';
import { useEntryDisplay } from './entryDisplay.ts';
import { Highlight } from './Highlight.tsx';
import { JsonBlock } from './JsonBlock.tsx';
import { SOURCE_FIELD_KEYS } from './sourceFields.ts';

const HIDDEN_KEYS = new Set<string>(SOURCE_FIELD_KEYS);

/** Structured fields other than the source chips; nested JSON values get a formatted block. */
export function FieldList({ fields }: { fields: Readonly<Record<string, string>> }) {
  const { highlight, prettyJson } = useEntryDisplay();
  const entries = Object.entries(fields).filter(([key]) => !HIDDEN_KEYS.has(key));
  if (entries.length === 0) return null;

  return (
    <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-0.5 text-[12px]">
      {entries.map(([key, value]) => {
        const json = prettyJson ? asJson(value) : null;
        return (
          <div key={key} className="contents">
            <dt className="text-slate-500">{key}</dt>
            <dd className="min-w-0 break-all whitespace-pre-wrap">
              {json ? (
                <JsonBlock value={json} raw={value} />
              ) : (
                <Highlight text={value} pattern={highlight} />
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

function asJson(value: string): object | null {
  const parts = splitEmbeddedJson(value);
  const [only] = parts;
  return parts.length === 1 && only?.kind === 'json' ? only.value : null;
}
