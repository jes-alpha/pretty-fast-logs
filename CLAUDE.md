# Pretty Fast Logs: working notes

A client-side log formatter. Paste or drop a log file, get readable, searchable output.
Everything runs in the browser: there is no backend, no analytics and no tracking.

## Stack

- Vite + React + TypeScript (strict, plus `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`)
- Tailwind CSS v4 via `@tailwindcss/vite`
- Vitest + Testing Library (jsdom) for unit and component tests
- Playwright for end-to-end tests against the production build (`e2e/`)
- Parsing runs in a Web Worker so large files never block the UI
- ESLint (typescript-eslint strict, type-checked) and Prettier
- GitHub Actions CI. The build is a static site with relative paths; hosting is not decided yet

## Commands

- `npm run dev`: start the dev server
- `npm run check`: lint, format check, typecheck, tests and build (run before every merge)
- `npm test` / `npm run test:watch`: unit tests
- `npm run test:e2e`: Playwright tests (builds and serves the app itself)
- `npm run screenshots`: refresh `docs/screenshots/`

## Rules

- **No secrets or personal data in the repo, ever.** No API keys, tokens, emails or real log
  samples from real systems. Sample logs are invented. Commit with the GitHub noreply address.
- **Logs never leave the browser.** No network calls with user data. Feedback goes through
  GitHub Issues links only; never prefill an issue with log content.
- **No backend, no email/SMTP, no analytics.**
- Input limit is 10 MB (paste or file upload).
- Parsers are pure functions, written test-first. The worker is a thin wrapper around them.
- Keep code small and readable: clear names, short functions, comments explain _why_.

## How we work

Every piece of work, from a phase to a single feature, follows this loop. A builder grading its
own work is too lenient, and unit tests alone missed a crash Jes hit in the real app.

1. **Discover and design first.** The first phase of any new product or big feature is
   "Discover & design": look at what exists (including competitors and earlier prototypes), write
   the UX direction (layout sketch, key states, themes) and agree it with Jes before building.
2. **Acceptance criteria up front.** Before building, write the checks Jes would do by hand, for
   example "paste the Spring Boot fixture and see thread/PID/logger chips, the JSON payload
   pretty-printed and the stack trace open". Put them in the phase's section of `docs/VERIFY.md`.
3. **Small loops.** Build one feature, run it in a real browser, screenshot it, critique it against
   the criteria and "Definition of great" below, then refine. Don't build several phases and check
   at the end.
4. **End-to-end tests for every acceptance criterion** that can be automated, in `e2e/`, pasting
   real (invented) logs and asserting on what is rendered.
5. **Independent review.** When a phase is done, a fresh reviewer with no build context reviews
   the diff and the screenshots against this file. The builder fixes what it finds, or records in
   `docs/DECISIONS.md` why not.
6. **Check-ins only at risky points:** the design direction, and the first working UI. Otherwise
   keep going and record decisions in `docs/DECISIONS.md`.

## Definition of great

- **Polish:** looks like a tool a developer would choose to keep open. Consistent spacing, aligned
  columns, no layout jumps, every state designed (empty, loading, error, huge input, no matches).
  Works in every theme, including Light.
- **Readability first:** the parsed view should be easier to read than the raw log for every
  supported format. Structure (levels, threads, loggers, JSON, stack traces, HTTP requests) is
  pulled out, never lost; the raw text is always one click away.
- **Accessibility:** everything works with the keyboard, focus is visible, controls have names,
  colour is never the only signal (levels have text labels), WCAG AA contrast in all themes.
- **Performance:** a 10 MB file opens in under 1 s on a laptop, typing in search never stutters,
  scrolling 100k entries stays smooth. Parsing stays off the main thread when it can.
- **Trust:** nothing leaves the browser, and the UI says so plainly.
- **Tone:** short, plain, friendly copy. No jargon where a plain word works.

## Taste (Jes to fill in)

- Apps I love, and why: _…_
- Things I dislike: _…_
- References for the look and feel: _…_

## Layout

- `src/parsing/`: format detection and parsers (pure, no DOM)
- `src/worker/`: Web Worker entry and the client-side hook that talks to it
- `src/components/`: React UI
- `src/lib/`: filtering, export and other helpers
- `e2e/`: Playwright tests; `src/test/fixtures/`: sample logs used by tests
- `docs/`: build plan, decisions log, how to verify each phase, screenshots

## Git flow

- `main` is production, `develop` is the default branch.
- Work on `feature/*` branches from `develop`, merge back with `--no-ff`.
- Releases are merged from `develop` into `main` and tagged `vX.Y.Z`.
