---
name: customizing-audio
description: FlipGravity プロジェクトに新しいサウンド（フリップ・ジャンプ・コイン・死亡・雷・スピードアップなどの SE、タイトル/プレイ/リザルトの BGM、ボタン UI 音、ボイス・ジングルなど）を AI 生成して `audio/` に追加し、`space.hstf` に SoundComponent 子エンティティを作成し、`Scripts/AudioManager.ts` に再生メソッドを組み込み、`Scripts/FlipGravity.ts` の所定タイミングから呼び出すまでをワンストップで行うスキル。SE / sfx / sound / audio / BGM / music / voice / TTS / 効果音 / ジングル / ボイス / 鳴き声 / セリフ / 音差し替えの **新規追加・差し替え・発火タイミング設定** に該当する依頼が来た場合、master_coordinator / planning / scripting / task agent は必ず switch_skills でこのスキルをロードして全ステップに従うこと。
version: 3.0.0
include: as_needed
agents:
  - scripting
local_tools:
  - generate_sfx_audio
  - generate_ambient_audio
  - generate_tts_audio
  - list_available_voices
  - find_entity
  - get_hierarchy
  - create_entity
  - add_component_to_entity
  - bulk_set_entity_component_properties
  - modify_entity
  - template_save
  - copy_local_file
  - replace_text_local_file
  - bulk_read_local_files
  - write_local_file
  - build_assets
---

# Customizing Audio (FlipGravity)

「**音を生成して鳴らせるまで**」を 1 スキルで完結させる。
`generate_sfx_audio` / `generate_ambient_audio` / `generate_tts_audio` を呼び出して `.wav` を `audio/` に保存し、`space.hstf` の `Audio` エンティティ配下に SoundComponent 子エンティティを作成 (or 既存の `audioSource` を再バインド)、`Scripts/AudioManager.ts` への再生メソッド追加と `Scripts/FlipGravity.ts` の発火タイミング配線まで行う。

mole3 プロジェクトと同じパターンで動作する（`audioSource` プロパティ setter に MHS の ID バインドを任せる）。

## トリガー（このスキルが必ず発火する条件）

- 「**フリップ音**をもっとカッコよく差し替えて」
- 「**ダブルフリップ**専用の派手なジングルを追加して」
- 「**ジャンプ音**をかわいい効果音に変えて」
- 「**コイン取得時**にキラキラ音、10 枚ごとに **パワーアップ音** を鳴らして」
- 「**死亡時**のドラマチックな SE を生成して入れて」
- 「**雷エフェクト**の派手な SE を追加して」
- 「**プレイ中 BGM** を 30 秒のループ素材に差し替えて」
- 「**リザルト画面**にファンファーレ・ボイスを追加して」
- 一般化: 効果音 / SE / sfx / sound / BGM / music / voice / TTS / ボイス / 鳴き声 / セリフ / ジングル の追加・差し替え・新規発火タイミング設定全般

## 重要: ユーザーに手作業を依頼しない

全ステップを **AI Assistant 自身で実行する**。`space.hstf` への子エンティティ追加・`audioSource` 設定も新エディタ native tools で完結する。

旧エディタでの手作業依頼は **禁止**（typo silent failure 事故が発生する）。

## 前提アーキテクチャ

FlipGravity のオーディオは **シングルトン `FlipGravityAudioManager` + 子エンティティ名前発見** 方式（mole3 と同じ）。実装本体は `Scripts/AudioManager.ts`、配線フックは `Scripts/FlipGravity.ts`。

```
Scripts/FlipGravity.ts
  GameAudio.playFlip()  ──▶  FlipGravityAudioManager (singleton)
                                ├── SoundComponent (audioSource: audio/flip_se.wav)
                                ├── SoundComponent (audioSource: audio/bgm_main.wav, loop=true)
                                └── ...
```

`FlipGravityAudioComponent` (space.hstf の `Audio` エンティティに付与) が `OnEntityStartEvent` で `this.entity.getChildren()` を走査し、各子エンティティ名を **小文字化 → 部分一致** でフィールドにバインドする。

