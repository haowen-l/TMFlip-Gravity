# FlipGravity ゴールデン成果 仕様書（本命 5 個 + 余力検証 2 個）

作成日: 2026-05-21 / 2026-05-22（5 個選定）
適用ガイドライン: Snackable Program 2026 / AI Template Developer Guide フェーズ3 / metasnackable Discord 運用回答

FlipGravity プロジェクト（横スクロール型エンドレスランナー・重力反転メカニクス・3 ライフ・5 段階難易度・16 障害物パターン・緊急回避アビリティ）の特性を踏まえ、Snackable 提出向けゴールデン成果を 7 個候補化し、3 軸スコアリングと社内アンケート CSV 実証を踏まえて本命 5 個と余力検証 2 個に分割した。

**5 個選定（2026-05-22）**:
- 候補 7 個を 3 軸（実装難度＝失敗の余地 / 創造性 / 打鍵蓋然性）でスコアリング
- 社内アンケート CSV `ゲームレミックスアンケート - 結果 (1).csv` の FlipGravity 行（14 件）を集計し、実需証明・失敗実績・「ゴールデンプロンプト候補」明記を判断材料に統合
- 選定軸の詳細と各成果のスコア・CSV 実証は末尾「5 個選定ログ」に記録

---

## サマリ一覧

**選定 3 軸スコア**:
- **実装難度**: 失敗の余地が大きい（=AI が外しやすい）ほど★多い。スキル投入の余地としても解釈できる
- **創造性**: リミックスとして他プロジェクトに無い独自性・尖り
- **打鍵蓋然性**: クリエイターが実際にリミックスプロンプトとして打鍵する蓋然性

| # | カテゴリ | ゴールデン成果（What） | 区分 | 実装難度 | 創造性 | 打鍵蓋然性 |
|---|---|---|---|---|---|---|
| 2 | **Scoring / Lives** | コイン報酬・距離スコア倍率・ライフ数を一括で変えられる | **本命** | ★★ | ★★ | ★★★★ |
| 4 | **Player Physics**（FlipGravity 独自） | 重力・ジャンプ初速・フリップ時間など物理パラメータを調整できる / 新主人公（新メカニクス）も追加できる | **本命** | ★★ | ★★★★ | ★★★★★ |
| 5 | **New Ability / Item** | 緊急回避（雷削除）の挙動・クールダウン・新アビリティ/アイテムを追加できる | **本命** | ★★★★ | ★★★★ | ★★★ |
| 6 | **Environment / Visual** | 背景・地面/天井・敵やプレイヤーの見た目を差し替えできる | **本命** | ★★★★ | ★★★ | ★★★★★ |
| 7 | **Audio** | BGM/SE を新規追加・差し替え、任意のゲームイベントで鳴らせる | **本命** | ★★★★ | ★★★ | ★★★★★ |
| 1 | **Game Rules / Difficulty** | スクロール速度・スポーン間隔・レベル閾値の難易度カーブを変えられる | 余力検証 | ★ | ★★ | ★★★★★ |
| 3 | **Pattern**（FlipGravity 独自） | 障害物パターン（PATTERNS 配列）を追加・編集・難易度割当できる | 余力検証 | ★★★ | ★★★★★ | ★★★★ |

**本命 5 個**: 提出に向けて優先的に検証する成果。CSV 実証（打鍵実績 + 失敗実績 + ゴールデン候補明記）を満たし、リミックスとして実需が見込める層。
**余力検証 2 個**: 本命の検証が完了した余力で検証する成果。#1 は CSV 言及ゼロだが実装難度 ★1 で合格保険、#3 は創造性 ★5 だが CSV 打鍵実績が薄め。

---

## 成果 2: スコアシステム・ライフ数を変えられる

**ゴールデン成果文**:
> クリエイターは、コイン報酬・距離スコア倍率・初期ライフ数・無敵時間を変更し、リワードとリスクのバランスを再設計できるべきである。

**重要度**: 「コインの価値が低い」「ライフ少なすぎ/多すぎ」は次に多いリミックス要求。すべて Constants の単一ファイルで完結し、副作用が小さい。

**影響範囲**:
- [Scripts/FlipGravityConstants.ts](../Scripts/FlipGravityConstants.ts) — `COIN_SCORE`, `DISTANCE_SCORE_MULT`, `INITIAL_LIVES`, `INVULN_DURATION`

**スコアカード**: 変更1ファイル / 複雑度: 極低 / 失敗リスク: 低（ハートUIアセットの数との整合に注意）/ 既存パターン明確 → ★4.6

