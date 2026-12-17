# How to verify each phase

Everything below runs locally. Start with:

```sh
npm install
npm run check      # lint, format check, typecheck, tests, build
```

To see the phases as separate merges:

```sh
git log --first-parent --oneline develop
```

To review one phase on its own, diff its merge commit against its first parent, for example
`git show --stat <merge-commit>` or `git diff <merge-commit>^1 <merge-commit>`.

## P0: Foundation

**Built:** Vite + React + TypeScript (strict), Tailwind v4, Vitest with Testing Library, ESLint
(type-checked) and Prettier, `.editorconfig`, `.gitattributes`, `.nvmrc`, the CI workflow in
`.github/workflows/ci.yml`, and `CLAUDE.md` with the project rules.

**Check:**

- `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` all pass.
- Read `CLAUDE.md`: the privacy and no-secrets rules are there.
- Read `.github/workflows/ci.yml`: it runs the same steps as `npm run check`. It has not run on
  GitHub yet because nothing has been pushed.

## P1: Parsers

**Built:** `src/parsing/`: parsers for JSON lines, logfmt, access logs, syslog and plain text,
level normalisation, format detection and `parseLog`, which groups stack traces with their entry.
Each parser has its own test file, written before the code.

**Check:**

- `npx vitest run src/parsing` (about 80 tests).
- Skim `src/parsing/plain.test.ts` and `src/parsing/json.test.ts`: they read as a spec of what is
  and isn't recognised.

## P2: MVP interface

**Built:** the input screen (paste, **Open file…**, drag and drop, sample buttons, 10 MB limit,
privacy note), parsing in a Web Worker (`src/worker/`), and the virtualized log list with
expandable rows that show fields, stack traces and the raw text with a copy button.

**Check:**

- `npm run dev`, open the printed URL.
- Click each sample. The format badge should match (JSON lines, Plain text, logfmt, Access log,
  Syslog).
- In **Plain text + stack trace**, line 4 shows `+6 lines`; click it to see the Java trace.
- Drop any `.log` file on the page. A file over 10 MB is refused with a clear message.
- Click **Format** with an empty box: you get "Paste some log text or choose a file first."

## P3: Search, filters, export, themes

**Built:** search box with match-case and regex toggles and highlighted matches (<kbd>/</kbd>
focuses it), level chips with counts, export of the visible entries as JSON/CSV/text, and a
dark/light theme toggle that is remembered.

**Check:**

- Load the JSON sample, type `order` in search: matches are highlighted and the count reads
  "x of 7 entries".
- Turn on `.*` and type `(`: the box turns red and the list is left alone.
- Click the **INFO** chip to hide info entries; click again to bring them back.
- Click **CSV** and open the file in a spreadsheet.
- Toggle the theme (sun/moon icon), reload: the choice is kept, with no flash.
- Big-file check: a 9.5 MB JSON-lines file (about 83k entries) opened in about 0.4 s in testing,
  and search stayed responsive.

## P4: Issue links and 1.0.0

**Built:** footer links (**Report a bug**, **Suggest a feature**, **Request a log format**) and a
**Not parsed right?** link next to the results, GitHub issue forms in `.github/ISSUE_TEMPLATE/`, a
PR template, version 1.0.0 shown in the footer, README, CONTRIBUTING and CHANGELOG.

**Check:**

- Hover the footer links: they go to `github.com/jes-alpha/prettyLog/issues/new?template=…` with
  only `version` (and `detected-format`) in the URL. A test asserts that log text never appears.
  The forms only work once the repository is on GitHub.
- `git tag` shows `v1.0.0`, on `main`.

## 1.0.1: Worker fallback

**Built:** if the background parser can't load or crashes, parsing finishes on the main thread
instead of showing "The parser stopped unexpectedly".

**Check:** the e2e test `parsing still works when the background worker cannot load` blocks the
worker and pastes your Spring Boot log. By hand: open the app with `npm run dev`, stop the dev
server, then paste a log. It still parses.

## 1.1: Richer entries (branch `feature/richer-entries`)

Closes the gaps found against the earlier AI Studio prototype. Acceptance criteria, each covered
by `npm run test:e2e` where it can be automated:

