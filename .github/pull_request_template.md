## Summary

Describe the user-visible problem and the focused change that addresses it.

## Related issue

Link an issue or explain why one is not needed.

## Verification

List the checks you ran and their observed results. Do not paste invented or stale results.

- [ ] `npm run lint`
- [ ] `npm run format:check`
- [ ] `npm run typecheck`
- [ ] `npm run test`
- [ ] `npm run test:e2e`
- [ ] `npm run build`

If a check is not relevant or could not run, explain why.

## Product checklist

- [ ] The scanning core remains independent from React.
- [ ] Rule behavior is deterministic and covered by positive and negative tests.
- [ ] Fixtures and examples use only clearly invalid synthetic credentials.
- [ ] Sensitive text is redacted before UI state and report export.
- [ ] The change adds no project-content upload, backend, telemetry, remote asset, or third-party script.
- [ ] English and Simplified Chinese copy are both updated where needed.
- [ ] Keyboard access, focus visibility, non-color cues, and reduced motion were considered.
- [ ] Browser differences and scan limits are handled honestly.
- [ ] Documentation and screenshots are updated for visible behavior.

## Screenshots

Attach before and after images for visual changes. Use only safe example data.

## Risks and follow-up

Call out privacy, security, compatibility, accessibility, performance, or migration concerns.
