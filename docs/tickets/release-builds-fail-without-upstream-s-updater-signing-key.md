---
status: open
priority: medium
created: 2026-12-03
started: null
completed: null
---

# Release builds fail without upstream's updater signing key

src-tauri/tauri.conf.json sets bundle.createUpdaterArtifacts: true, and the installed Tauri CLI contains the error string 'A public key has been found, but no private key. Make sure to set TAURI_SIGNING_PRIVATE_KEY environment variable.', which indicates tauri build fails at the bundling step on every platform for this fork, not only on Windows.

This was NOT verified empirically - no src-tauri/target/ exists, so a full Rust build was not run. Confirm it first with a real build, then decide the fix.

Relevant CLI strings: 'Updater signing is skipped due to --no-sign flag.' and '--no-sign flag detected: Signing will be skipped.' - so --no-sign currently avoids the failure, which is why the Windows instructions use it.

Current state: commit 0736961 removed plugins.updater entirely (endpoints and pubkey) to stop the fork self-updating into upstream. createUpdaterArtifacts is still true with no pubkey configured, so the bundler probably now fails with 'failed to read pubkey from file' instead. Confirm which error actually occurs before choosing a fix.

Next action: run a full build with TAURI_SIGNING_PRIVATE_KEY unset and record the actual failure. Then choose between gating createUpdaterArtifacts on the presence of a key, generating a HandyFile keypair (see [implement-a-real-update-feed-for-handyfile.md](implement-a-real-update-feed-for-handyfile.md)), or dropping the updater artifacts entirely.

Ordering: no independent slot. Dropping createUpdaterArtifacts is undone by [implement-a-real-update-feed-for-handyfile.md](implement-a-real-update-feed-for-handyfile.md), so this is done with that ticket rather than before it.
