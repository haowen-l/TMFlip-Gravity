# 要件: もぐら叩き時の変形（スカッシュ）エフェクト

## ゴール

もぐらを叩いた瞬間に「叩かれた」感を演出するため、やられもぐら画像にスカッシュ＆ストレッチ変形アニメーションを追加する。現在は画像が切り替わるだけで物理的インパクトが不足しているため、一瞬つぶれてから戻る変形で「叩いた手応え」を表現する。

## 現状

- もぐらを叩くと `MoleXXVisible = false` → `WhackedXXVisible = true` で画像が切り替わる
- やられもぐら (`mole_whacked.png`) は 102x102px の Border で、固定サイズで表示
- 0.6秒後に `WhackedXXVisible = false` で消える
- 画像切り替え以外のビジュアルフィードバックがない

## 実装すべき機能

### スカッシュ＆ストレッチ変形

叩かれた瞬間に、やられもぐら画像に以下の変形を適用する:

1. **スカッシュ（潰れ）フェーズ** (0〜0.08秒): 横に広がり縦に潰れる
   - ScaleX: 1.0 → 1.4
   - ScaleY: 1.0 → 0.5
2. **バウンス（跳ね返り）フェーズ** (0.08〜0.20秒): 縦に伸びて横が縮む
   - ScaleX: 1.4 → 0.9
   - ScaleY: 0.5 → 1.1
3. **安定フェーズ** (0.20〜0.30秒): 元のサイズに戻る
   - ScaleX: 0.9 → 1.0
   - ScaleY: 1.1 → 1.0
4. **静止** (0.30秒以降): 通常サイズで表示（残りの hitTimer 消化まで）

## 実装方針

- TypeScript 駆動: ViewModel に各スロットの ScaleX/ScaleY プロパティを追加
- XAML: やられもぐら Border に `RenderTransform` の `ScaleTransform` をバインド
- `updateMoles()` 内で hitTimer の経過時間からスケール値を計算
- XAML Storyboard は使わない（TypeScript 駆動の方が再トリガーの問題がなく信頼性が高い）

## 制約

- 9スロット全て同一の変形アニメーション
- 既存の Visibility バインディング (`WhackedXXVisible`) を維持
- TypeScript の `hitMole()`, `syncViewModel()`, `updateMoles()` の既存ロジックを破壊しない
- HIT_EFFECT_DURATION (0.6秒) は変更しない
- やられもぐらの Canvas.Left / Canvas.Top 位置は変更しない

## 維持すべき挙動

- やられもぐらは `WhackedXXVisible = true` の間のみ表示される
- エフェクトは HIT_EFFECT_DURATION (0.6秒) 後に自動消去
- ヒットエフェクト（パーティクル、テキスト等）の動作に影響しない
- もぐらのタップ判定ロジックは変更しない
- 宝箱ヒット時はスカッシュなし（宝箱は別画像体系）
