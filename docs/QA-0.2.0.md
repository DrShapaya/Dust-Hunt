# Dust Hunt 0.2.0 validation

This version uses the R7 0.1.5 base plus sequential progression, a real sand album, and the optional exact native B2 initial scatter path. Post-settlement navigation and cleaning behavior are unchanged. No experimental worker, texture downscaling or grain-density reduction is included.

## UI and progression

- 48/48 progression checks, including old noncontiguous saves, stale last-level values, all-complete replay, lock states, category tabs, true sand thumbnails; 11/11 direct entry and real scene controls.
- Windows: real Fox collected all 28,007 grains, five slots freed, completion persisted, next level Wolf enabled, later Squirrel refused. A separate process verified saved completion and Play behavior.
- GPU captures checked at 390x844 and 1080x2400. 40 lossless 768x768 real in-game sand renders: minimum silhouette IoU 0.9935; zero gaps in tested authored interior.
- Android API36 x86_64 QA emulator: upgrade 0.1.5 code9 to 0.2.0 code10 succeeded with byte-identical old save (noncontiguous Orange completion, stale lastLevel), dark theme retained, Play opened first unfinished Fox. Live grain collection, five slots, x3 and pause/exit tested. No top level selector.

## Physics and performance

Three exact full paired R7/B2 native-assisted regression runs at 90 Hz: Fox 29,115 ticks and 28,007 grains; Telescope 22,020 ticks and 15,826 grains; Clock 23,475 ticks and 24,159 grains. Total 67,992 grains; 4,977 equal full state snapshots and 416 equal visible matrix comparisons; all genuine victories and five free slots. The native scatter hook was exercised in Node x86_64, not a physical ARM64 device. The earlier 90/90 R7 navigation tests are in QA-0.1.5.md, not a new full 90-case B2 rerun.

Android x86_64 emulator isolated Fox A2/B2: identical 843 physical ticks, 28,007 grains, exact settled state and mesh SHA256. First-visible callback 4.318 -> 3.329s; full scatter 22.989 -> 17.788s; physics step p95 37.36 -> 24.16ms; presentation FPS 13.674 -> 19.243, present interval p95 350 -> 250ms. Frame callback p95 317.4 -> 215.6ms. These are emulator A/B measurements, not guaranteed game FPS on a physical phone. Stable 60 FPS and physical ARM64 runtime have not been verified.

## Artifact integrity

Universal 125,752,045-byte APK: package `ru.drshapaya.dusthunt`, version 0.2.0, code10, minSdk24, targetSdk36, arm64-v8a and x86_64, same developer debug signer as 0.1.5, v2/v3 signature and 16 KiB zipalign checked. Both native ELF libraries contain byte-exact B2 JS and four PT_LOAD segments aligned 16 KiB. All 40 album textures and 40 catalog assets present. Source regeneration matched canonical B2 SHA.

- APK: `64D22D2E23DD9C1B04AD62FFDD1F6201DDFF309E7AED4D1BD584D56C598B3D6E`
- JS: `502F917C3C25957CABEC1508551527E16D8BA0A0C3FD5E33D0A24E0690DEDD96`
- ARM64: `7585528699813BF7B5A656A3D23E853FAA5C711A4C3DE59EB2BCBFB7DAB7D60A`
- x86_64: `9FD8D60D4C3EAA3F78E306A0256C44744285EDF01C4D29050C90C97F6C72CCFD`

Physical device installation, audio output and vibration hardware are not confirmed.

Final Android menu check: completed Orange artwork in album and level cards matched in an exact pixel crop; tapping locked Wolf left the screenshot byte-identical. Three vacuums collected visible grains, x3 and pause controls worked, and exiting without winning preserved existing Orange completion.
