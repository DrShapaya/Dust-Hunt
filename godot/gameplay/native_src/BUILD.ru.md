# Изолированный CPU-адаптер Dust Hunt под Android

Godot 4.7.2, ABI arm64-v8a/x86_64. C++-класс DustNativeKernel создаёт собственный V8 isolate. Нет WebView, страницы, DOM, сети, Node.js, плагинов пользовательского JS или внешнего сервера. Механики движения и доступа к цвету берутся из эталонного физического ядра; программа включается в библиотеку при сборке, произвольный код адаптеру передать нельзя. Возвращаемые в Godot кадры копируются в PackedByteArray; JS не хранит указателей на ресурсы или объекты сцены. Рисует Godot.

Входы сборки:
- godot-cpp commit 8070599885b6df675fcad033dd032ce44be2b850 (официальный godotengine/godot-cpp), API 4.7.
- V8 12.4.254.21: v8_12.4.254.21.zip из релиза 260926-node-final репозитория Daylily-Zeleen/GodotJS-Dependencies. Используются каталоги include, android.arm64.release и android.x86_64.release; статические Android-архивы собраны **без V8_COMPRESS_POINTERS**. Добавление этого define делает ABI несовместимым.
- Android SDK, NDK 28.2.13676358, API 26; Python 3 и SCons 4.9.1. Сторонние лицензии распространять вместе с поставкой.

Собирается в промежуточной папке, не внутри проекта. Задать DUST_V8, DUST_GODOT_CPP и ANDROID_HOME абсолютными путями. Скопировать kernel.cpp, SConstruct и build_profile.json в промежуточную папку, затем сгенерировать kernel_source.inc командой из пакета gameplay/native_src/prepare_source.py. Пример:

```text
python prepare_source.py ../SandKernel.js /work/dust-kernel/kernel_source.inc
cd /work/dust-kernel
scons -j6 platform=android target=template_release arch=x86_64 ndk_version=28.2.13676358 android_api_level=26 build_profile=/work/dust-kernel/build_profile.json use_static_cpp=yes disable_exceptions=yes
scons -j6 platform=android target=template_release arch=arm64 ndk_version=28.2.13676358 android_api_level=26 build_profile=/work/dust-kernel/build_profile.json use_static_cpp=yes disable_exceptions=yes
```

libdust_cpu.so для каждой архитектуры общая для debug/release приложения; символ инициализации соответствует манифесту платформенных библиотек. Windows использует GodotJS-Ext c отдельным официальным Windows-движком. На Windows после checkout API генерируется gameplay/bootstrap-godotjs.ps1. Прототип sand-flag.html и vacuum-model при запуске Godot не требуются.


## 0.2.0 B2
Before native build copy kernel.cpp and scatter_bridge.h, scatter_exact.h, scatter_constraints.h adjacent to SConstruct. Generate SandKernel.js with pack-physics.cjs.txt (R7 + apply_scatter_b2.cjs + scatter_b2_patch.json) and prepare_source.py; run the same SCons Android release commands above for both ABIs. Expected JS SHA256 502F917C3C25957CABEC1508551527E16D8BA0A0C3FD5E33D0A24E0690DEDD96. Native scatter callbacks are optional; Windows JS fallback remains intact. No worker. Compare literal embedded JS and four PT_LOAD 16 KiB segments.


## 0.2.2 production kernel

The active pack recipe ends with apply_suction_navigation_022.cjs (FINAL4 suction/navigation corrections, exact BASE-OPT empty-space proof, and R6D reserve consistency). From godot/gameplay: `node pack-physics.cjs.txt native_src/compiled_artwork.json SandKernel.js`. Expected packed JS SHA-256: `BD39BD4AB92AF91652D7F733EFBCFE071287ED4A4227F3E475EDF93BB4ED930C`. Rebuild both Android ABIs using the pinned dependencies and release commands above; verify the exact packed literal once in each .so and PT_LOAD 16 KiB alignment. Native SHA-256 values are maintained in library-sha256.txt. No experimental R5/recall implementation is included.

## 0.2.3: optional capacity trials

Repack with the same command in the previous section. The 0.2.2 correction chain now includes the R7-Copt campaign checks and the individually gated authored trial recipes under `r9_capacity/`. Only explicitly requested trial layout IDs activate those capacities. Expected packed JS SHA-256: `4b4cf4ea9354a67c4e2d2ce4fa14013f25d32a6a0acf5ddd88eb65094e1cd920`. Both packaged Android native libraries must contain this exact packed JS. See `library-sha256.txt` for current ABI hashes. Keep credentials outside git and exclude editor API dumps from the release APK.
