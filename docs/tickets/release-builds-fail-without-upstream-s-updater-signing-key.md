---
status: open
priority: medium
created: 2026-12-03
started: null
completed: null
---

# Release builds fail without upstream's updater signing key

src-tauri/tauri.conf.json sets bundle.createUpdaterArtifacts: true, and plugins.updater.pubkey is upstream's. The installed Tauri CLI contains the error string 'A public key has been found, but no private key. Make sure to set TAURI_SIGNING_PRIVATE_KEY environment variable.', which indicates tauri build fails at the bundling step on every platform for this fork, not only on Windows.

This was NOT verified empirically - no src-tauri/target/ exists, so a full Rust build was not run. Confirm it first with a real build, then decide the fix.

Relevant CLI strings: 'Updater signing is skipped due to --no-sign flag.' and '--no-sign flag detected: Signing will be skipped.' - so --no-sign currently avoids the failure, which is why the Windows instructions use it.

Interaction: removing plugins.updater.pubkey (as the updater hazard ticket may do) changes which error the bundler hits, so land that first or handle both together.

Next action: run a full build with TAURI_SIGNING_PRIVATE_KEY unset and record the actual failure. Then choose between gating createUpdaterArtifacts on the presence of a key, generating a HandyFile keypair (see the update feed ticket), or dropping the updater artifacts entirely.
