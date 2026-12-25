import { getThemeConfig } from '../data/themes';
import type { ThemeId } from '../types/game';

// Pentatonic major scale for joyful rising combo chimes (C5 -> C7)
const COMBO_SCALE = [
  523.25, 587.33, 659.25, 783.99, 880.0,
  1046.5, 1174.66, 1318.51, 1567.98, 1760.0,
];

class AudioEngineImpl {
  private ctx: AudioContext | null = null;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private currentTheme: ThemeId = 'fruit';
  private feverMode = false;

  sfxEnabled = true;
  bgmEnabled = true;
  voiceEnabled = true;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  unlock(): void {
    this.ensureContext();
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.14,
    slideToFreq?: number,
    delay = 0,
  ): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideToFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playShoot(themeId: ThemeId): void {
    if (themeId === 'space') {
      this.playTone(920, 0.11, 'sawtooth', 0.06, 360);
    } else if (themeId === 'ocean' || themeId === 'animal') {
      this.playTone(360, 0.1, 'sine', 0.11, 740);
    } else {
      this.playTone(460, 0.09, 'triangle', 0.11, 780);
    }
  }

  playHit(combo: number, fever: boolean): void {
    const idx = Math.min(COMBO_SCALE.length - 1, Math.max(0, combo % COMBO_SCALE.length));
    const base = COMBO_SCALE[idx];
    // Warm marimba pop
    this.playTone(base, 0.18, 'triangle', 0.15);
    this.playTone(base * 1.5, 0.12, 'sine', 0.07, undefined, 0.02);
    if (fever) {
      this.playTone(base * 2, 0.16, 'sine', 0.08, undefined, 0.04);
    }
  }

  playWordClear(): void {
    this.playTone(659.25, 0.12, 'triangle', 0.14, undefined, 0);
    this.playTone(783.99, 0.12, 'triangle', 0.14, undefined, 0.06);
    this.playTone(1046.5, 0.24, 'triangle', 0.16, undefined, 0.12);
  }

  playMiss(): void {
    // Gentle non-scary cartoon boing
    this.playTone(240, 0.13, 'sine', 0.11, 175);
  }

  playLifeLost(): void {
    this.playTone(330, 0.15, 'triangle', 0.12, 220, 0);
    this.playTone(220, 0.2, 'triangle', 0.11, 150, 0.12);
  }

  playCoin(): void {
    this.playTone(987.77, 0.09, 'sine', 0.12, undefined, 0);
    this.playTone(1318.51, 0.22, 'sine', 0.14, undefined, 0.07);
  }

  playFreeze(): void {
    [1046.5, 1318.5, 1568, 2093].forEach((f, i) => {
      this.playTone(f, 0.24, 'sine', 0.09, undefined, i * 0.045);
    });
  }

  playRainbowBomb(): void {
    this.playTone(280, 0.28, 'triangle', 0.16, 1180, 0);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.playTone(f, 0.3, 'sine', 0.11, undefined, 0.06 + i * 0.04);
    });
  }

  playHeal(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.playTone(f, 0.18, 'sine', 0.11, undefined, i * 0.06);
    });
  }

  playFeverStart(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      this.playTone(f, 0.22, 'triangle', 0.14, undefined, i * 0.055);
    });
  }

  playBossWarning(): void {
    [392, 440, 392, 523.25].forEach((f, i) => {
      this.playTone(f, 0.18, 'sawtooth', 0.06, undefined, i * 0.16);
    });
  }

  playVictory(): void {
    const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const delays = [0, 0.1, 0.2, 0.32, 0.48, 0.6];
    melody.forEach((f, i) => {
      this.playTone(f, i === melody.length - 1 ? 0.5 : 0.16, 'triangle', 0.15, undefined, delays[i]);
    });
  }

  playTryAgain(): void {
    [440, 392, 349.23, 392].forEach((f, i) => {
      this.playTone(f, 0.2, 'sine', 0.11, undefined, i * 0.15);
    });
  }

  playClick(): void {
    this.playTone(620, 0.05, 'triangle', 0.08, 760);
  }

  startBgm(themeId: ThemeId, fever = false): void {
    this.currentTheme = themeId;
    this.feverMode = fever;
    this.stopBgm();
    if (!this.bgmEnabled) return;

    const theme = getThemeConfig(themeId);
    const bpm = theme.bgmTempoBpm * (fever ? 1.18 : 1);
    const stepMs = Math.round((60 / bpm / 2) * 1000);

    const tick = () => {
      if (!this.bgmEnabled) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;

      const note = theme.bgmNotes[this.bgmStep % theme.bgmNotes.length];
      const now = ctx.currentTime;

      // Soft marimba lead
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(fever ? note * 1.122 : note, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.036, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + stepMs / 1000 * 0.85);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + stepMs / 1000);

      // Gentle bass on beats 0 and 4
      if (this.bgmStep % 4 === 0) {
        const bass = ctx.createOscillator();
        const bGain = ctx.createGain();
        bass.type = 'triangle';
        bass.frequency.setValueAtTime(note / 2, now);
        bGain.gain.setValueAtTime(0.001, now);
        bGain.gain.linearRampToValueAtTime(0.028, now + 0.02);
        bGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.25);
        bass.connect(bGain);
        bGain.connect(ctx.destination);
        bass.start(now);
        bass.stop(now + 0.27);
      }

      this.bgmStep++;
    };

    this.bgmTimer = window.setInterval(tick, stepMs);
  }

  updateBgmFever(fever: boolean): void {
    if (this.feverMode !== fever && this.bgmTimer !== null) {
      this.startBgm(this.currentTheme, fever);
    }
  }

  stopBgm(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  /**
   * Kid-friendly English Phonics / Word pronunciation via Web Speech API
   */
  speakEnglish(text: string): void {
    if (!this.voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text.toLowerCase());
      utter.lang = 'en-US';
      utter.rate = text.length === 1 ? 1.05 : 0.9;
      utter.pitch = 1.15;
      utter.volume = 0.85;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech synthesis errors on unsupported headless environments
    }
  }

  speakSticker(wordEn: string, nameZh: string): void {
    if (!this.voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const enUtter = new SpeechSynthesisUtterance(wordEn.toLowerCase());
      enUtter.lang = 'en-US';
      enUtter.rate = 0.88;
      enUtter.pitch = 1.1;
      const zhUtter = new SpeechSynthesisUtterance(nameZh);
      zhUtter.lang = 'zh-CN';
      zhUtter.rate = 0.96;
      zhUtter.pitch = 1.1;
      window.speechSynthesis.speak(enUtter);
      window.speechSynthesis.speak(zhUtter);
    } catch {
      // Ignore speech synthesis errors
    }
  }
}

export const audioEngine = new AudioEngineImpl();
