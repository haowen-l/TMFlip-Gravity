# Design: Audio System + Missing Gimmicks

@see "./requirements.md"

## 1. 実装方針

### アーキテクチャ

```
[WhackAMoleController]  ──calls──>  [GameAudio static API]
     (CustomUI Entity)                       |
                                    [WhackAMoleAudioManager]
                                     (Audio Parent Entity)
                                             |
                              ┌──────────────┼──────────────┐
                           [BGM]         [SE_Hit]       [SE_Combo] ...
                        (child entities, each with SoundComponent)
```

- **WhackAMoleAudioManager**: `@component()` クラス。Audio 親エンティティにアタッチ。
  子エンティティを名前で自動発見し、SoundComponent を取得・保持。
- **GameAudio**: 静的 API オブジェクト (`GameAudio.playHit()` 等)。
  WhackAMoleController から呼び出す。
- **パターン**: CosmicCollision 方式 (シングルトン + 子エンティティ名前発見)

### データフロー

```mermaid
sequenceDiagram
    participant WC as WhackAMoleController
    participant GA as GameAudio
    participant AM as AudioManager (singleton)
    participant SC as SoundComponent

    WC->>GA: GameAudio.playHit()
    GA->>AM: getInstance().playHitSound()
    AM->>SC: comp.play()
```

## 2. 使用する API リファレンス

| クラス/メソッド | 用途 | ドキュメント |
|---|---|---|
| `SoundComponent` | 音声再生コンポーネント | api-reference/classes/Audio.md |
| `SoundComponent.play(info?)` | 再生開始 (SoundPlayInfo でフェードイン指定可) | 同上 |
| `SoundComponent.stop(fadeOut?)` | 停止 (フェードアウト秒数指定可) | 同上 |
| `SoundComponent.playVolume` | 音量 0.0-1.0 | 同上 |
| `SoundComponent.loop` | ループ再生 | 同上 |
| `SoundComponent.minMaxPitch` | ピッチ範囲 (Vec2) | 同上 |
| `SoundComponent.soundEmitterType` | NonSpatial=2D / Spatial=3D | 同上 |
| `AudioEmitterType.NonSpatial` | 2D headlocked (全音声でこれを使用) | 同上 |
| `SoundPlayInfo` | play() のオプション (fadeInDuration) | 同上 |
| `Entity.getChildren()` | 子エンティティ一覧取得 | api-reference/classes/Entity.md |
| `Vec2` | ピッチ範囲指定用 | api-reference/classes/Vec2.md |

## 3. ファイル構成

### 新規作成

| ファイル | 説明 |
|---|---|
| `scripts/AudioManager.ts` | オーディオマネージャ + 静的API |
| `audio/bgm.wav` | BGM (browser_whack_a_mole からコピー) |
| `audio/appear.wav` ... `audio/scoreUp.wav` | SE 14種 (コピー) |
| `Docs/AudioList.md` | オーディオ一覧ドキュメント |

### 変更

| ファイル | 変更内容 |
|---|---|
| `scripts/WhackAMole.ts` | ギミック追加 + GameAudio 呼び出し |
| `scripts/WhackAMole.xaml` | カウントダウンUI追加 |
| `scripts/WhackAMoleConstants.ts` | オーディオ関連定数追加 |

## 4. AudioManager.ts 設計

