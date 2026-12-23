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
