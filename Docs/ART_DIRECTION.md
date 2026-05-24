# FlipGravity - Art Direction

横スクロールエンドレスランナーの全画像アセットと用途・差替ルールをまとめた関連表。
リミックス時にどのアセットを差し替えると何が変わるか、どこまで変更してよいかを 1 ファイルで把握するための priming 用 Docs。

---

## 背景 (Background, parallax 0.5x)

| アセット | 解像度 / アスペクト | 用途 | 差替時の同期先 |
|---|---|---|---|
| `images/Background_2.png` | 3136×1280 (横長) | プレイ中の背景 (タイル化して横スクロール) | `Scripts/FlipGravityConstants.ts:BG_TILE_W` を `844 * 画像幅 / 画像高さ` で再計算 / `Scripts/FlipGravity.xaml` の Background_2 Border.Width を同じ値に |
| `images/Background.png` | (legacy) | 旧背景。現状未使用だが残置 | — |

**差替ルール**:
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

> **HUD ボタンの位置・サイズ・スタイル規約は [Docs/HUD_BUTTONS.md](HUD_BUTTONS.md) を正本とする**。本セクションはアセット (画像ファイル) の規格のみ扱う。

| アセット | 用途 |
|---|---|
| `images/UI_base2.png` | コントロールパネル背景 (高さ 200) |
| `images/jump_button.png` | ジャンプボタン (96×96) |
| `images/flip_button2.png` | フリップボタン (96×96) |
| `images/delete_obstacle.png` | 緊急回避ボタン (88×88) |
| `images/{ability}_button.png` | (新アビリティ追加時) 88×88 または 96×96 透明 PNG |

**差替ルール**:
- 各 PNG は透明枠を含むため `Viewbox` で内側矩形をクロップ済み。差替時は不透明領域の比率を維持するか Viewbox 値を再調整
- 新アビリティ追加時はこのカテゴリに新ボタン PNG を追加。**サイズはスロット表に従う** (Slot 1/2 は 88×88、Slot 3/4 は 96×96)
- **画像アセット方式が必須**。XAML の Button 背景は `<ImageBrush Source="..."/>` のみ使用すること。`SolidColorBrush` (`Background="#FF..."`) や `<TextBlock>` ラベルでボタンを構成することは禁止 (詳細は [Docs/HUD_BUTTONS.md](HUD_BUTTONS.md))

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
