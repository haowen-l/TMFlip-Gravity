---
name: customizing-abilities
description: FlipGravity の緊急回避 (雷削除) を調整、または Magnet/Slowmo 等の新しい使用可能アビリティを追加する。「緊急回避のクールダウンを短く」「マグネット効果を作って」「スローモーション機能を追加」といったリクエストに対応。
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
2. **スロット番号は右から 1, 2, 3, 4**。`Slot 1 = flip` (一番右、Canvas.Left=279, 96×96) は **交換・縮小不可**。
3. **空きスロットは右から埋める**。新アビリティは「最も右にある空きスロット」に追加する。現状の配置 (flip / jump / del / 空き) では Slot 4 (Canvas.Left=15) が空きなので、新アビリティはそこに入る。Meta AI 経由でも本ルールに従う。
4. **アビリティスロット (2/3/4) は 72×72 固定**。サイズや座標を勝手に変えると等間隔配置が崩れて隣のボタンと衝突する。
5. **背景は `<ImageBrush Source="..."/>` のみ**。`SolidColorBrush` (単色) や `<TextBlock>` ラベルは **禁止**。
6. 詳細スロット表は [Docs/HUD_BUTTONS.md](../../../Docs/HUD_BUTTONS.md) を参照。

## 既存アビリティの調整 (Constants のみ)

「クールダウンを短く」「雷の演出を長く」などの調整は `Scripts/FlipGravityConstants.ts` の 2 定数で完結:

```ts
export const EMERGENCY_COOLDOWN = 12.0; // クールダウン秒 (範囲: 2〜30)
export const LIGHTNING_DURATION = 0.5;  // 雷フラッシュ表示秒 (範囲: 0.2〜2.0)
```

## 新アビリティ追加 (3 ファイル同期)

緊急回避 (`doEmergencyDelete`) を雛形にして同じパターンで増やす。例として Magnet (5 秒間コインを引き寄せる、クールダウン 20 秒) を **Slot 4 (一番左の空きスロット, Canvas.Left=15, 72×72)** に追加する手順:

### 0. スロット割り当てを先に決定

[Docs/HUD_BUTTONS.md](../../../Docs/HUD_BUTTONS.md) のスロット表を見て、どこに置くか決める。空きスロットを右から探していき、**最初に見つかった空きスロット** (現状 Slot 4 = Canvas.Left=15) に追加する。
アビリティスロット (2/3/4) は **72×72 固定**、勝手にサイズを変えると隣のボタンと衝突する。

### 1. Constants (`Scripts/FlipGravityConstants.ts`)

```ts
// ══════════════════════ Magnet ══════════════════════
export const MAGNET_DURATION = 5.0;
export const MAGNET_COOLDOWN = 20.0;

// ボタンヒットゾーン (Slot 4: Canvas.Left=15, Canvas.Top=64, 72×72)
// 詳細: Docs/HUD_BUTTONS.md スロット表参照
export const BTN_MAGNET_X = 51;   // center = 15 + 72/2
export const BTN_MAGNET_Y = 635;  // center = panel Y(535) + Canvas.Top(64) + 72/2
```

### 2. ロジック (`Scripts/FlipGravity.ts`)

```ts
// プロパティ
private magnetActive: boolean = false;
private magnetTimer: number = 0;
private magnetCD: number = 0;

// メソッド (doEmergencyDelete の構造そのまま)
private activateMagnet() {
  if (this.state !== 'playing' || this.isDead) return;
  if (this.magnetCD > 0) return;
  this.magnetActive = true;
  this.magnetTimer = MAGNET_DURATION;
  this.magnetCD = MAGNET_COOLDOWN;
  GameAudio.playButton();
}

// updateCooldowns に追加
if (this.magnetCD > 0) {
  this.magnetCD -= dt;
  if (this.magnetCD < 0) this.magnetCD = 0;
}

// updateMagnet (onUpdate に追加)
private updateMagnet(dt: number) {
  if (this.magnetTimer <= 0) {
    this.magnetActive = false;
    return;
  }
  this.magnetTimer -= dt;
  // magnetActive 中はコインをプレイヤーに引き寄せる処理を追加 (updateCoins 内で参照)
}
```

### 3. XAML (`Scripts/FlipGravity.xaml`) — **画像アセット方式必須**

緊急回避ボタン (`Canvas.Left=103, 72×72`) と同じパターンを **Slot 4 の座標 (Canvas.Left=15)** に置く。**背景は ImageBrush のみ、TextBlock ラベル禁止**。

