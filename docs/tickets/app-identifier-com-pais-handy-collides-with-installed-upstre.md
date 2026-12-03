---
status: open
priority: medium
created: 2026-12-03
started: null
completed: null
---

# App identifier com.pais.handy collides with installed upstream Handy

src-tauri/tauri.conf.json:5 sets identifier to com.pais.handy, identical to upstream Handy.

Consequence: on macOS the two apps share a bundle identifier, so LaunchServices treats them as one application and they share the app-data container. tauri-plugin-store settings (shortcuts, model choice, audio device, dictionary) therefore clobber each other, and the updater plus tauri_plugin_single_instance can route a second-instance invocation (--toggle-transcription and friends) to the wrong binary.

Next action: choose a fork-specific identifier, then audit every hardcoded reference to the old one (code, nix packaging, flake.nix, docs) and decide whether existing settings need migrating or can be abandoned. Coordinate with the updater ticket - both touch the same config block.
