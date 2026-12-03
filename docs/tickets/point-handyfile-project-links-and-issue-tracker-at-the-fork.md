---
status: open
priority: low
created: 2026-12-03
started: null
completed: null
---

# Point HandyFile project links and issue tracker at the fork

The About page (`src/components/settings/about/AboutSettings.tsx:74`), the README, `llm_client.rs` referer headers, and the Nix `meta.homepage` still point at upstream `github.com/cjpais/Handy`.

Consequence: a HandyFile user following the in-app project link lands on a repository whose maintainer does not support this fork, and the fork has no issue tracker of its own.

Next action: decide which surfaces should point at `github.com/darkcrou/HandyFile` (About page, README, `meta.homepage`), which should keep upstream attribution (MIT credit, brand clause, fork-of note), and whether a fork-specific issue tracker is advertised at all.

Deliberately out of scope for [docs/plans/2026-12-03-handyfile-identifier-and-rebrand.md](../plans/2026-12-03-handyfile-identifier-and-rebrand.md), which changes identity but leaves every link untouched.
