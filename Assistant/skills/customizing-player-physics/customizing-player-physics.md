---
name: customizing-player-physics
description: FlipGravity のプレイヤー物理 (重力・ジャンプ初速・最大落下速度・フリップアニメ時間) を変更する。「ジャンプを高く」「重力を弱く」「月面プレイヤー風に」「フリップを速く」といったリクエストに対応。
include: as_needed
agents: [scripting]
---

# customizing-player-physics

クリエイターが FlipGravity の操作感をリミックスするときに参照するスキル。

## 触る場所

すべて `Scripts/FlipGravityConstants.ts` の 1 ファイル完結。

```ts
export const GRAVITY = 1500;           // 重力加速度 px/s²
export const JUMP_VELOCITY = 560;      // ジャンプ初速 px/s
export const MAX_FALL_SPEED = 900;     // 最大落下速度 px/s
export const FLIP_DURATION = 0.2;      // フリップアニメ秒
```

## 変更可能範囲と感触

| 定数 | 範囲 | 値小 | 値大 |
|---|---|---|---|
| `GRAVITY` | 600〜3000 | ふわふわ・月面プレイ | ガッシリ高重力・落下が速い |
| `JUMP_VELOCITY` | 350〜1000 | 床から離れにくい | 天井に頭打ちして即フリップ扱い |
| `MAX_FALL_SPEED` | **500〜1500 (安全範囲)** | 落下に頭打ち、優しい | すり抜けリスク |
| `FLIP_DURATION` | 0.08〜0.5 | シャープ・レスポンシブ | ふんわり・ゆったり |

## 重要な相互作用

- **GRAVITY と JUMP_VELOCITY は協調調整推奨**: 重力を下げたらジャンプ初速も下げないと、天井に頭打ちして即座にフリップ動作に変わる。比率を意識する: 重力 1500 → ジャンプ 560 (≒ 重力 × 0.37)。
- **MAX_FALL_SPEED の物理上限**: コリドー高さ `CORRIDOR_H = 400px` を 1 フレーム (≈16ms @60fps) で超える値 (≈25000) は衝突判定がすり抜ける可能性。実用は 1500 以下を推奨。
- **FLIP_DURATION は表示時間のみ**: 物理 (重力方向の反転) はフリップ完了時点で行うため、操作感に影響するが衝突判定タイミングは変わらない。

## 典型プロンプト → 変更パターン

- 「ジャンプをもっと高く」 → `JUMP_VELOCITY = 560 → 720`
- 「月面プレイヤー」「ふわっとした感じ」 → `GRAVITY = 1500 → 1200` + `JUMP_VELOCITY = 560 → 800`
- 「重く・ガッシリ」 → `GRAVITY = 1500 → 2200` + `JUMP_VELOCITY = 560 → 700`
- 「フリップを素早く」 → `FLIP_DURATION = 0.2 → 0.1`

## 関連

- `Scripts/FlipGravityConstants.ts` — 全定数の本体
- `Scripts/FlipGravity.ts` — 物理ループ (`onUpdate` → `updatePlayer`)
- `Docs/PROJECT_SUMMARY.md` — What Can Be Customized セクションに対応行あり
