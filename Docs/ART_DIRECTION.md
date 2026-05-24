# FlipGravity - Art Direction

横スクロールエンドレスランナーの全画像アセットと用途・差替ルールをまとめた関連表。
リミックス時にどのアセットを差し替えると何が変わるか、どこまで変更してよいかを 1 ファイルで把握するための priming 用 Docs。

---

## 🔴 画像差替の必須プロトコル (Background_2 / base2_floor / base2_ceiling 共通)

**`images/Background_2.png` / `images/base2_floor.png` / `images/base2_ceiling.png` を再生成・差し替え・テーマ変更するときは、必ず [Assistant/skills/bg-aspect-fit/bg-aspect-fit.md](../Assistant/skills/bg-aspect-fit/bg-aspect-fit.md) のパイプラインに従うこと。**

### ❌ 禁止パターン (アスペクト比崩壊・継ぎ目露出を招く)

```
generate_image_bulk(...)  ← attachments なし単体使用は禁止
→ copy_local_file
→ BG_TILE_W = 844 ← 決め打ち変更
```

### ✅ 必須パイプライン (bg-aspect-fit が定義)

1. `generate_gameplan_image_bulk` — `attachments` に **既存画像のフルパス** を渡し、アスペクト比継承
2. `make_image_tileable` — 横スクロール継ぎ目をシームレス化
3. `get_image_tile_score` — スコア ≥ 0.9 を満たすまで反復 (最大 3 回)
4. `understand_image` — 生成画像の実ピクセル寸法を取得
5. `BG_TILE_W = 844 × width / height` で計算 → Constants.ts と XAML 同期

詳細は [bg-aspect-fit スキル](../Assistant/skills/bg-aspect-fit/bg-aspect-fit.md)。プロンプトテンプレート・トラブルシューティング・サイズ早見表を収録。

---

## 背景 (Background, parallax 0.5x)

| アセット | 解像度 / アスペクト | 用途 | 差替時の同期先 |
|---|---|---|---|
| `images/Background_2.png` | 3136×1280 (横長) | プレイ中の背景 (タイル化して横スクロール) | `Scripts/FlipGravityConstants.ts:BG_TILE_W` を `844 * 画像幅 / 画像高さ` で再計算 / `Scripts/FlipGravity.xaml` の Background_2 Border.Width を同じ値に |
| `images/Background.png` | (legacy) | 旧背景。現状未使用だが残置 | — |

**差替ルール**:
- **画像生成は必ず上記「画像差替の必須プロトコル」(bg-aspect-fit) に従う**
- 必ず横長の単一画像 1 枚を用意 (タイル境界が見えてもよい絵柄なら継ぎ目処理は楽)
- 透過は不要 (Stretch="Fill" で全面塗りつぶし)
- 縦方向のパララックスは意図的に未実装 (プレイテストで motion sickness 報告あり)

---

## 床・天井フレーム (Ground frame)

| アセット | 解像度 | 用途 | 配置 |
|---|---|---|---|
| `images/base2_ceiling.png` | 585×304 | 天井スライス (不透明) | Canvas.Top=-110, Height=210, AlignmentY="Bottom" で下端を Y=100 に固定 |
| `images/base2_floor.png` | 585×486 | 床スライス (不透明) | Canvas.Top=500, Height=324, AlignmentY="Top" で上端を Y=500 に固定 |
| `images/base2.png` | (legacy) | 旧地面 | — |

**差替ルール**:
- アスペクト比が変わったら Border の Height と Canvas.Top を再計算
- ceiling は「画像下端 = プレイ境界 Y=100」、floor は「画像上端 = プレイ境界 Y=500」になるよう AlignmentY を維持

---

## プレイヤースプライト

| アセット | 解像度 / 用途 |
|---|---|
| `images/player_1.png` | 接地時 (中立ポーズ) |
| `images/player_air_1.png` | 空中ポーズ |
| `images/player_walk_1.png`〜`player_walk_12.png` | 走行アニメ 12 フレーム |
| `images/walk_1.png`〜`walk_6.png` | (legacy) 旧 6 フレーム走行アニメ |

