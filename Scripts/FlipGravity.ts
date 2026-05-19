/**
 * FlipGravity - 横スクロール型エンドレスランナー (Unity WebGL 版から MHS 移植)
 *
 * タップで重力反転、ジャンプ、緊急回避 (全障害物削除)。
 * 方式B (Slot-based XAML) で実装。Portrait 390x844。
 *
 * @see ".steering/20260410-mhs-port/requirements.md"
 * @see ".steering/20260410-mhs-port/design.md"
 * @see ".steering/20260410-canvas-390x844-ceiling-fix/design.md"
 */

import {
  component,
  Component,
  CustomUiComponent,
  ExecuteOn,
  FocusedInteractionService,
  NetworkingService,
  OnEntityStartEvent,
  OnPlayerCreateEvent,
  OnPlayerCreateEventPayload,
  OnWorldUpdateEvent,
  OnWorldUpdateEventPayload,
  OnFocusedInteractionInputStartedEvent,
  OnFocusedInteractionInputEventPayload,
  uiViewModel,
  UiViewModel,
  subscribe,
  property,
  TextureAsset,
  serializable,
  NetworkEvent,
  EventService,
  PlayerVariablesService,
  BasePlayerComponent,
  EntityService,
  type Maybe,
  type Entity,
} from 'meta/worlds';

import { GameAudio } from './AudioManager';

import {
  CANVAS_W,
  CANVAS_H,
  CEILING_Y,
  FLOOR_Y,
  PLAYER_X,
  PLAYER_HALF,
  PLAYER_HITBOX_SIZE,
  PLAYER_Y_ON_FLOOR,
  PLAYER_Y_ON_CEIL,
  PANEL_Y,
  GRAVITY,
  JUMP_VELOCITY,
  MAX_FALL_SPEED,
  FLIP_DURATION,
  SCROLL_SPEEDS,
  SPAWN_INTERVALS,
  LEVEL_THRESHOLDS,
  BG_PARALLAX,
  BG_TILE_W,
  BG_TILE_STEP,
  SPAWN_X,
  DESPAWN_X,
  OBSTACLE_SLOTS,
  COIN_SLOTS,
  PARTICLE_SLOTS,
  POPUP_SLOTS,
  COIN_SIZE,
  COIN_HITBOX_SIZE,
  COIN_SCORE,
  DISTANCE_SCORE_MULT,
  POPUP_RISE_SPEED,
  POPUP_DURATION,
  DEATH_DELAY,
  SPEED_UP_DURATION,
  EMERGENCY_COOLDOWN,
  LIGHTNING_DURATION,
  BTN_DELETE_X,
  BTN_DELETE_Y,
  BTN_FLIP_X,
  BTN_FLIP_Y,
  BTN_JUMP_X,
  BTN_JUMP_Y,
  BTN_HIT_RADIUS,
  BTN_PRESS_SCALE,
  BTN_PRESS_DURATION,
  GO_RETRY_Y_MIN,
  GO_RETRY_Y_MAX,
  GO_TITLE_Y_MIN,
  GO_TITLE_Y_MAX,
  GO_BTN_X_MIN,
  GO_BTN_X_MAX,
  GOD_HIT_X_MIN,
  GOD_HIT_Y_MAX,
  GOD_TAP_REQUIRED,
  RESET_BTN_X_MIN,
  RESET_BTN_X_MAX,
  RESET_BTN_Y_MIN,
  RESET_BTN_Y_MAX,
  INITIAL_LIVES,
  INVULN_DURATION,
  BLINK_CYCLE,
  BLINK_OPACITY_DIM,
  PATTERNS,
  POWERUP_SLOTS,
  POWERUP_SIZE,
  POWERUP_HITBOX_SIZE,
  POWERUP_SPAWN_MIN_TIME,
  POWERUP_SPAWN_INTERVAL,
  STAR_DURATION,
  STAR_PLAYER_SCALE,
  STAR_RAINBOW_SPEED,
} from './FlipGravityConstants';

// ══════════════════════════════════════════════════
// Persistence: NetworkEvent payloads & events
// ══════════════════════════════════════════════════

@serializable()
class FlipGravityPersistenceLoadedPayload {
  @property()
  readonly highScore: number = 0;
  @property()
  readonly tutorialDone: boolean = false;
}

@serializable()
class FlipGravityPersistenceSavePayload {
  @property()
  readonly highScore: number = 0;
  @property()
  readonly tutorialDone: boolean = false;
}

const OnFlipGravityPersistenceLoaded = new NetworkEvent<FlipGravityPersistenceLoadedPayload>(
  'OnFlipGravityPersistenceLoaded', FlipGravityPersistenceLoadedPayload);
const OnFlipGravityPersistenceSave = new NetworkEvent<FlipGravityPersistenceSavePayload>(
  'OnFlipGravityPersistenceSave', FlipGravityPersistenceSavePayload);

// ══════════════════════════════════════════════
// 内部データ型
// ══════════════════════════════════════════════

interface Obstacle {
  active: boolean;
  type: 'spike' | 'step' | 'moving';
  x: number;         // 中心X (canvas px)
  y: number;         // 中心Y (canvas px)
  w: number;
  h: number;
  baseY: number;
  moveRange: number;
  moveSpeed: number;
  moveTimer: number;
  sprite: 'slime_red' | 'slime_purple' | 'bird_blue' | 'step_obstacle';
  flipX: boolean;
  flipY: boolean;
}

// ※ TextureAsset のコンストラクタは静的リテラル文字列のみ有効
const TEX_SLIME_RED    = new TextureAsset('@images/slime_red_0.png');
const TEX_SLIME_PURPLE = new TextureAsset('@images/slime_purple_0.png');
const TEX_BIRD_BLUE    = new TextureAsset('@images/bird_blue_0.png');
const TEX_STEP_OBSTACLE = new TextureAsset('@images/step_obstacle_0.png');
const TEX_PLAYER     = new TextureAsset('@images/player_1.png');
const TEX_PLAYER_AIR = new TextureAsset('@images/player_air_1.png');

// 接地移動時の歩行アニメ (player_walk_{1,3,5,7,9,11} の奇数6枚を WALK_FRAME_DUR ごとに順次切替)
const TEX_PLAYER_WALK_1  = new TextureAsset('@images/player_walk_1.png');
const TEX_PLAYER_WALK_3  = new TextureAsset('@images/player_walk_3.png');
const TEX_PLAYER_WALK_5  = new TextureAsset('@images/player_walk_5.png');
const TEX_PLAYER_WALK_7  = new TextureAsset('@images/player_walk_7.png');
const TEX_PLAYER_WALK_9  = new TextureAsset('@images/player_walk_9.png');
const TEX_PLAYER_WALK_11 = new TextureAsset('@images/player_walk_11.png');
const PLAYER_WALK_TEX: TextureAsset[] = [
  TEX_PLAYER_WALK_1, TEX_PLAYER_WALK_3, TEX_PLAYER_WALK_5,
  TEX_PLAYER_WALK_7, TEX_PLAYER_WALK_9, TEX_PLAYER_WALK_11,
];
const WALK_FRAME_DUR_BASE = 0.12; // 秒/frame (Lv0 基準)。6枚で周期0.72秒を維持。スクロール速度が上がるほど比例で短縮

// 残基ハート (0〜3 を index で切替、heart_0 = 空、heart_3 = 満タン)
const TEX_HEART_0 = new TextureAsset('@images/heart_0.png');
const TEX_HEART_1 = new TextureAsset('@images/heart_1.png');
const TEX_HEART_2 = new TextureAsset('@images/heart_2.png');
const TEX_HEART_3 = new TextureAsset('@images/heart_3.png');
const HEART_TEX: TextureAsset[] = [TEX_HEART_0, TEX_HEART_1, TEX_HEART_2, TEX_HEART_3];

const OBSTACLE_TEX: Record<Obstacle['sprite'], TextureAsset> = {
  slime_red: TEX_SLIME_RED,
  slime_purple: TEX_SLIME_PURPLE,
  bird_blue: TEX_BIRD_BLUE,
  step_obstacle: TEX_STEP_OBSTACLE,
};

interface GameCoin {
  active: boolean;
  x: number;
  y: number;
}

interface PowerUp {
  active: boolean;
  x: number;
  y: number;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

interface Popup {
  active: boolean;
  x: number;
  y: number;
  text: string;
  life: number;
  maxLife: number;
}

type GameState = 'title' | 'playing' | 'dead' | 'gameover';

// ══════════════════════════════════════════════
// ViewModel
// ══════════════════════════════════════════════

@uiViewModel()
class FlipGravityVM extends UiViewModel {
  // ── Screen state (Visibility) ──
  @property() TitleV: string = 'Collapsed';
  @property() GameOverV: string = 'Collapsed';

  // ── Screen state (Opacity: 0/1) ──
  @property() HudOp: number = 0;
  @property() PanelOp: number = 0;
  @property() PlayerOp: number = 0;

  // ── Title ──
  @property() TapOp: number = 1;
  @property() BestTitle: string = '';

  // ── HUD ──
  @property() ScoreText: string = 'SCORE: 0';

  // ── SpeedUp notification ──
  @property() SpeedUpOp: number = 0;
  @property() SpeedUpShadowOp: number = 0;

  // ── Tutorial overlay (first-session only) ──
  @property() TutorialOp: number = 0;
  @property() TutorialShadowOp: number = 0;

