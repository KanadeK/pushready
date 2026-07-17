# PushReady v0.1.0 release notes

The public demo and its static assets were verified after deployment to GitHub Pages. The v0.1.0 tag and GitHub Release are created only after the final `main` commit passes CI, Pages deployment, and online acceptance checks.

## Project introduction

PushReady is a privacy-first browser tool that checks a project for secrets, debug leftovers, merge conflicts, large files, local data, temporary artifacts, and missing repository essentials before a push.

The project is a static Vite, React, and TypeScript application. Scanning logic is independent from the React interface so rule behavior, scoring, exports, and `.gitignore` suggestions can be tested deterministically.

## Core features

- Folder selection through `webkitdirectory` with directory drag and drop where available
- Local scanning with progress, cancellation, ignored and skipped counts, and clear scan limits
- Stable PR001 through PR011 checks with critical, warning, and notice findings
- Redacted snippets, file paths, line numbers, explanations, and concrete remediation
- Readiness score with Ready, Review, Risky, and Stop states
- Finding filters, rule filters, path search, sorting, expansion, and path copying
- Markdown and JSON report export
- Technology-aware `.gitignore` suggestions that do not modify the selected project
- Deterministic built-in example project
- English and Simplified Chinese UI
- Dark, light, and system themes

## Privacy characteristics

Selected files stay in the browser. PushReady has no backend, database, account, analytics, telemetry, remote asset, or third-party script. Project contents are not placed in browser storage, and suspicious snippets are redacted before UI state or export.

The guarantee covers PushReady's own code. Browsers, extensions, operating systems, hosting infrastructure, and installed software are outside its security boundary. See [PRIVACY.md](./PRIVACY.md).

## How to use it

1. Open the static app.
2. Select a project folder or drop a directory into the scan area.
3. Use the example project if you want to explore without granting folder access.
4. Review counts, score, findings, and `.gitignore` suggestions.
5. Export a Markdown or JSON report if needed.
6. Apply changes in your own editor, then run the scan again.

## Known limitations

- Rules are heuristic and can produce false positives or false negatives.
- PushReady does not replace GitHub Secret Scanning, Gitleaks, TruffleHog, or professional security review.
- Directory selection and drag-and-drop support vary across browser and operating system versions.
- Default ignored directories are not scanned, apart from the documented VS Code file exceptions.
- A scan processes at most 5,000 files and reads text content only up to 2 MB per file.
- Git history, deleted content, remote branches, submodule history, and server-side settings are outside the scan.
- Operating system folder pickers cannot be fully automated in every Playwright environment, so equivalent browser File objects are used where required.

## Verification results

These results were observed from the completed local tree and published site on 2026-07-17.

| Verification                            | Final result                                                                                    |
| --------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Node version                            | Passed on Node.js v22.23.1; local shell also verified with v24.18.0                             |
| npm version                             | 11.16.0                                                                                         |
| `npm run lint`                          | Passed with zero warnings                                                                       |
| `npm run format:check`                  | Passed                                                                                          |
| `npm run typecheck`                     | Passed, including an exact Node.js 22 run                                                       |
| `npm run test`                          | Passed: 7 test files, 183 tests                                                                 |
| `npm run test:coverage`                 | Passed: 88.06% line coverage                                                                    |
| `npm run test:e2e`                      | Passed: 15 Chromium scenarios, including a real directory and a partial-scan coverage case      |
| `npm run build`                         | Passed with Vite 8.1.4 under Node.js 22                                                         |
| Runtime project-upload network requests | Zero Fetch, XHR, WebSocket, cross-origin, or write requests during a real local-directory scan  |
| Home screenshot                         | Verified real page capture: `docs/screenshot-home.png` at a 1920x1080 viewport                  |
| Results screenshot                      | Verified real report capture: `docs/screenshot-results.png` at a 1440x900 viewport              |
| Mobile screenshot                       | Verified real light-theme capture: `docs/screenshot-mobile.png` at a 390x844 viewport           |
| Real sensitive information audit        | No real secrets found; provider-shaped invalid fixtures are assembled from explicit fake pieces |
| GitHub Pages workflow                   | Passed with the official Pages artifact deployment actions                                      |
| Published HTTP responses                | HTTP 200 for the homepage, favicon, JavaScript bundle, and CSS bundle                           |
| Published browser acceptance            | Demo score 44/100, Risky, 2 critical, 2 warnings, and 2 notices; severity filtering passed      |
| Published console check                 | No browser console warnings, errors, or resource path failures                                  |

## Online demo

[Open the live GitHub Pages demo](https://kanadek.github.io/pushready/).

The site is deployed from the official GitHub Pages artifact workflow. It has no backend, and project scanning remains browser-only.

## Contributors

Bug reports, focused rule improvements, accessibility fixes, documentation corrections, and tests are welcome. Read [CONTRIBUTING.md](../CONTRIBUTING.md) and the [Code of Conduct](../CODE_OF_CONDUCT.md) before contributing. Report security issues privately through [SECURITY.md](../SECURITY.md).
