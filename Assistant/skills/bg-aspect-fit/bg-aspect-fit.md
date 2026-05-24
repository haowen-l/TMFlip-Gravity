---
name: bg-aspect-fit
description: Guides background, floor, and ceiling PNG regeneration in FlipGravity by chaining reference-aware image generation, seamless tiling, tile-score validation, and aspect-ratio-preserving constant sync. Use when regenerating or theme-swapping the environment visuals — `images/Background_2.png`, `images/base2_floor.png`, `images/base2_ceiling.png` (e.g., "Change the background to cyberpunk night city", "Make the floor and ceiling metallic", "Reskin the environment to a horror theme", "Swap the background to a forest").
include: as_needed
agents:
  - task
  - scripting
local_tools:
  - generate_gameplan_image_bulk
  - make_image_tileable
  - get_image_tile_score
  - understand_image
---

# How to regenerate FlipGravity environment images (background / floor / ceiling)

This skill replaces the legacy `generate_image_bulk` workflow that loses aspect ratio and leaves visible seams on the scrolling background.

## Target assets

| Asset | Role | Aspect-ratio sensitivity |
|---|---|---|
| `images/Background_2.png` | Horizontally scrolling tile background (parallax 0.5x) | **High** — `BG_TILE_W = 844 × width / height` must be recomputed |
| `images/base2_floor.png` | Floor decoration overlay | Low — `Stretch="Uniform"` preserves it via letterboxing |
| `images/base2_ceiling.png` | Ceiling decoration overlay | Low — same as floor |

## Sync targets (after regeneration)

| File | What to update |
|---|---|
| `Scripts/FlipGravityConstants.ts` | `BG_TILE_W` numeric value + the size comment (e.g. `(3136x1280)`) |
| `Scripts/FlipGravity.xaml` | The two Background_2 `Border` elements' `Width` attribute (currently `"2067.8"`) + the AI-WARN / AI-NOTE size comments |

`BG_TILE_STEP = BG_TILE_W - 2` is a derived constant — do not edit it.

## Workflow

### Step 0: Measure reference aspect ratios FIRST

CRITICAL: `generate_gameplan_image_bulk` does NOT reliably inherit the aspect ratio of `attachments`. Empirically, it tends to output square (1024×1024) regardless of the reference shape. To force aspect preservation, you must **measure the reference dimensions first and embed them in the prompt as a number**.

Use `understand_image` with **absolute paths** to extract the width and height of each existing reference image:

```
understand_image(
  attachments: [
    "<abs>/images/Background_2.png",
    "<abs>/images/base2_floor.png",
    "<abs>/images/base2_ceiling.png"
  ],
  prompt: "For each image, reply with the dimensions in this exact format: 'filename: width=N, height=M' (one line per image, integers only)."
)
```

Record each `W:H` and compute the aspect ratio (e.g., `585:304` → `1.92:1`). These numbers are used in Step 1's prompts.

### Step 1: Regenerate with reference attachments AND numeric aspect ratios

Use `generate_gameplan_image_bulk` with reference attachments **and** the numeric aspect ratio embedded in each prompt. The numeric form is what actually steers the generator — the attachment alone is insufficient.

CRITICAL: `attachments`, `outputDirectory`, and `outputFileName` must all be **absolute paths** (e.g., `C:/Users/.../FlipGravoty_1/images/Background_2.png`). Relative paths fail with `file not found`.

```
generate_gameplan_image_bulk(
  variations: [
    {
      id: "background",
      attachments: ["<abs>/images/Background_2.png"],
      prompt: "<theme description>. STRICT aspect ratio 2.45:1 (W:H = 3136:1280), wide panoramic horizontal scrolling background. Do not output square. Seamless horizontally tileable, no visible seams at left/right edges.",
      outputDirectory: "<abs>/images",
      outputFileName: "Background_2.png"
    },
    {
      id: "floor",
      attachments: ["<abs>/images/base2_floor.png"],
      prompt: "<floor theme>. STRICT aspect ratio 1.20:1 (W:H = 585:486), wide horizontal strip. Do not output square. Seamless horizontally tileable.",
      outputDirectory: "<abs>/images",
      outputFileName: "base2_floor.png"
    },
    {
      id: "ceiling",
      attachments: ["<abs>/images/base2_ceiling.png"],
      prompt: "<ceiling theme>. STRICT aspect ratio 1.92:1 (W:H = 585:304), wide horizontal strip. Do not output square. Seamless horizontally tileable.",
      outputDirectory: "<abs>/images",
      outputFileName: "base2_ceiling.png"
    }
  ],
  returnUrlsDirectly: true
)
```

CRITICAL: Each prompt MUST contain the literal phrase `STRICT aspect ratio W:H` with the numbers from Step 0, AND `Do not output square`. Natural-language hints like "same aspect as reference" alone do NOT work.