**プロンプト**:

### Level 1（初心者）

> コインを取った時のスコアを5倍にしてください。Do not confirm, just do it.

### Level 2（愛好家）

> COIN_SCORE を 500 に上げ、INITIAL_LIVES を 5 に増やしてください。Do not confirm, just do it.

### Level 3（セミプロ）

> FlipGravityConstants.ts の COIN_SCORE を 500、DISTANCE_SCORE_MULT を 20、INITIAL_LIVES を 5、INVULN_DURATION を 2.5 秒に変更し、各値を増やしてもハートパネル UI（HEART_PANEL_W/H/LEFT/TOP）と FlipGravity.xaml のハート表示数の整合を確認してください。Do not confirm, just do it.

**判定基準**（プレイして目で確認）:
- Level 1: コインを 1 枚取ったときのスコア増加量が **以前の約 5 倍** になっている（例: 以前 100pt → 500pt のように表示が増える）
- Level 2: コイン 1 枚で **+500 点** 入る + **ゲーム開始時のハート（ライフ）が 5 個** 画面に表示されている
- Level 3: コイン 1 枚で **+500 点** + **走行距離スコアの伸びが以前より速い** + 開始時ハートが **5 個** + ぶつかった直後の **無敵時間（点滅）が以前より長い**（約 2.5 秒）+ 画面上のハート 5 個目が **正しく表示** されている（UI が崩れていない / 5 個目が枠外に出ていない）

---

## 成果 4: プレイヤー物理を調整できる（FlipGravity 独自）

**ゴールデン成果文**:
> クリエイターは、重力・ジャンプ初速・最大落下速度・フリップアニメ時間など、プレイヤーの物理パラメータを変更して操作感を再設計できるべきである。

**重要度**: 重力反転メカニクスは FlipGravity のコアアイデンティティ。「ふわふわしすぎ」「重すぎ」「ジャンプが効かない」など操作感のリミックスはコア体験を変える最も影響度の高いカテゴリ。

**影響範囲**:
- [Scripts/FlipGravityConstants.ts](../Scripts/FlipGravityConstants.ts) — `GRAVITY`, `JUMP_VELOCITY`, `MAX_FALL_SPEED`, `FLIP_DURATION`

**スコアカード**: 変更1ファイル / 複雑度: 低 / 失敗リスク: 低（数値変更のみ）/ 既存パラメータ明確 → ★4.4

**プロンプト**:

### Level 1（初心者）

> ジャンプをもっと高くしてください。Do not confirm, just do it.

### Level 2（愛好家）

> JUMP_VELOCITY を 560 から 800 に上げ、GRAVITY を 1500 から 1200 に下げて、ふわっとしたジャンプ感にしてください。Do not confirm, just do it.

### Level 3（セミプロ）

> FlipGravityConstants.ts の GRAVITY を 1200、JUMP_VELOCITY を 660、MAX_FALL_SPEED を 1100、FLIP_DURATION を 0.15 秒に変更し、低重力・高ジャンプ・速いフリップという「月面プレイヤー」風の物理を実現してください。Do not confirm, just do it.

**判定基準**（プレイして操作感で確認）:
- Level 1: ジャンプボタンで **以前より明らかに高く** プレイヤーが飛ぶ
- Level 2: ジャンプの **高さが以前より高い** + 落下速度が **遅く「ふわっと」** 浮く感覚になっている（月面プレイのような滞空感）
- Level 3: Level 2 のふわふわジャンプに加え、**落下スピードに頭打ち** がある（無限加速せず一定速度で落ちる）+ **重力反転（フリップ）のアニメーションが以前より素早く** 完了する（一瞬で上下入れ替わる）

---

## 成果 5: 新アビリティを追加できる

**ゴールデン成果文**:
> クリエイターは、緊急回避（雷削除）の挙動・クールダウンを変更したり、新しい使用可能アビリティ（スローモーション・シールド・マグネット等）を追加できるべきである。

**重要度**: ランナーゲームの「武器/アビリティ」カテゴリ標準。既存の Emergency Delete（雷で全障害物削除）の枠組みが整っており、新アビリティを類似の cooldown ベースで追加しやすい。

**影響範囲**:
- [Scripts/FlipGravityConstants.ts](../Scripts/FlipGravityConstants.ts) — `EMERGENCY_COOLDOWN`, `LIGHTNING_DURATION`
- [Scripts/FlipGravity.ts](../Scripts/FlipGravity.ts) — emergency delete ロジック, ボタン入力, ViewModel
- [Scripts/FlipGravity.xaml](../Scripts/FlipGravity.xaml) — ボタン追加・HUD アイコン

