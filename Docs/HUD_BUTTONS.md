# FlipGravity - HUD Button Rules (canonical)

A canonical document that **fully fixes** the position, size, and style of new ability buttons.
When Meta AI / a creator adds a new ability, they **must follow this document**.
All Docs / Scripts AI-NOTE / Assistant skills / golden-outcome prompts reference this file.

---

## 🔴 Absolute rules (FORBIDDEN / REQUIRED)

Rules that **must always be observed** when implementing a new button:

1. **There are at most 4 HUD buttons**. A 5th cannot be added.
   - If all 4 are filled and a request comes in to add a new ability, **always ask the user "which existing button should be replaced?"**.
2. **Slot numbers run from right to left: 1, 2, 3, 4**. The rightmost is Slot 1 = flip (the most important), the leftmost is Slot 4 (currently empty).
3. **Fill empty slots from the right**. A new ability is placed in "the rightmost empty slot". This rule applies whether the change is made via Meta AI or by hand.
4. **The background must be `<ImageBrush Source="..."/>` only**. The following are forbidden:
   - ❌ Solid color backgrounds such as `SolidColorBrush` / `Background="#FF4488FF"`
   - ❌ Label text such as `<TextBlock Text="MAGNET"/>`
   - ❌ Improvised sizes or coordinates (any value not in the table in this document)
5. **The `flip` slot (Slot 1, Canvas.Left=279, 96×96) must not be replaced or shrunk**. It must not be overwritten by a new ability.
6. **Always edit Constants / XAML / TypeScript in sync as a 3-file change**. Missing any one results in a silent failure.

---

## Slot definition table (confirmed coordinates based on HEAD)

Slot numbers run from right to left: **1, 2, 3, 4**.

| Slot # | Position | Default function | Asset | Canvas.Left | Canvas.Top | W×H | Center (X,Y) | Replaceable |
|--------|----------|------------------|---------------------------|-------------|------------|-------|--------------|-------------|
| 1      | Rightmost | flip            | `flip_button2.png`        | 279         | 52         | 96×96 | (327, 635)   | **No** ❌    |
| 2      | Right-center | jump        | `jump_button.png`         | 191         | 64         | 72×72 | (227, 635)   | **Yes** ✅   |
| 3      | Left-center | emergency delete | `delete_obstacle.png` | 103         | 64         | 72×72 | (139, 635)   | **Yes** ✅   |
| 4      | Leftmost | (empty / extension) | (undefined / for new ability) | 15  | 64         | 72×72 | (51, 635)    | **Yes** ✅   |

All center Ys are 635 (panel Y=535 + in-panel Top=100) for horizontal alignment.
gap=16, margin=15, equally spaced (15 + 72 + 16 + 72 + 16 + 72 + 16 + 96 + 15 = 390).

### ⚠️ Ability buttons have a fixed size

Slots 2 / 3 / 4 (ability slots) are **fixed at 72×72**.
Changing the size individually breaks the equal spacing and causes a button to collide with its neighbor.
Slot 1 (flip) alone is 96×96, and its size and coordinates are **absolutely fixed**.

---

## Decision tree for adding a new ability

```
Want to add a new ability
    ↓
Count the current number of HUD buttons (default = 3: flip/jump/del)
    ↓
┌──────────────┬──────────────────────────────────┐
│ 3 or fewer    │ Already 4                        │
│ ↓             │ ↓                                 │
│ Add to the    │ Always ask the user "which       │
│ rightmost     │ existing button should be        │
│ empty slot    │ replaced?" (only del / jump are  │
│              │ replaceable; flip is not)         │
└──────────────┴──────────────────────────────────┘
```

**Slot selection priority** (fill empty slots from the right):

1. **Slot 4 (Canvas.Left=15, 72×72)** ← first choice. Currently the only empty slot.
2. **Replace Slot 3 (del)** ← if Slot 4 is already filled (swap emergency delete for another ability)
3. **Replace Slot 2 (jump)** ← only when the game concept does not need jump
4. **Slot 1 (flip)** ← **forbidden** (the required rightmost slot)

---

## Required assets

- **File path**: `images/{ability_name}_button.png`
  - Example: `images/magnet_button.png` / `images/slowmo_button.png`
- **Resolution**: matches the slot size
  - For Slots 2 / 3 / 4 (ability): 72×72 (1:1 aspect ratio with a transparent frame)
  - For Slot 1 (flip): 96×96 (1:1 aspect ratio with a transparent frame)
- **Format**: transparent PNG.
  - No decoration (icon fits inside the inner 84% rectangle) → can be enlarged with `Stretch="UniformToFill"` + `Viewbox="0.08,0.08,0.84,0.84"`
  - Decoration protruding top/bottom or left/right (e.g. ornaments extending from a circular frame) → use `Stretch="Uniform"` only (Viewbox crop forbidden, to prevent clipping)
