---
name: customizing-audio
description: FlipGravity プロジェクトに新しいサウンド（フリップ・ジャンプ・コイン・死亡・雷・スピードアップなどの SE、タイトル/プレイ/リザルトの BGM、ボタン UI 音、ボイス・ジングルなど）を AI 生成して `audio/` に追加し、`space.hstf` に SoundComponent 子エンティティを作成し、`Scripts/AudioManager.ts` に再生メソッドを組み込み、`Scripts/FlipGravity.ts` の所定タイミングから呼び出すまでをワンストップで行うスキル。SE / sfx / sound / audio / BGM / music / voice / TTS / 効果音 / ジングル / ボイス / 鳴き声 / セリフ / 音差し替えの **新規追加・差し替え・発火タイミング設定** に該当する依頼が来た場合、master_coordinator / planning / scripting / task agent は必ず switch_skills でこのスキルをロードして全ステップに従うこと。
version: 2.0.0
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
`generate_sfx_audio` / `generate_ambient_audio` / `generate_tts_audio` を呼び出して `.wav` を `audio/` に保存し、`space.hstf` の `Audio` エンティティ配下に SoundComponent 子エンティティを作成し、`Scripts/AudioManager.ts` への再生メソッド追加と `Scripts/FlipGravity.ts` の発火タイミング配線までを行う。

## トリガー（このスキルが必ず発火する条件）

以下のいずれかに該当する依頼が来たとき、**必ずこのスキルの全ステップに従って実行する**:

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

このスキルは Step 1〜9 を **全て AI Assistant 自身で実行する**。`space.hstf` への子エンティティ追加（Step 5）も新エディタ native tools で自動化する。

**禁止**: 「旧エディタで `Audio` エンティティの子に SoundComponent を手で追加してください」のような依頼を出すこと。手作業を介すと typo（例: `FlpSe` の文字落ち）が発生して `name.includes('flip')` の照合に失敗し、音声が **silent failure**（無音で再生されるがエラーも出ない）になる。手作業依頼は **禁止**。

## 🚨 最重要: FlipGravity の 2 層アセット構造（mole3 とは異なる）

**過去事故 (2026-05-24)**: AI がこのスキルに従って `audio/origin/flip_se.wav` に新音源を生成し `build_assets` を呼んだが、**ゲームでは旧音源が鳴り続ける silent failure** が発生した。理由: FlipGravity と mole3 のオーディオレイアウトが異なるため。**以下を厳守すること**。

### FlipGravity のレイアウト

```
audio/
├── flip_se_ogg.ogg           ← 実 artifact (SoundComponent が ingestionId で参照)
├── flip_se_ogg.ogg.assetmeta ← id: 14906338423738927573  ⬅ space.hstf 内の ingestionId と一致
├── coin_se_ogg.ogg           ← 同上
├── (他の *_ogg.ogg)
└── origin/                   ⚠ ユーザーのソース退避フォルダ。ビルドパイプラインから切断済み
    ├── flip_se.wav           ⚠ ここにいくら新音源を置いても artifact は更新されない
    └── (他の *.wav, *.mp3)
```

**重要事実**:
- `space.hstf` の `SoundComponent.soundAsset.ingestionId` は **`audio/*_ogg.ogg.assetmeta` の `id` と紐付いている**（ファイルパスではなく、不透明 ID 参照）
- `audio/origin/*.wav.assetmeta` の `id` は **どこからも参照されていない** (orphan)
- `build_assets({inputs: ["audio/origin/foo.wav"]})` は `audio/origin/foo.wav` の自分自身の assetmeta を更新するだけで、`audio/foo_ogg.ogg` artifact には **一切伝播しない**

### mole3 との違い

| 項目 | mole3 | FlipGravity |
|---|---|---|
| `audio/` 直下のファイル名 | `flip.ogg` (basename = `flip`) | `flip_se_ogg.ogg` (basename = `flip_se_ogg`) |
| `audio/origin/` | 補助フォルダ | **ソース退避先 (孤立)** |
| 新音源を置くべき場所 | `audio/<name>.wav` | **`audio/<artifactBasename>.wav`**（後述） |

→ mole3 のパターン（`audio/origin/<name>.wav` に置いて `build_assets`）を **絶対に流用しない**。

### 正しい配置先の決定法

差し替えたい既存音を選び、artifact ファイル名を確認する。例: `FlipSe` を差し替えたいなら、対応する artifact は `audio/flip_se_ogg.ogg`。

**新音源の wav は次の場所に置く**: `audio/<artifact basename>.wav`

