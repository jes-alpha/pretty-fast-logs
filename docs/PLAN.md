# Build plan

Pretty Fast Logs was rebuilt from scratch in five phases. Each phase was developed on its own
`feature/*` branch from `develop` and merged back with `--no-ff`, so every phase shows up as one
merge commit you can review on its own (`git log --first-parent develop`).

The whole build was done by Claude (Anthropic) working autonomously from Jes's brief, with Jes
reviewing afterwards. [DECISIONS.md](DECISIONS.md) records every choice and who made it, and
[VERIFY.md](VERIFY.md) explains how to check each phase.

## Brief

- A client-side log formatter for a public portfolio. No backend, no email, no analytics.
- Vite + React + TypeScript (strict), Tailwind, Vitest, a Web Worker for parsing, ESLint and
  Prettier, GitHub Actions CI, a static build.
- Input by paste or file upload, 10 MB limit.
- Feedback through GitHub Issues links only.
- MIT licence under "Jes", a good README, readable code, and no secrets or personal data.

## Phases

| Phase | Branch                                   | Goal                                                        |
| ----- | ---------------------------------------- | ----------------------------------------------------------- |
| P0    | `feature/p0-foundation`                  | Tooling, strict TypeScript, lint/format/test, CI, CLAUDE.md |
| P1    | `feature/p1-parsers`                     | Parsers and format detection, written test-first            |
| P2    | `feature/p2-mvp-ui`                      | Paste/upload/drop, Web Worker parsing, virtualized log view |
| P3    | `feature/p3-search-filter-export-themes` | Search, level filters, export, dark/light themes            |
| P4    | `feature/p4-release`                     | Issue links and forms, README/CHANGELOG, version 1.0.0      |
| Docs  | `feature/docs`                           | This plan, the decisions log and the verification guide     |

Release: `develop` merged into `main` and tagged `v1.0.0`.

## Definition of done for every phase

`npm run check` passes: ESLint, Prettier check, TypeScript build, all tests, and a production
build. UI phases were also checked by hand in a browser against the production build.

## Out of scope for 1.0.0

- Hosting. The build is a static site with relative paths; where it lives will be decided later
  (Jes plans to host it alongside an existing portfolio site).
- Pushing to GitHub. The repository is local until Jes has reviewed it.