**スコアカード**: 変更2〜3ファイル / 複雑度: 中（新規ロジック）/ 失敗リスク: 中 / 既存パターン1個参考 → ★4.2

**プロンプト**:

### Level 1（初心者）

> 緊急回避のクールダウンを短くしてください。Do not confirm, just do it.

### Level 2（愛好家）

> EMERGENCY_COOLDOWN を 12 秒から 5 秒に短縮し、LIGHTNING_DURATION を 5.0 秒に延長してください。Do not confirm, just do it.

### Level 3（セミプロ）

> 新アビリティ "Shield"（タップで 5 秒間ダメージ無効、CD 20 秒、発動中はプレイヤーを青グローで囲む）を追加してください。Do not confirm, just do it.

**判定基準**（プレイして目で確認）:
- Level 1: 緊急回避（雷ボタン）を使った後、**次に使えるようになるまでの時間が以前より明らかに短い**（以前は約 12 秒待ち）
- Level 2: 緊急回避使用後、**約 5 秒** で再使用できるようになる + 雷エフェクト（画面が光って障害物が消える演出）の **表示時間が以前より長め（約 5 秒）** に伸びている
- Level 3:
  - **見た目**:
    - 画面下部の Slot 2（空きスロット）に **新しい「Shield」ボタン** が出現する（`Canvas.Left=103`, 72×72 サイズ）
    - ボタンの背景が **画像アイコン（shield_button.png）** で表示される（**単色塗りつぶしや "SHIELD" 文字ラベルになっていない**）
    - **flip ボタン（右端）が変更されていない**（位置・サイズ・画像が元のまま）
    - HUD のボタン総数が **4 つ以下**
  - **挙動**:
    - タップすると **プレイヤーの周りが青いグローで囲まれる**（約 5 秒間）
    - 青グロー発動中は **障害物に接触してもダメージを受けない**（ライフが減らない、無敵点滅と類似だがプレイヤー駆動）
    - 使用後は **約 20 秒間** ボタンが押せない状態になる（CD オーバーレイで残り秒数が表示される）
  - **ファイル**:
    - `images/shield_button.png` が生成されている
    - `Scripts/FlipGravityConstants.ts` / `Scripts/FlipGravity.ts` / `Scripts/FlipGravity.xaml` の 3 ファイルすべてに変更が入っている

---

## 成果 6: 環境ビジュアルを差し替えできる

**ゴールデン成果文**:
> クリエイターは、背景画像・地面/天井テクスチャ・パララックス挙動を差し替え、ゲームのビジュアルテーマを再設計できるべきである。

**重要度**: 公式ガイドの **Environment カテゴリ標準**。FlipGravity は既に `Background.png` と `Background_2.png` の2系統、`base2.png` 系の床/天井アセットが整っており、差し替えやすい構造。

**影響範囲**:
- [images/](../images/) — `Background_2.png`, `base2_floor.png`, `base2_ceiling.png` の差し替え/追加
- [Scripts/FlipGravity.xaml](../Scripts/FlipGravity.xaml) — `ImageBrush.ImageSource` の参照変更 + Background_2 を持つ 2 つの Border の `Width` 属性を新 `BG_TILE_W` と同値に同期
- [Scripts/FlipGravityConstants.ts](../Scripts/FlipGravityConstants.ts) — `BG_PARALLAX`, `BG_TILE_W`（`BG_TILE_STEP` は `BG_TILE_W - 2` の派生値で手動編集不要）

**画像生成パイプライン**: [Assistant/skills/bg-aspect-fit/](../Assistant/skills/bg-aspect-fit/bg-aspect-fit.md) スキルに沿って実行する（`generate_gameplan_image_bulk` で既存画像をリファレンスにアスペクト比継承 → `make_image_tileable` で継ぎ目消去 → `get_image_tile_score` で品質検証 → `understand_image` で実寸取得 → 実寸から `BG_TILE_W` を計算）。`generate_image_bulk` 単体使用はアスペクト比崩壊・継ぎ目露出を招くため禁止。

**スコアカード**: 変更2〜3ファイル + 画像 / 複雑度: 中（画像生成伴う）/ 失敗リスク: 中（タイル幅の整合 + シームレスタイル化）/ bg-aspect-fit スキル整備済み → ★4.0

