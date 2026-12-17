# Decisions log

Every notable choice made while building 1.0.0, with the reason. "Jes" means the choice came from
Jes; "Claude" means Claude made it while building and Jes can overrule it at review.

## Product and scope

| #   | Decision                                                               | By     | Why                                                                                             |
| --- | ---------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------- |
| 1   | Rebuild from scratch, don't reuse the earlier Google AI Studio version | Jes    | A clean, readable codebase for a public portfolio.                                              |
| 2   | Client-side only: no backend, no email, no analytics                   | Jes    | Privacy and simplicity; logs often contain sensitive data.                                      |
| 3   | Feedback via GitHub issue links only                                   | Jes    | No backend needed; keeps conversations public and in one place.                                 |
| 4   | 10 MB input limit for both paste and upload                            | Jes    | Keeps memory use and parse time predictable in a browser tab.                                   |
| 5   | Dark theme by default with a light toggle                              | Jes    | Developer-tool feel.                                                                            |
| 6   | Keep the repo local; no hosting or deployment setup yet                | Jes    | Hosting will sit with the existing portfolio site, decided later.                               |
| 7   | Support more formats than the original four, using best judgement      | Jes    | Better results for more people.                                                                 |
| 8   | Added syslog (RFC 5424, RFC 3164) as the fifth format                  | Claude | Very common on servers and distinctive enough to detect reliably. Others are easy to add later. |
| 9   | Prefill issue forms with only the app version and detected format      | Claude | Useful context without any risk of leaking log content into a public issue.                     |

## Tooling

| #   | Decision                                                                   | By     | Why                                                                                 |
| --- | -------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------- |
| 10  | Vite + React + TypeScript strict, Tailwind, Vitest, ESLint, Prettier       | Jes    | Confirmed stack.                                                                    |
| 11  | Extra strictness: `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` | Claude | Catches the out-of-range and undefined bugs parsers are prone to.                   |
| 12  | typescript-eslint `strictTypeChecked` with Prettier for formatting         | Claude | Strongest lint signal without style arguments; Prettier owns formatting.            |
| 13  | Tailwind v4 through `@tailwindcss/vite`, class-based dark mode             | Claude | No PostCSS config needed; a class lets the user choose instead of following the OS. |
| 14  | Scaffolded by hand rather than with `create-vite`                          | Claude | Only the files the project needs, no template leftovers.                            |
| 15  | CI runs the same steps as `npm run check`                                  | Claude | One command locally, the same result in CI.                                         |
| 16  | Relative `base: './'` in the Vite build                                    | Claude | Works on any static host or sub-path, so the hosting decision stays open.           |
| 17  | Node 22.12+ (`.nvmrc` pins 24 for CI)                                      | Claude | Vite 8's minimum; 24 is the current LTS line.                                       |

## Parsing

| #   | Decision                                                                                                     | By     | Why                                                                                               |
| --- | ------------------------------------------------------------------------------------------------------------ | ------ | ------------------------------------------------------------------------------------------------- |
| 18  | Parsers are pure functions returning `ParsedLine \| null`, written test-first                                | Claude | Easy to test, easy to run in a worker, easy to add formats.                                       |
| 19  | One shared entry shape: timestamp, level, message, fields, continuation, raw                                 | Claude | The UI, search and export never need to know the source format.                                   |
| 20  | Six levels: trace, debug, info, warn, error, fatal (plus "no level")                                         | Claude | Covers every common scheme; aliases like `WARNING`, `ERR`, `CRIT` and pino numbers map onto them. |
| 21  | Detect from the first 200 non-blank lines; need a 60% match                                                  | Claude | Fast on huge files and tolerant of a few odd lines, but won't mislabel a plain log as structured. |
| 22  | Per-line fallback to the plain parser                                                                        | Claude | Mixed logs (e.g. JSON with a stray startup banner) still show every line.                         |
| 23  | Continuation lines: indented lines, `Caused by:`, `... N more`, Python tracebacks, qualified exception names | Claude | Keeps Java, Node and Python stack traces with the entry that caused them.                         |
| 24  | Keep timestamps as written, but convert numeric epochs to ISO                                                | Claude | Never "fixes" a time zone wrongly; numeric epochs are unreadable otherwise.                       |
| 25  | Plain-text levels need a signal (brackets, colon, upper case or a timestamp)                                 | Claude | So prose such as "Error handling was refactored" isn't tagged as an error.                        |
| 26  | Access log level from status: 5xx error, 4xx warn, otherwise info                                            | Claude | Makes failing requests stand out in the same way as application errors.                           |

## Interface