```xml
<!-- Magnet button (Slot 4, 72×72, center x=51)
     Docs/HUD_BUTTONS.md スロット表に従う。
     必ず ImageBrush ベースで実装すること。TextBlock ラベルは禁止。
     PNG 上下に装飾突起があるアセットは Viewbox crop を外し Stretch="Uniform" のみで描画する。 -->
<Border Width="72" Height="72" Canvas.Left="15" Canvas.Top="64"
        RenderTransformOrigin="0.5,0.5">
  <Border.RenderTransform>
    <TransformGroup>
      <ScaleTransform ScaleX="{Binding Path=MagBtnS, FallbackValue=1}"
                      ScaleY="{Binding Path=MagBtnS, FallbackValue=1}"/>
    </TransformGroup>
  </Border.RenderTransform>
  <Border.Background>
    <ImageBrush ImageSource="/Root;component/images/magnet_button.png" Stretch="Uniform"/>
  </Border.Background>
</Border>

<!-- Magnet cooldown overlay (CD 秒数表示専用の TextBlock は OK) -->
<Border Width="72" Height="72" Canvas.Left="15" Canvas.Top="64"
        Background="#CC000000" CornerRadius="36"
        Opacity="{Binding Path=MagCdOp, FallbackValue=0}">
  <TextBlock Text="{Binding Path=MagCdTx, FallbackValue=''}" Foreground="#FFFFFFFF"
             FontSize="24" FontWeight="Bold"
             HorizontalAlignment="Center" VerticalAlignment="Center"/>
</Border>
```

> **重要**: クールダウンオーバーレイ内の `TextBlock` は **CD 残り秒数表示** のためであり、ボタンラベルではないため許可される。ボタン **本体** に `Text="MAGNET"` のような文字列ラベルを入れるのは禁止。背景に単色 (`Background="#FF4488FF"` など) を使うのも禁止。アイコンは必ず `images/magnet_button.png` のような画像 PNG を用意して `ImageBrush` で読み込む。

### 4. アセット

`images/magnet_button.png` を新規追加する (72×72 以上の正方形 PNG、装飾を含む全体が見える透明枠付き)。生成手順は [Docs/ART_DIRECTION.md](../../../Docs/ART_DIRECTION.md) のボタン UI セクションを参照。

### 5. ViewModel と入力ハンドラ

- ViewModel に `MagBtnS` / `MagCdOp` / `MagCdTx` を追加
- 入力ハンドラ (`OnFocusedInteractionInputStartedEvent`) のヒットゾーン分岐に `BTN_MAGNET_X` / `BTN_MAGNET_Y` を追加して `activateMagnet()` を発火
- magnetActive 中の視覚演出 (プレイヤーに磁力リング等) が必要なら ViewModel に `PlayerGlowOp` 等を追加

### 6. 自己チェックリスト (実装後に必ず確認)

- [ ] HUD ボタン数が 4 つ以下
- [ ] 追加ボタンの背景が **ImageBrush** (`SolidColorBrush` でない)
- [ ] 追加ボタン本体に **TextBlock ラベルがない** (CD オーバーレイの秒数表示は OK)
- [ ] Slot 1 (Canvas.Left=279, flip, 96×96) が変更されていない
- [ ] アビリティスロット (2/3/4) が 72×72 固定、Canvas.Left = 191 / 103 / 15
- [ ] 新アビリティを最も右の空きスロットに追加した (空き Slot がスキップされていない)
- [ ] 全ボタン中心 Y=635 で水平整列
- [ ] PNG 上下に装飾突起がある場合 Viewbox crop なし (Stretch="Uniform" のみ)
- [ ] `images/{ability}_button.png` が存在する (または生成タスク済み)
- [ ] Constants / XAML / TypeScript の 3 ファイルすべてに変更が入っている

## 関連

- **HUD ボタン規約 (正本)**: [Docs/HUD_BUTTONS.md](../../../Docs/HUD_BUTTONS.md)
- `Scripts/FlipGravity.ts` の `doEmergencyDelete()` 直上に同じ手順が AI-NOTE で書かれている
- `Scripts/FlipGravity.xaml` の Emergency delete button コメントに対称コピー手順あり
- アセット規格: [Docs/ART_DIRECTION.md](../../../Docs/ART_DIRECTION.md) のボタン UI セクション