  // ── Lightning flash ──
  @property() LtFlashOp: number = 0;

  // ── Emergency cooldown overlay ──
  @property() EmCdOp: number = 0;
  @property() EmCdTx: string = '';

  // ── Button press scale (1.0 = 通常, 0.88 = 押下瞬間) ──
  @property() JumpBtnS: number = 1;
  @property() FlipBtnS: number = 1;
  @property() DelBtnS: number = 1;

  // ── GOD モード表示 ──
  @property() GodOp: number = 0;

  // ── Reset High Score button (god mode only) ──
  @property() ResetBtnOp: number = 0;

  // ── 残基ハートパネル ──
  @property() HeartSrc: Maybe<TextureAsset> = null;
  @property() HeartPanelOp: number = 0;

  // ── GameOver ──
  @property() FinalScore: string = 'SCORE: 0';
  @property() BestScoreText: string = 'BEST: 0';
  @property() NewHighOp: number = 0;

  // ── Player ──
  @property() PlayerTop: number = 482;
  @property() PlayerAngle: number = 0;
  @property() PlayerScaleX: number = 1;
  @property() PlayerColor: string = '#FF00FFFF';
  @property() PlayerSrc: Maybe<TextureAsset> = null;

  // ── Background parallax ──
  @property() Bg0L: number = 0;
  @property() Bg1L: number = 2066;
  @property() Gnd0L: number = 0;
  @property() Gnd1L: number = 390;

  // ── Obstacles x16 ──
  @property() Obs00Op: number = 0; @property() Obs00L: number = -200; @property() Obs00T: number = -200; @property() Obs00W: number = 0; @property() Obs00H: number = 0; @property() Obs00Src: Maybe<TextureAsset> = null; @property() Obs00Sx: number = 1; @property() Obs00Sy: number = 1;
  @property() Obs01Op: number = 0; @property() Obs01L: number = -200; @property() Obs01T: number = -200; @property() Obs01W: number = 0; @property() Obs01H: number = 0; @property() Obs01Src: Maybe<TextureAsset> = null; @property() Obs01Sx: number = 1; @property() Obs01Sy: number = 1;
  @property() Obs02Op: number = 0; @property() Obs02L: number = -200; @property() Obs02T: number = -200; @property() Obs02W: number = 0; @property() Obs02H: number = 0; @property() Obs02Src: Maybe<TextureAsset> = null; @property() Obs02Sx: number = 1; @property() Obs02Sy: number = 1;
  @property() Obs03Op: number = 0; @property() Obs03L: number = -200; @property() Obs03T: number = -200; @property() Obs03W: number = 0; @property() Obs03H: number = 0; @property() Obs03Src: Maybe<TextureAsset> = null; @property() Obs03Sx: number = 1; @property() Obs03Sy: number = 1;
  @property() Obs04Op: number = 0; @property() Obs04L: number = -200; @property() Obs04T: number = -200; @property() Obs04W: number = 0; @property() Obs04H: number = 0; @property() Obs04Src: Maybe<TextureAsset> = null; @property() Obs04Sx: number = 1; @property() Obs04Sy: number = 1;
  @property() Obs05Op: number = 0; @property() Obs05L: number = -200; @property() Obs05T: number = -200; @property() Obs05W: number = 0; @property() Obs05H: number = 0; @property() Obs05Src: Maybe<TextureAsset> = null; @property() Obs05Sx: number = 1; @property() Obs05Sy: number = 1;
  @property() Obs06Op: number = 0; @property() Obs06L: number = -200; @property() Obs06T: number = -200; @property() Obs06W: number = 0; @property() Obs06H: number = 0; @property() Obs06Src: Maybe<TextureAsset> = null; @property() Obs06Sx: number = 1; @property() Obs06Sy: number = 1;
  @property() Obs07Op: number = 0; @property() Obs07L: number = -200; @property() Obs07T: number = -200; @property() Obs07W: number = 0; @property() Obs07H: number = 0; @property() Obs07Src: Maybe<TextureAsset> = null; @property() Obs07Sx: number = 1; @property() Obs07Sy: number = 1;
  @property() Obs08Op: number = 0; @property() Obs08L: number = -200; @property() Obs08T: number = -200; @property() Obs08W: number = 0; @property() Obs08H: number = 0; @property() Obs08Src: Maybe<TextureAsset> = null; @property() Obs08Sx: number = 1; @property() Obs08Sy: number = 1;
  @property() Obs09Op: number = 0; @property() Obs09L: number = -200; @property() Obs09T: number = -200; @property() Obs09W: number = 0; @property() Obs09H: number = 0; @property() Obs09Src: Maybe<TextureAsset> = null; @property() Obs09Sx: number = 1; @property() Obs09Sy: number = 1;
  @property() Obs10Op: number = 0; @property() Obs10L: number = -200; @property() Obs10T: number = -200; @property() Obs10W: number = 0; @property() Obs10H: number = 0; @property() Obs10Src: Maybe<TextureAsset> = null; @property() Obs10Sx: number = 1; @property() Obs10Sy: number = 1;
  @property() Obs11Op: number = 0; @property() Obs11L: number = -200; @property() Obs11T: number = -200; @property() Obs11W: number = 0; @property() Obs11H: number = 0; @property() Obs11Src: Maybe<TextureAsset> = null; @property() Obs11Sx: number = 1; @property() Obs11Sy: number = 1;
  @property() Obs12Op: number = 0; @property() Obs12L: number = -200; @property() Obs12T: number = -200; @property() Obs12W: number = 0; @property() Obs12H: number = 0; @property() Obs12Src: Maybe<TextureAsset> = null; @property() Obs12Sx: number = 1; @property() Obs12Sy: number = 1;
  @property() Obs13Op: number = 0; @property() Obs13L: number = -200; @property() Obs13T: number = -200; @property() Obs13W: number = 0; @property() Obs13H: number = 0; @property() Obs13Src: Maybe<TextureAsset> = null; @property() Obs13Sx: number = 1; @property() Obs13Sy: number = 1;
  @property() Obs14Op: number = 0; @property() Obs14L: number = -200; @property() Obs14T: number = -200; @property() Obs14W: number = 0; @property() Obs14H: number = 0; @property() Obs14Src: Maybe<TextureAsset> = null; @property() Obs14Sx: number = 1; @property() Obs14Sy: number = 1;
  @property() Obs15Op: number = 0; @property() Obs15L: number = -200; @property() Obs15T: number = -200; @property() Obs15W: number = 0; @property() Obs15H: number = 0; @property() Obs15Src: Maybe<TextureAsset> = null; @property() Obs15Sx: number = 1; @property() Obs15Sy: number = 1;

  // ── Coins x8 ──
  @property() Cn00Op: number = 0; @property() Cn00L: number = -200; @property() Cn00T: number = -200;
  @property() Cn01Op: number = 0; @property() Cn01L: number = -200; @property() Cn01T: number = -200;
  @property() Cn02Op: number = 0; @property() Cn02L: number = -200; @property() Cn02T: number = -200;
  @property() Cn03Op: number = 0; @property() Cn03L: number = -200; @property() Cn03T: number = -200;
  @property() Cn04Op: number = 0; @property() Cn04L: number = -200; @property() Cn04T: number = -200;
  @property() Cn05Op: number = 0; @property() Cn05L: number = -200; @property() Cn05T: number = -200;
  @property() Cn06Op: number = 0; @property() Cn06L: number = -200; @property() Cn06T: number = -200;
  @property() Cn07Op: number = 0; @property() Cn07L: number = -200; @property() Cn07T: number = -200;

  // ── Particles x12 ──
  @property() Pt00Op: number = 0; @property() Pt00L: number = -100; @property() Pt00T: number = -100; @property() Pt00Color: string = '#FFFFFFFF';
  @property() Pt01Op: number = 0; @property() Pt01L: number = -100; @property() Pt01T: number = -100; @property() Pt01Color: string = '#FFFFFFFF';
  @property() Pt02Op: number = 0; @property() Pt02L: number = -100; @property() Pt02T: number = -100; @property() Pt02Color: string = '#FFFFFFFF';
  @property() Pt03Op: number = 0; @property() Pt03L: number = -100; @property() Pt03T: number = -100; @property() Pt03Color: string = '#FFFFFFFF';
  @property() Pt04Op: number = 0; @property() Pt04L: number = -100; @property() Pt04T: number = -100; @property() Pt04Color: string = '#FFFFFFFF';
  @property() Pt05Op: number = 0; @property() Pt05L: number = -100; @property() Pt05T: number = -100; @property() Pt05Color: string = '#FFFFFFFF';
  @property() Pt06Op: number = 0; @property() Pt06L: number = -100; @property() Pt06T: number = -100; @property() Pt06Color: string = '#FFFFFFFF';
  @property() Pt07Op: number = 0; @property() Pt07L: number = -100; @property() Pt07T: number = -100; @property() Pt07Color: string = '#FFFFFFFF';
  @property() Pt08Op: number = 0; @property() Pt08L: number = -100; @property() Pt08T: number = -100; @property() Pt08Color: string = '#FFFFFFFF';
  @property() Pt09Op: number = 0; @property() Pt09L: number = -100; @property() Pt09T: number = -100; @property() Pt09Color: string = '#FFFFFFFF';
  @property() Pt10Op: number = 0; @property() Pt10L: number = -100; @property() Pt10T: number = -100; @property() Pt10Color: string = '#FFFFFFFF';
  @property() Pt11Op: number = 0; @property() Pt11L: number = -100; @property() Pt11T: number = -100; @property() Pt11Color: string = '#FFFFFFFF';

