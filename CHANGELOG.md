# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Broken lines are flagged, never fixed silently. Each flagged line says what is wrong and,
  when a safe fix exists, lists the exact changes behind a **Fix this line** button. Fixed lines
  stay marked, can be compared with the original and undone.
- **Auto-fix** toggle (off by default) applies every safe fix at once; each line still says
  "Auto-fixed".
- "N lines need a look" button filters the view to flagged lines; compact rows show an
  "Issue" or "Fixed" label.
- JSON repair: missing or unbalanced quotes, trailing commas, single quotes, bare keys,
  missing commas, Python `True/False/None`, invalid escapes and cut-off braces.
- Checks for every format: broken JSON inside messages, unclosed logfmt quotes, cut-off access
  log lines and user agents, invalid syslog priorities, terminal colour codes, cut-off Spring
  Boot headers and stack traces with no log line above them.
- JSON export lists the changes made to fixed lines.
- An issue bar with the counts ("7 lines need a look, 5 fixable"), **Only these**, **Next**
  (jumps to the next flagged line and outlines it), **Fix all** and **Undo all**.
- Compare highlights exactly which characters a fix removed and added.
- **Copy fixed text** on every fixed entry.
- The Auto-fix setting is remembered on this device (settings only, never log data).
- JSON objects written over several lines (pretty-printed logs) are read as one entry.
- A fixed line's note can be dismissed, keeping only the Fixed pill in the card header,
  which brings the note back when clicked.

### Changed

- logfmt lines with a quote that never closes are no longer parsed by guessing where the value
  ends; they are flagged with a fix instead.

## [1.0.1] - 2026-12-15

### Fixed

- "The parser stopped unexpectedly" no longer appears when the background parser can't load or
  crashes, for example when the page outlives the dev server that served it. Parsing now falls
  back to the main thread instead.
- `package-lock.json` now matches the 1.0.0 version and Node requirement.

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