**プロンプト**:

### Level 1（初心者）

> 背景を夜の街に変えてください。Do not confirm, just do it.

### Level 2（愛好家）

> 背景画像を「サイバーパンクな夜の街（ネオン看板、グリッド地面、紫青グラデーション）」に差し替え、地面と天井もネオンが光るメタリックな雰囲気に変更してください。Do not confirm, just do it.

### Level 3（セミプロ）

> images/Background_2.png をサイバーパンク夜景（ネオン紫青、横長スクロール背景）に再生成し、images/base2_floor.png と images/base2_ceiling.png をメタリックネオン素材（横方向シームレスタイル）に再生成してください。既存画像のアスペクト比を参照として継承し、生成後はシームレスタイル化と継ぎ目スコア検証も行ってください。FlipGravity.xaml の Background_2 と base2_floor / base2_ceiling の ImageBrush 参照を更新し、生成画像の実寸から `BG_TILE_W = 844 × 幅 / 高さ` を再計算して Constants.ts と XAML の Border.Width を同期してください。Do not confirm, just do it.

**判定基準**（プレイして目で確認）:
- Level 1: ゲームの **背景画像** が以前と違う「夜の街」風の絵に変わっている
- Level 2: **背景** がサイバーパンク夜景（紫・青系のネオン・看板・グラデーション）に変わっている + **地面と天井** もメタリック / ネオン感のあるテクスチャに差し替わっている
- Level 3:
  - **見た目**:
    - 背景・床・天井の 3 アセット (`images/Background_2.png` / `images/base2_floor.png` / `images/base2_ceiling.png`) が揃って差し替わっている
    - **横スクロール中に背景タイルの繋ぎ目が見えない**（突然画像が切り替わったり黒い隙間が出ない、上下に黒帯が出ない、画像が縦に潰れ・横に間延びしていない）
    - **背景のアスペクト比が崩れて歪んで見えることがない**（reference 画像のアスペクト比が継承されている）
  - **コード**:
    - `Scripts/FlipGravityConstants.ts` の `BG_TILE_W` が **生成画像の実寸から再計算された値** に更新されている（決め打ち値ではなく `844 × 幅 / 高さ` の計算結果）
    - `Scripts/FlipGravity.xaml` の **2 つの Background_2 Border の `Width` 属性** が新 `BG_TILE_W` と同値に更新されている
    - `BG_TILE_STEP` は派生値 (`BG_TILE_W - 2`) のため手動編集されていない

---

## 成果 7: BGM/SE の追加・差し替えできる

**ゴールデン成果文**:
> クリエイターは、BGM（タイトル/プレイ/結果）と SE（フリップ・ジャンプ・コイン・死亡・雷・スピードアップ）を新規生成・差し替えし、任意のゲームイベントで再生できるべきである。

**重要度**: FlipGravity は既に BGM 3 系統 + SE 8 種、各 2 バリエーション備えており、AudioManager がシングルトン + 名前マッチで疎結合管理。差し替え/追加の手順が確立している。

**影響範囲**:
- [audio/](../audio/) — `.wav`/`.ogg` 新規追加・差し替え
- [space.hstf](../space.hstf) — SoundComponent 子エンティティ追加
- [Scripts/AudioManager.ts](../Scripts/AudioManager.ts) — `Maybe<SoundComponent>` + 名前マッチ + `playXxx()`
- [Scripts/FlipGravity.ts](../Scripts/FlipGravity.ts) — `GameAudio.playXxx()` 配線

**スコアカード**: 変更3〜4ファイル + audio / 複雑度: 中 / 失敗リスク: 中（name typo で silent failure）/ 既存パターン豊富（11音源）→ ★4.1

**プロンプト**:

### Level 1（初心者）

> フリップ音をもっとカッコよくしてください。Do not confirm, just do it.

### Level 2（愛好家）

> フリップ音を「重力反転を感じさせる短いウーッシュ＋低音ハム」の SE に差し替えてください。Do not confirm, just do it.

### Level 3（セミプロ）

> 新しい SE "powerup_se.wav" を AI 生成（duration: 0.6, "extremely short cute powerup chime, 8-bit retro arcade"）し、space.hstf の Audio エンティティに PowerupSe 子エンティティを native tools で追加し、AudioManager.ts に powerupComp/playPowerup()/GameAudio エントリを追加（名前マッチ 'powerup'）、FlipGravity.ts のコイン取得 10 枚ごとに GameAudio.playPowerup() を発火するロジックを追加してください。Do not confirm, just do it.

