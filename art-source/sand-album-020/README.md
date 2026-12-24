# Reproducing album previews

The 40 lossless 768x768 WebP files in `godot/menu/assets/sand_album` were rendered from the actual game grain MultiMesh, material, directional light and shadows, not from the source PNG texture. The exterior is transparent. The capture ran against the immutable R7 Godot project (tag v0.1.5), before the 0.2 sequential progression gating was introduced.

1. Check out v0.1.5 in a separate directory and run its Windows setup. Copy `album_capture.gd` to the root of that checkout's `godot` project.
2. Set `DUSTHUNT_ALBUM_DIR` to a separate absolute output directory. Optional `DUSTHUNT_ALBUM_IDS=fox,orange` renders a subset. Run Godot 4.7.2 with `--path <godot-project> --resolution 200x200 --script res://album_capture.gd` using a GPU (do not use headless mode). The generated images are in the output directory under `menu/assets/sand_album`.
3. For all 40 images, create an output `qa` directory and run `python verify_album.py <output-directory> <godot-project>` with NumPy, Pillow and SciPy installed. The verifier uses Windows Segoe UI Bold for labels only. The original full capture data and per-image verification hashes are included here.

All 40 verified. Total 16,353,968 bytes, minimum silhouette IoU 0.9935, zero uncovered pixels in the opaque authored interior after 7px erosion, minimum interior texture RMS 10.38. Exact pixels can depend on graphics driver and render settings.
