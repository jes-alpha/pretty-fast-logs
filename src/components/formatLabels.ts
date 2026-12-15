import type { LogFormat } from '../parsing/index.ts';

export const FORMAT_LABELS: Readonly<Record<LogFormat, string>> = {
  json: 'JSON lines',
  logfmt: 'logfmt',
  access: 'Access log',
  syslog: 'Syslog',
  plain: 'Plain text',
};