### 4 層同期

| 層 | 編集対象 | 内容 |
|---|---|---|
| 1. **アセット** | `audio/<name>.wav` | AI 生成 (`generate_sfx_audio` 等) → `build_assets` |
| 2. **エンティティ** | `space.hstf` の `Audio` 子エンティティ | `audioSource: "audio/<name>.wav"` で SoundComponent をバインド |
| 3. **再生 API** | `Scripts/AudioManager.ts` | `Maybe<SoundComponent>` フィールド + 名前マッチ if 分岐 + `playXxx()` |
| 4. **ゲーム配線** | `Scripts/FlipGravity.ts`（または他のスクリプト） | `GameAudio.playXxx()` の呼び出し |

差し替えのみなら層 2 の `audioSource` 再バインドだけで完了（層 3・4 はスキップ可）。

## 既存音資産一覧と長さリファレンス（2026-05 時点）

space.hstf 側の対応エンティティ（PascalCase）: `TitleBgm`, `PlayingBgm`, `ResultBgm`, `ButtonSe`, `CoinSe`, `DeathSe`, `DoubleFlipSe`, `FlipSe`, `SpeedupSe` ほか。

AudioManager の名前マッチキーワード: `bgm+title`, `bgm+play`, `bgm+result`, `doubleflip` / `double_flip`, `flip`, `jump`, `coin`, `death`, `lightning`, `speedup` / `speed_up`, `button` / `click`。

### SE 一覧（連続発火・短尺）

| エンティティ | artifact | 長さ | 差し替え時の推奨 duration |
|---|---|---|---|
| ButtonSe | `button_se_ogg.ogg` | **0.06 秒** | `0.1` |
| DoubleFlipSe | `double_flip_se_ogg.ogg` | **0.10 秒** | `0.15` |
| FlipSe | `flip_se_ogg.ogg` | **0.12 秒** | `0.2` |
| CoinSe | `coin_se_ogg.ogg` | **0.20 秒** | `0.3` |
| SpeedupSe | `speedup_se_ogg.ogg` | **0.30 秒** | `0.4` |
| DeathSe | `death_se_ogg.ogg` | **0.40 秒** | `0.5` |

### BGM 一覧（ループ素材）

| エンティティ | artifact | 長さ | 差し替え時の推奨 duration |
|---|---|---|---|
| ResultBgm | `result_bgm_ogg.ogg` / `result_bgm_2_ogg.ogg` | **14.28 秒** | `15` |
| TitleBgm | `title_bgm_ogg.ogg` / `title_bgm_2_ogg.ogg` | **24.36 秒** | `25` |
| (メイン) | `bgm_main_ogg.ogg` | **27.43 秒** | `28` |
| PlayingBgm | `playing_bgm_ogg.ogg` / `playing_bgm_2_ogg.ogg` | **59.80 秒** | `60` |

**新規ファイルは `_ogg` 接尾辞を付けない**（レガシー命名なので継承不要）。`audio/origin/` は **過去のソース退避フォルダ**で、ビルドパイプラインから切断済み（読むだけ可、新規書き込み禁止）。

---

## ワークフロー

以下を **必ずこの順序** で実行する。

### Step 1: 音種別を決める

| ユーザーが欲しい音 | 使用ツール |
|---|---|
| 効果音・打撃音・短いジングル・コイン音・コミカルな音 | **`generate_sfx_audio`** |
| BGM・環境音・15 秒以上のループ素材 | **`generate_ambient_audio`** |
| キャラのセリフ・"Get Ready!" などの掛け声 | **`generate_tts_audio`**（事前に `list_available_voices` で `wit*` ボイス取得） |

### Step 2: ファイル名と配置先の決定

- **配置先**: `audio/<name>.wav`（`audio/` 直下、サブディレクトリ無し、`audio/origin/` 不可）
- **命名規則**: **snake_case + `.wav`**、`_ogg` 接尾辞は **付けない**
  - SE: `<name>_se.wav`（例: `powerup_se.wav`）
  - BGM: `<name>_bgm.wav`（例: `boss_bgm.wav`）
  - Voice: `voice_<text>.wav`（例: `voice_get_ready.wav`）
