#!/usr/bin/env python3
"""
Verify (and optionally fix) the FlipGravity player sprite sheet slicing safety.

The engine slices `images/player_spritesheet.png` by width/3 and height/3 and
renders each cell with bilinear filtering. If artwork touches a cell border,
neighbouring cells bleed into the frame while playing ("串台").

Checks:
  1. Sheet size is exactly divisible by COLS/ROWS (no half-pixel cells).
  2. Sheet matches the expected 816×789 (warn only).
  3. Every occupied cell keeps a fully transparent safe margin on all 4 sides.
  4. Exactly 8 occupied cells; index 8 empty.
  5. Uniform character scale across cells (content height spread).
  6. Walk cells 1..6 form one symmetric 6-frame cycle (stride, phase, pairing).

Usage:
  python tools/verify_player_sheet.py            # verify only
  python tools/verify_player_sheet.py --fix      # rescale content to add margin
  python tools/verify_player_sheet.py --no-walk  # skip the walk-cycle analysis
"""

from __future__ import annotations

import argparse
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SHEET = ROOT / "images" / "player_spritesheet.png"
WEB_SHEET = ROOT / ".web" / "assets" / "images" / "player_spritesheet.png"
BACKUPS = ROOT / "backups"

COLS = 3
ROWS = 3
EXPECTED_W = 816
EXPECTED_H = 789

# Minimum transparent border inside each cell, as a fraction of cell size.
# ≥10% transparent dead zone on every side — bilinear sampling at cell borders
# otherwise pulls in the neighbour frame ("串台").
MARGIN_RATIO = 0.10
# Cells expected to hold artwork (index 8 stays empty).
OCCUPIED = list(range(8))
# Cells whose feet should sit on a shared baseline (jump + walk).
GROUNDED = [0, 1, 2, 3, 4, 5, 6]
AIRBORNE = [7]
# One walk cycle: frames 1..3 are the first half step, 4..6 repeat them with the
# opposite leg leading, so frame i and frame i+3 are the same phase mirrored.
WALK = [1, 2, 3, 4, 5, 6]
WALK_PAIRS = [(1, 4), (2, 5), (3, 6)]
# Foot span is measured over the bottom slice of the figure and normalised by
# figure height, so it is independent of the character's absolute size.
FOOT_SLICE = 0.12
MIN_CONTACT_STRIDE = 0.35
MIN_STRIDE_CONTRAST = 1.6
MAX_PAIR_STRIDE_DIFF = 0.25
MIN_PAIR_IOU = 0.55
MAX_NEIGHBOUR_IOU = 0.93


def cell_box(index: int, cw: int, ch: int) -> tuple[int, int, int, int]:
    col, row = index % COLS, index // COLS
    return (col * cw, row * ch, (col + 1) * cw, (row + 1) * ch)


def _silhouette(alpha: Image.Image, index: int, cw: int, ch: int) -> np.ndarray | None:
    """Cropped boolean silhouette of one cell's artwork."""
    cell = np.array(alpha.crop(cell_box(index, cw, ch))) > 8
    if not cell.any():
        return None
    ys, xs = np.nonzero(cell)
    return cell[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]


def _foot_span(sil: np.ndarray) -> float:
    """Horizontal spread of the feet, normalised by figure height."""
    h = sil.shape[0]
    band = sil[h - max(1, int(h * FOOT_SLICE)) :, :]
    cols = np.nonzero(band.any(axis=0))[0]
    if cols.size == 0:
        return 0.0
    return float((cols.max() - cols.min() + 1) / h)


def _pose_iou(a: np.ndarray, b: np.ndarray) -> float:
    """Silhouette overlap with both figures bottom-centre aligned."""
    h, w = max(a.shape[0], b.shape[0]), max(a.shape[1], b.shape[1])

    def place(s: np.ndarray) -> np.ndarray:
        out = np.zeros((h, w), dtype=bool)
        oy, ox = h - s.shape[0], (w - s.shape[1]) // 2
        out[oy : oy + s.shape[0], ox : ox + s.shape[1]] = s
        return out

    pa, pb = place(a), place(b)
    union = (pa | pb).sum()
    return float((pa & pb).sum() / union) if union else 1.0


