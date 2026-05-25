# FlipGravity - Art Direction

A reference table of every image asset in this side-scrolling endless runner, with its purpose and replacement rules.
A priming Doc to capture, in a single file, what changes when an asset is swapped and how far it is safe to change.

---

## 🔴 Required protocol for image replacement (common to Background_2 / base2_floor / base2_ceiling)

**When regenerating, replacing, or rethemeing `images/Background_2.png` / `images/base2_floor.png` / `images/base2_ceiling.png`, you must always follow the [Assistant/skills/bg-aspect-fit/bg-aspect-fit.md](../Assistant/skills/bg-aspect-fit/bg-aspect-fit.md) pipeline.**

### ❌ Forbidden pattern (breaks aspect ratios, exposes seams)

```
generate_image_bulk(...)  ← forbidden when used alone without attachments
→ copy_local_file
→ BG_TILE_W = 844 ← hard-coded change
```

### ✅ Required pipeline (defined by bg-aspect-fit)

1. `generate_gameplan_image_bulk` — pass the **full path of the existing image** in `attachments` to inherit the aspect ratio
2. `make_image_tileable` — make the side-scrolling seam seamless
3. `get_image_tile_score` — iterate (up to 3 times) until the score is ≥ 0.9
4. `understand_image` — obtain the actual pixel dimensions of the generated image
5. Compute `BG_TILE_W = 844 × width / height` → sync Constants.ts and XAML

For details, see the [bg-aspect-fit skill](../Assistant/skills/bg-aspect-fit/bg-aspect-fit.md), which includes prompt templates, troubleshooting, and a size cheat sheet.

---

## Background (parallax 0.5x)

| Asset | Resolution / aspect | Purpose | Sync target on replacement |
|---|---|---|---|
| `images/Background_2.png` | 3136×1280 (wide) | In-play background (tiled and side-scrolled) | Recompute `Scripts/FlipGravityConstants.ts:BG_TILE_W` as `844 * image_width / image_height` / update the `Width` of the Background_2 Borders in `Scripts/FlipGravity.xaml` to the same value |
| `images/Background.png` | (legacy) | Old background. Currently unused but retained | — |

**Replacement rules**:
- **Image generation must always follow the "Required protocol for image replacement" above (bg-aspect-fit)**
- Always provide a single wide image (if the artwork tolerates a visible tile boundary, the seam treatment is easier)
- Transparency is not needed (Stretch="Fill" fully repaints the area)
- Vertical parallax is intentionally not implemented (playtesting reported motion sickness)

---

## Floor / ceiling frame (Ground frame)

| Asset | Resolution | Purpose | Placement |
|---|---|---|---|
| `images/base2_ceiling.png` | 585×304 | Ceiling slice (opaque) | Canvas.Top=-110, Height=210, AlignmentY="Bottom" pins the bottom edge to Y=100 |
| `images/base2_floor.png` | 585×486 | Floor slice (opaque) | Canvas.Top=500, Height=324, AlignmentY="Top" pins the top edge to Y=500 |
| `images/base2.png` | (legacy) | Old ground | — |

**Replacement rules**:
- If the aspect ratio changes, recompute the Border's Height and Canvas.Top
- For the ceiling, "the image bottom edge = playable boundary Y=100"; for the floor, "the image top edge = playable boundary Y=500". Maintain AlignmentY accordingly.

---

## Player sprite

| Asset | Resolution / purpose |
|---|---|
| `images/player_1.png` | Grounded (neutral pose) |
| `images/player_air_1.png` | Airborne pose |
| `images/player_walk_1.png`–`player_walk_12.png` | 12-frame running animation |
| `images/walk_1.png`–`walk_6.png` | (legacy) old 6-frame running animation |

**Replacement rules**:
- The travel direction is **to the right** (the character faces right while running). Always specify the travel direction when generating a new character.
- A transparent PNG (background transparent) is required. A single illustration (with a frame, opaque background) is NG.
- If you change `PLAYER_SIZE = 72`, manually sync the player Border in the XAML (Width/Height/Margin/RotateTransform).

---

## Obstacles and coins

