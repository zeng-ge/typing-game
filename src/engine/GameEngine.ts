import { getThemeConfig } from '../data/themes';
import type {
  BossEntity,
  BulletTrailId,
  FallingTarget,
  GameHudSnapshot,
  GameResult,
  KeyStat,
  LevelConfig,
  PlayMode,
  PowerUpType,
  Projectile,
  SpeedPreset,
  ThemeId,
  TurretSkinId,
} from '../types/game';
import { audioEngine } from './AudioEngine';
import { BackgroundRenderer } from './BackgroundRenderer';
import { findMostUrgentChar, matchKeystroke } from './InputManager';
import { ParticleSystem } from './ParticleSystem';
import { drawCartoonBody, renderBoss, renderFallingTarget } from './SpriteRenderer';
import { renderProjectiles, renderTurret } from './TurretRenderer';
import { SPRITE_MAP } from '../data/themes';

export interface GameEngineCallbacks {
  onHudUpdate: (hud: GameHudSnapshot) => void;
  onGameOver: (result: GameResult) => void;
  onWrongKey: (pressedChar: string, expectedChar: string | null) => void;
  onHitKey: (char: string) => void;
  onBossBanner?: (bossNameZh: string) => void;
}

export interface GameEngineOptions {
  level: LevelConfig;
  themeId: ThemeId;
  mode: PlayMode;
  speedPreset: SpeedPreset;
  turretSkin: TurretSkinId;
  bulletTrail: BulletTrailId;
  callbacks: GameEngineCallbacks;
}

const SPEED_MULTIPLIER: Record<SpeedPreset, number> = {
  slow: 0.72,
  normal: 1.0,
  fast: 1.32,
};