- 既存音と重複しないか `glob_local_files({pattern: "audio/*"})` で確認

#### 差し替えの場合の補足

既存音（例: `flip_se_ogg.ogg`）を差し替えるときも、新 wav は **`_ogg` を含まない簡潔名**（例: `audio/flip_se.wav`）で出力する。Step 5 で SoundComponent の `audioSource` を新 wav に張り替える。旧 `_ogg.ogg` artifact は orphan になるが無害。

### Step 3: AI で `.wav` 生成

#### SFX

```
generate_sfx_audio({
  prompt: "snappy retro arcade 'whoosh-flip' sound for gravity flip, single instant burst, bright and punchy, 0.2 seconds maximum",
  destinationPath: "audio/flip_se.wav",
  duration: 0.2
})
```

**duration 決定のルール**:

1. **ユーザーが秒数を明示している** → その値を使う（例:「0.5 秒の派手なジングルに」→ `duration: 0.5`）
2. **既存 SE / BGM の差し替え（明示なし）** → **「既存音資産一覧と長さリファレンス」表の「差し替え時の推奨 duration」を使う**（既存と同じ感覚を維持するため）
   - 例: FlipSe 差し替え依頼で秒数指定なし → 推奨 `0.2`（既存が 0.12s）
   - 例: CoinSe 差し替え依頼で秒数指定なし → 推奨 `0.3`（既存が 0.20s）
3. **新規追加（明示なし）** → 用途に応じて以下のデフォルトを使う:
   - 連続発火 SE (フリップ・ジャンプ・コイン系): `0.2〜0.4`
   - 単発 SE (死亡・スピードアップ・雷系): `0.4〜0.7`
   - ジングル (ボーナス・フィーバー系): `1.0〜1.5`
   - ボタン UI 音: `0.1`

**プロンプトのコツ**:
- 英語で書く（日本語より精度が出る）
- **長さを秒で明示** — `prompt` 内にも `"X seconds maximum"` を入れて `duration` 値と一致させる（duration だけだとモデルが上限以内で大きく下回ることがあるため、prompt 側からも誘導）
- **連続発火 SFX は必ず `"extremely short"` `"single instant burst"` `"X seconds maximum"` を含める** — モデルが秒数指定を緩く解釈して 5〜10 秒の長尺音を出すことがあるため
- **`duration` パラメータ必須**（公式未文書化だが実証済みで上限値として機能する）
- **音色形容詞**: retro arcade, 8-bit, chiptune, punchy, snappy, bright, satisfying, woosh, sparkle, futuristic
- **避ける**: realistic / scary / long / sustained / loop / ambient

#### Ambient (BGM)

```
generate_ambient_audio({
  prompt: "upbeat chiptune game BGM for endless runner, 130 BPM, looping, energetic, futuristic synth, 25 seconds",
  output_path: "audio/playing_bgm.wav"
})
```

**長さの決定ルール**（SFX と同じ方針）:

1. **ユーザーが秒数を明示している** → その値を使う
2. **既存 BGM の差し替え（明示なし）** → 「既存音資産一覧と長さリファレンス」表の「差し替え時の推奨 duration」を使う
   - 例: TitleBgm 差し替え → 推奨 `25`（既存が 24.36s）
   - 例: PlayingBgm 差し替え → 推奨 `60`（既存が 59.80s）
3. **新規追加（明示なし）** → `25` 秒をデフォルト

- 必ず `"looping"` を含める
- prompt 末尾にも `"<N> seconds"` を入れて誘導する

#### TTS

```
voices = list_available_voices()
generate_tts_audio({
  text: "Get ready!",
  voice: "wit_en_us_male_1",
  output_path: "audio/voice_get_ready.wav"
})
```

- `wit*` 以外のボイスは動作しない

### Step 4: アセット登録

```
build_assets({inputs: ["audio/<name>.wav"]})
```

