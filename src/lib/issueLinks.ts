import { APP_VERSION, REPO_URL } from '../config.ts';
import type { LogFormat } from '../parsing/index.ts';

export type IssueKind = 'bug' | 'feature' | 'format';

const TEMPLATES: Readonly<Record<IssueKind, string>> = {
  bug: 'bug_report.yml',
  feature: 'feature_request.yml',
  format: 'log_format.yml',
};

interface IssueContext {
  /** The format the app detected, when reporting about a parsed log. */
  detectedFormat?: LogFormat;
}

/**
 * A link to a new GitHub issue using one of the repo's issue forms.
 * Only the app version and detected format are prefilled: never any log content.
 */
export function issueUrl(kind: IssueKind, context: IssueContext = {}): string {
  const params = new URLSearchParams({ template: TEMPLATES[kind], version: APP_VERSION });
  if (context.detectedFormat) params.set('detected-format', context.detectedFormat);
  return `${REPO_URL}/issues/new?${params.toString()}`;
}
