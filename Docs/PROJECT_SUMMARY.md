# FlipGravity - Project Summary

## Overview
FlipGravity is a side-scrolling endless runner game ported to Meta Horizon Studio. Players tap to flip gravity, jump, and use emergency abilities to avoid obstacles and collect coins.

## Game Mechanics
- **Gravity Flip**: Tap to reverse gravity direction (with mid-air double flip)
- **Jump**: Standard jump when grounded
- **Emergency Delete**: Clears all obstacles with a lightning effect (cooldown-based)
- **Lives System**: Players have 3 lives with temporary invulnerability after taking damage
- **Difficulty Scaling**: Speed increases over time with level thresholds
- **Scoring**: Distance-based scoring plus coin collection bonuses

## Persistence
- **High Score**: Persisted across sessions using PlayerVariablesService (`pvar_fg_highscore`)
- **Tutorial Completion**: Persisted so the tutorial only shows on the player's first session (`pvar_fg_tutorial_done`)
- **Mechanism**: Server loads player variables on join, broadcasts to client via NetworkEvent. Client sends save requests via NetworkEvent when high score updates or tutorial completes.

## UI
- Custom UI (XAML-based) with slot-based rendering for obstacles, coins, particles, and popups
- Portrait layout (390×844 canvas)
- Screens: Title, Playing (HUD + controls), Game Over
- **God Mode**: Hidden debug mode activated by tapping top-right corner 5 times. Shows "GOD MODE" indicator and a "RESET DATA" button that clears high score and tutorial persistence. Deactivated when returning to title.

## Audio
- Background music for title, playing, and result screens
- Sound effects for actions (flip, jump, coin, death, lightning, speed-up)

## What Can Be Customized
クリエイターがリミックスで一般的に変更する領域とエントリーポイント:

- **スコアシステム・ライフ数** — `Scripts/FlipGravityConstants.ts` の `COIN_SCORE` / `DISTANCE_SCORE_MULT` / `INITIAL_LIVES` / `INVULN_DURATION`。Constants 1 ファイル完結。
- **プレイヤー物理** — `Scripts/FlipGravityConstants.ts` の `GRAVITY` / `JUMP_VELOCITY` / `MAX_FALL_SPEED` / `FLIP_DURATION`。Constants 1 ファイル完結。
- **新アビリティ追加** — `Scripts/FlipGravityConstants.ts` + `Scripts/FlipGravity.ts` + `Scripts/FlipGravity.xaml` の 3 ファイル同期。緊急回避 (`doEmergencyDelete`) を雛形パターンとして使用可能。**HUD ボタン規約は [Docs/HUD_BUTTONS.md](HUD_BUTTONS.md) を正本とすること** (最大 4 スロット、`flip` 固定、`ImageBrush` 必須、5 個目追加禁止)。
- **環境ビジュアル** — `images/` 配下の `Background_2.png` / `base2_floor.png` / `base2_ceiling.png` の生成・差し替え・テーマ変更は **必ず [Assistant/skills/bg-aspect-fit/bg-aspect-fit.md](../Assistant/skills/bg-aspect-fit/bg-aspect-fit.md) のパイプライン** (`generate_gameplan_image_bulk` → `make_image_tileable` → `get_image_tile_score` → `understand_image`) で実行する。`generate_image_bulk` 単体使用は禁止 (アスペクト比崩壊・継ぎ目露出を招く)。同期先は `Scripts/FlipGravity.xaml` の `ImageBrush.ImageSource` と `Scripts/FlipGravityConstants.ts` の `BG_TILE_W` / `BG_PARALLAX`。
- **BGM/SE 追加・差替** — `audio/` 配下の `.ogg` + `space.hstf` の SoundComponent 子エンティティ + `Scripts/AudioManager.ts` + `Scripts/FlipGravity.ts` (呼び出し側) の 4 層同期。
- **難易度カーブ** — `Scripts/FlipGravityConstants.ts` の `SCROLL_SPEEDS` / `SPAWN_INTERVALS` / `LEVEL_THRESHOLDS` (5 要素配列を 3 本)。
- **障害物パターン** — `Scripts/FlipGravityConstants.ts` の `PATTERNS` 配列 (`level` / `weight` / `obstacles` / `coins`)。Canvas 座標系: cy=100(天井)/cy=300(中央)/cy=500(床)、1 unit = 80px。

## Known Constraints
変更時に踏みやすい技術制約・ガード条件:

- **`INITIAL_LIVES` は 1〜3 のみ** — `images/heart_0.png`〜`heart_3.png` の 4 段階しか PNG が無いため、4 以上に増やす場合は (1) `heart_4.png` 以上の新規 PNG 追加、(2) `Scripts/FlipGravity.ts:HEART_TEX` 配列の拡張、(3) `updateHeartUI()` の clamp 上限 (現状 3) 引き上げ、の 3 点を同時修正する必要がある。
- **NoesisGUI: `ImageBrush.ImageSource` は静的リテラル必須** — `Image.Source` の動的バインド (`{Binding}`) は不可。背景や障害物の画像を「動的に差し替える」UI 設計は採用できないため、ImageSource は `"/Root;component/images/foo.png"` 形式の固定文字列で書く。
- **AudioManager は子エンティティ名の小文字部分一致でバインド** — typo は silent failure (無音)。新規追加時は **"more specific first" 原則** を守ること (例: `doubleflip` 判定を `flip` より先に置かないと `doubleflip` 名コンポが `flipComp` にバインドされる)。
- **背景タイル幅の整合** — `BG_TILE_W = 844 * 画像幅 / 画像高さ` の式が崩れると継ぎ目に黒線/白線が出る。**画像差替は [Assistant/skills/bg-aspect-fit/bg-aspect-fit.md](../Assistant/skills/bg-aspect-fit/bg-aspect-fit.md) 必須** (`generate_image_bulk` 単体使用は禁止)。スキルが `understand_image` で実寸取得 → BG_TILE_W を自動再計算するため、決め打ち値 (`844` など) は使わない。
- **`PLAYER_SIZE` 変更は XAML 手動同期** — XAML の Border の Width/Height/Margin/RotateTransform は定数バインド不可。`Scripts/FlipGravity.xaml` のプレイヤー Border を手動で同じ値に更新する必要がある。
- **`MAX_FALL_SPEED` 上限** — `CORRIDOR_H=400px` を 1 フレーム (≈16ms @60fps) で超える値にすると衝突判定がすり抜ける可能性。安全範囲は 500〜1500 程度。

## What Should NOT Be Changed
リミックスでも壊さない方が良い構造:

- **永続化キー名 (`pvar_fg_highscore` / `pvar_fg_tutorial_done`)** — 既存プレイヤーのハイスコアとチュートリアル状態が消える。
- **`CANVAS_W=390` / `CANVAS_H=844` (Portrait 390×844)** — XAML 全レイアウトがこの数値に依存。変えると Viewbox 内のすべての Canvas 座標が破綻する。
- **コリドー境界 (`CEILING_Y=100` / `FLOOR_Y=500`)** — すべてのパターン (PATTERNS 配列の cy 値) と衝突判定がこの座標系に依存。
- **`AudioManager` のシングルトン構造** — 子エンティティ名前マッチ方式は MHS の `@editor` バインド不要というメリットがあるため、これを別パターンに置き換える理由は通常ない。
- **`FlipGravityAudioComponent` の `OnEntityStartEvent` 購読** — space.hstf 側で Audio エンティティに本コンポーネントを付けている前提なので、リネーム/削除は実機で音が出なくなる。
