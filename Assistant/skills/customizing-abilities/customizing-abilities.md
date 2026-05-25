---
name: customizing-abilities
description: Tune the FlipGravity emergency delete (lightning clear), or add new usable abilities such as Magnet or Slowmo. Use for requests like "shorten the emergency delete cooldown", "create a magnet effect", or "add a slow-motion ability".
include: as_needed
agents: [scripting]
---

# customizing-abilities

Skill referenced when a creator asks to tune the emergency delete or add a new ability.

> ⚠️ **Required reading before adding a new button**: treat [Docs/HUD_BUTTONS.md](../../../Docs/HUD_BUTTONS.md) as the **canonical source** for HUD button positions, sizes, and styles. The code samples in this skill follow that document.

## 🔴 Absolute HUD-button rules (top priority)

Before adding a new ability button, **always** observe these rules:

1. **The HUD has at most 4 slots**. Adding a 5th button or beyond is **forbidden**.
   - If all 4 are filled, **always ask the user "which existing button should be replaced?"** before proceeding.
2. **Slot numbers run from right to left: 1, 2, 3, 4**. `Slot 1 = flip` (rightmost, Canvas.Left=279, 96×96) **must not be replaced or shrunk**.
3. **Fill empty slots from the right**. A new ability is placed in "the rightmost empty slot". In the current layout (flip / jump / del / empty), Slot 4 (Canvas.Left=15) is the only empty slot, so a new ability goes there. This rule applies whether the change is made via Meta AI or by hand.
4. **Ability slots (2/3/4) are fixed at 72×72**. Arbitrarily changing the size or coordinates breaks the equal spacing and causes the new button to collide with its neighbors.
5. **Backgrounds must be `<ImageBrush Source="..."/>` only**. `SolidColorBrush` (solid color) and `<TextBlock>` labels are **forbidden**.
6. See [Docs/HUD_BUTTONS.md](../../../Docs/HUD_BUTTONS.md) for the full slot table.

## Tuning existing abilities (Constants only)

Adjustments such as "shorten the cooldown" or "lengthen the lightning effect" are completed by editing 2 constants in `Scripts/FlipGravityConstants.ts`:

```ts
export const EMERGENCY_COOLDOWN = 12.0; // cooldown seconds (range: 2–30)
export const LIGHTNING_DURATION = 0.5;  // lightning flash display seconds (range: 0.2–2.0)
```

## Adding a new ability (3-file sync)

Use emergency delete (`doEmergencyDelete`) as a template and follow the same pattern. As an example, here are the steps to add Magnet (pull coins toward the player for 5 seconds, cooldown 20 seconds) to **Slot 4 (the leftmost empty slot, Canvas.Left=15, 72×72)**:

### 0. Decide the slot assignment first

Look at the slot table in [Docs/HUD_BUTTONS.md](../../../Docs/HUD_BUTTONS.md) and decide where to place the button. Search for empty slots starting from the right and pick the **first empty slot found** (currently Slot 4 = Canvas.Left=15).
Ability slots (2/3/4) are **fixed at 72×72**; arbitrarily changing the size will cause the new button to collide with its neighbors.

### 1. Constants (`Scripts/FlipGravityConstants.ts`)

```ts
// ══════════════════════ Magnet ══════════════════════
export const MAGNET_DURATION = 5.0;
export const MAGNET_COOLDOWN = 20.0;

// Button hit zone (Slot 4: Canvas.Left=15, Canvas.Top=64, 72×72)
// Details: see the slot table in Docs/HUD_BUTTONS.md
export const BTN_MAGNET_X = 51;   // center = 15 + 72/2
export const BTN_MAGNET_Y = 635;  // center = panel Y(535) + Canvas.Top(64) + 72/2
```

### 2. Logic (`Scripts/FlipGravity.ts`)

```ts
// Properties
private magnetActive: boolean = false;
private magnetTimer: number = 0;
private magnetCD: number = 0;

// Method (same structure as doEmergencyDelete)
private activateMagnet() {
  if (this.state !== 'playing' || this.isDead) return;
  if (this.magnetCD > 0) return;
  this.magnetActive = true;
  this.magnetTimer = MAGNET_DURATION;
  this.magnetCD = MAGNET_COOLDOWN;
  GameAudio.playButton();
}

// Add to updateCooldowns
if (this.magnetCD > 0) {
  this.magnetCD -= dt;
  if (this.magnetCD < 0) this.magnetCD = 0;
}

// updateMagnet (added to onUpdate)
private updateMagnet(dt: number) {
  if (this.magnetTimer <= 0) {
    this.magnetActive = false;
    return;
  }
  this.magnetTimer -= dt;
  // While magnetActive is true, add logic that pulls coins toward the player (referenced inside updateCoins)
}
```

