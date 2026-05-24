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

### Step 1: Regenerate with reference attachments

Use `generate_gameplan_image_bulk` so each variation can attach the **existing** image as a reference. This preserves aspect ratio without manual recomputation.

CRITICAL: `attachments`, `outputDirectory`, and `outputFileName` must all be **absolute paths** (e.g., `C:/Users/.../FlipGravoty_1/images/Background_2.png`). Relative paths fail with `file not found`.

```
generate_gameplan_image_bulk(
  variations: [
    {
      id: "background",
      attachments: ["<abs>/images/Background_2.png"],
      prompt: "<theme description>. Keep the same aspect ratio and horizontal layout as the reference image. Seamless horizontally tileable, no visible seams at left/right edges.",
      outputDirectory: "<abs>/images",
      outputFileName: "Background_2.png"
    },
    {
      id: "floor",
      attachments: ["<abs>/images/base2_floor.png"],
      prompt: "<floor theme>. Same aspect ratio as reference. Seamless horizontally tileable strip.",
      outputDirectory: "<abs>/images",
      outputFileName: "base2_floor.png"
    },
    {
      id: "ceiling",
      attachments: ["<abs>/images/base2_ceiling.png"],
      prompt: "<ceiling theme>. Same aspect ratio as reference. Seamless horizontally tileable strip.",
      outputDirectory: "<abs>/images",
      outputFileName: "base2_ceiling.png"
    }
  ],
  returnUrlsDirectly: true
)
```

CRITICAL: Total prompt length per variation must be ≤ 550 chars.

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

### Step 4: Get real dimensions

Use `understand_image` with **absolute paths** to extract the actual width and height of the generated PNG.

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

#### 6c. base2_floor / base2_ceiling

`Stretch="Uniform"` letterboxes them, so **Border sizes do not need to change**. Only update inline size comments (e.g., `(585x304)` → new size).

## Important Rules

- CRITICAL: NEVER call `generate_image_bulk` directly for these three assets. It loses the reference aspect ratio and produces seams.
- CRITICAL: All file paths passed to `generate_gameplan_image_bulk`, `make_image_tileable`, `understand_image` must be **absolute**.
- CRITICAL: NoesisGUI `ImageBrush.ImageSource` is a static literal — do NOT try to bind it dynamically. Always edit the XAML string directly.
- CRITICAL: `BG_TILE_W` must match `Border.Width` exactly. Updating one without the other causes a jump in the scroll loop.
- The `Background_2` border uses `Stretch="Fill"` intentionally. Keep it — the Border width is sized to match the image aspect ratio so no distortion occurs.
- Background_2's horizontal scroll relies on `BG_TILE_STEP = BG_TILE_W - 2` (2 px overlap between adjacent tiles to hide sub-pixel rounding). Never override this formula.

## Troubleshooting

- **`generate_gameplan_image_bulk` returns "attachments not supported"** — fall back to calling `generate_image` once per asset, passing `attachments` per call.
- **Tile score stays low after `make_image_tileable`** — shorten the prompt to a pure material name (e.g., `"neon cyberpunk skyline"`); long compositional instructions can hurt.
- **Aspect ratio drifted despite the reference attachment** — re-run Step 1 with `"strictly preserve the input aspect ratio"` appended to the prompt. If it still drifts, accept the new ratio and let Step 5 recompute `BG_TILE_W`.
- **`understand_image` returns a vague answer** — ask the user to check the dimensions in the MHS Asset Browser and supply them manually.

## Related

- `Docs/ART_DIRECTION.md` — full asset table and theme guidance
- `Docs/PROJECT_SUMMARY.md` — Known Constraints (NoesisGUI static literal, BG_TILE_W formula)
- `Assistant/skills/customizing-environment-visuals/customizing-environment-visuals.md` — higher-level entry point for environment-visual remix requests
