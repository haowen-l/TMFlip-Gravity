---
name: bg-aspect-fit
description: FlipGravity の背景・床・天井 PNG を再生成・差し替えるときに、アスペクト比を崩さずシームレスタイル化し、BG_TILE_W / BG_TILE_STEP / Border.Width を自動再計算するためのパイプラインスキル。`generate_gameplan_image_bulk` で既存画像のアスペクト比を継承して再生成 →`make_image_tileable` で継ぎ目を消去 → `get_image_tile_score` で品質保証 → `understand_image` で実寸取得 → `Scripts/FlipGravity.xaml` と `Scripts/FlipGravityConstants.ts` を同期。`customizing-environment-visuals` から呼ばれる low-level スキル。
include: as_needed
agents: [scripting]
---

# bg-aspect-fit

FlipGravity の背景 PNG を **アスペクト比保持 + シームレスタイル化** で安全に差し替えるための画像生成パイプライン。

`customizing-environment-visuals` がユーザー意図を受け取った後、実際の画像処理・寸法計算・定数同期はこのスキルが担う。

## いつ使うか

- `images/Background_2.png` / `images/base2_floor.png` / `images/base2_ceiling.png` のいずれかを差し替える
- 横スクロール背景に **継ぎ目** が出ている / 出るリスクがある
- 既存画像のアスペクト比をそのまま使いたい（`BG_TILE_W` を再計算したくない）
- 新アスペクト比の画像で差し替えたい（`BG_TILE_W` の再計算が必要）

## 前提知識

| ファイル | 用途 | アスペクト比への依存 |
|---|---|---|
| `images/Background_2.png` | 横スクロール背景タイル | **強い** — `BG_TILE_W = 844 × W / H` で計算 |
| `images/base2_floor.png` | 床装飾レイヤー | 弱い — `Stretch="Uniform"` でレターボックス保持 |
| `images/base2_ceiling.png` | 天井装飾レイヤー | 弱い — 同上 |

定数の同期関係:

- `Scripts/FlipGravityConstants.ts` の `BG_TILE_W` = `844 × Background_2.png の幅 / 高さ`
- `BG_TILE_STEP = BG_TILE_W - 2` （従属定数、自動追従）
- `Scripts/FlipGravity.xaml` の 2 つの Background_2 Border の `Width` 属性 = `BG_TILE_W` と同値

## パイプライン全体像

```
[既存] images/Background_2.png
       │
       ▼
[Step 1] generate_gameplan_image_bulk
         attachments = ["images/Background_2.png"]    ← 既存画像をリファレンス
         outputDirectory + outputFileName で同パス上書き
       │
       ▼
[Step 2] make_image_tileable
         attachments = ["images/Background_2.png"]
         prompt = マテリアル説明 (例: "cyberpunk neon cityscape")
       │
       ▼
[Step 3] get_image_tile_score
         スコア >= 0.9 を満たすまで Step 2 を反復 (最大 3 回)
       │
       ▼
[Step 4] understand_image
         "この画像の幅と高さをピクセル単位で答えてください"
         → 実寸 W, H を取得
       │
       ▼
[Step 5] BG_TILE_W = 844 × W / H を計算
       │
       ▼
[Step 6] Scripts/FlipGravityConstants.ts と Scripts/FlipGravity.xaml を更新
```

## Step 1: 画像生成（per-image reference 付き）

**`generate_image_bulk` ではなく `generate_gameplan_image_bulk` を使う。** 各バリエーションに個別の `attachments` を渡せるため、既存画像のアスペクト比を継承できる。

```
generate_gameplan_image_bulk(
  variations: [
    {
      attachments: ["<project-abs-path>/images/Background_2.png"],
      prompt: "<新テーマのプロンプト>。Keep the same aspect ratio and horizontal layout as the reference image. Seamless horizontally tileable.",
      outputDirectory: "<project-abs-path>/images",
      outputFileName: "Background_2.png"
    },
    {
      attachments: ["<project-abs-path>/images/base2_floor.png"],
      prompt: "<床のテーマプロンプト>。Same aspect ratio as reference.",
      outputDirectory: "<project-abs-path>/images",
      outputFileName: "base2_floor.png"
    },
    {
      attachments: ["<project-abs-path>/images/base2_ceiling.png"],
      prompt: "<天井のテーマプロンプト>。Same aspect ratio as reference.",
      outputDirectory: "<project-abs-path>/images",
      outputFileName: "base2_ceiling.png"
    }
  ],
  returnUrlsDirectly: true
)
```

### プロンプト構築の必須要素

- **既存アスペクト比を継承する文言** を必ず入れる: `"Keep the same aspect ratio and horizontal layout as the reference image"`
- 横スクロール背景には `"seamless horizontally tileable, no visible seams at left/right edges"` を入れる
- 床・天井には `"seamless horizontally tileable, edge alignment"` を入れる
- プロンプト全体は 550 文字以内（`generate_image_bulk` 系の制約）

### 絶対パスの罠

`attachments` / `outputDirectory` は **絶対パス必須**。`understand_image` と同様に相対パスは失敗する。プロジェクトルートを先頭に付与すること。

## Step 2: シームレスタイル化

`generate_gameplan_image_bulk` の結果だけでは横の継ぎ目が残ることが多い。横スクロール背景には必ず `make_image_tileable` を後段で適用する。

