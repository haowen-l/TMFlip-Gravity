# 設計書: ヒットエフェクト刷新

## 実装方針

XAMLのヒットエフェクト（9スロット）のビジュアル＋アニメーションを刷新する。
TypeScript・定数ファイルは変更なし。XAML の Hit 0〜Hit 8 セクションのみ差し替え。

### 変更対象

| ファイル | 変更内容 |
|---------|---------|
| `scripts/WhackAMole.xaml` | Hit 0〜Hit 8 の Grid 内容を新デザイン+アニメーションに差し替え |

### ViewModel: 変更なし

既存の `Hit00Visible` 〜 `Hit08Visible` をそのまま使用。
DataTrigger で `HitXXVisible` の変化を検知し、Storyboard を自動発火する（TS変更不要）。

## 新エフェクトデザイン（レイヤー構成）

各スロットの Grid (170x170, ScaleTransform 0.60) 内に以下のレイヤーを重ねる:

```
Layer 1 (最背面): 衝撃波リング
  → Ellipse 200x200, Stroke=#88FFD700, StrokeThickness=3, Fill=Transparent, Margin=-15

Layer 2: 外側グロー（オレンジ系）
  → Ellipse 185x185, RadialGradient (#55FF6B00 → #00FF6B00), Margin=-8

Layer 3: 中間グロー（ゴールド系）
  → Ellipse 140x140, RadialGradient (#BBFFD700 → #11FFD700)

Layer 4: 内側フラッシュ（白）
  → Ellipse 55x55, Fill=#EEFFFFFF

Layer 5: インパクト放射線（4方向 — 十字型）
  → 上: Rectangle Width=4 Height=28, Margin="83,2,0,0" (center-top)
  → 下: Rectangle Width=4 Height=28, Margin="83,140,0,0" (center-bottom)
  → 左: Rectangle Width=28 Height=4, Margin="2,83,0,0" (center-left)
  → 右: Rectangle Width=28 Height=4, Margin="140,83,0,0" (center-right)
  → 各 Fill=#CCFFD700

Layer 6: 星エフェクト（8個 — 大小異なるサイズ）
  → ★ FontSize 24/20/16, ✦ FontSize 18/14
  → Foreground=#FFFFD700 / #FFFFAA00
  → 四隅＋上下左右に分散配置

Layer 7: 十字スパークル（4個）
  → "+" テキスト FontSize 16-20
  → Foreground=#FFFFD700, 斜め位置に配置

Layer 8: 「バシッ!」テキスト（2層シャドウ方式 — エフェクトパターン集 2-7 準拠）
  → L1(影): TextBlock Foreground=#FFE85000 Margin="2,7,0,0"
  → L2(本体): TextBlock Foreground=#FFFFD700 Margin="0,5,0,0"
  → 共通: FontSize=32 FontWeight=Bold, HorizontalAlignment=Center, VerticalAlignment=Top
  ※ Stroke方式はNoesisGUI専用でWPFプレビュー不可のため2層方式に変更

Layer 9 (最前面): スコア「+10」（バッジ付き）
  → Border CornerRadius=10, Background=#BB000000, Padding="8,2,8,4"
  → 内部: TextBlock "+10" FontSize=38 FontWeight=Bold Foreground=#FFFFD700
  → HorizontalAlignment=Center, VerticalAlignment=Center, Margin="0,15,0,0"
```

## 現在との差分

| 要素 | 現在 | 新デザイン |
|------|------|-----------|
| グロー | 3重楕円(金のみ) | 3重楕円(オレンジ+金+白) + 衝撃波リング |
| 星 | ★✦ x6, FontSize 12-22 | ★✦+ x12, FontSize 14-24 |
| テキスト | "バシッ!" FontSize 24, 2重 | "バシッ!" FontSize 32, 3重(影+縁+本体) |
| スコア | "+10" FontSize 36, 影付き | "+10" FontSize 38, 黒バッジ背景付き |
| 放射線 | なし | 十字型インパクトライン x4 |
| 衝撃波 | なし | 外周リング(Stroke) |

## アニメーション設計（エフェクトパターン集 10-2, 10-6, 10-8 準拠）

### 発火方式: DataTrigger 自動発火（パターン集 10-8）

各 Hit Grid に Style.Triggers を設定。`HitXXVisible` が `True` になった瞬間に Storyboard が自動再生。
TargetName を省略し、Style の所有要素（Grid 自身）をアニメーション対象にする → x:Name 不要で 9 スロット共通化可能。

