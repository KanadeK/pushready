# Security policy

PushReady handles potentially sensitive project files, so privacy and safe redaction are part of its core design.

## Supported versions

The project is currently preparing v0.1.0. Until a release is published, security fixes target the default branch. After publication, the latest released minor line will receive security fixes where practical.

| Version or branch | Status                              |
| ----------------- | ----------------------------------- |
| Default branch    | Pre-release development             |
| v0.1.x            | Supported after v0.1.0 is published |
| Older versions    | Not supported                       |

## Report a vulnerability

Please do not open a public issue for a vulnerability.

Use GitHub's private [security advisory form](https://github.com/KanadeK/pushready/security/advisories/new). If private vulnerability reporting is not available, contact the maintainer through the [KanadeK GitHub profile](https://github.com/KanadeK) and request a private channel without disclosing vulnerability details publicly.

Include:

- The affected version, commit, or demo URL
- Reproduction steps or a minimal safe proof of concept
- Expected and observed behavior
- Potential impact
- Suggested remediation, if known

Do not attach real credentials, private repositories, personal data, or unredacted project files. Replace sensitive values with safe invalid examples.

Maintainers will acknowledge a report when possible, investigate it, and coordinate a fix and disclosure appropriate to the impact. Please allow time for remediation before public discussion.

## Security scope

High-priority examples include:

- Selected file content leaving the browser without an explicit user action
- Complete secrets reaching UI state, logs, browser storage, or exported reports
- Cross-site scripting through file names or selected file content
- Unexpected persistence of project content
- Dependency vulnerabilities that affect the static application

The heuristic scanner can miss secrets and can report safe text. A clean scan is not a security certification. GitHub Secret Scanning, Gitleaks, TruffleHog, and professional review remain appropriate for deeper coverage.

PushReady's guarantees apply only to its own application code. Browsers, extensions, operating systems, hosting infrastructure, and other installed software are outside the project security boundary.
