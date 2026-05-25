---
name: customizing-audio
description: One-stop skill for adding new sounds to the FlipGravity project (SE such as flip, jump, coin, death, lightning, speed-up; BGM for title/play/result; button UI sounds; voices and jingles) — AI-generate audio, place it in `audio/`, create a SoundComponent child entity in `space.hstf`, plug a playback method into `Scripts/AudioManager.ts`, and call it at the right point in `Scripts/FlipGravity.ts`. Whenever a request involves **adding, replacing, or wiring playback timings** for SE / sfx / sound / audio / BGM / music / voice / TTS / sound effects / jingles / voice lines / cries / dialogue / sound swaps, the master_coordinator / planning / scripting / task agent must load this skill via switch_skills and follow every step.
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

A single skill that completes the loop "**from generating a sound to playing it**".
Call `generate_sfx_audio` / `generate_ambient_audio` / `generate_tts_audio` to save a `.wav` under `audio/`, create a SoundComponent child entity under the `Audio` entity in `space.hstf` (or re-bind an existing `audioSource`), add a playback method to `Scripts/AudioManager.ts`, and wire the firing point in `Scripts/FlipGravity.ts`.

Operates with the same pattern as the mole3 project (the `audioSource` property setter delegates ID binding to MHS).

## Triggers (conditions that always fire this skill)

- "Please replace the **flip sound** with something cooler"
- "Add a flashy jingle dedicated to **double flip**"
- "Change the **jump sound** to a cute sound effect"
- "On **coin pickup** play a sparkle, every 10 coins play a **powerup sound**"
- "Generate a dramatic **death** SE and add it"
- "Add a flashy SE to the **lightning effect**"
- "Replace the **in-play BGM** with a 30-second looping track"
- "Add a fanfare / voice to the **result screen**"
- Generalized: any add / replace / new firing-point wiring for sound effects / SE / sfx / sound / BGM / music / voice / TTS / voice lines / cries / dialogue / jingles

## Important: do not delegate manual work to the user

**The AI Assistant executes every step itself**. Adding child entities to `space.hstf` and setting `audioSource` is also completed in the new editor's native tools.

Delegating manual work in the legacy editor is **forbidden** (it causes typo-driven silent failures).

## Architecture

FlipGravity audio uses **a singleton `FlipGravityAudioManager` + child-entity name discovery** (same as mole3). The implementation lives in `Scripts/AudioManager.ts`, and the wiring hook is in `Scripts/FlipGravity.ts`.

```
Scripts/FlipGravity.ts
  GameAudio.playFlip()  ──▶  FlipGravityAudioManager (singleton)
                                ├── SoundComponent (audioSource: audio/flip_se.wav)
                                ├── SoundComponent (audioSource: audio/bgm_main.wav, loop=true)
                                └── ...
```

`FlipGravityAudioComponent` (attached to the `Audio` entity in `space.hstf`) traverses `this.entity.getChildren()` on `OnEntityStartEvent` and binds each child entity name to a field via **lowercase substring match**.

### 4-layer sync

| Layer | Edit target | Content |
|---|---|---|
| 1. **Asset** | `audio/<name>.wav` | AI-generate (`generate_sfx_audio` etc.) → `build_assets` |
| 2. **Entity** | `Audio` child entity in `space.hstf` | Bind a SoundComponent with `audioSource: "audio/<name>.wav"` |
| 3. **Playback API** | `Scripts/AudioManager.ts` | `Maybe<SoundComponent>` field + name-match if branches + `playXxx()` |
| 4. **Game wiring** | `Scripts/FlipGravity.ts` (or another script) | Call `GameAudio.playXxx()` |

For replacement only, re-binding `audioSource` in layer 2 is enough (layers 3 and 4 can be skipped).

## Existing audio inventory and duration reference (as of 2026-05)

Corresponding entities in space.hstf (PascalCase): `TitleBgm`, `PlayingBgm`, `ResultBgm`, `ButtonSe`, `CoinSe`, `DeathSe`, `DoubleFlipSe`, `FlipSe`, `SpeedupSe`, etc.

