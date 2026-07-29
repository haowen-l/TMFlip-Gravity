#!/usr/bin/env python3
"""
Deterministic chroma-key removal for the FlipGravity player sprite sheet.

`remove_image_background` is a salient-object matting model: it looks for ONE
subject. On a 3x3 sheet with 8 subjects it keeps whatever it considers salient
and leaves the rest, which is why its results swing between clean and filthy.

This tool does not guess. For every cell it samples the border ring to learn the
key colour, flood-fills the connected background away, drops leftover specks and
strips the halo ring. It only works when the generated backdrop is reasonably
flat -- a textured/shaded backdrop must be regenerated, not rescued.

Usage:
  python tools/key_out_background.py in.png                 # writes in place
  python tools/key_out_background.py in.png -o out.png
  python tools/key_out_background.py in.png --tol 40 --report
  python tools/key_out_background.py --self-test
"""

from __future__ import annotations

import argparse
import shutil
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SHEET = ROOT / "images" / "player_spritesheet.png"

COLS = 3
ROWS = 3
# Euclidean RGB distance treated as "same as key".
DEFAULT_TOL = 34.0
# Halo pixels sit further from the key; widen the tolerance for the edge pass.
DEFRINGE_TOL_SCALE = 1.5
DEFRINGE_PASSES = 2
# Connected blobs smaller than this are matting debris, not artwork.
DEFAULT_MIN_AREA = 24
# A cell whose background spread exceeds this is not flat enough to key.
FLATNESS_LIMIT = 26.0


def _cell_slice(index: int, cw: int, ch: int) -> tuple[slice, slice]:
    col, row = index % COLS, index // COLS
    return slice(row * ch, (row + 1) * ch), slice(col * cw, (col + 1) * cw)


def _border_ring(h: int, w: int, width: int = 2) -> np.ndarray:
    ring = np.zeros((h, w), dtype=bool)
    ring[:width, :] = True
    ring[-width:, :] = True
    ring[:, :width] = True
    ring[:, -width:] = True
    return ring


def _grow(seed: np.ndarray, allowed: np.ndarray) -> np.ndarray:
    """4-connected flood fill of `seed` restricted to `allowed`."""
    reach = seed & allowed
    while True:
        grown = reach.copy()
        grown[1:, :] |= reach[:-1, :]
        grown[:-1, :] |= reach[1:, :]
        grown[:, 1:] |= reach[:, :-1]
        grown[:, :-1] |= reach[:, 1:]
        grown &= allowed
        if np.array_equal(grown, reach):
            return reach
        reach = grown


def _despeckle(opaque: np.ndarray, min_area: int) -> np.ndarray:
    """Return a mask of pixels belonging to blobs smaller than `min_area`."""
    h, w = opaque.shape
    seen = ~opaque
    drop = np.zeros((h, w), dtype=bool)
    for y0, x0 in zip(*np.nonzero(opaque)):
        if seen[y0, x0]:
            continue
        blob: list[tuple[int, int]] = []
        queue = deque([(int(y0), int(x0))])
        seen[y0, x0] = True
        while queue:
            y, x = queue.popleft()
            blob.append((y, x))
            for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if 0 <= ny < h and 0 <= nx < w and not seen[ny, nx]:
                    seen[ny, nx] = True
                    queue.append((ny, nx))
        if len(blob) < min_area:
            for y, x in blob:
                drop[y, x] = True
    return drop


def key_out_cell(
    rgba: np.ndarray, tol: float, min_area: int
) -> tuple[np.ndarray, dict[str, float]]:
    """Key one cell in place; returns the cell and per-cell stats."""
    rgb = rgba[:, :, :3].astype(np.float32)
    h, w = rgb.shape[:2]

    ring = _border_ring(h, w)
    ring_px = rgb[ring]
    key = np.median(ring_px, axis=0)
    spread = float(np.median(np.linalg.norm(ring_px - key, axis=1)))

    dist = np.linalg.norm(rgb - key, axis=2)
    background = dist <= tol
    reach = _grow(ring & background, background)

    # Enclosed pockets (armpits, between legs) never touch the border, so key
    # them by colour alone once the outer background is known to be flat.
    pockets = background & ~reach
    if spread <= FLATNESS_LIMIT:
        reach |= pockets

    alpha = rgba[:, :, 3].astype(np.int16)
    alpha[reach] = 0

    for _ in range(DEFRINGE_PASSES):
        opaque = alpha > 0
        edge = np.zeros_like(opaque)
        transparent = ~opaque
        edge[1:, :] |= transparent[:-1, :]
        edge[:-1, :] |= transparent[1:, :]
        edge[:, 1:] |= transparent[:, :-1]
        edge[:, :-1] |= transparent[:, 1:]
        halo = opaque & edge & (dist <= tol * DEFRINGE_TOL_SCALE)
        if not halo.any():
            break
        alpha[halo] = 0

    debris = _despeckle(alpha > 0, min_area)
    alpha[debris] = 0

    rgba[:, :, 3] = alpha.astype(np.uint8)
    # Neutralise colour of fully transparent pixels so no key tint can bleed
    # back when the engine filters or premultiplies the texture.
    rgba[:, :, :3][alpha == 0] = 0

    coverage = float((alpha > 0).mean())
    return rgba, {
        "key_r": float(key[0]),
        "key_g": float(key[1]),
        "key_b": float(key[2]),
        "bg_spread": spread,
        "coverage": coverage,
        "debris": float(debris.sum()),
    }


