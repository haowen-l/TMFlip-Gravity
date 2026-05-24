/**
 * FlipGravityConstants - 絶対座標系（Canvas 390×844 Portrait）
 *
 * Canvas(390×844) を Viewbox(Stretch="Uniform") でラップ。
 * screenPosition(0–1) × 390 or 844 = Canvas coordinate
 *
 * Layout:
 *   Y=  93– 100 : HUD 安全領域開始 (MHS システムHUD 11%規制)
 *   Y=  94–100 : Score HUD
 *   Y= 100–644 : Game Area (背景 + 地面フレーム + コリドー)
 *     Y=100–500 : プレイアブルコリドー (400px, 既存パターン cy 値と整合)
 *     Y=500–644 : 床フレーム可視ストリップ (144px)
 *   Y= 644–844 : Control Panel (ボタン 200px)
 */

// ══════════════════════ Canvas Size ══════════════════════
export const CANVAS_W = 390;
export const CANVAS_H = 844;

// ══════════════════════ Game Area ══════════════════════
export const GAME_AREA_H = 535;
export const PANEL_Y = 535;
export const PANEL_H = 200;

// ── コリドー境界（プレイアブル領域） ──
export const CEILING_Y = 100;   // 天井のプレイ境界
export const FLOOR_Y = 500;     // 床のプレイ境界
export const CORRIDOR_H = FLOOR_Y - CEILING_Y; // 400px
export const CENTER_Y = (CEILING_Y + FLOOR_Y) / 2; // 300
export const UNIT_TO_PX = CORRIDOR_H / 5.0; // 80 (5ユニット=400px)

// ── 天井視覚補正 ──
// 天井画像の視覚的な下端と CEILING_Y の間のズレを補正する canvas px
// (正の値 = 画像を上方向にシフト、負の値 = 下方向にシフト)
// 物理判定は CEILING_Y=100 のままで画像だけを動かすため、
// パターン cy 値・衝突ロジックに影響しない。
//
// 対応する XAML: 天井 Border の Canvas.Top = -110 - CEILING_VISUAL_OFFSET
// (Height=210, AlignmentY="Bottom" 前提。border bottom = CEILING_Y − offset)
//
// 初期値 0: 画像下端 = CEILING_Y (100) で床レイアウトと対称
// 実機 (NoesisGUI) で「天井に埋まって見える」場合は、値を 3-8 の範囲で増やすと
// 画像が上方向にシフトして隙間が生まれる。
export const CEILING_VISUAL_OFFSET = 0;

// ══════════════════════ Player ══════════════════════
// ※ PLAYER_SIZE を変更したら FlipGravity.xaml のプレイヤー Border も手動で同期すること
//   (XAML の Width/Height/Margin/RotateTransform.CenterX,CenterY は定数バインド不可)
//   - Border Width/Height = PLAYER_SIZE
//   - Border Margin       = -PLAYER_HALF,-PLAYER_HALF,0,0
//   - RotateTransform     = CenterX=PLAYER_HALF, CenterY=PLAYER_HALF
//   - PlayerTop FallbackValue も PLAYER_Y_ON_FLOOR と合わせる
export const PLAYER_X = 80;
export const PLAYER_SIZE = 72;
export const PLAYER_HALF = PLAYER_SIZE / 2;

// 当たり判定は見た目の 0.55 倍 (周囲に許容マージンを設けて遊びやすくする)
export const PLAYER_HITBOX_SCALE = 0.55;
export const PLAYER_HITBOX_SIZE = PLAYER_SIZE * PLAYER_HITBOX_SCALE;

// 床接地時の中心Y、天井接地時の中心Y
export const PLAYER_Y_ON_FLOOR = FLOOR_Y - PLAYER_HALF;
export const PLAYER_Y_ON_CEIL = CEILING_Y + PLAYER_HALF;

