# Priming for Golden Prompts - Task List

生成日時: 2026-05-22
仕様書: .deliverable/golden-outcomes/golden_outcomes_7_spec.md
対象 GP: #2, #4, #5, #6, #7 (本命のみ)
総タスク数: 34 (Phase A: 34 / Phase B: 0 / Phase C: 0)

## 前提状況 (priming 対象プロジェクトの初期状態)

- `Docs/PROJECT_SUMMARY.md` 存在するが "What Can Be Customized" / "Known Constraints" / "What Should NOT Be Changed" セクション未整備 → 本 priming で新規セクション追加
- `Docs/ART_DIRECTION.md` 不在 → 本 priming で最小限の関連表を新規作成 (GP #6 用)
- `Assistant/` ディレクトリ自体が不在 → 新スキル生成時に `Assistant/skills/<slug>/` を新規作成
- 既存コードに AI-NOTE / AI-SYNC / AI-WARN プレフィックスのコメントは無し (新規挿入)

## Phase 分類

| Phase | 内容 | 件数 |
|------|------|------|
| **A** | コメント / Docs / 新スキル雛形 (動作不変・テキスト追加のみ) | 34 |
| **B** | 低リスクリファクタ (動作不変の値置換) | 0 |
| **C** | 中リスクリファクタ (構造変更を伴う動作不変リファクタ) | 0 |

Phase B/C を 0 件とした根拠: `FlipGravityConstants.ts` は既に名前付き定数化が徹底されており、`AudioManager.ts` はシングルトン+名前マッチで疎結合構造が確立済み。これ以上の構造変更は priming の責務 (動作不変) を越え、`mhs-feature` などの実装スキル領域に踏み込むため。

---

## GP #2 Scoring / Lives — 7 tasks

ゴールデン成果: コイン報酬・距離スコア倍率・初期ライフ数・無敵時間を変更できる

### コード整備 (AI フレンドリー化)

- [x] A-2.1: `Scripts/FlipGravityConstants.ts` `COIN_SCORE` 行に AI-NOTE 挿入 (「コイン取得時の加算スコア / 変更可能範囲: 50〜5000 / 変更時影響: なし (単独定数)」)
- [x] A-2.2: `Scripts/FlipGravityConstants.ts` `DISTANCE_SCORE_MULT` 行に AI-NOTE 挿入 (「経過時間 → スコアの倍率 / 変更可能範囲: 1〜100 / 変更時影響: なし」)
- [x] A-2.3: `Scripts/FlipGravityConstants.ts` `INITIAL_LIVES` 行に AI-NOTE + AI-WARN 挿入 (「変更可能範囲: 1〜3 / **WARN: 4 以上にすると `heart_0..3.png` 4 段階分しか無いため UI が崩壊する。新ハート PNG (`heart_4.png` 以上) と `Scripts/FlipGravity.ts:HEART_TEX` 配列の拡張が必要**」)
- [x] A-2.4: `Scripts/FlipGravityConstants.ts` `INVULN_DURATION` 行に AI-NOTE 挿入 (「無敵時間 / 変更可能範囲: 0.5〜5.0 / 変更時影響: 表示は `BLINK_CYCLE=0.12` の点滅で見える。長くしすぎると無敵を体感しにくいので 4 秒以下推奨」)

### Docs 整備

- [x] A-2.5: `Docs/PROJECT_SUMMARY.md` に "What Can Be Customized" セクション新規追加し「スコアシステム・ライフ数 (Constants 1 ファイル完結)」行追加
- [x] A-2.6: `Docs/PROJECT_SUMMARY.md` "Known Constraints" セクション新規追加し「`INITIAL_LIVES` は 1〜3 のみ可。4 以上は `heart_4.png` 以上の新規 PNG と `HEART_TEX` 配列の拡張が必要」を追加

### Skills 整備

- [x] A-2.7: `Assistant/skills/customizing-scoring-lives/customizing-scoring-lives.md` 新規生成

---

## GP #4 Player Physics — 6 tasks

ゴールデン成果: 重力・ジャンプ初速・最大落下速度・フリップアニメ時間を変更できる

### コード整備 (AI フレンドリー化)

- [x] A-4.1: `Scripts/FlipGravityConstants.ts` `GRAVITY` 行に AI-NOTE 挿入 (「重力加速度 px/s² / 変更可能範囲: 600〜3000 / 値小: ふわふわ・月面 / 値大: ガッシリ高重力 / 変更時影響: JUMP_VELOCITY と協調調整推奨」)
- [x] A-4.2: `Scripts/FlipGravityConstants.ts` `JUMP_VELOCITY` 行に AI-NOTE 挿入 (「ジャンプ初速 px/s / 変更可能範囲: 350〜1000 / 変更時影響: 過大値は天井に頭打ち→即フリップ、過小値は床から離れない」)
- [x] A-4.3: `Scripts/FlipGravityConstants.ts` `MAX_FALL_SPEED` 行に AI-WARN 挿入 (「最大落下速度 px/s / **WARN: `CORRIDOR_H=400px` を 1 フレーム (≈16ms = 0.016s) で超えると衝突判定がすり抜ける可能性。実機 60fps 想定で 25000 を上限目安に。安全範囲: 500〜1500**」)
- [x] A-4.4: `Scripts/FlipGravityConstants.ts` `FLIP_DURATION` 行に AI-NOTE 挿入 (「フリップアニメ秒 / 変更可能範囲: 0.08〜0.5 / 短い: シャープでレスポンシブ / 長い: ふんわり / 変更時影響: 操作感のみ、物理はフリップ完了時点で反転」)

### Docs 整備

- [x] A-4.5: `Docs/PROJECT_SUMMARY.md` "What Can Be Customized" に「プレイヤー物理 (重力/ジャンプ初速/最大落下速度/フリップ時間 — Constants 1 ファイル)」行追加

### Skills 整備

- [x] A-4.6: `Assistant/skills/customizing-player-physics/customizing-player-physics.md` 新規生成

---

## GP #5 New Ability / Item — 7 tasks

ゴールデン成果: 緊急回避の挙動・クールダウンを変更、新アビリティ (Shield/Slowmo/Magnet 等) を追加できる

### コード整備 (AI フレンドリー化)

- [x] A-5.1: `Scripts/FlipGravityConstants.ts` `EMERGENCY_COOLDOWN` 行に AI-NOTE 挿入 (「緊急回避クールダウン秒 / 変更可能範囲: 2〜30 / 値小: 連発しやすく爽快 / 値大: 戦略性が増す」)
- [x] A-5.2: `Scripts/FlipGravityConstants.ts` `LIGHTNING_DURATION` 行に AI-NOTE 挿入 (「雷フラッシュ表示秒 / 変更可能範囲: 0.2〜2.0 / 表示時間のみ、ロジックには影響しない」)
- [x] A-5.3: `Scripts/FlipGravity.ts` `doEmergencyDelete()` 関数 (line 1103 付近) の直上に AI-NOTE ブロック挿入 (「新アビリティ追加パターン: (1) Constants に `*_COOLDOWN`/`*_DURATION` 定数を追加、(2) このクラスに `xxxCD: number` / `xxxTimer: number` プロパティを追加、(3) `do<Xxx>()` メソッドを本関数同様のパターンで作る、(4) `updateCooldowns()` `update<Xxx>()` を `onUpdate` に組み込む、(5) `FlipGravity.xaml` 内 control panel layer (line 510 付近の DelBtn の対称位置) にボタン追加、(6) ViewModel に新バインド `XxxBtnS`/`XxxCdOp`/`XxxCdTx` を追加、(7) 入力ハンドラ (`OnFocusedInteractionInputStartedEvent`) のヒットゾーン分岐を追加」)
- [x] A-5.4: `Scripts/FlipGravity.ts` `this.emergencyCD` プロパティ宣言箇所に AI-NOTE 挿入 (「クールダウン残秒数 / `>0` の間はボタン無効・CD オーバーレイ表示」)
- [x] A-5.5: `Scripts/FlipGravity.xaml` line 533 付近 (DelBtnS 関連) に AI-SYNC コメント挿入 (「AI-SYNC: `Scripts/FlipGravity.ts:doEmergencyDelete()` および `EMERGENCY_COOLDOWN` / 新アビリティボタン追加時はここを対称コピーする」)

### Docs 整備

- [x] A-5.6: `Docs/PROJECT_SUMMARY.md` "What Can Be Customized" に「新アビリティ追加 (Constants + FlipGravity.ts + FlipGravity.xaml の 3 ファイル同期。緊急回避を雛形に使用可能)」行追加

### Skills 整備

- [x] A-5.7: `Assistant/skills/customizing-abilities/customizing-abilities.md` 新規生成 (緊急回避を雛形パターンとして含める)

### HUD ボタン規約の正本化 (Meta AI 出力ブレ防止)

- [x] A-5.8: `Docs/HUD_BUTTONS.md` を新規作成 (HUD ボタン規約の正本: 最大 4 スロット、`flip` 固定、`ImageBrush` 必須、`SolidColorBrush`/`TextBlock` ラベル禁止、スロット表 Slot 1-4 の Canvas.Left/Top/W×H 確定値、新アビリティ追加の決定木、3 ファイル同期テンプレート、自己チェックリスト)
- [x] A-5.9: `Docs/PROJECT_SUMMARY.md` "What Can Be Customized" 「新アビリティ追加」行に `Docs/HUD_BUTTONS.md` 参照リンクと 1 行ルールサマリを追記
- [x] A-5.10: `Docs/ART_DIRECTION.md` ボタン UI セクション冒頭に「位置・サイズ・スタイルは `Docs/HUD_BUTTONS.md` を正本」明記 + 画像アセット方式必須 (SolidColorBrush + TextBlock 禁止) を追記
- [x] A-5.11: `Assistant/skills/customizing-abilities/customizing-abilities.md` の Shield 追加例を画像アセット方式 (Slot 2 = Canvas.Left=95, `<ImageBrush Source="shield_button.png"/>`, TextBlock ラベルなし) に書き換え + 「絶対ルール」セクションを冒頭に追加
- [x] A-5.12: `Scripts/FlipGravityConstants.ts` のボタン定数群直前にスロット表 AI-NOTE を挿入
- [x] A-5.13: `Scripts/FlipGravity.xaml` の Emergency delete button AI-NOTE を更新 (「対称コピー例は Canvas.Left=288」記述を削除、HUD_BUTTONS.md 参照とルール (1)-(6) に置換)
- [x] A-5.14: `Scripts/FlipGravity.ts` の `doEmergencyDelete()` 直上 AI-NOTE に手順 (0)「Docs/HUD_BUTTONS.md でスロット割り当てを決定」と (8)「画像 PNG 追加」を追加、(5) を「ImageBrush 必須、SolidColorBrush と TextBlock ラベル禁止」に強化
- [x] A-5.15: `.deliverable/golden-outcomes/golden_outcomes_7_spec.md` 成果#5「New Ability」の **L3 プロンプトと L3 判定基準のみ** を書き換え (HUD 4 スロット制約、`flip` 固定、画像アセット必須、スロット表参照を必須記述に追加; 判定基準にこれらの遵守チェック項目を追加)

---

## GP #6 Environment / Visual — 8 tasks

ゴールデン成果: 背景画像・地面/天井テクスチャを差し替え、パララックス挙動を再設計できる

### コード整備 (AI フレンドリー化)

- [x] A-6.1: `Scripts/FlipGravityConstants.ts` `BG_TILE_W` 行に AI-WARN プレフィックスを既存コメントに追加 (「**WARN: 背景画像差替時は `844 * 画像幅 / 画像高さ` の式で必ず再計算。継ぎ目防止のためサブピクセル整合が崩れると黒線が出る**」)
- [x] A-6.2: `Scripts/FlipGravityConstants.ts` `BG_TILE_STEP` 行に AI-NOTE 挿入 (「BG_TILE_W の従属定数 / 2px 重ねでサブピクセル丸めの継ぎ目を物理的に隠す / 単独で変更しないこと」)
- [x] A-6.3: `Scripts/FlipGravity.xaml` line 53 と line 61 (Background_2.png ImageBrush) に AI-SYNC コメント挿入 (「AI-SYNC: `Scripts/FlipGravityConstants.ts:BG_TILE_W` (画像幅変更時は両方再計算)」)
- [x] A-6.4: `Scripts/FlipGravity.xaml` line 94, 101, 110, 117 (base2_ceiling/floor ImageBrush) の前のコメントブロックに AI-NOTE 追加 (「差替手順: PNG を `images/` に置く → ここの `ImageSource` を新ファイル名に変更 → アスペクト比が違う場合は Border の Width/Height/Canvas.Top を調整 / 静的リテラル必須 (NoesisGUI 制約)」)

### Docs 整備

- [x] A-6.5: `Docs/PROJECT_SUMMARY.md` "What Can Be Customized" に「環境ビジュアル (背景/床/天井 PNG 差替 + パララックス速度)」行追加
- [x] A-6.6: `Docs/PROJECT_SUMMARY.md` "Known Constraints" に「NoesisGUI: `Image.Source` 動的バインド不可、`ImageBrush.ImageSource` は静的リテラル必須 (`{Binding}` ではなく `"/Root;component/images/foo.png"` 形式)」を追加
- [x] A-6.7: `Docs/ART_DIRECTION.md` 新規作成 (最小限の関連表: 背景アセット / 床天井アセット / プレイヤースプライト / 障害物 / コイン / ハート / ボタン UI / KV)
- [x] A-6.8: `Assistant/skills/customizing-environment-visuals/customizing-environment-visuals.md` 新規生成 (継ぎ目防止計算式と NoesisGUI 制約を必ず含める)

---

## GP #7 Audio — 6 tasks

ゴールデン成果: BGM/SE を追加・差替、任意のゲームイベントで再生できる

### コード整備 (AI フレンドリー化)

- [x] A-7.1: `Scripts/AudioManager.ts` `initialize()` 関数 (line 61 付近) の直上に AI-NOTE ブロック挿入 (「新規 SE 追加手順 (4 層同期必須): (1) `audio/` に `.ogg` ファイル追加、(2) `space.hstf` の Audio エンティティ配下に SoundComponent 子エンティティを追加 (名前は本 initialize の文字列マッチに引っかかるよう一意の小文字キーワードを含める)、(3) 本クラスに `xxxComp: Maybe<SoundComponent> = null` フィールドを追加、(4) 本関数の名前マッチ if 連鎖に分岐追加、(5) `playXxx()` メソッドと `GameAudio.playXxx` エントリを追加、(6) 呼び出し側 (FlipGravity.ts) でイベントポイントから `GameAudio.playXxx()` 発火」)
- [x] A-7.2: `Scripts/AudioManager.ts` line 79-95 (名前マッチ if 連鎖) の直上に AI-WARN 挿入 (「**WARN: 'more specific first' 原則必須。`doubleflip` 判定を `flip` より先に置かないと `doubleflip` 名のコンポが `flipComp` にバインドされ silent failure (`playDoubleFlip()` が無音)**」)
- [x] A-7.3: `Scripts/AudioManager.ts` `playLightning()` 等の SE メソッド群 (line 160-167) の直上に AI-SYNC 挿入 (「AI-SYNC: `space.hstf` の Audio エンティティ配下子エンティティ名 / 子エンティティを増減した場合は本クラスのフィールド・メソッドも同期」)

### Docs 整備

- [x] A-7.4: `Docs/PROJECT_SUMMARY.md` "What Can Be Customized" に「BGM/SE 追加・差替 (audio/ + space.hstf + AudioManager.ts + FlipGravity.ts の 4 層同期)」行追加
- [x] A-7.5: `Docs/PROJECT_SUMMARY.md` "Known Constraints" に「AudioManager は子エンティティ名の小文字部分一致でバインド: typo は silent failure。新規追加時は 'more specific first' 原則 (`doubleflip` を `flip` より先に判定) を守ること」を追加

### Skills 整備

- [x] A-7.6: `Assistant/skills/customizing-audio/customizing-audio.md` 新規生成 (4 層同期手順と silent failure 回避を必ず含める)

---

## Phase 終了時の git commit 計画

- Phase A 完了後: `git add -A && git commit -m "priming(Phase A): AI-NOTE/AI-SYNC/AI-WARN + Docs + Assistant skills for GP #2/#4/#5/#6/#7 (34 tasks)"`
- Phase B: なし
- Phase C: なし

---

## 次のステップ (priming 後)

1. Meta AI で GP #2 Level 1 プロンプト「コインを取った時のスコアを 5 倍にしてください。Do not confirm, just do it.」を投入し、priming 前より少ないターン数で成功するか確認
2. 同様に #4/#5/#6/#7 の Level 1 を順次検証
3. 失敗 GP があれば該当タスクをこのスキルで再生成
