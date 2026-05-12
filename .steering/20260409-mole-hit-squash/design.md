# 設計: もぐら叩き時の変形（スカッシュ）エフェクト

## 実装方針

**XAML Storyboard + DataTrigger 方式**を採用する。TypeScript の変更は不要。

### 根拠

エフェクトパターン集の使い分け表より:

| 方式 | 向いている場面 |
|------|-------------|
| **Storyboard (XAML)** | **固定パターンの画面遷移、ボタン反応** ← 今回はこれ |
| tweenNumber (TS) | ゲームロジック連動のアニメ、可変値 |
| ゲームループ直書き (TS) | パーティクル、スクリーンシェイク |

スカッシュ変形は毎回同じ固定パターンであり、XAML Storyboard が最適。

### トリガー方式

既存の `WhackedXXVisible` プロパティ（boolean）の false→true 遷移で DataTrigger が発火する。
ヒット後 `hitTimer` 消化で自然に false に戻るため、再トリガーのための `setTimeout` ハックは不要。

参照: エフェクトパターン集 [10-8. DataTrigger による自動発火](#)

## アーキテクチャ

```mermaid
graph LR
    A[hitMole] -->|slot.isHit = true| B[syncViewModel]
    B -->|WhackedXXVisible = true| C[XAML DataTrigger]
    C -->|BeginStoryboard| D[SquashAnim 再生]
    D -->|0.3秒| E[ScaleX/Y = 1.0 に復帰]
    B -->|0.6秒後 isHit=false| F[WhackedXXVisible = false]
    F -->|Visibility=Collapsed| G[非表示]
```

## 使用するAPIリファレンス

### XAML

| クラス/パターン | 用途 | 参照 |
|---------------|------|------|
| `ScaleTransform` | スカッシュ変形の実体 | エフェクトパターン集 10-2 |
| `TransformGroup` | RenderTransform のコンテナ | エフェクトパターン集 5-7 |
| `DoubleAnimationUsingKeyFrames` | ScaleX/Y のキーフレームアニメ | エフェクトパターン集 10-6 |
| `DataTrigger` | WhackedXXVisible の変化でStoryboard発火 | エフェクトパターン集 10-8 |
| `RenderTransformOrigin` | 変形の基準点 (0.5,1 = 底辺中央) | — |

### プロパティパス (Storyboard.TargetProperty)

| プロパティ | パス |
|-----------|------|
| ScaleX | `(UIElement.RenderTransform).(TransformGroup.Children)[0].(ScaleTransform.ScaleX)` |
| ScaleY | `(UIElement.RenderTransform).(TransformGroup.Children)[0].(ScaleTransform.ScaleY)` |

参照: エフェクトパターン集 セクション10前提

## データ構造

### Storyboard: SquashAnim (1つを全9スロットで共有)

```
時間     ScaleX    ScaleY    視覚的効果
0.00s    1.0       1.0       通常
0.08s    1.4       0.5       ← 横に広がり縦に潰れる（衝撃の瞬間）
0.20s    0.9       1.1       ← 縦に伸びて横が縮む（跳ね返り）
0.30s    1.0       1.0       ← 元に戻る
```

`RenderTransformOrigin="0.5,1"` — 底辺中央を基準にスケール。
もぐらが地面側を軸に潰れる = 「上からハンマーで叩かれた」ように見える。

### Style 定義 (9個: whacked00Style 〜 whacked08Style)

各 Style は同一の `SquashAnim` Storyboard を参照し、DataTrigger のバインディング先のみ異なる:

| Style Key | DataTrigger Binding |
|-----------|-------------------|
| whacked00Style | `{Binding Whacked00Visible}` |
| whacked01Style | `{Binding Whacked01Visible}` |
| ... | ... |
| whacked08Style | `{Binding Whacked08Visible}` |

## 既存コードへの影響箇所

### WhackAMole.xaml

1. **Canvas.Resources に追加**: `SquashAnim` Storyboard (1個) + 9個の Style 定義
2. **やられもぐら Border 9個を変更**:
   - `RenderTransformOrigin="0.5,1"` 追加
   - `RenderTransform` に `TransformGroup` (ScaleTransform含む) 追加
   - `Style="{StaticResource whackedXXStyle}"` 追加
   - 単一行 → 複数行に展開

### WhackAMole.ts

- **変更なし** — 既存の `WhackedXXVisible` の false→true トグルがそのまま DataTrigger のトリガーとして機能する

### WhackAMoleConstants.ts

- **変更なし**

## NoesisGUI 注意点

- Storyboard は `Canvas.Resources` に `x:Key` 付きで定義する (インライン不可の場合あり)
- `TransformGroup` は 4 要素 (ScaleTransform, SkewTransform, RotateTransform, TranslateTransform) の順序を守る
- DataTrigger は値の**変化**で発火 — `WhackedXXVisible` の false→true 遷移で発火、true→false で自然リセット
- `BeginStoryboard` には `x:Name` を付ける (NoesisGUI の要件)
