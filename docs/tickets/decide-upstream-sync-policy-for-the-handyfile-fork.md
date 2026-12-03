---
status: open
priority: medium
created: 2026-12-03
started: null
completed: null
---

# Decide upstream sync policy for the HandyFile fork

The fork has no declared policy for pulling updates from upstream (cjpais/Handy). The maintainer uses Handy daily and intends to bring in upstream updates, but has not decided how often or by what mechanism, and has no strong opinion yet.

Open questions to settle when discussed:

- Merge vs. rebase vs. cherry-pick when bringing upstream changes in.
- Whether an 'upstream' git remote is added (today only 'origin' -> git@github.com:darkcrou/HandyFile.git exists).
- Cadence: on-demand only, or periodic (e.g. before a release, or monthly review of upstream tags).
- How to resolve conflicts against fork-local divergence, and whether rebranding changes should live in a separate commit series that is easy to replay.
- Whether the fork tracks upstream tags/releases at all, or only selected fixes.

Consequence: the answer determines what AGENTS.md says about where changes belong, and whether a rebrand-commit series is worth structuring now.

Ordering: folded into [app-identifier-com-pais-handy-collides-with-installed-upstre.md](app-identifier-com-pais-handy-collides-with-installed-upstre.md), whose rebrand question settles it; it in turn blocks [implement-a-real-update-feed-for-handyfile.md](implement-a-real-update-feed-for-handyfile.md).
