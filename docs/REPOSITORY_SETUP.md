# Repository publication record

This document records the repository settings and publication checks used for PushReady v0.1.0.

## About

The repository uses this description:

> A privacy-first browser tool that checks your project for secrets, debug leftovers, large files, and missing repository essentials before you push.

The repository uses these topics:

```text
developer-tools
github
git
security
privacy
local-first
preflight
static-analysis
react
typescript
github-pages
open-source
```

## Recommended repository settings

1. Confirm that the default branch is `main`.
2. Enable private vulnerability reporting under **Settings > Security**.
3. Enable Dependabot alerts and security updates if they fit the maintainer's policy.
4. Add branch protection or a ruleset that requires the CI jobs before merging.
5. Keep secret scanning and push protection enabled where the GitHub plan supports them.

PushReady is not a replacement for these server-side controls.

## GitHub Pages

The local Vite configuration uses a relative base path. The Pages workflow builds `dist`, uploads the official Pages artifact, and deploys it with GitHub's official actions.

The published repository uses GitHub Actions as the Pages source. The release acceptance check verifies:

1. The official Pages artifact workflow succeeds.
2. The homepage and static assets return HTTP 200 under `/pushready/`.
3. The built-in demo produces the expected report online.
4. The browser console has no resource path errors.

Live site: https://kanadek.github.io/pushready/

## v0.1.0 publication

The tag and GitHub Release are created only after:

1. A clean install and every README quality command pass.
2. [RELEASE_NOTES_v0.1.0.md](./RELEASE_NOTES_v0.1.0.md) contains observed results rather than placeholders.
3. The three committed screenshots are confirmed as captures from the accepted build.
4. The final diff and fixtures contain no real sensitive information.
5. The runtime network check confirms that scanning initiates no app or cross-origin requests.
6. CI, Pages deployment, and the live demo acceptance check all pass for the final `main` SHA.
7. The tag SHA and final `main` SHA match exactly.

The `.github/release.yml` file only organizes GitHub-generated release notes. It does not publish anything by itself.
