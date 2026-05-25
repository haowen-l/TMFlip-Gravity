# FlipGravity - Project Summary

## Overview
FlipGravity is a side-scrolling endless runner game ported to Meta Horizon Studio. Players tap to flip gravity, jump, and use emergency abilities to avoid obstacles and collect coins.

## Game Mechanics
- **Gravity Flip**: Tap to reverse gravity direction (with mid-air double flip)
- **Jump**: Standard jump when grounded
- **Emergency Delete**: Clears all obstacles with a lightning effect (cooldown-based)
- **Lives System**: Players have 3 lives with temporary invulnerability after taking damage
- **Difficulty Scaling**: Speed increases over time with level thresholds
- **Scoring**: Distance-based scoring plus coin collection bonuses

## Persistence
- **High Score**: Persisted across sessions using PlayerVariablesService (`pvar_fg_highscore`)
- **Tutorial Completion**: Persisted so the tutorial only shows on the player's first session (`pvar_fg_tutorial_done`)
- **Mechanism**: Server loads player variables on join, broadcasts to client via NetworkEvent. Client sends save requests via NetworkEvent when high score updates or tutorial completes.

## UI
- Custom UI (XAML-based) with slot-based rendering for obstacles, coins, particles, and popups
- Portrait layout (390×844 canvas)
- Screens: Title, Playing (HUD + controls), Game Over
- **God Mode**: Hidden debug mode activated by tapping top-right corner 5 times. Shows "GOD MODE" indicator and a "RESET DATA" button that clears high score and tutorial persistence. Deactivated when returning to title.

## Audio
- Background music for title, playing, and result screens
- Sound effects for actions (flip, jump, coin, death, lightning, speed-up)

## What Can Be Customized
Areas and entry points creators commonly modify during remixing:

- **Scoring system / lives** — `COIN_SCORE` / `DISTANCE_SCORE_MULT` / `INITIAL_LIVES` / `INVULN_DURATION` in `Scripts/FlipGravityConstants.ts`. Contained in the single Constants file.
- **Player physics** — `GRAVITY` / `JUMP_VELOCITY` / `MAX_FALL_SPEED` / `FLIP_DURATION` in `Scripts/FlipGravityConstants.ts`. Contained in the single Constants file.
- **Adding a new ability** — 3-file sync across `Scripts/FlipGravityConstants.ts` + `Scripts/FlipGravity.ts` + `Scripts/FlipGravity.xaml`. Emergency delete (`doEmergencyDelete`) can be used as a template pattern. **Treat [Docs/HUD_BUTTONS.md](HUD_BUTTONS.md) as the canonical source for HUD button rules** (max 4 slots, `flip` is fixed, `ImageBrush` required, a 5th button is forbidden).
- **Environment visuals** — Generating, replacing, or rethemeing `Background_2.png` / `base2_floor.png` / `base2_ceiling.png` under `images/` **must** go through the [Assistant/skills/bg-aspect-fit/bg-aspect-fit.md](../Assistant/skills/bg-aspect-fit/bg-aspect-fit.md) pipeline (`generate_gameplan_image_bulk` → `make_image_tileable` → `get_image_tile_score` → `understand_image`). Using `generate_image_bulk` standalone is forbidden (it breaks aspect ratios and exposes seams). Sync targets are `ImageBrush.ImageSource` in `Scripts/FlipGravity.xaml` and `BG_TILE_W` / `BG_PARALLAX` in `Scripts/FlipGravityConstants.ts`.
- **Adding / replacing BGM and SE** — 4-layer sync across `.ogg` under `audio/` + SoundComponent child entities in `space.hstf` + `Scripts/AudioManager.ts` + the call site in `Scripts/FlipGravity.ts`.
- **Difficulty curve** — `SCROLL_SPEEDS` / `SPAWN_INTERVALS` / `LEVEL_THRESHOLDS` in `Scripts/FlipGravityConstants.ts` (three 5-element arrays).
- **Obstacle patterns** — the `PATTERNS` array in `Scripts/FlipGravityConstants.ts` (`level` / `weight` / `obstacles` / `coins`). Canvas coordinate system: cy=100 (ceiling) / cy=300 (center) / cy=500 (floor), 1 unit = 80px.

## Known Constraints
Technical constraints and guard conditions that are easy to trip over when making changes:

- **`INITIAL_LIVES` only supports 1–3** — only the 4-step PNG gradient `images/heart_0.png`–`heart_3.png` exists, so to raise it above 3 you must simultaneously: (1) add new PNGs starting from `heart_4.png`, (2) extend the `HEART_TEX` array in `Scripts/FlipGravity.ts`, and (3) raise the clamp upper bound in `updateHeartUI()` (currently 3).
- **NoesisGUI: `ImageBrush.ImageSource` must be a static literal** — dynamic binding (`{Binding}`) on `Image.Source` is not supported. A UI design that "dynamically swaps" background or obstacle images is not viable; write `ImageSource` as a fixed string of the form `"/Root;component/images/foo.png"`.
- **AudioManager binds by lowercased substring match on the child entity name** — typos result in a silent failure (no sound). When adding a new entity, follow the **"more specific first" rule** (for example, place the `doubleflip` check before the `flip` check, otherwise a component named `doubleflip` will bind to `flipComp`).
- **Background tile width must stay consistent** — if the formula `BG_TILE_W = 844 * image_width / image_height` breaks, black/white seam lines appear. **Image replacement must go through [Assistant/skills/bg-aspect-fit/bg-aspect-fit.md](../Assistant/skills/bg-aspect-fit/bg-aspect-fit.md)** (standalone `generate_image_bulk` is forbidden). The skill calls `understand_image` to obtain actual dimensions and recompute BG_TILE_W automatically, so do not use a hard-coded value such as `844`.
- **Changing `PLAYER_SIZE` requires manual XAML sync** — Width/Height/Margin/RotateTransform on the XAML Border cannot bind to constants. You must manually update the player Border in `Scripts/FlipGravity.xaml` to the same value.
- **`MAX_FALL_SPEED` upper bound** — a value that covers `CORRIDOR_H=400px` in a single frame (≈16ms @60fps) can tunnel through collision checks. The safe range is roughly 500–1500.

## What Should NOT Be Changed
Structures that are best left intact even when remixing:

- **Persistence key names (`pvar_fg_highscore` / `pvar_fg_tutorial_done`)** — renaming would wipe existing players' high score and tutorial state.
- **`CANVAS_W=390` / `CANVAS_H=844` (Portrait 390×844)** — every XAML layout depends on these numbers. Changing them breaks every Canvas coordinate inside the Viewbox.
- **Corridor boundaries (`CEILING_Y=100` / `FLOOR_Y=500`)** — every pattern (the `cy` values in the PATTERNS array) and the collision logic depends on this coordinate system.
- **The `AudioManager` singleton structure** — the child-entity name-match approach has the benefit of not requiring MHS `@editor` binding, so there is usually no reason to replace it with a different pattern.
- **The `OnEntityStartEvent` subscription on `FlipGravityAudioComponent`** — `space.hstf` assumes this component is attached to the Audio entity, so renaming/removing it leaves the build silent at runtime.
