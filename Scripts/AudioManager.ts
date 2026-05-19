/**
 * FlipGravity AudioManager — シングルトン + 子エンティティ名前発見方式
 *
 * space.hstf の `Audio` エンティティ直下に配置された子エンティティ群（SoundComponent 付き）を
 * `this.entity.getChildren()` でランタイム発見し、名前ベースで振り分ける。
 * `@editor @property() Maybe<Entity>` を使わないため Editor 手動バインド不要で、
 * mhs-audio-setup スキルが生成する space.hstf 構成そのままで実機でも動作する。
 */

import {
  component,
  Component,
  SoundComponent,
  SoundPlayInfo,
  AudioEmitterType,
  Vec2,
  subscribe,
  OnEntityStartEvent,
  ExecuteOn,
  type Entity,
  type Maybe,
} from 'meta/worlds';

// ── 音量 / フェード時間 ──
const BGM_VOLUME = 0.3;
const SE_VOLUME = 0.5;
const BGM_FADE_IN = 1.8;
const BGM_FADE_OUT = 1.8;

// ── シングルトン AudioManager ──

class FlipGravityAudioManager {
  private static instance: FlipGravityAudioManager | null = null;
  private initialized = false;

  // BGM
  private titleBgmComp: Maybe<SoundComponent> = null;
  private playBgmComp: Maybe<SoundComponent> = null;
  private resultBgmComp: Maybe<SoundComponent> = null;
  private currentBgmComp: Maybe<SoundComponent> = null;

  // SE
  private flipComp: Maybe<SoundComponent> = null;
  private doubleFlipComp: Maybe<SoundComponent> = null;
  private jumpComp: Maybe<SoundComponent> = null;
  private coinComp: Maybe<SoundComponent> = null;
  private deathComp: Maybe<SoundComponent> = null;
  private buttonComp: Maybe<SoundComponent> = null;
  private lightningComp: Maybe<SoundComponent> = null;
  private speedupComp: Maybe<SoundComponent> = null;
  private powerupComp: Maybe<SoundComponent> = null;

  private constructor() {}

  static getInstance(): FlipGravityAudioManager {
    if (!FlipGravityAudioManager.instance) {
      FlipGravityAudioManager.instance = new FlipGravityAudioManager();
    }
    return FlipGravityAudioManager.instance;
  }

  initialize(children: Entity[]): void {
    if (this.initialized) return;

    for (const child of children) {
      const name = child.name;
      const comp = child.getComponent(SoundComponent);
      if (!comp) continue;

      const lname = name.toLowerCase();

      // BGM (bgm_title / bgmtitle / BgmTitle 等のバリエーションを吸収)
      if (lname.includes('bgm') && lname.includes('title')) {
        this.titleBgmComp = comp;
      } else if (lname.includes('bgm') && lname.includes('play')) {
        this.playBgmComp = comp;
      } else if (lname.includes('bgm') && lname.includes('result')) {
        this.resultBgmComp = comp;
      }
      // SE (doubleflip は flip より先に判定)
      else if (lname.includes('doubleflip') || lname.includes('double_flip')) {
        this.doubleFlipComp = comp;
      } else if (lname.includes('flip')) {
        this.flipComp = comp;
      } else if (lname.includes('jump')) {
        this.jumpComp = comp;
      } else if (lname.includes('coin')) {
        this.coinComp = comp;
      } else if (lname.includes('death')) {
        this.deathComp = comp;
      } else if (lname.includes('lightning')) {
        this.lightningComp = comp;
      } else if (lname.includes('speedup') || lname.includes('speed_up')) {
        this.speedupComp = comp;
      } else if (lname.includes('button') || lname.includes('click')) {
        this.buttonComp = comp;
      } else if (lname.includes('powerup') || lname.includes('power_up') || lname.includes('star')) {
        this.powerupComp = comp;
      }
    }

    this.initialized = true;
  }

  // ── ヘルパー ──

  private playSfx(label: string, comp: Maybe<SoundComponent>): void {
    console.log(`[FlipAudio] playSfx(${label}) initialized=${this.initialized} comp=${!!comp}`);
    if (!comp) return;
    try {
      comp.loop = false;
      comp.soundEmitterType = AudioEmitterType.NonSpatial;
      comp.playVolume = SE_VOLUME;
      comp.minMaxPitch = new Vec2(1, 1);
      const playInfo = new SoundPlayInfo();
      playInfo.fadeInDuration = 0;
      comp.play(playInfo);
      console.log(`[FlipAudio] playSfx(${label}) play() succeeded`);
    } catch (e) {
      console.warn(`[FlipAudio] playSfx(${label}) threw:`, e);
    }
  }