- [ ] Raw log on the left, parsed output on the right, updating as you type with no button.
      **Hide ←** gives the output the full width.
- [ ] Paste `src/test/fixtures/spring-boot.log`: the badge says **Java / Spring**, 8 entries.
      Each card shows thread, PID and logger chips.
- [ ] The two JSON payloads are pretty-printed blocks with **Pretty / Raw** and **Copy JSON**.
      The toolbar's **{ } Pretty JSON** switch turns them back into plain text.
- [ ] The ERROR card shows **Stack trace (12 lines)**, already open.
- [ ] Sample **HTTP request**: method badge, URL with **Copy URL**, redirect path, and a header
      table with a working **Filter headers** box.
- [ ] Search for `userId`: matches inside JSON blocks are highlighted.
- [ ] The theme picker offers Midnight, Zinc, Dracula, Nord, Monokai and Light, and the choice
      survives a reload.
- [ ] A 9 MB file opens in under a second and starts in the **Compact** view. The left panel shows
      the file name instead of the text.

Screenshots: `docs/screenshots/` (refresh with `npm run screenshots`).

## Broken lines and fixes (branch `fix/json-repair`)

Paste this JSON log (Jes's example is line 3):

```
{"time":"2026-03-01T10:15:03.120Z","level":"info","msg":"Server listening","port":8080}
{"time":"2026-03-01T10:15:04.002Z","level":"info","msg":"GET /api/orders",status":200,"durationMs":18,"requestId":"req_7f3a"}
{"time":"2026-03-01T10:15:05.310Z","level":"warn","msg":"Slow query","durationMs":812,}
```

- [ ] The toolbar says "2 lines need a look"; clicking it shows only those two lines.
- [ ] Line 2 is shown exactly as pasted, with an amber "Broken JSON" note and the suggested
      change "Added the missing opening quote of key "status"". Nothing is fixed yet.
- [ ] **Fix this line** shows the parsed entry (INFO, `GET /api/orders`, status/durationMs/requestId)
      with a blue "Fixed" note. **Compare with original** shows both texts; **Undo fix** reverts.
- [ ] The × on a "Fixed" note dismisses it, leaving only the Fixed pill in the card header;
      clicking the pill brings the note back.
- [ ] **Auto-fix** is off by default. Turning it on fixes both lines and each says "Auto-fixed".
- [ ] Compact view shows "Issue" or "Fixed" in words on those rows.
- [ ] Other formats: a logfmt line with an unclosed quote, an access log line with a cut-off user
      agent, a line with terminal colour codes and a message with `{"id": 7,}` each get a fix; a
      syslog line with `<999>` and a cut-off Spring Boot header get a reason and no fix.
- [ ] The issue bar reads "2 lines need a look, 2 fixable". **Next** jumps to each flagged line in
      turn ("1 of 2", "2 of 2") and outlines it. **Fix all** fixes both; **Undo all** undoes both.
- [ ] **Compare with original** highlights the added quote before `status`. **Copy fixed line**
      copies the repaired text.
- [ ] Turn Auto-fix on, reload, paste again: it is still on.
- [ ] Paste a pretty-printed JSON log (one object over several lines): one entry per object.
- [ ] Automated: `e2e/fixes.spec.ts`, `src/parsing/repairJson.test.ts`, `src/parsing/issues.test.ts`.
- Screenshots: `docs/screenshots/json-fix-midnight.png`, `docs/screenshots/json-fix-light.png`.

## Privacy sweep

Run before pushing anything:

```sh
git log --format='%an <%ae>' | sort -u          # only the GitHub noreply address
git grep -nIE '@(gmail|yahoo|outlook|hotmail)\.' # no personal emails
git grep -nIE '(api[_-]?key|secret|token|password)\s*[:=]' -- ':!*.test.ts'
```

The last two commands should print nothing. Test files are excluded because they deliberately use strings like
`secret-token-123` to prove they are not leaked.

## Known limitations

- CI has never run on GitHub, because the repo hasn't been pushed.
- Timestamps are shown as written; there is no time zone conversion or sorting by time.
- Syslog RFC 3164 timestamps have no year, so they are shown as is.
- In a Python traceback, the final `ValueError: …` line (no dots, no indentation) starts a new
  entry instead of joining the trace.