| Asset | Resolution / purpose |
|---|---|
| `images/step_obstacle_0.png` | step type (platforms protruding from the ceiling/floor) |
| `images/coin.png` | Coin (collectible) |
| `images/slime_red_0.png` / `slime_purple_0.png` | Candidate material for the moving type |
| `images/bird_blue_0.png` | Candidate material for the moving type |
| `images/delete_obstacle.png` | Emergency delete button (UI) |

**Replacement rules**:
- The spike type is currently drawn as a Rectangle (red). To switch to sprites, use the per-obstacle bindings `Obs00Src..Obs15Src` in `Scripts/FlipGravity.xaml` (since these are runtime-variable, replacement images alone can add variety).
- Transparent PNG is required.

---

## Heart UI (Lives)

| Asset | Purpose |
|---|---|
| `images/heart_0.png` | 0 lives (empty) |
| `images/heart_1.png` | 1 life |
| `images/heart_2.png` | 2 lives |
| `images/heart_3.png` | 3 lives (full) |

**Replacement rules**:
- Only 4 steps. To set `INITIAL_LIVES` to 4 or more, add new PNGs starting from `heart_4.png` and raise both the `HEART_TEX` array in `Scripts/FlipGravity.ts` and the clamp upper bound in `updateHeartUI()` (currently 3).
- Layout math assumes PNG size 256×212 / opaque BBox 238×103 / 57px transparent padding on top, 52px on the bottom (`HEART_PANEL_*` constants).

---

## Button UI (Control panel)

| Asset | Purpose |
|---|---|
| `images/UI_base2.png` | Control panel background (height 200) |
| `images/delete_obstacle.png` | Emergency delete button (Slot 1, 88×88) |
| `images/jump_button.png` | Jump button (Slot 3, 96×96) |
| `images/flip_button2.png` | Flip button (Slot 4, 96×96) |
| `images/{ability}_button.png` | (When adding a new ability) 88×88 or 96×96 transparent PNG |

### 🔴 Absolute HUD-button rules (required reading when adding a new ability)

When implementing a new button, **always** observe these:

1. **The HUD has at most 4 slots**. Adding a 5th button or beyond is forbidden.
   - If all 4 are filled, **always ask the user "which existing button should be replaced?"**.
2. **Slot numbers run from right to left: 1, 2, 3, 4**. Slot 1 = flip (rightmost, Canvas.Left=279, 96×96) **must not be replaced or shrunk**. It must not be overwritten by a new ability.
3. **Fill empty slots from the right**. A new ability is placed in "the rightmost empty slot" (currently Slot 4 = Canvas.Left=15). This rule applies whether the change is made via Meta AI or by hand.
4. **The background must be `<ImageBrush Source="..."/>` only**. The following are **forbidden**:
   - ❌ Solid color backgrounds such as `SolidColorBrush` / `Background="#FF4488FF"`
   - ❌ Label text such as `<TextBlock Text="MAGNET"/>`
   - ❌ Sizes or coordinates outside the table in this document
4. **Always edit Constants / XAML / TypeScript in sync as a 3-file change**. Missing any one results in a silent failure.

### Slot definition table (confirmed coordinates based on HEAD)

Slot numbers run from right to left: **1, 2, 3, 4**.

| Slot # | Position | Default function | Asset | Canvas.Left | Canvas.Top | W×H | Replaceable |
|--------|----------|------------------|---------------------------|-------------|------------|-------|-------------|
| 1      | Rightmost | flip            | `flip_button2.png`        | 279         | 52         | 96×96 | **No** ❌    |
| 2      | Right-center | jump        | `jump_button.png`         | 191         | 64         | 72×72 | **Yes** ✅   |
| 3      | Left-center | emergency delete | `delete_obstacle.png` | 103         | 64         | 72×72 | **Yes** ✅   |
| 4      | Leftmost | (empty / extension) | (undefined / for new ability) | 15  | 64         | 72×72 | **Yes** ✅   |

Ability slots (2/3/4) are fixed at 72×72 with equal spacing (gap=16, margin=15). All buttons are horizontally aligned with center Y=635. Changing the size or coordinates breaks the equal spacing. Following the "fill empty slots from the right" rule, the first choice for a new ability is currently Slot 4 (Canvas.Left=15).