CRITICAL: Total prompt length per variation must be ≤ 550 chars.

### Step 1.5: Verify generated aspect ratio matches reference

After Step 1, call `understand_image` again to verify each generated image's actual dimensions, then compute the aspect-ratio drift from the reference.

```
understand_image(
  attachments: [
    "<abs>/images/Background_2.png",
    "<abs>/images/base2_floor.png",
    "<abs>/images/base2_ceiling.png"
  ],
  prompt: "For each image, reply with 'filename: width=N, height=M' (one line per image)."
)
```

Compute `drift = |new_aspect - ref_aspect| / ref_aspect` for each image.

| Drift | Action |
|---|---|
| < 0.10 (10%) | Pass — proceed to Step 2 |
| 0.10–0.30 | Marginal — re-run Step 1 with `"strictly preserve the input aspect ratio"` appended to the prompt |
| ≥ 0.30 | Fail — likely Meta AI's API ignored the aspect hint. Re-run Step 1 up to 2 times. If still failing, **report to user with both reference and new dimensions**, and ask whether to accept the new aspect (in which case Border.Height / Canvas.Top in XAML must also be recomputed — see Step 6c). |

Aspect drift ≥ 30% on **floor** or **ceiling** is especially damaging because they tile horizontally with `Stretch="Uniform"` + AlignmentY — a shorter aspect means a narrower display width, creating visible gaps in the scroll loop.

### Step 2: Make tileable

Apply `make_image_tileable` to remove residual horizontal seams. The prompt should be a **material description** (not a scene description).

```
make_image_tileable(
  attachments: ["<abs>/images/Background_2.png"],
  prompt: "cyberpunk neon city skyline at night"     // material-style description works best
)
```

Repeat for `base2_floor.png` and `base2_ceiling.png` (these also tile horizontally during scroll).

### Step 3: Validate with tile score

Call `get_image_tile_score` on each image. The score is 0.0–1.0.

| Score | Action |
|---|---|
| ≥ 0.90 | Pass — proceed to Step 4 |
| 0.70–0.89 | Marginal — re-apply `make_image_tileable` once, rescore |
| < 0.70 | Fail — revise the prompt and re-run Step 1 (max 3 loops) |

If 3 loops still score < 0.90, report the score to the user and ask whether to proceed anyway.

### Step 4: Reuse the dimensions captured in Step 1.5

The actual dimensions of all three generated PNGs were already captured during Step 1.5 (aspect verification). **Do not call `understand_image` again** — reuse those numbers for the `BG_TILE_W` calculation in Step 5.

If for some reason Step 1.5 was skipped (not recommended), call `understand_image` here with absolute paths:

```
understand_image(
  attachments: ["<abs>/images/Background_2.png"],
  prompt: "Reply with ONLY the image dimensions in this exact format: 'width: N, height: M' where N and M are integer pixel values."
)
```

If the model's reply is ambiguous, ask the user to confirm the dimensions from the MHS Asset Browser.

### Step 5: Compute BG_TILE_W

```
BG_TILE_W = 844 × width / height
```

Reference table (Canvas height = 844):

| Image (W × H) | BG_TILE_W |
|---|---|
| 1024 × 1024 (1:1) | 844.0 |
| 1536 × 832 (≈1.85:1) | 1558.7 |
| 1792 × 1024 (1.75:1) | 1477.0 |
| 2048 × 1024 (2:1) | 1688.0 |
| 3136 × 1280 (2.45:1) | 2067.8 (current default) |
| 4096 × 1024 (4:1) | 3376.0 |

### Step 6: Sync code

#### 6a. `Scripts/FlipGravityConstants.ts`

Update the numeric value and the explanatory comment:

```ts
// 背景タイル幅: Background_2.png (<new W>x<new H>) を Canvas 全高 844 にスケールした自然幅
export const BG_TILE_W = <new value>;
```

Do **not** touch `BG_TILE_STEP = BG_TILE_W - 2` (derived).

#### 6b. `Scripts/FlipGravity.xaml`

Two `Border` elements own `Background_2`. Find them by grepping `ImageSource="/Root;component/images/Background_2.png"` and update each `Width` attribute.

Use `replace_text_local_file` with `replace_all: true` if both Border widths share the exact same old value.

Update AI-WARN / AI-NOTE size comments inline as well.

#### 6c. base2_floor / base2_ceiling — recompute layout when aspect drifts

`Stretch="Uniform"` preserves the image's aspect ratio inside the Border, so when the **image's aspect ratio changes**, the **rendered width inside the Border also changes**. This creates visible gaps in the horizontal scroll loop if not compensated.

