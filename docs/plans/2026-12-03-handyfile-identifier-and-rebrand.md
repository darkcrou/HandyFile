# HandyFile bundle identity and full internal rebrand

- Created: 2026-12-03
- Status: approved
- Finalized: 2026-12-03
- Links: [app-identifier-com-pais-handy-collides-with-installed-upstre](../tickets/app-identifier-com-pais-handy-collides-with-installed-upstre.md), [decide-upstream-sync-policy-for-the-handyfile-fork](../tickets/decide-upstream-sync-policy-for-the-handyfile-fork.md)

## Approved task context

- **Goal and scope:** Give the fork its own application identity so it can be installed and run
  beside upstream Handy without sharing settings, history, or single-instance routing, and carry
  that identity through the internals (crate name, binary name, environment variables, portable
  marker, log filename, Linux private-library directory, keyboard implementation). Chosen values:
  `identifier = "com.darkcrou.handyfile"`, `productName = "HandyFile"`. Existing data is **not**
  migrated: `~/Library/Application Support/com.pais.handy` belongs to the installed upstream Handy
  0.10.2 and is left untouched. Project links and issue-tracker URLs are out of scope for this plan.
- **Success criteria:**
  1. `src-tauri/tauri.conf.json` carries `com.darkcrou.handyfile` and `HandyFile`.
  2. No file outside the exclusion list in Ground Rules contains `com.pais.handy`, an `HANDY_`
     environment-variable name, `/usr/lib/Handy` (as a directory), `programs.handy`,
     `services.handy`, `HandyKeys`, or the `"Handy Portable Mode"` marker.
  3. The Rust suite, `cargo clippy`, ESLint, Prettier, and the frontend build all pass, and
     `bun install --frozen-lockfile` succeeds.
  4. Two new regression tests pass: one asserting the bundle identity is not upstream's, one
     asserting the NSIS template writes exactly the marker string the binary recognises.
  5. `docs/tickets/app-identifier-...md` links to this plan; the sync-policy ticket records that
     this work proceeded independently of it.