def _circular_peaks(values: list[float]) -> int:
    n = len(values)
    return sum(
        1
        for i in range(n)
        if values[i] > values[(i - 1) % n] and values[i] > values[(i + 1) % n]
    )


def analyse_walk(alpha: Image.Image, cw: int, ch: int) -> list[str]:
    """Check that cells 1..6 read as one symmetric walk cycle."""
    errors: list[str] = []
    sils: dict[int, np.ndarray] = {}
    for i in WALK:
        sil = _silhouette(alpha, i, cw, ch)
        if sil is None:
            errors.append(f"walk: cell {i} is empty")
            return errors
        sils[i] = sil

    spans = {i: _foot_span(sils[i]) for i in WALK}
    print("\n-- walk cycle (cells 1..6) --")
    for i in WALK:
        print(f"walk {i}: foot span {spans[i]:.3f} x height")

    widest = max(spans.values())
    narrowest = min(spans.values())
    if widest < MIN_CONTACT_STRIDE:
        errors.append(
            f"walk: widest stride is only {widest:.2f}h (need ≥ {MIN_CONTACT_STRIDE}) "
            f"— contact frames barely open the legs"
        )
    contrast = widest / narrowest if narrowest else float("inf")
    print(f"stride contrast (widest/narrowest): {contrast:.2f}")
    if contrast < MIN_STRIDE_CONTRAST:
        errors.append(
            f"walk: stride contrast {contrast:.2f} < {MIN_STRIDE_CONTRAST} "
            f"— contact and passing frames look alike"
        )

    peaks = _circular_peaks([spans[i] for i in WALK])
    print(f"stride peaks around the cycle: {peaks} (expect 2)")
    if peaks != 2:
        errors.append(
            f"walk: {peaks} stride peaks in the cycle, expected 2 "
            f"(one contact per half step)"
        )

    for a, b in WALK_PAIRS:
        rel = abs(spans[a] - spans[b]) / max(spans[a], spans[b], 1e-6)
        iou = _pose_iou(sils[a], sils[b])
        print(f"pair {a}<->{b}: stride diff {rel:.1%}, pose IoU {iou:.3f}")
        if rel > MAX_PAIR_STRIDE_DIFF:
            errors.append(
                f"walk: frames {a} and {b} differ by {rel:.0%} in stride "
                f"(≤ {MAX_PAIR_STRIDE_DIFF:.0%}) — the two half steps are not equal"
            )
        if iou < MIN_PAIR_IOU:
            errors.append(
                f"walk: frames {a} and {b} overlap only {iou:.2f} — they should be "
                f"the same phase with the legs swapped"
            )

    for i in WALK:
        j = WALK[(WALK.index(i) + 1) % len(WALK)]
        iou = _pose_iou(sils[i], sils[j])
        if iou > MAX_NEIGHBOUR_IOU:
            errors.append(
                f"walk: frames {i} and {j} are {iou:.2f} identical — near-duplicate poses"
            )

    return errors


def verify(img: Image.Image, check_walk: bool = True) -> list[str]:
    errors: list[str] = []
    W, H = img.size

    if W % COLS or H % ROWS:
        errors.append(
            f"size {W}×{H} is not divisible by {COLS}×{ROWS} "
            f"(remainder {W % COLS}×{H % ROWS}) — slicing lands mid-figure"
        )
        return errors

    if (W, H) != (EXPECTED_W, EXPECTED_H):
        print(f"WARN: size {W}×{H} != expected {EXPECTED_W}×{EXPECTED_H}")

    cw, ch = W // COLS, H // ROWS
    min_mx = max(1, int(round(cw * MARGIN_RATIO)))
    min_my = max(1, int(round(ch * MARGIN_RATIO)))
    print(f"cell {cw}×{ch}; required margin ≥ {min_mx}px / {min_my}px")

    alpha = img.split()[3]
    heights: list[int] = []

    for i in range(COLS * ROWS):
        bbox = alpha.crop(cell_box(i, cw, ch)).getbbox()
        if bbox is None:
            if i in OCCUPIED:
                errors.append(f"cell {i}: empty but expected artwork")
            else:
                print(f"cell {i}: empty (ok)")
            continue

        if i not in OCCUPIED:
            errors.append(f"cell {i}: expected empty but contains artwork")
            continue

        left, top, right, bottom = bbox
        ml, mt, mr, mb = left, top, cw - right, ch - bottom
        heights.append(bottom - top)
        bad = [
            name
            for name, val, need in (
                ("left", ml, min_mx),
                ("top", mt, min_my),
                ("right", mr, min_mx),
                ("bottom", mb, min_my),
            )
            if val < need
        ]
        status = "BLEED " + "/".join(bad) if bad else "ok"
        print(f"cell {i}: margins L{ml} T{mt} R{mr} B{mb} — {status}")
        if bad:
            errors.append(f"cell {i}: artwork touches {', '.join(bad)} edge")

    if heights:
        spread = (max(heights) - min(heights)) / max(heights)
        print(f"content height spread: {spread:.1%}")
        if spread > 0.25:
            errors.append(
                f"character scale differs across cells by {spread:.0%} (>25%)"
            )

    if check_walk:
        errors.extend(analyse_walk(alpha, cw, ch))

    return errors


