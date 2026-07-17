<p align="center">
  <img src="./public/pushready-logo.svg" width="88" height="88" alt="PushReady logo">
</p>

<h1 align="center">PushReady</h1>

<p align="center"><strong>Check your project before you push.</strong></p>

<p align="center">
  A privacy-first browser tool that checks your project for secrets, debug leftovers, large files, and missing repository essentials before you push.
</p>

<p align="center">
  <a href="./README.zh-CN.md">简体中文</a>
  ·
  <a href="https://kanadek.github.io/pushready/">Demo placeholder</a>
  ·
  <a href="./docs/PRIVACY.md">Privacy</a>
</p>

> [!NOTE]
> The demo URL is reserved for GitHub Pages. It is not a claim that the site is currently deployed.

![PushReady scan results](./docs/screenshot-results.png)

## Why PushReady

PushReady is a local-first pre-push check for the mistakes that are easy to miss during a release: a committed `.env` file, an invalid test credential that looks real, a forgotten `console.log`, conflict markers, oversized assets, local databases, or missing repository basics.

Choose or drop a project folder, review an actionable report, and export the result as Markdown or JSON. PushReady never modifies the selected project.

## Features

- Browser-only folder scanning with a folder picker and directory drag and drop
- Stable checks for credentials, conflict markers, debug leftovers, large files, repository essentials, and other publishing risks
- A readiness score with Ready, Review, Risky, and Stop states
- Severity and rule filters, path search, expandable findings, and one-click path copying
- Redacted snippets that never intentionally expose a complete detected secret
- Markdown and JSON report export with a stable report structure
- Technology-aware `.gitignore` suggestions that preserve the existing file and show additions only
- Built-in deterministic example project for a quick product tour
- English and Simplified Chinese interface
- Dark, light, and system themes
- Keyboard-friendly controls and reduced-motion support

## Privacy promise

All project checks run in your browser. PushReady does not upload, save, or telemeter selected files.

- No backend, database, account, analytics, remote font, CDN asset, or third-party script
- No project contents in `localStorage`, `sessionStorage`, or IndexedDB
- Only language and theme preferences may be stored in `localStorage`
- Sensitive snippets are redacted before they enter UI state or an exported report
- PushReady does not directly change files in the selected folder

This promise covers PushReady's own code. Your browser, browser extensions, operating system, and other installed software are outside PushReady's security guarantee. See the [privacy details](./docs/PRIVACY.md).

## Use PushReady

1. Open the app and select **Choose project folder**, or drag a folder into the scan area.
2. Keep the tab open while PushReady reads supported files locally.
3. Review the readiness score, scan counts, and findings.
4. Filter by severity or rule, search paths, and follow each remediation.
5. Copy any proposed `.gitignore` additions. PushReady does not write them for you.
6. Export a Markdown or JSON report if you want a review artifact.
7. Choose another folder to run a fresh scan.

If the browser does not support folder drag and drop, use the folder selection button. You can also choose **Try the example project** without granting folder access.

### Scan boundaries

- Up to 5,000 files are processed per scan.
- Text content is read only for files up to 2 MB.
- Files larger than 5 MB are still recorded as large-file candidates without reading their content.
- Common binary formats are skipped.
- Paths are normalized to forward slashes.
- A single unreadable file is skipped without stopping the remaining scan.
- Default ignored directories include `.git`, `node_modules`, `dist`, `build`, `coverage`, `.next`, `.nuxt`, `.output`, `vendor`, `target`, `bin`, `obj`, `.cache`, `.vite`, `.idea`, and `.vscode`.
- `.vscode/settings.json`, `.vscode/tasks.json`, and `.vscode/launch.json` remain eligible for checks.

The result reports processed, ignored, and skipped counts. When a limit is reached, PushReady says so instead of presenting the scan as complete.

## Checks

| Rule  | Default severity  | What it checks                                                                                       |
| ----- | ----------------- | ---------------------------------------------------------------------------------------------------- |
| PR001 | Critical          | Environment files such as `.env` and environment-specific variants, while allowing example templates |
| PR002 | Critical          | Conservative, high-confidence secret patterns and suspicious credential assignments                  |
| PR003 | Critical          | Plausible groups of Git merge conflict markers                                                       |
| PR004 | Warning or Notice | `debugger` and `console.log` calls, plus TODO and FIXME markers                                      |
| PR005 | Warning           | Files over 5 MB, with stronger guidance above 20 MB                                                  |
| PR006 | Warning           | Source map files in the project root or production locations                                         |
| PR007 | Warning           | Local database files such as SQLite, Access, and generic database files                              |
| PR008 | Warning or Notice | Logs, temporary files, backups, and operating system metadata                                        |
| PR009 | Warning or Notice | Missing root README, license, or `.gitignore` files                                                  |
| PR010 | Notice            | Archives, executables, libraries, and installer packages that deserve review                         |
| PR011 | Critical          | Likely credential files and private key material                                                     |