// ══════════════════════ Physics ══════════════════════
// AI-NOTE: 重力加速度 px/s² / 変更可能範囲: 600〜3000 / 値小=ふわふわ・月面、値大=ガッシリ高重力
// 変更時影響: JUMP_VELOCITY と協調調整推奨 (重力を下げたらジャンプ初速も下げないと天井に頭打ち)
export const GRAVITY = 1500;           // px/s²
// AI-NOTE: ジャンプ初速 px/s / 変更可能範囲: 350〜1000
// 変更時影響: 過大値は天井に頭打ちして即フリップ扱い、過小値は床から離れない
export const JUMP_VELOCITY = 560;      // px/s (ジャンプ初速)
// AI-WARN: 最大落下速度 px/s。CORRIDOR_H=400px を 1 フレーム (≈0.016s @60fps) で超えると
// 衝突判定がすり抜ける可能性あり。安全範囲: 500〜1500 (理論上限 ≈25000)。
export const MAX_FALL_SPEED = 900;     // px/s

// フリップアニメ
// AI-NOTE: フリップアニメ秒 / 変更可能範囲: 0.08〜0.5
// 短い=シャープでレスポンシブ / 長い=ふんわり。物理はフリップ完了時点で反転するため操作感のみに影響。
export const FLIP_DURATION = 0.2;      // 秒

// ══════════════════════ Scroll & Difficulty ══════════════════════
export const SCROLL_SPEEDS = [200, 280, 360, 400, 440]; // px/s
export const SPAWN_INTERVALS = [2.5, 2.2, 1.8, 1.5, 1.3]; // seconds
export const LEVEL_THRESHOLDS = [0, 20, 40, 60, 90]; // 経過時間(秒) Lv3(60-90s)はLv2→Expert間のクッション
export const BG_PARALLAX = 0.5;
// 背景タイル幅: Background_2.png (3136x1280) を Canvas 全高 844 にスケールした自然幅
// = 844 * 3136 / 1280 = 2067.8。浮動小数のまま使用することで
// タイル境界のサブピクセル整合を保ち、継ぎ目を不可視化する。
// XAML 側の Border.Width はこの BG_TILE_W を使う。
// AI-WARN: 背景画像差替時は必ず「844 * 画像幅 / 画像高さ」の式で再計算すること。
// 計算を怠ると継ぎ目に黒線/白線が出る。AI-SYNC: Scripts/FlipGravity.xaml の Background_2 Border.Width。
export const BG_TILE_W = 2067.8;
// タイル送り幅: BG_TILE_W より 2 px 小さくすることで隣接タイルを 2 px 重ね、
// サブピクセル丸めで生じる継ぎ目の白線を物理的に隠す。
// パララックスのループ・wraparound・2枚目タイル位置はすべてこの値を使用する。
// AI-NOTE: BG_TILE_W の従属定数。単独で変更しないこと (BG_TILE_W を変えれば自動追従する)。
export const BG_TILE_STEP = BG_TILE_W - 2;

// ══════════════════════ Spawn Positions ══════════════════════
export const SPAWN_X = 450;   // 画面右外 (= CANVAS_W + 60) からスポーン
export const DESPAWN_X = -80; // 画面左外でデスポーン

// ══════════════════════ Obstacles ══════════════════════
export const OBSTACLE_SLOTS = 16;
export const COIN_SLOTS = 8;
export const PARTICLE_SLOTS = 12;
export const POPUP_SLOTS = 3;

export const COIN_SIZE = 26;
export const COIN_HALF = COIN_SIZE / 2;

// コインの当たり判定は見た目より大きく (取りやすさ優先)
export const COIN_HITBOX_SCALE = 3.0;
export const COIN_HITBOX_SIZE = COIN_SIZE * COIN_HITBOX_SCALE;

// ══════════════════════ Scoring ══════════════════════
// AI-NOTE: コイン取得時の加算スコア / 変更可能範囲: 50〜5000
// 変更時影響: コイン取得時の画面ポップアップ表示 (`+N`) は本定数から派生するため
// 自動で追従する (Scripts/FlipGravity.ts:spawnCoinPopup)。他にハードコードされた
// 表示値は無いので、本値のみ書き換えれば UI とロジックが整合する。
export const COIN_SCORE = 100;
// AI-NOTE: 経過時間 × DISTANCE_SCORE_MULT が距離スコアに加算される / 変更可能範囲: 1〜100
export const DISTANCE_SCORE_MULT = 10;

