---
status: done
priority: medium
created: 2026-12-03
started: 2026-12-03
completed: 2026-12-03
---

# Fork builds would self-update into upstream Handy releases

> **Resolved.** The updater endpoint and public key were removed and update checking is
> forced off; see Notes. Remaining updater work lives in
> `implement-a-real-update-feed-for-handyfile.md`. The paragraphs below describe the state
> before the fix and are kept as the intake record.

src-tauri/tauri.conf.json (plugins.updater, lines ~80-85) still points the Tauri updater at https://github.com/cjpais/Handy/releases/latest/download/latest.json and carries cjpais' minisign pubkey.

Consequence: a HandyFile build polls upstream's release feed, finds a newer upstream version, and the signature check PASSES because the key is upstream's own. The fork silently replaces itself with upstream Handy. This is a correctness hazard, not cosmetics.

Current mitigations are indirect: HANDY_DISABLE_UPDATER=1 (documented for Nix) and the persisted updater setting in the UI.

Next action: decide between
(a) disabling the updater for fork builds (and documenting it), or
(b) repointing endpoints at a HandyFile release feed with a newly generated keypair (bun run tauri signer generate).

Depends on the release story: the signing secrets referenced by the deleted `.github/workflows/build.yml` are upstream's and do not transfer.

## Notes

- Fixed in 0736961 and 1fbe822: plugins.updater (endpoint + upstream pubkey) removed, FORK_UPDATER_DISABLED forces checking off in settings.rs so footer/tray/command/toggle all go inert without rewriting the stored preference, frontend lock query fails closed, disabled reason corrected in the backend and 26 locales, README signature section dropped. Verified with 279 Rust tests, updaterConfig.test.ts, settingsStore.test.ts, portableInstaller.test.ts, ESLint, Prettier, cargo fmt. Release builds still fail on createUpdaterArtifacts (separate ticket); a real feed is tracked in implement-a-real-update-feed-for-handyfile.