def fix(img: Image.Image) -> Image.Image:
    """Rescale every cell's content with one shared factor so all cells gain margin."""
    W, H = img.size
    if W % COLS or H % ROWS:
        raise SystemExit("cannot fix: sheet size not divisible by 3 — regenerate instead")

    cw, ch = W // COLS, H // ROWS
    mx = max(1, int(round(cw * MARGIN_RATIO)))
    my = max(1, int(round(ch * MARGIN_RATIO)))
    avail_w, avail_h = cw - 2 * mx, ch - 2 * my

    alpha = img.split()[3]
    content: dict[int, tuple[Image.Image, tuple[int, int, int, int]]] = {}
    scale = 1.0

    for i in OCCUPIED:
        box = cell_box(i, cw, ch)
        bbox = alpha.crop(box).getbbox()
        if bbox is None:
            continue
        left, top, right, bottom = bbox
        crop = img.crop(
            (box[0] + left, box[1] + top, box[0] + right, box[1] + bottom)
        )
        content[i] = (crop, bbox)
        scale = min(scale, avail_w / crop.width, avail_h / crop.height)

    print(f"shared content scale: {scale:.4f}")

    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    for i, (crop, _bbox) in content.items():
        nw = max(1, int(round(crop.width * scale)))
        nh = max(1, int(round(crop.height * scale)))
        art = crop.resize((nw, nh), Image.Resampling.LANCZOS)
        cx, cy = cell_box(i, cw, ch)[:2]
        x = cx + (cw - nw) // 2
        if i in AIRBORNE:
            y = cy + (ch - nh) // 2
        else:
            y = cy + ch - my - nh  # bottom-align grounded poses to one baseline
        out.paste(art, (x, y), art)
    return out


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--fix", action="store_true", help="rescale content to add safe margin")
    parser.add_argument("--sheet", default=str(SHEET))
    parser.add_argument(
        "--no-walk", action="store_true", help="skip the walk-cycle analysis"
    )
    args = parser.parse_args()

    path = Path(args.sheet)
    if not path.exists():
        raise SystemExit(f"missing {path}")

    check_walk = not args.no_walk
    img = Image.open(path).convert("RGBA")
    print(f"== verify {path} ==")
    errors = verify(img, check_walk)

    if not errors:
        print("RESULT: ok — safe to slice")
        return

    print("\nRESULT: FAIL")
    for e in errors:
        print(f"  - {e}")

    if not args.fix:
        sys.exit(1)

    if all(e.startswith("walk:") for e in errors):
        print("\nwalk-cycle problems cannot be fixed by rescaling — regenerate the sheet")
        sys.exit(1)

    print("\n== fix ==")
    BACKUPS.mkdir(parents=True, exist_ok=True)
    backup = BACKUPS / f"{path.stem}_before_margin_fix.png"
    shutil.copy2(path, backup)
    print(f"backup -> {backup}")

    fixed = fix(img)
    fixed.save(path)
    print(f"wrote {path}")
    if WEB_SHEET.parent.is_dir():
        shutil.copy2(path, WEB_SHEET)
        print(f"synced {WEB_SHEET}")

    print("\n== re-verify ==")
    errors = verify(Image.open(path).convert("RGBA"), check_walk)
    if errors:
        print("RESULT: still failing")
        for e in errors:
            print(f"  - {e}")
        sys.exit(1)
    print("RESULT: ok — safe to slice")


if __name__ == "__main__":
    main()
