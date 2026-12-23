# Dust Hunt

Dust Hunt is a cozy mobile puzzle about cleaning sand pictures with colorful robot vacuums. The native Godot game is developed for portrait Android screens, with a Windows development and export workflow. The original HTML simulation remains as a local reference and a source for the native physics kernel.

Version 0.1.5 contains 40 illustrations across Animals, Fruits and Desserts, Transport, Space, and Home and Cozy. It introduces 6- and 7-color stages with five robot slots, generated illustrations, improved navigation and a safer exit route, and CPU optimizations preserving visual quality. The source includes generated art masters, palette masks, native menu/gameplay/room code and build tools.

## Windows
Install Godot 4.7.2 and Git LFS. From the project root, fetch LFS content (git lfs pull), then:
    cd godot
    .\setup.ps1 -Godot "C:\path\to\Godot_v4.7.2-stable_win64_console.exe"
Open project.godot in Godot and run the project. setup.ps1 downloads the exact official GodotJS-Ext v1.1.0 Node bundle, verifies archive and per-file SHA256, installs only Windows files, then generates the engine-specific API and runs the kernel smoke test. If the matching upstream ZIP is already available locally, pass -VerifiedArchive <path>. These Windows dependencies are not vendored in this repo; see WINDOWS-UPSTREAM-PROVENANCE.md.

## Android
Install matching Godot Android export templates, Android SDK/OpenJDK and Android tooling. Open godot/project.godot, configure SDK paths on your machine, and export the production Android preset. Add signing credentials locally only; never commit them. Native Android CPU binaries for arm64-v8a and x86_64 come from the checked-in source and recipe at godot/gameplay/native_src/BUILD.ru.md. Rebuilding the native bridge requires the pinned external dependencies described there. The final APK release asset and SHA-256 checksum are published from the tested build, not from arbitrary local exports.

## Content and developer tools
The current raster source and generated masks live under art-source/generated-v1. The native menu uses separate WebP art previews and the game uses quantized masks, not the original sheets. The reference simulator is sand-flag.html; its companion tools live under vacuum-model. To install locked web development dependencies, run npm ci --prefix vacuum-model/tooling. Godot gameplay kernel packing is documented alongside gameplay/native_src and pack-physics.cjs.txt.

Third-party notices: THIRD_PARTY_NOTICES.md; packaged engine and dependency license files are in godot/gameplay/licenses. Third-party dependencies retain their individual licenses. No blanket license for original Dust Hunt code or artwork is asserted by this README.

## Validation (0.1.5)

90/90 deterministic navigation scenarios passed (40 normal, 34 reverse and 16 mixed/shift), checking physical contacts at 90 Hz, full cleanup and robot exits. 57/57 CPU-equivalence scenarios passed; selected native-resolution PNG pairs were byte-identical. Android x86_64 emulator installation and gameplay smoke passed. Stable 60 FPS on physical phones has not been established. The APK includes arm64-v8a and x86_64 and is developer debug-signed. See docs/QA-0.1.5.md.