これで `audio/<name>.wav.assetmeta` が生成 / 更新される。

### Step 5: SoundComponent の作成 or 再バインド（mole3 と同じパターン）

**差し替えの場合**: 既存 SoundComponent エンティティを find して `audioSource` を新 wav に張り替えるだけ。

**新規追加の場合**: 子エンティティを作成して `audioSource` を新 wav にバインド。

#### 差し替えワークフロー

```
# 1. 既存エンティティ ID を取得（例: FlipSe）
find_entity({target: "FlipSe", searchMethod: "by_name", template_path: "space.hstf"})
→ <flipSeEntityId>

# 2. audioSource を新 wav に張り替え（MHS が soundAsset の ID バインドを自動更新）
bulk_set_entity_component_properties({
  entity_path: "<flipSeEntityId>",
  template_path: "space.hstf",
  properties: {
    "SoundComponent.audioSource": "audio/flip_se.wav"
  }
})

template_save({template_path: "space.hstf"})
```

→ **これで完了**。MHS が `audio/flip_se.wav.assetmeta` の id を読み取って SoundComponent の `soundAsset.ingestionId` / `packageOrRemoteId` / `targetId` を自動でバインドする。

#### 新規追加ワークフロー

```
# 1. Audio 親エンティティを取得
find_entity({target: "Audio", searchMethod: "by_name", template_path: "space.hstf"})
→ <audioEntityId>

# 2. 子エンティティ作成（PascalCase 名前で）
create_entity({
  parent_entity_path: "<audioEntityId>",
  template_path: "space.hstf",
  name: "PowerupSe"
})
→ <newEntityId>

# 3. SoundComponent 追加
add_component_to_entity({
  entity_path: "<newEntityId>",
  template_path: "space.hstf",
  componentType: "SoundComponent"
})

# 4. プロパティ設定（audioSource setter に ID バインドを任せる）
bulk_set_entity_component_properties({
  entity_path: "<newEntityId>",
  template_path: "space.hstf",
  properties: {
    "SoundComponent.audioSource": "audio/powerup_se.wav",
    "SoundComponent.soundEmitterType": "NonSpatial",
    "SoundComponent.loop": false           // BGM なら true
  }
})

template_save({template_path: "space.hstf"})
```

#### 検証

```
find_entity({target: "PowerupSe", searchMethod: "by_name", template_path: "space.hstf"})
```

→ 作成したエンティティが返れば成功。typo していたら `modify_entity` で `name` を修正し再度 `template_save`。

**名前マッチ規則**: AudioManager は子エンティティ名を **小文字化して `lname.includes(...)` で部分一致** する（例: `PowerupSe` → `'powerupse'` → `lname.includes('powerup')` でマッチ）。

### Step 6: `Scripts/AudioManager.ts` に再生メソッド追加（新規追加時のみ）

差し替えのみなら **このステップは不要**（既存 SoundComponent の `audioSource` を張り替えただけで、AudioManager の名前バインドはそのまま動く）。

新規追加時のみ、`AudioManager.ts` に **4 箇所** の編集を入れる:

#### 6-1. プロパティ追加

```typescript
private powerupComp: Maybe<SoundComponent> = null;
```

#### 6-2. `initialize()` の名前マッチに分岐追加

```typescript
} else if (lname.includes('powerup') || lname.includes('power_up')) {
  this.powerupComp = comp;
}
```

**順序の注意 ("more specific first" 原則)**: 派生語を基本語より **先に** 判定する（例: `doubleflip` → `flip` の順、`bigjump` → `jump` の順）。違反すると派生語が基本語の Comp フィールドにバインドされて silent failure。

#### 6-3. `playXxx()` メソッド追加

```typescript
playPowerup(): void { this.playSfx('powerup', this.powerupComp); }
```

BGM 用なら `switchBGM('boss', this.bossBgmComp)` を使う。

#### 6-4. `GameAudio` オブジェクトに公開

```typescript
export const GameAudio = {
  // ... 既存 ...
  playPowerup: () => FlipGravityAudioManager.getInstance().playPowerup(),
};
```

