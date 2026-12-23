"""Compile the supplied fox or woodland sheet into indexed sand stencils."""

import argparse
import base64
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation, binary_erosion, distance_transform_edt, label


TONES = [
    (15, 13, 16),
    (249, 216, 179),
    (255, 126, 48),
    (183, 60, 16),
    (255, 255, 255),
]
SOURCE_SWATCHES = [
    ((0, 0, 0), 0), ((35, 31, 32), 0),
    ((255, 226, 194), 1), ((254, 212, 174), 1),
    ((255, 123, 50), 2), ((227, 98, 38), 3),
    ((255, 255, 255), 4),
]
WHITE = 4
BEIGE = 1
ORANGE = 2
DARK_ORANGE = 3
OUTSIDE = 255


def compile_mask(image, width, source_swatches=SOURCE_SWATCHES, fox=False):
    height = round(image.height * width / image.width)
    sample = np.asarray(image, dtype=np.int32)
    swatches = np.array([rgb for rgb, _ in source_swatches], dtype=np.int32)
    errors = ((sample[:, :, None, :] - swatches[None, None, :, :]) ** 2).sum(axis=3)
    best = np.argmin(errors, axis=2)
    uncertain = np.min(errors, axis=2) > 24 ** 2
    tones = np.array([shade for _, shade in source_swatches], dtype=np.uint8)[best]
    # Anti-aliased pixels are blends, not shades. Borrow the closest solid
    # label so a black-on-white edge cannot invent a thin beige border.
    closest = distance_transform_edt(uncertain, return_distances=False, return_indices=True)
    tones[uncertain] = tones[tuple(closest[:, uncertain])]

    labels = Image.new("L", (image.width + 2, image.height + 2), WHITE)
    labels.paste(Image.fromarray(tones), (1, 1))
    # Keep the white eye glint. Only white connected to the outside is blank.
    ImageDraw.floodfill(labels, (0, 0), OUTSIDE)
    labels = np.asarray(labels.crop((1, 1, image.width + 1, image.height + 1)))
    covers = np.stack([
        np.asarray(Image.fromarray(np.uint8(labels == tone) * 255).resize((width, height), Image.Resampling.BOX))
        for tone in range(len(TONES))
    ])
    solid_coverage = covers.sum(axis=0)
    indices = np.argmax(covers, axis=0).astype(np.uint8)
    indices[solid_coverage < 128] = OUTSIDE
    if fox:
        # Retain short dark strokes crossing only part of an orange cell.
        strokes = (indices == ORANGE) & (covers[DARK_ORANGE] >= 68)
        indices[strokes] = DARK_ORANGE
        clean_beige(indices)
    labels = Image.fromarray(indices)
    pixels = bytearray(labels.tobytes())
    reached = bytearray(len(pixels))
    largest = []
    for seed, tone in enumerate(pixels):
        if tone == OUTSIDE or reached[seed]:
            continue
        component = [seed]
        reached[seed] = 1
        for index in component:
            x, y = index % width, index // width
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                if 0 <= x + dx < width and 0 <= y + dy < height:
                    other = index + dy * width + dx
                    if pixels[other] != OUTSIDE and not reached[other]:
                        reached[other] = 1
                        component.append(other)
        if len(component) > len(largest):
            largest = component
    # A thin piece of the neighbouring line drawing crosses the crop edge.
    # The colored fox itself forms one connected silhouette.
    result = bytearray([OUTSIDE] * len(pixels))
    for index in largest:
        result[index] = pixels[index]
    return Image.frombytes("L", (width, height), bytes(result))


def clean_beige(indices):
    # An orange-to-white antialias can resemble beige. The real beige
    # areas have solid interiors. Keep their contour, but drop specks and
    # one-cell fringes that extend away from those interiors.
    beige = indices == BEIGE
    regions, _ = label(beige, np.ones((3, 3), dtype=bool))
    sizes = np.bincount(regions.ravel())
    core = binary_erosion(beige) & (sizes[regions] >= 24)
    keep = binary_dilation(core, iterations=2, mask=beige)
    unwanted = beige & ~keep
    other_sand = (indices != BEIGE) & (indices != OUTSIDE) & (indices != WHITE)
    spread, nearest = distance_transform_edt(~other_sand, return_indices=True)
    replace = unwanted & (spread <= 3)
    indices[replace] = indices[tuple(nearest[:, replace])]
    indices[unwanted & ~replace] = OUTSIDE


