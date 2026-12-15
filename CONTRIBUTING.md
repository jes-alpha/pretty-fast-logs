# Contributing

Thanks for helping out. Bug reports, format requests and pull requests are all welcome.

## Reporting issues

Use the issue forms on GitHub (the footer of the app links straight to them). If an issue is about
parsing, include a few lines that show the problem, **with anything sensitive removed or made up**.

## Development

```sh
npm install
npm run dev
```

Before opening a pull request, run:

```sh
npm run check
```

That runs ESLint, the Prettier check, the TypeScript build, the tests and a production build. CI
runs the same steps.

## Adding a log format

1. Write tests first in `src/parsing/<format>.test.ts`: real-looking but invented lines, plus lines
   the parser must reject.
2. Add a parser in `src/parsing/<format>.ts` that returns a `ParsedLine` or `null`.
3. Register it in `STRUCTURED_PARSERS` in `src/parsing/detect.ts` and add the name to
   `LOG_FORMATS` in `src/parsing/types.ts`.
4. Add a label in `src/components/formatLabels.ts` and a sample in `src/samples.ts`.

## Branches

- `main` holds released code; `develop` is where work lands.
- Branch from `develop` as `feature/<short-name>` and open the pull request against `develop`.

## Ground rules

- No real logs, secrets or personal data in code, tests or fixtures.
- No network calls with user data, and no analytics.