### Step 7: `Scripts/FlipGravity.ts` に呼び出し配線（新規追加時のみ）

代表的なフック箇所（行番号は 2026-05 時点）:

| 鳴らしたいタイミング | 編集箇所 | 既存例 |
|---|---|---|
| タイトル画面表示 | `Scripts/FlipGravity.ts:731` | `GameAudio.playTitleBGM()` |
| ゲーム開始 | `Scripts/FlipGravity.ts:780` | `GameAudio.playPlayBGM()` |
| 死亡時 | `Scripts/FlipGravity.ts:831, 872` | `GameAudio.playDeath()` |
| リザルト表示 | `Scripts/FlipGravity.ts:908` | `GameAudio.playResultBGM()` |
| 重力フリップ | `Scripts/FlipGravity.ts:1022, 1030` | `GameAudio.playFlip()` / `playDoubleFlip()` |
| ジャンプ | `Scripts/FlipGravity.ts:1057` | `GameAudio.playJump()` |
| 雷エフェクト | `Scripts/FlipGravity.ts:1150` | `GameAudio.playLightning()` |
| スピードアップ | `Scripts/FlipGravity.ts:1232` | `GameAudio.playSpeedup()` |
| コイン取得 | `Scripts/FlipGravity.ts:1389` | `GameAudio.playCoin()` |
| ボタンタップ全般 | `Scripts/FlipGravity.ts:632, 640, 643, 671, 677, 683` | `GameAudio.playButton()` |

**例**: 「コイン 10 枚ごとにパワーアップ音」なら `Scripts/FlipGravity.ts:1389` の `GameAudio.playCoin()` 直後に挿入:

```typescript
GameAudio.playCoin();
if (this.coinsCollected % 10 === 0) GameAudio.playPowerup();
```

### Step 8: チェックリスト

#### 差し替えの場合（最小ケース）

- [ ] 新 wav が `audio/<name>.wav`（`_ogg` 不要、`audio/origin/` 不可）に配置されている
- [ ] `build_assets({inputs: ["audio/<name>.wav"]})` 実行済み
- [ ] 既存 SoundComponent エンティティの `audioSource` が新 wav に張り替えられている (`bulk_set_entity_component_properties`)
- [ ] `template_save` 実行済み

#### 新規追加の場合（4 層同期）

- [ ] **層 1**: `audio/<name>.wav` が `audio/` 直下に存在し、`build_assets` で assetmeta 生成済み
- [ ] **層 2**: `space.hstf` の `Audio` エンティティ配下に SoundComponent 子エンティティが追加され、`audioSource: "audio/<name>.wav"` でバインド済み。エンティティ名にマッチ用キーワード（小文字部分一致）を含む。`find_entity` で綴り検証済み
- [ ] **層 3**: `Scripts/AudioManager.ts` に (a) `Maybe<SoundComponent>` フィールド、(b) `initialize()` の `lname.includes(...)` 分岐（"more specific first" 順序）、(c) `playXxx()` メソッド、(d) ファイル末尾 `GameAudio` エントリ が **すべて** 揃っている
- [ ] **層 4**: 呼び出し側（例: `Scripts/FlipGravity.ts`）で `GameAudio.playXxx()` を発火している

### Step 9: 検証

`build_assets` でエラーが出ないことを確認。可能なら以下も実機で確認するようユーザーに依頼:

1. **エンティティ確認** — Step 5 で `space.hstf` に追加 / 編集した SoundComponent エンティティが正しい綴りで存在し、`audioSource` が `audio/<name>.wav` を指している
2. **動作確認** — 該当フックを発火させて音が鳴り、**連続発火の場合は意図通り一瞬で終わる**こと（5 秒以上鳴り続けたら `audio/<name>.wav` を再生成）
3. **ログ確認** — コンソールに `[FlipAudio] playSfx(xxx) initialized=true comp=true` `[FlipAudio] playSfx(xxx) play() succeeded` が出ていること。`comp=false` なら層 2 か層 3 の名前マッチで失敗

