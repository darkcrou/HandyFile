# Build Instructions

This guide covers how to set up the development environment and build Handy from source across different platforms.

## Prerequisites

### All Platforms

- [Rust](https://rustup.rs/) (latest stable)
- [Bun](https://bun.sh/) package manager
- [Tauri Prerequisites](https://tauri.app/start/prerequisites/)

### Platform-Specific Requirements

#### macOS

- Xcode Command Line Tools
- Install with: `xcode-select --install`

##### Intel Mac (x86_64)

Prebuilt ONNX Runtime binaries are not available for Intel Macs. Install ONNX Runtime via Homebrew and link dynamically:

```bash
brew install onnxruntime
ORT_LIB_LOCATION=$(brew --prefix onnxruntime)/lib ORT_PREFER_DYNAMIC_LINK=1 bun run tauri dev
```

The same environment variables apply for production builds:

```bash
ORT_LIB_LOCATION=$(brew --prefix onnxruntime)/lib ORT_PREFER_DYNAMIC_LINK=1 bun run tauri build
```

#### Windows

- Microsoft C++ Build Tools: Visual Studio 2019/2022 with C++ development
  tools, or Visual Studio Build Tools 2019/2022
- [CMake](https://cmake.org/download/) (must be on `PATH`):

  ```powershell
  winget install Kitware.CMake
  ```

- [Vulkan SDK](https://vulkan.lunarg.com/sdk/home) from LunarG — required to
  build the Vulkan GPU backend (`vulkan-shaders-gen` needs the SDK's headers
  and `glslc`):

  ```powershell
  winget install KhronosGroup.VulkanSDK
  ```

  Open a new terminal afterward so `VULKAN_SDK` is set.

> [!NOTE]
> Windows' 260-character path limit used to break the native Vulkan build in
> most checkouts. Since `transcribe-cpp` 0.1.3 the build works around it
> automatically (it compiles through a short NTFS junction — no admin rights
> or setup needed), so a normal checkout just builds. If you still hit
> path-limit errors, see
> [Windows build fails with path-limit errors](#windows-build-fails-with-path-limit-errors-msb3491--ftk1011--msb6003)
> in Troubleshooting.

#### Linux

- Build essentials
- ALSA development libraries
- Install with:

  ```bash
  # Ubuntu/Debian
  sudo apt update
  sudo apt install build-essential clang libclang-dev libevdev-dev libasound2-dev pkg-config libssl-dev libvulkan-dev vulkan-tools glslc spirv-headers glslang-tools libgtk-3-dev libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev libgtk-layer-shell0 libgtk-layer-shell-dev patchelf cmake

  # Fedora/RHEL
  sudo dnf groupinstall "Development Tools"
  sudo dnf install alsa-lib-devel pkgconf openssl-devel vulkan-devel glslc \
    clang clang-devel libevdev-devel \
    spirv-headers-devel spirv-tools-devel glslang \
    gtk3-devel webkit2gtk4.1-devel libappindicator-gtk3-devel librsvg2-devel \
    gtk-layer-shell gtk-layer-shell-devel \
    cmake

  # Arch Linux
  sudo pacman -S base-devel clang libevdev shaderc spirv-headers glslang alsa-lib pkgconf openssl vulkan-devel \
    gtk3 webkit2gtk-4.1 libappindicator-gtk3 librsvg gtk-layer-shell \
    cmake
  ```

## Setup Instructions

### 1. Clone the Repository

```bash
git clone git@github.com:darkcrou/HandyFile.git
cd HandyFile
```

### 2. Install Dependencies

```bash
bun install
```

### 3. Start Dev Server

```bash
bun tauri dev
```

### 4. Build for Production

```bash
bun run tauri build
```

This compiles a release binary and generates platform-specific bundles (deb, rpm, AppImage on Linux; dmg on macOS; msi on Windows).

**Windows:** `src-tauri/tauri.conf.json` configures a custom `bundle.windows.signCommand` that invokes `trusted-signing-cli` against upstream's Azure account. That tool is not installed by these prerequisites and the credentials are not available here, so `tauri build` stops at the signing step with `program not found`. Build with `bun run tauri build --no-sign` to produce the installer with signing skipped. See [Windows `tauri build` fails at bundling with `program not found`](#windows-tauri-build-fails-at-bundling-with-program-not-found).

## Linux Install (from source)

The raw binary (`src-tauri/target/release/handy`) cannot run standalone — it needs Tauri resource files (tray icons, sounds, VAD model) to be co-located at the expected path.

**Install from the deb bundle** (works on any Linux distro):

```bash
cd /tmp
ar x /path/to/Handy/src-tauri/target/release/bundle/deb/Handy_*_amd64.deb data.tar.gz
tar xzf data.tar.gz
sudo cp usr/bin/handy /usr/bin/
sudo cp -a usr/lib/. /usr/lib/
sudo cp -r usr/share/icons/hicolor/* /usr/share/icons/hicolor/
sudo cp usr/share/applications/Handy.desktop /usr/share/applications/
```

The runtime libraries live in the app-private `/usr/lib/Handy/` (on the binary's rpath), so no `ldconfig` step is needed.

After subsequent rebuilds, copy the binary and any refreshed runtime libraries:

```bash
sudo cp src-tauri/target/release/handy /usr/bin/
sudo mkdir -p /usr/lib/Handy
sudo cp -a src-tauri/transcribe-libs/. /usr/lib/Handy/
```

Resources only need re-copying if they change upstream (new icons, sounds, models, etc.).

## Release Builds

> **Salvaged record.** This section captures what the `.github/workflows/` directory did
> before it was removed from this fork. It documents the mechanics of upstream's release
> pipeline, not a verified manual procedure: the signing credentials belong to upstream
> and are not available here. Treat it as a reference for what a signed release requires.

A release was cut by bumping `version` in `src-tauri/tauri.conf.json`, building each
row of the matrix below, signing the output, and attaching the artifacts to a release
tagged `v<version>`. The tag name and release name both came from that version field.

### Target matrix

| Runner             | Target triple               | Bundles             |
| ------------------ | --------------------------- | ------------------- |
| `macos-26`         | `aarch64-apple-darwin`      | default (app, dmg)  |
| `macos-latest`     | `x86_64-apple-darwin`       | default (app, dmg)  |
| `ubuntu-22.04`     | `x86_64-unknown-linux-gnu`  | `deb`               |
| `ubuntu-24.04`     | `x86_64-unknown-linux-gnu`  | `appimage,rpm`      |
| `ubuntu-24.04-arm` | `aarch64-unknown-linux-gnu` | `appimage,deb,rpm`  |
| `windows-latest`   | `x86_64-pc-windows-msvc`    | default (msi, nsis) |
| `windows-11-arm`   | `aarch64-pc-windows-msvc`   | default (msi, nsis) |

`--bundles` was passed on the three Linux rows only. `--target` was passed on both macOS
rows and Windows ARM64; the Linux rows and Windows x64 relied on the host default target.
A manual build can omit `--target` when its effective default target is the one you want;
otherwise select it with `--target <triple>` or Cargo's `build.target` configuration.

Two Debian bases are used deliberately for the x86_64 packages: `.deb` is built on 22.04
for the older glibc, while AppImage and RPM are built on 24.04. The ARM64 row builds all
three of its bundles on 24.04.

Release builds deliberately skipped the Rust cache, so a stale cached native library
(`transcribe-cpp`/`ggml`) could never be linked into a shipped artifact.

### Signing

The CI signing setup below was gated on one `sign-binaries` switch: it controlled the
Apple certificate import, the installation of `trusted-signing-cli`, and the credentials
injected into the build. With it off, macOS fell back to ad-hoc signing
(`signingIdentity: "-"`) and no updater artifacts were signed. It did **not** disable
Windows signing, because `bundle.windows.signCommand` lives in
`src-tauri/tauri.conf.json` and runs on every Windows bundle unless `--no-sign` is passed.

| Platform          | Mechanism                                       | Environment variables                                                                                                                                                    |
| ----------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| macOS             | `codesign` + notarization, driven by Tauri      | `APPLE_CERTIFICATE`, `APPLE_CERTIFICATE_PASSWORD`, `KEYCHAIN_PASSWORD`, `APPLE_SIGNING_IDENTITY`, `APPLE_ID`, `APPLE_PASSWORD` (or `APPLE_ID_PASSWORD`), `APPLE_TEAM_ID` |
| Windows           | Azure Trusted Signing via `trusted-signing-cli` | `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET`, `AZURE_TENANT_ID`                                                                                                              |
| Updater artifacts | Tauri minisign                                  | `TAURI_SIGNING_PRIVATE_KEY`, `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`                                                                                                        |

macOS signing imported the `.p12` into a throwaway `build.keychain` and derived
`APPLE_SIGNING_IDENTITY` from the imported certificate's `Developer ID Application`
common name instead of hardcoding it.

`tauri build` has no dedicated Azure Trusted Signing option: the checked-in
`bundle.windows.signCommand` in `src-tauri/tauri.conf.json` configures it, and a `--config`
merge can override that command. `--no-sign` skips the configured signing command; it
cannot enable or configure signing. Azure Trusted Signing is a cloud service, so Windows
release signing cannot be reproduced offline.

`bundle.createUpdaterArtifacts` produces the minisign-signed payloads consumed by
`plugins.updater`. This fork declares no updater endpoint and no public key, so nothing
consumes them yet — see `docs/tickets/implement-a-real-update-feed-for-handyfile.md`.

### Pre-build configuration edits

The pipeline did not build straight from the checked-in config. It patched
`src-tauri/tauri.conf.json` in place with `jq` before building:

- macOS x86_64: the ONNX Runtime framework path.
- Linux deb: the `files` entry for `libonnxruntime.so.1`.

Windows additionally merges `src-tauri/tauri.windows.conf.json`, which bundles
`transcribe-libs` beside `Handy.exe`. Anything reproducing a release has to apply the
same per-target edits, or the bundle ships without its inference libraries.

### Platform traps

These cost real debugging time upstream and are not obvious from the Tauri docs:

- **Linux packages:** `libappindicator3-dev librsvg2-dev patchelf libasound2-dev libopenblas-dev libx11-dev libxtst-dev libxrandr-dev libgtk-layer-shell0 libgtk-layer-shell-dev`. On 24.04, `libwebkit2gtk-4.1*`, `libjavascriptcoregtk-4.1*`, and `gir1.2-*` are pinned to `=2.44.0-2`; arm64 also needs `xdg-utils`.
- **Vulkan SDK:** LunarG apt repo `1.3.290` plus `mesa-vulkan-drivers` on x64 Linux, `1.4.335.0` on ARM Linux, `1.4.309.0` on x64 Windows.
- **Windows x64:** `vcpkg install spirv-headers:x64-windows`, appended to `CMAKE_PREFIX_PATH` — otherwise ggml-vulkan's `find_package(SPIRV-Headers CONFIG)` fails.
- **Windows ARM64:** ggml rejects MSVC on ARM, so the build switches to clang-cl: `CMAKE_GENERATOR=Ninja`, `CC`/`CXX`/`CMAKE_C(XX)_COMPILER=clang-cl`, `CMAKE_C(XX)_COMPILER_TARGET=aarch64-pc-windows-msvc`, `CL=/EHsc`, `RC=llvm-rc`, and `TRANSCRIBE_CMAKE_ARGS=-DGGML_NATIVE=OFF -DGGML_OPENMP=OFF`. OpenMP must stay off — clang-cl would leave unresolved `__kmpc_*` symbols.
- **Windows DLL staging:** `HANDY_VC_REDIST_DIRS` must point at the VC redist CRT and OpenMP directories so they are staged into `src-tauri/transcribe-libs/`. On ARM64, `TAURI_WINDOWS_SIGNTOOL_PATH` must also be set, because tauri-bundler has no SDK mapping for that target.
- **ONNX Runtime** is not vendored: `1.24.2` was downloaded per target (macOS x64 and Linux x64 from `blob.handy.computer`, Windows x64 from Microsoft's GitHub release), with `ORT_LIB_LOCATION` and `ORT_PREFER_DYNAMIC_LINK=1`. Windows ARM64 uses static ORT and no Vulkan feature.
- **Linux bundling:** after `cargo build --release`, the build exported `LD_LIBRARY_PATH` from the `transcribe-link.json` output directory and installed `libtranscribe.so*`/`libggml*.so*` into `/usr/local/lib` before `ldconfig`. `linuxdeploy` fails hard on unresolved `NEEDED` entries.
- **linuxdeploy swap:** Tauri's mirrored `linuxdeploy-<arch>.AppImage` in `${XDG_CACHE_HOME:-~/.cache}/tauri/` was replaced with the upstream `continuous` build, which supports exclusion patterns. `LINUXDEPLOY_EXCLUDED_LIBRARIES=libvulkan.so*;libwayland-client.so*` and `LINUXDEPLOY_OUTPUT_VERSION=<version>` were set for the bundle step.
- **Windows long paths:** `LongPathsEnabled=1` and `git config --system core.longpaths true`.
- **VAD model:** `src-tauri/resources/models/silero_vad_v4.onnx` must exist before building; CI never fetched it (see [Prerequisites](#prerequisites)).

### What cannot be reproduced outside CI

Release attachment (the GitHub release API call), `GITHUB_TOKEN`, runner provisioning,
and the cache actions are all GitHub-specific. Azure Trusted Signing and Apple
notarization both require upstream's credentials and network access. A manual release
is therefore a from-scratch procedure: build each target, sign it, and upload the
artifacts by hand.

## Troubleshooting

### macOS Accessibility remains enabled after a local rebuild

Local builds use the ad-hoc `signingIdentity: "-"`. A rebuild can have a new macOS code
identity while the old **System Settings > Privacy & Security > Accessibility** entry
remains visibly enabled, leaving Handy on `Waiting...`.

After installing the final bundle at `/Applications/Handy.app`, quit Handy, clear only its
stale Accessibility record, then reopen it:

```bash
osascript -e 'tell application id "com.pais.handy" to quit' || true
tccutil reset Accessibility com.pais.handy
open /Applications/Handy.app
```

Grant Accessibility again when prompted. This does not reset Microphone or other TCC
services, and official releases normally do not need it.

For optional diagnosis, compare the designated requirements of the previous and rebuilt
bundles:

```bash
codesign -dr - /path/to/previous/Handy.app 2>&1
codesign -dr - /Applications/Handy.app 2>&1
```

An ad-hoc requirement contains a `cdhash`; a changed requirement confirms the rebuild is
not covered by the old grant. The reset procedure does not require this check.

See [issue #1618](https://github.com/cjpais/Handy/issues/1618) for the related onboarding
and stale-permission report.

### AppImage build fails on Arch / rolling-release distros

`linuxdeploy` bundles its own `strip` binary which is too old to process system libraries built with newer toolchains on rolling-release distros (Arch, CachyOS, Manjaro, EndeavourOS).

The error from Tauri:

```
Bundling Handy_*_amd64.AppImage
failed to bundle project `failed to run linuxdeploy`
```

Tauri swallows the real linuxdeploy error. To see it, run linuxdeploy manually:

```bash
cd src-tauri/target/release/bundle/appimage
~/.cache/tauri/linuxdeploy-x86_64.AppImage --appimage-extract-and-run \
  --appdir Handy.AppDir --plugin gtk --output appimage
```

**Workaround:** The binary, deb, and rpm bundles all build fine — only the AppImage step fails. To skip it:

```bash
bun run tauri build -- --bundles deb
```

Then install using the deb extraction method above.

### Windows build fails with path-limit errors (`MSB3491` / `FTK1011` / `MSB6003`)

On Windows the native build can fail partway through `transcribe-cpp-sys` with
any of these (all the same root cause):

```
error MSB3491: Could not write lines to file "...VCTargetsPath.tlog\VCTargetsPath.lastbuildstate".
Path: ... exceeds the OS max path limit. The fully qualified file name must be less than 260 characters.
```

```
FileTracker : error FTK1011: could not create the new file tracking log file:
...\vulkan-shaders-gen-build\...\cmTC_xxxxx.tlog\link.write.1.tlog.
The system cannot find the path specified.
```

```
error MSB6003: The specified task executable "CL.exe" could not be run.
System.IO.DirectoryNotFoundException: Could not find a part of the path ...
```

This is **not** a code or toolchain problem — it's Windows' legacy 260-character
path limit (`MAX_PATH`), overflowed by the Vulkan shader generator's nested
CMake build tree on top of Cargo's already-deep
`target\release\build\<crate>-<hash>\out\build\...` directory.

Since `transcribe-cpp` 0.1.3 this is mitigated automatically: the native build
compiles through a short NTFS junction under `%LOCALAPPDATA%\tcs` (created
without admin rights), so a normal checkout builds with no setup. Enabling
Windows long paths does **not** reliably help here — MSBuild's native
`FileTracker` (`tracker.exe`) ignores the long-paths flag — which is why the
junction, not the registry flag, is the fix.

If you still see the errors above, junction creation was likely blocked
(filesystem or corporate policy) — the failing build's log then contains a
`transcribe-cpp-sys: could not create short build junction ...` warning — or
your checkout is deep enough to overflow even the shortened layout. Work
around either case with a short Cargo target directory:

```powershell
# Per-shell:
$env:CARGO_TARGET_DIR = "C:\h"

# Or persist it for all future terminals (note: redirects ALL your
# Rust projects' build output, not just Handy):
[Environment]::SetEnvironmentVariable('CARGO_TARGET_DIR', 'C:\h', 'User')
```

Artifacts then land in `C:\h\release\...` instead of the repo's
`src-tauri\target\`. Open a **new terminal** if you persisted the variable —
it is only picked up by freshly started processes. Then `bun run tauri dev`
and `bun run tauri build` work normally.

### Windows `tauri build` fails at bundling with `program not found`

If the build compiles all the way to `Built application at: ...\handy.exe` and
then fails with:

```
Signing C:\...\handy.exe with a custom signing command
failed to bundle project `program not found`
```

that's the code-signing step: `tauri.conf.json` configures a custom
`signCommand` (`trusted-signing-cli`, Azure Trusted Signing) that only exists
in the release CI environment. Local development doesn't need it:

```powershell
# Development (no bundling/signing at all):
bun run tauri dev

# Or build the installer with code signing skipped:
bun run tauri build --no-sign

# Or just compile a release binary, skipping bundling entirely. Compilation still
# stages the runtime libraries into transcribe-libs/, but bundling is what places them
# beside the executable, so the result is not installable:
bun run tauri build --no-bundle
```