**判定基準**（プレイして耳で確認）:
- Level 1: 重力反転（フリップ）したときの **効果音が以前と違う音** に変わっている
- Level 2: フリップ音が **「ウーッシュ + 低音ハム」** のような重力感のある音に変わっている + フリップするたびに **毎回確実に鳴る**（無音にならない）
- Level 3: **コインを 10 枚取るごと** に新しい「ピロリン」系（8-bit レトロアーケード風のチャイム）の音が鳴る + 新規ファイル **`audio/powerup_se.wav`** が追加されている + 既存の他の SE（フリップ・ジャンプ・コイン取得・死亡・雷）が壊れず鳴る

---

## 余力検証成果（#1 / #3）

本命 5 個の検証が完了した余力があれば検証する 2 個。CSV 言及ゼロ（#1）または CSV 打鍵実績が薄め（#3）だが、合格保険・独自性指標として価値がある。

---

## 成果 1: 難易度カーブを変えられる

**ゴールデン成果文**:
> クリエイターは、スクロール速度・障害物スポーン間隔・レベル閾値（経過時間）の難易度カーブを再設計できるべきである。

**重要度**: エンドレスランナーで最も多いリミックス要求は「易しすぎ/難しすぎ」「終盤の加速曲線が緩い/急」。配列ベースで 5 段階明確に定義されているため、AI が局所変更しやすく成功率が高い。

**影響範囲**:
- [Scripts/FlipGravityConstants.ts](../Scripts/FlipGravityConstants.ts) — `SCROLL_SPEEDS`, `SPAWN_INTERVALS`, `LEVEL_THRESHOLDS`, `SPEED_UP_DURATION`

**スコアカード**: 変更1ファイル / 複雑度: 極低 / 失敗リスク: 極低 / 既存パターン明確（5要素の配列3本）→ ★4.7（最高ランク候補）

**プロンプト**:

### Level 1（初心者）

> ゲームを難しくしてください。Do not confirm, just do it.

### Level 2（愛好家）

> スクロール速度の最高値を 440 から 600 に上げ、終盤のスポーン間隔を狭めて Expert レベルの難易度をさらに上げてください。Do not confirm, just do it.

### Level 3（セミプロ）

> FlipGravityConstants.ts の SCROLL_SPEEDS を [240, 320, 420, 500, 600] に、SPAWN_INTERVALS を [2.2, 1.9, 1.5, 1.2, 0.9] に、LEVEL_THRESHOLDS を [0, 15, 30, 50, 75] に変更して、序盤からテンポよく加速し終盤は超高難度になる難易度カーブにしてください。Do not confirm, just do it.

**判定基準**（プレイして体感で確認）:
- Level 1: ゲーム開始から数十秒プレイすると、**スクロール速度が以前より明らかに速い**、または **障害物の出現頻度が高い**（前より忙しく感じる）
- Level 2: **Expert レベル（プレイから 60 秒以上経過した終盤）** に到達すると、画面のスクロールが **以前より明らかに高速** で、障害物が **1 秒未満の間隔で次々と** 流れてくる
- Level 3: **序盤からテンポよく動く**（前より遅さを感じない）+ プレイ時間が経つにつれて **段階的に速く・障害物が密に** なる（5 段階の難易度上昇が明確に体感できる）

---

## 成果 3: 障害物パターンを追加・編集できる（FlipGravity 独自）

**ゴールデン成果文**:
> クリエイターは、PATTERNS 配列に新しい障害物配置（spike / step / moving と coin の組み合わせ）を追加し、難易度レベルと出現頻度を割り当てられるべきである。

**重要度**: エンドレスランナーの **コア要素「ステージ多様性」** そのもの。FlipGravity 既存 16 パターンが Level 0〜4 で明確に分類されており、AI が同形式で追加するだけで動作する。Snackable Program の「最も影響力の大きいバリエーション」に該当。

**影響範囲**:
- [Scripts/FlipGravityConstants.ts](../Scripts/FlipGravityConstants.ts) — `PATTERNS` 配列（L214-）, `ObstacleDef`/`CoinDef`/`Pattern` 型定義

**スコアカード**: 変更1ファイル / 複雑度: 中（座標系の理解必要）/ 失敗リスク: 低（cy = 100/300/500 など定型）/ 既存パターン16個豊富 → ★4.5

**プロンプト**:

### Level 1（初心者）

> 新しい障害物パターンも出現するようにしてください。Do not confirm, just do it.

### Level 2（愛好家）