---

## 命名規則まとめ

| 種類 | 例 | 規則 |
|---|---|---|
| ファイル名（wav） | `flip_se.wav`, `playing_bgm.wav`, `voice_get_ready.wav` | **snake_case + .wav**、`_ogg` 接尾辞は **付けない** |
| エンティティ名 (space.hstf) | `FlipSe`, `PlayingBgm`, `VoiceGetReady` | **PascalCase** |
| AudioManager プロパティ | `flipComp`, `playBgmComp`, `voiceGetReadyComp` | **camelCase + Comp 接尾辞** |
| 名前マッチ判定 | `lname.includes('flip')`, `lname.includes('bgm') && lname.includes('play')` | **全部小文字化、部分一致** |
| 再生メソッド | `playFlip()`, `playPlayBGM()`, `playVoiceGetReady()` | **playPascalCase** |
| GameAudio キー | `playFlip`, `playPlayBGM` | **playPascalCase** |

レガシー `<name>_ogg.ogg` は既存ファイルのみ存続。新規ファイルは `_ogg` を付けない。

---

## 音響パラメータの目安（新規追加時のデフォルト）

差し替えの場合は冒頭の「既存音資産一覧と長さリファレンス」表を優先する。新規追加の場合のみ以下のデフォルトを使う。

| 用途 | 長さ (duration) | volume | pitch |
|---|---|---|---|
| フリップ音（連続発火 SFX） | `0.2`（既存 FlipSe = 0.12s） | `SE_VOLUME = 0.5` | 一定 |
| ジャンプ音 | `0.2` | 0.5 | 一定 |
| コイン取得音 | `0.3`（既存 CoinSe = 0.20s） | 0.5 | コンボ連動なら 1.0→1.4 |
| 死亡 SE | `0.5`（既存 DeathSe = 0.40s） | 0.5 | 一定 |
| ボタン SE | `0.1`（既存 ButtonSe = 0.06s） | 0.5 | 一定 |
| 雷 / スピードアップ SE | `0.4`（既存 SpeedupSe = 0.30s） | 0.5 | 一定 |
| ジングル (ボーナス・フィーバー等) | `1.2` | 0.5 | 一定 |
| TTS セリフ | テキスト依存 (duration 指定不要) | 0.5 | 一定 |
| ループ BGM | `25`（既存タイトル/メイン基準） | `BGM_VOLUME = 0.3`（クロスフェード 1.8s） | 一定 |

`AudioManager.ts` 上部の定数 (`BGM_VOLUME`, `SE_VOLUME`, `BGM_FADE_IN`, `BGM_FADE_OUT`) で全体調整可能。

---

## アンチパターン

| やってはいけないこと | 理由 |
|---|---|
| **`audio/origin/` に新音源を書く** | ⚠ **silent failure 直結** (2026-05-24 11:53 実例)。`audio/origin/` は孤立フォルダで、SoundComponent から参照不能。新音源は必ず `audio/<name>.wav`（`audio/` 直下）に置く |
| **手動で `soundAsset.ingestionId` / `packageOrRemoteId` / `targetId` を書く** | MHS の `audioSource` setter に任せれば自動でバインドされる。手動編集は MHS 内部 ID と不整合を起こすリスク |
| **新規ファイル名に `_ogg` 接尾辞を付ける** | レガシー命名なので継承不要。シンプルな `<name>.wav` で OK |
| ユーザーに旧エディタでの手作業を依頼する | typo silent failure。Step 5 native tool 自動化を必ず使用 |
| 連続発火 SFX（フリップ・ジャンプ・コイン）を 1 秒以上で生成 | 複数発火でカオス。prompt に `"extremely short"` `"X seconds maximum"` を含め、`duration: 0.4` 以下指定 |
| `duration` パラメータ省略 | prompt の秒数指定だけでは保証されない。SFX は必須 |
| ファイル名を `camelCase` / `PascalCase` | 既存は snake_case |
| `audio/sub_dir/foo.wav` のようにサブディレクトリ作成 | AudioManager は `Audio` 親直下の子エンティティしか発見しない |
| `lname.includes('flip')` を `lname.includes('doubleflip')` より先に置く | `doubleflip` が `flipComp` にバインドされる silent failure。**派生語を基本語より先に判定** |
| BGM を `generate_sfx_audio` で生成 | ループしない。必ず `generate_ambient_audio` + `loop=true` |
| TTS で `wit*` 以外のボイス | 動作しない |
| `wav` 以外（mp3, ogg）を直接保存 | MHS の入力は `.wav` 前提（`audioSource` setter が wav パスを期待） |
| BGM 再生中に直接 `comp.play()` を呼ぶ | `switchBGM()` 経由でクロスフェード+切替させる |