| 差し替え対象 | 既存 artifact | 新 wav の配置先 |
|---|---|---|
| FlipSe | `audio/flip_se_ogg.ogg` | **`audio/flip_se_ogg.wav`** |
| DoubleFlipSe | `audio/double_flip_se_ogg.ogg` | `audio/double_flip_se_ogg.wav` |
| CoinSe | `audio/coin_se_ogg.ogg` | `audio/coin_se_ogg.wav` |
| TitleBgm | `audio/title_bgm_ogg.ogg` | `audio/title_bgm_ogg.wav` |
| 新規追加 (例: PowerupSe) | （存在しない） | `audio/powerup_se.wav`（`_ogg` 不要、後述） |

つまり **既存 artifact 名の `.ogg` を `.wav` に置換した同一パス** に wav を置く。これで `build_assets` が同名 artifact（`<basename>.ogg`）を再生成し、SoundComponent の `ingestionId` 参照が活きたまま音だけ差し替わる。

### 検証（必須）

`build_assets` 実行後、**必ず `audio/<artifactBasename>.ogg` の mtime が更新されたか確認** する:

```bash
ls -la audio/flip_se_ogg.ogg   # ← mtime が今の時刻になっていれば成功
```

mtime が古いままなら **build_assets が伝播していない silent failure**。即座にユーザーに報告し、MHS Editor 側で手動再インポートを依頼すること（AI 側で打てる手は無い）。

## 前提アーキテクチャ

FlipGravity のオーディオは **シングルトン `FlipGravityAudioManager` + 子エンティティ名前発見** 方式で管理されている。実装本体は `Scripts/AudioManager.ts`、配線フックは `Scripts/FlipGravity.ts`。

```
Scripts/FlipGravity.ts
  GameAudio.playFlip()  ──▶  FlipGravityAudioManager (singleton)
                                ├── SoundComponent (flip_se_ogg.ogg)
                                ├── SoundComponent (bgm_main_ogg.ogg, loop=true)
                                └── ...
```

`FlipGravityAudioComponent` (space.hstf の `Audio` エンティティに付与) が `OnEntityStartEvent` で `this.entity.getChildren()` を走査し、各子エンティティ名を **小文字化 → 部分一致** でフィールドにバインドする。Editor の手動バインドは不要。

### 4 層同期

新しい音を追加するには **4 つの層を同期** する必要がある:

| 層 | 編集対象 | 内容 |
|---|---|---|
| 1. **アセット** | `audio/<name>.wav`（インポート後 `<name>_ogg.ogg` に変換される） | AI 生成 or 配置 |
| 2. **エンティティ** | `space.hstf` の `Audio` 子エンティティ | 子エンティティ + SoundComponent 追加（**新エディタ native tools で自動化、Step 5 参照**） |
| 3. **再生 API** | `Scripts/AudioManager.ts` | `Maybe<SoundComponent>` フィールド + 名前マッチ if 分岐 + `playXxx()` |
| 4. **ゲーム配線** | `Scripts/FlipGravity.ts`（または他のスクリプト） | `GameAudio.playXxx()` の呼び出し |

## 既存音資産一覧（2026-05 時点）

`audio/` 直下に以下が存在する（`*_ogg.ogg` はインポート後の MHS 形式）:

**BGM（loop=true）**: `title_bgm_ogg`, `title_bgm_2_ogg`, `playing_bgm_ogg`, `playing_bgm_2_ogg`, `result_bgm_ogg`, `result_bgm_2_ogg`, `bgm_main_ogg`
**SE**: `flip_se_ogg`, `double_flip_se_ogg`, `coin_se_ogg`, `death_se_ogg`, `button_se_ogg`, `speedup_se_ogg`

space.hstf 側の対応エンティティ（`Audio` 配下、PascalCase）: `TitleBgm`, `PlayingBgm`, `ResultBgm`, `ButtonSe`, `CoinSe`, `DeathSe`, `DoubleFlipSe`, `FlipSe`, `SpeedupSe` ほか。

AudioManager が拾う **小文字キーワード**: `bgm+title`, `bgm+play`, `bgm+result`, `doubleflip` / `double_flip`, `flip`, `jump`, `coin`, `death`, `lightning`, `speedup` / `speed_up`, `button` / `click`。

---

## ワークフロー

以下を **必ずこの順序** で実行する。

### Step 1: 音種別を決める

ユーザーのリクエストから生成ツールを選ぶ。

