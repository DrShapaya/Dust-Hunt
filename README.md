# Dust Hunt

Dust Hunt is a cozy mobile puzzle about cleaning sand pictures with colorful robot vacuums. The native Godot game is developed for portrait Android screens, with a Windows development and export workflow. The original HTML simulation remains as a local reference and a source for the native physics kernel.

Version 0.2.4 contains 40 campaign illustrations across Animals, Fruits and Desserts, Transport, Space, and Home and Cozy. It includes 6- and 7-color stages with five robot slots, generated illustrations, improved navigation and a safer exit route, and CPU optimizations preserving visual quality. The source includes generated art masters, palette masks, native menu/gameplay/room code and build tools. Version 0.2.0 adds a categorized sand-rendered album, sequential level progression and a native initial-settling optimization.

## Windows
Install Godot 4.7.2 and Git LFS. From the project root, fetch LFS content (git lfs pull), then:
    cd godot
    .\setup.ps1 -Godot "C:\path\to\Godot_v4.7.2-stable_win64_console.exe"
Open project.godot in Godot and run the project. setup.ps1 downloads the exact official GodotJS-Ext v1.1.0 Node bundle, verifies archive and per-file SHA256, installs only Windows files, then generates the engine-specific API and runs the kernel smoke test. If the matching upstream ZIP is already available locally, pass -VerifiedArchive <path>. These Windows dependencies are not vendored in this repo; see WINDOWS-UPSTREAM-PROVENANCE.md.

## Android
Install matching Godot Android export templates, Android SDK/OpenJDK and Android tooling. Open godot/project.godot, configure SDK paths on your machine, and export the production Android preset. Add signing credentials locally only; never commit them. Native Android CPU binaries for arm64-v8a and x86_64 come from the checked-in source and recipe at godot/gameplay/native_src/BUILD.ru.md. Rebuilding the native bridge requires the pinned external dependencies described there. The final APK release asset and SHA-256 checksum are published from the tested build, not from arbitrary local exports.

## Content and developer tools
The current raster source and generated masks live under art-source/generated-v1. The native menu uses separate WebP art previews and the game uses quantized masks, not the original sheets. The album uses 40 genuine settled in-game sand renders; see art-source/sand-album-020 for the capture and verification tools. The reference simulator is sand-flag.html; its companion tools live under vacuum-model. To install locked web development dependencies, run npm ci --prefix vacuum-model/tooling. Godot gameplay kernel packing is documented alongside gameplay/native_src and pack-physics.cjs.txt.

Third-party notices: THIRD_PARTY_NOTICES.md; packaged engine and dependency license files are in godot/gameplay/licenses. Third-party dependencies retain their individual licenses. No blanket license for original Dust Hunt code or artwork is asserted by this README.

## Validation (0.1.5)

90/90 deterministic navigation scenarios passed (40 normal, 34 reverse and 16 mixed/shift), checking physical contacts at 90 Hz, full cleanup and robot exits. 57/57 CPU-equivalence scenarios passed; selected native-resolution PNG pairs were byte-identical. Android x86_64 emulator installation and gameplay smoke passed. Stable 60 FPS on physical phones has not been established. The APK includes arm64-v8a and x86_64 and is developer debug-signed. See docs/QA-0.1.5.md.

## Validation (0.2.0)

48 progression checks and 11 entry checks passed; three exact paired physics regressions completed 67,992 grains with 4,977 identical state comparisons and 416 identical visible-matrix comparisons. Stable 60 FPS on physical phones remains unverified. See docs/QA-0.2.0.md and docs/RELEASE-0.2.0.md.

## Validation (0.2.1)

Adds a dedicated animated victory screen, real statistics and next-level navigation. Genuine Fox victory and saved-progress transition to Wolf verified on Windows and Android x86_64 emulator. Physics remains B2; experimental workers were not shipped. See docs/QA-0.2.1.md and docs/RELEASE-0.2.1.md.


## Validation (0.2.2)

Improves accessible sand pickup and small-debris recovery, removes jagged edge shadows, optimizes exact empty-space route checks, and makes symbolic color-admission checks consistent with actual taps. The existing five-slot capacity and level artwork are unchanged. No automatic recall or experimental multi-robot coordinator ships here. See docs/RELEASE-0.2.2.md for validation and limits.

## New in 0.2.3

The Workshop now offers three optional capacity trials: Fox (12 robots), Satellite and Telescope (9 each). These are separate from the 40-level campaign. Robots share color targets and leave when their individual capacities are filled. Trial completions and campaign unlocks are saved separately. See [release notes](docs/RELEASE-0.2.3.md).

## New in 0.2.4

Finite individual vacuum capacities now apply to all 40 campaign stages (18-27 robots per level, three FIFO lanes, five active slots). Vacuums leave when full without manual recall. Drag the rack upward to inspect queued robots. Level IDs and campaign progression are retained; old trial badges remain viewable in Workshop history, rather than becoming campaign clears. The Workshop now provides gameplay instructions. Opening, suction, target approach and departing routes received updates; temporary robot-body pass-through is enabled, so this is not a collision-free claim. See [campaign capacities](docs/CAMPAIGN-CAPACITY.md) and [release notes](docs/RELEASE-0.2.4.md).
