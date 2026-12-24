## Dust Hunt 0.2.0

- The album now uses 40 actual settled 3D sand pictures, organized into five collections. Incomplete pictures stay hidden behind question marks; completed cards show a checkmark and the sand artwork.
- Levels unlock in sequence. Play starts the first unfinished level; completed levels remain replayable, and existing progress is retained. The workshop is marked Coming soon. The top-level selector was removed from gameplay.
- Native Android initial scatter optimization retains the grain count, rendering and physical state. In the Fox x86_64 emulator A/B, settlement time decreased from 22.99 to 17.79 seconds, and measured presentation FPS increased from 13.67 to 19.24. Stable 60 FPS on physical phones has not been verified.
- 48 progression checks, 11 entry checks, three exact paired physics regressions (67,992 grains; 4,977 identical state snapshots and 416 identical visible-matrix comparisons), and Windows real Fox completion passed.
- Android universal APK (arm64-v8a and x86_64, developer debug-signed; update compatible with 0.1.5), SHA-256: `64D22D2E23DD9C1B04AD62FFDD1F6201DDFF309E7AED4D1BD584D56C598B3D6E`.