// ══════════════════════ Effects ══════════════════════
export const POPUP_RISE_SPEED = 50;  // px/s
export const POPUP_DURATION = 0.8;    // 秒
export const DEATH_DELAY = 1.0;       // 死亡からGameOver UIまでの遅延
export const SPEED_UP_DURATION = 1.5; // SPEED UP! 表示時間

// ══════════════════════ Emergency Delete ══════════════════════
// AI-NOTE: 緊急回避クールダウン秒 / 変更可能範囲: 2〜30
// 値小=連発できて爽快 / 値大=戦略的な使い所が増える。新アビリティ追加時はここを雛形にして *_COOLDOWN を増やす。
export const EMERGENCY_COOLDOWN = 12.0; // 秒
// AI-NOTE: 雷フラッシュ表示秒 / 変更可能範囲: 0.2〜2.0 / 表示時間のみ、削除ロジックには影響しない
export const LIGHTNING_DURATION = 0.5;  // 雷エフェクト時間

// ══════════════════════ screenPosition → Canvas ══════════════════════
// MHS Screenspace UI は Canvas を物理画面に直接マップするため、
// screenPosition (0-1) * CANVAS_W/H で Canvas 座標を得られる。
// 横長端末の見た目は XAML 側の ClipToBounds でレターボックス化している。

// ══════════════════════ GOD モード (隠しコマンド) ══════════════════════
// 右上隅を GOD_TAP_REQUIRED 回連打で有効化 (タイトル/ゲーム中どちらでも可)
export const GOD_HIT_X_MIN = 300;
export const GOD_HIT_Y_MAX = 90;
export const GOD_TAP_REQUIRED = 5;

// Reset High Score button (below GOD MODE text, visible only when god mode active)
export const RESET_BTN_X_MIN = 250;
export const RESET_BTN_X_MAX = 380;
export const RESET_BTN_Y_MIN = 116;
export const RESET_BTN_Y_MAX = 144;

// ══════════════════════ Button Hit Zones (コントロールパネル) ══════════════════════
// AI-NOTE: HUD ボタン規約の正本は Docs/HUD_BUTTONS.md。
// スロット番号は右から 1, 2, 3, 4 (右側が最重要)。空きは右から埋めていく原則。
//   ┌──────┬──────────────┬──────────┬─────────────┬───────────┬───────┬────────┐
//   │ Slot │ デフォルト   │ Canvas.L │ Canvas.Top  │  W×H     │ 中心X │ 交換   │
//   ├──────┼──────────────┼──────────┼─────────────┼───────────┼───────┼────────┤
//   │  1   │ flip         │  279     │   52        │  96×96   │ 327   │ 不可！│ ← 一番右
//   │  2   │ jump         │  191     │   64        │  72×72   │ 227   │ 可     │
//   │  3   │ del (緊急)   │  103     │   64        │  72×72   │ 139   │ 可     │
//   │  4   │ (空きスロ)   │   15     │   64        │  72×72   │  51   │ 可     │ ← 一番左
//   └──────┴──────────────┴──────────┴─────────────┴───────────┴───────┴────────┘
// ルール:
//  - HUD は最大 4 スロット。5 個目以降は追加禁止。
//  - Slot 1 = flip (一番右、96×96) は交換・縮小禁止。
//  - アビリティ 3 ボタン (Slot 2/3/4) は 72×72 固定で、Canvas.Left = 191 / 103 / 15、
//    gap=16, margin=15 の等間隔配置。全ボタン中心 Y=635 で水平整列。
//  - 新アビリティ追加は「右から空きスロットを埋める」: 現状 Slot 4 (L=15) が空きなので、
//    Meta AI 経由でも手動でも次の新アビリティは Slot 4 に入る。
//    Slot 4 が埋まった後は Slot 3 を置換 (del を廃す等)、というように右側を優先する。
//  - 新ボタン背景は <ImageBrush Source="*.png"/> のみ。単色背景・テキストラベル禁止。
//  - ImageBrush の Viewbox crop は装飾が PNG 上下に伸びる画像では外し Stretch="Uniform" のみ。
// ボタン配置: 左=空き (新アビリティ用) / 中央左=緊急回避 / 中央右=ジャンプ / 右=フリップ
// パネル Y=535..735, 各ボタン中心 Y=635 (パネル内 Top=100)
export const BTN_FLIP_X = 327;    // Slot 1: center = 279 + 96/2
export const BTN_FLIP_Y = 635;
export const BTN_JUMP_X = 227;    // Slot 2: center = 191 + 72/2
export const BTN_JUMP_Y = 635;
export const BTN_DELETE_X = 139;  // Slot 3: center = 103 + 72/2
export const BTN_DELETE_Y = 635;
export const BTN_HIT_RADIUS = 50; // 隣接ボタン中心間隔 88 / 2 = 44 より少し大きく、closest-wins で吸収