AudioManager name-match keywords: `bgm+title`, `bgm+play`, `bgm+result`, `doubleflip` / `double_flip`, `flip`, `jump`, `coin`, `death`, `lightning`, `speedup` / `speed_up`, `button` / `click`.

### SE list (continuous-firing, short)

| Entity | Artifact | Length | Recommended duration on replacement |
|---|---|---|---|
| ButtonSe | `button_se_ogg.ogg` | **0.06 s** | `0.1` |
| DoubleFlipSe | `double_flip_se_ogg.ogg` | **0.10 s** | `0.15` |
| FlipSe | `flip_se_ogg.ogg` | **0.12 s** | `0.2` |
| CoinSe | `coin_se_ogg.ogg` | **0.20 s** | `0.3` |
| SpeedupSe | `speedup_se_ogg.ogg` | **0.30 s** | `0.4` |
| DeathSe | `death_se_ogg.ogg` | **0.40 s** | `0.5` |

### BGM list (looping tracks)

| Entity | Artifact | Length | Recommended duration on replacement |
|---|---|---|---|
| ResultBgm | `result_bgm_ogg.ogg` / `result_bgm_2_ogg.ogg` | **14.28 s** | `15` |
| TitleBgm | `title_bgm_ogg.ogg` / `title_bgm_2_ogg.ogg` | **24.36 s** | `25` |
| (main) | `bgm_main_ogg.ogg` | **27.43 s** | `28` |
| PlayingBgm | `playing_bgm_ogg.ogg` / `playing_bgm_2_ogg.ogg` | **59.80 s** | `60` |

**Do not add the `_ogg` suffix to new files** (legacy naming, no need to inherit). `audio/origin/` is **a historical source-stash folder** disconnected from the build pipeline (read-only — do not write new files there).

---

## Workflow

Always execute the following **in order**.

### Step 1: Decide the kind of sound

| What the user wants | Tool to use |
|---|---|
| Sound effects, impact sounds, short jingles, coin sounds, comical sounds | **`generate_sfx_audio`** |
| BGM, ambient sounds, looping tracks 15 seconds or longer | **`generate_ambient_audio`** |
| Character dialogue, calls such as "Get Ready!" | **`generate_tts_audio`** (call `list_available_voices` in advance to obtain a `wit*` voice) |

### Step 2: Decide the file name and destination

- **Destination**: `audio/<name>.wav` (directly under `audio/`, no subdirectories, `audio/origin/` not allowed)
- **Naming rule**: **snake_case + `.wav`**, do **not** add the `_ogg` suffix
  - SE: `<name>_se.wav` (example: `powerup_se.wav`)
  - BGM: `<name>_bgm.wav` (example: `boss_bgm.wav`)
  - Voice: `voice_<text>.wav` (example: `voice_get_ready.wav`)
- Check `glob_local_files({pattern: "audio/*"})` to make sure the name does not collide with an existing sound

#### Note for replacement

When replacing an existing sound (e.g. `flip_se_ogg.ogg`), still output the new wav with **a concise name that does not include `_ogg`** (example: `audio/flip_se.wav`). In Step 5, re-point the SoundComponent's `audioSource` to the new wav. The old `_ogg.ogg` artifact becomes orphaned but is harmless.

### Step 3: Generate the `.wav` with AI

#### SFX

```
generate_sfx_audio({
  prompt: "snappy retro arcade 'whoosh-flip' sound for gravity flip, single instant burst, bright and punchy, 0.2 seconds maximum",
  destinationPath: "audio/flip_se.wav",
  duration: 0.2
})
```

**Rules for choosing duration**:

1. **The user explicitly specifies a length** → use that value (e.g. "to a 0.5-second flashy jingle" → `duration: 0.5`)
2. **Replacing an existing SE / BGM with no explicit length** → **use the "Recommended duration on replacement" column from the "Existing audio inventory and duration reference" table** (to maintain the same feel as the existing sound)
   - Example: replacing FlipSe with no length specified → recommended `0.2` (existing is 0.12s)
   - Example: replacing CoinSe with no length specified → recommended `0.3` (existing is 0.20s)
3. **Newly adding with no explicit length** → use the following defaults per use case:
   - Continuous-firing SE (flip / jump / coin): `0.2–0.4`
   - One-shot SE (death / speed-up / lightning): `0.4–0.7`
   - Jingle (bonus / fever): `1.0–1.5`
   - Button UI sound: `0.1`

