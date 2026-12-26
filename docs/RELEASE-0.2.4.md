# Dust Hunt 0.2.4 (Android version code 14)

- Individual finite vacuum capacities extend into all 40 normal campaign levels. Every level starts with 18-27 vacuum jobs, ordered into three FIFO lanes and constrained to five active slots.
- Full vacuums leave automatically; the rack can be dragged upward to inspect upcoming robots without deploying them.
- Existing campaign IDs and progression are retained. Prior Workshop trial badges remain visible as read-only history; Workshop now provides instructions.
- Updated settling, accessible suction, target approach and exit recovery. Temporary robot-body pass-through is enabled; no guarantee of collision-free movement or stable 60 FPS is made.

Release verification: source regeneration yields the exact distributed SandKernel SHA-256 `85AAFBD21EB091F89FFFE5D5E78605588149775199A570B7F4C8935D532DF054`. Inventory assertions passed for all 40 campaign levels. The signed non-debug Android universal APK includes arm64-v8a and x86_64 (minimum Android API 24, target API 36); native binaries match the checked-in files and embed the same kernel, with 16 KiB LOAD alignment. APK signature and zip alignment verified. No new emulator or physical-device gameplay/FPS run was performed during publication. The inventory test is not a full campaign completion test.

APK SHA-256: `BD79832B025AA5F7EA9D8DBA138C5F17B90304E827E5CF2BA3AD04F92330C49E`.
