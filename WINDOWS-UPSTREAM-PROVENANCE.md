# Windows GodotJS-Ext upstream binary provenance

Official release tag v1.1.0, commit cb2b868, asset:
https://github.com/Daylily-Zeleen/GodotJS-Ext/releases/download/v1.1.0/godotjs-ext-node-windows-linux-macos.zip
Verified ZIP SHA256 d80302ce272270f0e2bd62687b17ee788a99161fa55a5c47b2756d38c0e6e540.
GitHub metadata was queried read-only. Asset downloaded into independent temporary directory and SHA256 verified; each local Windows binary matched the same uniquely named entry in the official archive:

| File | SHA256 |
|---|---|
| godotjs-ext.exe | 5a54fb2a27017a330ac418f8a0e12a927af1b548908aa72bbc2f3be406eee448 |
| godotjs-ext.windows.editor.x86_64.dll | f0f2b103e94f0aeb6016dd28c6e9e9810a20178bf5a07811d0eb328f4feee745 |
| godotjs-ext.windows.template_debug.x86_64.dll | 89e1c18316d637925fb7782bff2b69c568425252b083d6f99321bcb9369b1d0c |
| godotjs-ext.windows.template_release.x86_64.dll | c34d222232475a74e150716d20405c935466c1a88fdf4977298485490bdb6032 |
| node.dll | 317b16baaee81dd682aedd4035ee9abc5672b3c1fbED14EFF88FACC6431CDB9D |

The official release advertises Godot 4.6; this project's custom descriptor has a 4.7 compatibility floor. Local Windows binaries are not modified; custom descriptor, native Android bridge and embedded game kernel are not from this Windows ZIP. This establishes proven source release association, not a legal compliance certificate. Source and build instructions: https://github.com/Daylily-Zeleen/GodotJS-Ext/tree/v1.1.0 . LGPL redistribution requirements still apply. For public snapshot, prefer excluding the 310MB Windows binaries and providing an exact verified download + local bootstrap recipe. Never replace custom Android binaries or descriptor with the archive versions.
