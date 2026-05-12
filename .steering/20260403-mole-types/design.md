# 設計書: モグラ6種類バリエーション

## 実装方針

### アーキテクチャ: スロット固定型

```
Slot 0 → Type 0 (ヘルメット)    Slot 1 → Type 1 (ノーマル)     Slot 2 → Type 2 (ハードハット)
Slot 3 → Type 3 (ピッケル)      Slot 4 → Type 4 (叩かれ)       Slot 5 → Type 5 (サングラス)
Slot 6 → Type 0 (ヘルメット)    Slot 7 → Type 1 (ノーマル)     Slot 8 → Type 2 (ハードハット)
```

### 変更対象ファイル

| ファイル | 変更内容 |
|---------|---------|
| `scripts/WhackAMole.xaml` | 9スロットのモグラGridを各タイプ固有デザインに差し替え |
| `scripts/WhackAMole.ts` | MoleSlot に type フィールド追加（参照用） |

### ViewModelプロパティ: 変更なし

既存の `Mole00Visible` 〜 `Mole08Visible` と `Hit00Visible` 〜 `Hit08Visible` をそのまま使用。

## XAMLデザイン詳細

### 共通ベース（全タイプ共通の要素）

130x130 Grid内、HorizontalAlignment="Left" VerticalAlignment="Top" + Margin で配置。

```
要素                    | サイズ        | Margin        | Fill
左耳（外）              | 26x21         | 20,18,0,0     | #FFC4884E, Stroke=#FFA06830
左耳（内）              | 16x13         | 25,22,0,0     | #FFE8A87C
右耳（外）              | 26x21         | 85,18,0,0     | #FFC4884E, Stroke=#FFA06830
右耳（内）              | 16x13         | 90,22,0,0     | #FFE8A87C
体                      | 99x104        | 16,20,0,0     | #FFC4884E
お腹                    | 68x73         | 31,48,0,0     | #FFDABA8A, Opacity=0.6
左ほっぺ                | 21x13         | 21,65,0,0     | #FFFFB0B0, Opacity=0.5
右ほっぺ                | 21x13         | 88,65,0,0     | #FFFFB0B0, Opacity=0.5
左ヒゲ上                | 18x2          | 24,66,0,0     | #FFA07040, Opacity=0.6
左ヒゲ下                | 18x2          | 24,72,0,0     | #FFA07040, Opacity=0.6
右ヒゲ上                | 18x2          | 89,66,0,0     | #FFA07040, Opacity=0.6
右ヒゲ下                | 18x2          | 89,72,0,0     | #FFA07040, Opacity=0.6
左手                    | 26x16         | 16,109,0,0    | #FFC4884E, Stroke=#FFA06830
右手                    | 26x16         | 88,109,0,0    | #FFC4884E, Stroke=#FFA06830
左指1                   | 2x7           | 24,114,0,0    | #FFA06830
左指2                   | 2x8           | 29,113,0,0    | #FFA06830
右指1                   | 2x7           | 99,114,0,0    | #FFA06830
右指2                   | 2x8           | 104,113,0,0   | #FFA06830
```

### タイプ0: ヘルメットモグラ — 現在のベース + ヘルメット追加

目・口・鼻: 現在のまま（通常開き目、にっこり口、歯あり）

追加アクセサリ（体の後、目の前に配置）:
```xml
<!-- ヘルメット本体 -->
<Ellipse Width="73" Height="42" Fill="#FFFFD700" Stroke="#FFE8A500" StrokeThickness="3"
         HorizontalAlignment="Left" VerticalAlignment="Top" Margin="29,10,0,0" />
<!-- ヘルメット光沢 -->
<Ellipse Width="57" Height="26" Fill="#FFFFE44D" Opacity="0.6"
         HorizontalAlignment="Left" VerticalAlignment="Top" Margin="37,8,0,0" />
<!-- ヘルメットバンド -->
<Rectangle Width="78" Height="7" Fill="#FFFFA500"
           HorizontalAlignment="Left" VerticalAlignment="Top" Margin="26,34,0,0" RadiusX="3" RadiusY="3" />
```

### タイプ1: ノーマルモグラ — 控えめな表情

目: 通常と同じだが瞳の位置が少し下（Margin調整）
```
左瞳: Margin="41,49,0,0" (元: 41,47)
右瞳: Margin="75,49,0,0" (元: 75,47)
```

口: 控えめカーブ → 幅を狭く
```xml
<!-- 口（楕円、小さめ） -->
<Ellipse Width="18" Height="7" Fill="#FF5C2D10"
         HorizontalAlignment="Left" VerticalAlignment="Top" Margin="56,86,0,0" />
```

