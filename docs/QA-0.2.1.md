# Dust Hunt 0.2.1 validation

This version adds a dedicated native Victory scene to exact 0.2.0/B2. The only changed project files are `project.godot`, `Main.gd`, `menu/Victory.gd`, `menu/Victory.gd.uid`, `menu/Victory.tscn` and `export_presets.cfg`. No new worker, physics, density or visual quality changes.

## Victory and progress

- Windows: isolated scene import and route tests passed. Real Fox collection completed 28,007/28,007 grains; the Victory statistics were derived from the genuine state. Saved progress, next Wolf, replay/menu, last-level collection-complete, legacy noncontiguous progress, premature/forged completion and duplicate signals verified. Pause, restart and exit did not produce false wins. Both light and dark themes and 390x844 / 1080x2400 visual/animation captures checked.
- Android API36 x86_64 emulator: upgrade from 0.2.0 code10 to 0.2.1 code11 succeeded with existing QA save preserved. Real Fox gameplay with five vacuums and x3 completed all 28,007 grains; Victory was shown. Next opened fully rendered Wolf, with completed Fox and prior Orange retained without duplicates. No observed fatal/script errors. Physical phone not tested (requested emulator scope).

## Performance investigation (not shipped)

Experimental persistent worker variants C/D/E/F were measured on the Android x86_64 QA emulator on Fox and Books with five simultaneously occupied robot slots. F reached average displayed FPS Fox x1 60.71/x3 59.46 and Books x1 60.55/x3 60.49, but unique snapshots were only 46-51/s, cold worst frame 703-756ms, and x3 accumulated physical-time debt. Equal-tick state and visible-matrix tests passed, but complete real-time behavior did not satisfy the acceptance criteria. The worker experiments were rejected. A background scene load experiment on Windows saved just 20-25ms overall, also rejected. No claim of stable 60 FPS. Shipped B2 source and both native libraries are byte-identical to 0.2.0.

## Artifact integrity

`DustHunt-0.2.1-universal.apk`: 125,760,586 bytes, version 0.2.1 code11, minSdk24, targetSdk36, package `ru.drshapaya.dusthunt`, arm64-v8a and x86_64, developer debug signer unchanged, v2/v3 signature and 16KiB zipalign verified. Contains 34 new artwork masks, 40 catalog assets, 40 sand previews and notices; no QA worker. SHA-256 `DF108B84FC2CFD28B17D351D3BFB2F1304467FE2279110188399485C9190CC51`.
