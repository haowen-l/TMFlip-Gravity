---
name: customizing-abilities
description: FlipGravity の緊急回避 (雷削除) を調整、または Shield/Slowmo/Magnet 等の新しい使用可能アビリティを追加する。「緊急回避のクールダウンを短く」「シールド機能を追加」「マグネット効果を作って」といったリクエストに対応。
include: as_needed
agents: [scripting]
---

# customizing-abilities

クリエイターが緊急回避の調整や新アビリティ追加をリクエストしたときに参照するスキル。

## 既存アビリティの調整 (Constants のみ)

「クールダウンを短く」「雷の演出を長く」などの調整は `Scripts/FlipGravityConstants.ts` の 2 定数で完結:

```ts
export const EMERGENCY_COOLDOWN = 12.0; // クールダウン秒 (範囲: 2〜30)
export const LIGHTNING_DURATION = 0.5;  // 雷フラッシュ表示秒 (範囲: 0.2〜2.0)
```

## 新アビリティ追加 (3 ファイル同期)

緊急回避 (`doEmergencyDelete`) を雛形にして同じパターンで増やす。例として Shield (5 秒間ダメージ無効、クールダウン 20 秒) の追加手順:

### 1. Constants

`Scripts/FlipGravityConstants.ts` に追加:

```ts
// ══════════════════════ Shield ══════════════════════
export const SHIELD_DURATION = 5.0;
export const SHIELD_COOLDOWN = 20.0;

// 新ボタン用ヒットゾーン (例: 右下空きスロット)
export const BTN_SHIELD_X = 320;
export const BTN_SHIELD_Y = 635;
```

### 2. ロジック (Scripts/FlipGravity.ts)

```ts
// プロパティ
private shieldActive: boolean = false;
private shieldTimer: number = 0;
private shieldCD: number = 0;

// メソッド (doEmergencyDelete の構造そのまま)
private activateShield() {
  if (this.state !== 'playing' || this.isDead) return;
  if (this.shieldCD > 0) return;
  this.shieldActive = true;
  this.shieldTimer = SHIELD_DURATION;
  this.shieldCD = SHIELD_COOLDOWN;
  GameAudio.playButton();
}

// updateCooldowns に追加
if (this.shieldCD > 0) {
  this.shieldCD -= dt;
  if (this.shieldCD < 0) this.shieldCD = 0;
}

// updateShield (onUpdate に追加)
private updateShield(dt: number) {
  if (this.shieldTimer <= 0) {
    this.shieldActive = false;
    return;
  }
  this.shieldTimer -= dt;
}

// handleObstacleHit の最初に
if (this.shieldActive) return; // ダメージスキップ
```

### 3. XAML (Scripts/FlipGravity.xaml)

緊急回避ボタン (line 529 付近, Canvas.Left=14) を対称コピー:

```xml
<!-- Shield button (Canvas.Left=288 で右下空きスロット) -->
<Border Width="88" Height="88" Canvas.Left="288" Canvas.Top="56"
        RenderTransformOrigin="0.5,0.5">
  <Border.RenderTransform>
    <TransformGroup>
      <ScaleTransform ScaleX="{Binding Path=SldBtnS, FallbackValue=1}"
                      ScaleY="{Binding Path=SldBtnS, FallbackValue=1}"/>
    </TransformGroup>
  </Border.RenderTransform>
  <Border.Background>
    <ImageBrush ImageSource="/Root;component/images/shield_icon.png" Stretch="UniformToFill"
                Viewbox="0.08,0.08,0.84,0.84" ViewboxUnits="RelativeToBoundingBox"/>
  </Border.Background>
</Border>
<!-- Shield cooldown overlay -->
<Border Width="88" Height="88" Canvas.Left="288" Canvas.Top="56"
        Background="#CC000000" CornerRadius="44"
        Opacity="{Binding Path=SldCdOp, FallbackValue=0}">
  <TextBlock Text="{Binding Path=SldCdTx, FallbackValue=''}" Foreground="#FFFFFFFF"
             FontSize="28" FontWeight="Bold"
             HorizontalAlignment="Center" VerticalAlignment="Center"/>
</Border>
```

### 4. ViewModel と入力ハンドラ

- ViewModel に `SldBtnS` / `SldCdOp` / `SldCdTx` を追加
- 入力ハンドラ (`OnFocusedInteractionInputStartedEvent`) のヒットゾーン分岐に `BTN_SHIELD_X` / `BTN_SHIELD_Y` を追加して `activateShield()` を発火
- shieldActive 中はプレイヤーに青グロー演出を出すなら ViewModel に `PlayerGlowOp` 等を追加

## 関連

- `Scripts/FlipGravity.ts` の `doEmergencyDelete()` 直上に同じ手順が AI-NOTE で書かれている
- `Scripts/FlipGravity.xaml` の Emergency delete button コメントに対称コピー手順あり
