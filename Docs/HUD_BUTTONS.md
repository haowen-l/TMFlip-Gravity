# FlipGravity - HUD ボタン規約 (正本)

新アビリティボタンの位置・サイズ・スタイルを **完全に固定する正本ドキュメント**。
Meta AI / クリエイターが新アビリティを追加するときは **必ず本ドキュメントに従う** こと。
Docs / Scripts AI-NOTE / Assistant スキル / ゴールデン成果プロンプトのすべては本ファイルを参照する。

---

## 🔴 絶対ルール (FORBIDDEN / REQUIRED)

新ボタン実装時に **絶対に守る** ルール：

1. **HUD ボタンは最大 4 つまで**。5 個目以降は追加不可。
   - 4 つすべて埋まっている状態で新アビリティ追加を依頼された場合は、**ユーザーに「どの既存ボタンを置き換えますか？」と必ず確認** すること。
2. **スロット番号は右から 1, 2, 3, 4**。一番右が Slot 1 = flip (最重要)、一番左が Slot 4 (空き枠)。
3. **空きスロットは右から埋める**。新アビリティは「最も右にある空きスロット」に追加する。Meta AI 経由・手動を問わず本ルールに従う。
4. **背景は `<ImageBrush Source="..."/>` のみ**。以下は禁止：
   - ❌ `SolidColorBrush` / `Background="#FF4488FF"` のような単色背景
   - ❌ `<TextBlock Text="MAGNET"/>` のようなラベルテキスト
   - ❌ サイズ・座標のアドリブ (本ドキュメントの表以外の値)
5. **`flip` スロット (Slot 1, Canvas.Left=279, 96×96) は交換・縮小不可**。新アビリティで上書きしてはいけない。
6. **必ず Constants / XAML / TypeScript の 3 ファイルを同期** して編集する。1 つでも漏れると silent failure。

---

## スロット定義表 (HEAD 実態に基づく確定座標)

スロット番号は **右から 1, 2, 3, 4**。

| Slot # | 位置 | デフォルト機能 | アセット | Canvas.Left | Canvas.Top | W×H | 中心(X,Y) | 交換可否 |
|--------|------|----------------|---------------------------|-------------|------------|-------|-----------|----------|
| 1      | 一番右 | フリップ (flip)| `flip_button2.png`        | 279         | 52         | 96×96 | (327, 635) | **不可** ❌ |
| 2      | 右中 | ジャンプ (jump)| `jump_button.png`         | 191         | 64         | 72×72 | (227, 635) | **可** ✅ |
| 3      | 左中 | 緊急回避 (del) | `delete_obstacle.png`     | 103         | 64         | 72×72 | (139, 635) | **可** ✅ |
| 4      | 一番左 | (空き / 拡張)  | (未定義 / 新アビリティ用) | 15          | 64         | 72×72 | (51, 635)  | **可** ✅ |

中心 Y はすべて 635 (パネル Y=535 + パネル内 Top=100) で水平整列。
gap=16, margin=15 の等間隔配置 (15 + 72 + 16 + 72 + 16 + 72 + 16 + 96 + 15 = 390)。

### ⚠️ アビリティボタンのサイズ固定

Slot 2 / 3 / 4 (アビリティスロット) は **72×72 固定**。
個別にサイズを変えると等間隔配置が崩れ、隣のボタンと衝突する。
Slot 1 (flip) のみ 96×96 で、サイズ・座標は **絶対固定**。

---

## 新アビリティ追加の決定木

```
新アビリティを追加したい
    ↓
現在の HUD ボタン数を数える (デフォルト = 3: flip/jump/del)
    ↓
┌──────────────┬──────────────────────────────────┐
│ 3 つ以下      │ 4 つ既に埋まっている              │
│ ↓             │ ↓                                 │
│ 最も右の空き  │ ユーザーに「どの既存ボタンを    │
│ スロットへ追加│ 置き換えますか？」を必ず確認     │
│              │ (del / jump のみ交換可、flip 不可)│
└──────────────┴──────────────────────────────────┘
```

**スロット選択優先度** (右から空きを埋める):

1. **Slot 4 (Canvas.Left=15, 72×72)** ← 第一選択。現在唯一の空きスロット。
2. **Slot 3 (del) を置き換え** ← Slot 4 が埋まっている場合 (緊急回避を別アビリティに差し替え)
3. **Slot 2 (jump) を置き換え** ← jump 不要なゲームコンセプトの場合のみ
4. **Slot 1 (flip)** ← **禁止** (一番右の必須スロット)

---

## 必要なアセット

- **ファイルパス**: `images/{ability_name}_button.png`
  - 例: `images/magnet_button.png` / `images/slowmo_button.png`
- **解像度**: スロットサイズに合わせる
  - Slot 2 / 3 / 4 (アビリティ) 用: 72×72 (アスペクト 1:1 で透明枠込み)
  - Slot 1 (flip) 用: 96×96 (アスペクト 1:1 で透明枠込み)
- **形式**: 透明 PNG。
  - 装飾なし (アイコンが内側 84% 矩形に収まる) → `Stretch="UniformToFill"` + `Viewbox="0.08,0.08,0.84,0.84"` で表示拡大可
  - 上下/左右に装飾突起あり (例: 円形枠から伸びる飾り) → `Stretch="Uniform"` のみ (Viewbox crop 禁止、見切れ防止)
- **デザイン**: 既存 `delete_obstacle.png` / `jump_button.png` / `flip_button2.png` のトンマナに合わせる (丸枠ボタン風)

---

