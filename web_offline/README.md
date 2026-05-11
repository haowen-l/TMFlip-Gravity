# FlipGravity (HTML / file:// 直接実行版)

Meta Horizon Studio 版 FlipGravity を HTML 単体で動かす移植。**HTTP サーバー不要**で、`index.html` をブラウザにドラッグ&ドロップするだけで遊べる。

## 構成

```
web_offline/
  index.html         ← エントリ + 全ゲームロジック (Pixi.js v8 + Howler.js を CDN から読込)
  assets/
    images/  ... PNG (オリジナル images/ からコピー)
    audio/   ... MP3 (BGM) + WAV (SE)
```

## 起動方法

1. エクスプローラで `web_offline/index.html` を開いた Chrome / Edge / Firefox のウィンドウへドラッグ&ドロップ
2. または `index.html` を右クリック → ブラウザで開く
3. タイトル画面が表示されたらタップして開始

URL バーが `file:///.../web_offline/index.html` になっていれば OK。CDN から Pixi.js / Howler.js を 1 回だけダウンロードする (初回はインターネット接続が必要、以降はブラウザキャッシュ)。

> **注:** `assets/` フォルダは `index.html` と同じ階層に置く必要がある。フォルダごとコピー・移動すれば問題ない。

## file:// で動かすための仕組み (web/ 版との差分)

| 項目 | web/ 版 (サーバー必須) | web_offline/ 版 (file:// 対応) |
|---|---|---|
| Howler.js モード | `html5: false` (Web Audio + fetch) | `html5: true` (`<audio>` 要素) |
| 音声ロード | `fetch()` → file:// で CORS エラー | `<audio src>` 直接 → file:// でも OK |
| BGM unlock | AudioContext 1 回解錠で全 BGM 有効 | 初回タップで 3 BGM を個別 unlock (silent play+pause) |
| `<script>` | `type="module"` | classic + IIFE で囲み strict mode 維持 |

## 操作

- **ゲームエリアタップ** (Y < 535): 重力反転 (フリップ)
- **左ボタン**: 緊急回避 (全オブジェクト削除、クールダウン 12 秒)
- **中央ボタン**: ジャンプ (接地時のみ)
- **右ボタン**: フリップ
- **空中フリップ**: 1 回まで (着地で復活)
- **GOD モード**: 画面右上 (X≥300, Y≤90) を 5 回連打で発動 (無敵)

## ブラウザ互換性

- Chrome / Edge / Firefox 最新版 (デスクトップ) — drag-and-drop 動作確認
- iOS Safari / Android Chrome — タッチ動作確認 (HTTP サーバー経由推奨、file:// でも動くが OS の制約により音声が一部抑制される場合あり)
- WebGL2 必須

## トラブルシューティング

- **タイトル画面が黒いまま**: ブラウザの DevTools (F12) でエラーを確認。`assets/` フォルダの場所が違う可能性が高い
- **音が出ない**: 初回タップで unlock される。タップ前は無音が正常
- **Pixi.js / Howler.js が読み込めない**: インターネット未接続。CDN を embed したい場合は別途相談

## 比較用

`web/` 版 (HTTP サーバー専用、Web Audio モード) はそのまま残してある。同じゲームロジックで動作するので、`python -m http.server 8000 -d web` で http://localhost:8000 にアクセスして A/B 比較できる。
