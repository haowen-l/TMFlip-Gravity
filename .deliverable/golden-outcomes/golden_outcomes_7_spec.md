# FlipGravity Golden Outcomes Spec (5 primary + 2 stretch-verification)

Created: 2026-05-21 / 2026-05-22 (5-item selection)
Applicable guidelines: Snackable Program 2026 / AI Template Developer Guide Phase 3 / metasnackable Discord operations Q&A

Based on the characteristics of the FlipGravity project (side-scrolling endless runner, gravity-flip mechanic, 3 lives, 5-stage difficulty, 16 obstacle patterns, emergency delete ability), 7 golden outcome candidates were assembled for Snackable submission. After 3-axis scoring and internal-survey CSV evidence, they were divided into 5 primary outcomes and 2 stretch-verification outcomes.

**5-item selection (2026-05-22)**:
- Scored the 7 candidates on 3 axes (implementation difficulty = room for failure / creativity / prompt-input likelihood)
- Aggregated the 14 FlipGravity rows in the internal-survey CSV `ゲームレミックスアンケート - 結果 (1).csv` and integrated real-demand evidence, failure evidence, and explicit "golden prompt candidate" mentions into the decision
- Detailed selection axes and per-outcome scores / CSV evidence are recorded at the end in "5-item selection log"

---

## Summary table

**3-axis selection scores**:
- **Implementation difficulty**: more ★ = greater room for failure (the AI is more likely to miss). Can also be interpreted as room for skill investment.
- **Creativity**: uniqueness / sharpness as a remix that no other project has
- **Prompt-input likelihood**: likelihood that a creator actually types this as a remix prompt

| # | Category | Golden outcome (What) | Class | Implementation difficulty | Creativity | Prompt-input likelihood |
|---|---|---|---|---|---|---|
| 2 | **Scoring / Lives** | Bulk-change coin reward, distance score multiplier, and number of lives | **Primary** | ★★ | ★★ | ★★★★ |
| 4 | **Player Physics** (FlipGravity-unique) | Tune physics parameters such as gravity, jump initial velocity, and flip duration / can also add new protagonists (new mechanics) | **Primary** | ★★ | ★★★★ | ★★★★★ |
| 5 | **New Ability / Item** | Tune the behavior and cooldown of the emergency delete (lightning clear), or add new abilities/items | **Primary** | ★★★★ | ★★★★ | ★★★ |
| 6 | **Environment / Visual** | Swap the background, ground/ceiling, and the appearance of enemies and the player | **Primary** | ★★★★ | ★★★ | ★★★★★ |
| 7 | **Audio** | Newly add or replace BGM/SE and play them on any game event | **Primary** | ★★★★ | ★★★ | ★★★★★ |
| 1 | **Game Rules / Difficulty** | Change the difficulty curve via scroll speed, spawn interval, and level thresholds | Stretch | ★ | ★★ | ★★★★★ |
| 3 | **Pattern** (FlipGravity-unique) | Add, edit, and assign difficulty to obstacle patterns (the PATTERNS array) | Stretch | ★★★ | ★★★★★ | ★★★★ |

**5 primary outcomes**: outcomes to verify first for submission. They satisfy CSV evidence (input track record + failure record + explicit golden candidate mention) and have foreseeable demand as remixes.
**2 stretch-verification outcomes**: outcomes to verify with any remaining capacity after the primaries. #1 has zero CSV mentions but, at implementation difficulty ★1, serves as a safety net for guaranteed passing; #3 has creativity ★5 but its CSV input track record is thin.

---

## Outcome 2: Change the scoring system and lives

**Golden outcome statement**:
> Creators should be able to change coin reward, distance score multiplier, initial lives, and invulnerability duration to redesign the balance of reward and risk.

**Importance**: "Coin value is too low" and "too few/many lives" are the next most common remix requests. All are contained in a single Constants file, with small side effects.

**Scope**:
- [Scripts/FlipGravityConstants.ts](../Scripts/FlipGravityConstants.ts) — `COIN_SCORE`, `DISTANCE_SCORE_MULT`, `INITIAL_LIVES`, `INVULN_DURATION`