```
make_image_tileable(
  attachments: ["<abs-path>/images/Background_2.png"],
  prompt: "cyberpunk neon city skyline at night, horizontally tileable seamless background"
)
```

床・天井も同様にタイル化する（横方向にループするため）。

### プロンプトはマテリアル説明にする

`make_image_tileable` のプロンプトは **マテリアル名** が効く（例: `'cobblestone wall'`, `'wooden planks'`, `'grass terrain'`）。背景画像でも「素材としての視覚的特徴」を簡潔に書く。

## Step 3: タイル品質スコアで検証

```
get_image_tile_score(image_path: "<abs-path>/images/Background_2.png")
→ score: 0.0 〜 1.0
```

### 判定基準

| スコア | 判定 | 対応 |
|---|---|---|
| ≥ 0.90 | 合格 | Step 4 へ進む |
| 0.70〜0.89 | 微妙 | `make_image_tileable` を 1 回再適用、再スコア |
| < 0.70 | 不合格 | プロンプトを見直して Step 1 から再生成（最大 3 ループ） |

3 ループしてもスコアが上がらない場合は、ユーザーに「現状スコア X、これで進めるか別テーマで再生成するか」を確認する。

## Step 4: 実寸を取得

`understand_image` で生成画像の実ピクセル寸法を取得する。

```
understand_image(
  attachments: ["<abs-path>/images/Background_2.png"],   ← 絶対パス必須
  prompt: "この画像の幅と高さをピクセル単位で正確に答えてください。応答は 'width: N, height: M' のフォーマットで返してください。"
)
```

応答例: `width: 1536, height: 832`

### 寸法取得が信頼できない場合

`understand_image` は本来「画像の内容説明」用なので、寸法回答が不正確な場合がある。応答が曖昧なときは:

1. ユーザーに「生成された Background_2.png を MHS の Asset Browser で確認し、Width × Height を教えてください」と尋ねる
2. または、`crop_image_to_content` のような他ツールが返す寸法情報を流用する

## Step 5: BG_TILE_W を計算

```
BG_TILE_W = 844 × width / height
BG_TILE_STEP = BG_TILE_W - 2    (自動追従なので手動更新不要)
```

### 早見表（参考値）

| 画像サイズ (W × H) | BG_TILE_W |
|---|---|
| 1024 × 1024 (1:1) | 844.0 |
| 1536 × 832 (≈1.85:1) | 1558.7 |
| 1792 × 1024 (1.75:1) | 1477.0 |
| 2048 × 1024 (2:1) | 1688.0 |
| 3136 × 1280 (2.45:1) | 2067.8 ← 現状値 |
| 4096 × 1024 (4:1) | 3376.0 |

## Step 6: コードベース同期

### 6a. `Scripts/FlipGravityConstants.ts`

`BG_TILE_W` の数値だけを差し替える。コメント内のサイズ表記（例: `(3136x1280)`）も合わせて更新する。

```ts
// 背景タイル幅: Background_2.png (<新W>x<新H>) を Canvas 全高 844 にスケールした自然幅
export const BG_TILE_W = <新値>;
```

`BG_TILE_STEP = BG_TILE_W - 2` の式はそのまま残す（従属計算）。

### 6b. `Scripts/FlipGravity.xaml`

Background_2 を参照する **2 つの Border** の `Width` 属性を新 `BG_TILE_W` に更新する（grep: `ImageSource="/Root;component/images/Background_2.png"`）。

```xml
<Border Width="<新値>" Height="844" ...>
  <Border.Background>
    <ImageBrush ImageSource="/Root;component/images/Background_2.png" Stretch="Fill" ... />
  </Border.Background>
</Border>
```

XAML 内の AI-WARN / AI-NOTE コメント内のサイズ表記もあわせて更新する。

### 6c. base2_floor / base2_ceiling 側

これらは `Stretch="Uniform"` なので **Border サイズ変更は原則不要**。アスペクト比保持はレターボックスで担保される。XAML コメント内のサイズ表記だけ更新する（例: `base2_ceiling.png (585x304)` → `(新W x 新H)`）。

## アンチパターン

| やってはいけないこと | 理由 |
|---|---|
| `generate_image_bulk` を attachments なしで呼ぶ | 既存アスペクト比が継承されず、`BG_TILE_W` 再計算が常に必要になる |
| Background_2.png を `Stretch="Uniform"` に変える | 横スクロール継ぎ目が消えてしまい、画面に余白が出る |
| `make_image_tileable` をスキップ | 継ぎ目が見える状態でリリースしてしまう |
| `BG_TILE_W` だけ更新して XAML の Border.Width を放置 | TS とビューが乖離 → スクロール時に不自然なジャンプ |
| `understand_image` に相対パスを渡す | 'file not found' で失敗（絶対パス必須） |

## トラブルシューティング

### Q. `generate_gameplan_image_bulk` が「attachments not supported」と返す
→ MHS のバージョンが古い可能性。`generate_image` を **1 枚ずつ** 呼び、各呼び出しで `attachments` を渡す方式にフォールバックする。

### Q. `make_image_tileable` 後のスコアが上がらない
→ プロンプトを **マテリアル名のみ** に絞る（例: `"neon cyberpunk skyline"`）。長文の構図指示はかえって悪化することがある。

### Q. 生成後にアスペクト比が変わってしまった
→ attachments の参照が効いていない。プロンプトに `"strictly preserve the input aspect ratio"` を追記して再生成。それでも変わるなら `BG_TILE_W` 再計算で対応する。