| ユーザーが欲しい音 | 使用ツール | 用途 |
|---|---|---|
| 効果音・打撃音・短いジングル・コイン取得音・コミカルな音 | **`generate_sfx_audio`** | 単発の SE 全般 |
| BGM・環境音・15 秒以上のループ素材 | **`generate_ambient_audio`** | ループ BGM、ワールドアンビエンス |
| キャラのセリフ・"Get Ready!" などの掛け声 | **`generate_tts_audio`** | TTS。必ず先に `list_available_voices` で `wit*` ボイスを取得して指定 |

**判定の優先順位**:
1. ユーザーが「ボイス」「セリフ」「読み上げ」「ナレーション」と言ったら TTS
2. ユーザーが「BGM」「ループ」「アンビエンス」「環境音」と言ったら ambient
3. それ以外（フリップ音、コイン音、ジャンプ音、ジングル など）は SFX

### Step 2: 配置先パスの決定（FlipGravity 固有・最重要）

**差し替えか新規追加かで配置先が変わる**。冒頭の「🚨 最重要: FlipGravity の 2 層アセット構造」を必ず先に読むこと。

#### 差し替え（既存 SoundComponent がある場合）

1. `audio/` ディレクトリを `glob_local_files({pattern: "audio/*_ogg.ogg"})` で列挙し、対象 artifact を特定
2. artifact ファイル名から **basename（拡張子抜き）** を取り出す
   - 例: `audio/flip_se_ogg.ogg` → basename = `flip_se_ogg`
3. **配置先**: **`audio/<basename>.wav`**（つまり `audio/flip_se_ogg.wav`）
4. **配置してはいけない場所**: `audio/origin/` ⚠（ビルドパイプラインから切断済みの孤立フォルダ。ここに置くと silent failure）
5. オプション: ユーザーの保存習慣を尊重するため、**追加で** `audio/origin/<clean name>.wav`（例: `flip_se.wav`、`_ogg` 抜き）にコピーしておくのは可。ただしこちらは参照されない単なる退避コピー

#### 新規追加（SoundComponent がまだ無い場合）

1. **命名規則**: **snake_case + `.wav`**、`_ogg` 接尾辞は **付けない**（既存の `_ogg` 付き命名はレガシー）
   - SE: `<name>_se.wav`（例: `powerup_se.wav`）
   - BGM: `<name>_bgm.wav`（例: `boss_bgm.wav`）
   - Voice: `voice_<text>.wav`（例: `voice_get_ready.wav`）
2. **配置先**: `audio/<name>.wav`（`audio/` 直下、サブディレクトリ無し、`origin/` 不可）
3. Step 4 の `build_assets` で `audio/<name>.ogg` artifact が新規生成され、Step 5 で SoundComponent を新規追加

### Step 3: AI で `.wav` 生成

#### SFX の場合（フリップ音、コイン音、ジャンプ音など）

```
# 差し替え（FlipSe = audio/flip_se_ogg.ogg を差し替える例）
generate_sfx_audio({
  prompt: "snappy retro arcade 'whoosh-flip' sound for gravity flip, single instant burst, bright and punchy, 0.3 seconds maximum",
  destinationPath: "audio/flip_se_ogg.wav",   # ⚠ artifact basename (`flip_se_ogg`) + .wav
  duration: 0.4
})

# 新規追加の例
generate_sfx_audio({
  prompt: "...",
  destinationPath: "audio/powerup_se.wav",     # 新規は _ogg 付けない
  duration: 0.4
})
```

⚠ `destinationPath` に `audio/origin/...` を **絶対に指定しない**（孤立フォルダ）。

**プロンプトのコツ**:
- 英語で書く（日本語より精度が出る）
- **長さを秒で明示**（連続発火する SE は **0.2〜0.4 秒、絶対に 0.5 秒以下**、打撃音は 0.1〜0.3 秒、ジングルは 0.8〜1.5 秒）
- **連続発火 SFX (フリップ・ジャンプ・コイン) は必ず `"extremely short"` `"single instant burst"` `"X seconds maximum"` を prompt に含める** — モデルが prompt の秒数指定を緩く解釈して 5〜10 秒の長尺音を出すことがあるため
- **`duration` パラメータを必ず指定** — prompt の秒数指定だけでは保証されない（連続発火系は 0.4 を上限指定）
- **音色形容詞**: retro arcade, 8-bit, chiptune, punchy, snappy, bright, satisfying, woosh, sparkle, futuristic
- **避ける**: realistic（リアル系は浮く）、scary（カジュアル世界観に合わない）、long / sustained / loop / ambient（連続発火 SFX なのに長尺・持続系を混ぜると 5 秒以上の音が出やすい）