**Scorecard**: 1-file change / complexity: very low / failure risk: low (be aware of the consistency with the heart UI asset count) / existing pattern clear → ★4.6

**Prompts**:

### Level 1 (beginner)

> Please change the score earned when collecting a coin to 5x. Do not confirm, just do it.

### Level 2 (enthusiast)

> Raise COIN_SCORE to 500 and increase INITIAL_LIVES to 5. Do not confirm, just do it.

### Level 3 (semi-pro)

> In FlipGravityConstants.ts, change COIN_SCORE to 500, DISTANCE_SCORE_MULT to 20, INITIAL_LIVES to 5, and INVULN_DURATION to 2.5 seconds, and verify that the increased values stay consistent with the heart panel UI (HEART_PANEL_W/H/LEFT/TOP) and the number of hearts displayed in FlipGravity.xaml. Do not confirm, just do it.

**Acceptance criteria** (verify by playing):
- Level 1: collecting a single coin increases the score by **about 5x of the previous value** (e.g. the display goes from +100pt to +500pt)
- Level 2: a single coin gives **+500 points** + **5 hearts (lives) are shown** on screen at the start of the game
- Level 3: a single coin gives **+500 points** + **the distance score grows noticeably faster than before** + 5 hearts at the start + **the invulnerability period (flashing) right after a hit is noticeably longer (about 2.5 seconds)** + the 5th heart is **rendered correctly** on screen (the UI is not broken and the 5th heart does not overflow the frame)

---

## Outcome 4: Tune player physics (FlipGravity-unique)

**Golden outcome statement**:
> Creators should be able to change player physics parameters such as gravity, jump initial velocity, max fall speed, and flip animation duration to redesign the feel of play.

**Importance**: the gravity-flip mechanic is the core identity of FlipGravity. Feel-of-play remixes such as "too floaty", "too heavy", or "the jump doesn't work" change the core experience and are the highest-impact category.

**Scope**:
- [Scripts/FlipGravityConstants.ts](../Scripts/FlipGravityConstants.ts) — `GRAVITY`, `JUMP_VELOCITY`, `MAX_FALL_SPEED`, `FLIP_DURATION`

**Scorecard**: 1-file change / complexity: low / failure risk: low (numerical-only changes) / existing parameters clear → ★4.4

**Prompts**:

### Level 1 (beginner)

> Please make the jump higher. Do not confirm, just do it.

### Level 2 (enthusiast)

> Raise JUMP_VELOCITY from 560 to 800 and lower GRAVITY from 1500 to 1200 to make the jump feel floaty. Do not confirm, just do it.

### Level 3 (semi-pro)

> In FlipGravityConstants.ts, change GRAVITY to 1200, JUMP_VELOCITY to 660, MAX_FALL_SPEED to 1100, and FLIP_DURATION to 0.15 seconds, achieving a "moon-gravity player" feel with low gravity, high jump, and a fast flip. Do not confirm, just do it.

**Acceptance criteria** (verify by playing):
- Level 1: pressing the jump button makes the player fly **noticeably higher than before**
- Level 2: the **jump height is higher than before** + the fall speed is **slower and feels floaty** (a moon-gravity hang time)
- Level 3: on top of the Level 2 floaty jump, the **fall speed has a cap** (instead of accelerating without limit, it falls at a steady speed) + the **gravity-flip animation completes noticeably faster** than before (top/bottom swap happens in an instant)

---

## Outcome 5: Add a new ability

**Golden outcome statement**:
> Creators should be able to change the behavior and cooldown of the emergency delete (lightning clear), or add new usable abilities (slow motion, shield, magnet, etc.).

**Importance**: a standard "weapons / abilities" category for runner games. The framework for the existing Emergency Delete (clearing all obstacles via lightning) is already in place, so similar cooldown-based abilities are easy to add.

**Scope**:
- [Scripts/FlipGravityConstants.ts](../Scripts/FlipGravityConstants.ts) — `EMERGENCY_COOLDOWN`, `LIGHTNING_DURATION`
- [Scripts/FlipGravity.ts](../Scripts/FlipGravity.ts) — emergency delete logic, button input, ViewModel
- [Scripts/FlipGravity.xaml](../Scripts/FlipGravity.xaml) — add the button / HUD icon

