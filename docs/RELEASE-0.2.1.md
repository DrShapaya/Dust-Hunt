## Dust Hunt 0.2.1

- New dedicated victory screen: an animated render of the completed sand picture, actual collected-grain and simulation-time statistics, album progress, and buttons to continue, replay, or return to the menu.
- Real completion is required to record progress; the next available level unlocks in sequence. Finishing the entire collection shows the collection-complete state. Existing progress and preferences remain compatible.
- Validated actual Fox completion (28,007 grains), saved progress, and transition to Wolf on Windows and Android x86_64 emulator; installation over 0.2.0 preserved an existing save. Light/dark UI and 390x844 / 1080x2400 layout verified.
- Experimental worker optimizations were tested with five vacuums at x1/x3 but not included because they did not meet the stable 60 FPS and timing criteria. The 0.2.0 B2 simulation and graphical quality are unchanged.

Android APK (arm64-v8a and x86_64, developer debug-signed; versionCode 11), SHA-256: `DF108B84FC2CFD28B17D351D3BFB2F1304467FE2279110188399485C9190CC51`.