// ボタン押下フィードバック
export const BTN_PRESS_SCALE = 0.88;    // 縮小倍率
export const BTN_PRESS_DURATION = 0.12; // 復帰までの秒数

// ══════════════════════ 残基システム (Lives) ══════════════════════
// AI-WARN: 開始時残基数 / 変更可能範囲: 1〜3 のみ。
// 4 以上に増やす場合は (1) images/heart_4.png 以上の新規 PNG を追加、
// (2) Scripts/FlipGravity.ts の HEART_TEX[] 配列を拡張、(3) updateHeartUI() の clamp 上限を引き上げる
// の 3 点を同時に修正しないとハート UI が壊れる (現状 heart_0..heart_3 の 4 段階のみ用意)。
export const INITIAL_LIVES = 3;         // 開始時残基数
// AI-NOTE: 被弾後の無敵時間 / 変更可能範囲: 0.5〜5.0
// 点滅は BLINK_CYCLE=0.12 秒周期。長くしすぎると無敵を体感しにくいので 4 秒以下推奨。
export const INVULN_DURATION = 1.5;     // 無敵時間 (秒)
export const BLINK_CYCLE = 0.12;        // 点滅周期 (秒)
export const BLINK_OPACITY_DIM = 0.3;   // 点滅中の薄い Opacity

// ハートパネル UI 配置
// PNG 256x212 (不透明BBox 238x103, 上57/下52 の透明パディング)
// Border を Canvas.Top=695 に置き、PNG 上側の透明 40px 分をメインパネル (Y=535..735)
// と重ねることで、見た目の上端が Y=735 でぴったり接する。
// Border 下端 Y=844 で Canvas 下端とちょうど一致。
export const HEART_PANEL_W = 180;       // Border 幅 (220 → 180、約 18% 縮小)
export const HEART_PANEL_H = 149;       // Border 高さ (180 * 212/256 でアスペクト維持)
export const HEART_PANEL_LEFT = 105;    // (390 - 180) / 2 = 水平中央
export const HEART_PANEL_TOP = 695;     // 735 - 149 * 0.2689 (PNG上部透明量ぶん上へ)

// Game Over ボタンヒットゾーン (844 高さ、中心 X=195)
export const GO_RETRY_Y_MIN = 472;
export const GO_RETRY_Y_MAX = 532;
export const GO_TITLE_Y_MIN = 547;
export const GO_TITLE_Y_MAX = 607;
export const GO_BTN_X_MIN = 95;
export const GO_BTN_X_MAX = 295;

// ══════════════════════ Obstacle Patterns ══════════════════════

export type ObstacleType = 'spike' | 'step' | 'moving';

export interface ObstacleDef {
  type: ObstacleType;
  rx: number;   // pattern基点からの相対X (px)
  cy: number;   // 中心Y (絶対座標 px)
  w: number;
  h: number;
  moveRange?: number; // moving: 振幅 (px)
  moveSpeed?: number; // moving: 速度 (rad/s基準)
}

export interface CoinDef {
  rx: number;
  cy: number;
}

export interface Pattern {
  level: number;
  weight: number;
  obstacles: ObstacleDef[];
  coins: CoinDef[];
}