  // ── Popups x3 ──
  @property() Pop00Op: number = 0; @property() Pop00L: number = -100; @property() Pop00T: number = -100; @property() Pop00Tx: string = '';
  @property() Pop01Op: number = 0; @property() Pop01L: number = -100; @property() Pop01T: number = -100; @property() Pop01Tx: string = '';
  @property() Pop02Op: number = 0; @property() Pop02L: number = -100; @property() Pop02T: number = -100; @property() Pop02Tx: string = '';

  // ── Power-up slots x2 ──
  @property() Pw00Op: number = 0; @property() Pw00L: number = -200; @property() Pw00T: number = -200;
  @property() Pw01Op: number = 0; @property() Pw01L: number = -200; @property() Pw01T: number = -200;

  // ── Star mode (player glow + scale) ──
  @property() StarGlowOp: number = 0;
  @property() StarGlowColor: string = '#FFFFD700';
  @property() PlayerStarScale: number = 1;

  // ── Loading overlay (hides world until title is ready) ──
  @property() LoadingOp: number = 1;
}

// ══════════════════════════════════════════════
// Component
// ══════════════════════════════════════════════

@component()
export class FlipGravity extends Component {

  // ── ViewModel ──
  private viewModel: FlipGravityVM = new FlipGravityVM();

  // ── ゲーム状態 ──
  private state: GameState = 'title';

  // ── プレイヤー ──
  private playerY: number = PLAYER_Y_ON_FLOOR;
  private playerVY: number = 0;
  private gravityDir: number = 1;
  private isGrounded: boolean = true;
  private isFlipping: boolean = false;
  private isFlipAir: boolean = false;
  private walkTimer: number = 0;
  private walkFrameIndex: number = 0;
  private flipTimer: number = 0;
  private flipFromAngle: number = 0;
  private flipToAngle: number = 0;
  private currentAngle: number = 0;
  private hasDoubleFlipped: boolean = false;
  private isDead: boolean = false;
  private godMode: boolean = false;
  private godTapCount: number = 0;

  // ── 残基システム ──
  private lives: number = INITIAL_LIVES;
  private invulnTimer: number = 0;      // 無敵残り秒数 (>0 で無敵)
  private invulnBlinkTimer: number = 0; // 点滅周期カウンタ
  private invulnBlinkOn: boolean = true;

  // ── スクロール & パララックス ──
  private scrollSpeed: number = 0;
  private bgOffset: number = 0;
  private gndOffset: number = 0;

  // ── 難易度 ──
  private elapsedTime: number = 0;
  private currentLevel: number = -1;
  private spawnTimer: number = 0;

  // ── オブジェクトプール ──
  private obstacles: Obstacle[] = [];
  private coins: GameCoin[] = [];
  private particles: Particle[] = [];
  private popups: Popup[] = [];

  // ── スコア ──
  private score: number = 0;
  private distanceTraveled: number = 0;
  private coinsCollected: number = 0;
  private highScore: number = 0;
  private wasNewHighScore: boolean = false;

  // ── チュートリアル (セッション初回のみ) ──
  private tutorialShown: boolean = false;
  private tutorialTimer: number = -1;

  // ── エフェクト ──
  private speedUpTimer: number = 0;
  private lightningTimer: number = 0;
  private blinkTimer: number = 0;

  // ── クールダウン ──
  private emergencyCD: number = 0;

  // ── ステップ着地追跡 (床/天井以外の step 障害物に立っている場合の index) ──
  private groundedStepIndex: number = -1;

  // ── ボタン押下タイマー (秒、0 = 通常サイズ) ──
  private jumpPressT: number = 0;
  private flipPressT: number = 0;
  private delPressT: number = 0;

  // ── Star Power-Up ──
  private powerups: PowerUp[] = [];
  private powerupSpawnTimer: number = POWERUP_SPAWN_MIN_TIME;
  private starTimer: number = 0;          // >0 = star mode active
  private starHueTimer: number = 0;       // rainbow hue accumulator

  // ── 死亡 / GameOver 遅延 ──
  private deathTimer: number = 0;
  private scoreCountupTimer: number = 0;
  private scoreCountupStart: number = 0;

  // ══════════════════════════════════════════════
  // ライフサイクル
  // ══════════════════════════════════════════════

  @subscribe(OnEntityStartEvent, { execution: ExecuteOn.Everywhere })
  onStart() {
    // オブジェクトプール初期化
    for (let i = 0; i < OBSTACLE_SLOTS; i++) {
      this.obstacles.push({
        active: false, type: 'spike', x: 0, y: 0, w: 0, h: 0,
        baseY: 0, moveRange: 0, moveSpeed: 0, moveTimer: 0,
        sprite: 'slime_red', flipX: false, flipY: false,
      });
    }
    for (let i = 0; i < COIN_SLOTS; i++) {
      this.coins.push({ active: false, x: 0, y: 0 });
    }
    for (let i = 0; i < PARTICLE_SLOTS; i++) {
      this.particles.push({
        active: false, x: 0, y: 0, vx: 0, vy: 0,
        life: 0, maxLife: 0, color: '#FFFFFFFF',
      });
    }
    for (let i = 0; i < POPUP_SLOTS; i++) {
      this.popups.push({
        active: false, x: 0, y: 0, text: '', life: 0, maxLife: 0,
      });
    }
    for (let i = 0; i < POWERUP_SLOTS; i++) {
      this.powerups.push({ active: false, x: 0, y: 0 });
    }

    // CustomUI の dataContext 割り当て
    const customUI = this.entity.getComponent(CustomUiComponent);
    if (customUI) {
      customUI.dataContext = this.viewModel;
      customUI.isVisible = true;
    }

    // 全スクリーンを初期化
    this.viewModel.TitleV = 'Collapsed';
    this.viewModel.GameOverV = 'Collapsed';
    this.viewModel.HudOp = 0;
    this.viewModel.PanelOp = 0;
    this.viewModel.PlayerOp = 0;
  }

  // Cached player entity reference for persistence saves (server-side only)
  private cachedPlayerEntity: Maybe<Entity> = null;

  @subscribe(OnPlayerCreateEvent, { execution: ExecuteOn.Everywhere })
  onPlayerCreate(payload: OnPlayerCreateEventPayload) {
    console.log(`[FlipGravity] onPlayerCreate isServer=${NetworkingService.get().isServerContext()} isLocal=${payload.isLocal}`);

    // Server-side: load persistent data and send to client
    if (NetworkingService.get().isServerContext()) {
      this.cachedPlayerEntity = payload.entity;
      if (payload.entity) {
        this.loadPersistentData(payload.entity);
      }
      return;
    }

    // Client-side: show title after delay
    if (!payload.isLocal) return;
    setTimeout(() => {
      console.log('[FlipGravity] setTimeout fired, calling showTitle');
      try {
        FocusedInteractionService.get().enableFocusedInteraction({
          disableFocusExitButton: true,
          disableEmotesButton: true,
        });
      } catch (_e) { /* ignore */ }
      this.showTitle();
    }, 1000);
  }

  private async loadPersistentData(playerEntity: Entity): Promise<void> {
    try {
      const pvs = PlayerVariablesService.get();
      const highScore = await pvs.fetchVariable<number>(playerEntity, 'pvar_fg_highscore');
      const tutorialDone = await pvs.fetchVariable<number>(playerEntity, 'pvar_fg_tutorial_done');
      console.log(`[FlipGravity] Loaded persistence: highScore=${highScore}, tutorialDone=${tutorialDone}`);
      EventService.sendGlobally(OnFlipGravityPersistenceLoaded, {
        highScore: highScore ?? 0,
        tutorialDone: (tutorialDone ?? 0) === 1,
      });
    } catch (e) {
      console.error('[FlipGravity] Failed to load persistent data:', e);
    }
  }

  @subscribe(OnFlipGravityPersistenceLoaded, { execution: ExecuteOn.Everywhere })
  onPersistenceLoaded(payload: FlipGravityPersistenceLoadedPayload) {
    // Client-side: apply loaded data to local state
    if (NetworkingService.get().isPlayerContext()) {
      console.log(`[FlipGravity] Client received persistence: highScore=${payload.highScore}, tutorialDone=${payload.tutorialDone}`);
      this.highScore = payload.highScore;
      this.tutorialShown = payload.tutorialDone;
    }
  }

  @subscribe(OnFlipGravityPersistenceSave, { execution: ExecuteOn.Everywhere })
  onPersistenceSave(payload: FlipGravityPersistenceSavePayload) {
    // Server-side: save data to PlayerVariablesService
    if (NetworkingService.get().isServerContext()) {
      this.savePersistentData(payload.highScore, payload.tutorialDone);
    }
  }