WOODLAND = {
    "wolf": ((512, 0, 1054, 515),
        [(23, 18, 19), (253, 229, 204), (160, 153, 152), (94, 86, 87), (255, 255, 255)],
        [[(20, 17, 15)], [(252, 234, 216), (252, 240, 222), (241, 220, 202)],
         [(168, 162, 162), (170, 155, 154)], [(126, 120, 120), (108, 102, 102), (90, 84, 78)], [(255, 255, 255)]]),
    "squirrel": ((1060, 0, 1536, 515),
        [(40, 23, 16), (252, 222, 181), (255, 132, 60), (194, 75, 29), (255, 255, 255)],
        [[(17, 12, 8), (108, 60, 30), (115, 65, 36)], [(252, 228, 198), (247, 214, 176)],
         [(252, 126, 60), (228, 144, 78)], [(234, 102, 42), (212, 85, 34), (180, 72, 30)], [(255, 255, 255)]]),
    "deer": ((30, 500, 500, 1024),
        [(20, 15, 12), (254, 226, 190), (220, 140, 78), (120, 68, 34), (255, 255, 255)],
        [[(16, 13, 9)], [(252, 228, 198), (252, 234, 204), (247, 220, 184)],
         [(222, 138, 78), (198, 120, 66)], [(90, 54, 36), (126, 78, 42), (147, 90, 51)], [(255, 255, 255)]]),
    "raccoon": ((515, 505, 1040, 1024),
        [(19, 16, 15), (252, 229, 205), (170, 159, 157), (73, 64, 65), (255, 255, 255)],
        [[(18, 15, 13)], [(252, 234, 216), (252, 240, 222), (241, 220, 202)],
         [(174, 162, 162), (192, 180, 174)], [(84, 72, 72), (96, 90, 90)], [(255, 255, 255)]]),
    "hedgehog": ((1043, 575, 1536, 1024),
        [(20, 14, 11), (252, 215, 169), (112, 62, 33), (165, 93, 52), (255, 255, 255)],
        [[(24, 18, 12), (30, 24, 18)], [(252, 222, 180), (252, 213, 171), (249, 191, 145)],
         [(120, 72, 42), (114, 66, 42)], [(144, 84, 48), (157, 96, 52)], [(255, 255, 255)]]),
}


def encode(mask, tones):
    print(f"{mask.width} x {mask.height}, {sum(value != OUTSIDE for value in mask.tobytes())} sand seeds")
    return {
        "width": mask.width,
        "height": mask.height,
        "tones": tones,
        "samples": base64.b64encode(mask.tobytes()).decode("ascii"),
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("reference", type=Path)
    parser.add_argument("--out", type=Path)
    parser.add_argument("--woodland", action="store_true")
    args = parser.parse_args()
    with Image.open(args.reference) as reference:
        image = reference.convert("RGB")
    if args.woodland:
        asset = {}
        for animal, (bounds, tones, sources) in WOODLAND.items():
            swatches = [(rgb, shade) for shade, group in enumerate(sources) for rgb in group]
            mask = compile_mask(image.crop(bounds), 238, swatches)
            footprint = mask.point(lambda tone: 0 if tone == OUTSIDE else 255).getbbox()
            print(animal, end=" ")
            asset[animal] = encode(mask.crop(footprint), tones)
        filename, variable = "sand-woodland-masks.js", "sandWoodlandMasks"
    else:
        asset = encode(compile_mask(image.crop((506, 0, 1020, 500)), 224, fox=True), TONES)
        filename, variable = "sand-fox-mask.js", "sandFoxMask"
    output = args.out or Path(__file__).with_name(filename)
    output.write_text(
        "// Generated by compile-stencil.py from the supplied reference.\n"
        + "const " + variable + " = " + json.dumps(asset, separators=(",", ":")) + ";\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