---

## トラブルシューティング

| 症状 | 原因 | 対処 |
|---|---|---|
| **音は生成されたが旧音が鳴り続ける（その 1）** (2026-05-24 11:53 実例) | 新 wav を `audio/origin/<name>.wav` に置いた | 新 wav を `audio/<name>.wav`（`audio/` 直下）に置き直して再実行 |
| **音は生成されたが旧音が鳴り続ける（その 2）** (2026-05-24 12:20 実例) | wav は正しい場所だが `audioSource` setter を呼んでいない | Step 5 の `bulk_set_entity_component_properties` で `SoundComponent.audioSource: "audio/<name>.wav"` を実行 |
| 連続発火 SFX が 5〜10 秒鳴り続ける | prompt 秒数指定だけ守られない / `duration` 未指定 | `"extremely short"` `"single instant burst"` `"X seconds maximum"` + `duration: 0.4` 指定 |
| 新規 SoundComponent 追加したが音が出ない（`comp=false` ログ） | エンティティ名 typo / 名前マッチ判定文字列と不一致 | `find_entity` で名前確認、`lname.includes(...)` のキーワードと一致するか確認 |
| 他の音と取り違えて再生される | 名前マッチが部分一致で先に既存音にあたる（例: `BigJumpSe` が `jump` で `jumpComp` にバインド） | より具体的な判定（`bigjump`）を先頭に移す |
| TTS が無音 | `wit*` 以外のボイス指定 | `list_available_voices` で `wit*` 取得 |
| BGM が途切れる | `generate_sfx_audio` で生成 / `loop=false` | `generate_ambient_audio` で再生成 + space.hstf の `loop=true` 設定 |
| BGM が二重再生 | `switchBGM` 経由していない | `playXxxBGM()` 経由（`switchBGM` がフェードアウト+切替担当） |

---

## mole3 との比較

| 項目 | mole3 | FlipGravity |
|---|---|---|
| 既存 artifact 命名 | `audio/<name>.ogg` | `audio/<name>_ogg.ogg`（レガシー） |
| 新規 wav 配置 | `audio/<name>.wav` | `audio/<name>.wav`（`_ogg` 不要） |
| `audioSource` setter 利用 | ✓ | ✓ (3.0.0 から) |
| ingestionId 手動編集 | 不要 | 不要 (3.0.0 から) |
| SoundComponent 名前発見方式 | 同じ | 同じ |

**v3.0.0 で mole3 と同じ workflow に統合**。差し替え時の特殊処理（ingestionId 手動書き換え等）は廃止し、`audioSource` setter による MHS 自動バインドに統一した。

---

## 関連リソース

- `Scripts/AudioManager.ts` — 実装本体（`initialize()` 直上に AI-NOTE で手順記載）
- `Scripts/FlipGravity.ts` — ゲームロジックと配線フック
- `Docs/PROJECT_SUMMARY.md` — Known Constraints セクションに silent failure 警告
- `mhs-audio-setup` スキル — `space.hstf` 直接編集による Step 5 自動化
- 公式組み込みスキル `generating-audio` / `generating-tts-audio` — ネイティブツール提供元
- `C:\Users\umezy\StudioProjects\mole3\Assistant\skills\generating-mole-audio\generating-mole-audio.md` — 参考にした mole3 のスキル