```xml
<Grid.Style>
  <Style TargetType="Grid">
    <Style.Triggers>
      <DataTrigger Binding="{Binding HitXXVisible}" Value="True">
        <DataTrigger.EnterActions>
          <BeginStoryboard>
            <Storyboard><!-- アニメーション定義 --></Storyboard>
          </BeginStoryboard>
        </DataTrigger.EnterActions>
      </DataTrigger>
    </Style.Triggers>
  </Style>
</Grid.Style>
```

### RenderTransform セットアップ

各 Hit Grid に TransformGroup を設定（パターン集「前提: RenderTransform セットアップ」準拠）:

```xml
<Grid RenderTransformOrigin="0.5,0.5">
  <Grid.RenderTransform>
    <TransformGroup>
      <ScaleTransform />       <!-- [0] -->
      <SkewTransform />        <!-- [1] -->
      <RotateTransform />      <!-- [2] -->
      <TranslateTransform />   <!-- [3] -->
    </TransformGroup>
  </Grid.RenderTransform>
</Grid>
```

### アニメーション構成（3つの Storyboard アニメーション同時再生）

**Anim 1: スケールバウンス（パターン集 10-2 ベース）**
- ScaleX/Y: 0.5 → 1.15 (0.15s) → 1.0 (0.3s)
- 小さい状態から弾むように出現、HTML版の !WHACK! パルスに対応

```xml
<DoubleAnimationUsingKeyFrames
  Storyboard.TargetProperty="(UIElement.RenderTransform).(TransformGroup.Children)[0].(ScaleTransform.ScaleX)">
  <LinearDoubleKeyFrame KeyTime="0:0:0" Value="0.5" />
  <LinearDoubleKeyFrame KeyTime="0:0:0.15" Value="1.15" />
  <LinearDoubleKeyFrame KeyTime="0:0:0.3" Value="1.0" />
</DoubleAnimationUsingKeyFrames>
<!-- ScaleY も同一 -->
```

**Anim 2: 不透明フラッシュ**
- Opacity: 0 → 1 (0.06s) — 瞬間的な出現感

```xml
<DoubleAnimationUsingKeyFrames
  Storyboard.TargetProperty="(UIElement.Opacity)">
  <LinearDoubleKeyFrame KeyTime="0:0:0" Value="0" />
  <LinearDoubleKeyFrame KeyTime="0:0:0.06" Value="1" />
</DoubleAnimationUsingKeyFrames>
```

**Anim 3: 微回転（HTML版のrotate -3°→3° に対応）**
- Angle: -5 → 3 → 0 (0.3s)

```xml
<DoubleAnimationUsingKeyFrames
  Storyboard.TargetProperty="(UIElement.RenderTransform).(TransformGroup.Children)[2].(RotateTransform.Angle)">
  <LinearDoubleKeyFrame KeyTime="0:0:0" Value="-5" />
  <LinearDoubleKeyFrame KeyTime="0:0:0.15" Value="3" />
  <LinearDoubleKeyFrame KeyTime="0:0:0.3" Value="0" />
</DoubleAnimationUsingKeyFrames>
```

### 再トリガーについて

HitXXVisible のライフサイクル: `false → true(ヒット) → false(0.6s後) → true(次ヒット) → ...`
毎回 false→true の変化が起きるため、DataTrigger は自然に再発火する。

## NoesisGUI制約（エフェクト表現パターン集 Section 9 準拠）

- DropShadowEffect 不可 → Stroke プロパティ or 2層テキスト方式で代替
- BlurEffect 不可 → ぼかしなしで設計
- 絵文字不可 → ⭐ は使用禁止、★ (U+2605) / ✦ (U+2726) / ✧ (U+2727) のみ使用
- テキスト縁取りは Stroke プロパティ方式を採用（BBAreana方式 — 1要素で完結）

## 各スロットの位置（変更なし）

| Hit | Canvas.Left | Canvas.Top |
|-----|-------------|------------|
| 0 | 30 | 326 |
| 1 | 144 | 326 |
| 2 | 258 | 326 |
| 3 | 30 | 474 |
| 4 | 144 | 474 |
| 5 | 258 | 474 |
| 6 | 30 | 622 |
| 7 | 144 | 622 |
| 8 | 258 | 622 |