  private async savePersistentData(highScore: number, tutorialDone: boolean): Promise<void> {
    // Use cached player entity, or find one from EntityService
    let playerEntity = this.cachedPlayerEntity;
    if (!playerEntity) {
      const players = EntityService.findEntitiesWithComponent(BasePlayerComponent);
      if (players.length > 0) {
        playerEntity = players[0];
      }
    }
    if (!playerEntity) {
      console.error('[FlipGravity] No player entity found for persistence save');
      return;
    }
    try {
      const pvs = PlayerVariablesService.get();
      await pvs.setVariable(playerEntity, 'pvar_fg_highscore', highScore);
      await pvs.setVariable(playerEntity, 'pvar_fg_tutorial_done', tutorialDone ? 1 : 0);
      console.log(`[FlipGravity] Saved persistence: highScore=${highScore}, tutorialDone=${tutorialDone}`);
    } catch (e) {
      console.error('[FlipGravity] Failed to save persistent data:', e);
    }
  }

  @subscribe(OnWorldUpdateEvent, { execution: ExecuteOn.Everywhere })
  onUpdate(payload: OnWorldUpdateEventPayload) {
    const dt = payload.deltaTime;
    if (dt <= 0) return;

    switch (this.state) {
      case 'title':
        this.updateTitleBlink(dt);
        this.updateScroll(dt, 100); // タイトル中は低速で背景スクロール
        break;
      case 'playing':
        this.elapsedTime += dt;
        this.updateDifficulty();
        this.updatePlayer(dt);
        this.updateObstacles(dt);
        this.updateCoins(dt);
        this.updatePowerups(dt);
        this.updateSpawning(dt);
        this.updatePowerupSpawning(dt);
        this.checkCollisions();
        this.updateScore(dt);
        this.updateParticles(dt);
        this.updatePopups(dt);
        this.updateSpeedUpEffect(dt);
        this.updateTutorial(dt);
        this.updateLightning(dt);
        this.updateCooldowns(dt);
        this.updateStarMode(dt);
        this.updateScroll(dt, this.scrollSpeed);
        break;
      case 'dead':
        this.updateDeathDelay(dt);
        this.updatePlayer(dt); // フリップアニメ進行のみ
        this.updateParticles(dt);
        this.updateLightning(dt);
        break;
      case 'gameover':
        this.updateScoreCountUp(dt);
        break;
    }

    // ボタン押下スケール復帰は全 state で稼働させる
    this.updateButtonPress(dt);

    this.syncViewModel();
  }

  // ══════════════════════════════════════════════
  // 入力ハンドラ
  // ══════════════════════════════════════════════

  @subscribe(OnFocusedInteractionInputStartedEvent, { execution: ExecuteOn.Everywhere })
  onTap(payload: OnFocusedInteractionInputEventPayload) {
    const tapX = payload.screenPosition.x * CANVAS_W;
    const tapY = payload.screenPosition.y * CANVAS_H;

    // Reset button check (must be BEFORE god zone so it doesn't count toward god taps)
    if (this.godMode &&
        tapX >= RESET_BTN_X_MIN && tapX <= RESET_BTN_X_MAX &&
        tapY >= RESET_BTN_Y_MIN && tapY <= RESET_BTN_Y_MAX) {
      this.doResetData();
      return;
    }

    const inGodZone = tapX >= GOD_HIT_X_MIN && tapY <= GOD_HIT_Y_MAX;
    if (inGodZone) {
      this.godTapCount++;
      if (this.godTapCount >= GOD_TAP_REQUIRED) {
        this.godMode = true;
        this.godTapCount = 0;
        this.viewModel.GodOp = 1;
        this.viewModel.ResetBtnOp = 1;
      }
    } else {
      this.godTapCount = 0;
    }

    if (this.state === 'title') {
      if (inGodZone) return;
      GameAudio.playButton();
      this.startGame();
      return;
    }

    if (this.state === 'gameover') {
      if (tapX >= GO_BTN_X_MIN && tapX <= GO_BTN_X_MAX) {
        if (tapY >= GO_RETRY_Y_MIN && tapY <= GO_RETRY_Y_MAX) {
          GameAudio.playButton();
          this.startGame();
        } else if (tapY >= GO_TITLE_Y_MIN && tapY <= GO_TITLE_Y_MAX) {
          GameAudio.playButton();
          this.showTitle();
        }
      }
      return;
    }

    if (this.state !== 'playing') return;

    // UI_base パネル外 (ゲームエリア) をタップしたら重力反転
    if (tapY < PANEL_Y) {
      this.doFlip();
      return;
    }

    // ボタン判定 (円形ヒットエリア)
    const rSq = BTN_HIT_RADIUS * BTN_HIT_RADIUS;
    const dDel = (tapX - BTN_DELETE_X) * (tapX - BTN_DELETE_X) +
                 (tapY - BTN_DELETE_Y) * (tapY - BTN_DELETE_Y);
    const dFlip = (tapX - BTN_FLIP_X) * (tapX - BTN_FLIP_X) +
                  (tapY - BTN_FLIP_Y) * (tapY - BTN_FLIP_Y);
    const dJump = (tapX - BTN_JUMP_X) * (tapX - BTN_JUMP_X) +
                  (tapY - BTN_JUMP_Y) * (tapY - BTN_JUMP_Y);

    // 最近傍のボタンを優先
    if (dDel <= rSq && dDel <= dFlip && dDel <= dJump) {
      this.viewModel.DelBtnS = BTN_PRESS_SCALE;
      this.delPressT = BTN_PRESS_DURATION;
      GameAudio.playButton();
      this.doEmergencyDelete();
      this.syncViewModel();
    } else if (dFlip <= rSq && dFlip <= dJump) {
      this.viewModel.FlipBtnS = BTN_PRESS_SCALE;
      this.flipPressT = BTN_PRESS_DURATION;
      GameAudio.playButton();
      this.doFlip();
      this.syncViewModel();
    } else if (dJump <= rSq) {
      this.viewModel.JumpBtnS = BTN_PRESS_SCALE;
      this.jumpPressT = BTN_PRESS_DURATION;
      GameAudio.playButton();
      this.doJump();
      this.syncViewModel();
    }
  }

  // ══════════════════════════════════════════════
  // ステート遷移
  // ══════════════════════════════════════════════

  private showTitle() {
    console.log('[FlipGravity] showTitle called');
    this.state = 'title';
    this.isDead = false;
    this.godMode = false;
    this.godTapCount = 0;

    // Hide loading overlay (one-time, covers the gap between world load and title display)
    this.viewModel.LoadingOp = 0;

    // UI 切替
    this.viewModel.TitleV = 'Visible';
    this.viewModel.GameOverV = 'Collapsed';
    this.viewModel.HudOp = 0;
    this.viewModel.PanelOp = 0;
    this.viewModel.PlayerOp = 0;
    this.viewModel.NewHighOp = 0;
    this.viewModel.SpeedUpOp = 0;
    this.viewModel.SpeedUpShadowOp = 0;
    this.viewModel.TutorialOp = 0;
    this.viewModel.TutorialShadowOp = 0;
    this.tutorialTimer = -1;
    this.viewModel.LtFlashOp = 0;
    this.viewModel.EmCdOp = 0;
    this.viewModel.GodOp = 0;
    this.viewModel.ResetBtnOp = 0;
    this.viewModel.HeartPanelOp = 0;

    // プール全クリア
    for (const o of this.obstacles) o.active = false;
    for (const c of this.coins) c.active = false;
    for (const p of this.particles) p.active = false;
    for (const p of this.popups) p.active = false;
    for (const pu of this.powerups) pu.active = false;

    // ベストスコア表示
    this.viewModel.BestTitle = this.highScore > 0 ? `BEST: ${this.highScore}` : '';

    // BGM: title へクロスフェード
    GameAudio.playTitleBGM();
  }

  private startGame() {
    this.state = 'playing';

    // UI 切替
    this.viewModel.TitleV = 'Collapsed';
    this.viewModel.GameOverV = 'Collapsed';
    this.viewModel.HudOp = 1;
    this.viewModel.PanelOp = 1;
    this.viewModel.PlayerOp = 1;
    this.viewModel.NewHighOp = 0;
    this.viewModel.GodOp = this.godMode ? 1 : 0;
    this.viewModel.ResetBtnOp = this.godMode ? 1 : 0;

    // ゲーム状態リセット
    this.elapsedTime = 0;
    this.currentLevel = -1;
    this.spawnTimer = 0;
    this.score = 0;
    this.distanceTraveled = 0;
    this.coinsCollected = 0;
    this.wasNewHighScore = false;
    this.emergencyCD = 0;
    this.lightningTimer = 0;
    this.speedUpTimer = 0;
    this.deathTimer = 0;

    // 残基システムリセット
    this.lives = INITIAL_LIVES;
    this.invulnTimer = 0;
    this.invulnBlinkTimer = 0;
    this.invulnBlinkOn = true;
    this.viewModel.HeartPanelOp = 1;
    this.updateHeartUI();

    // Star mode reset
    this.starTimer = 0;
    this.starHueTimer = 0;
    this.powerupSpawnTimer = POWERUP_SPAWN_MIN_TIME;
    this.viewModel.StarGlowOp = 0;
    this.viewModel.PlayerStarScale = 1;

    this.resetPlayer();

    // プール全クリア
    for (const o of this.obstacles) o.active = false;
    for (const c of this.coins) c.active = false;
    for (const p of this.particles) p.active = false;
    for (const p of this.popups) p.active = false;
    for (const pu of this.powerups) pu.active = false;

    // 初期難易度設定
    this.updateDifficulty();

    // BGM: playing へクロスフェード
    GameAudio.playPlayBGM();

    // チュートリアル: セッション初回のみ起動
    if (!this.tutorialShown) {
      this.tutorialShown = true;
      this.tutorialTimer = 0;
      // Persist tutorial completion
      EventService.sendGlobally(OnFlipGravityPersistenceSave, {
        highScore: this.highScore,
        tutorialDone: true,
      });
    }
  }