def key_out(
    img: Image.Image, tol: float, min_area: int, report: bool
) -> tuple[Image.Image, list[str]]:
    W, H = img.size
    warnings: list[str] = []
    if W % COLS or H % ROWS:
        raise SystemExit(
            f"size {W}x{H} is not divisible by {COLS}x{ROWS}; regenerate the sheet"
        )

    cw, ch = W // COLS, H // ROWS
    arr = np.array(img.convert("RGBA"))

    for i in range(COLS * ROWS):
        ys, xs = _cell_slice(i, cw, ch)
        cell = arr[ys, xs].copy()
        cell, stats = key_out_cell(cell, tol, min_area)
        arr[ys, xs] = cell

        flat = stats["bg_spread"] <= FLATNESS_LIMIT
        if report:
            print(
                f"cell {i}: key=({stats['key_r']:.0f},{stats['key_g']:.0f},"
                f"{stats['key_b']:.0f}) spread={stats['bg_spread']:.1f} "
                f"coverage={stats['coverage']:.1%} debris={stats['debris']:.0f} "
                f"{'flat' if flat else 'NOT FLAT'}"
            )
        if not flat:
            warnings.append(
                f"cell {i}: backdrop is not flat (spread {stats['bg_spread']:.1f} "
                f"> {FLATNESS_LIMIT}) — regenerate on a solid key colour"
            )
        if stats["coverage"] > 0.75:
            warnings.append(
                f"cell {i}: {stats['coverage']:.0%} still opaque — key colour "
                f"likely too close to the character"
            )

    return Image.fromarray(arr, "RGBA"), warnings


def _synthetic_sheet() -> Image.Image:
    """Hard-edged stand-in artwork with correct cell padding, for the self-test."""
    from PIL import ImageDraw

    cw, ch = 272, 263
    img = Image.new("RGBA", (cw * COLS, ch * ROWS), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    for i in range(8):
        col, row = i % COLS, i // COLS
        x0, y0 = col * cw + 40, row * ch + 30
        x1, y1 = col * cw + cw - 40, row * ch + ch - 30
        draw.ellipse(
            (x0, y0, x1, y1),
            fill=(120, 90, 200, 255),
            outline=(12, 12, 12, 255),
            width=6,
        )
        draw.rectangle(
            (x0 + 30, y0 + 40, x0 + 70, y1 - 40), fill=(240, 230, 120, 255)
        )
    return img


def self_test() -> None:
    """Composite known artwork onto a flat key, re-key it, compare alphas.

    The artwork carries the mandated near-black outline, so a near-black key is
    expected to eat that outline — which is exactly why near-white is the
    recommended key colour.
    """
    src = _synthetic_sheet()
    a0 = np.array(src.split()[3]) > 8
    results: dict[tuple[int, int, int], float] = {}

    for key in ((242, 242, 242), (128, 128, 128), (10, 10, 10)):
        flat = Image.new("RGBA", src.size, key + (255,))
        flat.alpha_composite(src)
        keyed, warnings = key_out(flat, DEFAULT_TOL, DEFAULT_MIN_AREA, report=False)

        a1 = np.array(keyed.split()[3]) > 8
        union = (a0 | a1).sum()
        iou = float((a0 & a1).sum() / union) if union else 1.0
        results[key] = iou
        print(
            f"key #{key[0]:02X}{key[1]:02X}{key[2]:02X}: silhouette IoU={iou:.4f} "
            f"leaked={int((a1 & ~a0).sum())}px eaten={int((a0 & ~a1).sum())}px "
            f"warn={len(warnings)}"
        )

    if results[(242, 242, 242)] < 0.97:
        raise SystemExit("self-test FAILED: near-white key lost the silhouette")
    if results[(10, 10, 10)] > 0.97:
        print("NOTE: near-black key no longer collides with the outline")
    print("self-test ok (near-white key is the safe default)")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("image", nargs="?", help="sheet to key out")
    parser.add_argument("-o", "--out", help="output path (default: in place)")
    parser.add_argument("--tol", type=float, default=DEFAULT_TOL)
    parser.add_argument("--min-area", type=int, default=DEFAULT_MIN_AREA)
    parser.add_argument("--report", action="store_true")
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()

    if args.self_test:
        self_test()
        return
    if not args.image:
        parser.error("image path required (or use --self-test)")

    src = Path(args.image)
    if not src.exists():
        raise SystemExit(f"missing {src}")
    dst = Path(args.out) if args.out else src

    img = Image.open(src)
    print(f"== key out {src} ({img.mode} {img.size[0]}x{img.size[1]}) ==")
    keyed, warnings = key_out(img, args.tol, args.min_area, report=True)

    if dst == src:
        backup = src.with_name(f"{src.stem}_before_key.png")
        shutil.copy2(src, backup)
        print(f"backup -> {backup}")
    keyed.save(dst)
    print(f"wrote {dst}")

    if warnings:
        print("\nWARNINGS — do NOT install:")
        for w in warnings:
            print(f"  - {w}")
        sys.exit(1)
    print("RESULT: ok")


if __name__ == "__main__":
    main()
