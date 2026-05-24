---
name: customizing-environment-visuals
description: FlipGravity の背景・床/天井テクスチャ・パララックス挙動を差し替える。「背景を夜の街に」「サイバーパンク背景に」「床と天井もメタリックに」「パララックスを強く」といったリクエストに対応。
include: as_needed
agents: [scripting]
---

# customizing-environment-visuals

クリエイターが FlipGravity の環境ビジュアル (背景・床・天井) をリミックスするときに参照するスキル。

## 🔴 必須プロトコル: 画像生成は `bg-aspect-fit` スキルを使う

`images/Background_2.png` / `images/base2_floor.png` / `images/base2_ceiling.png` を **新規生成・差し替え・テーマ変更する場合は、必ず [bg-aspect-fit](../bg-aspect-fit/bg-aspect-fit.md) スキルのパイプラインに従う**。

### ❌ やってはいけないこと

```
generate_image_bulk(variations=[...])  ← attachments なしの単体使用は禁止
↓
copy_local_file (generatedImages → images)
↓
BG_TILE_W = 844 ← 決め打ち変更
```

このパターンは:
- 既存画像のアスペクト比を継承しない → BG_TILE_W が画像実寸と整合しない
- 横スクロール時に継ぎ目が露出する (シームレスタイル化されない)
- 品質保証なし

### ✅ 正しいパイプライン (`bg-aspect-fit` で定義)

```
generate_gameplan_image_bulk (attachments=既存画像で参照)
  ↓
make_image_tileable (継ぎ目消去)
  ↓
get_image_tile_score (≥ 0.9 まで反復)
  ↓
understand_image (実寸取得)
  ↓
BG_TILE_W = 844 × W / H を計算 → Constants.ts / XAML 同期
```

詳細手順とプロンプトテンプレートは [bg-aspect-fit](../bg-aspect-fit/bg-aspect-fit.md) を参照。

---

## 触る場所 (2〜3 ファイル + 画像)

| 何を | どこ |
|---|---|
| 背景画像 | `images/Background_2.png` (差替または再生成) |
| 床画像 | `images/base2_floor.png` (差替) |
| 天井画像 | `images/base2_ceiling.png` (差替) |
| ImageSource 参照 | `Scripts/FlipGravity.xaml` の Layer 1 / Layer 2 |
| タイル幅とパララックス | `Scripts/FlipGravityConstants.ts` の `BG_TILE_W` / `BG_PARALLAX` |

## 必須: 継ぎ目防止計算

背景画像を別アスペクト比のものに差し替えたら、**必ず** 以下を再計算:

```
BG_TILE_W = 844 * 画像幅 / 画像高さ
```

例: `Background_2.png` が `3136×1280` → `BG_TILE_W = 844 * 3136 / 1280 = 2067.8`

更新箇所:
- `Scripts/FlipGravityConstants.ts:BG_TILE_W` の値
- `Scripts/FlipGravity.xaml` の Background_2 Border 2 個分の `Width` 属性 (現状 `"2067.8"`)

これを怠ると継ぎ目に黒線/白線が出る。

## NoesisGUI 制約: ImageSource は静的リテラル必須

`{Binding Path=...}` での動的差替は **不可**。
新画像を使うには XAML の `ImageSource="/Root;component/images/foo.png"` を直接書き換える。

## 床・天井差替時の注意

| アセット | アスペクト前提 | Border 配置 |
|---|---|---|
| `base2_ceiling.png` | 585×304 (≒ 1.92:1) | Canvas.Top=-110, Height=210, AlignmentY="Bottom" で下端を Y=100 (CEILING_Y) に固定 |
| `base2_floor.png` | 585×486 (≒ 1.20:1) | Canvas.Top=500, Height=324, AlignmentY="Top" で上端を Y=500 (FLOOR_Y) に固定 |

アスペクト比が変わったら Border の `Height` と `Canvas.Top` を再計算。

## パララックス調整

```ts
export const BG_PARALLAX = 0.5;  // 範囲: 0.1〜1.0 / 値小=ゆっくり遠景、値大=高速近景
```

## 典型プロンプト → 変更パターン

- 「背景を夜の街に」 → `Background_2.png` を AI 生成 (3136×1280, 横長夜景)
- 「サイバーパンク」 → 紫青ネオン系を `Background_2.png` + `base2_*` 全部に展開
- 「パララックスをもっと強く」 → `BG_PARALLAX = 0.5 → 0.7`

## 過去の画像生成失敗パターン (CSV 実証)

- **一枚絵化**: プロンプトで「タイル可能な横長背景画像、シームレス」を明示
- **進行方向逆**: キャラ画像生成時に「右向きで走る」を明示
- **背景透過されない**: キャラ・障害物生成時に「透過 PNG、背景なし」を明示

## 関連

- `Docs/ART_DIRECTION.md` — 全アセット関連表
- `Docs/PROJECT_SUMMARY.md` — Known Constraints セクションに NoesisGUI 制約あり
- `Scripts/FlipGravity.xaml` の Layer 1 / Layer 2 コメントに同じ手順あり
