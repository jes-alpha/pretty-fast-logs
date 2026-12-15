# Pretty Fast Logs: working notes

A client-side log formatter. Paste or drop a log file, get readable, searchable output.
Everything runs in the browser: there is no backend, no analytics and no tracking.

## Stack

- Vite + React + TypeScript (strict, plus `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`)
- Tailwind CSS v4 via `@tailwindcss/vite`
- Vitest + Testing Library (jsdom)
- Parsing runs in a Web Worker so large files never block the UI
- ESLint (typescript-eslint strict, type-checked) and Prettier
- GitHub Actions CI. The build is a static site with relative paths; hosting is not decided yet

## Commands

- `npm run dev`: start the dev server
- `npm run check`: lint, format check, typecheck, tests and build (run before every merge)
- `npm test` / `npm run test:watch`: unit tests

## Rules

- **No secrets or personal data in the repo, ever.** No API keys, tokens, emails or real log
  samples from real systems. Sample logs are invented. Commit with the GitHub noreply address.
- **Logs never leave the browser.** No network calls with user data. Feedback goes through
  GitHub Issues links only; never prefill an issue with log content.
- **No backend, no email/SMTP, no analytics.**
- Input limit is 10 MB (paste or file upload).
- Parsers are pure functions, written test-first. The worker is a thin wrapper around them.
- Keep code small and readable: clear names, short functions, comments explain _why_.

## Layout

- `src/parsing/`: format detection and parsers (pure, no DOM)
- `src/worker/`: Web Worker entry and the client-side hook that talks to it
- `src/components/`: React UI
- `src/lib/`: filtering, export and other helpers
- `docs/`: build plan, decisions log and how to verify each phase

## Git flow

- `main` is production, `develop` is the default branch.
- Work on `feature/*` branches from `develop`, merge back with `--no-ff`.
- Releases are merged from `develop` into `main` and tagged `vX.Y.Z`.