歯: 小さめ
```xml
<Rectangle Width="5" Height="6" ...  Margin="60,80,0,0" />
<Rectangle Width="5" Height="6" ...  Margin="65,80,0,0" />
```

### タイプ2: ハードハットモグラ — ウインク + ハードハット

左目: ウインク（弧を楕円2つの重ね合わせで近似）
```xml
<!-- 左目ウインク: 弧線を楕円の切り抜きで近似 -->
<!-- 暗い色の細い楕円で閉じた目を表現 -->
<Ellipse Width="22" Height="5" Fill="#FF2C1810"
         HorizontalAlignment="Left" VerticalAlignment="Top" Margin="28,48,0,0" />
```

右目: 通常通り

口: 大きなニヤリ（幅広）
```xml
<Ellipse Width="26" Height="10" Fill="#FF5C2D10"
         HorizontalAlignment="Left" VerticalAlignment="Top" Margin="52,82,0,0" />
```

ハードハット:
```xml
<!-- ハードハット本体（四角い） -->
<Rectangle Width="83" Height="18" Fill="#FFFFD700" Stroke="#FFE8A500" StrokeThickness="3"
           HorizontalAlignment="Left" VerticalAlignment="Top" Margin="24,12,0,0" RadiusX="5" RadiusY="5" />
<!-- ハードハット下部バンド -->
<Rectangle Width="94" Height="8" Fill="#FFFFA500" Stroke="#FFE88B00" StrokeThickness="1"
           HorizontalAlignment="Left" VerticalAlignment="Top" Margin="18,28,0,0" RadiusX="3" RadiusY="3" />
<!-- ハードハット光沢 -->
<Ellipse Width="68" Height="21" Fill="#FFFFE44D" Opacity="0.5"
         HorizontalAlignment="Left" VerticalAlignment="Top" Margin="31,8,0,0" />
```

### タイプ3: ピッケルモグラ — ピッケル装備

目・口・鼻: タイプ0と同じ（にっこり笑顔）

ピッケル（Grid右上に配置）:
```xml
<!-- ピッケル柄 -->
<Rectangle Width="5" Height="85" Fill="#FF8B6914" 
           HorizontalAlignment="Left" VerticalAlignment="Top" Margin="99,13,0,0" />
<!-- ピッケル金属部（先端） -->
<Rectangle Width="16" Height="12" Fill="#FF888888" Stroke="#FF666666" StrokeThickness="1"
           HorizontalAlignment="Left" VerticalAlignment="Top" Margin="88,6,0,0" />
<!-- ピッケル刃先 -->
<Rectangle Width="18" Height="10" Fill="#FFAAAAAA" Stroke="#FF888888" StrokeThickness="1"
           HorizontalAlignment="Left" VerticalAlignment="Top" Margin="104,3,0,0" />
```

### タイプ4: 叩かれモグラ — 渦巻き目 + O口

目: 渦巻き → 白い円 + 暗い渦巻き風の同心円で近似
```xml
<!-- 左目（白背景） -->
<Ellipse Width="23" Height="23" Fill="#FFFFFFFF"
         HorizontalAlignment="Left" VerticalAlignment="Top" Margin="35,42,0,0" />
<!-- 左目渦巻き（同心円で近似） -->
<Ellipse Width="18" Height="18" Fill="Transparent" Stroke="#FF2C1810" StrokeThickness="2"
         HorizontalAlignment="Left" VerticalAlignment="Top" Margin="38,44,0,0" />
<Ellipse Width="10" Height="10" Fill="Transparent" Stroke="#FF2C1810" StrokeThickness="2"
         HorizontalAlignment="Left" VerticalAlignment="Top" Margin="42,48,0,0" />
<!-- 右目（同様） -->
<Ellipse Width="23" Height="23" Fill="#FFFFFFFF"
         HorizontalAlignment="Left" VerticalAlignment="Top" Margin="72,42,0,0" />
<Ellipse Width="18" Height="18" Fill="Transparent" Stroke="#FF2C1810" StrokeThickness="2"
         HorizontalAlignment="Left" VerticalAlignment="Top" Margin="75,44,0,0" />
<Ellipse Width="10" Height="10" Fill="Transparent" Stroke="#FF2C1810" StrokeThickness="2"
         HorizontalAlignment="Left" VerticalAlignment="Top" Margin="79,48,0,0" />
```