### Decision tree for adding a new ability

```
Want to add a new ability
    ↓
Count the current number of HUD buttons (default = 3: flip/jump/del)
    ↓
┌─────────────────────┬───────────────────────────────────┐
│ 3 or fewer           │ Already 4                         │
│ ↓                    │ ↓                                 │
│ Add to the rightmost │ Always ask the user "which        │
│ empty slot           │ existing button should be         │
│ (currently Slot 4)   │ replaced?" (only del/jump are     │
│                     │  replaceable; flip is not)         │
└─────────────────────┴───────────────────────────────────┘
```

### XAML template for a new button (for Slot 4 = Canvas.Left=15, copy/paste)

```xml
<!-- {Ability} button (Slot 4, 72×72, center x=51)
     Always use an ImageBrush base. TextBlock labels and solid color backgrounds are forbidden.
     For PNGs whose decoration extends beyond the top/bottom, drop the Viewbox crop and render with Stretch="Uniform" only. -->
<Border Width="72" Height="72" Canvas.Left="15" Canvas.Top="64"
        RenderTransformOrigin="0.5,0.5">
  <Border.RenderTransform>
    <TransformGroup>
      <ScaleTransform ScaleX="{Binding Path={Ability}BtnS, FallbackValue=1}"
                      ScaleY="{Binding Path={Ability}BtnS, FallbackValue=1}"/>
    </TransformGroup>
  </Border.RenderTransform>
  <Border.Background>
    <ImageBrush ImageSource="/Root;component/images/{ability}_button.png" Stretch="Uniform"/>
  </Border.Background>
</Border>
<!-- CD overlay (the TextBlock inside is exceptionally OK as it is dedicated to displaying CD seconds) -->
<Border Width="72" Height="72" Canvas.Left="15" Canvas.Top="64"
        Background="#CC000000" CornerRadius="36"
        Opacity="{Binding Path={Ability}CdOp, FallbackValue=0}">
  <TextBlock Text="{Binding Path={Ability}CdTx, FallbackValue=''}" Foreground="#FFFFFFFF"
             FontSize="24" FontWeight="Bold"
             HorizontalAlignment="Center" VerticalAlignment="Center"/>
</Border>
```

### Image asset replacement rules

- For PNGs whose decoration extends top/bottom, render with `Stretch="Uniform"` only (do not use a Viewbox crop). For PNGs without decoration, you may enlarge with `Viewbox="0.08,0.08,0.84,0.84"`.
- When adding a new ability, follow the slot table for the PNG size (Slots 2/3/4 = 72×72, Slot 1 = 96×96).
- A transparent PNG (background transparent) is required. An image with an opaque background is NG.

> For the self-check checklist and the full 3-file sync template (including Constants / TypeScript), see [Docs/HUD_BUTTONS.md](HUD_BUTTONS.md).

---

## Key visual / others

| Asset | Purpose |
|---|---|
| `images/FlipGravityKV.png` | Full-screen background of the title screen (assumes 390×844) |

**Replacement rules**:
- Fitted via `Stretch="UniformToFill"`, so prefer a portrait composition with an aspect ratio close to 390:844 ≈ 0.462

---

## Common asset-generation failure patterns (CSV-evidenced)

Image-generation failure patterns recorded in past internal-survey CSVs:

- **Single illustration instead of an animation** — a character image comes out as a "framed single illustration" instead of a "running pose" → explicitly write "animation sprite, transparent PNG, running pose" in the prompt
- **Wrong travel direction** — generated facing left → explicitly write "running to the right" in the prompt
- **Background not transparent** — generated with an opaque background → explicitly write "transparent PNG, no background" in the prompt
- **Broken aspect ratio** — Background_2 generated as 16:9 etc. → specify the target resolution in the prompt (e.g. 3136×1280)

---

## Related files

- Game constants: `Scripts/FlipGravityConstants.ts`
- UI layout: `Scripts/FlipGravity.xaml`
- Full project spec: `Docs/PROJECT_SUMMARY.md`
- **HUD button rules (canonical)**: [Docs/HUD_BUTTONS.md](HUD_BUTTONS.md)