```typescript
// scripts/AudioManager.ts
import { component, Component, SoundComponent, subscribe,
         OnEntityStartEvent, ExecuteOn, AudioEmitterType,
         SoundPlayInfo, Vec2, type Maybe } from 'meta/worlds';

class WhackAMoleAudioManager {
  private static instance: WhackAMoleAudioManager | null = null;
  private initialized = false;

  // SE components
  private bgmComp: Maybe<SoundComponent> = null;
  private appearComp: Maybe<SoundComponent> = null;
  private hitComp: Maybe<SoundComponent> = null;
  private bombComp: Maybe<SoundComponent> = null;     // 宝箱MISS
  private bonusHitComp: Maybe<SoundComponent> = null;  // 宝箱ヒット(報酬あり)
  private missComp: Maybe<SoundComponent> = null;
  private comboComp: Maybe<SoundComponent> = null;
  private feverComp: Maybe<SoundComponent> = null;
  private countdownComp: Maybe<SoundComponent> = null;
  private countdownGoComp: Maybe<SoundComponent> = null;
  private warningComp: Maybe<SoundComponent> = null;
  private clearComp: Maybe<SoundComponent> = null;
  private gameoverComp: Maybe<SoundComponent> = null;
  private buttonComp: Maybe<SoundComponent> = null;
  private scoreUpComp: Maybe<SoundComponent> = null;

  private constructor() {}
  static getInstance(): WhackAMoleAudioManager { ... }

  // 子エンティティ名前マッチングで自動発見
  initialize(children: Entity[]): void {
    for (const child of children) {
      const comp = child.getComponent(SoundComponent);
      if (!comp) continue;
      const name = child.name.toLowerCase();
      // "bgm" → bgmComp, "hit" → hitComp, etc.
    }
  }

  // --- 再生メソッド ---
  playBGM(): void          // loop=true, NonSpatial
  stopBGM(): void
  setBGMPitch(pitch: number): void  // フィーバー用 1.0→1.2

  playAppear(): void
  playHit(): void
  playBomb(): void         // 宝箱MISS
  playBonusHit(): void     // 宝箱報酬あり
  playMiss(): void
  playCombo(comboCount: number): void  // ピッチ: 1.0+(combo-3)*0.05, max 2.0
  playFever(): void
  playCountdown(): void
  playCountdownGo(): void
  playWarning(): void
  playClear(): void
  playButton(): void
  playScoreUp(pitch: number): void  // ピッチ: 0.8→1.5

  // --- ヘルパー ---
  private playSfx(comp: Maybe<SoundComponent>, volume?: number, pitch?: number): void
}

// 静的API
export const GameAudio = {
  playBGM: () => WhackAMoleAudioManager.getInstance().playBGM(),
  stopBGM: () => WhackAMoleAudioManager.getInstance().stopBGM(),
  setBGMPitch: (p: number) => WhackAMoleAudioManager.getInstance().setBGMPitch(p),
  playAppear: () => WhackAMoleAudioManager.getInstance().playAppear(),
  playHit: () => WhackAMoleAudioManager.getInstance().playHit(),
  // ... 全メソッド
};

// エンティティ発見用コンポーネント
@component()
export class WhackAMoleAudioComponent extends Component {
  @subscribe(OnEntityStartEvent, { execution: ExecuteOn.Everywhere })
  onStart() {
    const mgr = WhackAMoleAudioManager.getInstance();
    mgr.initialize(this.entity.getChildren());
  }
}
```

### 子エンティティ名前マッチングルール

| 子エンティティ名 (部分一致) | 割り当て |
|---|---|
| "bgm" | bgmComp |
| "appear" | appearComp |
| "hit" (かつ "bonus"を含まない) | hitComp |
| "bomb" | bombComp |
| "bonus" | bonusHitComp |
| "miss" | missComp |
| "combo" | comboComp |
| "fever" | feverComp |
| "countdown" (かつ "go"を含まない) | countdownComp |
| "countdowngo" または "countdown_go" | countdownGoComp |
| "warning" | warningComp |
| "clear" | clearComp |
| "gameover" | gameoverComp |
| "button" | buttonComp |
| "scoreup" または "score_up" | scoreUpComp |

## 5. WhackAMole.ts ギミック変更

### 5.1 ゲーム状態の拡張

```
現在: Title → Playing → GameOver → (repeat)
変更: Title → Countdown → Playing → GameOver → ScoreCountUp → (repeat)
```

新しいフィールド:
```typescript
// カウントダウン
private isCountingDown = false;
private countdownTimer = 0;
private countdownStep = 0;  // 3, 2, 1, 0(=GO)

// フィーバー
private isFever = false;

// 警告
private warningPlayed = false;

// スコアカウントアップ
private isScoreCountingUp = false;
private displayScore = 0;
private finalScore = 0;
private scoreUpTimer = 0;
```

ViewModel 追加:
```typescript
@property() CountdownText: string = '';
@property() CountdownOp: number = 0;
```

### 5.2 カウントダウン

startGame() の変更:
- タイトルタップ → `startCountdown()` を呼ぶ (startGameの代わりに)
- `startCountdown()`: isCounting=true, countdownTimer=1.0, countdownStep=3
- onUpdate 内: countdownTimer をカウントダウンし、1秒ごとにstep進行
  - step 3,2,1: CountdownText="3"/"2"/"1", GameAudio.playCountdown()
  - step 0: CountdownText="GO!", GameAudio.playCountdownGo()
  - step 0 から 0.5秒後: startGame() 実行

### 5.3 ミス検知

updateMoles() 内:
- `slot.upTimer <= 0` で `slot.isUp = false` にする際 (非ヒットで引っ込む時)
- `GameAudio.playMiss()` を呼ぶ