口: O口（楕円2重、歯なし）
```xml
<!-- O口（外側） -->
<Ellipse Width="16" Height="18" Fill="#FF5C2D10"
         HorizontalAlignment="Left" VerticalAlignment="Top" Margin="57,78,0,0" />
<!-- O口（内側、暗い） -->
<Ellipse Width="10" Height="13" Fill="#FF3D1A08"
         HorizontalAlignment="Left" VerticalAlignment="Top" Margin="60,80,0,0" />
```

星（頭上）:
```xml
<TextBlock Text="★" Foreground="#FFFFD700" FontSize="16"
           HorizontalAlignment="Left" VerticalAlignment="Top" Margin="18,10,0,0" />
<TextBlock Text="★" Foreground="#FFFFD700" FontSize="13"
           HorizontalAlignment="Left" VerticalAlignment="Top" Margin="94,6,0,0" />
<TextBlock Text="★" Foreground="#FFFFD700" FontSize="10"
           HorizontalAlignment="Left" VerticalAlignment="Top" Margin="57,2,0,0" />
```

### タイプ5: サングラスモグラ — サングラス + ニヤリ

目: サングラスで隠れる（通常の目なし）

サングラス:
```xml
<!-- 左レンズ -->
<Rectangle Width="29" Height="21" Fill="#FFCC0000" Stroke="#FF990000" StrokeThickness="3"
           HorizontalAlignment="Left" VerticalAlignment="Top" Margin="29,38,0,0" RadiusX="5" RadiusY="5" />
<!-- 右レンズ -->
<Rectangle Width="29" Height="21" Fill="#FFCC0000" Stroke="#FF990000" StrokeThickness="3"
           HorizontalAlignment="Left" VerticalAlignment="Top" Margin="73,38,0,0" RadiusX="5" RadiusY="5" />
<!-- ブリッジ -->
<Rectangle Width="16" Height="4" Fill="#FF990000"
           HorizontalAlignment="Left" VerticalAlignment="Top" Margin="57,45,0,0" RadiusX="1" RadiusY="1" />
<!-- 左テンプル -->
<Rectangle Width="10" Height="3" Fill="#FF990000"
           HorizontalAlignment="Left" VerticalAlignment="Top" Margin="18,44,0,0" />
<!-- 右テンプル -->
<Rectangle Width="10" Height="3" Fill="#FF990000"
           HorizontalAlignment="Left" VerticalAlignment="Top" Margin="103,44,0,0" />
<!-- 左グレア -->
<Rectangle Width="8" Height="4" Fill="#FFFFFFFF" Opacity="0.3"
           HorizontalAlignment="Left" VerticalAlignment="Top" Margin="33,40,0,0" RadiusX="1" RadiusY="1" />
<!-- 右グレア -->
<Rectangle Width="8" Height="4" Fill="#FFFFFFFF" Opacity="0.3"
           HorizontalAlignment="Left" VerticalAlignment="Top" Margin="77,40,0,0" RadiusX="1" RadiusY="1" />
```

口: クールなニヤリ（非対称、歯なし）
```xml
<!-- ニヤリ口（左端が高い非対称 → 2つの楕円で表現） -->
<Ellipse Width="26" Height="8" Fill="#FF5C2D10"
         HorizontalAlignment="Left" VerticalAlignment="Top" Margin="52,85,0,0" />
```

## TypeScript変更

### MoleSlot インターフェース

```typescript
// モグラのタイプ
type MoleType = 0 | 1 | 2 | 3 | 4 | 5;

interface MoleSlot {
  isUp: boolean;
  upTimer: number;
  cooldown: number;
  isHit: boolean;
  hitTimer: number;
  type: MoleType;  // 追加: スロット固定タイプ
}
```

### スロットタイプ割り当て

```typescript
const SLOT_TYPES: MoleType[] = [0, 1, 2, 3, 4, 5, 0, 1, 2];
```

初期化時に各スロットの type を設定:
```typescript
this.moles.push({
  ...defaults,
  type: SLOT_TYPES[i],
});
```

## 設計図

```mermaid
graph TD
    A[WhackAMole.ts] -->|Visibility binding| B[WhackAMole.xaml]
    A --> C[MoleSlot.type]
    
    B --> D[Slot 0: ヘルメット]
    B --> E[Slot 1: ノーマル]
    B --> F[Slot 2: ハードハット]
    B --> G[Slot 3: ピッケル]
    B --> H[Slot 4: 叩かれ]
    B --> I[Slot 5: サングラス]
    B --> J[Slot 6: ヘルメット]
    B --> K[Slot 7: ノーマル]
    B --> L[Slot 8: ハードハット]
    
    C -->|参照用| M[将来の拡張]
```