- **Context and decisions:**
  - The collision is live, not hypothetical: `/Applications/Handy.app` is upstream 0.10.2
    (`TeamIdentifier=UWFLB4GC25`) and `~/Library/Application Support/com.pais.handy` holds its
    live settings, `history.db`, and 65 recordings. Dev builds of this fork currently write into
    that same container.
  - The identifier drives the app-data directory, the log directory, the macOS LaunchServices
    identity and TCC grants, and single-instance routing (macOS:
    `tauri-plugin-single-instance-2.4.0/src/platform_impl/macos.rs:61-70` builds
    `/tmp/<identifier>_si.sock`; Linux: D-Bus ID defaults to it).
  - `productName` drives the `.app` name, the `.desktop` entry (`Handy.desktop`), deb/rpm/AppImage
    package filenames (`Handy_0.9.7_amd64.deb`), the NSIS display name and uninstall registry key,
    and the autostart entry name (`app.package_info().name` → `Handy.plist` on the legacy
    LaunchAgent path).
  - `productName` does **not** rename the executable. Tauri's `mainBinaryName` defaults to the
    cargo output binary (`node_modules/@tauri-apps/cli/config.schema.json`: "By default, Tauri uses
    the output binary from `cargo`"), so the shipped binary name follows
    `src-tauri/Cargo.toml`'s `name`. This is why item I2 renames the crate.
  - `/usr/lib/Handy` is a hardcoded rpath (`src-tauri/build.rs:19`) **and** a bundle destination
    (`src-tauri/tauri.conf.json:50,62`). Both move in I1 or Linux bundles load no libraries.
  - Portable mode already tolerates a marker change: `portable.rs:26-32` upgrades any marker that
    is invalid but sits next to an existing `Data/` directory, so existing portable installs keep
    working after the marker string changes.
  - Full internal rename maximises conflict surface against future upstream merges. The
    sync-policy ticket stays open; I8 records this rather than leaving its ordering note silently
    unmet.
- **Human authorizations and exceptions:**
  - Documentation preference: persistent plan (this document).
  - Data migration declined; a fresh container is accepted, including onboarding, model
    re-download, and re-granting macOS Accessibility and Microphone permissions.
  - Project links (`github.com/cjpais/Handy`, issue tracker, release feed, model hosting) are
    explicitly out of scope and must not be changed.
  - Bundle-level build verification (`bun run tauri build --bundles app`) is deferred; see
    Deferred Items.

## Ground Rules

- Do not rename anything in this exclusion list. These are upstream infrastructure, attribution, or
  history, not fork branding:
  - `handy-computer` (69 occurrences in `src-tauri/src/catalog/catalog.json`) and
    `blob.handy.computer` (model hosting, also in `src-tauri/src/managers/model.rs`).
  - `github.com/cjpais/Handy` and any `cjpais/Handy#NNNN` issue reference in comments.
  - `src/content/release-notes/*.md` (historical documents).
  - `docs/tickets/archive/**`.
  - The untracked `plans/transcriptions-pivot-plan.md` at the repository root, and the untracked
    `plans/` directory itself — do not commit or edit it.
  - transcribe.cpp, ggml, and Georgi Gerganov credits.
- Do not touch `bundle.createUpdaterArtifacts` or any `plugins.updater` block in
  `src-tauri/tauri.conf.json`. They belong to
  [release-builds-fail-without-upstream-s-updater-signing-key](../tickets/release-builds-fail-without-upstream-s-updater-signing-key.md)
  and [implement-a-real-update-feed-for-handyfile](../tickets/implement-a-real-update-feed-for-handyfile.md).
- Do not leave `/usr/lib/Handy` in `build.rs` disagreeing with `tauri.conf.json`, and do not leave
  the NSIS marker string disagreeing with the Rust marker constant. Both are single-commit changes.
- Do not hand-edit `src/bindings.ts` beyond the one union member I5 changes; it is generated by
  `tauri-specta` at `src-tauri/src/lib.rs:774-780` on debug runs only.
- Every commit must leave `cargo check`, `cargo test`, and `bun run build` green.

## Dependency Analysis

- **Hard dependencies:** I6 (Nix) needs I2 (binary is now `handyfile`) and I4 (`HANDYFILE_*`
  environment names). I8 (docs) needs I1, I2, I3, I4, and I6, because it quotes the identifier,
  binary path, environment names, and Nix option names. I9 needs every other item.
- **Soft dependencies:** I1 and I4 both edit `src-tauri/build.rs`; run I1 first to avoid
  overlapping edits. I3 and I4 both edit `src-tauri/src/lib.rs`; I3 first. I2 and I5 both touch the
  frontend (`package.json`/`bun.lock` vs `bindings.ts`/components) but share no file.
- **Groupings:** I1 groups the bundle identity with the Linux private-library path because the rpath
  and the bundle destination must agree. I3 groups the portable marker constant, the NSIS writer,
  and the new marker test because all three encode one string. I5 groups the Rust enum variant,
  its two file names, the generated binding union, and the frontend components because the type
  flows through all of them.

## Execution Order

**Allowed statuses:** `pending` — not started; `in_progress` — underway, including verification,
committing, and independent review; `blocked_needs_user_input` — waiting for a human decision;
`blocked` — unable to proceed because of an unresolved technical blocker; `done` — completed;
verification, committing, and independent review passed, or the exception is recorded in the
Completion Log; `skipped` — intentionally not completed, with the reason recorded in the Completion
Log.

| #   | ID  | Title                                                         | Severity | Status  | Group                | Prerequisites      | Commit boundary                                                     | Verification                                                                                                                     |
| --- | --- | ------------------------------------------------------------- | -------- | ------- | -------------------- | ------------------ | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 1   | I1  | Bundle identity, Linux library path, identity regression test | Critical | pending | Identity+Linux paths | None               | `feat: give HandyFile its own bundle identity`                      | `cargo test fork_identity`; `rg 'com\.pais\.handy\|usr/lib/Handy'` clean outside exclusions                                      |
| 2   | I2  | Rename the Rust crate and frontend package to `handyfile`     | High     | pending | --                   | None               | `refactor: rename the crate and frontend package to handyfile`      | `cargo check`; `cargo metadata` shows `handyfile`; `bun install --frozen-lockfile`                                               |
| 3   | I3  | Runtime identity strings and the portable marker contract     | High     | pending | Marker               | None               | `refactor: rename runtime identity strings and the portable marker` | `cargo test portable`; new marker test passes; `rg 'Handy Portable Mode'` shows only `handyfile`-prefixed marker                 |
| 4   | I4  | Rename `HANDY_*` environment variables to `HANDYFILE_*`       | High     | pending | --                   | None               | `refactor: rename HANDY_* environment variables to HANDYFILE_*`     | `rg 'HANDY_[A-Z_]+'` returns no hits; `cargo test`; `cargo clippy`                                                               |
| 5   | I5  | Rename `HandyKeys` to `HandyFileKeys` end to end              | Medium   | pending | Keyboard impl        | None               | `refactor: rename the HandyKeys keyboard implementation`            | `cargo test`; `bun run build`; `rg 'HandyKeys'` clean                                                                            |
| 6   | I6  | Rename Nix package, modules, and options                      | High     | pending | --                   | I2, I4             | `chore(nix): rename the package, modules and options to HandyFile`  | Static only: no Nix on the dev machine. `rg` sweep plus a read-through of each changed expression; package build left unverified |
| 7   | I7  | Rebrand user-facing frontend strings                          | Medium   | pending | --                   | None               | `feat(i18n): rebrand user-facing strings to HandyFile`              | `bun run lint`; `bun run format:check`; `bun run build`; `rg -c '"Handy'` on locales returns nothing                             |
| 8   | I8  | Documentation sweep and ticket cross-references               | Medium   | pending | Docs                 | I1, I2, I3, I4, I6 | `docs: record the HandyFile identity and rename surface`            | `rg 'com\.pais\.handy\|/usr/bin/handy\|HANDY_'` in docs returns only exclusions                                                  |
| 9   | I9  | Final token sweep and full verification                       | High     | pending | --                   | I1–I8              | -- (no commit)                                                      | All checks below pass                                                                                                            |

## Item Details

### I1: Bundle identity, Linux library path, identity regression test

- **Current state:** `src-tauri/tauri.conf.json:5` is `"identifier": "com.pais.handy"`, line 4 is
  `"productName": "Handy"`, and lines 50 and 62 map `transcribe-libs` to `/usr/lib/Handy` for deb
  and rpm. `src-tauri/build.rs:19` bakes the rpath
  `-Wl,-rpath,$ORIGIN/../lib/Handy:$ORIGIN/../lib`. No test guards the identity, so an upstream
  merge can silently restore upstream's values.
- **Expected state:** The fork's identifier and product name, with the private Linux library
  directory renamed consistently in both places.
- **What:** Set `identifier` to `com.darkcrou.handyfile` and `productName` to `HandyFile`. Replace
  both `/usr/lib/Handy` bundle destinations with `/usr/lib/HandyFile`. Replace the rpath segment
  `$ORIGIN/../lib/Handy` with `$ORIGIN/../lib/HandyFile`, keeping the `$ORIGIN/../lib` fallback that
  the AppImage relies on. Update the three explanatory comments that name `/usr/lib/Handy`
  (`build.rs:11,163`). Add `src-tauri/tests/fork_identity.rs`.
- **Why:** This is the ticket's core. The identifier separates app-data, log directory, TCC grants,
  and single-instance routing; the product name separates the visible app. The rpath and bundle
  destination must move together or Linux bundles cannot find `libtranscribe` and friends.
- **How:**
  1. Write `src-tauri/tests/fork_identity.rs` first. It reads `../tauri.conf.json` via
     `include_str!` and `serde_json` (a normal dependency, available to integration tests),
     asserting the identifier is not `com.pais.handy` and the product name is not `Handy`, with a
     comment stating the test exists to catch upstream-merge regressions. It fails at this point.
  2. Edit `src-tauri/tauri.conf.json`: identifier, productName, both `/usr/lib/Handy` keys.
  3. Edit `src-tauri/build.rs`: the rpath string and the comments.
  4. Re-run the test until green.
  - Note for I2: do not change `bundle.linux.appimage.files` (`/usr/lib`), which is linuxdeploy's
    layout and correct as-is.
- **Prerequisites:** None.
- **Verify:** `cargo test --test fork_identity` passes. `rg -n 'com\.pais\.handy|usr/lib/Handy'
src-tauri` returns only the test's own assertion strings. `cargo check` still passes.

### I2: Rename the Rust crate and frontend package to `handyfile`

- **Current state:** `src-tauri/Cargo.toml` declares `name = "handy"`, `description = "Handy"`,
  `default-run = "handy"`, and `[lib] name = "handy_app_lib"`. `src-tauri/src/main.rs` uses
  `handy_app_lib` in three places (lines 5, 22, 28). `package.json:2` is `"name": "handy-app"`, and
  `bun.lock:6` records the same root name. `Cargo.lock` records the root package as `handy`.
- **Expected state:** Crate, library, binary, and frontend package all named after the fork.
- **What:** `name = "handyfile"`, `description = "HandyFile"`, `default-run = "handyfile"`,
  `[lib] name = "handyfile_app_lib"`; update the three `main.rs` references; `package.json` name to
  `handyfile-app`; update the root `name` in `bun.lock`; regenerate `Cargo.lock` by building.
- **Why:** The shipped binary name follows the cargo output name, not `productName` (see Approved
  task context). Without this, `HandyFile.app` would still contain a binary called `handy` and Nix
  would install `/bin/handy`.
- **How:** Edit `Cargo.toml`, then `main.rs` (`use handyfile_app_lib::CliArgs`,
  `handyfile_app_lib::env_flag_enabled(...)`, `handyfile_app_lib::run(cli_args)`). Edit
  `package.json` and the matching `"name"` line in `bun.lock`. Run `cargo check` so `Cargo.lock`
  updates, then confirm the lock diff contains only the root package rename.
- **Prerequisites:** None.
- **Verify:** `cargo check` passes; `cargo metadata --no-deps --format-version 1 | grep '"name"'
` shows `handyfile`; `bun install --frozen-lockfile` succeeds; `rg 'handy_app_lib|handy-app'`
  returns nothing outside `node_modules`.

### I3: Runtime identity strings and the portable marker contract

- **Current state:** The tray tooltip formats `"Handy v{version}"` (`src-tauri/src/tray.rs:448-450`);
  the main window is titled `"Handy"` (`src-tauri/src/lib.rs:946`); the rotating log file is named
  `handy` (`src-tauri/src/lib.rs:817,821`); the CLI declares `name = "handy", about = "Handy -
Speech to Text"` (`src-tauri/src/cli.rs:5`); the outbound LLM headers send `Handy/1.0 ...` and
  `X-Title: Handy` (`src-tauri/src/llm_client.rs:146-152`); portable mode compares and writes the
  literal `"Handy Portable Mode"` in two places (`src-tauri/src/portable.rs:30,107`), duplicated in
  `src-tauri/nsis/installer.nsi:600,771` with a comment at line 591. Nothing enforces that the
  Rust and NSIS strings agree.
- **Expected state:** Every runtime-visible name says HandyFile, and the portable marker string has
  a single source of truth that the NSIS template is checked against.
- **What:** Rename the tray tooltip, window title, log filename (`handyfile`), CLI name and about
  text, and the LLM user-agent and `X-Title` header values. Introduce
  `pub(crate) const PORTABLE_MARKER: &str = "HandyFile Portable Mode";` in `portable.rs`, use it in
  both places, and update the NSIS template's two literals to the same string. Add a unit test
  asserting the NSIS template contains `PORTABLE_MARKER`.
- **Why:** These are the strings a user actually sees or greps for when debugging. The marker test
  converts an untested two-file coupling into a checked invariant, and the legacy-upgrade path at
  `portable.rs:26-32` keeps existing portable installs working across the change.
- **How:**
  1. Add the constant and the test first (test reads
     `concat!(env!("CARGO_MANIFEST_DIR"), "/nsis/installer.nsi")` and asserts it contains
     `PORTABLE_MARKER`); it fails while the NSIS template still holds the old literal.
  2. Replace the literals in `portable.rs` (the `starts_with` check keeps its trim-then-prefix
     semantics).
  3. Update `nsis/installer.nsi:600,771` and the line 591 comment.
  4. Rename the tooltip, title, log filename, CLI strings, and LLM headers.
  - Keep the LLM `Referer`/`HTTP-Referer` URL as-is; links are out of scope.
- **Prerequisites:** None.
- **Verify:** `cargo test` passes including the new marker test. `rg -n 'Handy Portable Mode'`
  returns only the new constant and the NSIS template. `rg -n '"Handy' src-tauri/src` returns
  nothing except excluded credits and comments.

### I4: Rename `HANDY_*` environment variables to `HANDYFILE_*`

- **Current state:** Nine variables carry the upstream prefix: `HANDY_DEBUG_MIC_READY_DELAY_MS`
  (`actions.rs:576`), `HANDY_DISABLE_UPDATER` (`settings.rs:1200`), `HANDY_FORCE_TRANSCRIPTION_FAILURE`
  (`managers/transcription.rs:1178`), `HANDY_KEEP_VULKAN_IMPLICIT_LAYERS` (`lib.rs:892`,
  `main.rs:22`), `HANDY_METAL_RESIDENCY` (`lib.rs:627`), `HANDY_NO_GTK_LAYER_SHELL`
  (`overlay.rs:122`), `HANDY_FORCE_AI_STUB` and `HANDY_VC_REDIST_DIRS` (`build.rs:46-93,420-451`),
  and the `HANDY_TEST_FLAG_*` helpers (`utils.rs:183-194`). `flake.nix:175` sets
  `HANDY_DISABLE_UPDATER`, and README/BUILD/AGENTS document several of them.
- **Expected state:** The `HANDYFILE_` prefix everywhere, with no dangling old name.
- **What:** Rename all nine, including the `cargo:rerun-if-env-changed` line and the panic message
  in `build.rs`, the Nix wrapper `--set`, and every documentation mention.
- **Why:** These are the fork's user-facing configuration contract. A half-renamed set is worse than
  either state, and the Nix package would silently stop disabling the updater if only the flake
  changed.
- **How:** Sweep with `rg -n 'HANDY_[A-Z_]+'` and rewrite each hit. Keep the variable names' suffixes
  identical so documentation edits are mechanical. Do not rename `handy-computer` or
  `blob.handy.computer` hits that the same pattern does not match.
- **Prerequisites:** None (run after I1, which also edits `build.rs`).
- **Verify:** `rg -n 'HANDY_[A-Z_]+'` returns no hits anywhere. `cargo test` and `cargo clippy` pass.
  `rg -n 'HANDYFILE_' flake.nix` shows the wrapper variable.

### I5: Rename `HandyKeys` to `HandyFileKeys` end to end

- **Current state:** `KeyboardImplementation::HandyKeys` (`settings.rs:205`, with the default at
  line 213) serialises to `handy_keys` through `#[serde(rename_all = "snake_case")]`. It appears in
  `src-tauri/src/shortcut/handy_keys.rs` (50 occurrences, including `HandyKeysState`),
  `src-tauri/src/shortcut/mod.rs` (26), `src-tauri/src/secure_input.rs`,
  `src/components/settings/HandyKeysShortcutInput.tsx` (10), `src/components/Sidebar.tsx`,
  `src/components/settings/ShortcutInput.tsx`, and the generated union in `src/bindings.ts`.
- **Expected state:** The implementation is named after the fork throughout, and the persisted value
  becomes `handy_file_keys`.
- **What:** Rename the enum variant, `HandyKeysState`, the module file to `handyfile_keys.rs`, the
  component file to `HandyFileKeysShortcutInput.tsx`, all call sites, and the `bindings.ts` union
  member. No compatibility alias is needed: no HandyFile release exists, and the fork now uses a
  fresh data directory, so no stored `handy_keys` value can be in the wild.
- **Why:** Full internal rename was chosen deliberately; leaving one upstream-branded identifier in
  the settings schema contradicts the goal. Recording the reasoning here matters because renaming a
  persisted enum value would normally require a migration.
- **How:** `git mv` both files, then sweep `rg -n 'HandyKeys|handy_keys'`. In `settings.rs` rename
  the variant and the `Default` impl arm. Hand-edit the single `bindings.ts` union member to match
  the generated naming (`"handy_file_keys"`), and note in the commit message that a debug run would
  regenerate the same content.
- **Prerequisites:** None.
- **Verify:** `cargo test` and `cargo clippy` pass. `bun run build` and `bun run lint` pass.
  `rg -n 'HandyKeys|handy_keys'` returns nothing outside excluded history.

### I6: Rename Nix package, modules, and options

- **Current state:** `flake.nix` declares the package as `handy` (`pkgs.rustPlatform.buildRustPackage`
  at line 89 with `pname = "handy"` at 90), exposes it as `packages.<system>.handy` and `default`
  (line 188), sets `mainProgram = "handy"` (line 183), a description naming Handy (lines 2 and 180),
  and a wrapper `--set HANDY_DISABLE_UPDATER 1` (line 175). `nix/module.nix` defines
  `options.programs.handy`, and `nix/hm-module.nix` defines `options.services.handy` with
  `ExecStart = "${cfg.package}/bin/handy"` (line 34). The flake's own `description` (line 2) and
  the devshell `shellHook` message (line 245) name Handy.
- **Expected state:** Package attribute and binary named `handyfile`, options
  `programs.handyfile` / `services.handyfile`, wrapper setting `HANDYFILE_DISABLE_UPDATER`, and
  `ExecStart` pointing at `/bin/handyfile`.
- **What:** Rename the attribute, `pname`, `mainProgram`, both module option trees and their
  `defaultText`/`description` strings, the wrapper variable, the `ExecStart` path, the flake
  `description`, and the devshell message. Leave `homepage`, the flake-input comment URLs, and
  `meta.description` (which names no brand) untouched.
- **Why:** After I2 the installed binary is `handyfile`; leaving `ExecStart` at `/bin/handy` would
  make the home-manager service fail to start. The option rename is a deliberate breaking change
  consistent with the full-rename decision.
- **How:** Edit `flake.nix`, `nix/module.nix`, and `nix/hm-module.nix` together. Keep the module
  structure identical, changing only names and the binary path.
- **Prerequisites:** I2 (binary name) and I4 (environment variable prefix).
- **Verify:** No Nix tooling exists on this machine (`nix`, `nix-instantiate`, and `nix eval` are all
  unavailable), so verification is static: `rg -n 'programs\.handy|services\.handy|/bin/handy|pname = "handy"|HANDY_DISABLE_UPDATER'`
  must return nothing, and each changed expression is read back in full to confirm the module
  structure is unchanged apart from names and the binary path. Record in the Completion Log that the
  package build itself is unverified, and that a real `nix build` is deferred to a Nix-capable host.

### I7: Rebrand user-facing frontend strings

- **Current state:** `index.html:6` sets the document title to `handy`. Each of the 26 locale files
  under `src/i18n/locales/` contains ~17 occurrences of `Handy` in user-facing copy (permissions,
  shortcuts, tray, autostart, update checking, About, What's New, language and theme descriptions),
  roughly 440 strings in total. `en/translation.json` is the source locale.
- **Expected state:** Every user-facing string says HandyFile, with translations kept consistent
  with their source.
- **What:** Set the document title to `HandyFile` and replace `Handy` with `HandyFile` in all
  locale files. Leave historical release notes under `src/content/release-notes/` untouched.
- **Why:** A rebrand that stops at the bundle name shows users a settings window still calling
  itself Handy.
- **How:** Apply a mechanical replacement per locale file, then read a sample of the grammatical
  results (some languages inflect around the brand name, e.g. possessive forms) and fix any that
  read wrong. Do not translate the brand.
- **Prerequisites:** None.
- **Verify:** `bun run lint`, `bun run format:check`, `bun run build`. `rg -c 'Handy' src/i18n/locales`
  returns no hits; `rg -n 'Handy' src/i18n/locales` shows only `HandyFile`.

### I8: Documentation sweep and ticket cross-references

- **Current state:** `README.md` has 95 occurrences of Handy including the three app-data paths
  (lines 269-271) and two `mkdir` snippets (279-282), plus the CLI examples and platform notes.
  `BUILD.md` has 28 including `/usr/bin/handy`, `Handy.desktop`, `/usr/lib/Handy`, `Handy_*_amd64.deb`,
  `osascript -e 'tell application id "com.pais.handy" to quit'` and
  `tccutil reset Accessibility com.pais.handy` (lines 260-261). `AGENTS.md` has 15 including the
  hazard sentence at line 12 and the rebrand status at line 29. The identifier ticket still
  describes the collision as unresolved, and the sync-policy ticket still claims this work is
  folded into it.
- **Expected state:** Documentation describes the post-change state, and the tickets reflect the
  decisions actually taken.
- **What:** Update README, BUILD, and AGENTS: new data paths, new binary name and paths, new
  environment variable names, new identifier in the macOS reset commands, and the CLI examples.
  Rewrite `AGENTS.md:12` and `:29` so the identifier hazard is described as resolved in code with
  the remaining rebrand limits stated accurately. Add a link from the identifier ticket to this
  plan. Add a note to the sync-policy ticket recording that this work proceeded independently and
  that a full internal rename increases future merge-conflict surface; adjust its ordering sentence
  so it no longer claims to be folded in.
- **Why:** The docs are the only place the old identifier is visible after the code changes, and the
  tickets are the durable record of the ordering decision.
- **How:** Sweep `rg -n 'com\.pais\.handy|/usr/bin/handy|/usr/lib/Handy|HANDY_|Handy\.desktop|Handy_0\.9'`
  across `README.md`, `BUILD.md`, `AGENTS.md`, and `docs/tickets/*.md` (not `archive/`). Keep the
  upstream-attribution text, the fork-of credit, and the MIT/brand notes.
- **Prerequisites:** I1, I2, I3, I4, I6.
- **Verify:** `rg` sweep above returns only excluded history. The identifier ticket links to
  `../plans/2026-12-03-handyfile-identifier-and-rebrand.md`. `bun run format:check` passes for any
  touched Markdown that Prettier covers.

### I9: Final token sweep and full verification

- **Current state:** After I1-I8 each surface has been changed in isolation; nothing has verified
  the repository as a whole.
- **Expected state:** A single pass that proves no stale token survives and every quality gate is
  green.
- **What:** Run the full sweep and every gate listed under Verify, then record the evidence in the
  Completion Log.
- **Why:** The failure mode of a rename this wide is a half-applied token in a file no item owned.
- **How:** Run the gates, then the sweeps, and inspect each surviving hit against the Ground Rules
  exclusion list.
- **Prerequisites:** I1-I8.
- **Verify:**
  - `cargo fmt --check`, `cargo clippy --all-targets`, `cargo test` in `src-tauri`.
  - `bun run lint`, `bun run format:check`, `bun run build`, `bun install --frozen-lockfile`.
  - `rg -n 'com\.pais\.handy'` → only `docs/tickets/archive/**`, historical release notes, and the
    identity test's own assertion string.
  - `rg -n 'HANDY_[A-Z_]+'` → nothing.
  - `rg -n 'usr/lib/Handy\b'` → nothing.
  - `rg -n 'HandyKeys|handy_keys|Handy Portable Mode'` → nothing.
  - `rg -n 'programs\.handy|services\.handy|/bin/handy\b'` → nothing.
  - `rg -c 'Handy' src/i18n/locales` → nothing.
  - `rg -n '"handy"|handy_app_lib|handy-app'` outside `node_modules` → nothing.

## Deferred Items

| ID  | Title                                                             | Severity | Reason for deferral                                                                                                                                                                                                                                                                                   |
| --- | ----------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Bundle-level verification via `bun run tauri build --bundles app` | Low      | Requires a full release compile of the Rust workspace. Deferred by explicit human decision; run on request to confirm the generated `Info.plist` carries `com.darkcrou.handyfile` and the bundle is named `HandyFile.app`.                                                                            |
| D2  | Point project links and issue tracker at `darkcrou/HandyFile`     | Low      | Explicitly out of scope by human decision; captured as [point-handyfile-project-links-and-issue-tracker-at-the-fork](../tickets/point-handyfile-project-links-and-issue-tracker-at-the-fork.md). The About page, README, and Nix `homepage` keep pointing at upstream until that ticket is picked up. |
| D3  | Verify the Nix package builds after the rename                    | Low      | No Nix tooling on the development machine, so `nix build .#handyfile` / `nix flake check` cannot run here. I6 is verified statically. Run on a Nix-capable host (e.g. `av-pc`) before relying on the flake.                                                                                           |

## Completion Log

| Date | Item | Commit | Verification evidence | Review outcome and rounds | Notes |
| ---- | ---- | ------ | --------------------- | ------------------------- | ----- |