  private resetPlayer() {
    this.playerY = PLAYER_Y_ON_FLOOR;
    this.playerVY = 0;
    this.gravityDir = 1;
    this.isGrounded = true;
    this.isFlipping = false;
    this.isFlipAir = false;
    this.flipTimer = 0;
    this.flipFromAngle = 0;
    this.flipToAngle = 0;
    this.currentAngle = 0;
    this.hasDoubleFlipped = false;
    this.isDead = false;
    this.groundedStepIndex = -1;
    this.viewModel.PlayerColor = '#FF00FFFF';
  }

  // ══════════════════════════════════════════════
  // 残基システム
  // ══════════════════════════════════════════════

  private updateHeartUI(): void {
    const idx = Math.max(0, Math.min(3, this.lives));
    this.viewModel.HeartSrc = HEART_TEX[idx];
  }

  private isInvulnerable(): boolean {
    return this.invulnTimer > 0;
  }

  private takeDamage(): void {
    this.lives = Math.max(0, this.lives - 1);
    this.updateHeartUI();
    if (this.lives <= 0) {
      this.die();
      return;
    }
    GameAudio.playDeath();
    this.invulnTimer = INVULN_DURATION;
    this.invulnBlinkTimer = 0;
    this.invulnBlinkOn = true;
    this.viewModel.PlayerOp = 1;
  }

  private tickInvulnerability(dt: number): void {
    if (this.invulnTimer <= 0) return;
    this.invulnTimer -= dt;
    this.invulnBlinkTimer += dt;
    if (this.invulnBlinkTimer >= BLINK_CYCLE) {
      this.invulnBlinkTimer -= BLINK_CYCLE;
      this.invulnBlinkOn = !this.invulnBlinkOn;
      this.viewModel.PlayerOp = this.invulnBlinkOn ? 1 : BLINK_OPACITY_DIM;
    }
    if (this.invulnTimer <= 0) {
      this.invulnTimer = 0;
      this.invulnBlinkOn = true;
      this.viewModel.PlayerOp = 1;
    }
  }

  private die() {
    if (this.isDead) return;
    this.isDead = true;
    this.state = 'dead';
    this.deathTimer = DEATH_DELAY;
    this.playerVY = 0;

    // 死亡パーティクル
    this.spawnParticles(PLAYER_X, this.playerY, 10, '#FFFF4444');

    // プレイヤー色変更
    this.viewModel.PlayerColor = '#FFFF4444';

    // チュートリアル表示中なら即消去
    this.viewModel.TutorialOp = 0;
    this.viewModel.TutorialShadowOp = 0;
    this.tutorialTimer = -1;

    GameAudio.playDeath();
    // BGM: 死亡演出中は playing BGM を継続（showGameOver でリザルトへフェード）
  }

  private showGameOver() {
    this.state = 'gameover';

    // UI 切替
    this.viewModel.HudOp = 0;
    this.viewModel.PanelOp = 0;
    this.viewModel.GameOverV = 'Visible';
    this.viewModel.EmCdOp = 0;
    this.viewModel.HeartPanelOp = 0;

    // ハイスコア更新
    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.wasNewHighScore = true;
    } else {
      this.wasNewHighScore = false;
    }

    // Persist high score and tutorial completion to server
    EventService.sendGlobally(OnFlipGravityPersistenceSave, {
      highScore: this.highScore,
      tutorialDone: true,
    });

    // スコアカウントアップ初期化
    this.scoreCountupTimer = 0;
    this.scoreCountupStart = 0;
    this.viewModel.NewHighOp = 0;
    this.viewModel.FinalScore = 'SCORE: 0';
    this.viewModel.BestScoreText = `BEST: ${this.highScore}`;

    // BGM: result へクロスフェード
    GameAudio.playResultBGM();
  }

  // ══════════════════════════════════════════════
  // プレイヤー物理 & フリップ / ジャンプ
  // ══════════════════════════════════════════════

  private updatePlayer(dt: number) {
    // 無敵時間のカウントダウン & 点滅制御
    this.tickInvulnerability(dt);

    // フリップアニメ進行
    if (this.isFlipping) {
      this.flipTimer += dt;
      const t = Math.min(1, this.flipTimer / FLIP_DURATION);
      const eased = 1 - (1 - t) * (1 - t); // ease-out quadratic
      // 最短パス補間 (0°⇄180° の往復を想定)
      let delta = this.flipToAngle - this.flipFromAngle;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      this.currentAngle = this.flipFromAngle + delta * eased;
      if (t >= 1) {
        this.isFlipping = false;
        this.currentAngle = this.flipToAngle;
      }
    }

    if (this.isDead) return; // 死亡時は物理停止

    // 重力適用
    this.playerVY += GRAVITY * this.gravityDir * dt;
    if (Math.abs(this.playerVY) > MAX_FALL_SPEED) {
      this.playerVY = Math.sign(this.playerVY) * MAX_FALL_SPEED;
    }

    // 位置更新
    this.playerY += this.playerVY * dt;

    // 床衝突 (重力下向き)
    if (this.playerY >= PLAYER_Y_ON_FLOOR && this.gravityDir === 1) {
      this.playerY = PLAYER_Y_ON_FLOOR;
      this.playerVY = 0;
      if (!this.isGrounded) {
        this.spawnLandingParticles(PLAYER_X, this.playerY + PLAYER_HALF);
        this.isGrounded = true;
        this.isFlipAir = false;
        this.hasDoubleFlipped = false;
      }
    }
    // 天井衝突 (重力上向き)
    else if (this.playerY <= PLAYER_Y_ON_CEIL && this.gravityDir === -1) {
      this.playerY = PLAYER_Y_ON_CEIL;
      this.playerVY = 0;
      if (!this.isGrounded) {
        this.spawnLandingParticles(PLAYER_X, this.playerY - PLAYER_HALF);
        this.isGrounded = true;
        this.isFlipAir = false;
        this.hasDoubleFlipped = false;
      }
    } else {
      // Check if player is still standing on a tracked step platform
      if (this.groundedStepIndex >= 0) {
        const o = this.obstacles[this.groundedStepIndex];
        // Verify step is still active and player horizontally overlaps it
        const horizontalOverlap = o.active && o.type === 'step' &&
          Math.abs(PLAYER_X - o.x) * 2 < PLAYER_HITBOX_SIZE + o.w;
        if (horizontalOverlap) {
          // Snap player to step surface and keep grounded
          if (this.gravityDir === 1) {
            // Gravity down: player stands on top of the step
            const stepTop = o.y - o.h / 2;
            this.playerY = stepTop - PLAYER_HALF;
          } else {
            // Gravity up: player stands on bottom of the step
            const stepBottom = o.y + o.h / 2;
            this.playerY = stepBottom + PLAYER_HALF;
          }
          this.playerVY = 0;
          this.isGrounded = true;
        } else {
          this.groundedStepIndex = -1;
          this.isGrounded = false;
        }
      } else {
        this.isGrounded = false;
      }
    }

    // walk アニメタイマー (接地中のみ進める。空中では最初のフレームでリセット)
    // フレーム間隔は scrollSpeed に反比例 (Lv0 基準で基準値、速度2倍なら半分)
    if (this.isGrounded && !this.isFlipAir) {
      const ratio = this.scrollSpeed > 0 ? SCROLL_SPEEDS[0] / this.scrollSpeed : 1;
      const frameDur = WALK_FRAME_DUR_BASE * ratio;
      this.walkTimer += dt;
      while (this.walkTimer >= frameDur) {
        this.walkTimer -= frameDur;
        this.walkFrameIndex = (this.walkFrameIndex + 1) % PLAYER_WALK_TEX.length;
      }
    } else {
      this.walkTimer = 0;
      this.walkFrameIndex = 0;
    }
  }

  private doFlip() {
    if (this.state !== 'playing' || this.isDead) return;

    if (this.isGrounded) {
      this.gravityDir *= -1;
      this.playerVY = 0;
      this.isGrounded = false;
      this.groundedStepIndex = -1;
      this.syncBirdFlip();
      this.startFlipAnim();
      GameAudio.playFlip();
    } else if (!this.hasDoubleFlipped) {
      this.gravityDir *= -1;
      this.playerVY = 0;
      this.hasDoubleFlipped = true;
      this.groundedStepIndex = -1;
      this.syncBirdFlip();
      this.startFlipAnim();
      GameAudio.playDoubleFlip();
    }
  }

  private syncBirdFlip() {
    const flipped = this.gravityDir === -1;
    for (const o of this.obstacles) {
      if (o.active && o.sprite === 'bird_blue') o.flipY = flipped;
    }
  }

  private startFlipAnim() {
    this.isFlipping = true;
    this.isFlipAir = true;
    this.flipTimer = 0;
    this.flipFromAngle = this.currentAngle;
    this.flipToAngle = this.gravityDir === 1 ? 0 : 180;
  }

  private doJump() {
    if (this.state !== 'playing' || this.isDead) return;
    if (!this.isGrounded) return; // 接地時のみジャンプ可能

    // 重力と逆方向に初速
    this.playerVY = -this.gravityDir * JUMP_VELOCITY;
    this.isGrounded = false;
    this.groundedStepIndex = -1;
    GameAudio.playJump();
  }