**差替ルール**:
- 進行方向は **右向き** (キャラが画面右を向いて走る)。新しいキャラを生成するときは進行方向を必ず指定する
- 透過 PNG (背景透明) が必須。一枚絵 (枠付き、背景塗りつぶし) は NG
- `PLAYER_SIZE = 72` を変える場合は XAML のプレイヤー Border (Width/Height/Margin/RotateTransform) を手動同期

---

## 障害物・コイン

| アセット | 解像度 / 用途 |
|---|---|
| `images/step_obstacle_0.png` | step タイプ (天井/床から突き出るプラットフォーム) |
| `images/coin.png` | コイン (回収) |
| `images/slime_red_0.png` / `slime_purple_0.png` | moving タイプの素材候補 |
| `images/bird_blue_0.png` | moving タイプの素材候補 |
| `images/delete_obstacle.png` | 緊急回避ボタン (UI) |

**差替ルール**:
- spike タイプは現状 Rectangle (赤) で描画。スプライト化する場合は `Scripts/FlipGravity.xaml` の各 `Obs00Src..Obs15Src` バインドで対応 (現状はランタイム可変なので画像差替で多様化できる)
- 透過 PNG 必須

---

## ハート UI (Lives)

| アセット | 用途 |
|---|---|
| `images/heart_0.png` | 残機 0 (空) |
| `images/heart_1.png` | 残機 1 |
| `images/heart_2.png` | 残機 2 |
| `images/heart_3.png` | 残機 3 (満タン) |

**差替ルール**:
- 4 段階のみ。`INITIAL_LIVES` を 4 以上にする場合は `heart_4.png` 以上を新規追加し、`Scripts/FlipGravity.ts:HEART_TEX` と `updateHeartUI()` の clamp 上限 (現状 3) を引き上げる必要あり
- PNG サイズ 256×212 / 不透明 BBox 238×103 / 上 57px・下 52px の透明パディング前提でレイアウト計算済み (`HEART_PANEL_*` 定数)

---

## ボタン UI (Control panel)

| アセット | 用途 |
|---|---|
| `images/UI_base2.png` | コントロールパネル背景 (高さ 200) |
| `images/delete_obstacle.png` | 緊急回避ボタン (Slot 1, 88×88) |
| `images/jump_button.png` | ジャンプボタン (Slot 3, 96×96) |
| `images/flip_button2.png` | フリップボタン (Slot 4, 96×96) |
| `images/{ability}_button.png` | (新アビリティ追加時) 88×88 または 96×96 透明 PNG |

### 🔴 HUD ボタンの絶対ルール (新アビリティ追加時必読)

新ボタン実装時に **絶対に守る** こと：

1. **HUD は最大 4 スロット**。5 個目以降の追加は禁止。
   - 4 つすべて埋まっている場合は **ユーザーに「どの既存ボタンを置き換えますか？」を必ず確認** すること。
2. **スロット番号は右から 1, 2, 3, 4**。Slot 1 = flip (一番右、Canvas.Left=279, 96×96) は **交換・縮小不可**。新アビリティで上書きしてはいけない。
3. **空きスロットは右から埋める**。新アビリティは「最も右にある空きスロット」に追加する (現状 Slot 4 = Canvas.Left=15)。Meta AI 経由でも本ルールに従う。
4. **背景は `<ImageBrush Source="..."/>` のみ**。以下は **禁止**：
   - ❌ `SolidColorBrush` / `Background="#FF4488FF"` のような単色背景
   - ❌ `<TextBlock Text="MAGNET"/>` のようなラベルテキスト
   - ❌ 本表以外のサイズ・座標
4. **必ず Constants / XAML / TypeScript の 3 ファイルを同期** して編集する。1 つでも漏れると silent failure。

### スロット定義表 (HEAD 実態に基づく確定座標)

スロット番号は **右から 1, 2, 3, 4**。

| Slot # | 位置 | デフォルト機能 | アセット | Canvas.Left | Canvas.Top | W×H | 交換可否 |
|--------|------|----------------|---------------------------|-------------|------------|-------|----------|
| 1      | 一番右 | フリップ (flip)| `flip_button2.png`        | 279         | 52         | 96×96 | **不可** ❌ |
| 2      | 右中 | ジャンプ (jump)| `jump_button.png`         | 191         | 64         | 72×72 | **可** ✅ |
| 3      | 左中 | 緊急回避 (del) | `delete_obstacle.png`     | 103         | 64         | 72×72 | **可** ✅ |
| 4      | 一番左 | (空き / 拡張)  | (未定義 / 新アビリティ用) | 15          | 64         | 72×72 | **可** ✅ |