export function computeStarRating(
  victory: boolean,
  accuracy: number,
  lives: number,
  maxLives: number,
): number {
  if (!victory) return 0;
  if (accuracy >= 92 && lives >= maxLives - 1) return 3;
  if (accuracy >= 80 || lives >= Math.ceil(maxLives / 2)) return 2;
  return 1;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private opts: GameEngineOptions;

  private width = 960;
  private height = 560;
  private dpr = 1;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private running = false;
  private finished = false;
  private paused = false;

  private time = 0;
  private elapsedSeconds = 0;
  private spawnTimerMs = 400;
  private hudThrottle = 0;
  private hitStopTimer = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;

  private bg = new BackgroundRenderer();
  private fx = new ParticleSystem();

  private targets: FallingTarget[] = [];
  private projectiles: Projectile[] = [];
  private boss: BossEntity | null = null;
  private pendingBossHits = 0;
  private bossSpawned = false;
  private bossDefeated = false;

  private turretAngle = -Math.PI / 2;
  private turretRecoil = 0;

  private score = 0;
  private coinsEarned = 0;
  private combo = 0;
  private maxCombo = 0;
  private lives = 5;
  private maxLives = 5;

  private spawnedCount = 0;
  private clearedCount = 0;
  private missedTargets = 0;
  private totalKeystrokes = 0;
  private correctKeystrokes = 0;
  private recentMissStreak = 0;

  private feverMeter = 0;
  private feverActive = false;
  private feverRemainingMs = 0;
  private freezeRemainingMs = 0;

  private defeatedSprites = new Set<string>();
  private wordsLearnedMap = new Map<string, string>();
  private keyStatsDelta: Record<string, KeyStat> = {};
  private idSeq = 0;

  constructor(canvas: HTMLCanvasElement, opts: GameEngineOptions) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas 2D context unavailable');
    }
    this.ctx = context;
    this.opts = opts;
    this.maxLives = opts.mode === 'zen' ? 99 : 5;
    this.lives = this.maxLives;
    this.resize();
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(360, rect.width || 960);
    this.height = Math.max(280, rect.height || 520);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTimestamp = performance.now();
    audioEngine.startBgm(this.opts.themeId, false);
    // Spawn first friendly target right away so screen feels alive!
    this.spawnTarget();
    this.pushHud();
    this.loop(this.lastTimestamp);
  }

  stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    audioEngine.stopBgm();
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      audioEngine.stopBgm();
    } else if (this.running && !this.finished) {
      this.lastTimestamp = performance.now();
      audioEngine.startBgm(this.opts.themeId, this.feverActive);
    }
    this.pushHud();
  }

  isPaused(): boolean {
    return this.paused;
  }

  getTurretPos(): { x: number; y: number } {
    return { x: this.width / 2, y: this.height - 34 };
  }

  handleKey(char: string): void {
    if (!this.running || this.paused || this.finished) return;
    audioEngine.unlock();

    const upper = char.toUpperCase();
    this.totalKeystrokes++;

    const match = matchKeystroke(upper, this.targets, this.boss, this.pendingBossHits);
    if (match.kind === 'miss') {
      this.combo = 0;
      this.feverMeter = Math.max(0, this.feverMeter - 0.14);
      if (match.expectedChar) {
        this.recordKeyStat(match.expectedChar, false);
      } else {
        this.recordKeyStat(upper, false);
      }
      audioEngine.playMiss();
      this.turretRecoil = 0.35;
      this.opts.callbacks.onWrongKey(upper, match.expectedChar);
      this.pushHud();
      return;
    }

    // Correct hit!
    this.correctKeystrokes++;
    this.recentMissStreak = 0;
    this.recordKeyStat(upper, true);
    this.combo++;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.opts.callbacks.onHitKey(upper);

    // Fill Fever Meter
    if (!this.feverActive) {
      this.feverMeter = Math.min(1, this.feverMeter + 0.1);
      if (this.feverMeter >= 1) {
        this.activateFever();
      }
    }

    const turret = this.getTurretPos();
    const theme = getThemeConfig(this.opts.themeId);

    if (match.kind === 'target') {
      const target = match.target;
      if (target.text.length > 1) {
        target.locked = true;
      }
      target.pendingHits++;

      const angle = Math.atan2(target.y - turret.y, target.x - turret.x);
      this.turretAngle = angle;
      this.turretRecoil = 1;
      const muzzleX = turret.x + Math.cos(angle) * 44;
      const muzzleY = turret.y + Math.sin(angle) * 44;

      this.fx.spawnMuzzleFlash(muzzleX, muzzleY, angle, theme.bulletColor);
      audioEngine.playShoot(this.opts.themeId);

      this.projectiles.push({
        id: `p_${++this.idSeq}`,
        x: muzzleX,
        y: muzzleY,
        startX: muzzleX,
        startY: muzzleY,
        targetId: target.id,
        targetIsBoss: false,
        targetX: target.x,
        targetY: target.y,
        progress: 0,
        speed: 6.8,
        color: theme.bulletColor,
        trail: [{ x: muzzleX, y: muzzleY }],
        trailStyle: this.opts.bulletTrail,
        fever: this.feverActive,
        hitChar: upper,
        isFinalHit: match.isFinalChar,
      });
    } else if (match.kind === 'boss' && this.boss) {
      this.pendingBossHits++;
      const angle = Math.atan2(this.boss.y - turret.y, this.boss.x - turret.x);
      this.turretAngle = angle;
      this.turretRecoil = 1;
      const muzzleX = turret.x + Math.cos(angle) * 44;
      const muzzleY = turret.y + Math.sin(angle) * 44;

      this.fx.spawnMuzzleFlash(muzzleX, muzzleY, angle, '#ffd43b');
      audioEngine.playShoot(this.opts.themeId);

      this.projectiles.push({
        id: `p_${++this.idSeq}`,
        x: muzzleX,
        y: muzzleY,
        startX: muzzleX,
        startY: muzzleY,
        targetId: 'boss',
        targetIsBoss: true,
        targetX: this.boss.x,
        targetY: this.boss.y,
        progress: 0,
        speed: 6.4,
        color: '#ffd43b',
        trail: [{ x: muzzleX, y: muzzleY }],
        trailStyle: this.opts.bulletTrail,
        fever: this.feverActive,
        hitChar: upper,
        isFinalHit: match.isFinalChar,
      });
    }

    this.pushHud();
  }

  private recordKeyStat(char: string, hit: boolean): void {
    const ch = char.toUpperCase();
    if (!this.keyStatsDelta[ch]) {
      this.keyStatsDelta[ch] = { hits: 0, misses: 0 };
    }
    if (hit) this.keyStatsDelta[ch].hits++;
    else this.keyStatsDelta[ch].misses++;
  }

  private activateFever(): void {
    this.feverActive = true;
    this.feverRemainingMs = 9000;
    this.feverMeter = 1;
    audioEngine.playFeverStart();
    audioEngine.updateBgmFever(true);
    this.fx.spawnRainbowNova(this.width / 2, this.height * 0.42);
    this.fx.spawnText(this.width / 2, this.height * 0.34, '🌈 彩虹狂热时刻! 2x', '#ffd43b', 1.35);
  }

  private loop = (timestamp: number): void => {
    if (!this.running) return;
    const rawDt = Math.min(0.05, Math.max(0.001, (timestamp - this.lastTimestamp) / 1000));
    this.lastTimestamp = timestamp;

    if (!this.paused && !this.finished) {
      if (this.hitStopTimer > 0) {
        this.hitStopTimer -= rawDt;
        this.fx.update(rawDt * 0.35);
      } else {
        this.update(rawDt);
      }
    } else {
      // Keep gentle background alive when paused so scene looks cozy
      this.bg.update(rawDt * 0.25);
    }

    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    this.time += dt;
    this.elapsedSeconds += dt;
    this.bg.update(dt);
    this.fx.update(dt);

    if (this.turretRecoil > 0) {
      this.turretRecoil = Math.max(0, this.turretRecoil - dt * 5.2);
    }
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    // Power-up timers
    if (this.freezeRemainingMs > 0) {
      this.freezeRemainingMs = Math.max(0, this.freezeRemainingMs - dt * 1000);
    }
    if (this.feverActive) {
      this.feverRemainingMs -= dt * 1000;
      this.feverMeter = Math.max(0, this.feverRemainingMs / 9000);
      if (this.feverRemainingMs <= 0) {
        this.feverActive = false;
        this.feverRemainingMs = 0;
        this.feverMeter = 0;
        audioEngine.updateBgmFever(false);
      }
    }

    // Spawning Logic
    const { level, mode } = this.opts;
    const isEndless = mode === 'endless';
    const endlessSpeedScale = isEndless ? Math.min(2.1, 1 + Math.floor(this.clearedCount / 6) * 0.06) : 1;
    const adaptiveMercy = this.recentMissStreak >= 2 ? 0.84 : 1;
    const speedFactor =
      SPEED_MULTIPLIER[this.opts.speedPreset] *
      endlessSpeedScale *
      adaptiveMercy *
      (this.freezeRemainingMs > 0 ? 0.3 : 1);

    const hasBoss = Boolean(level.boss) && mode === 'adventure';
    const remainingToSpawn = isEndless ? 999 : level.targetCount - this.spawnedCount;

    if (remainingToSpawn > 0 && !this.bossSpawned) {
      this.spawnTimerMs -= dt * 1000 * (this.freezeRemainingMs > 0 ? 0.55 : 1);
      const activeNonCleared = this.targets.length;
      if (this.spawnTimerMs <= 0 && activeNonCleared < level.maxConcurrent) {
        this.spawnTarget();
        const interval = Math.max(580, level.spawnIntervalMs / (SPEED_MULTIPLIER[this.opts.speedPreset] * endlessSpeedScale));
        this.spawnTimerMs = interval * (0.85 + Math.random() * 0.3);
      }
    } else if (hasBoss && !this.bossSpawned && this.targets.length === 0) {
      this.spawnBoss();
    } else if (!hasBoss && !isEndless && this.clearedCount >= level.targetCount && this.targets.length === 0 && this.projectiles.length === 0) {
      this.finishGame(true);
      return;
    }

    // Update Boss
    if (this.boss && this.boss.active) {
      this.boss.wobbleTime += dt;
      if (this.boss.y < this.boss.targetY) {
        this.boss.y = Math.min(this.boss.targetY, this.boss.y + 110 * dt);
      }
      this.boss.x = this.width / 2 + Math.sin(this.boss.wobbleTime * 0.9) * Math.min(130, this.width * 0.16);
      if (this.boss.hitTimer > 0) {
        this.boss.hitTimer = Math.max(0, this.boss.hitTimer - dt);
        if (this.boss.hitTimer === 0 && this.boss.hp > 0) {
          this.boss.expression = 'smug';
        }
      }

      // Boss occasionally drops a helper single-letter target (often a power-up!)
      this.boss.minionTimer -= dt;
      if (this.boss.minionTimer <= 0 && this.targets.length < 2) {
        this.spawnBossMinion();
        this.boss.minionTimer = 5.0;
      }
    }

    // Update Falling Targets
    const groundY = this.height - 62;
    for (let i = this.targets.length - 1; i >= 0; i--) {
      const t = this.targets[i];
      t.spawnAnim = Math.min(1, t.spawnAnim + dt * 4.5);
      t.y += t.vy * speedFactor * dt;
      t.swayPhase += t.swaySpeed * dt;
      t.x = Math.max(64, Math.min(this.width - 64, t.baseX + Math.sin(t.swayPhase) * t.swayAmp));
      t.rotation = Math.sin(t.swayPhase) * 0.08;

      // Elastic squash-and-stretch recovery
      t.scaleX += (1 - t.scaleX) * Math.min(1, dt * 14);
      t.scaleY += (1 - t.scaleY) * Math.min(1, dt * 14);
      if (t.hitFlash > 0) t.hitFlash = Math.max(0, t.hitFlash - dt);

      // Cute blinking eyes
      t.blinkTimer -= dt;
      if (t.blinkTimer <= 0) {
        if (t.isBlinking) {
          t.isBlinking = false;
          t.blinkTimer = 2.2 + Math.random() * 2.5;
        } else {
          t.isBlinking = true;
          t.blinkTimer = 0.14;
        }
      }

      // Hit ground?
      if (t.y + t.radius * 0.8 >= groundY) {
        if (this.opts.mode === 'zen') {
          // Gentle bounce back up in Zen Practice Mode — zero frustration!
          t.y = 48;
          t.baseX = this.pickSafeSpawnX();
          t.scaleX = 1.25;
          t.scaleY = 0.78;
          this.fx.spawnText(t.x, groundY - 24, '再试一次~', '#56cfe1', 0.9);
          audioEngine.playMiss();
        } else {
          this.targets.splice(i, 1);
          this.missedTargets++;
          this.recentMissStreak++;
          this.combo = 0;
          this.lives = Math.max(0, this.lives - 1);
          this.triggerShake(0.22, 6);
          audioEngine.playLifeLost();
          this.fx.spawnText(t.x, groundY - 26, '哎呀 漏掉啦!', '#ff595e', 1.0);
          // Re-spawn lost non-boss target in adventure mode if player still has hearts
          if (this.opts.mode === 'adventure' && !this.bossSpawned && this.lives > 0) {
            this.spawnedCount = Math.max(0, this.spawnedCount - 1);
          }
          if (this.lives <= 0) {
            this.finishGame(false);
            return;
          }
        }
      }
    }

    // Update Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      // Track live target position
      if (p.targetIsBoss && this.boss) {
        p.targetX = this.boss.x;
        p.targetY = this.boss.y;
      } else {
        const tgt = this.targets.find((t) => t.id === p.targetId);
        if (tgt) {
          p.targetX = tgt.x;
          p.targetY = tgt.y;
        }
      }

      p.progress = Math.min(1, p.progress + p.speed * dt);
      const ease = 1 - Math.pow(1 - p.progress, 2);
      p.x = p.startX + (p.targetX - p.startX) * ease;
      p.y = p.startY + (p.targetY - p.startY) * ease;
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 10) p.trail.shift();

      if (p.progress >= 1) {
        this.projectiles.splice(i, 1);
        this.resolveProjectileImpact(p);
      }
    }

    // Periodic HUD update
    this.hudThrottle += dt;
    if (this.hudThrottle >= 0.08) {
      this.hudThrottle = 0;
      this.pushHud();
    }
  }

  private resolveProjectileImpact(p: Projectile): void {
    const theme = getThemeConfig(this.opts.themeId);
    const mult = this.feverActive ? 2 : 1;

    if (p.targetIsBoss && this.boss && this.boss.active) {
      this.pendingBossHits = Math.max(0, this.pendingBossHits - 1);
      const phaseWord = this.boss.phases[this.boss.currentPhaseIndex] ?? '';
      this.boss.typedCount++;
      this.boss.hitTimer = 0.28;
      this.boss.expression = 'shocked';
      audioEngine.playHit(this.combo, this.feverActive);
      this.fx.spawnHitBurst(this.boss.x, this.boss.y, theme.particleColors, this.opts.themeId, false);
      this.score += 15 * mult;

      if (this.boss.typedCount >= phaseWord.length) {
        // Shield Phase Broken!
        this.boss.hp = Math.max(0, this.boss.hp - 1);
        this.boss.typedCount = 0;
        this.boss.currentPhaseIndex++;
        this.boss.expression = 'dizzy';
        this.boss.hitTimer = 0.65;
        this.hitStopTimer = 0.04;
        this.triggerShake(0.32, 9);
        audioEngine.playWordClear();
        audioEngine.speakEnglish(phaseWord);
        this.wordsLearnedMap.set(phaseWord, this.boss.nameZh);
        this.fx.spawnRainbowNova(this.boss.x, this.boss.y);
        this.fx.spawnText(this.boss.x, this.boss.y - 30, `护盾击破! +${100 * mult}`, '#ffd43b', 1.3, phaseWord);
        this.score += 100 * mult;
        this.coinsEarned += 8;

        if (this.boss.hp <= 0) {
          // Boss Defeated!
          this.boss.active = false;
          this.bossDefeated = true;
          this.defeatedSprites.add(this.boss.spriteId);
          this.targets = [];
          this.coinsEarned += 35;
          this.score += 300 * mult;
          this.fx.spawnRainbowNova(this.boss.x, this.boss.y);
          this.fx.spawnText(this.width / 2, this.height * 0.35, `👑 打败了 ${this.boss.nameZh}!`, '#ffd43b', 1.45, '+35 金币!');
          window.setTimeout(() => {
            if (this.running && !this.finished) {
              this.finishGame(true);
            }
          }, 950);
        }
      }
      this.pushHud();
      return;
    }

    const idx = this.targets.findIndex((t) => t.id === p.targetId);
    if (idx === -1) return;
    const target = this.targets[idx];
    target.pendingHits = Math.max(0, target.pendingHits - 1);
    target.typedCount++;
    target.hitFlash = 0.16;
    target.scaleX = 1.24;
    target.scaleY = 0.8;

    audioEngine.playHit(this.combo, this.feverActive);

    if (target.typedCount >= target.text.length) {
      // Target Destroyed / Popped!
      this.targets.splice(idx, 1);
      this.clearedCount++;
      this.defeatedSprites.add(target.spriteId);
      const pts = (target.text.length > 1 ? target.text.length * 15 : 10) * mult + Math.min(25, this.combo * 2);
      this.score += pts;
      this.coinsEarned += target.powerUp === 'golden' ? 12 : target.text.length > 1 ? 3 : 1;

      this.hitStopTimer = 0.025;
      this.triggerShake(0.11, 3.5);
      this.fx.spawnHitBurst(
        target.x,
        target.y,
        theme.particleColors,
        this.opts.themeId,
        target.text.length > 1 || target.powerUp !== 'none',
        target.spriteId,
      );

      const praise =
        this.combo > 0 && this.combo % 10 === 0
          ? `🔥 ${this.combo} 连击!`
          : target.translationZh
            ? `${target.text} · ${target.translationZh}`
            : `+${pts}`;
      const subText = target.translationZh ? `+${pts}` : this.combo >= 5 ? `COMBO x${this.combo}` : undefined;
      this.fx.spawnText(target.x, target.y - 16, praise, this.feverActive ? '#ffd43b' : '#ffffff', 1.05, subText);

      // Voice phonics pronunciation!
      if (target.text.length > 1) {
        audioEngine.playWordClear();
        audioEngine.speakEnglish(target.text);
        this.wordsLearnedMap.set(target.text, target.translationZh ?? '');
      } else if (this.opts.level.chapter <= 3 && this.combo % 2 === 1) {
        audioEngine.speakEnglish(target.text);
      }

      // Apply Power-Up!
      this.applyPowerUp(target.powerUp, target.x, target.y);
    } else {
      // Partial letter hit on multi-letter word
      this.score += 5 * mult;
      this.fx.spawnHitBurst(target.x, target.y, ['#ffffff', theme.bulletColor], this.opts.themeId, false);
    }

    this.pushHud();
  }

  private applyPowerUp(powerUp: PowerUpType, x: number, y: number): void {
    if (powerUp === 'none') return;
    const theme = getThemeConfig(this.opts.themeId);

    if (powerUp === 'freeze') {
      this.freezeRemainingMs = 5500;
      audioEngine.playFreeze();
      this.fx.spawnFreezeSparkles(this.width, this.height);
      this.fx.spawnText(x, y - 40, '❄️ 时间冰冻减速!', '#7dd3fc', 1.25);
    } else if (powerUp === 'heal') {
      if (this.lives < this.maxLives) this.lives++;
      audioEngine.playHeal();
      this.fx.spawnHeartBurst(x, y);
      this.fx.spawnText(x, y - 40, '❤️ 生命 +1!', '#ff6b8b', 1.25);
    } else if (powerUp === 'golden') {
      audioEngine.playCoin();
      this.fx.spawnHitBurst(x, y, ['#ffd43b', '#fff3bf', '#ff9f1c'], this.opts.themeId, true);
      this.fx.spawnText(x, y - 40, '🪙 金币雨 +12!', '#ffd43b', 1.3);
    } else if (powerUp === 'rainbow_bomb') {
      audioEngine.playRainbowBomb();
      this.fx.spawnRainbowNova(x, y);
      this.triggerShake(0.28, 8);
      this.fx.spawnText(this.width / 2, this.height * 0.38, '🌈 彩虹清屏大爆炸!', '#ffd43b', 1.35);

      const extras = [...this.targets];
      this.targets = [];
      for (const extra of extras) {
        this.clearedCount++;
        this.score += 20;
        this.coinsEarned += 2;
        this.defeatedSprites.add(extra.spriteId);
        this.fx.spawnHitBurst(extra.x, extra.y, theme.particleColors, this.opts.themeId, false, extra.spriteId);
      }
    }
  }

  private pickSafeSpawnX(): number {
    const pad = 78;
    const span = Math.max(120, this.width - pad * 2);
    let bestX = pad + Math.random() * span;
    let bestDist = -1;

    for (let attempt = 0; attempt < 8; attempt++) {
      const candidate = pad + Math.random() * span;
      let minDist = 9999;
      for (const t of this.targets) {
        if (t.y < 200) {
          minDist = Math.min(minDist, Math.abs(t.baseX - candidate));
        }
      }
      if (minDist > bestDist) {
        bestDist = minDist;
        bestX = candidate;
      }
    }
    return bestX;
  }

  private spawnTarget(): void {
    const { level, mode } = this.opts;
    const theme = getThemeConfig(this.opts.themeId);
    const activeFirstChars = new Set(this.targets.map((t) => t.text[0]));

    const availableWords = level.useThemeWords
      ? theme.themeWords
      : level.wordPool ?? [];

    const shouldSpawnWord =
      availableWords.length > 0 &&
      (level.chapter === 5 || (mode === 'endless' && this.clearedCount >= 12 && Math.random() < 0.4) || (level.chapter < 5 && Math.random() < 0.5));

    let text = 'F';
    let translationZh: string | undefined;

    if (shouldSpawnWord) {
      const nonDup = availableWords.filter((w) => !activeFirstChars.has(w.word[0]));
      const pickList = nonDup.length > 0 ? nonDup : availableWords;
      const chosen = pickList[Math.floor(Math.random() * pickList.length)];
      text = chosen.word.toUpperCase();
      translationZh = chosen.zh;
    } else {
      const nonDup = level.keyPool.filter((k) => !activeFirstChars.has(k));
      const pool = nonDup.length > 0 ? nonDup : level.keyPool;
      text = pool[Math.floor(Math.random() * pool.length)] ?? 'F';
    }

    // Pick cute sprite from current theme
    const sprite = theme.sprites[Math.floor(Math.random() * theme.sprites.length)];

    // Decide Power-Up
    let powerUp: PowerUpType = 'none';
    if (Math.random() < level.powerUpChance) {
      const roll = Math.random();
      if (this.lives < this.maxLives && mode !== 'zen' && roll < 0.28) {
        powerUp = 'heal';
      } else if (roll < 0.55) {
        powerUp = 'golden';
      } else if (roll < 0.8) {
        powerUp = 'freeze';
      } else {
        powerUp = 'rainbow_bomb';
      }
    }

    const x = this.pickSafeSpawnX();
    const vy = level.fallSpeed * (text.length > 1 ? 0.72 : 1) * (0.92 + Math.random() * 0.16);

    this.targets.push({
      id: `t_${++this.idSeq}`,
      text,
      translationZh,
      typedCount: 0,
      x,
      y: -78,
      baseX: x,
      vy,
      radius: text.length > 1 ? 36 : 33,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 1.4 + Math.random() * 1.1,
      swayAmp: level.swayAmplitude,
      rotation: 0,
      spriteId: sprite.id,
      powerUp,
      locked: false,
      scaleX: 1,
      scaleY: 1,
      blinkTimer: 1.5 + Math.random() * 2.5,
      isBlinking: false,
      hitFlash: 0,
      spawnAnim: 0,
      pendingHits: 0,
    });
    this.spawnedCount++;
  }

  private spawnBoss(): void {
    const bossCfg = this.opts.level.boss;
    if (!bossCfg) return;
    const theme = getThemeConfig(this.opts.themeId);
    this.bossSpawned = true;
    this.boss = {
      active: true,
      spriteId: theme.boss.id,
      nameZh: theme.boss.nameZh,
      x: this.width / 2,
      y: -80,
      targetY: Math.min(148, this.height * 0.28),
      radius: 58,
      phases: [...bossCfg.phases],
      currentPhaseIndex: 0,
      typedCount: 0,
      maxHp: bossCfg.phases.length,
      hp: bossCfg.phases.length,
      hitTimer: 0,
      expression: 'smug',
      wobbleTime: 0,
      minionTimer: 3.8,
    };
    audioEngine.playBossWarning();
    this.opts.callbacks.onBossBanner?.(theme.boss.nameZh);
    this.fx.spawnText(this.width / 2, this.height * 0.35, `👑 ${theme.boss.nameZh} 登场!`, '#ffd43b', 1.4);
    this.pushHud();
  }

  private spawnBossMinion(): void {
    if (!this.boss) return;
    const theme = getThemeConfig(this.opts.themeId);
    const bossFirstChar = this.boss.phases[this.boss.currentPhaseIndex]?.[0];
    const pool = this.opts.level.keyPool.filter((k) => k !== bossFirstChar);
    const text = pool[Math.floor(Math.random() * pool.length)] ?? 'F';
    const sprite = theme.sprites[Math.floor(Math.random() * theme.sprites.length)];
    const powerUp: PowerUpType = Math.random() < 0.55 ? (this.lives < this.maxLives ? 'heal' : 'golden') : 'freeze';
    const x = this.pickSafeSpawnX();

    this.targets.push({
      id: `t_${++this.idSeq}`,
      text,
      typedCount: 0,
      x,
      y: this.boss.y + 30,
      baseX: x,
      vy: Math.max(54, this.opts.level.fallSpeed * 0.72),
      radius: 30,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 1.8,
      swayAmp: 16,
      rotation: 0,
      spriteId: sprite.id,
      powerUp,
      locked: false,
      scaleX: 1,
      scaleY: 1,
      blinkTimer: 2,
      isBlinking: false,
      hitFlash: 0,
      spawnAnim: 0,
      pendingHits: 0,
    });
  }

  private triggerShake(duration: number, intensity: number): void {
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  private computeAccuracy(): number {
    if (this.totalKeystrokes === 0) return 100;
    return Math.round((this.correctKeystrokes / this.totalKeystrokes) * 100);
  }

  private computeWpm(): number {
    const minutes = Math.max(0.08, this.elapsedSeconds / 60);
    return Math.round(this.correctKeystrokes / 5 / minutes);
  }

  private pushHud(): void {
    const urgentChar = findMostUrgentChar(this.targets, this.boss, this.pendingBossHits);
    const locked = this.targets.find((t) => t.locked);
    const total = this.opts.level.targetCount;
    const progress =
      this.opts.mode === 'endless'
        ? Math.min(1, (this.clearedCount % 20) / 20)
        : Math.min(1, this.clearedCount / Math.max(1, total));

    this.opts.callbacks.onHudUpdate({
      score: this.score,
      coinsEarned: this.coinsEarned,
      combo: this.combo,
      maxCombo: this.maxCombo,
      lives: this.lives,
      maxLives: this.maxLives,
      progress,
      clearedCount: this.clearedCount,
      totalTargets: total,
      feverMeter: this.feverMeter,
      feverActive: this.feverActive,
      feverRemainingMs: this.feverRemainingMs,
      freezeRemainingMs: this.freezeRemainingMs,
      accuracy: this.computeAccuracy(),
      wpm: this.computeWpm(),
      urgentChar,
      lockedWord: locked ? locked.text : null,
      lockedTyped: locked ? locked.typedCount : 0,
      boss:
        this.boss && this.boss.active
          ? {
              active: true,
              nameZh: this.boss.nameZh,
              hp: this.boss.hp,
              maxHp: this.boss.maxHp,
              currentText: this.boss.phases[this.boss.currentPhaseIndex] ?? '',
              typedCount: this.boss.typedCount,
            }
          : null,
      paused: this.paused,
      elapsedSeconds: Math.round(this.elapsedSeconds),
    });
  }

  private finishGame(victory: boolean): void {
    if (this.finished) return;
    this.finished = true;
    this.stop();

    const accuracy = this.computeAccuracy();
    const wpm = this.computeWpm();
    const stars = computeStarRating(victory, accuracy, this.lives, this.maxLives);
    const bonusCoins = victory ? 20 + stars * 15 : Math.min(15, Math.floor(this.clearedCount / 2));
    const totalCoins = this.coinsEarned + bonusCoins;

    if (victory) audioEngine.playVictory();
    else audioEngine.playTryAgain();

    this.opts.callbacks.onGameOver({
      victory,
      levelId: this.opts.level.id,
      mode: this.opts.mode,
      themeId: this.opts.themeId,
      score: this.score,
      stars,
      coinsEarned: totalCoins,
      accuracy,
      wpm,
      maxCombo: this.maxCombo,
      clearedCount: this.clearedCount,
      missedCount: this.missedTargets,
      elapsedSeconds: Math.max(1, Math.round(this.elapsedSeconds)),
      defeatedSprites: Array.from(this.defeatedSprites),
      wordsLearned: Array.from(this.wordsLearnedMap.entries()).map(([word, zh]) => ({ word, zh })),
      keyStatsDelta: this.keyStatsDelta,
      bossDefeated: this.bossDefeated,
    });
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.save();

    if (this.shakeTimer > 0) {
      const sx = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      const sy = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      ctx.translate(sx, sy);
    }

    // 1. Animated Parallax Background
    this.bg.render(
      ctx,
      this.width,
      this.height,
      this.opts.themeId,
      this.feverActive,
      this.freezeRemainingMs > 0,
    );

    // 2. Escaping happy animals (for Animal Kingdom balloon-pop theme!)
    for (const animal of this.fx.escapingAnimals) {
      const sprite = SPRITE_MAP[animal.spriteId];
      if (!sprite) continue;
      const alpha = Math.max(0, 1 - animal.life / animal.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(animal.x, animal.y);
      ctx.scale(0.72, 0.72);
      // Cute parachute canopy above escaping animal!
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-18, -14);
      ctx.lineTo(-26, -34);
      ctx.moveTo(18, -14);
      ctx.lineTo(26, -34);
      ctx.stroke();
      ctx.fillStyle = '#ffca3a';
      ctx.beginPath();
      ctx.arc(0, -34, 28, Math.PI, 0);
      ctx.fill();
      drawCartoonBody(ctx, sprite, 26, 'happy', this.time);
      ctx.restore();
    }

    // 3. Boss
    if (this.boss && this.boss.active) {
      renderBoss(ctx, this.boss, this.time);
    }

    // 4. Falling Targets (lowest target highlighted!)
    const urgentChar = findMostUrgentChar(this.targets, this.boss, this.pendingBossHits);
    let urgentId: string | null = null;
    const lockedTarget = this.targets.find((t) => t.locked);
    if (lockedTarget) {
      urgentId = lockedTarget.id;
    } else {
      let lowestY = -Infinity;
      for (const t of this.targets) {
        if (t.y > lowestY) {
          lowestY = t.y;
          urgentId = t.id;
        }
      }
    }

    for (const t of this.targets) {
      renderFallingTarget(ctx, t, this.time, t.id === urgentId && Boolean(urgentChar));
    }

    // 5. Projectiles
    renderProjectiles(ctx, this.projectiles);

    // 6. Hero Turret at Bottom Center
    const turret = this.getTurretPos();
    const theme = getThemeConfig(this.opts.themeId);
    renderTurret(
      ctx,
      turret.x,
      turret.y,
      this.turretAngle,
      this.turretRecoil,
      this.opts.turretSkin,
      theme.accentColor,
      this.feverActive,
      this.time,
    );

    // 7. Particles & Floating Score Text
    this.fx.render(ctx);

    ctx.restore();
  }
}
