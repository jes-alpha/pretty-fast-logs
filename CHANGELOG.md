# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-15

First release.

### Added

- Format detection and parsers for JSON lines, logfmt, Nginx/Apache access logs, syslog
  (RFC 5424 and RFC 3164) and plain text with timestamps and levels.
- Stack traces and other continuation lines are grouped with their entry.
- Paste, file picker and drag and drop input, up to 10 MB.
- Parsing in a Web Worker and a virtualized log list.
- Search with match-case and regular-expression options, highlighted matches and a <kbd>/</kbd>
  shortcut.
- Level filters with counts.
- Export of the visible entries as JSON, CSV or text.
- Dark and light themes, dark by default.
- Links to GitHub issue forms for bugs, feature ideas and log format requests.