  // ══════════════════════════════════════════════
  // 緊急回避 (全オブジェクト削除 + 雷エフェクト)
  // ══════════════════════════════════════════════

  // ══════════════════════════════════════════════════
  // Reset persistent data (god mode only)
  // ══════════════════════════════════════════════════

  private doResetData() {
    console.log('[FlipGravity] doResetData: resetting high score and tutorial');
    this.highScore = 0;
    this.tutorialShown = false;

    // Update title best score display if on title screen
    if (this.state === 'title') {
      this.viewModel.BestTitle = '';
    }

    // Persist the reset to server
    EventService.sendGlobally(OnFlipGravityPersistenceSave, {
      highScore: 0,
      tutorialDone: false,
    });

    // Visual confirmation popup
    this.spawnResetPopup();
  }

  private spawnResetPopup() {
    // Reuse the popup system to show "+RESET" near the button
    let slot = this.popups.find(p => !p.active);
    if (!slot) {
      slot = this.popups[0];
    }
    slot.active = true;
    slot.x = 315;
    slot.y = 140;
    slot.text = 'RESET!';
    slot.life = POPUP_DURATION;
    slot.maxLife = POPUP_DURATION;
  }

  // ══════════════════════════════════════════════════
  // 緊急回避 (全オブジェクト削除 + 雷エフェクト)
  // ══════════════════════════════════════════════════

  private doEmergencyDelete() {
    if (this.state !== 'playing' || this.isDead) return;
    if (this.emergencyCD > 0) return;

    // 全障害物・コイン削除
    for (const o of this.obstacles) o.active = false;
    for (const c of this.coins) c.active = false;

    // 雷フラッシュ開始
    this.lightningTimer = LIGHTNING_DURATION;

    // 即時 VM 反映（次 onUpdate を待たず 1 フレーム早く描画）
    this.viewModel.LtFlashOp = 1;
    for (let i = 0; i < OBSTACLE_SLOTS; i++) {
      this.setObsSlot(i, 0, -200, -200, 0, 0, null, 1, 1);
    }
    for (let i = 0; i < COIN_SLOTS; i++) {
      this.setCnSlot(i, 0, -200, -200);
    }

    // クールダウン開始
    this.emergencyCD = EMERGENCY_COOLDOWN;

    GameAudio.playLightning();
  }

  private updateLightning(dt: number) {
    if (this.lightningTimer <= 0) {
      if (this.viewModel.LtFlashOp !== 0) this.viewModel.LtFlashOp = 0;
      return;
    }
    this.lightningTimer -= dt;
    // 最初は 1.0 で閃光、徐々に 0 へ
    const t = Math.max(0, this.lightningTimer / LIGHTNING_DURATION);
    this.viewModel.LtFlashOp = t;
  }

  private updateCooldowns(dt: number) {
    if (this.emergencyCD > 0) {
      this.emergencyCD -= dt;
      if (this.emergencyCD < 0) this.emergencyCD = 0;
    }
  }

  private updateButtonPress(dt: number) {
    if (this.jumpPressT > 0) {
      this.jumpPressT -= dt;
      if (this.jumpPressT <= 0) {
        this.jumpPressT = 0;
        this.viewModel.JumpBtnS = 1;
      }
    }
    if (this.flipPressT > 0) {
      this.flipPressT -= dt;
      if (this.flipPressT <= 0) {
        this.flipPressT = 0;
        this.viewModel.FlipBtnS = 1;
      }
    }
    if (this.delPressT > 0) {
      this.delPressT -= dt;
      if (this.delPressT <= 0) {
        this.delPressT = 0;
        this.viewModel.DelBtnS = 1;
      }
    }
  }

  // ══════════════════════════════════════════════
  // スクロール & パララックス
  // ══════════════════════════════════════════════

  private updateScroll(dt: number, speed: number) {
    // 背景 (0.5 倍速) — 送り幅は BG_TILE_STEP (= BG_TILE_W - 2px 重ね)
    this.bgOffset -= speed * BG_PARALLAX * dt;
    while (this.bgOffset <= -BG_TILE_STEP) this.bgOffset += BG_TILE_STEP;
    // 地面 (等速)
    this.gndOffset -= speed * dt;
    while (this.gndOffset <= -CANVAS_W) this.gndOffset += CANVAS_W;
  }

  // ══════════════════════════════════════════════
  // 難易度 & スポーン
  // ══════════════════════════════════════════════

