---
name: customizing-scoring-lives
description: FlipGravity のスコアシステム (コイン報酬・距離スコア倍率) と残機システム (初期ライフ数・無敵時間) を変更する。「コインのスコアを N 倍に」「ライフを N 個に」「無敵時間を N 秒に」といったリクエストに対応。
include: as_needed
agents: [scripting]
---

# customizing-scoring-lives

クリエイターが FlipGravity のスコア・ライフをリミックスするときに参照するスキル。

## 触る場所

すべて `Scripts/FlipGravityConstants.ts` の 1 ファイル完結。

```ts
export const COIN_SCORE = 100;          // コイン取得時の加算スコア
export const DISTANCE_SCORE_MULT = 10;  // 距離スコア倍率
export const INITIAL_LIVES = 3;         // 開始時残機数 (1〜3 のみ可)
export const INVULN_DURATION = 1.5;     // 被弾後の無敵時間 (秒)
```

## 変更可能範囲

| 定数 | 範囲 | 備考 |
|---|---|---|
| `COIN_SCORE` | 50〜5000 | 単独定数。他箇所への影響なし |
| `DISTANCE_SCORE_MULT` | 1〜100 | 経過時間 × 倍率が距離スコアに加算 |
| `INITIAL_LIVES` | **1〜3 のみ** | 4 以上は要 PNG 拡張 (下記制約参照) |
| `INVULN_DURATION` | 0.5〜5.0 | 4 秒以下推奨 (長すぎると体感しにくい) |

## INITIAL_LIVES > 3 にしたい場合の手順

`images/heart_0.png`〜`heart_3.png` の 4 段階しか用意されていないため、4 以上に増やすには:

1. `images/heart_4.png` 以上の新規 PNG を追加 (`heart_3.png` を雛形にハートを 1 個増やしたバリエーション)
2. `Scripts/FlipGravity.ts` の `HEART_TEX` 配列を拡張:
   ```ts
   const TEX_HEART_4 = new TextureAsset('@images/heart_4.png');
   const HEART_TEX = [TEX_HEART_0, TEX_HEART_1, TEX_HEART_2, TEX_HEART_3, TEX_HEART_4];
   ```
3. `Scripts/FlipGravity.ts:updateHeartUI()` の clamp 上限を引き上げ:
   ```ts
   const idx = Math.max(0, Math.min(HEART_TEX.length - 1, this.lives));
   ```

3 ステップとも忘れずに同時実行すること。

## 典型プロンプト → 変更パターン

- 「コインのスコアを 5 倍に」 → `COIN_SCORE = 100 → 500`
- 「ライフを 5 個に」 → 上記の PNG/HEART_TEX 拡張手順 + `INITIAL_LIVES = 5`
- 「無敵時間を長く」 → `INVULN_DURATION = 1.5 → 2.5〜3.0`

## 関連

- `Scripts/FlipGravityConstants.ts` — 全定数の本体
- `Scripts/FlipGravity.ts:updateHeartUI()` — ハート UI 切替ロジック
- `Docs/PROJECT_SUMMARY.md` — Known Constraints セクションに同じ警告あり