アビリティスロット (2/3/4) は 72×72 固定で、gap=16, margin=15 の等間隔配置。全ボタン中心 Y=635 で水平整列。サイズや座標を勝手に変えると等間隔配置が崩れる。空きスロットは右から埋める原則のため、現状新アビリティの第一選択は Slot 4 (Canvas.Left=15)。

### 新アビリティ追加の決定木

```
新アビリティを追加したい
    ↓
現在の HUD ボタン数を数える (デフォルト = 3: flip/jump/del)
    ↓
┌─────────────────────┬───────────────────────────────────┐
│ 3 つ以下             │ 4 つ既に埋まっている              │
│ ↓                    │ ↓                                 │
│ 最も右の空きスロット │ ユーザーに「どの既存ボタンを     │
│ に追加 (現状 Slot 4) │ 置き換えますか？」を必ず確認     │
│                     │ (del/jump のみ交換可、flip 不可) │
└─────────────────────┴───────────────────────────────────┘
```

### 新ボタンの XAML テンプレート (Slot 4 = Canvas.Left=15 の場合、コピペ用)

```xml
<!-- {Ability} button (Slot 4, 72×72, center x=51)
     必ず ImageBrush ベース。TextBlock ラベル・単色背景は禁止。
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
<!-- CD オーバーレイ (内部の TextBlock は CD 秒数表示専用で例外的に OK) -->
<Border Width="72" Height="72" Canvas.Left="15" Canvas.Top="64"
        Background="#CC000000" CornerRadius="36"
        Opacity="{Binding Path={Ability}CdOp, FallbackValue=0}">
  <TextBlock Text="{Binding Path={Ability}CdTx, FallbackValue=''}" Foreground="#FFFFFFFF"
             FontSize="24" FontWeight="Bold"
             HorizontalAlignment="Center" VerticalAlignment="Center"/>
</Border>
```

### 画像アセット差替ルール

- アビリティスロット (2/3/4) の PNG は装飾が上下に伸びる場合 `Stretch="Uniform"` のみで表示し Viewbox crop を使わない。装飾無しなら `Viewbox="0.08,0.08,0.84,0.84"` で内側拡大可
- 新アビリティ追加時の PNG サイズはスロット表に従う (Slot 2/3/4 = 72×72、Slot 1 = 96×96)
- 透明 PNG (背景透過) が必須。不透明背景つき画像は NG

> 自己チェックリスト・3 ファイル同期テンプレート (Constants / TypeScript 含む) の詳細は [Docs/HUD_BUTTONS.md](HUD_BUTTONS.md) を参照。

---

## キービジュアル / その他

| アセット | 用途 |
|---|---|
| `images/FlipGravityKV.png` | タイトル画面の全画面背景 (390×844 想定) |

**差替ルール**:
- `Stretch="UniformToFill"` でフィットさせるため、縦横比 ≈ 390:844 ≈ 0.462 を意識した縦長構図推奨

---

## アセット生成時の共通失敗パターン (CSV 実証ベース)

過去の社内アンケート CSV で記録された画像生成失敗パターン:

- **一枚絵化** — キャラ画像が「走るポーズ」ではなく「枠付きの一枚絵」になる → プロンプトで「アニメーションスプライト、透過 PNG、走行ポーズ」を明示
- **進行方向逆** — 左向きで生成される → プロンプトで「右向きで走る」を明示
- **背景透過されない** — 不透明な背景つきで生成される → プロンプトで「透過 PNG、背景なし」を明示
- **アスペクト比崩壊** — Background_2 系で 16:9 などにされる → プロンプトでターゲット解像度を明示 (例: 3136×1280)

---

## 関連ファイル

- ゲーム定数: `Scripts/FlipGravityConstants.ts`
- UI レイアウト: `Scripts/FlipGravity.xaml`
- プロジェクト全体仕様: `Docs/PROJECT_SUMMARY.md`
- **HUD ボタン規約 (正本)**: [Docs/HUD_BUTTONS.md](HUD_BUTTONS.md)