  // BGM クロスフェード切替。target が current と同じなら何もしない。
  private switchBGM(label: string, target: Maybe<SoundComponent>): void {
    console.log(`[FlipAudio] switchBGM(${label}) initialized=${this.initialized} target=${!!target}`);
    if (!target) return;
    try {
      if (target === this.currentBgmComp) return;
      if (this.currentBgmComp) {
        try { this.currentBgmComp.stop(BGM_FADE_OUT); } catch (_e) { /* ignore */ }
      }
      target.loop = true;
      target.soundEmitterType = AudioEmitterType.NonSpatial;
      target.playVolume = BGM_VOLUME;
      target.minMaxPitch = new Vec2(1, 1);
      const playInfo = new SoundPlayInfo();
      playInfo.fadeInDuration = BGM_FADE_IN;
      target.play(playInfo);
      this.currentBgmComp = target;
      console.log(`[FlipAudio] switchBGM(${label}) play() succeeded`);
    } catch (e) {
      console.warn(`[FlipAudio] switchBGM(${label}) threw:`, e);
    }
  }

  // ── BGM ──

  playTitleBGM(): void { this.switchBGM('title', this.titleBgmComp); }
  playPlayBGM(): void { this.switchBGM('play', this.playBgmComp); }
  playResultBGM(): void { this.switchBGM('result', this.resultBgmComp); }

  stopBGM(): void {
    if (!this.currentBgmComp) return;
    try {
      this.currentBgmComp.stop(BGM_FADE_OUT);
      this.currentBgmComp = null;
    } catch (_e) { /* ignore */ }
  }

  // ── SE ──

  playFlip(): void { this.playSfx('flip', this.flipComp); }
  playDoubleFlip(): void { this.playSfx('doubleFlip', this.doubleFlipComp); }
  playJump(): void { this.playSfx('jump', this.jumpComp); }
  playCoin(): void { this.playSfx('coin', this.coinComp); }
  playDeath(): void { this.playSfx('death', this.deathComp); }
  playButton(): void { this.playSfx('button', this.buttonComp); }
  playLightning(): void { this.playSfx('lightning', this.lightningComp); }
  playSpeedup(): void { this.playSfx('speedup', this.speedupComp); }
  playPowerup(): void { this.playSfx('powerup', this.powerupComp ?? this.coinComp); }
}

// ── 静的 API (呼び出し側はこれだけ使う) ──

export const GameAudio = {
  playTitleBGM: () => FlipGravityAudioManager.getInstance().playTitleBGM(),
  playPlayBGM: () => FlipGravityAudioManager.getInstance().playPlayBGM(),
  playResultBGM: () => FlipGravityAudioManager.getInstance().playResultBGM(),
  stopBGM: () => FlipGravityAudioManager.getInstance().stopBGM(),
  playFlip: () => FlipGravityAudioManager.getInstance().playFlip(),
  playDoubleFlip: () => FlipGravityAudioManager.getInstance().playDoubleFlip(),
  playJump: () => FlipGravityAudioManager.getInstance().playJump(),
  playCoin: () => FlipGravityAudioManager.getInstance().playCoin(),
  playDeath: () => FlipGravityAudioManager.getInstance().playDeath(),
  playButton: () => FlipGravityAudioManager.getInstance().playButton(),
  playLightning: () => FlipGravityAudioManager.getInstance().playLightning(),
  playSpeedup: () => FlipGravityAudioManager.getInstance().playSpeedup(),
  playPowerup: () => FlipGravityAudioManager.getInstance().playPowerup(),
};

// ── エンティティ発見用コンポーネント ──
// space.hstf の Audio エンティティに本コンポーネントを追加すると、
// onStart で子エンティティの SoundComponent を名前ベースで自動収集する。

@component()
export class FlipGravityAudioComponent extends Component {
  @subscribe(OnEntityStartEvent, { execution: ExecuteOn.Everywhere })
  onStart() {
    FlipGravityAudioManager.getInstance().initialize(this.entity.getChildren());
  }
}
