---
name: customizing-environment-visuals
description: Swap FlipGravity background, floor/ceiling textures, and parallax behavior. Use for requests like "make the background a night city", "switch to cyberpunk background", "give the floor and ceiling a metallic look too", or "make parallax stronger".
include: as_needed
agents: [scripting]
---

# customizing-environment-visuals

Skill referenced when a creator remixes FlipGravity environment visuals (background, floor, ceiling).

## 🔴 Required protocol: use the `bg-aspect-fit` skill for image generation

When **newly generating, replacing, or rethemeing `images/Background_2.png` / `images/base2_floor.png` / `images/base2_ceiling.png`, you must follow the [bg-aspect-fit](../bg-aspect-fit/bg-aspect-fit.md) pipeline**.

### ❌ Do not do this

```
generate_image_bulk(variations=[...])  ← forbidden when used alone without attachments
↓
copy_local_file (generatedImages → images)
↓
BG_TILE_W = 844 ← hard-coded change
```

This pattern:
- Does not inherit the aspect ratio of the existing image → BG_TILE_W will not match the image dimensions
- Exposes a visible seam when side-scrolling (the image is not made into a seamless tile)
- Has no quality assurance

### ✅ The correct pipeline (defined by `bg-aspect-fit`)

```
generate_gameplan_image_bulk (attachments = existing image as reference)
  ↓
make_image_tileable (eliminate the seam)
  ↓
get_image_tile_score (iterate until ≥ 0.9)
  ↓
understand_image (obtain actual dimensions)
  ↓
BG_TILE_W = 844 × W / H → sync Constants.ts and XAML
```

See [bg-aspect-fit](../bg-aspect-fit/bg-aspect-fit.md) for detailed steps and prompt templates.

---

## Where to edit (2–3 files + images)

| What | Where |
|---|---|
| Background image | `images/Background_2.png` (replace or regenerate) |
| Floor image | `images/base2_floor.png` (replace) |
| Ceiling image | `images/base2_ceiling.png` (replace) |
| ImageSource references | Layer 1 / Layer 2 in `Scripts/FlipGravity.xaml` |
| Tile width and parallax | `BG_TILE_W` / `BG_PARALLAX` in `Scripts/FlipGravityConstants.ts` |

## Required: seam-prevention calculation

When you swap the background for one with a different aspect ratio, **always** recompute:

```
BG_TILE_W = 844 * image_width / image_height
```

Example: `Background_2.png` at `3136×1280` → `BG_TILE_W = 844 * 3136 / 1280 = 2067.8`

Update locations:
- The value of `Scripts/FlipGravityConstants.ts:BG_TILE_W`
- The `Width` attribute on both Background_2 Borders in `Scripts/FlipGravity.xaml` (currently `"2067.8"`)

Skipping this produces a black or white seam line.

## NoesisGUI constraint: ImageSource must be a static literal

Dynamic swapping via `{Binding Path=...}` is **not supported**.
To use a new image, directly edit the XAML `ImageSource="/Root;component/images/foo.png"`.

## Notes for floor/ceiling replacement

| Asset | Aspect assumption | Border placement |
|---|---|---|
| `base2_ceiling.png` | 585×304 (≒ 1.92:1) | Canvas.Top=-110, Height=210, AlignmentY="Bottom" pins the bottom edge to Y=100 (CEILING_Y) |
| `base2_floor.png` | 585×486 (≒ 1.20:1) | Canvas.Top=500, Height=324, AlignmentY="Top" pins the top edge to Y=500 (FLOOR_Y) |

If the aspect ratio changes, recompute the Border's `Height` and `Canvas.Top`.

## Parallax adjustment

```ts
export const BG_PARALLAX = 0.5;  // range: 0.1–1.0 / low = slow distant scenery, high = fast near-foreground
```

## Typical prompts → change patterns

- "Background as a night city" → AI-generate `Background_2.png` (3136×1280, wide nightscape)
- "Cyberpunk" → apply a purple/blue neon palette to `Background_2.png` + all `base2_*` assets
- "Make parallax stronger" → `BG_PARALLAX = 0.5 → 0.7`

## Past image-generation failure patterns (CSV-evidenced)

- **Single illustration instead of a tile**: explicitly write "tileable wide background image, seamless" in the prompt
- **Wrong travel direction**: when generating character images, explicitly write "running to the right"
- **Background not transparent**: when generating characters / obstacles, explicitly write "transparent PNG, no background"

## Related

- `Docs/ART_DIRECTION.md` — full asset reference table
- `Docs/PROJECT_SUMMARY.md` — NoesisGUI constraint in the Known Constraints section
- The same procedure appears in the Layer 1 / Layer 2 comments of `Scripts/FlipGravity.xaml`