#### Ambient の場合（BGM）

```
generate_ambient_audio({
  prompt: "upbeat chiptune game BGM for endless runner, 130 BPM, looping, energetic, futuristic synth, 25 seconds",
  output_path: "audio/playing_bgm.wav"
})
```

- **長さは 20〜30 秒**（ループ前提なので長すぎても短すぎてもダメ）
- **必ず "looping" を含める**
- BGM は 3 系統（タイトル / プレイ / リザルト）を区別。タイトルは穏やか、プレイは疾走感、リザルトは達成感

#### TTS の場合

```
# 1. 利用可能なボイスを取得
voices = list_available_voices()
# 2. wit* で始まるボイスを選択（例: wit_en_us_male_1）
generate_tts_audio({
  text: "Get ready!",
  voice: "wit_en_us_male_1",
  output_path: "audio/voice_get_ready.wav"
})
```

- **`wit*` 以外のボイスは動作しない**
- 日本語テキストも可能だが、ボイスの日本語版が利用可能か `list_available_voices` で要確認

### Step 4: アセット変換と検証（FlipGravity 固有の落とし穴）

`.wav` を `audio/` 直下に置いたら `build_assets` を必ず呼ぶ:

```
build_assets({inputs: ["audio/<basename>.wav"]})
```

これで `audio/<basename>.ogg` artifact と `audio/<basename>.ogg.assetmeta` が生成 / 更新される。

#### 検証チェック（**スキップ厳禁**）

差し替えの場合、artifact が **本当に更新されたか** を必ず確認する:

```
# Bash で mtime を確認
ls -la audio/<basename>.ogg
```

**期待**: mtime が今の時刻になっている → 差し替え成功
**失敗例**: mtime が古いまま → `build_assets` が伝播していない silent failure
  → 即座にユーザーに報告し、MHS Editor で対象 wav を手動再インポートしてもらう

#### 差し替えで artifact が更新された場合

ここで **完了**。SoundComponent の `ingestionId` は変わらず、artifact 内容だけが新しくなったので、ゲームでは新しい音が鳴る。Step 5 以降スキップ可。

#### 新規追加の場合

`audio/<name>.ogg` と `audio/<name>.ogg.assetmeta` が生成される。新しい `ingestionId` を assetmeta から読み取り、Step 5 で SoundComponent に紐付ける。

### Step 5: `space.hstf` に子エンティティ追加（新エディタ native tools で自動化）

新エディタ (`editorVersion 172.x+`) は `space.hstf` の編集を native tool 経由で直接行える。**ユーザーに手作業を依頼してはならない**。以下の手順で完遂する。

```
get_hierarchy({template_path: "space.hstf", depth: -1})
// Audio 親エンティティを特定

find_entity({target: "Audio", searchMethod: "by_name", template_path: "space.hstf"})
→ <audioEntityId>

create_entity({
  parent_entity_path: "<audioEntityId>",
  template_path: "space.hstf",
  name: "<PascalCase 名前>"   // 例: "PowerupSe", "JumpSe", "VoiceGetReady"
})
→ <newEntityId>

add_component_to_entity({
  entity_path: "<newEntityId>",
  template_path: "space.hstf",
  componentType: "SoundComponent"
})

bulk_set_entity_component_properties({
  entity_path: "<newEntityId>",
  template_path: "space.hstf",
  properties: {
    "SoundComponent.audioSource": "audio/<snake_case 名前>.wav",
    "SoundComponent.soundEmitterType": "NonSpatial",
    "SoundComponent.loop": false           // BGM なら true
  }
})

template_save({template_path: "space.hstf"})
```

**`audioSource` 設定の補足**: `bulk_set_entity_component_properties` で `SoundComponent.audioSource: "audio/<name>.wav"` を渡すと、MHS が wav パスを解決して `soundAsset.ingestionId` / `packageOrRemoteId` / `targetId` を自動でバインドする。直接 ID を書く必要は無い。

**ID バインド失敗時のフォールバック**: もし `audioSource` 設定後に space.hstf の `soundAsset.ingestionId` が空のままなら、`audio/<name>.ogg.assetmeta` の `id` フィールドを Read で取り出し、以下の通り明示的に書き込む:

```
bulk_set_entity_component_properties({
  entity_path: "<newEntityId>",
  template_path: "space.hstf",
  properties: {
    "SoundComponent.soundAsset.ingestionId": "<assetmeta の id 値>",
    "SoundComponent.soundAsset.packageOrRemoteId": "<隣接エンティティと同じ packageOrRemoteId>",
    "SoundComponent.soundAsset.targetId": "<隣接エンティティと同じ targetId>"
  }
})
```

（FlipGravity では `packageOrRemoteId: "26584659327862980"` / `targetId: "1366267635"` が全 SoundComponent で共通。新規追加時は他 SoundComponent からコピーする）

**検証 (必須)**: `find_entity({target: "<PascalCase>", searchMethod: "by_name", template_path: "space.hstf"})` で作成したエンティティが返ることを確認する。**1 文字でも違うと audio は silent failure する**。typo していたら `modify_entity` で `name` を修正し、再度 `template_save` する。

**名前マッチ規則**: AudioManager は子エンティティ名を **小文字化して `lname.includes(...)` で部分一致** する。例えばエンティティ名 `PowerupSe` は `'powerupse'` になり、`lname.includes('powerup')` でマッチさせる。

**サブスキル**: `mhs-audio-setup` スキルを使うと Step 3〜5 のうち space.hstf 編集部分を一括処理できる（audio/ 内の wav を自動検出し、親検索・子作成・親子関係設定を全自動）。

**旧エディタ互換性**: 新エディタが書く `space.hstf` は旧エディタで開いても基本的には動作するが、書式の細かな差で旧エディタダウングレード運用と競合する可能性が残る。最初に新エディタで `space.hstf` を編集した直後は、旧エディタで開いて壊れていないかをユーザーに確認してもらうこと（以降の編集では確認不要）。

### Step 6: `Scripts/AudioManager.ts` に再生メソッド追加

`AudioManager.ts` に **4 箇所** の編集を入れる（手順は同ファイル `initialize()` 直上の `AI-NOTE` コメントと同じ）。既存音と同じパターンを踏襲する。

#### 6-1. プロパティ追加（クラスフィールド宣言部）

```typescript
private powerupComp: Maybe<SoundComponent> = null;  // パワーアップ用 SoundComponent
```

#### 6-2. `initialize()` の名前マッチに分岐追加

```typescript
} else if (lname.includes('powerup') || lname.includes('power_up')) {
  this.powerupComp = comp;
}
```

**順序の注意（"more specific first" 原則）**: 既存の `lname.includes('flip')` より **先に** `lname.includes('doubleflip')` を判定する、のように **派生語を基本語より上に書く**。例えば新規 `big_jump` を追加するなら `jump` より先に判定する。

→ これを守らないと、新エンティティが既存の Comp フィールドにバインドされてしまい、追加した `playXxx()` メソッドが **silent failure（無音）** になる。

#### 6-3. `playXxx()` メソッド追加

```typescript
playPowerup(): void { this.playSfx('powerup', this.powerupComp); }
```

`playSfx()` ヘルパが `loop=false` / `volume=SE_VOLUME` / `pitch=1` / `NonSpatial` を毎回リセットしてくれるので、SE 用は基本このまま。

BGM 用なら `switchBGM()` を使う:

```typescript
playBossBGM(): void { this.switchBGM('boss', this.bossBgmComp); }
```

#### 6-4. `GameAudio` オブジェクトに公開（ファイル末尾）

```typescript
export const GameAudio = {
  // ... 既存 ...
  playPowerup: () => FlipGravityAudioManager.getInstance().playPowerup(),
};
```

### Step 7: `Scripts/FlipGravity.ts`（または該当スクリプト）に呼び出し配線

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

- [ ] 新 wav が **`audio/<artifact basename>.wav`** に配置されている（`audio/origin/` ではない）
- [ ] `build_assets` 実行済み
- [ ] **`audio/<artifact basename>.ogg` の mtime が更新されている**（最重要・必ず ls で確認）
- [ ] 旧音源の `audio/origin/<clean name>.wav` を更新したい場合はそちらにもコピー済み（オプション）

#### 新規追加の場合（4 層同期）

- [ ] **層 1**: `audio/<name>.wav` が `audio/` 直下に存在し、`audio/<name>.ogg` artifact が `build_assets` で生成されている
- [ ] **層 2**: `space.hstf` の `Audio` エンティティ配下に SoundComponent 子エンティティが追加され、名前にマッチ用キーワード（小文字部分一致）を含む。`find_entity` で綴り検証済み。`SoundComponent.soundAsset.ingestionId` が新 artifact の assetmeta `id` を指している
- [ ] **層 3**: `Scripts/AudioManager.ts` に (a) `Maybe<SoundComponent>` フィールド、(b) `initialize()` の `lname.includes(...)` 分岐（"more specific first" 順序）、(c) `playXxx()` メソッド、(d) ファイル末尾 `GameAudio` エントリ が **すべて** 揃っている
- [ ] **層 4**: 呼び出し側（例: `Scripts/FlipGravity.ts`）で `GameAudio.playXxx()` を発火している

