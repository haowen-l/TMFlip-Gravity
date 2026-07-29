---
name: sprites
summary: >-
  Always-on guide for generating and installing ordinary 2D sprite images
  (enemies, props, icons, logos, backgrounds). Not for the FlipGravity player
  atlas — that is owned by customizing-player-sprites (3×3 GRID + JSON).
include: always
agents: [global]
---

# Sprite Generation and Processing

## Role of this skill

This skill teaches the **default pipeline for ordinary single-frame sprites**.

| In scope | Out of scope |
|---|---|
| Enemies, NPCs, bosses (static pose) | **Player atlas** `images/player_spritesheet.png` |
| Coins, obstacles, projectiles, power-ups | Player `player_spritesheet.json` / multi-frame player sheet |
| Backgrounds, logos, title art, HUD label art | Interactive play-area boundaries (use path graphics) |
| Icons (hearts, stars, arrows, buttons art) | Dynamic numbers / tutorial text |

**First step of any 2D visual task:** list which ordinary sprites to generate.  
**Exception:** if the task changes the **player look / walk / jump / air frames**, stop using this skill’s pipeline and follow **`customizing-player-sprites`** instead.

## FlipGravity player atlas — HARD redirect

Triggers (any of these):

- 替换/更换玩家角色、主角形象、男孩/女孩/魔法师/宇航员…
- `player_spritesheet` / `images/player_spritesheet.png` / `player_spritesheet.json`
- 玩家走路动作、jump/air 帧、角色图集背景/棋盘格

Then:

1. **Do not** generate a generic sprite sheet with this skill.
2. **Do not** overwrite `images/player_spritesheet.png` with a single static character, an 8×1 strip, or a contact sheet of the wrong order.
3. Follow **`customizing-player-sprites`** end-to-end  
   (temp path → flat neutral key bg → `remove_image_background` →  
   `understand_image` QA → install PNG **and** sync `images/player_spritesheet.json`).
4. Layout **must** be **3×3 GRID**, ROW_MAJOR:  
   `jump=0`, `walk=1..6`, `air=7`, cell 8 empty.  
   Match `schemaVersion: "0.2"` JSON (ai-template sheet is a **schema-shape reference only** —
   its `idle` frame name/pose is **not** authoritative).
5. Cell 0 must be a **jump pose with both feet off the ground**, never standing/idle.
6. Sheet width and height must be **divisible by 3**, and every cell must keep a
   **≥10% transparent dead zone** so slicing never bleeds neighbour cells
   (runtime also insets the viewbox by 3%).
7. If that skill body is missing, `switch_skills` add `customizing-player-sprites` before any `generate_image*`.

This skill’s own prompt rule (“static sprites only / no animated sheets”) does **not** apply to that dedicated player-atlas skill.

## Prefer sprites for visuals

Sprites beat plain vectors/text for almost all art:

- Characters (non-player), enemies, NPCs, bosses  
- Collectibles, obstacles, projectiles, power-ups  
- Backgrounds, terrain, sky  
- Logos, titles, stylized HUD labels (the word art, not the live number)  
- Icons and symbolic UI art  

Do **not** use sprites for:

- Live score / timer numbers → `drawText()` or XAML  
- Long tutorial / instruction copy → text  
- Particles → simple vectors OK  
- **Interactive boundaries** (wells, boards, goal zones whose hitbox must match the drawing) → path graphics  
- When the user explicitly wants procedural art  

### Why path graphics for interactive boundaries

Raster sprites have soft edges and padding. If the drawn edge must equal the collision edge, draw with paths:

```typescript
// CORRECT — visual edge == logical edge
private drawGameWell(ctx: DrawingContext2D): void {
  ctx.beginPath();
  ctx.rect(this.kWellX, this.kWellY, this.kCols * this.kCellSize, this.kRows * this.kCellSize);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.stroke();
}
```

## Tools

| Tool | Purpose |
|---|---|
| `generate_image` / `generate_image_bulk` | Create art on a **flat solid** background |
| `remove_image_background` | Real transparent PNG (required) |
| `crop_image_to_content` | Trim empty margins |
| `understand_image` | Optional QA for odd results |
| `copy_local_file` | Install into `images/` (or project asset folder) |

Prefer batch calls when generating/processing many assets.

## Pipeline (ordinary sprites only)

1. **Generate** to a temp path under `generatedImages/`.  
   Prompt: solid flat background (white or high-contrast).  
   **Forbidden in prompt:** `transparent`, `checkerboard`, `no background`.
2. **`remove_image_background`** on every generated file.
3. **`crop_image_to_content`** when margins matter.
4. **Copy + rename** into the game asset folder (`images/…`), delete temp originals.
5. **`premultiplyAlpha: true`** in the matching `.assetmeta`.

Do not skip steps 2 or 5.

## Premultiply Alpha

After install, open `*.png.assetmeta` and set `"premultiplyAlpha": true`.

## Prompt rules (ordinary sprites)

- **Static single image** per asset — do not invent multi-frame animation sheets here.
- Be specific (style, colors, facing, silhouette).
- Always include a **flat solid background** color.
- Generate all variants first, then run background removal in batch.

## Example (enemy set)

1. `generate_image_bulk`: slime / skeleton / bat, each “on a solid white background”.
2. `remove_image_background` on all.
3. `crop_image_to_content` on all.
4. Copy → `images/enemy_slime.png`, etc.; delete temps.
5. Set `premultiplyAlpha: true` on each `.assetmeta`.