**Concrete example** (why this matters):
- Original ceiling 585×304, Border `Height=210` with `Stretch="Uniform"` → rendered width ≈ `210 × 585/304 ≈ 404 px`
- New ceiling 1024×1024, same Border `Height=210` → rendered width = `210 × 1024/1024 = 210 px`
- → Effective image width drops by ~half, creating an obvious **gap between scroll tiles**

**Decision rule**:

| New aspect vs reference aspect | Action |
|---|---|
| Drift < 10% (Step 1.5 passed) | Only update inline size comments (e.g., `(585x304)` → new size). Border sizes can stay |
| Drift ≥ 10% | Recompute Border layout: keep the image's bottom/top edge anchored at the play boundary (Y=100 ceiling / Y=500 floor), and adjust `Height` so the rendered width still spans the Canvas width (390 px) or the desired scroll tile width |

**Recompute formula** (when drift ≥ 10%):

For floor (anchored at top edge Y=500):
- Target display: image's top edge at Y=500, image spans Canvas width 390 at its natural aspect
- New `Height` = `390 × new_height / new_width`
- `Canvas.Top` = `500` (unchanged, AlignmentY="Top" keeps top edge anchored)

For ceiling (anchored at bottom edge Y=100):
- Target display: image's bottom edge at Y=100, image spans Canvas width 390 at its natural aspect
- New `Height` = `390 × new_height / new_width`
- `Canvas.Top` = `100 - new_Height` (bottom edge stays at Y=100, AlignmentY="Bottom")

Update inline size comments to match (`(585x304)` → `(new_W x new_H)`).

## Important Rules

- CRITICAL: NEVER call `generate_image_bulk` directly for these three assets. It loses the reference aspect ratio and produces seams.
- CRITICAL: `generate_gameplan_image_bulk` does NOT inherit aspect ratio from `attachments` alone. You MUST embed the numeric aspect ratio (e.g., `STRICT aspect ratio 1.92:1 (W:H = 585:304)`) in the prompt AND include `Do not output square`. Without this, the model commonly outputs 1024×1024 regardless of the reference.
- CRITICAL: Always run Step 0 (measure reference) BEFORE Step 1 (generation). Without numeric W:H, Step 1 cannot construct a valid prompt.
- CRITICAL: Always run Step 1.5 (aspect verification) AFTER Step 1. If drift ≥ 30%, the floor/ceiling will have visible gaps in the scroll loop.
- CRITICAL: All file paths passed to `generate_gameplan_image_bulk`, `make_image_tileable`, `understand_image` must be **absolute**.
- CRITICAL: NoesisGUI `ImageBrush.ImageSource` is a static literal — do NOT try to bind it dynamically. Always edit the XAML string directly.
- CRITICAL: `BG_TILE_W` must match `Border.Width` exactly. Updating one without the other causes a jump in the scroll loop.
- CRITICAL: For floor/ceiling, if aspect ratio drifts ≥10% from reference, you MUST recompute Border.Height and Canvas.Top (Step 6c). Leaving the old Border dimensions causes the image to render narrower than expected, creating visible scroll-loop gaps.
- The `Background_2` border uses `Stretch="Fill"` intentionally. Keep it — the Border width is sized to match the image aspect ratio so no distortion occurs.
- Background_2's horizontal scroll relies on `BG_TILE_STEP = BG_TILE_W - 2` (2 px overlap between adjacent tiles to hide sub-pixel rounding). Never override this formula.

## Troubleshooting

- **`generate_gameplan_image_bulk` returns "attachments not supported"** — fall back to calling `generate_image` once per asset, passing `attachments` per call.
- **Tile score stays low after `make_image_tileable`** — shorten the prompt to a pure material name (e.g., `"neon cyberpunk skyline"`); long compositional instructions can hurt.
- **All generated images come out 1024×1024 even though references were attached** — this is the default failure mode of `generate_gameplan_image_bulk`. Ensure Step 0 measured the references and Step 1 embedded `STRICT aspect ratio W:H` + `Do not output square` in EVERY variation's prompt. If it still fails after 3 retries in Step 1.5, accept the new aspect and recompute Border.Height / Canvas.Top in Step 6c.
- **Floor/ceiling has visible gaps in horizontal scroll after regeneration** — this is the symptom of aspect drift without Step 6c recomputation. Run `understand_image` on the current floor/ceiling, compute the effective rendered width at the current Border.Height, and if it's narrower than the Canvas width (390 px) or the previous rendered width, recompute Border.Height per Step 6c.
- **`understand_image` returns a vague answer** — ask the user to check the dimensions in the MHS Asset Browser and supply them manually.

## Related

- `Docs/ART_DIRECTION.md` — full asset table and theme guidance
- `Docs/PROJECT_SUMMARY.md` — Known Constraints (NoesisGUI static literal, BG_TILE_W formula)
- `Assistant/skills/customizing-environment-visuals/customizing-environment-visuals.md` — higher-level entry point for environment-visual remix requests