### 3. XAML (`Scripts/FlipGravity.xaml`) — **image asset required**

Place the same pattern as the emergency delete button (`Canvas.Left=103, 72×72`) at the **Slot 4 coordinates (Canvas.Left=15)**. **Background must be ImageBrush only; TextBlock labels are forbidden.**

```xml
<!-- Magnet button (Slot 4, 72×72, center x=51)
     Follow the slot table in Docs/HUD_BUTTONS.md.
     Always implement using an ImageBrush base. TextBlock labels are forbidden.
     For PNGs whose decoration extends beyond the top/bottom, drop the Viewbox crop and render with Stretch="Uniform" only. -->
<Border Width="72" Height="72" Canvas.Left="15" Canvas.Top="64"
        RenderTransformOrigin="0.5,0.5">
  <Border.RenderTransform>
    <TransformGroup>
      <ScaleTransform ScaleX="{Binding Path=MagBtnS, FallbackValue=1}"
                      ScaleY="{Binding Path=MagBtnS, FallbackValue=1}"/>
    </TransformGroup>
  </Border.RenderTransform>
  <Border.Background>
    <ImageBrush ImageSource="/Root;component/images/magnet_button.png" Stretch="Uniform"/>
  </Border.Background>
</Border>

<!-- Magnet cooldown overlay (a TextBlock dedicated to displaying remaining CD seconds is OK) -->
<Border Width="72" Height="72" Canvas.Left="15" Canvas.Top="64"
        Background="#CC000000" CornerRadius="36"
        Opacity="{Binding Path=MagCdOp, FallbackValue=0}">
  <TextBlock Text="{Binding Path=MagCdTx, FallbackValue=''}" Foreground="#FFFFFFFF"
             FontSize="24" FontWeight="Bold"
             HorizontalAlignment="Center" VerticalAlignment="Center"/>
</Border>
```

> **Important**: The `TextBlock` inside the cooldown overlay is for **displaying remaining CD seconds**, not a button label, so it is allowed. A label string like `Text="MAGNET"` on the **button body itself** is forbidden. A solid color background (`Background="#FF4488FF"` etc.) on the button is also forbidden. Always provide a PNG image such as `images/magnet_button.png` and load it via `ImageBrush`.

### 4. Asset

Add a new `images/magnet_button.png` (a square PNG at 72×72 or larger with a transparent border that includes all decoration). For the generation procedure, see the Button UI section of [Docs/ART_DIRECTION.md](../../../Docs/ART_DIRECTION.md).

### 5. ViewModel and input handler

- Add `MagBtnS` / `MagCdOp` / `MagCdTx` to the ViewModel
- Add `BTN_MAGNET_X` / `BTN_MAGNET_Y` to the hit-zone branching of the input handler (`OnFocusedInteractionInputStartedEvent`) and trigger `activateMagnet()`
- If you need a visual effect during magnetActive (e.g. magnetic rings around the player), add something like `PlayerGlowOp` to the ViewModel

### 6. Self-check checklist (always verify after implementation)

- [ ] The HUD has 4 or fewer buttons
- [ ] The added button uses **ImageBrush** (not `SolidColorBrush`) as its background
- [ ] The added button body has **no TextBlock label** (a remaining-seconds TextBlock inside the CD overlay is OK)
- [ ] Slot 1 (Canvas.Left=279, flip, 96×96) is unchanged
- [ ] Ability slots (2/3/4) are fixed at 72×72 and at Canvas.Left = 191 / 103 / 15
- [ ] The new ability is placed in the rightmost empty slot (no empty slots are skipped)
- [ ] All buttons are horizontally aligned with center Y=635
- [ ] For PNGs whose decoration extends beyond the top/bottom, no Viewbox crop is used (Stretch="Uniform" only)
- [ ] `images/{ability}_button.png` exists (or is queued for generation)
- [ ] All three files (Constants / XAML / TypeScript) have been updated

## Related

- **HUD button rules (canonical source)**: [Docs/HUD_BUTTONS.md](../../../Docs/HUD_BUTTONS.md)
- An AI-NOTE with the same procedure exists directly above `doEmergencyDelete()` in `Scripts/FlipGravity.ts`
- A mirrored copy of the procedure exists in the Emergency delete button comments of `Scripts/FlipGravity.xaml`
- Asset specifications: the Button UI section of [Docs/ART_DIRECTION.md](../../../Docs/ART_DIRECTION.md)