  private updateDifficulty() {
    let newLevel = 0;
    for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
      if (this.elapsedTime >= LEVEL_THRESHOLDS[i]) {
        newLevel = i;
        break;
      }
    }
    if (newLevel !== this.currentLevel) {
      const isInit = this.currentLevel === -1;
      this.currentLevel = newLevel;
      this.scrollSpeed = SCROLL_SPEEDS[newLevel];
      if (!isInit && newLevel > 0) {
        // 初期化でない昇格時に SPEED UP! 表示
        this.speedUpTimer = SPEED_UP_DURATION;
        GameAudio.playSpeedup();
      }
    }
  }

  private updateSpawning(dt: number) {
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;
    this.spawnTimer = SPAWN_INTERVALS[this.currentLevel];
    this.spawnPattern();
  }

  private spawnPattern() {
    // 現レベル以下のパターンプール
    const pool = PATTERNS.filter(p => p.level <= this.currentLevel);
    if (pool.length === 0) return;

    // 重み付きランダム抽選
    const totalWeight = pool.reduce((s, p) => s + p.weight, 0);
    let r = Math.random() * totalWeight;
    let chosen = pool[0];
    for (const p of pool) {
      r -= p.weight;
      if (r <= 0) { chosen = p; break; }
    }

    // 障害物展開
    for (const od of chosen.obstacles) {
      const slot = this.obstacles.find(o => !o.active);
      if (!slot) break;
      slot.active = true;
      slot.type = od.type;
      slot.x = SPAWN_X + od.rx;
      slot.y = od.cy;
      slot.baseY = od.cy;
      slot.w = od.w;
      slot.h = od.h;
      slot.moveRange = od.moveRange ?? 0;
      slot.moveSpeed = od.moveSpeed ?? 0;
      slot.moveTimer = 0;

      if (od.type === 'moving') {
        slot.sprite = 'bird_blue';
        slot.flipX = false;
        slot.flipY = this.gravityDir === -1;
      } else if (od.type === 'step') {
        slot.sprite = 'step_obstacle';
        slot.flipX = false;
        slot.flipY = od.cy <= 250; // 天井側は上下反転
      } else if (od.cy <= 250) {
        slot.sprite = 'slime_purple';
        slot.flipX = false;
        slot.flipY = true;
      } else {
        slot.sprite = 'slime_red';
        slot.flipX = false;
        slot.flipY = false;
      }
    }

    // コイン展開
    for (const cd of chosen.coins) {
      const slot = this.coins.find(c => !c.active);
      if (!slot) break;
      slot.active = true;
      slot.x = SPAWN_X + cd.rx;
      slot.y = cd.cy;
    }
  }

  // ══════════════════════════════════════════════
  // 障害物 & コイン更新
  // ══════════════════════════════════════════════

  private updateObstacles(dt: number) {
    for (const o of this.obstacles) {
      if (!o.active) continue;
      o.x -= this.scrollSpeed * dt;
      if (o.type === 'moving') {
        o.moveTimer += dt;
        o.y = o.baseY + Math.sin(o.moveTimer * o.moveSpeed) * o.moveRange;
      }
      if (o.x < DESPAWN_X) o.active = false;
    }
  }

  private updateCoins(dt: number) {
    for (const c of this.coins) {
      if (!c.active) continue;
      c.x -= this.scrollSpeed * dt;
      if (c.x < DESPAWN_X) c.active = false;
    }
  }

  // ══════════════════════════════════════════════
  // 衝突判定
  // ══════════════════════════════════════════════

  private aabbHit(ax: number, ay: number, aw: number, ah: number,
                  bx: number, by: number, bw: number, bh: number): boolean {
    return Math.abs(ax - bx) * 2 < aw + bw &&
           Math.abs(ay - by) * 2 < ah + bh;
  }

  private checkCollisions() {
    if (this.isDead) return;
    const px = PLAYER_X;
    const py = this.playerY;
    const ps = PLAYER_HITBOX_SIZE;

    // 障害物
    for (let i = 0; i < this.obstacles.length; i++) {
      const o = this.obstacles[i];
      if (!o.active) continue;
      if (!this.aabbHit(px, py, ps, ps, o.x, o.y, o.w, o.h)) continue;

      if (o.type === 'step') {
        // Star mode destroys steps on contact
        if (this.starTimer > 0) {
          o.active = false;
          this.spawnParticles(o.x, o.y, 6, '#FFFFD700');
          continue;
        }
        // step: 上下から接触 → 着地 (安全) / 左右から接触 → 死亡
        const dx = px - o.x;
        const dy = py - o.y;
        const overlapX = (ps + o.w) / 2 - Math.abs(dx);
        const overlapY = (ps + o.h) / 2 - Math.abs(dy);
        if (overlapY < overlapX) {
          // 垂直方向の侵入が浅い = 上下からの接触
          if (dy < 0) {
            this.playerY = o.y - o.h / 2 - PLAYER_HALF; // 天面着地
          } else {
            this.playerY = o.y + o.h / 2 + PLAYER_HALF; // 底面着地 (重力反転時)
          }
          this.playerVY = 0;
          if (!this.isGrounded) {
            this.spawnLandingParticles(PLAYER_X, this.playerY + (dy < 0 ? PLAYER_HALF : -PLAYER_HALF));
            this.isGrounded = true;
            this.isFlipAir = false;
            this.hasDoubleFlipped = false;
          }
          this.groundedStepIndex = i;
          continue;
        }
        // 左右接触 → 死亡へ
      }

      // Star mode: destroy any obstacle on contact
      if (this.starTimer > 0) {
        o.active = false;
        this.spawnParticles(o.x, o.y, 6, '#FFFFD700');
        continue;
      }

      if (!this.godMode && !this.isInvulnerable()) {
        this.takeDamage();
        return;
      }
      continue;
    }

    // Power-up collection
    for (const pu of this.powerups) {
      if (!pu.active) continue;
      if (this.aabbHit(px, py, ps, ps, pu.x, pu.y, POWERUP_HITBOX_SIZE, POWERUP_HITBOX_SIZE)) {
        pu.active = false;
        this.activateStarMode();
      }
    }

    // コイン
    for (const c of this.coins) {
      if (!c.active) continue;
      if (this.aabbHit(px, py, ps, ps, c.x, c.y, COIN_HITBOX_SIZE, COIN_HITBOX_SIZE)) {
        c.active = false;
        this.coinsCollected++;
        this.spawnCoinParticles(c.x, c.y);
        this.spawnCoinPopup(c.x, c.y);
        GameAudio.playCoin();
      }
    }
  }

  // ══════════════════════════════════════════════════
  // Star Power-Up System
  // ══════════════════════════════════════════════════

  private updatePowerups(dt: number) {
    for (const pu of this.powerups) {
      if (!pu.active) continue;
      pu.x -= this.scrollSpeed * dt;
      if (pu.x < DESPAWN_X) pu.active = false;
    }
  }

  private updatePowerupSpawning(dt: number) {
    this.powerupSpawnTimer -= dt;
    if (this.powerupSpawnTimer > 0) return;
    this.powerupSpawnTimer = POWERUP_SPAWN_INTERVAL;

    // Find an available slot
    const slot = this.powerups.find(pu => !pu.active);
    if (!slot) return;

    // Spawn at random Y within the corridor
    const minY = CEILING_Y + 60;
    const maxY = FLOOR_Y - 60;
    slot.active = true;
    slot.x = SPAWN_X;
    slot.y = minY + Math.random() * (maxY - minY);
    console.log(`[FlipGravity] Power-up spawned at y=${Math.round(slot.y)}`);
  }

  private activateStarMode() {
    console.log('[FlipGravity] Star mode activated!');
    this.starTimer = STAR_DURATION;
    this.starHueTimer = 0;

    // Clear all obstacles (like emergency delete but no cooldown trigger)
    for (const o of this.obstacles) {
      if (o.active) {
        this.spawnParticles(o.x, o.y, 4, '#FFFFD700');
        o.active = false;
      }
    }

    // Lightning flash for dramatic effect
    this.lightningTimer = LIGHTNING_DURATION;
    this.viewModel.LtFlashOp = 1;

    // Play powerup sound (use lightning as fallback)
    GameAudio.playPowerup();

    // Show popup
    let slot = this.popups.find(p => !p.active);
    if (!slot) slot = this.popups[0];
    slot.active = true;
    slot.x = PLAYER_X + 40;
    slot.y = this.playerY - 40;
    slot.text = 'STAR!';
    slot.life = POPUP_DURATION;
    slot.maxLife = POPUP_DURATION;
  }

  private updateStarMode(dt: number) {
    if (this.starTimer <= 0) return;
    this.starTimer -= dt;
    this.starHueTimer += dt * STAR_RAINBOW_SPEED;

    // Rainbow color cycling (HSL hue rotation)
    const hue = (this.starHueTimer % 1.0) * 360;
    const color = this.hslToHex(hue, 100, 50);
    this.viewModel.PlayerColor = color;
    this.viewModel.StarGlowColor = color;
    this.viewModel.StarGlowOp = 0.6 + 0.3 * Math.sin(this.starHueTimer * Math.PI * 4);
    this.viewModel.PlayerStarScale = STAR_PLAYER_SCALE;

    if (this.starTimer <= 0) {
      // Deactivate star mode
      this.starTimer = 0;
      this.viewModel.PlayerColor = '#FF00FFFF';
      this.viewModel.StarGlowOp = 0;
      this.viewModel.PlayerStarScale = 1;
      console.log('[FlipGravity] Star mode ended');
    }
  }

  /** Convert HSL (h:0-360, s:0-100, l:0-100) to #AARRGGBB hex string */
  private hslToHex(h: number, s: number, l: number): string {
    const sn = s / 100;
    const ln = l / 100;
    const c = (1 - Math.abs(2 * ln - 1)) * sn;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = ln - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60)      { r = c; g = x; b = 0; }
    else if (h < 120) { r = x; g = c; b = 0; }
    else if (h < 180) { r = 0; g = c; b = x; }
    else if (h < 240) { r = 0; g = x; b = c; }
    else if (h < 300) { r = x; g = 0; b = c; }
    else              { r = c; g = 0; b = x; }
    const ri = Math.round((r + m) * 255);
    const gi = Math.round((g + m) * 255);
    const bi = Math.round((b + m) * 255);
    const toHex = (v: number) => v.toString(16).padStart(2, '0').toUpperCase();
    return `#FF${toHex(ri)}${toHex(gi)}${toHex(bi)}`;
  }

  // ══════════════════════════════════════════════
  // スコア
  // ══════════════════════════════════════════════

  private updateScore(dt: number) {
    this.distanceTraveled += this.scrollSpeed * dt;
    this.score = Math.floor(this.distanceTraveled) * DISTANCE_SCORE_MULT + this.coinsCollected * COIN_SCORE;
  }

  // ══════════════════════════════════════════════
  // パーティクル
  // ══════════════════════════════════════════════

  private spawnParticles(x: number, y: number, count: number, color: string) {
    // プール順序を保持するため sort しない。空きスロットのみ使用。
    // プール不足時は最小 life のスロットを in-place で上書き。
    let remaining = count;
    for (const p of this.particles) {
      if (remaining <= 0) break;
      if (p.active) continue;
      this.initParticle(p, x, y, color);
      remaining--;
    }
    while (remaining > 0) {
      // 最小 life のスロットを探す
      let minIdx = -1;
      let minLife = Infinity;
      for (let i = 0; i < this.particles.length; i++) {
        if (this.particles[i].life < minLife) {
          minLife = this.particles[i].life;
          minIdx = i;
        }
      }
      if (minIdx === -1) break;
      this.initParticle(this.particles[minIdx], x, y, color);
      remaining--;
    }
  }

  private initParticle(p: Particle, x: number, y: number, color: string) {
    p.active = true;
    p.x = x;
    p.y = y;
    const angle = Math.random() * Math.PI * 2;
    const speed = 80 + Math.random() * 120;
    p.vx = Math.cos(angle) * speed;
    p.vy = Math.sin(angle) * speed;
    p.life = 0.5 + Math.random() * 0.3;
    p.maxLife = p.life;
    p.color = color;
  }

  private spawnLandingParticles(x: number, y: number) {
    this.spawnParticles(x, y, 5, '#FF88FFFF');
  }

  private spawnCoinParticles(x: number, y: number) {
    this.spawnParticles(x, y, 4, '#FFFFD700');
  }

  private updateParticles(dt: number) {
    // dt ベースの指数減速 (60 FPS で 0.95/frame 相当: 0.05^dt ≈ 0.95 at dt=1/60)
    const damping = Math.pow(0.05, dt);
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= damping;
      p.vy *= damping;
    }
  }

  // ══════════════════════════════════════════════
  // スコアポップアップ
  // ══════════════════════════════════════════════

  private spawnCoinPopup(x: number, y: number) {
    let slot = this.popups.find(p => !p.active);
    if (!slot) {
      // 最古を再利用
      slot = this.popups[0];
    }
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.text = '+100';
    slot.life = POPUP_DURATION;
    slot.maxLife = POPUP_DURATION;
  }

  private updatePopups(dt: number) {
    for (const p of this.popups) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.y -= POPUP_RISE_SPEED * dt;
      // スクロール追従 (障害物と同様)
      p.x -= this.scrollSpeed * dt;
    }
  }

  // ══════════════════════════════════════════════
  // SPEED UP! アニメーション
  // ══════════════════════════════════════════════

  private updateSpeedUpEffect(dt: number) {
    if (this.speedUpTimer <= 0) {
      if (this.viewModel.SpeedUpOp !== 0) {
        this.viewModel.SpeedUpOp = 0;
        this.viewModel.SpeedUpShadowOp = 0;
      }
      return;
    }
    this.speedUpTimer -= dt;
    const t = SPEED_UP_DURATION - this.speedUpTimer; // 経過時間 (0→1.5)

    // Phase 1 (0-0.3s): fade in (ease-out)
    // Phase 2 (0.3-1.0s): hold
    // Phase 3 (1.0-1.5s): fade out
    let op = 1;
    if (t < 0.3) {
      const p = t / 0.3;
      op = 1 - (1 - p) * (1 - p);
    } else if (t > 1.0) {
      op = Math.max(0, 1 - (t - 1.0) / 0.5);
    }
    this.viewModel.SpeedUpOp = op;
    this.viewModel.SpeedUpShadowOp = op;
  }

  // ══════════════════════════════════════════════
  // Tutorial overlay (first-session FLIP hint)
  // ══════════════════════════════════════════════

  private updateTutorial(dt: number) {
    if (this.tutorialTimer < 0) return;
    this.tutorialTimer += dt;
    const t = this.tutorialTimer;
    const MAX_OP = 0.7;
    let op = 0;
    if (t < 2.0) {
      op = 0;
    } else if (t < 2.3) {
      const p = (t - 2.0) / 0.3;
      op = MAX_OP * (1 - (1 - p) * (1 - p));
    } else if (t < 4.8) {
      // 点滅: 0.5秒周期で MAX_OP * 0.5 ～ MAX_OP の範囲を sin 補間
      const pulse = 0.5 + 0.5 * Math.sin((t - 2.3) * Math.PI * 2 / 0.5);
      op = MAX_OP * (0.5 + 0.5 * pulse);
    } else if (t < 5.3) {
      op = MAX_OP * Math.max(0, 1 - (t - 4.8) / 0.5);
    } else {
      op = 0;
      this.tutorialTimer = -1;
    }
    this.viewModel.TutorialOp = op;
    this.viewModel.TutorialShadowOp = op;
  }

  // ══════════════════════════════════════════════
  // タイトル点滅
  // ══════════════════════════════════════════════

  private updateTitleBlink(dt: number) {
    this.blinkTimer += dt;
    const wave = 0.5 + 0.5 * Math.sin(this.blinkTimer * Math.PI * 2 / 1.2);
    const dimShape = Math.pow(wave, 6);
    this.viewModel.TapOp = 1 - 0.7 * dimShape;
  }

  // ══════════════════════════════════════════════
  // 死亡遅延 & GameOver カウントアップ
  // ══════════════════════════════════════════════

  private updateDeathDelay(dt: number) {
    this.deathTimer -= dt;
    // 死亡中はワールドを停止して衝突感を演出する
    if (this.deathTimer <= 0) {
      this.showGameOver();
    }
  }

  private updateScoreCountUp(dt: number) {
    this.scoreCountupTimer += dt;
    const dur = 1.5;
    const t = Math.min(1, this.scoreCountupTimer / dur);
    const eased = 1 - (1 - t) * (1 - t); // ease-out quadratic
    const displayed = Math.floor(this.scoreCountupStart + (this.score - this.scoreCountupStart) * eased);
    this.viewModel.FinalScore = `SCORE: ${displayed}`;
    if (t >= 1 && this.wasNewHighScore && this.viewModel.NewHighOp === 0) {
      this.viewModel.NewHighOp = 1;
    }
  }

  // ══════════════════════════════════════════════
  // ViewModel 同期
  // ══════════════════════════════════════════════

  private syncViewModel() {
    // Player
    this.viewModel.PlayerTop = Math.round(this.playerY);
    this.viewModel.PlayerAngle = this.currentAngle;
    // 180° 回転で発生する左右反転を ScaleX=-1 で打ち消し、ScaleY(-1) 相当にする
    // (gravityDir と連動してフリップ押下の瞬間に snap — 回転アニメで視覚的に馴染ませる)
    this.viewModel.PlayerScaleX = this.gravityDir === 1 ? 1 : -1;
    // 接地 & 走行中 (playing state) は player_walk_1〜12 を循環、空中フリップ中は AIR、それ以外は静止 player_1
    const isWalking = this.state === 'playing' && this.isGrounded && !this.isFlipAir;
    if (this.isFlipAir) {
      this.viewModel.PlayerSrc = TEX_PLAYER_AIR;
    } else if (isWalking) {
      this.viewModel.PlayerSrc = PLAYER_WALK_TEX[this.walkFrameIndex];
    } else {
      this.viewModel.PlayerSrc = TEX_PLAYER;
    }

    // Background parallax
    this.viewModel.Bg0L = this.bgOffset;
    this.viewModel.Bg1L = this.bgOffset + BG_TILE_STEP;
    this.viewModel.Gnd0L = Math.round(this.gndOffset);
    this.viewModel.Gnd1L = Math.round(this.gndOffset + CANVAS_W);

    // Score (playing state only)
    if (this.state === 'playing' || this.state === 'dead') {
      const newText = `SCORE: ${this.score}`;
      if (this.viewModel.ScoreText !== newText) {
        this.viewModel.ScoreText = newText;
      }
    }

    // Emergency cooldown overlay
    if (this.state === 'playing' && this.emergencyCD > 0) {
      if (this.viewModel.EmCdOp !== 1) this.viewModel.EmCdOp = 1;
      const newTx = Math.ceil(this.emergencyCD).toString();
      if (this.viewModel.EmCdTx !== newTx) this.viewModel.EmCdTx = newTx;
    } else {
      if (this.viewModel.EmCdOp !== 0) {
        this.viewModel.EmCdOp = 0;
        this.viewModel.EmCdTx = '';
      }
    }

    // Obstacles x16
    for (let i = 0; i < OBSTACLE_SLOTS; i++) {
      const o = this.obstacles[i];
      if (o.active) {
        this.setObsSlot(i, 1, Math.round(o.x - o.w / 2), Math.round(o.y - o.h / 2), o.w, o.h,
          OBSTACLE_TEX[o.sprite], o.flipX ? -1 : 1, o.flipY ? -1 : 1);
      } else {
        // keep Src unchanged so the ImageBrush binding stays valid; hide via Opacity
        this.setObsSlot(i, 0, -200, -200, 0, 0, null, 1, 1);
      }
    }

    // Coins x8
    for (let i = 0; i < COIN_SLOTS; i++) {
      const c = this.coins[i];
      if (c.active) {
        this.setCnSlot(i, 1, Math.round(c.x), Math.round(c.y));
      } else {
        this.setCnSlot(i, 0, -200, -200);
      }
    }

    // Particles x12
    for (let i = 0; i < PARTICLE_SLOTS; i++) {
      const p = this.particles[i];
      if (p.active) {
        const op = Math.max(0, p.life / p.maxLife);
        this.setPtSlot(i, op, Math.round(p.x), Math.round(p.y), p.color);
      } else {
        this.setPtSlot(i, 0, -100, -100, '#FFFFFFFF');
      }
    }

    // Popups x3
    for (let i = 0; i < POPUP_SLOTS; i++) {
      const p = this.popups[i];
      if (p.active) {
        const op = Math.max(0, p.life / p.maxLife);
        this.setPopSlot(i, op, Math.round(p.x), Math.round(p.y), p.text);
      } else {
        this.setPopSlot(i, 0, -100, -100, '');
      }
    }

    // Power-ups x2
    for (let i = 0; i < POWERUP_SLOTS; i++) {
      const pu = this.powerups[i];
      if (pu.active) {
        this.setPwSlot(i, 1, Math.round(pu.x - POWERUP_SIZE / 2), Math.round(pu.y - POWERUP_SIZE / 2));
      } else {
        this.setPwSlot(i, 0, -200, -200);
      }
    }
  }

  private setObsSlot(i: number, op: number, left: number, top: number, w: number, h: number,
                     src: Maybe<TextureAsset>, sx: number, sy: number) {
    const vm = this.viewModel as any;
    const nn = i < 10 ? '0' + i : '' + i;
    vm[`Obs${nn}Op`] = op;
    vm[`Obs${nn}L`] = left;
    vm[`Obs${nn}T`] = top;
    vm[`Obs${nn}W`] = w;
    vm[`Obs${nn}H`] = h;
    if (src !== null) vm[`Obs${nn}Src`] = src;
    vm[`Obs${nn}Sx`] = sx;
    vm[`Obs${nn}Sy`] = sy;
  }

  private setCnSlot(i: number, op: number, left: number, top: number) {
    const vm = this.viewModel as any;
    const nn = i < 10 ? '0' + i : '' + i;
    vm[`Cn${nn}Op`] = op;
    vm[`Cn${nn}L`] = left;
    vm[`Cn${nn}T`] = top;
  }

  private setPtSlot(i: number, op: number, left: number, top: number, color: string) {
    const vm = this.viewModel as any;
    const nn = i < 10 ? '0' + i : '' + i;
    vm[`Pt${nn}Op`] = op;
    vm[`Pt${nn}L`] = left;
    vm[`Pt${nn}T`] = top;
    vm[`Pt${nn}Color`] = color;
  }

  private setPopSlot(i: number, op: number, left: number, top: number, text: string) {
    const vm = this.viewModel as any;
    const nn = i < 10 ? '0' + i : '' + i;
    vm[`Pop${nn}Op`] = op;
    vm[`Pop${nn}L`] = left;
    vm[`Pop${nn}T`] = top;
    vm[`Pop${nn}Tx`] = text;
  }

  private setPwSlot(i: number, op: number, left: number, top: number) {
    const vm = this.viewModel as any;
    const nn = i < 10 ? '0' + i : '' + i;
    vm[`Pw${nn}Op`] = op;
    vm[`Pw${nn}L`] = left;
    vm[`Pw${nn}T`] = top;
  }

}