### 5.4 フィーバーモード

hitMole() / hitChest() 内:
- comboCount >= 10 かつ !isFever → isFever=true, GameAudio.playFever(), GameAudio.setBGMPitch(1.2)
- comboCount リセット時 → isFever=false, GameAudio.setBGMPitch(1.0)
- フィーバー中はコンボ減衰タイマーを 3.0s に延長

### 5.5 残り時間警告

updateAdGameEffects() 内:
- timeRemaining <= 10 かつ !warningPlayed → GameAudio.playWarning(), warningPlayed=true

### 5.6 スコアカウントアップ

gameOver() の変更:
- isScoreCountingUp=true, displayScore=0, finalScore=score*100
- onUpdate 内: displayScore を段階的に増加
  - 増分: finalScore / 2.0秒 * dt
  - scoreUp SE: GameAudio.playScoreUp(lerp(0.8, 1.5, displayScore/finalScore))
  - displayScore >= finalScore → 完了, GameAudio.playClear()

### 5.7 各箇所のオーディオ呼び出し

| タイミング | 呼び出し |
|---|---|
| カウントダウン 3/2/1 | GameAudio.playCountdown() |
| カウントダウン GO | GameAudio.playCountdownGo() |
| ゲーム開始 | GameAudio.playBGM() |
| モグラ出現 | GameAudio.playAppear() |
| 通常モグラヒット | GameAudio.playHit() |
| 宝箱ヒット(報酬あり) | GameAudio.playBonusHit() |
| 宝箱ヒット(MISS/0pt) | GameAudio.playBomb() |
| モグラ逃げ(ミス) | GameAudio.playMiss() |
| コンボ3+ | GameAudio.playCombo(comboCount) |
| フィーバー突入 | GameAudio.playFever() + setBGMPitch(1.2) |
| フィーバー解除 | setBGMPitch(1.0) |
| 残り10秒 | GameAudio.playWarning() |
| スコアカウントアップ中 | GameAudio.playScoreUp(pitch) |
| カウントアップ完了 | GameAudio.playClear() + stopBGM() |
| タイトル/結果画面タップ | GameAudio.playButton() |

## 6. XAML 変更

### カウントダウン表示

ゲームオーバー画面の直後 (最前面) に追加:

```xml
<!-- カウントダウン表示 -->
<Canvas Width="390" Height="844" Opacity="{Binding CountdownOp}">
  <Grid Canvas.Left="0" Canvas.Top="300" Width="390" Height="200">
    <Grid>
      <TextBlock Text="{Binding CountdownText}" Foreground="#FF000000" FontSize="120"
                 FontWeight="Bold" HorizontalAlignment="Center" VerticalAlignment="Center"
                 Margin="4,4,0,0" />
      <TextBlock Text="{Binding CountdownText}" Foreground="#FFFFFFFF" FontSize="120"
                 FontWeight="Bold" HorizontalAlignment="Center" VerticalAlignment="Center" />
    </Grid>
  </Grid>
</Canvas>
```

## 7. エディタでのセットアップ手順 (ユーザー向け)

1. `audio/` ディレクトリにwavファイルを配置 → .assetmeta 自動生成
2. シーンに空エンティティ "Audio" を作成
3. "Audio" エンティティに `WhackAMoleAudioComponent` スクリプトをアタッチ
4. "Audio" の子として各音用のエンティティを作成:
   - "BGM" (SoundComponent: bgm.wav, loop=true, autoStart=false, volume=0.1)
   - "Appear" (SoundComponent: appear.wav, volume=0.2)
   - "Hit" (SoundComponent: hit.wav, volume=0.3)
   - "Bomb" (SoundComponent: bomb.wav, volume=0.3)
   - "BonusHit" (SoundComponent: bonusHit.wav, volume=0.3)
   - "Miss" (SoundComponent: miss.wav, volume=0.2)
   - "Combo" (SoundComponent: combo.wav, volume=0.3)
   - "Fever" (SoundComponent: fever.wav, volume=0.4)
   - "Countdown" (SoundComponent: countdown.wav, volume=0.4)
   - "CountdownGo" (SoundComponent: countdownGo.wav, volume=0.5)
   - "Warning" (SoundComponent: warning.wav, volume=0.3)
   - "Clear" (SoundComponent: clear.wav, volume=0.4)
   - "GameOver" (SoundComponent: gameover.wav, volume=0.3)
   - "Button" (SoundComponent: button.wav, volume=0.2)
   - "ScoreUp" (SoundComponent: scoreUp.wav, volume=0.2)