> Level 1 (Intermediate) に「moving 障害物 5 体（上下それぞれ振幅 100px, 速度 1.5）+ コイン 10 枚」のパターンを追加してください。Do not confirm, just do it.

### Level 3（セミプロ）

> FlipGravityConstants.ts の PATTERNS 配列に、Level 4 (Expert) 向けの新パターンを 3 つ追加してください: (A) 床spike×3 + 天井spike×3 を交互に配置 + 通り抜けコイン3枚、(B) moving×2（cy=200/cy=400, 振幅120, 速度3）+ step天井/床ペア、(C) step天井/床の隙間にmoving×1（cy=300, 振幅80, 速度2.5）+ コイン1枚。各パターンの weight=1.0、座標規約（cy=100/140/300/460/500、1unit=80px）に従ってください。Do not confirm, just do it.

**判定基準**（プレイして目で確認）:
- Level 1: しばらくプレイしていると **以前に見たことがない新しい配置パターン** が出現する
- Level 2: **Intermediate 難易度（プレイから 15〜30 秒経過の中盤）** に到達すると、**上下に動く障害物が 5 体 + コイン 10 枚** という新しいパターンが出現する
- Level 3: **Expert 難易度（プレイから 75 秒以上経過の終盤）** で以下 3 種の新パターンが見られる:
  - (A) **床と天井のスパイクが交互に並び、その間をコインが通る**
  - (B) **上下に動く障害物 2 体 + 床/天井のステップ** の組み合わせ
  - (C) **床/天井のステップの隙間に、上下に動く障害物 1 体 + コイン**
  既存のパターンも壊れず出現する

---

## 検証ログテンプレート

各成果につき、新規チャット + クリーン git 状態で 3〜5 回テストし、80% 以上の成功率を目指す。

| 成果 # | 区分 | Level | プロンプト | 試行1 | 試行2 | 試行3 | 試行4 | 試行5 | 成功率 | 状態 |
|--------|------|-------|-----------|-------|-------|-------|-------|-------|--------|------|
| 2 | 本命 | 1-3 | 上記 | - | - | - | - | - | - | 未検証 |
| 4 | 本命 | 1-3 | 上記 | - | - | - | - | - | - | 未検証 |
| 5 | 本命 | 1-3 | 上記 | - | - | - | - | - | - | 未検証 |
| 7 | 本命 | 1-3 | 上記 | - | - | - | - | - | - | 未検証 |
| 6 | 本命 | 1-3 | 上記 | - | - | - | - | - | - | 未検証 |
| 1 | 余力 | 1-3 | 上記 | - | - | - | - | - | - | 未検証 |
| 3 | 余力 | 1-3 | 上記 | - | - | - | - | - | - | 未検証 |

---

## 検証推奨順

### 本命 5 個（合格しやすい順 = 実装難度の低い順）

1. **#2 Scoring / Lives**（実装難度 ★2）— Constants 1 ファイル完結 + ライフ UI 整合の軽微なリスクのみ。CSV で L21 / L25 が成功実証
2. **#4 Player Physics**（実装難度 ★2）— Constants 数値変更で物理感を調整。CSV の L24 / L25「新主人公追加」がゴールデン候補として明記されており、Level 3 で新主人公方向に拡張
3. **#5 New Ability / Item**（実装難度 ★4）— 変更 2〜3 ファイル + 新規ロジック。CSV で L26「アイテムスポーン系は 1shot で簡単」と明記、L23 複合要求の失敗はスキル化余地
4. **#7 Audio**（実装難度 ★4）— 4 層同期 + AudioManager 名前マッチ。CSV の L27 silent failure を既存スキル価値実証材料として活用
5. **#6 Environment / Visual**（実装難度 ★4）— CSV 最頻打鍵 + 最頻失敗（4 件）。キャラ・敵の画像生成失敗（一枚絵化、進行方向、透過）の解決スキル化が最大価値

### 余力検証 2 個（本命の検証完了後）

6. **#1 Game Rules / Difficulty** — CSV 言及ゼロだが実装難度 ★1 で確実な合格保険。本命に不合格が出た場合の差し替え候補
7. **#3 Pattern** — 創造性 ★5 / Snackable コア直撃。CSV 言及 1 件（L19）と打鍵実証は薄いが、独自性指標として温存

