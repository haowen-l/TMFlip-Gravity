---
name: customizing-audio
description: FlipGravity の BGM/SE (フリップ・ジャンプ・コイン・死亡・雷・スピードアップ等) を新規追加・差し替えし、任意のゲームイベントで再生する。「フリップ音をカッコよく」「新しい SE を追加して」「コイン 10 枚ごとに音を鳴らして」といったリクエストに対応。
include: as_needed
agents: [scripting]
---

# customizing-audio

クリエイターが FlipGravity のオーディオをリミックスするときに参照するスキル。

## 既存 SE/BGM の差替 (1 ファイル変更)

ファイル名はそのまま `audio/` 内の `.ogg` を新しい音源で上書き。AudioManager 側は変更不要。

例: 「フリップ音をカッコよく」 → `audio/flip_se_ogg.ogg` を新しい SE で上書き。

## 新規 SE/BGM 追加 (4 層同期必須)

`AudioManager.ts:initialize()` 直上の AI-NOTE と同じ手順:

### 1. audio/ に .ogg 追加

例: `audio/powerup_se_ogg.ogg`

### 2. space.hstf に SoundComponent 子エンティティ追加

Audio エンティティ配下に子エンティティを追加。**名前は AudioManager の名前マッチに引っかかる小文字キーワードを含めること** (例: `PowerupSe` → toLowerCase 後 `powerup` でマッチ)。

`mhs-audio-setup` スキルを使うと (1)(2) を一括生成できる。

### 3. AudioManager.ts にフィールド・名前マッチ・メソッドを追加

```ts
// (a) フィールド
private powerupComp: Maybe<SoundComponent> = null;

// (b) initialize() の if 連鎖に追加 (★more specific first 原則を守る位置に)
} else if (lname.includes('powerup')) {
  this.powerupComp = comp;
}

// (c) playXxx メソッド
playPowerup(): void { this.playSfx('powerup', this.powerupComp); }
```

### 4. GameAudio エントリと呼び出し側を追加

```ts
// AudioManager.ts ファイル末尾の GameAudio
export const GameAudio = {
  // ... 既存 ...
  playPowerup: () => FlipGravityAudioManager.getInstance().playPowerup(),
};

// Scripts/FlipGravity.ts のイベントポイント (例: コイン取得 10 枚ごと)
if (this.coinsCollected % 10 === 0) GameAudio.playPowerup();
```

## 必須: "more specific first" 原則 (silent failure 回避)

`initialize()` の名前マッチは小文字部分一致 (`lname.includes(...)`)。
派生語は基本語より **先に** 判定すること。

例:
- `doubleflip` は `flip` より先に判定 (現状コードでも実装済み)
- 新しく `big_jump` を追加するなら `jump` より先の位置に書く

これを守らないと、新エンティティが既存の Comp フィールドにバインドされて、追加したメソッドが silent failure (無音) になる。

## 4 層同期チェックリスト

新規追加時、以下 4 つすべてを満たしているか確認:

- [ ] `audio/` に `.ogg` ファイルが存在する
- [ ] `space.hstf` の Audio エンティティ配下に SoundComponent 子エンティティが追加され、名前にマッチ用キーワードを含む
- [ ] `AudioManager.ts` に (a) フィールド宣言、(b) initialize の if 分岐、(c) playXxx メソッド、(d) GameAudio エントリ が揃っている
- [ ] 呼び出し側 (例: `Scripts/FlipGravity.ts`) で `GameAudio.playXxx()` を発火している

## 関連

- `Scripts/AudioManager.ts` — initialize() 直上に同じ手順が AI-NOTE で書かれている
- `Docs/PROJECT_SUMMARY.md` — Known Constraints セクションに silent failure 警告あり
- `mhs-audio-setup` スキル — space.hstf 直接編集による (1)(2) 自動化