- **Design**: match the existing `delete_obstacle.png` / `jump_button.png` / `flip_button2.png` aesthetic (round-framed button style)

---

## 3-file sync template (copy/paste)

### (1) `Scripts/FlipGravityConstants.ts`

```ts
// ══════════════════════ {Ability} ══════════════════════
// AI-NOTE: constants for the new ability — cooldown seconds, duration, etc.
export const {ABILITY}_COOLDOWN = 20.0;  // cooldown seconds
export const {ABILITY}_DURATION = 5.0;   // effect duration seconds

// Button hit zone (Slot 4: Canvas.Left=15, Canvas.Top=64, 72×72) ← Slot 4 is the first choice under the "fill from the right" rule
export const BTN_{ABILITY}_X = 51;   // center = 15 + 72/2
export const BTN_{ABILITY}_Y = 635;  // center = panel Y(535) + Canvas.Top(64) + 72/2
```

### (2) `Scripts/FlipGravity.xaml` (for Slot 4 = Canvas.Left=15)

```xml
<!-- {Ability} button (Slot 4, 72×72, center x=51)
     Follow the slot table in Docs/HUD_BUTTONS.md.
     Always implement using an ImageBrush base. TextBlock labels are forbidden.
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

<!-- {Ability} cooldown overlay -->
<Border Width="72" Height="72" Canvas.Left="15" Canvas.Top="64"
        Background="#CC000000" CornerRadius="36"
        Opacity="{Binding Path={Ability}CdOp, FallbackValue=0}">
  <TextBlock Text="{Binding Path={Ability}CdTx, FallbackValue=''}" Foreground="#FFFFFFFF"
             FontSize="24" FontWeight="Bold"
             HorizontalAlignment="Center" VerticalAlignment="Center"/>
</Border>
```

> **Note**: The TextBlock inside the cooldown overlay is **dedicated to showing the remaining cooldown seconds** and is not a button label, so it is allowed. Putting a TextBlock on the **button body itself** is forbidden.

### (3) `Scripts/FlipGravity.ts`

```ts
// Properties
private {ability}Active: boolean = false;
private {ability}Timer: number = 0;
private {ability}CD: number = 0;

// Trigger method
private activate{Ability}() {
  if (this.state !== 'playing' || this.isDead) return;
  if (this.{ability}CD > 0) return;
  this.{ability}Active = true;
  this.{ability}Timer = {ABILITY}_DURATION;
  this.{ability}CD = {ABILITY}_COOLDOWN;
  GameAudio.playButton();
}

// Add to updateCooldowns
if (this.{ability}CD > 0) {
  this.{ability}CD -= dt;
  if (this.{ability}CD < 0) this.{ability}CD = 0;
}

// Add to the hit-zone branching of the input handler (OnFocusedInteractionInputStartedEvent)
if (hitInButton(x, y, BTN_{ABILITY}_X, BTN_{ABILITY}_Y)) {
  this.activate{Ability}();
}

// Add to the ViewModel bindings
// - {Ability}BtnS (ScaleTransform)
// - {Ability}CdOp (cooldown overlay opacity)
// - {Ability}CdTx (cooldown text)
```

---

## Self-check checklist (always verify after implementation)

- [ ] The HUD has 4 or fewer buttons
- [ ] The added button uses **ImageBrush** (not SolidColorBrush) as its background
- [ ] The added button body has **no TextBlock label** (a remaining-seconds TextBlock inside the CD overlay is OK)
- [ ] Slot 1 (Canvas.Left=279, flip, 96×96) is unchanged
- [ ] Ability slots (2/3/4) are fixed at 72×72 and Canvas.Left matches 191 / 103 / 15
- [ ] The new ability is placed in the rightmost empty slot (no empty slots are skipped)
- [ ] All buttons are horizontally aligned with center Y=635
- [ ] For PNGs whose decoration extends beyond the top/bottom, the Viewbox crop is removed (Stretch="Uniform" only)
- [ ] `images/{ability}_button.png` exists (or is queued as a generation task)
- [ ] All three files (Constants / XAML / TypeScript) have been updated

---

## Related files

- Slot constant definitions: [Scripts/FlipGravityConstants.ts](../Scripts/FlipGravityConstants.ts)
- HUD layout: [Scripts/FlipGravity.xaml](../Scripts/FlipGravity.xaml)
- Logic template (emergency delete): `doEmergencyDelete()` in [Scripts/FlipGravity.ts](../Scripts/FlipGravity.ts)
- Asset specifications: the Button UI section of [Docs/ART_DIRECTION.md](ART_DIRECTION.md)
- Skill: [Assistant/skills/customizing-abilities/customizing-abilities.md](../Assistant/skills/customizing-abilities/customizing-abilities.md)
- Project overview: [Docs/PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)