PR002 is deliberately conservative. Detected values are shortened to at most the first four and last four characters with the middle masked. Test and example credentials are intentionally invalid.

## Readiness score

The score starts at 100. Each critical finding deducts 20 points, each warning deducts 6, and each notice deducts 2. Per-rule caps prevent one repeated issue from dominating the entire score. The minimum score is 0.

| Score  | Status |
| ------ | ------ |
| 90-100 | Ready  |
| 70-89  | Review |
| 40-69  | Risky  |
| 0-39   | Stop   |

The score is a release-readiness prompt, not a security certification.

## Browser compatibility

| Browser environment                     | Folder selection                        | Folder drag and drop | Notes                                                                 |
| --------------------------------------- | --------------------------------------- | -------------------- | --------------------------------------------------------------------- |
| Current Chromium-based desktop browsers | Supported through `webkitdirectory`     | Supported            | Recommended experience                                                |
| Current Safari desktop versions         | Supported through `webkitdirectory`     | Varies by version    | Use the selection button if dropping a directory is unavailable       |
| Firefox desktop versions                | Capability varies by version            | May be unavailable   | Use the selection button when the browser exposes directory selection |
| Mobile browsers                         | Depends on browser and operating system | Commonly limited     | Desktop is recommended for full projects                              |

Directory APIs are not standardized uniformly across browsers. PushReady detects available capabilities and keeps the selection button as the fallback where supported.

## Local development

Prerequisites:

- Node.js 22
- npm

```bash
git clone https://github.com/KanadeK/pushready.git
cd pushready
npm ci
npm run dev
```

Vite uses a relative base path, so the production build works under the `/pushready/` GitHub Pages project path.

## Quality checks

```bash
npm run lint
npm run format:check
npm run typecheck
npm run test
npm run test:coverage
npm run test:e2e
npm run build
npm run verify
```

Playwright uses browser-controlled file objects for flows that cannot automate an operating system folder picker. No fixture may contain a working credential.

## Limitations and alternatives

- PushReady is a heuristic checker. False positives and false negatives are possible.
- It cannot prove a repository is safe and does not replace a professional security audit.
- Use GitHub Secret Scanning, [Gitleaks](https://github.com/gitleaks/gitleaks), or [TruffleHog](https://github.com/trufflesecurity/trufflehog) for deeper secret detection and repository-history coverage.
- Browser file APIs differ by browser and operating system, especially for directory drag and drop.
- Ignored directories are not scanned by default, apart from the three allowed VS Code configuration files listed above.
- Large projects are constrained by the 5,000-file limit and 2 MB text-read limit.
- PushReady scans the files the browser makes available. It does not inspect Git history, remote branches, submodule history, deleted content, or server-side repository settings.
- Browser extensions, the browser itself, the operating system, and installed software remain outside PushReady's guarantee.

Treat a clean result as a focused review aid, not permission to skip your normal security and release process.

## Roadmap

The roadmap describes planned scope. It does not announce a deployment or release.

### v0.1.0

- Browser-only folder scanning
- Built-in pre-push rules
- Readiness score
- Markdown and JSON reports
- `.gitignore` suggestions
- Chinese and English UI

### v0.2.0

- Custom ignore rules
- ZIP project scanning
- Shareable rule presets
- More framework detection

### v0.3.0

- Optional CLI
- SARIF export
- Git pre-push hook
- GitHub Action integration

Features listed for v0.2.0 and v0.3.0 are roadmap items only and are outside the v0.1.0 implementation.

## Contributing

Issues and focused pull requests are welcome. Read [CONTRIBUTING.md](./CONTRIBUTING.md), follow the [Code of Conduct](./CODE_OF_CONDUCT.md), and report vulnerabilities through the process in [SECURITY.md](./SECURITY.md).

If PushReady earns a place in your release checklist, consider starring the repository so it is easy to find again.

## License

PushReady is available under the [MIT License](./LICENSE).
