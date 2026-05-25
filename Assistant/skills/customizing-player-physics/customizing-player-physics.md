---
name: customizing-player-physics
description: Tune FlipGravity player physics (gravity, jump initial velocity, max fall speed, flip animation duration). Use for requests like "make the jump higher", "lower gravity", "moon-gravity player feel", or "make the flip faster".
include: as_needed
agents: [scripting]
---

# customizing-player-physics

Skill referenced when a creator remixes the FlipGravity feel of player controls.

## Where to edit

Everything is contained in a single file: `Scripts/FlipGravityConstants.ts`.

```ts
export const GRAVITY = 1500;           // gravity acceleration px/s²
export const JUMP_VELOCITY = 560;      // jump initial velocity px/s
export const MAX_FALL_SPEED = 900;     // max fall speed px/s
export const FLIP_DURATION = 0.2;      // flip animation seconds
```

## Adjustable ranges and feel

| Constant | Range | Low value | High value |
|---|---|---|---|
| `GRAVITY` | 600–3000 | Floaty / moon-gravity play | Heavy / fast falls |
| `JUMP_VELOCITY` | 350–1000 | Hard to leave the ground | Hits the ceiling and immediately triggers a flip |
| `MAX_FALL_SPEED` | **500–1500 (safe range)** | Capped fall speed, forgiving | Tunnel-through risk |
| `FLIP_DURATION` | 0.08–0.5 | Sharp / responsive | Soft / leisurely |

## Important interactions

- **GRAVITY and JUMP_VELOCITY should be tuned together**: lowering gravity without also lowering jump velocity makes the player hit the ceiling and instantly transition to a flip. Keep the ratio in mind: gravity 1500 → jump 560 (≒ gravity × 0.37).
- **Physical upper bound for MAX_FALL_SPEED**: values that cover the corridor height `CORRIDOR_H = 400px` in a single frame (≈16ms @60fps) — roughly ≈25000 — can tunnel through collision checks. Recommended practical maximum is 1500.
- **FLIP_DURATION is display-only**: the physics (reversing gravity direction) happens at the moment the flip completes, so this affects the feel but does not change collision-check timing.

## Typical prompts → change patterns

- "Make the jump higher" → `JUMP_VELOCITY = 560 → 720`
- "Moon-gravity player", "floaty feel" → `GRAVITY = 1500 → 1200` + `JUMP_VELOCITY = 560 → 800`
- "Heavy / solid feel" → `GRAVITY = 1500 → 2200` + `JUMP_VELOCITY = 560 → 700`
- "Snappier flip" → `FLIP_DURATION = 0.2 → 0.1`

## Related

- `Scripts/FlipGravityConstants.ts` — home of all constants
- `Scripts/FlipGravity.ts` — physics loop (`onUpdate` → `updatePlayer`)
- `Docs/PROJECT_SUMMARY.md` — corresponding entry in the "What Can Be Customized" section