**Prompt tips**:
- Write in English (precision is higher than Japanese)
- **Explicitly specify the length in seconds** — include `"X seconds maximum"` inside the `prompt` matching the `duration` value (with `duration` alone the model can fall well below the cap, so steer from the prompt side too)
- **For continuous-firing SFX, always include `"extremely short"`, `"single instant burst"`, and `"X seconds maximum"`** — the model can interpret the seconds loosely and produce 5–10 second long sounds
- **The `duration` parameter is required** (officially undocumented but empirically works as an upper bound)
- **Tone adjectives**: retro arcade, 8-bit, chiptune, punchy, snappy, bright, satisfying, woosh, sparkle, futuristic
- **Avoid**: realistic / scary / long / sustained / loop / ambient

#### Ambient (BGM)

```
generate_ambient_audio({
  prompt: "upbeat chiptune game BGM for endless runner, 130 BPM, looping, energetic, futuristic synth, 25 seconds",
  output_path: "audio/playing_bgm.wav"
})
```

**Rules for length** (same policy as SFX):

1. **The user explicitly specifies a length** → use that value
2. **Replacing an existing BGM with no explicit length** → use the "Recommended duration on replacement" column from the "Existing audio inventory and duration reference" table
   - Example: replacing TitleBgm → recommended `25` (existing is 24.36s)
   - Example: replacing PlayingBgm → recommended `60` (existing is 59.80s)
3. **Newly adding with no explicit length** → default to `25` seconds

- Always include `"looping"`
- Include `"<N> seconds"` at the end of the prompt to steer the length

#### TTS

```
voices = list_available_voices()
generate_tts_audio({
  text: "Get ready!",
  voice: "wit_en_us_male_1",
  output_path: "audio/voice_get_ready.wav"
})
```

- Voices outside `wit*` will not work

### Step 4: Register the asset

```
build_assets({inputs: ["audio/<name>.wav"]})
```

This generates / updates `audio/<name>.wav.assetmeta`.

### Step 5: Create or re-bind a SoundComponent (same pattern as mole3)

**For replacement**: find the existing SoundComponent entity and re-point its `audioSource` to the new wav.

**For new addition**: create a child entity and bind its `audioSource` to the new wav.

#### Replacement workflow

```
# 1. Get the existing entity ID (e.g. FlipSe)
find_entity({target: "FlipSe", searchMethod: "by_name", template_path: "space.hstf"})
→ <flipSeEntityId>

# 2. Re-point audioSource to the new wav (MHS auto-updates the soundAsset ID binding)
bulk_set_entity_component_properties({
  entity_path: "<flipSeEntityId>",
  template_path: "space.hstf",
  properties: {
    "SoundComponent.audioSource": "audio/flip_se.wav"
  }
})

template_save({template_path: "space.hstf"})
```

→ **Done**. MHS reads the id from `audio/flip_se.wav.assetmeta` and automatically binds the SoundComponent's `soundAsset.ingestionId` / `packageOrRemoteId` / `targetId`.

#### New-addition workflow

```
# 1. Get the Audio parent entity
find_entity({target: "Audio", searchMethod: "by_name", template_path: "space.hstf"})
→ <audioEntityId>

# 2. Create the child entity (with a PascalCase name)
create_entity({
  parent_entity_path: "<audioEntityId>",
  template_path: "space.hstf",
  name: "PowerupSe"
})
→ <newEntityId>

# 3. Add a SoundComponent
add_component_to_entity({
  entity_path: "<newEntityId>",
  template_path: "space.hstf",
  componentType: "SoundComponent"
})

# 4. Set properties (delegate ID binding to the audioSource setter)
bulk_set_entity_component_properties({
  entity_path: "<newEntityId>",
  template_path: "space.hstf",
  properties: {
    "SoundComponent.audioSource": "audio/powerup_se.wav",
    "SoundComponent.soundEmitterType": "NonSpatial",
    "SoundComponent.loop": false           // true for BGM
  }
})

template_save({template_path: "space.hstf"})
```

#### Verify

