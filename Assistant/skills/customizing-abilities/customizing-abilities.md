---
name: customizing-abilities
description: FlipGravity の緊急回避 (雷削除) を調整、または Shield/Slowmo/Magnet 等の新しい使用可能アビリティを追加する。「緊急回避のクールダウンを短く」「シールド機能を追加」「マグネット効果を作って」といったリクエストに対応。
include: as_needed
agents: [scripting]
---

# customizing-abilities

クリエイターが緊急回避の調整や新アビリティ追加をリクエストしたときに参照するスキル。

> ⚠️ **新ボタン追加前に必読**: HUD ボタンの位置・サイズ・スタイルは [Docs/HUD_BUTTONS.md](../../../Docs/HUD_BUTTONS.md) を **正本** とすること。本スキルのコード例はそこに従う。

## 🔴 HUD ボタンの絶対ルール (最優先)

新アビリティボタンを追加する前に **必ず守る** こと：

1. **HUD は最大 4 スロット**。5 個目以降の追加は **禁止**。
   - 4 つすべて埋まっている場合は **ユーザーに「どの既存ボタンを置き換えますか？」を必ず確認**。
2. **`flip` スロット (Canvas.Left=278) は交換不可**。
3. **背景は `<ImageBrush Source="..."/>` のみ**。`SolidColorBrush` (単色) や `<TextBlock>` ラベルは **禁止**。
4. 詳細スロット表は [Docs/HUD_BUTTONS.md](../../../Docs/HUD_BUTTONS.md) を参照。

## 既存アビリティの調整 (Constants のみ)

「クールダウンを短く」「雷の演出を長く」などの調整は `Scripts/FlipGravityConstants.ts` の 2 定数で完結:

```ts
export const EMERGENCY_COOLDOWN = 12.0; // クールダウン秒 (範囲: 2〜30)
export const LIGHTNING_DURATION = 0.5;  // 雷フラッシュ表示秒 (範囲: 0.2〜2.0)
```

## 新アビリティ追加 (3 ファイル同期)

緊急回避 (`doEmergencyDelete`) を雛形にして同じパターンで増やす。例として Shield (5 秒間ダメージ無効、クールダウン 20 秒) を **Slot 2 (Canvas.Left=95, 88×88)** に追加する手順:

### 0. スロット割り当てを先に決定

[Docs/HUD_BUTTONS.md](../../../Docs/HUD_BUTTONS.md) のスロット表を見て、どこに置くか決める。デフォルトは **Slot 2 (Canvas.Left=95, 88×88)**。
**Slot 2 と Slot 1 (del) は物理的に重なる** ため、Slot 2 を使う場合は (A) del 自体を置き換えるか (B) del を撤去して Shield のみにする — のいずれか。

### 1. Constants (`Scripts/FlipGravityConstants.ts`)

```ts
// ══════════════════════ Shield ══════════════════════
export const SHIELD_DURATION = 5.0;
export const SHIELD_COOLDOWN = 20.0;

// ボタンヒットゾーン (Slot 2: Canvas.Left=95, Width=88 の中心)
// 詳細: Docs/HUD_BUTTONS.md スロット表参照
export const BTN_SHIELD_X = 139;  // center = 95 + 88/2
export const BTN_SHIELD_Y = 100;  // center = 56 + 88/2
```

### 2. ロジック (`Scripts/FlipGravity.ts`)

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

### 3. XAML (`Scripts/FlipGravity.xaml`) — **画像アセット方式必須**

緊急回避ボタン (`Canvas.Left=14`) と同じパターンを **Slot 2 の座標 (Canvas.Left=95)** に置く。**背景は ImageBrush のみ、TextBlock ラベル禁止**。

```xml
<!-- Shield button (Slot 2, Canvas.Left=95, center x=139)
     Docs/HUD_BUTTONS.md スロット表に従う。
     必ず ImageBrush ベースで実装すること。TextBlock ラベルは禁止。 -->
<Border Width="88" Height="88" Canvas.Left="95" Canvas.Top="56"
        RenderTransformOrigin="0.5,0.5">
  <Border.RenderTransform>
    <TransformGroup>
      <ScaleTransform ScaleX="{Binding Path=SldBtnS, FallbackValue=1}"
                      ScaleY="{Binding Path=SldBtnS, FallbackValue=1}"/>
    </TransformGroup>
  </Border.RenderTransform>
  <Border.Background>
    <ImageBrush ImageSource="/Root;component/images/shield_button.png" Stretch="UniformToFill"
                Viewbox="0.08,0.08,0.84,0.84" ViewboxUnits="RelativeToBoundingBox"/>
  </Border.Background>
</Border>

<!-- Shield cooldown overlay (CD 秒数表示専用の TextBlock は OK) -->
<Border Width="88" Height="88" Canvas.Left="95" Canvas.Top="56"
        Background="#CC000000" CornerRadius="44"
        Opacity="{Binding Path=SldCdOp, FallbackValue=0}">
  <TextBlock Text="{Binding Path=SldCdTx, FallbackValue=''}" Foreground="#FFFFFFFF"
             FontSize="28" FontWeight="Bold"
             HorizontalAlignment="Center" VerticalAlignment="Center"/>
</Border>
```

> **重要**: クールダウンオーバーレイ内の `TextBlock` は **CD 残り秒数表示** のためであり、ボタンラベルではないため許可される。ボタン **本体** に `Text="SHIELD"` のような文字列ラベルを入れるのは禁止。背景に単色 (`Background="#FF4488FF"` など) を使うのも禁止。アイコンは必ず `images/shield_button.png` のような画像 PNG を用意して `ImageBrush` で読み込む。

### 4. アセット

`images/shield_button.png` を新規追加する (88×88 透明 PNG、内側 84% 矩形にアイコン)。生成手順は [Docs/ART_DIRECTION.md](../../../Docs/ART_DIRECTION.md) のボタン UI セクションを参照。

### 5. ViewModel と入力ハンドラ

- ViewModel に `SldBtnS` / `SldCdOp` / `SldCdTx` を追加
- 入力ハンドラ (`OnFocusedInteractionInputStartedEvent`) のヒットゾーン分岐に `BTN_SHIELD_X` / `BTN_SHIELD_Y` を追加して `activateShield()` を発火
- shieldActive 中はプレイヤーに青グロー演出を出すなら ViewModel に `PlayerGlowOp` 等を追加

### 6. 自己チェックリスト (実装後に必ず確認)

- [ ] HUD ボタン数が 4 つ以下
- [ ] 追加ボタンの背景が **ImageBrush** (`SolidColorBrush` でない)
- [ ] 追加ボタン本体に **TextBlock ラベルがない** (CD オーバーレイの秒数表示は OK)
- [ ] Slot 4 (Canvas.Left=278, flip) が変更されていない
- [ ] `Canvas.Left` / `Top` / `W×H` が [Docs/HUD_BUTTONS.md](../../../Docs/HUD_BUTTONS.md) スロット表と一致
- [ ] `images/{ability}_button.png` が存在する (または生成タスク済み)
- [ ] Constants / XAML / TypeScript の 3 ファイルすべてに変更が入っている

## 関連

- **HUD ボタン規約 (正本)**: [Docs/HUD_BUTTONS.md](../../../Docs/HUD_BUTTONS.md)
- `Scripts/FlipGravity.ts` の `doEmergencyDelete()` 直上に同じ手順が AI-NOTE で書かれている
- `Scripts/FlipGravity.xaml` の Emergency delete button コメントに対称コピー手順あり
- アセット規格: [Docs/ART_DIRECTION.md](../../../Docs/ART_DIRECTION.md) のボタン UI セクション