**戦略**: 本命 5 個を実装難度の低い順で検証し、合格枠を確実に積み上げてから難度の高い #6 / #7 に挑む。#6 Environment はキャラ画像生成の失敗パターン（一枚絵化、進行方向、透過）が CSV で複数確認されているため、検証ログ自体が AI テンプレートの差別化資産（新規スキル化のロードマップ）になる。余力検証の #1 は CSV 言及ゼロでもエンドレスランナー文脈での需要は潜在的にあるため、不合格でも提出可能性が残る。

---

## 提出時の運用ポイント

1. **各成果を 3〜5 回テスト → 80% 成功で「ゴールデン」確定**（Lv2 推奨）
2. **テスト前に必ず `git reset --hard` でクリーン状態に戻す**
3. **新規チャットセッション** で MetaAI に投入（コンテキスト持ち越し禁止）
4. **Excel 納品列**: Category / Outcome / Prompt / 試行回数 / 成功率 / 状態
5. **本命 5 個（#2 / #4 / #5 / #6 / #7）を優先検証**。5 個合格で提出ラインを満たすため、本命の合格を最優先
6. **余力検証 2 個（#1 / #3）は本命検証完了後**。本命に不合格が出た場合の差し替え候補としても機能
7. **適用される成果のみ提出**（7 個全部出す必要はない、Discord 運用回答 L1502-1504）

---

## FlipGravity 固有の注意点

| 項目 | 注意 |
|---|---|
| **Canvas座標系** | Portrait 390×844、cy=100(天井)/cy=500(床)/cy=300(中央)、1 unit = 80px |
| **NoesisGUI 制約** | `Image.Source` 動的バインド不可、`Border.Background` の `ImageBrush.ImageSource` を使用 |
| **PLAYER_SIZE 変更** | FlipGravityConstants の `PLAYER_SIZE` を変えたら FlipGravity.xaml のプレイヤー Border の Width/Height/Margin/RotateTransform を手動同期する必要あり |
| **ハート UI** | `INITIAL_LIVES` を増減する際は XAML 側のハート表示スロットの数も連動させる |
| **背景タイル幅** | `BG_TILE_W = 844 × 画像幅 / 画像高さ` を背景差し替え時に **生成画像の実寸から再計算** すること（決め打ち値や旧値の流用は NG）。画像生成 API はサイズ指定不可のため、生成後に `understand_image` で実寸を取得して計算する。詳細は [Assistant/skills/bg-aspect-fit/](../Assistant/skills/bg-aspect-fit/bg-aspect-fit.md) パイプラインに準拠。`BG_TILE_STEP` は `BG_TILE_W - 2` の派生値で手動編集不要 |
| **オーディオ命名** | AudioManager の名前マッチは小文字部分一致（`doubleflip` を `flip` より先に判定）。新規追加時は `more specific first` 原則を守る |
| **永続化** | High Score と Tutorial Done は `pvar_fg_highscore` / `pvar_fg_tutorial_done` で PlayerVariablesService 経由保存。Constants 変更時は破壊しないこと |

---

## 5 個選定ログ（2026-05-22）

候補 7 個を 3 軸でスコアリングし、社内アンケート CSV 実証を加味して本命 5 個と余力検証 2 個に分割した記録。

### 選定軸

| 軸 | 意味 | ★ が多い = |
|---|---|---|
| **実装難度** | AI が外しやすい度合い。失敗の余地はスキル投入の余地でもある | AI が失敗しやすい / スキル化価値が高い |
| **創造性** | 他プロジェクトに無い独自性・尖り | 独自性が高い |
| **打鍵蓋然性** | クリエイターが実際にリミックスプロンプトとして打鍵する蓋然性 | 実需が大きい |

CSV 実証を加味する判断順序: **CSV ゴールデン候補明記 > CSV 失敗実績 > CSV 打鍵実績 > 既存 3 軸 > 合格保険**

### スコア一覧

| # | カテゴリ | 実装難度 | 創造性 | 打鍵蓋然性 | 区分 |
|---|---|---|---|---|---|
| 1 | Game Rules / Difficulty | ★ | ★★ | ★★★★★ | 余力 |
| 2 | Scoring / Lives | ★★ | ★★ | ★★★★ | **本命** |
| 3 | Pattern | ★★★ | ★★★★★ | ★★★★ | 余力 |
| 4 | Player Physics | ★★ | ★★★★ | ★★★★★ | **本命** |
| 5 | New Ability / Item | ★★★★ | ★★★★ | ★★★ | **本命** |
| 6 | Environment / Visual | ★★★★ | ★★★ | ★★★★★ | **本命** |
| 7 | Audio | ★★★★ | ★★★ | ★★★★★ | **本命** |