| #   | Decision                                                                     | By     | Why                                                                                  |
| --- | ---------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------ |
| 27  | `@tanstack/react-virtual` for the list                                       | Claude | 100k+ rows with variable heights (expanded entries) stay smooth; small and headless. |
| 28  | Worker client falls back to synchronous parsing when `Worker` is missing     | Claude | Tests run in jsdom without a worker; callers never branch.                           |
| 29  | Only the latest parse request updates the UI                                 | Claude | Avoids a slow earlier parse overwriting a newer one.                                 |
| 30  | Opened files go straight to the parser, not into the textarea                | Claude | Putting megabytes into a textarea is slow and pointless.                             |
| 31  | Search matches the raw entry (including stack traces), via one global RegExp | Claude | One code path for plain and regex search, reused for highlighting.                   |
| 32  | `useDeferredValue` for the search query                                      | Claude | Typing stays responsive on 10 MB logs while filtering catches up.                    |
| 33  | Export only the visible (filtered) entries                                   | Claude | "Export what I'm looking at" is the common need; clear filters to export everything. |
| 34  | CSV cells starting with `= + - @` are prefixed with `'`                      | Claude | Prevents spreadsheet formula injection from log content.                             |
| 35  | Theme applied by an inline script before first paint                         | Claude | No flash of the wrong theme on reload.                                               |
| 36  | Sample logs use reserved domains and documentation IP ranges                 | Claude | Demo data that is obviously invented and can't point at anyone real.                 |

## Process

| #   | Decision                                                                    | By  | Why                                                               |
| --- | --------------------------------------------------------------------------- | --- | ----------------------------------------------------------------- |
| 37  | `main` = production, `develop` = default, `feature/*` merged with `--no-ff` | Jes | Each phase reviewable as one merge.                               |
| 38  | Build all phases without stopping, verify afterwards                        | Jes | Jes reviews at the end rather than phase by phase.                |
| 39  | Commit the working Markdown (plan, decisions, verification) in `docs/`      | Jes | To compare how different AI assistants approach the same project. |
| 40  | Commits use the GitHub noreply address                                      | Jes | Keeps a personal email out of public history.                     |

## After 1.0 (comparison with the AI Studio prototype)

| #   | Decision                                                                                         | By     | Why                                                                                                                                                                                                                                                                                              |
| --- | ------------------------------------------------------------------------------------------------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 41  | Close the six gaps found against the AI Studio prototype, without reusing its code               | Jes    | Jes preferred parts of the prototype's experience.                                                                                                                                                                                                                                               |
| 42  | Worker failures fall back to main-thread parsing                                                 | Claude | A dead worker (e.g. a page outliving its dev server) must never break parsing.                                                                                                                                                                                                                   |
| 43  | Side-by-side layout with debounced live parsing (250 ms)                                         | Claude | Matches the prototype's feel; the worker keeps typing smooth.                                                                                                                                                                                                                                    |
| 44  | Files over 1 MB are parsed but not put in the textarea                                           | Claude | Editing megabytes in a textarea is slow and pointless.                                                                                                                                                                                                                                           |
| 45  | Java source fields (pid, thread, app, logger) extracted in the plain parser                      | Claude | Spring Boot, Logback and Log4j are "plain text" with extra structure; no new format needed.                                                                                                                                                                                                      |
| 46  | Embedded JSON is only formatted when `JSON.parse` accepts it                                     | Claude | `[ROLE_USER]` or `[traceId=…]` must never be mangled.                                                                                                                                                                                                                                            |
| 47  | Cards by default, compact list above 5,000 entries                                               | Claude | Cards read best; the compact list keeps huge logs scannable.                                                                                                                                                                                                                                     |
| 48  | Themes re-point Tailwind's slate and sky palettes with CSS variables                             | Claude | Six themes with no component changes.                                                                                                                                                                                                                                                            |
| 49  | Playwright e2e tests against the production build, in CI                                         | Jes    | Unit tests alone missed a real crash.                                                                                                                                                                                                                                                            |
| 50  | Working process in CLAUDE.md: design first, acceptance criteria, small loops, independent review | Jes    | Better results from autonomous work.                                                                                                                                                                                                                                                             |
| 51  | Fixed all 13 findings from the independent review of this phase                                  | Claude | Stale results after an over-limit paste, truncated JSON split into blocks, view mode not re-evaluated, HTTP and logger false positives, theme menu keyboard support, focus on hide/show, contrast in dark themes, condensed HTTP messages, JSON in compact rows, drag flicker, theme list drift. |

## Broken lines and fixes (branch `fix/json-repair`)

| #   | Decision                                                                                                 | By     | Why                                                                                 |
| --- | -------------------------------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------- |
| 52  | Detect and flag broken lines; fixes are opt-in per line, or for all lines with Auto-fix (off by default) | Jes    | Jes doesn't want the app fixing logs silently.                                      |
| 53  | Fixes are computed in the parser (worker) but applied in the UI                                          | Claude | Parsing stays pure; toggling a fix is instant and the original parse is never lost. |
| 54  | Every fix lists its changes in plain words, and the original text is always kept in `raw`                | Claude | A fixed line must never be mistaken for what the log really says.                   |
| 55  | The JSON repair refuses anything needing a guess (missing colon, prose in braces, long trailing text)    | Claude | A wrong fix is worse than no fix.                                                   |
| 56  | Lines with no safe fix are still flagged, with the reason                                                | Jes    | Same visibility for every format, even when nothing can be repaired.                |
| 57  | Strict logfmt: an unclosed quote is reported, not silently read to the end of the line                   | Claude | That was a silent guess.                                                            |
| 58  | Not handled yet: JSON pretty-printed over several lines, HTTP request problems                           | Claude | No safe, common case found; candidates for later.                                   |