### Step 9: 検証

`build_assets` でビルドが通り、TS エラーが出ないことを確認する。

可能なら以下も実機で確認するようユーザーに依頼:

1. **アセット確認** — `audio/<name>.wav` および `audio/<name>_ogg.ogg.assetmeta` が生成されていること
2. **エンティティ確認** — Step 5 で `space.hstf` に追加した子エンティティの `name` が **正しい綴り** (typo なし) で存在し、`SoundComponent.audioSource` が `audio/<name>.wav` を指していること
3. **動作確認** — 該当フックを発火させて音が鳴り、**連続発火の場合は意図通り一瞬で終わること**（5 秒以上鳴り続けたら `audio/<name>.wav` を再生成し直す）
4. **未初期化耐性** — `space.hstf` 未更新の状態でゲームを起動しても **noop で安全に動作する** こと（`playSfx(label, null)` は無音で帰る）
5. **ログ確認** — コンソールに `[FlipAudio] playSfx(xxx) initialized=true comp=true` `[FlipAudio] playSfx(xxx) play() succeeded` が出ていること。`comp=false` なら層 2 か層 3 の名前マッチで失敗している

---

## 命名規則まとめ

| 種類 | 例 | 規則 |
|---|---|---|
| ファイル名（差し替え用 wav） | `flip_se_ogg.wav`, `coin_se_ogg.wav` | **既存 artifact basename + .wav**（`_ogg` 込みでコピー） |
| ファイル名（新規追加 wav） | `powerup_se.wav`, `voice_get_ready.wav` | **snake_case + .wav**、`_ogg` 接尾辞は **付けない**。SE は `*_se`、BGM は `*_bgm` |
| ファイル名（MHS 変換後 artifact） | `flip_se_ogg.ogg`（既存）, `powerup_se.ogg`（新規） | MHS が wav と同じ basename で `.ogg` を生成 |
| `audio/origin/` 内 | ユーザーのソース退避（生 wav / mp3） | **ビルドパイプラインから切断済み**。AI は参照のみ可、書き込み不可 |
| エンティティ名 (space.hstf) | `FlipSe`, `PlayingBgm`, `VoiceGetReady` | **PascalCase**（接尾辞も含む） |
| AudioManager プロパティ | `flipComp`, `playBgmComp`, `voiceGetReadyComp` | **camelCase + Comp 接尾辞** |
| 名前マッチ判定 | `lname.includes('flip')`, `lname.includes('bgm') && lname.includes('play')` | **全部小文字化、部分一致**。複合キーは and 連結 |
| 再生メソッド | `playFlip()`, `playPlayBGM()`, `playVoiceGetReady()` | **playPascalCase** |
| GameAudio キー | `playFlip`, `playPlayBGM` | **playPascalCase** |

---

## 音響パラメータの目安

| 用途 | 長さ | 推奨 volume | 推奨 pitch 変化 |
|---|---|---|---|
| フリップ音（連続発火 SFX） | **0.2〜0.4s（絶対に 0.5s 以下）**。`duration: 0.4` 必ず指定 | `SE_VOLUME = 0.5` (既定) | 一定 |
| ジャンプ音（連続発火 SFX） | **0.1〜0.3s**。`duration: 0.3` 指定 | 0.5 | 一定 |
| コイン取得音（連続発火 SFX） | **0.1〜0.3s**。連続取得しても重ならないよう短く | 0.5 | コンボで上げるなら 1.0→1.4 |
| 死亡 SE | 0.5〜1.0s | 0.5 | 一定 |
| ボタン SE | 0.05〜0.15s | 0.5 | 一定 |
| 雷 / スピードアップ SE | 0.3〜0.7s | 0.5 | 一定 |
| ジングル（ボーナス、フィーバー等） | 0.8〜1.5s | 0.5 | 一定 |
| TTS セリフ | テキスト依存 | 0.5 | 一定 |
| ループ BGM（Ambient） | **20〜30s** | `BGM_VOLUME = 0.3` (既定、クロスフェード 1.8s) | 一定 |

`AudioManager.ts` 上部の定数 (`BGM_VOLUME`, `SE_VOLUME`, `BGM_FADE_IN`, `BGM_FADE_OUT`) でグローバル調整可能。