### CSV 実証（`ゲームレミックスアンケート - 結果 (1).csv` FlipGravity 行 14 件集計）

| # | カテゴリ | 言及件数 | 失敗件数 | ゴールデン候補明記 |
|---|---|---|---|---|
| 1 | Game Rules / Difficulty | **0** | 0 | - |
| 2 | Scoring / Lives | 2 | 0 | - |
| 3 | Pattern | 1 | 0 | - |
| 4 | Player Physics | 2 | 0 | ◎ L24「新主人公（弾発射）」/ L25「新主人公（残機獲得）」 |
| 5 | New Ability / Item | 4 | 1 | ◎ L26「動きが遅くなるアイテム」 |
| 6 | Environment / Visual | **6** | **4** | ◎ L28「恐竜化（AI テンプレート候補）」/ L30「うんこ敵（テンプレート対象）」 |
| 7 | Audio | 1 | 1 | - |

**失敗パターン分析**:
- #6 Environment の 4 件失敗は全てキャラ・敵の画像生成系（L22 kawaii 女の子 / L28 恐竜 / L30 うんこ / L31 蜘蛛）。「一枚絵で走らない」「進行方向が逆」「背景透過されない」がパターン
- #7 Audio の 1 件失敗（L27 雷アイテム音声追加）は AudioManager 4 層同期 typo の silent failure
- #5 New Ability の 1 件失敗（L23 無敵 + 巨大化 + 虹色）は複合要求の実用レベル未達

### 本命 5 個の選定理由

- **#2 Scoring / Lives**: CSV 言及 2 件 全成功 + 実装難度 ★2 で確実な合格保険。失敗余地は薄いが取りこぼし防止枠として本命入り
- **#4 Player Physics**: CSV で L24 / L25「新主人公追加」がゴールデン候補として明記。物理パラメータ単独調整より「新主人公（新メカニクス）追加」方向に Level 3 を拡張する余地大
- **#5 New Ability / Item**: CSV 言及 4 件で打鍵実証強い + L26 ゴールデン候補明記 + L23 複合要求の失敗はスキル化余地
- **#6 Environment / Visual**: CSV 最頻打鍵（6 件）+ 最頻失敗（4 件）+ 「AI テンプレート候補」明記 2 件。FlipGravity の **スキル投入余地最大** カテゴリ
- **#7 Audio**: CSV silent failure 実証あり。mole3 と同じ AudioManager 4 層同期パターンで、既存スキル価値実証材料

### 余力検証 2 個の選定理由

- **#1 Game Rules / Difficulty**: 既存 3 軸では打鍵蓋然性 ★5 と評価したが **CSV 言及ゼロ** で実需証明なし。実装難度 ★1 で確実な合格保険として温存。本命に不合格が出た場合の差し替え候補
- **#3 Pattern**: 創造性 ★5（最高） + Snackable「最も影響力の大きいバリエーション」直撃だが CSV 言及 1 件のみで打鍵実証は薄い。独自性指標として温存、不合格でも提出可能性が残る

### 不採用判断の要点

- **#1 Game Rules の評価覆し**: 既存 3 軸では打鍵蓋然性 ★5 だったが、CSV では難易度系の単体プロンプトが一切打鍵されていない。「もっと速く」「もっと難しく」は複合要求の一部としてのみ現れる可能性が高く、独立したリミックスとしての実需は薄い → 余力降格
- **#3 Pattern の評価覆し**: 創造性最高だが CSV で「ステージ追加」が L19 の 1 件のみ。座標系（cy=100/300/500、1unit=80px）の理解を要する具体プロンプトは中級者寄りで、初回打鍵対象としては薄い → 余力降格
- **「新主人公追加」の再分類**: CSV の L24 / L25 は #4 と #5 の中間。物理パラメータ単独調整（既存 #4 Level 3）よりも「新主人公（新メカニクス）追加」方向の Level 3 拡張を推奨。検証時にどちらが成功率高いか比較し、提出時は成功率の高い方を採用

---

## 関連リンク

- [プロジェクト全体仕様](../Docs/PROJECT_SUMMARY.md)
- [タスクボード](../Docs/TASK_BOARD.yaml)
- [メインゲームロジック](../Scripts/FlipGravity.ts)
- [ゲーム定数](../Scripts/FlipGravityConstants.ts)
- [UI レイアウト](../Scripts/FlipGravity.xaml)
- [オーディオマネージャ](../Scripts/AudioManager.ts)
