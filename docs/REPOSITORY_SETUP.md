# Repository setup handoff

This checklist records remote GitHub settings that cannot be created or verified by local project work. Nothing in this document claims that a remote repository, Pages deployment, or Release currently exists.

## About

Use this repository description:

> A privacy-first browser tool that checks your project for secrets, debug leftovers, large files, and missing repository essentials before you push.

Add these repository topics:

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

After the repository has been created and the accepted code has been pushed:

1. Open **Settings > Pages**.
2. Select **GitHub Actions** as the build and deployment source if GitHub does not select it automatically.
3. Run the **Deploy to GitHub Pages** workflow manually, or merge an accepted change to `main`.
4. Verify assets and browser refresh behavior under `/pushready/`.
5. Only then describe the following URL as live:

   https://kanadek.github.io/pushready/

## v0.1.0 publication

Before creating a tag or GitHub Release:

1. Run every command in the README quality-check section from a clean install.
2. Replace every `PENDING_FINAL_VERIFICATION` value in [RELEASE_NOTES_v0.1.0.md](./RELEASE_NOTES_v0.1.0.md) with observed results.
3. Confirm that `docs/screenshot-home.png`, `docs/screenshot-results.png`, and `docs/screenshot-mobile.png` came from the accepted local build.
4. Inspect the final diff and test fixtures for real sensitive information.
5. Repeat the browser Network-panel privacy check with a safe fixture.
6. Confirm that the demo is actually reachable before removing placeholder wording from the README.
7. Create the tag and Release through the maintainer's normal reviewed process.

The `.github/release.yml` file only organizes GitHub-generated release notes. It does not publish anything by itself.
