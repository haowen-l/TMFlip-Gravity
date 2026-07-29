/** Player atlas — keep in sync with images/player_spritesheet.json (3×3 GRID) */
export const CHAR_SHEET_COLS = 3;
export const CHAR_SHEET_ROWS = 3;
export const CHAR_SHEET_CELL_W = 272;
export const CHAR_SHEET_CELL_H = 263;
export const CHAR_SHEET_W = 816; // 3 × 272
export const CHAR_SHEET_H = 789; // 3 × 263

/**
 * Player-only atlas. Swap `images/player_spritesheet.png` + keep
 * `images/player_spritesheet.json` beside it (reskin schema).
 * Layout: 3×3 GRID, ROW_MAJOR, TOP_LEFT origin.
 * Used cells: jump=0, walk=1..6, air=7. Cell 8 (bottom-right) unused.
 */
export const CHAR_SHEET_PATH = '/Root;component/images/player_spritesheet.png';

export type CharSpriteKey =
  | 'jump'
  | 'walk_1' | 'walk_2' | 'walk_3' | 'walk_4' | 'walk_5' | 'walk_6'
  | 'air';

/** Grid index (col + row*COLS) for each sprite key — matches JSON animations */
export const CHAR_SPRITE_INDEX: Record<CharSpriteKey, number> = {
  jump: 0,
  walk_1: 1,
  walk_2: 2,
  walk_3: 3,
  walk_4: 4,
  walk_5: 5,
  walk_6: 6,
  air: 7,
};

/**
 * Inset each cell by this fraction of the cell size on every side before sampling.
 * Bilinear filtering at a shared cell border otherwise pulls neighbour pixels in
 * ("串台"). Artwork must still keep ≥10% dead zone; this is a runtime safety net.
 */
export const CHAR_SHEET_VIEWBOX_INSET = 0.03;

/** Relative Viewbox "x,y,w,h" for Noesis ImageBrush (ViewboxUnits=RelativeToBoundingBox) */
export function charViewbox(key: CharSpriteKey): string {
  const i = CHAR_SPRITE_INDEX[key];
  const col = i % CHAR_SHEET_COLS;
  const row = Math.floor(i / CHAR_SHEET_COLS);
  const w = 1 / CHAR_SHEET_COLS;
  const h = 1 / CHAR_SHEET_ROWS;
  const ix = w * CHAR_SHEET_VIEWBOX_INSET;
  const iy = h * CHAR_SHEET_VIEWBOX_INSET;
  return `${col * w + ix},${row * h + iy},${w - 2 * ix},${h - 2 * iy}`;
}

/** Precomputed viewboxes (avoid rebuilding strings every frame) */
export const CHAR_VB: Record<CharSpriteKey, string> = {
  jump: charViewbox('jump'),
  walk_1: charViewbox('walk_1'),
  walk_2: charViewbox('walk_2'),
  walk_3: charViewbox('walk_3'),
  walk_4: charViewbox('walk_4'),
  walk_5: charViewbox('walk_5'),
  walk_6: charViewbox('walk_6'),
  air: charViewbox('air'),
};

/** 6-frame walk cycle — JSON animations.walk.frames = [1..6] */
export const CHAR_WALK_KEYS: CharSpriteKey[] = [
  'walk_1', 'walk_2', 'walk_3', 'walk_4', 'walk_5', 'walk_6',
];

export const CHAR_WALK_VB: string[] = CHAR_WALK_KEYS.map((k) => CHAR_VB[k]);
