import { APP_VERSION, REPO_URL } from '../config.ts';
import { issueUrl } from './issueLinks.ts';

describe('issueUrl', () => {
  it('links to the matching issue form with the app version', () => {
    const url = new URL(issueUrl('bug'));

    expect(`${url.origin}${url.pathname}`).toBe(`${REPO_URL}/issues/new`);
    expect(url.searchParams.get('template')).toBe('bug_report.yml');
    expect(url.searchParams.get('version')).toBe(APP_VERSION);
  });

  it('includes the detected format when there is one', () => {
    const url = new URL(issueUrl('format', { detectedFormat: 'plain' }));

    expect(url.searchParams.get('template')).toBe('log_format.yml');
    expect(url.searchParams.get('detected-format')).toBe('plain');
  });

  it('never carries anything beyond the template, version and format', () => {
    const url = new URL(issueUrl('feature', { detectedFormat: 'json' }));

    expect([...url.searchParams.keys()].sort()).toEqual(['detected-format', 'template', 'version']);
  });
});