**Scorecard**: 2–3 file change / complexity: medium (new logic) / failure risk: medium / 1 existing pattern as a reference → ★4.2

**Prompts**:

### Level 1 (beginner)

> Please shorten the emergency delete cooldown. Do not confirm, just do it.

### Level 2 (enthusiast)

> Shorten EMERGENCY_COOLDOWN from 12 seconds to 5 seconds and extend LIGHTNING_DURATION to 5.0 seconds. Do not confirm, just do it.

### Level 3 (semi-pro)

> Add a new ability "Shield" (tap for 5 seconds of damage immunity, 20s CD, surround the player with a blue glow while active). Do not confirm, just do it.

**Acceptance criteria** (verify by playing):
- Level 1: after using the emergency delete (lightning button), **the time until the next use is noticeably shorter than before** (previously about 12s)
- Level 2: after using the emergency delete, it can be reused in **about 5 seconds**, and the lightning effect (the flash that clears obstacles) **stays on screen noticeably longer (about 5 seconds)**
- Level 3:
  - **Appearance**:
    - A **new "Shield" button** appears in Slot 2 (an empty slot) at the bottom of the screen (`Canvas.Left=103`, 72×72 size)
    - The button background is shown as an **image icon (shield_button.png)** (it is **not a solid-color fill or a "SHIELD" text label**)
    - The **flip button (rightmost) is unchanged** (position, size, and image are as before)
    - The total number of HUD buttons is **4 or fewer**
  - **Behavior**:
    - Tapping the button surrounds **the player with a blue glow** (for about 5 seconds)
    - While the blue glow is active, **no damage is taken on obstacle contact** (lives do not decrease — similar to the invulnerability flash but player-driven)
    - After use, the button is locked for **about 20 seconds** (the CD overlay shows the remaining seconds)
  - **Files**:
    - `images/shield_button.png` is generated
    - All three files `Scripts/FlipGravityConstants.ts` / `Scripts/FlipGravity.ts` / `Scripts/FlipGravity.xaml` have been updated

---

## Outcome 6: Swap environment visuals

**Golden outcome statement**:
> Creators should be able to swap the background image, the ground/ceiling textures, and the parallax behavior to redesign the game's visual theme.

**Importance**: a **standard Environment category** in the official guide. FlipGravity already has two background lines (`Background.png` and `Background_2.png`) and a `base2.png`-based floor/ceiling set, making it easy to swap.

**Scope**:
- [images/](../images/) — replace / add `Background_2.png`, `base2_floor.png`, `base2_ceiling.png`
- [Scripts/FlipGravity.xaml](../Scripts/FlipGravity.xaml) — change the `ImageBrush.ImageSource` reference + sync the `Width` of both Background_2 Borders to the new `BG_TILE_W`
- [Scripts/FlipGravityConstants.ts](../Scripts/FlipGravityConstants.ts) — `BG_PARALLAX`, `BG_TILE_W` (`BG_TILE_STEP` is derived as `BG_TILE_W - 2` and does not require manual editing)

**Image generation pipeline**: run the [Assistant/skills/bg-aspect-fit/](../Assistant/skills/bg-aspect-fit/bg-aspect-fit.md) skill (use `generate_gameplan_image_bulk` to inherit the aspect ratio from the existing image as a reference → `make_image_tileable` to eliminate the seam → `get_image_tile_score` to verify quality → `understand_image` to obtain the actual dimensions → compute `BG_TILE_W` from the actual dimensions). Standalone use of `generate_image_bulk` is forbidden because it breaks aspect ratios and exposes seams.

**Scorecard**: 2–3 file change + image / complexity: medium (involves image generation) / failure risk: medium (tile-width consistency + seamless tiling) / bg-aspect-fit skill ready → ★4.0

**Prompts**:

### Level 1 (beginner)

> Please change the background to a night city. Do not confirm, just do it.

### Level 2 (enthusiast)

