# Contributing to PushReady

Thanks for helping make pre-push reviews clearer and safer. Focused bug reports, rule improvements, documentation changes, accessibility fixes, and tests are welcome.

## Before you start

- Search existing issues before opening a new one.
- Open an issue before a broad architectural change or a new product feature.
- Keep v0.2.0 and v0.3.0 roadmap work out of v0.1.0 pull requests unless maintainers explicitly move that scope forward.
- Use only clearly invalid fake credentials in examples, fixtures, screenshots, and bug reports.
- Report possible vulnerabilities privately by following [SECURITY.md](./SECURITY.md).

Participation in this project is governed by the [Code of Conduct](./CODE_OF_CONDUCT.md).

## Development setup

PushReady requires Node.js 22 and npm.

```bash
npm ci
npm run dev
```

The application must remain browser-only. Do not add a backend, analytics, telemetry, remote fonts, CDN assets, third-party scripts, accounts, or paid APIs.

## Project principles

- Keep scanning logic independent from React.
- Give every rule a stable `ruleId`.
- Make scan results deterministic and testable.
- Redact sensitive values before they reach UI state or report exporters.
- Never persist selected file contents in browser storage.
- Keep language strings centralized and update both English and Simplified Chinese.
- Preserve keyboard access, visible focus, non-color status cues, WCAG AA text contrast, and reduced-motion behavior.
- Treat one unreadable file as a skipped file, not a failed scan.
- Do not directly modify a user's selected project.

## Working on a rule

A rule change should include:

1. A stable rule ID and localized title, explanation, and remediation text.
2. A narrow matcher or analyzer that avoids broad false positives.
3. Positive and negative unit tests.
4. Invalid fixtures only.
5. Verification that UI and exported snippets stay redacted.
6. Documentation updates if behavior or limitations change.

For PR002, prefer high-confidence signatures. Broader secret hunting belongs in tools such as GitHub Secret Scanning, Gitleaks, and TruffleHog.

## Quality checks

Run the relevant focused tests while developing, then run the full project checks:

```bash
npm run lint
npm run format:check
npm run typecheck
npm run test
npm run test:e2e
npm run build
```

Use `npm run test:coverage` when reviewing coverage locally. Playwright may use equivalent browser `File` objects when an operating system folder picker cannot be automated.

## Pull requests

- Keep the pull request focused and explain the user-visible reason for the change.
- Link related issues.
- Describe test coverage and manual verification.
- Include screenshots for visible UI changes.
- Call out privacy, security, compatibility, or performance tradeoffs.
- Do not include generated reports, local browser profiles, test artifacts, or real project data.
- Confirm that new dependencies are necessary and compatible with the MIT-licensed project.

Maintainers may ask to split unrelated changes so each review remains understandable.