---

## アンチパターン

| やってはいけないこと | 理由 |
|---|---|
| **`audio/origin/<name>.wav` に新音源を書く** | ⚠ **silent failure 直結**。`audio/origin/` はソース退避フォルダで、ビルドパイプラインから切断済み。SoundComponent が参照する `audio/<basename>_ogg.ogg` artifact には一切伝播しない。新音源は必ず `audio/<basename>.wav`（`audio/` 直下）に置く |
| **mole3 の `audio/<name>.wav` パターンを盲信** | FlipGravity は `_ogg` 付きの古い artifact 命名が混在。差し替え時は **既存 artifact basename + `.wav`** に置かないと別 asset が生成され ID 参照が外れる |
| **`build_assets` 実行後に artifact mtime を確認しない** | `build_assets` がパス指定された wav の自己 assetmeta だけ更新して artifact 本体に伝播しないケースが実際に発生 (2026-05-24 事故)。**ls で `audio/<basename>.ogg` の mtime 検証は必須** |
| ユーザーに旧エディタでの手作業を依頼する | typo が発生し audio が silent failure する。Step 5 の native tool 自動化を必ず使用する |
| 連続発火 SFX（フリップ・ジャンプ・コイン）を 1 秒以上で生成する | ヒット発火ごとに長尺音が重なり、複数発火でカオスになる。prompt に `"extremely short"` `"X seconds maximum"` を含め、かつ `duration: 0.4` 以下を必ず指定する |
| `duration` パラメータを省略する | prompt の秒数指定だけでは保証されない。**SFX は必ず `duration` を明示** |
| ファイル名を `camelCase` / `PascalCase` で付ける | 既存ファイルは snake_case。一貫性が崩れる |
| `audio/sub_dir/foo.wav` のようにサブディレクトリ作成 | AudioManager は `Audio` 親エンティティの直下子エンティティしか発見しない（`getChildren()` は 1 階層のみ） |
| `lname.includes('flip')` を `lname.includes('doubleflip')` より先に置く | `doubleflip` 名のコンポが `flipComp` にバインドされ、`playDoubleFlip()` が silent failure する。**派生語を基本語より先に判定** |
| BGM を `generate_sfx_audio` で生成 | 長さが足りずループしない。必ず `generate_ambient_audio` + `loop=true` |
| TTS で `wit*` 以外のボイスを指定 | 動作しない（無音 or エラー） |
| `wav` 以外（mp3, ogg）を直接 `audio/` に保存 | MHS のアセットビルダは `.wav` 入力を `.ogg` (Vorbis) に変換するパイプライン前提（差し替えで `_ogg.ogg` を直接上書きする場合は例外） |
| `playSfx` 内で `minMaxPitch` リセットを忘れる | 前回の pitch 設定が残る。既存 `playSfx()` ヘルパは毎回リセットしているのでそのまま使う |
| BGM 再生中に再度 `playPlayBGM()` を呼ぶ | `switchBGM()` が同一 BGM への切替を no-op にしてくれるので OK。ただし別 BGM を切り替えるときは順序を守る |
| `space.hstf` の `Audio` エンティティ自体を消す / `FlipGravityAudioComponent` を外す | 全音声が silent failure する。`initialize()` が走らなくなる |

---

## トラブルシューティング