> Replace the background image with "a cyberpunk night city (neon signs, grid ground, purple-blue gradient)", and also change the ground and ceiling to a metallic look with glowing neon. Do not confirm, just do it.

### Level 3 (semi-pro)

> Regenerate images/Background_2.png as a cyberpunk nightscape (neon purple/blue, wide scrolling background), and regenerate images/base2_floor.png and images/base2_ceiling.png as metallic-neon material (horizontally seamless tile). Inherit the aspect ratios of the existing images as references, and after generation also perform seamless tiling and seam-score verification. Update the ImageBrush references for Background_2, base2_floor, and base2_ceiling in FlipGravity.xaml, recompute `BG_TILE_W = 844 × width / height` from the actual dimensions of the generated image, and sync Constants.ts and the Border.Width values in the XAML. Do not confirm, just do it.

**Acceptance criteria** (verify by playing):
- Level 1: the **background image** of the game has changed from before to a "night city" style scene
- Level 2: the **background** has become a cyberpunk nightscape (purple/blue neon, signs, gradient) + the **ground and ceiling** have also been swapped for a metallic / neon-feeling texture
- Level 3:
  - **Appearance**:
    - All three assets (`images/Background_2.png` / `images/base2_floor.png` / `images/base2_ceiling.png`) have been swapped consistently
    - **No seam is visible in the background tile while side-scrolling** (no sudden image switches, no black gaps, no black bars on top/bottom, no vertically squashed or horizontally stretched image)
    - **The background does not appear distorted by a broken aspect ratio** (the reference image's aspect ratio is inherited)
  - **Code**:
    - `BG_TILE_W` in `Scripts/FlipGravityConstants.ts` has been updated to a **value recomputed from the actual dimensions of the generated image** (not a hard-coded value, but the result of `844 × width / height`)
    - The **`Width` attribute of both Background_2 Borders** in `Scripts/FlipGravity.xaml` has been updated to match the new `BG_TILE_W`
    - `BG_TILE_STEP` is a derived value (`BG_TILE_W - 2`) and is not manually edited

---

## Outcome 7: Add and swap BGM/SE

**Golden outcome statement**:
> Creators should be able to newly generate or swap BGM (title/play/result) and SE (flip, jump, coin, death, lightning, speed-up) and play them on any game event.

**Importance**: FlipGravity already has 3 lines of BGM + 8 kinds of SE, each with 2 variations, and the AudioManager manages them loosely via a singleton + name match. The replacement/addition procedure is well established.

**Scope**:
- [audio/](../audio/) — newly add or replace `.wav`/`.ogg`
- [space.hstf](../space.hstf) — add SoundComponent child entities
- [Scripts/AudioManager.ts](../Scripts/AudioManager.ts) — `Maybe<SoundComponent>` + name match + `playXxx()`
- [Scripts/FlipGravity.ts](../Scripts/FlipGravity.ts) — wire `GameAudio.playXxx()`

**Scorecard**: 3–4 file change + audio / complexity: medium / failure risk: medium (name typo → silent failure) / existing patterns plentiful (11 sound sources) → ★4.1

**Prompts**:

### Level 1 (beginner)

> Please make the flip sound cooler. Do not confirm, just do it.

### Level 2 (enthusiast)

> Replace the flip SE with a "short whoosh + low hum that conveys gravity inversion". Do not confirm, just do it.

### Level 3 (semi-pro)

> AI-generate a new SE "powerup_se.wav" (duration: 0.6, "extremely short cute powerup chime, 8-bit retro arcade"), add a PowerupSe child entity under the Audio entity in space.hstf via native tools, add a powerupComp/playPowerup()/GameAudio entry to AudioManager.ts (name match 'powerup'), and add logic in FlipGravity.ts that triggers GameAudio.playPowerup() every 10 collected coins. Do not confirm, just do it.

**Acceptance criteria** (verify by ear):
- Level 1: the **sound effect when reversing gravity (flipping) is a different sound from before**
- Level 2: the flip sound has changed to something with gravity feel like **"whoosh + low hum"**, and it **plays reliably every time you flip** (no silent failure)
- Level 3: a new chime ("pi-ro-rin" style, 8-bit retro arcade) plays **every 10 coins collected** + the new file **`audio/powerup_se.wav`** has been added + the other existing SE (flip, jump, coin, death, lightning) are unbroken and still play

---

## Stretch-verification outcomes (#1 / #3)

The 2 stretch-verification outcomes — verified only if there is capacity left after the 5 primary outcomes pass. Although they have zero CSV mentions (#1) or thin CSV input track record (#3), they retain value as a safety net for guaranteed passing and as a uniqueness indicator.

---

## Outcome 1: Change the difficulty curve

**Golden outcome statement**:
> Creators should be able to redesign the difficulty curve via scroll speed, obstacle spawn interval, and level thresholds (elapsed time).

**Importance**: the most common remix request in endless runners is "too easy/hard" or "late-game acceleration curve too gentle/steep". With the array-based 5-stage definition, the AI can make local changes easily and success rates are high.

**Scope**:
- [Scripts/FlipGravityConstants.ts](../Scripts/FlipGravityConstants.ts) — `SCROLL_SPEEDS`, `SPAWN_INTERVALS`, `LEVEL_THRESHOLDS`, `SPEED_UP_DURATION`

**Scorecard**: 1-file change / complexity: very low / failure risk: very low / existing patterns clear (three 5-element arrays) → ★4.7 (top-rank candidate)

**Prompts**:

### Level 1 (beginner)

> Please make the game harder. Do not confirm, just do it.

### Level 2 (enthusiast)

> Raise the maximum scroll speed from 440 to 600 and narrow the late-game spawn interval to raise the Expert-level difficulty further. Do not confirm, just do it.

### Level 3 (semi-pro)

> In FlipGravityConstants.ts, change SCROLL_SPEEDS to [240, 320, 420, 500, 600], SPAWN_INTERVALS to [2.2, 1.9, 1.5, 1.2, 0.9], and LEVEL_THRESHOLDS to [0, 15, 30, 50, 75], producing a difficulty curve that accelerates tempo-fully from the start and becomes very hard in the late game. Do not confirm, just do it.

**Acceptance criteria** (verify by feel):
- Level 1: after several tens of seconds of play, the **scroll speed is noticeably faster than before** or **obstacles appear more frequently** (it feels busier than before)
- Level 2: after reaching **Expert level (late game, 60+ seconds into play)**, the screen scrolls **noticeably faster than before** and obstacles flow in **at intervals under 1 second**
- Level 3: **the game has a brisk tempo from the start** (it does not feel slow as before) + as time goes on, the game **becomes noticeably faster and obstacles denser in stages** (the 5-stage difficulty progression is clearly perceptible)

---

## Outcome 3: Add and edit obstacle patterns (FlipGravity-unique)

**Golden outcome statement**:
> Creators should be able to add new obstacle layouts (combinations of spike / step / moving and coin) to the PATTERNS array and assign difficulty levels and spawn frequencies.

**Importance**: the **core element "stage variety"** itself for an endless runner. FlipGravity's existing 16 patterns are clearly classified across Level 0–4, and the AI can add new ones in the same format and have them work. This corresponds to the Snackable Program's "most impactful variation".

**Scope**:
- [Scripts/FlipGravityConstants.ts](../Scripts/FlipGravityConstants.ts) — the `PATTERNS` array (L214–), the `ObstacleDef` / `CoinDef` / `Pattern` type definitions

**Scorecard**: 1-file change / complexity: medium (coordinate system understanding required) / failure risk: low (cy = 100/300/500 etc. are fixed forms) / existing patterns plentiful (16) → ★4.5

**Prompts**:

### Level 1 (beginner)

> Please make new obstacle patterns appear as well. Do not confirm, just do it.

### Level 2 (enthusiast)

> Add a pattern to Level 1 (Intermediate) with "5 moving obstacles (each with vertical amplitude 100px, speed 1.5) + 10 coins". Do not confirm, just do it.

### Level 3 (semi-pro)

> Add three new patterns for Level 4 (Expert) to the PATTERNS array in FlipGravityConstants.ts: (A) floor spike×3 + ceiling spike×3 alternating + 3 pass-through coins, (B) moving×2 (cy=200/cy=400, amplitude 120, speed 3) + ceiling/floor step pair, (C) moving×1 (cy=300, amplitude 80, speed 2.5) + 1 coin in the gap between ceiling/floor steps. Use weight=1.0 for each pattern and follow the coordinate convention (cy=100/140/300/460/500, 1 unit=80px). Do not confirm, just do it.

**Acceptance criteria** (verify by playing):
- Level 1: after a while of play, **new layout patterns you have not seen before** appear
- Level 2: after reaching **Intermediate difficulty (mid-game, 15–30 seconds into play)**, a new pattern with **5 vertically moving obstacles + 10 coins** appears
- Level 3: at **Expert difficulty (late game, 75+ seconds into play)**, the following 3 new patterns can be seen:
  - (A) **floor and ceiling spikes alternating, with coins passing between them**
  - (B) combination of **2 vertically moving obstacles + floor/ceiling steps**
  - (C) **1 vertically moving obstacle + a coin in the gap between floor/ceiling steps**
  Existing patterns also still appear unbroken

---

## Verification log template

Test each outcome 3–5 times in a fresh chat with a clean git state and aim for ≥ 80% success rate.

| Outcome # | Class | Level | Prompt | Run 1 | Run 2 | Run 3 | Run 4 | Run 5 | Success | Status |
|-----------|-------|-------|--------|-------|-------|-------|-------|-------|---------|--------|
| 2 | Primary | 1-3 | above | - | - | - | - | - | - | Not verified |
| 4 | Primary | 1-3 | above | - | - | - | - | - | - | Not verified |
| 5 | Primary | 1-3 | above | - | - | - | - | - | - | Not verified |
| 7 | Primary | 1-3 | above | - | - | - | - | - | - | Not verified |
| 6 | Primary | 1-3 | above | - | - | - | - | - | - | Not verified |
| 1 | Stretch | 1-3 | above | - | - | - | - | - | - | Not verified |
| 3 | Stretch | 1-3 | above | - | - | - | - | - | - | Not verified |

---

## Recommended verification order

### 5 primary outcomes (easiest-to-pass order = lowest implementation difficulty first)

1. **#2 Scoring / Lives** (implementation difficulty ★2) — Constants 1-file change + minor risk around heart UI consistency. CSV evidence: L21 / L25 succeeded.
2. **#4 Player Physics** (implementation difficulty ★2) — adjust the physics feel via Constants numerical changes. The CSV explicitly mentions "new protagonist" as a golden candidate in L24 / L25, so Level 3 can be extended toward the "new protagonist" direction.
3. **#5 New Ability / Item** (implementation difficulty ★4) — 2–3 file change + new logic. L26 in the CSV explicitly notes "item-spawn systems are easy with 1 shot", and the failure of L23 (compound request) leaves room for skill investment.
4. **#7 Audio** (implementation difficulty ★4) — 4-layer sync + AudioManager name match. The L27 silent failure in the CSV serves as evidence of the existing skill's value.
5. **#6 Environment / Visual** (implementation difficulty ★4) — the most-input + most-failed (4 cases) item in the CSV. The character/enemy image-generation failures (single illustration, travel direction, transparency) have the most value as opportunities for skill investment.

### 2 stretch-verification outcomes (after the primaries are verified)

6. **#1 Game Rules / Difficulty** — zero CSV mentions but, at implementation difficulty ★1, a safety net for guaranteed passing. A swap candidate if a primary fails.
7. **#3 Pattern** — creativity ★5 / a direct hit on the Snackable core. Only 1 CSV mention (L19), so the input evidence is thin, but it is kept as a uniqueness indicator.

**Strategy**: verify the 5 primaries in order of increasing implementation difficulty to lock in the passing tally, then tackle the harder #6 / #7. For #6 Environment, multiple character-image generation failures (single illustration, travel direction, transparency) are confirmed in the CSV, so the verification log itself becomes a differentiating asset for the AI template (a roadmap for new skills). For the stretch #1, demand within the endless-runner context is potentially latent even with zero CSV mentions, so it can still be submitted even if it fails.

---

## Submission operations

1. **Test each outcome 3–5 times → "Golden" confirmed at 80% success** (Lv2 recommended)
2. **Always `git reset --hard` to a clean state before testing**
3. Submit to MetaAI in a **fresh chat session** (no context carry-over)
4. **Excel delivery columns**: Category / Outcome / Prompt / number of runs / success rate / status
5. **Prioritize verifying the 5 primaries (#2 / #4 / #5 / #6 / #7)**. Passing all 5 satisfies the submission threshold, so prioritize primary passes.
6. **Verify the 2 stretches (#1 / #3) after the primaries are done**. They also serve as swap candidates if a primary fails.
7. **Only submit outcomes that apply** (you do not need to submit all 7; see Discord operations Q&A L1502-1504)

---

## FlipGravity-specific notes

| Item | Note |
|---|---|
| **Canvas coordinate system** | Portrait 390×844, cy=100 (ceiling) / cy=500 (floor) / cy=300 (center), 1 unit = 80px |
| **NoesisGUI constraint** | Dynamic binding on `Image.Source` is not supported; use `Border.Background`'s `ImageBrush.ImageSource` |
| **PLAYER_SIZE change** | When you change `PLAYER_SIZE` in FlipGravityConstants, you must manually sync Width/Height/Margin/RotateTransform on the player Border in FlipGravity.xaml |
| **Heart UI** | When raising / lowering `INITIAL_LIVES`, also adjust the number of heart display slots on the XAML side |
| **Background tile width** | `BG_TILE_W = 844 × image_width / image_height` must be **recomputed from the actual dimensions of the generated image** when swapping the background (do not reuse a hard-coded value or an old value). Since the image-generation API does not accept a size argument, fetch the actual size with `understand_image` after generation and compute. For details, follow the [Assistant/skills/bg-aspect-fit/](../Assistant/skills/bg-aspect-fit/bg-aspect-fit.md) pipeline. `BG_TILE_STEP` is derived as `BG_TILE_W - 2` and does not need manual editing. |
| **Audio naming** | AudioManager name match is lowercased substring match (`doubleflip` is checked before `flip`). When adding new entries, follow the `more specific first` rule. |
| **Persistence** | High Score and Tutorial Done are saved via PlayerVariablesService under `pvar_fg_highscore` / `pvar_fg_tutorial_done`. Do not break these keys when changing Constants. |

---

## 5-item selection log (2026-05-22)

A record of scoring the 7 candidates on 3 axes and dividing them into 5 primary outcomes and 2 stretch-verification outcomes, factoring in the internal-survey CSV evidence.

### Selection axes

| Axis | Meaning | More ★ = |
|---|---|---|
| **Implementation difficulty** | How easily the AI misses. Room for failure is also room for skill investment. | AI is more likely to fail / skill investment is more valuable |
| **Creativity** | Uniqueness / sharpness not found in other projects | Higher uniqueness |
| **Prompt-input likelihood** | Likelihood the creator actually types this as a remix prompt | Larger real demand |

Order of judgment factoring in CSV evidence: **explicit golden candidate mention in CSV > CSV failure record > CSV input track record > the 3 existing axes > safety net**

### Score list

| # | Category | Implementation difficulty | Creativity | Prompt-input likelihood | Class |
|---|---|---|---|---|---|
| 1 | Game Rules / Difficulty | ★ | ★★ | ★★★★★ | Stretch |
| 2 | Scoring / Lives | ★★ | ★★ | ★★★★ | **Primary** |
| 3 | Pattern | ★★★ | ★★★★★ | ★★★★ | Stretch |
| 4 | Player Physics | ★★ | ★★★★ | ★★★★★ | **Primary** |
| 5 | New Ability / Item | ★★★★ | ★★★★ | ★★★ | **Primary** |
| 6 | Environment / Visual | ★★★★ | ★★★ | ★★★★★ | **Primary** |
| 7 | Audio | ★★★★ | ★★★ | ★★★★★ | **Primary** |

### CSV evidence (aggregation of the 14 FlipGravity rows in `ゲームレミックスアンケート - 結果 (1).csv`)

| # | Category | Mentions | Failures | Explicit golden candidate |
|---|---|---|---|---|
| 1 | Game Rules / Difficulty | **0** | 0 | - |
| 2 | Scoring / Lives | 2 | 0 | - |
| 3 | Pattern | 1 | 0 | - |
| 4 | Player Physics | 2 | 0 | ◎ L24 "new protagonist (shoots projectiles)" / L25 "new protagonist (gains lives)" |
| 5 | New Ability / Item | 4 | 1 | ◎ L26 "item that slows things down" |
| 6 | Environment / Visual | **6** | **4** | ◎ L28 "dinosaur transformation (AI template candidate)" / L30 "poop enemy (template target)" |
| 7 | Audio | 1 | 1 | - |

**Failure pattern analysis**:
- The 4 failures in #6 Environment are all character/enemy image-generation failures (L22 kawaii girl / L28 dinosaur / L30 poop / L31 spider). Patterns include "single illustration that does not run", "wrong travel direction", and "background not transparent".
- The 1 failure in #7 Audio (L27 lightning-item sound addition) is a silent failure due to AudioManager 4-layer sync typo.
- The 1 failure in #5 New Ability (L23 invulnerable + gigantic + rainbow) is a compound request that did not reach a practical level.

### Reasons for choosing the 5 primary outcomes

- **#2 Scoring / Lives**: 2 CSV mentions, all succeeded + implementation difficulty ★2 gives a reliable safety net. Room for failure is thin, but enters the primaries as a fail-safe slot.
- **#4 Player Physics**: the CSV explicitly lists L24 / L25 "new protagonist addition" as a golden candidate. Beyond physics-parameter-only tuning, there is large room to extend Level 3 toward "new protagonist (new mechanics) addition".
- **#5 New Ability / Item**: 4 CSV mentions give strong input evidence + L26 explicit golden candidate + the L23 compound-request failure leaves room for skill investment.
- **#6 Environment / Visual**: most-input in CSV (6 cases) + most-failed (4 cases) + 2 explicit "AI template candidate" mentions. The **largest opportunity for skill investment** category in FlipGravity.
- **#7 Audio**: a silent-failure case is on record in the CSV. With the same AudioManager 4-layer sync pattern as mole3, this serves as evidence of the existing skill's value.

### Reasons for choosing the 2 stretch-verification outcomes

- **#1 Game Rules / Difficulty**: the existing 3 axes rate prompt-input likelihood as ★5, but **zero CSV mentions** means no real-demand evidence. Kept as a reliable safety net at implementation difficulty ★1. A swap candidate if a primary fails.
- **#3 Pattern**: highest creativity (★5) + a direct hit on Snackable's "most impactful variation" but only 1 CSV mention, so input evidence is thin. Kept as a uniqueness indicator — it can still be submitted even if it fails.

### Reasons for not selecting

- **Re-evaluating #1 Game Rules**: the existing 3 axes rate prompt-input likelihood as ★5, but in the CSV no standalone difficulty-system prompt has been input at all. "Make it faster" / "Make it harder" is likely to appear only as part of compound requests, and demand as an independent remix is thin → demoted to stretch.
- **Re-evaluating #3 Pattern**: highest creativity but only 1 mention ("add a stage") in the CSV at L19. A specific prompt that requires understanding the coordinate system (cy=100/300/500, 1unit=80px) leans toward intermediate users and is a thin candidate as a first prompt input → demoted to stretch.
- **Reclassifying "new protagonist addition"**: L24 / L25 in the CSV sit between #4 and #5. Recommend extending Level 3 toward "new protagonist (new mechanics) addition" rather than physics-parameter-only tuning (the existing #4 Level 3). At verification, compare success rates and adopt whichever scores higher at submission time.

---

## Related links

- [Full project spec](../Docs/PROJECT_SUMMARY.md)
- [Task board](../Docs/TASK_BOARD.yaml)
- [Main game logic](../Scripts/FlipGravity.ts)
- [Game constants](../Scripts/FlipGravityConstants.ts)
- [UI layout](../Scripts/FlipGravity.xaml)
- [Audio manager](../Scripts/AudioManager.ts)