// Unity座標→Pixel座標の対応表（cy値の参考）
//   y=-2.5 (床)     → cy=500
//   y=-2   (床付近)  → cy=460
//   y=-1.5          → cy=420
//   y=-0.5          → cy=340
//   y= 0  (中央)    → cy=300
//   y= 1.5          → cy=180
//   y= 2  (天井付近) → cy=140
//   y= 2.5 (天井)   → cy=100
//
// スパイクサイズ = 56px (≒ 0.7 unit)
// 1 unit = 80 px

export const PATTERNS: Pattern[] = [
  // ─────────── Level 0 (Beginner) ───────────
  // 1-A: Spike×2 (床), Coin
  { level: 0, weight: 1.0, obstacles: [
    { type: 'spike', rx:   0, cy: 460, w: 56, h: 56 },
    { type: 'spike', rx: 120, cy: 460, w: 56, h: 56 },
  ], coins: [{ rx: 40, cy: 220 }] },

  // 1-B: Spike×2 (天井), Coin
  { level: 0, weight: 1.0, obstacles: [
    { type: 'spike', rx:   0, cy: 140, w: 56, h: 56 },
    { type: 'spike', rx: 160, cy: 140, w: 56, h: 56 },
  ], coins: [{ rx: 80, cy: 380 }] },

  // 1-C: Coin only (×3)
  { level: 0, weight: 0.8, obstacles: [], coins: [
    { rx:   0, cy: 220 },
    { rx: 120, cy: 220 },
    { rx: 240, cy: 220 },
  ] },

  // 1-D: Spike×2 (床), Coin×2
  { level: 0, weight: 0.8, obstacles: [
    { type: 'spike', rx:   0, cy: 460, w: 56, h: 56 },
    { type: 'spike', rx: 160, cy: 460, w: 56, h: 56 },
  ], coins: [
    { rx:  80, cy: 220 },
    { rx: 200, cy: 220 },
  ] },

  // ─────────── Level 1 (Intermediate) ───────────
  // 2-A: Spike×5 (床), Coin
  { level: 1, weight: 1.0, obstacles: [
    { type: 'spike', rx:   0, cy: 460, w: 56, h: 56 },
    { type: 'spike', rx:  80, cy: 460, w: 56, h: 56 },
    { type: 'spike', rx: 160, cy: 460, w: 56, h: 56 },
    { type: 'spike', rx: 240, cy: 460, w: 56, h: 56 },
    { type: 'spike', rx: 320, cy: 460, w: 56, h: 56 },
  ], coins: [{ rx: 160, cy: 220 }] },

  // 2-B: Spike(床)×2 + Spike(天井)×2
  { level: 1, weight: 1.0, obstacles: [
    { type: 'spike', rx:   0, cy: 460, w: 56, h: 56 },
    { type: 'spike', rx:  80, cy: 460, w: 56, h: 56 },
    { type: 'spike', rx: 240, cy: 140, w: 56, h: 56 },
    { type: 'spike', rx: 320, cy: 140, w: 56, h: 56 },
  ], coins: [{ rx: 160, cy: 300 }] },

  // 2-C: Moving Obstacle
  { level: 1, weight: 1.0, obstacles: [
    { type: 'moving', rx: 0, cy: 300, w: 73, h: 73, moveRange: 120, moveSpeed: 2 },
  ], coins: [{ rx: 160, cy: 220 }] },

  // 2-D: Spike×3 (床) + Coin×3
  { level: 1, weight: 1.0, obstacles: [
    { type: 'spike', rx:   0, cy: 460, w: 56, h: 56 },
    { type: 'spike', rx:  80, cy: 460, w: 56, h: 56 },
    { type: 'spike', rx: 160, cy: 460, w: 56, h: 56 },
  ], coins: [
    { rx:   0, cy: 220 },
    { rx:  80, cy: 220 },
    { rx: 160, cy: 220 },
  ] },

  // ─────────── Level 2 (Advanced) ───────────
  // 3-A: Step×2 (天井+床プラットフォーム)
  { level: 2, weight: 1.0, obstacles: [
    { type: 'step', rx: 0, cy: 132, w: 220, h: 48 }, // 天井ステップ
    { type: 'step', rx: 0, cy: 468, w: 220, h: 48 }, // 床ステップ
  ], coins: [{ rx: 160, cy: 300 }] },

  // 3-C: Spike(床)×2 + Spike(天井)×2
  { level: 2, weight: 1.0, obstacles: [
    { type: 'spike', rx:   0, cy: 460, w: 56, h: 56 },
    { type: 'spike', rx:  80, cy: 460, w: 56, h: 56 },
    { type: 'spike', rx: 240, cy: 140, w: 56, h: 56 },
    { type: 'spike', rx: 320, cy: 140, w: 56, h: 56 },
  ], coins: [{ rx: 160, cy: 300 }, { rx: 400, cy: 380 }] },

  // 3-D: Spike(天井)×2 + Step×2
  { level: 2, weight: 1.0, obstacles: [
    { type: 'spike', rx:   0, cy: 140, w: 56, h: 56 },
    { type: 'spike', rx:  80, cy: 140, w: 56, h: 56 },
    { type: 'step',  rx: 300, cy: 132, w: 220, h: 48 },
    { type: 'step',  rx: 300, cy: 468, w: 220, h: 48 },
  ], coins: [{ rx: 460, cy: 300 }] },

  // ─────────── Level 4 (Expert) ───────────
  // 4-A: Spike×6 (床↔天井交互)
  { level: 4, weight: 1.0, obstacles: [
    { type: 'spike', rx:   0, cy: 460, w: 56, h: 56 },
    { type: 'spike', rx:  40, cy: 140, w: 56, h: 56 },
    { type: 'spike', rx: 120, cy: 460, w: 56, h: 56 },
    { type: 'spike', rx: 160, cy: 140, w: 56, h: 56 },
    { type: 'spike', rx: 240, cy: 460, w: 56, h: 56 },
    { type: 'spike', rx: 280, cy: 140, w: 56, h: 56 },
  ], coins: [] },

  // 4-B: Spike(天井)×2 + Moving + Step×2
  { level: 4, weight: 1.0, obstacles: [
    { type: 'spike',  rx:   0, cy: 140, w: 56, h: 56 },
    { type: 'spike',  rx:  80, cy: 140, w: 56, h: 56 },
    { type: 'moving', rx: 200, cy: 300, w: 73, h: 73, moveRange: 120, moveSpeed: 2.5 },
    { type: 'step',   rx: 320, cy: 132, w: 220, h: 48 },
    { type: 'step',   rx: 320, cy: 468, w: 220, h: 48 },
  ], coins: [] },

  // 4-C: Spike×4 + Step×2
  { level: 4, weight: 1.0, obstacles: [
    { type: 'spike', rx:   0, cy: 460, w: 56, h: 56 },
    { type: 'spike', rx:  80, cy: 460, w: 56, h: 56 },
    { type: 'spike', rx: 160, cy: 140, w: 56, h: 56 },
    { type: 'spike', rx: 240, cy: 140, w: 56, h: 56 },
    { type: 'step',  rx: 420, cy: 132, w: 220, h: 48 },
    { type: 'step',  rx: 420, cy: 468, w: 220, h: 48 },
  ], coins: [] },

  // 4-D: Spike×4 + Step×2 + Moving
  { level: 4, weight: 1.0, obstacles: [
    { type: 'spike',  rx:   0, cy: 460, w: 56, h: 56 },
    { type: 'spike',  rx:  80, cy: 460, w: 56, h: 56 },
    { type: 'spike',  rx: 160, cy: 140, w: 56, h: 56 },
    { type: 'spike',  rx: 240, cy: 140, w: 56, h: 56 },
    { type: 'step',   rx: 420, cy: 132, w: 220, h: 48 },
    { type: 'step',   rx: 420, cy: 468, w: 220, h: 48 },
    { type: 'moving', rx: 580, cy: 300, w: 73, h: 73, moveRange: 140, moveSpeed: 3 },
  ], coins: [] },
];
