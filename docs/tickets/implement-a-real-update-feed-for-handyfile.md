---
status: open
priority: medium
created: 2026-12-03
started: null
completed: null
---

# Implement a real update feed for HandyFile

Follow-up to the updater hazard ticket. Update checking is being made inert in the fork (no endpoint, checks forced off) because there is no HandyFile release feed, no CI, and no keypair of our own.

This ticket is the proper implementation, once a release story exists:

- Generate a HandyFile minisign keypair (bun run tauri signer generate) and store the private key outside the repo.
- Host a latest.json feed and set plugins.updater.endpoints to it.
- Wire the feed into whatever release mechanism replaces the deleted .github/workflows/ (see the salvaged recipe in BUILD.md).
- Re-enable the checks that were neutralised, including the tray item and footer control.
- Consider whether the portable-install path needs its own asset resolution.

Depends on: the upstream sync policy ticket, because a release feed implies deciding which version the fork calls its own.
