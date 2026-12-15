# Pretty Fast Logs

Paste a log, drop a file, and read it nicely formatted: timestamps lined up, levels colour-coded,
stack traces folded under the line that caused them, and search that keeps up with a 10 MB file.

Everything runs in your browser. Logs are never uploaded, and there is no backend, no tracking
and no analytics.

![A Spring Boot log in Pretty Fast Logs: raw text on the left, cards with thread, PID and logger chips and pretty-printed JSON on the right](docs/screenshots/spring-boot-midnight.png)

## Features

- **Live, side by side.** Paste on the left; parsed entries appear on the right as you type.
- **Automatic format detection** for the formats below, with a plain-text fallback for any line
  that doesn't fit.
- **Java-friendly.** Spring Boot, Logback and Log4j lines get thread, PID and logger chips, and
  stack traces stay with the line that caused them.
- **JSON inside messages** (`payload: {...}`) is pretty-printed, with a raw view and copy button.
- **HTTP requests** in a log line get a method badge, the URL and a filterable header table.
- **Fast on big files.** Parsing runs in a Web Worker and the list is virtualized, so a 10 MB file
  opens in well under a second. Big logs start in a compact one-line view.
- **Search** across whole entries, with match-case and regular-expression options and highlighted
  matches. Press <kbd>/</kbd> to jump to the search box.
- **Level filters** with counts for every level that appears.
- **Export** what you're looking at as JSON, CSV or plain text.
- **Six themes:** Midnight, Zinc, Dracula, Nord, Monokai and Light.

## Supported formats

| Format      | Example                                                            |
| ----------- | ------------------------------------------------------------------ |
| JSON lines  | `{"time":"…","level":"info","msg":"Server listening","port":8080}` |
| logfmt      | `time=… level=warn msg="disk almost full" used=91%`                |
| Access logs | Nginx/Apache common and combined formats                           |
| Syslog      | RFC 5424, RFC 3164 and classic `/var/log/syslog` lines             |
| Java        | Spring Boot, Logback and Log4j layouts, with stack traces          |
| Plain text  | Anything with a timestamp and/or a level                           |

JSON lines covers most structured loggers (pino, bunyan, winston, zap, Serilog and others),
including numeric pino levels and epoch timestamps. Missing a format? Use **Request a log format**
in the app footer.

## Getting started

You need Node.js 22.12 or newer (`.nvmrc` pins the version CI uses).

```sh
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

### Scripts

| Command              | What it does                                        |
| -------------------- | --------------------------------------------------- |
| `npm run dev`        | Start the dev server                                |
| `npm run build`      | Typecheck and build a static site into `dist/`      |
| `npm run preview`    | Serve the production build locally                  |
| `npm test`           | Run the unit and component tests once               |
| `npm run test:watch` | Run tests in watch mode                             |
| `npm run lint`       | ESLint (typescript-eslint, strict and type-checked) |
| `npm run format`     | Format everything with Prettier                     |
| `npm run check`      | Lint, format check, typecheck, tests and build      |

The build uses relative paths, so `dist/` can be served from any static host or sub-path.

## How it works

```
text ──▶ Web Worker ──▶ detectFormat ──▶ line parsers ──▶ entries ──▶ filter ──▶ virtualized list
                         (sample of       (json, logfmt,     (+ stack     (level,
                          200 lines)       access, syslog,    traces)      search)
                                           plain fallback)
```

- `src/parsing/`: pure, synchronous parsers and format detection. No DOM, fully unit tested.
- `src/worker/`: the Web Worker, a small promise-based client, and a React hook around it.
- `src/lib/`: filtering, export, theme and input helpers.
- `src/components/`: the React UI.

Detection samples the first 200 non-blank lines and picks a structured format only when at least
60% of them match it. Each line is then parsed with that format; lines that don't match fall back
to the plain-text parser, and indented or stack-trace-looking lines join the previous entry.

## Privacy

Pretty Fast Logs makes no network requests with your data. Files are read with the browser's File
API, parsed in a Web Worker on your machine, and exports are generated locally. Feedback links open
a GitHub issue form that is prefilled with only the app version and the detected format, never with
log content.

## Feedback and contributing

Found a bug or a log that isn't parsed well? Open an issue using the links in the app footer, or
see [CONTRIBUTING.md](CONTRIBUTING.md). Please redact anything sensitive from example logs.

## License

[MIT](LICENSE) © Jes
