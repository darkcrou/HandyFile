---
status: in-progress
priority: medium
created: 2026-12-03
started: 2026-12-03
completed: null
---

# Fork builds would self-update into upstream Handy releases

src-tauri/tauri.conf.json (plugins.updater, lines ~80-85) still points the Tauri updater at https://github.com/cjpais/Handy/releases/latest/download/latest.json and carries cjpais' minisign pubkey.

Consequence: a HandyFile build polls upstream's release feed, finds a newer upstream version, and the signature check PASSES because the key is upstream's own. The fork silently replaces itself with upstream Handy. This is a correctness hazard, not cosmetics.

Current mitigations are indirect: HANDY_DISABLE_UPDATER=1 (documented for Nix) and the persisted updater setting in the UI.

Next action: decide between
(a) disabling the updater for fork builds (and documenting it), or
(b) repointing endpoints at a HandyFile release feed with a newly generated keypair (bun run tauri signer generate).

Depends on the release story: the signing secrets referenced by the deleted `.github/workflows/build.yml` are upstream's and do not transfer.