```
find_entity({target: "PowerupSe", searchMethod: "by_name", template_path: "space.hstf"})
```

→ If the created entity is returned, success. If there is a typo, fix the `name` with `modify_entity` and `template_save` again.

**Name-match rule**: AudioManager **lowercases the child entity name and matches via `lname.includes(...)`** (e.g. `PowerupSe` → `'powerupse'` → matches `lname.includes('powerup')`).

### Step 6: Add a playback method to `Scripts/AudioManager.ts` (new addition only)

For replacement only, **this step is unnecessary** (the existing SoundComponent's `audioSource` was re-pointed, and the AudioManager name binding still works as-is).

For a new addition, make **4 edits** in `AudioManager.ts`:

#### 6-1. Add a property

```typescript
private powerupComp: Maybe<SoundComponent> = null;
```

#### 6-2. Add a branch to the name match in `initialize()`

```typescript
} else if (lname.includes('powerup') || lname.includes('power_up')) {
  this.powerupComp = comp;
}
```

**Ordering note ("more specific first" rule)**: judge a derived word **before** the base word (e.g. `doubleflip` before `flip`, `bigjump` before `jump`). Violating this binds the derived word to the base word's Comp field, causing a silent failure.

#### 6-3. Add a `playXxx()` method

```typescript
playPowerup(): void { this.playSfx('powerup', this.powerupComp); }
```

For BGM use `switchBGM('boss', this.bossBgmComp)`.

#### 6-4. Expose on the `GameAudio` object

```typescript
export const GameAudio = {
  // ... existing ...
  playPowerup: () => FlipGravityAudioManager.getInstance().playPowerup(),
};
```

### Step 7: Wire the call site in `Scripts/FlipGravity.ts` (new addition only)

Representative hook points (line numbers as of 2026-05):

| When to play | Edit location | Existing example |
|---|---|---|
| Title screen display | `Scripts/FlipGravity.ts:731` | `GameAudio.playTitleBGM()` |
| Game start | `Scripts/FlipGravity.ts:780` | `GameAudio.playPlayBGM()` |
| On death | `Scripts/FlipGravity.ts:831, 872` | `GameAudio.playDeath()` |
| Result display | `Scripts/FlipGravity.ts:908` | `GameAudio.playResultBGM()` |
| Gravity flip | `Scripts/FlipGravity.ts:1022, 1030` | `GameAudio.playFlip()` / `playDoubleFlip()` |
| Jump | `Scripts/FlipGravity.ts:1057` | `GameAudio.playJump()` |
| Lightning effect | `Scripts/FlipGravity.ts:1150` | `GameAudio.playLightning()` |
| Speed-up | `Scripts/FlipGravity.ts:1232` | `GameAudio.playSpeedup()` |
| Coin pickup | `Scripts/FlipGravity.ts:1389` | `GameAudio.playCoin()` |
| Any button tap | `Scripts/FlipGravity.ts:632, 640, 643, 671, 677, 683` | `GameAudio.playButton()` |

**Example**: for "play a powerup sound every 10 coins", insert right after `GameAudio.playCoin()` at `Scripts/FlipGravity.ts:1389`:

```typescript
GameAudio.playCoin();
if (this.coinsCollected % 10 === 0) GameAudio.playPowerup();
```

### Step 8: Checklist

#### For replacement (minimal case)

- [ ] The new wav is placed at `audio/<name>.wav` (`_ogg` not needed, `audio/origin/` not allowed)
- [ ] `build_assets({inputs: ["audio/<name>.wav"]})` has been run
- [ ] The existing SoundComponent entity's `audioSource` has been re-pointed to the new wav (`bulk_set_entity_component_properties`)
- [ ] `template_save` has been run

#### For new addition (4-layer sync)

- [ ] **Layer 1**: `audio/<name>.wav` exists directly under `audio/` and `build_assets` has generated the assetmeta
- [ ] **Layer 2**: a SoundComponent child entity is added under the `Audio` entity in `space.hstf`, bound with `audioSource: "audio/<name>.wav"`. The entity name contains a match keyword (lowercase substring match). The spelling has been verified with `find_entity`.
- [ ] **Layer 3**: `Scripts/AudioManager.ts` has **all** of: (a) a `Maybe<SoundComponent>` field, (b) an `lname.includes(...)` branch in `initialize()` (with "more specific first" ordering), (c) a `playXxx()` method, (d) a `GameAudio` entry at the bottom of the file
- [ ] **Layer 4**: the caller (e.g. `Scripts/FlipGravity.ts`) fires `GameAudio.playXxx()`

### Step 9: Verify

Confirm that `build_assets` runs without errors. If possible, ask the user to verify the following on device too:

1. **Entity check** — the SoundComponent entity added / edited in Step 5 exists in `space.hstf` with the correct spelling, and `audioSource` points to `audio/<name>.wav`
2. **Behavior check** — trigger the relevant hook and confirm the sound plays. **For continuous-firing cases, confirm it ends instantly as intended** (if it keeps playing for 5+ seconds, regenerate `audio/<name>.wav`)
3. **Log check** — the console shows `[FlipAudio] playSfx(xxx) initialized=true comp=true` and `[FlipAudio] playSfx(xxx) play() succeeded`. If `comp=false`, the name match in layer 2 or layer 3 failed

---

## Naming conventions summary

| Kind | Example | Rule |
|---|---|---|
| File name (wav) | `flip_se.wav`, `playing_bgm.wav`, `voice_get_ready.wav` | **snake_case + .wav**, do **not** add the `_ogg` suffix |
| Entity name (space.hstf) | `FlipSe`, `PlayingBgm`, `VoiceGetReady` | **PascalCase** |
| AudioManager property | `flipComp`, `playBgmComp`, `voiceGetReadyComp` | **camelCase + Comp suffix** |
| Name-match check | `lname.includes('flip')`, `lname.includes('bgm') && lname.includes('play')` | **All lowercased, substring match** |
| Playback method | `playFlip()`, `playPlayBGM()`, `playVoiceGetReady()` | **playPascalCase** |
| GameAudio key | `playFlip`, `playPlayBGM` | **playPascalCase** |

Legacy `<name>_ogg.ogg` survives only for existing files. New files must not use the `_ogg` suffix.

---

## Audio parameter guidelines (defaults for new additions)

For replacement, prefer the "Existing audio inventory and duration reference" table at the top. Use the defaults below only for new additions.

| Use | Length (duration) | volume | pitch |
|---|---|---|---|
| Flip sound (continuous-firing SFX) | `0.2` (existing FlipSe = 0.12s) | `SE_VOLUME = 0.5` | Constant |
| Jump sound | `0.2` | 0.5 | Constant |
| Coin pickup sound | `0.3` (existing CoinSe = 0.20s) | 0.5 | If combo-linked, 1.0→1.4 |
| Death SE | `0.5` (existing DeathSe = 0.40s) | 0.5 | Constant |
| Button SE | `0.1` (existing ButtonSe = 0.06s) | 0.5 | Constant |
| Lightning / Speed-up SE | `0.4` (existing SpeedupSe = 0.30s) | 0.5 | Constant |
| Jingle (bonus, fever, etc.) | `1.2` | 0.5 | Constant |
| TTS dialogue | Depends on text (duration not required) | 0.5 | Constant |
| Looping BGM | `25` (based on existing title / main) | `BGM_VOLUME = 0.3` (crossfade 1.8s) | Constant |

Constants at the top of `AudioManager.ts` (`BGM_VOLUME`, `SE_VOLUME`, `BGM_FADE_IN`, `BGM_FADE_OUT`) can be tweaked for global adjustments.

---

## Anti-patterns

| Do not do this | Reason |
|---|---|
| **Write a new sound source under `audio/origin/`** | ⚠ **Directly causes silent failure** (real case on 2026-05-24 11:53). `audio/origin/` is an isolated folder, unreachable from SoundComponent. Always place new sources at `audio/<name>.wav` (directly under `audio/`) |
| **Manually write `soundAsset.ingestionId` / `packageOrRemoteId` / `targetId`** | Delegate to the MHS `audioSource` setter for automatic binding. Manual edits risk inconsistency with MHS's internal IDs |
| **Adding the `_ogg` suffix to a new file name** | Legacy naming, no need to inherit. Plain `<name>.wav` is fine |
| Delegating manual work in the legacy editor to the user | Typo silent failure. Always use Step 5 native-tool automation |
| Generating continuous-firing SFX (flip / jump / coin) at 1+ seconds | Causes chaos on multiple firings. Include `"extremely short"` / `"X seconds maximum"` in the prompt and specify `duration: 0.4` or less |
| Omitting the `duration` parameter | The seconds specified in the prompt alone is not guaranteed. Required for SFX |
| Using `camelCase` / `PascalCase` for file names | Existing files use snake_case |
| Creating a subdirectory like `audio/sub_dir/foo.wav` | AudioManager only discovers child entities directly under `Audio` |
| Putting `lname.includes('flip')` before `lname.includes('doubleflip')` | `doubleflip` binds to `flipComp`, a silent failure. **Judge the derived word before the base word** |
| Generating BGM with `generate_sfx_audio` | Will not loop. Always use `generate_ambient_audio` + `loop=true` |
| Using a voice other than `wit*` for TTS | Does not work |
| Saving anything other than `wav` (mp3, ogg) directly | MHS input assumes `.wav` (the `audioSource` setter expects a wav path) |
| Calling `comp.play()` directly while a BGM is playing | Go through `switchBGM()` for crossfade + switch |

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| **Sound was generated but the old sound keeps playing (case 1)** (real case on 2026-05-24 11:53) | Placed the new wav at `audio/origin/<name>.wav` | Re-place the new wav at `audio/<name>.wav` (directly under `audio/`) and re-run |
| **Sound was generated but the old sound keeps playing (case 2)** (real case on 2026-05-24 12:20) | wav is in the right place but the `audioSource` setter was not called | Run Step 5's `bulk_set_entity_component_properties` with `SoundComponent.audioSource: "audio/<name>.wav"` |
| Continuous-firing SFX plays for 5–10 seconds | The prompt-only seconds specification is not honored / `duration` not set | Include `"extremely short"` / `"single instant burst"` / `"X seconds maximum"` and specify `duration: 0.4` |
| Added a new SoundComponent but no sound plays (`comp=false` log) | Entity name typo / mismatch with the name-match string | Verify the name with `find_entity`, confirm it matches the keyword in `lname.includes(...)` |
| The wrong sound plays | The name-match substring hits an existing sound first (e.g. `BigJumpSe` matches `jump` and binds to `jumpComp`) | Move a more specific check (`bigjump`) earlier |
| TTS is silent | A voice other than `wit*` is specified | Use `list_available_voices` to obtain a `wit*` voice |
| BGM cuts off | Generated with `generate_sfx_audio` / `loop=false` | Regenerate with `generate_ambient_audio` + set `loop=true` in space.hstf |
| BGM plays twice | Did not go through `switchBGM` | Go through `playXxxBGM()` (which delegates fade-out + switch to `switchBGM`) |

---

## Comparison with mole3

| Item | mole3 | FlipGravity |
|---|---|---|
| Existing artifact naming | `audio/<name>.ogg` | `audio/<name>_ogg.ogg` (legacy) |
| New wav placement | `audio/<name>.wav` | `audio/<name>.wav` (no `_ogg`) |
| Uses the `audioSource` setter | ✓ | ✓ (since 3.0.0) |
| Manual ingestionId edits | Not needed | Not needed (since 3.0.0) |
| SoundComponent name-discovery method | Same | Same |

**In v3.0.0, integrated with the mole3 workflow**. The special-case processing for replacement (manual ingestionId rewrite, etc.) is removed and unified onto MHS auto-binding via the `audioSource` setter.

---

## Related resources

- `Scripts/AudioManager.ts` — the implementation (procedure noted in an AI-NOTE directly above `initialize()`)
- `Scripts/FlipGravity.ts` — game logic and wiring hooks
- `Docs/PROJECT_SUMMARY.md` — silent-failure warning in the Known Constraints section
- `mhs-audio-setup` skill — Step 5 automation via direct editing of `space.hstf`
- Official built-in skills `generating-audio` / `generating-tts-audio` — providers of the native tools
- `C:\Users\umezy\StudioProjects\mole3\Assistant\skills\generating-mole-audio\generating-mole-audio.md` — the mole3 skill used as a reference