## 3 ファイル同期テンプレート (コピペ用)

### (1) `Scripts/FlipGravityConstants.ts`

```ts
// ══════════════════════ {Ability} ══════════════════════
// AI-NOTE: 新アビリティの定数。クールダウン秒や持続時間など。
export const {ABILITY}_COOLDOWN = 20.0;  // クールダウン秒
export const {ABILITY}_DURATION = 5.0;   // 効果持続秒

// ボタンヒットゾーン (Slot 4: Canvas.Left=15, Canvas.Top=64, 72×72) ← 右から空きを埋める原則で Slot 4 が第一選択
export const BTN_{ABILITY}_X = 51;   // center = 15 + 72/2
export const BTN_{ABILITY}_Y = 635;  // center = panel Y(535) + Canvas.Top(64) + 72/2
```

### (2) `Scripts/FlipGravity.xaml` (Slot 4 = Canvas.Left=15 の場合)

```xml
<!-- {Ability} button (Slot 4, 72×72, center x=51)
     Docs/HUD_BUTTONS.md スロット表に従う。
     必ず ImageBrush ベースで実装すること。TextBlock ラベルは禁止。
     PNG 上下に装飾が伸びるアセットなら Viewbox crop を外し Stretch="Uniform" のみにする。 -->
<Border Width="72" Height="72" Canvas.Left="15" Canvas.Top="64"
        RenderTransformOrigin="0.5,0.5">
  <Border.RenderTransform>
    <TransformGroup>
      <ScaleTransform ScaleX="{Binding Path={Ability}BtnS, FallbackValue=1}"
                      ScaleY="{Binding Path={Ability}BtnS, FallbackValue=1}"/>
    </TransformGroup>
  </Border.RenderTransform>
  <Border.Background>
    <ImageBrush ImageSource="/Root;component/images/{ability}_button.png" Stretch="Uniform"/>
  </Border.Background>
</Border>

<!-- {Ability} cooldown overlay -->
<Border Width="72" Height="72" Canvas.Left="15" Canvas.Top="64"
        Background="#CC000000" CornerRadius="36"
        Opacity="{Binding Path={Ability}CdOp, FallbackValue=0}">
  <TextBlock Text="{Binding Path={Ability}CdTx, FallbackValue=''}" Foreground="#FFFFFFFF"
             FontSize="24" FontWeight="Bold"
             HorizontalAlignment="Center" VerticalAlignment="Center"/>
</Border>
```

> **注**: クールダウンオーバーレイ内の TextBlock は **クールダウン残り秒数表示専用** であり、ボタンラベルではないため許可される。ボタンの **本体** に TextBlock を入れることは禁止。

### (3) `Scripts/FlipGravity.ts`

```ts
// プロパティ
private {ability}Active: boolean = false;
private {ability}Timer: number = 0;
private {ability}CD: number = 0;

// 発火メソッド
private activate{Ability}() {
  if (this.state !== 'playing' || this.isDead) return;
  if (this.{ability}CD > 0) return;
  this.{ability}Active = true;
  this.{ability}Timer = {ABILITY}_DURATION;
  this.{ability}CD = {ABILITY}_COOLDOWN;
  GameAudio.playButton();
}

// updateCooldowns に追加
if (this.{ability}CD > 0) {
  this.{ability}CD -= dt;
  if (this.{ability}CD < 0) this.{ability}CD = 0;
}

// 入力ハンドラ (OnFocusedInteractionInputStartedEvent) のヒットゾーン分岐に追加
if (hitInButton(x, y, BTN_{ABILITY}_X, BTN_{ABILITY}_Y)) {
  this.activate{Ability}();
}

// ViewModel バインディングに追加
// - {Ability}BtnS (ScaleTransform)
// - {Ability}CdOp (cooldown overlay opacity)
// - {Ability}CdTx (cooldown text)
```

---

## 自己チェックリスト (実装後に必ず確認)

- [ ] HUD ボタン数が 4 つ以下
- [ ] 追加ボタンの背景が **ImageBrush** (SolidColorBrush でない)
- [ ] 追加ボタン本体に **TextBlock ラベルがない** (CD オーバーレイの秒数表示は OK)
- [ ] Slot 1 (Canvas.Left=279, flip, 96×96) が変更されていない
- [ ] アビリティスロット (2/3/4) が 72×72 固定で、Canvas.Left = 191 / 103 / 15 と一致
- [ ] 新アビリティを最も右の空きスロットに追加した (空き Slot がスキップされていない)
- [ ] 全ボタンの中心 Y=635 で水平整列している
- [ ] PNG 上下に装飾突起がある場合 Viewbox crop を外している (Stretch="Uniform" のみ)
- [ ] `images/{ability}_button.png` が存在する (または生成タスクとして指示済み)
- [ ] Constants / XAML / TypeScript の 3 ファイルすべてに変更が入っている

---

## 関連ファイル

- スロット定数定義: [Scripts/FlipGravityConstants.ts](../Scripts/FlipGravityConstants.ts)
- HUD レイアウト: [Scripts/FlipGravity.xaml](../Scripts/FlipGravity.xaml)
- ロジック雛形 (緊急回避): [Scripts/FlipGravity.ts](../Scripts/FlipGravity.ts) の `doEmergencyDelete()`
- アセット規格: [Docs/ART_DIRECTION.md](ART_DIRECTION.md) のボタン UI セクション
- スキル: [Assistant/skills/customizing-abilities/customizing-abilities.md](../Assistant/skills/customizing-abilities/customizing-abilities.md)
- プロジェクト概要: [Docs/PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)
