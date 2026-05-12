# FlipGravity (HTML / Pixi.js 版)

Meta Horizon Studio 版 FlipGravity (重力反転ランナー) を HTML 単独で動作するよう移植したもの。

## 構成

```
web/
  index.html         ← エントリ + 全ゲームロジック (Pixi.js v8 + Howler.js を CDN ロード)
  assets/
    images/  ... PNG 16枚 (オリジナル images/ からコピー)
    audio/   ... MP3 (BGM) + WAV (SE)
```

## 起動方法

### 推奨: ローカル HTTP サーバー

`fetch` ベースのリソース読み込みを確実に動かすため、HTTP サーバー経由を推奨。

```bash
# どれか1つ
npx serve web              # http://localhost:3000
python -m http.server 8000  # web/ ディレクトリで実行 → http://localhost:8000
```

### file:// で開く (簡易)

`web/index.html` をブラウザにドラッグドロップ。ただし以下に注意:
- Chrome は file:// で `<img>` ロードを許可するため画像は表示される
- 音声 (Howler) は `html5: true` モードで動かしているため `<audio>` 経由で再生されるが、ブラウザによっては file:// での AutoPlay が抑止される
- 初回タップで音が解禁される

## 操作

- **ゲームエリアをタップ** (パネル上部、Y < 535): 重力反転 (フリップ)
- **左ボタン (緊急回避)**: 画面上の全オブジェクト消去 + クールダウン 12 秒
- **中央ボタン (ジャンプ)**: 接地時のみジャンプ
- **右ボタン (フリップ)**: 上記タップと同じ
- **空中フリップ** (1 回まで): 着地まで 2 回目のフリップ可能
- **GOD モード**: タイトル/プレイ中に画面右上 (X≥300, Y≤90) を 5 回連打で発動 (無敵)

## ブラウザ互換性

- Chrome / Edge / Firefox 最新版 (デスクトップ)
- iOS Safari / Android Chrome (タッチ)
- WebGL2 必須 (Pixi.js v8 が自動で WebGPU/WebGL2 を選択)

## 元 MHS プロジェクトとの差分

- レンダリング: NoesisGUI (XAML) → Pixi.js v8 (PIXI.Sprite/Text/Graphics)
- 入力: `FocusedInteractionInputStartedEvent` → `canvas.pointerdown`
- 音声: `SoundComponent` → Howler.js (HTML5 Audio モード)
- レイアウト: Viewbox Stretch="Uniform" 相当を `stage.scale = min(W/390, H/844)` で再現 (letterbox)
- ハイスコア: 元はメモリ上のみ → localStorage に永続化

ゲームロジック (物理・スコア・パターン・難易度カーブ) は元の TypeScript と数値・関数構造とも一致させてある。
