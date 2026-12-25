export type FingerId =
  | 'L_PINKY'
  | 'L_RING'
  | 'L_MIDDLE'
  | 'L_INDEX'
  | 'R_INDEX'
  | 'R_MIDDLE'
  | 'R_RING'
  | 'R_PINKY';

export type ThemeId = 'fruit' | 'veggie' | 'animal' | 'space' | 'ocean' | 'dino';

export type PlayMode = 'adventure' | 'zen' | 'endless' | 'weak_keys';

export type SpeedPreset = 'slow' | 'normal' | 'fast';

export type PowerUpType = 'none' | 'freeze' | 'rainbow_bomb' | 'heal' | 'golden';

export type TurretSkinId =
  | 'juice_cannon'
  | 'unicorn_horn'
  | 'dino_blaster'
  | 'astro_cat'
  | 'star_wand'
  | 'pirate_octo';

export type BulletTrailId =
  | 'bubble_pop'
  | 'rainbow_ribbon'
  | 'star_sparkle'
  | 'heart_burst'
  | 'lightning_bolt';

export interface SpriteDefinition {
  id: string;
  themeId: ThemeId;
  nameZh: string;
  wordEn: string;
  factZh: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  shape: string;
  isBoss?: boolean;
}

export interface ThemeConfig {
  id: ThemeId;
  nameZh: string;
  nameEn: string;
  subtitleZh: string;
  iconEmoji: string;
  unlockCost: number;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  groundTop: string;
  groundBottom: string;
  accentColor: string;
  badgeBg: string;
  cannonLabelZh: string;
  bulletColor: string;
  particleColors: string[];
  bgmNotes: number[];
  bgmTempoBpm: number;
  sprites: SpriteDefinition[];
  boss: SpriteDefinition;
  themeWords: Array<{ word: string; zh: string }>;
}

export interface BossConfig {
  spriteId: string;
  nameZh: string;
  phases: string[]; // sequence of words or key bursts to break boss shield
  hp: number;
}

export interface LevelConfig {
  id: number;
  chapter: number;
  chapterTitleZh: string;
  titleZh: string;
  subtitleZh: string;
  focusKeys: string[]; // highlight keys being taught in this level
  keyPool: string[]; // allowed single characters
  wordPool?: Array<{ word: string; zh: string }>; // optional word mode entries
  useThemeWords?: boolean;
  targetCount: number;
  fallSpeed: number; // px/sec base
  spawnIntervalMs: number;
  maxConcurrent: number;
  swayAmplitude: number;
  powerUpChance: number;
  recommendedTheme: ThemeId;
  boss?: BossConfig;
}

export interface FallingTarget {
  id: string;
  text: string; // uppercase letter or word
  translationZh?: string; // Chinese meaning shown when word mode or matched
  typedCount: number; // how many chars have already been hit
  x: number;
  y: number;
  baseX: number;
  vy: number;
  radius: number;
  swayPhase: number;
  swaySpeed: number;
  swayAmp: number;
  rotation: number;
  spriteId: string;
  powerUp: PowerUpType;
  locked: boolean;
  scaleX: number;
  scaleY: number;
  blinkTimer: number;
  isBlinking: boolean;
  hitFlash: number;
  spawnAnim: number; // 0 -> 1 pop-in
  pendingHits: number; // projectiles currently flying toward this target
}

export interface BossEntity {
  active: boolean;
  spriteId: string;
  nameZh: string;
  x: number;
  y: number;
  targetY: number;
  radius: number;
  phases: string[];
  currentPhaseIndex: number;
  typedCount: number;
  maxHp: number;
  hp: number;
  hitTimer: number;
  expression: 'smug' | 'shocked' | 'dizzy' | 'defeated';
  wobbleTime: number;
  minionTimer: number;
}

export interface Projectile {
  id: string;
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetId: string;
  targetIsBoss: boolean;
  targetX: number;
  targetY: number;
  progress: number;
  speed: number;
  color: string;
  trail: Array<{ x: number; y: number }>;
  trailStyle: BulletTrailId;
  fever: boolean;
  hitChar: string;
  isFinalHit: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  shape: 'circle' | 'star' | 'seed' | 'bubble' | 'heart' | 'confetti' | 'ring';
  rotation: number;
  vRot: number;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  vy: number;
  text: string;
  subText?: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface EscapingAnimal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  spriteId: string;
  life: number;
  maxLife: number;
  phase: number;
}

export interface GameHudSnapshot {
  score: number;
  coinsEarned: number;
  combo: number;
  maxCombo: number;
  lives: number;
  maxLives: number;
  progress: number; // 0..1
  clearedCount: number;
  totalTargets: number;
  feverMeter: number; // 0..1
  feverActive: boolean;
  feverRemainingMs: number;
  freezeRemainingMs: number;
  accuracy: number; // 0..100
  wpm: number;
  urgentChar: string | null;
  lockedWord: string | null;
  lockedTyped: number;
  boss: {
    active: boolean;
    nameZh: string;
    hp: number;
    maxHp: number;
    currentText: string;
    typedCount: number;
  } | null;
  paused: boolean;
  elapsedSeconds: number;
}

export interface KeyStat {
  hits: number;
  misses: number;
}

export interface GameResult {
  victory: boolean;
  levelId: number;
  mode: PlayMode;
  themeId: ThemeId;
  score: number;
  stars: number; // 0..3
  coinsEarned: number;
  accuracy: number;
  wpm: number;
  maxCombo: number;
  clearedCount: number;
  missedCount: number;
  elapsedSeconds: number;
  defeatedSprites: string[];
  wordsLearned: Array<{ word: string; zh: string }>;
  keyStatsDelta: Record<string, KeyStat>;
  bossDefeated: boolean;
  newStickers?: string[];
  newBadges?: string[];
}

export interface GameSettings {
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  voiceEnabled: boolean;
  showKeyboard: boolean;
  showFingerColors: boolean;
  eyeRestMinutes: number; // 0 = off, 15 = 15 min
  speedPreset: SpeedPreset;
  randomThemePool: boolean;
}

export interface LevelProgress {
  stars: number;
  bestScore: number;
  bestAccuracy: number;
  bestWpm: number;
  completedCount: number;
}

export interface PlayerProfile {
  id: string;
  name: string;
  avatarEmoji: string;
  coins: number;
  totalCleared: number;
  totalPlaySeconds: number;
  bestEndlessScore: number;
  highestLevelUnlocked: number;
  levelProgress: Record<number, LevelProgress>;
  unlockedThemes: ThemeId[];
  selectedTheme: ThemeId;
  unlockedTurrets: TurretSkinId[];
  equippedTurret: TurretSkinId;
  unlockedTrails: BulletTrailId[];
  equippedTrail: BulletTrailId[];
  activeTrail: BulletTrailId;
  unlockedStickers: string[]; // sprite IDs
  unlockedBadges: string[];
  keyStats: Record<string, KeyStat>;
  wpmHistory: Array<{ date: string; wpm: number; accuracy: number }>;
  dailyStreak: number;
  lastPlayDate: string | null;
  wordsMastered: string[];
}

export interface ShopItem {
  id: string;
  category: 'turret' | 'trail' | 'theme';
  itemId: TurretSkinId | BulletTrailId | ThemeId;
  nameZh: string;
  descZh: string;
  price: number;
  previewColor: string;
  iconEmoji: string;
}

export interface BadgeDefinition {
  id: string;
  nameZh: string;
  descZh: string;
  iconEmoji: string;
  color: string;
}