| 症状 | 原因 | 対処 |
|---|---|---|
| **音は生成されたが旧音が鳴り続ける**（2026-05-24 実例） | 新 wav を `audio/origin/<name>.wav` に置いた / `build_assets` が `audio/<basename>_ogg.ogg` artifact に伝播しなかった | `audio/<basename>_ogg.ogg` の mtime を `ls -la` で確認。古いままなら: (1) 新 wav を **`audio/<basename>.wav`**（`audio/` 直下）にコピーし直し、(2) `build_assets({inputs: ["audio/<basename>.wav"]})` を再実行、(3) 再度 mtime 検証。それでも更新されないなら MHS Editor で wav を手動再インポート依頼 |
| 連続発火 SFX が 5〜10 秒鳴り続ける | prompt の秒数指定だけではモデルが守らない / `duration` 未指定 | prompt に `"extremely short" "single instant burst" "X seconds maximum"` を含め、`duration: 0.4` 以下を指定して再生成 |
| AI 生成したけど MHS で再生されない（コンソールに `comp=false`） | `space.hstf` に子エンティティ未追加 / または name typo / 名前マッチ判定文字列とエンティティ名が不一致 | Step 5 を実行（または `find_entity` で名前を確認して `modify_entity` で修正後 `template_save`）。`lname.includes(...)` のキーワードと一致するか確認 |
| `playFlip()` 呼んでも音が出ない（`comp=true` ログは出る） | `audioSource` の参照先 wav がアセット未ビルド | `build_assets` を呼ぶ。または MHS Editor 側でアセット再インポート |
| 他の音と取り違えて再生される | 名前マッチが部分一致で先に既存音に当たっている（例: `BigJumpSe` が `jump` で `jumpComp` にバインドされる） | より具体的な判定（`bigjump`）を先頭に移す |
| `.ogg.assetmeta` が生成されない | MHS が動いていない / アセットビルドが走っていない | MHS 起動 or `build_assets` |
| TTS が無音 | `wit*` 以外のボイスを指定した | `list_available_voices` で `wit*` 取得して再生成 |
| BGM が途切れる | `generate_sfx_audio` で生成した / `loop=false` になっている | `generate_ambient_audio` で再生成 + space.hstf の `SoundComponent.loop=true` 設定 |
| BGM が二重再生される | `switchBGM` を介さず直接 `comp.play()` を呼んでいる | 必ず `playXxxBGM()` 経由（`switchBGM` がフェードアウト+切替を担当） |
| 差し替えたのに古い音が鳴る | MHS の `.ogg` キャッシュが古い | MHS を再起動、または `build_assets` で強制再ビルド |

---

## 失敗モード対策サマリ

新 SE 追加で踏みやすい失敗モードを 1 枚にまとめる:

| 失敗モード | 影響 | 回避策 |
|-----------|------|--------|
| **`audio/origin/` に新音源を書く**（2026-05-24 実例） | **silent failure**: ソース退避フォルダは build パイプラインから切断済みで `audio/<basename>_ogg.ogg` artifact が更新されないため、ゲームは旧音を鳴らし続ける | 差し替えは必ず **`audio/<artifact basename>.wav`**（`audio/` 直下）に置き、`build_assets` 後に `audio/<basename>.ogg` mtime を必ず ls 検証 |
| `build_assets` 後に artifact mtime を検証しない | 上記事故の検出ができず「成功」を報告してしまう | Step 4 の mtime チェックは **省略禁止** |
| 子エンティティ名 typo（例: `FlpSe` の文字落ち） | silent failure（音が出ないがエラーも出ない） | Step 5 native tool 自動化を必ず使用。`find_entity` で綴り検証 |
| 4 層同期のいずれか欠落（Maybe プロパティ / initialize 分岐 / playXxx メソッド / GameAudio エントリ） | TS エラー or silent failure | Step 8 のチェックリストを必ず通過。手で書かない |
| "more specific first" 違反（`flip` の後に `doubleflip` を判定） | `doubleflip` が `flipComp` にバインドされる silent failure | 派生語を基本語より上に書く。`AudioManager.ts:96-99` の既存パターンを参照 |
| 旧エディタで手作業依頼 | typo・layer ズレ・stale `space.hstf` | 禁止。新エディタ + native tools 必須 |
| `space.hstf` の `Audio` 親エンティティが無い / `FlipGravityAudioComponent` が外れている | 全音声が silent failure | Step 5 で `find_entity({target:"Audio"})` → 無ければ親作成から。コンポーネント有無も検証 |
| `generate_sfx_audio` で BGM 用音声を生成 | ループしない / 途中で切れる | BGM は `generate_ambient_audio` + `loop=true` |
| `audio/<name>.wav` と SoundComponent の `audioSource` 不一致 | silent failure | `audio/` の wav ファイル名（snake_case）と `SoundComponent.audioSource` を 1:1 で対応させる |

---

## 関連リソース

- `Scripts/AudioManager.ts` — 実装本体（`initialize()` 直上に同じ手順が AI-NOTE で書かれている）
- `Scripts/FlipGravity.ts` — ゲームロジックと配線フック（`GameAudio.*` 呼び出し箇所）
- `Docs/PROJECT_SUMMARY.md` — Known Constraints セクションに silent failure 警告
- `mhs-audio-setup` スキル — `space.hstf` 直接編集による Step 5 自動化（audio/ の wav を自動検出して子エンティティ一括作成）
- 公式組み込みスキル `generating-audio` / `generating-tts-audio` — 本スキルが内部的に使うネイティブツール (`generate_sfx_audio`, `generate_ambient_audio`, `generate_tts_audio`, `list_available_voices`) の出元
