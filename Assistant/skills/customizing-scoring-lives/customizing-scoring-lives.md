---
name: customizing-scoring-lives
description: Change the FlipGravity scoring system (coin reward, distance score multiplier) and the lives system (initial life count, invulnerability duration). Use for requests like "multiply coin score by N", "set lives to N", or "set invulnerability to N seconds".
include: as_needed
agents: [scripting]
---

# customizing-scoring-lives

Skill referenced when a creator remixes FlipGravity scoring and lives.

## Where to edit

Everything is contained in a single file: `Scripts/FlipGravityConstants.ts`.

```ts
export const COIN_SCORE = 100;          // score added when a coin is collected (the "+N" pickup popup also follows this value)
export const DISTANCE_SCORE_MULT = 10;  // distance score multiplier
export const INITIAL_LIVES = 3;         // starting lives (only 1–3 allowed)
export const INVULN_DURATION = 1.5;     // invulnerability duration after a hit (seconds)
```

## Adjustable ranges

| Constant | Range | Notes |
|---|---|---|
| `COIN_SCORE` | 50–5000 | Score addition + the "+N" pickup popup are both derived from this constant. A single edit propagates to the UI as well (`Scripts/FlipGravity.ts:spawnCoinPopup`) |
| `DISTANCE_SCORE_MULT` | 1–100 | Elapsed time × multiplier is added to the distance score |
| `INITIAL_LIVES` | **Only 1–3** | Values of 4 or more require additional PNG assets (see constraint below) |
| `INVULN_DURATION` | 0.5–5.0 | 4 seconds or less recommended (longer is hard to perceive) |

## Steps to set INITIAL_LIVES > 3

Only the 4-step gradient `images/heart_0.png`–`heart_3.png` is provided, so to increase beyond 3:

1. Add a new PNG such as `images/heart_4.png` (a variation of `heart_3.png` with one additional heart, used as a template)
2. Extend the `HEART_TEX` array in `Scripts/FlipGravity.ts`:
   ```ts
   const TEX_HEART_4 = new TextureAsset('@images/heart_4.png');
   const HEART_TEX = [TEX_HEART_0, TEX_HEART_1, TEX_HEART_2, TEX_HEART_3, TEX_HEART_4];
   ```
3. Raise the clamp upper bound in `Scripts/FlipGravity.ts:updateHeartUI()`:
   ```ts
   const idx = Math.max(0, Math.min(HEART_TEX.length - 1, this.lives));
   ```

All three steps must be applied together.

## Typical prompts → change patterns

- "Multiply coin score by N" → multiply `COIN_SCORE` by N. The "+N" pickup popup is derived from
  `` `+${COIN_SCORE}` `` inside `spawnCoinPopup()`, so it follows automatically.
  **Do not write a hard-coded value back into the popup** (in the past this kind of mismatch caused the UI and logic to diverge).
- "Set lives to 5" → the PNG/HEART_TEX extension steps above + `INITIAL_LIVES = 5`
- "Make invulnerability longer" → `INVULN_DURATION = 1.5 → 2.5–3.0`

## Related

- `Scripts/FlipGravityConstants.ts` — home of all constants (each constant has `AI-NOTE` entries describing the adjustable range and impact)
- `Scripts/FlipGravity.ts:spawnCoinPopup()` — reads COIN_SCORE to build the "+N" display string
- `Scripts/FlipGravity.ts:updateHeartUI()` — heart-UI switching logic
- `Docs/PROJECT_SUMMARY.md` — the same warning appears in the Known Constraints section
