import { describe, expect, it } from 'vitest';
import { getFingerForChar, resolveTypingChar } from '../../data/fingerMap';
import { createWeakKeysLevel, LEVELS } from '../../data/levels';
import { ALL_SPRITES, pickRandomThemeFromPool, THEME_POOL } from '../../data/themes';
import { computeStarRating } from '../GameEngine';
import { findMostUrgentChar, matchKeystroke } from '../InputManager';
import { applyGameResultToProfile, createDefaultProfile, getWeakKeys } from '../../store/useGameStore';
import type { BossEntity, FallingTarget, GameResult } from '../../types/game';

function makeTarget(overrides: Partial<FallingTarget>): FallingTarget {
  return {
    id: 't1',
    text: 'F',
    typedCount: 0,
    x: 200,
    y: 120,
    baseX: 200,
    vy: 60,
    radius: 32,
    swayPhase: 0,
    swaySpeed: 1,
    swayAmp: 10,
    rotation: 0,
    spriteId: 'fruit_apple',
    powerUp: 'none',
    locked: false,
    scaleX: 1,
    scaleY: 1,
    blinkTimer: 2,
    isBlinking: false,
    hitFlash: 0,
    spawnAnim: 1,
    pendingHits: 0,
    ...overrides,
  };
}

describe('Finger mapping & Chinese IME / CapsLock resilience', () => {
  it('maps touch-typing home row keys to proper fingers', () => {
    expect(getFingerForChar('f')?.id).toBe('L_INDEX');
    expect(getFingerForChar('J')?.id).toBe('R_INDEX');
    expect(getFingerForChar('a')?.id).toBe('L_PINKY');
    expect(getFingerForChar(';')?.id).toBe('R_PINKY');
  });

  it('resolves physical KeyCode even when Chinese IME sends Process', () => {
    const res = resolveTypingChar({ key: 'Process', code: 'KeyA', isComposing: true });
    expect(res.char).toBe('A');
    expect(res.imeDetected).toBe(true);
  });

  it('resolves lowercase or CapsLock keys consistently', () => {
    expect(resolveTypingChar({ key: 'k', code: 'KeyK' }).char).toBe('K');
    expect(resolveTypingChar({ key: 'K', code: 'KeyK' }).char).toBe('K');
    expect(resolveTypingChar({ key: '5', code: 'Digit5' }).char).toBe('5');
  });
});

describe('InputManager priority targeting & type-ahead', () => {
  it('targets the lowest falling sprite when multiple targets share a letter', () => {
    const high = makeTarget({ id: 'high', text: 'A', y: 80 });
    const low = makeTarget({ id: 'low', text: 'A', y: 310 });
    const match = matchKeystroke('A', [high, low], null, 0);
    expect(match.kind).toBe('target');
    if (match.kind === 'target') {
      expect(match.target.id).toBe('low');
    }
  });

  it('keeps focus on a locked multi-letter word target and supports type-ahead', () => {
    const word = makeTarget({
      id: 'w1',
      text: 'APPLE',
      typedCount: 1,
      pendingHits: 1,
      locked: true,
      y: 120,
    });
    const decoy = makeTarget({ id: 'd1', text: 'P', y: 400 });

    // Next expected char on APPLE is index 2 ('P')
    const hit = matchKeystroke('P', [word, decoy], null, 0);
    expect(hit.kind).toBe('target');
    if (hit.kind === 'target') {
      expect(hit.target.id).toBe('w1');
      expect(hit.charIndex).toBe(2);
      expect(hit.isFinalChar).toBe(false);
    }

    // Pressing wrong key while locked returns miss with expected char 'P'
    const miss = matchKeystroke('Z', [word, decoy], null, 0);
    expect(miss.kind).toBe('miss');
    if (miss.kind === 'miss') {
      expect(miss.expectedChar).toBe('P');
    }
  });

  it('targets Boss shield sequence and reports urgent char correctly', () => {
    const boss: BossEntity = {
      active: true,
      spriteId: 'boss_watermelon',
      nameZh: '西瓜大王',
      x: 400,
      y: 120,
      targetY: 120,
      radius: 56,
      phases: ['STAR', 'GOLD'],
      currentPhaseIndex: 0,
      typedCount: 1,
      maxHp: 2,
      hp: 2,
      hitTimer: 0,
      expression: 'smug',
      wobbleTime: 0,
      minionTimer: 3,
    };

    expect(findMostUrgentChar([], boss, 0)).toBe('T');
    const hit = matchKeystroke('T', [], boss, 0);
    expect(hit.kind).toBe('boss');
    if (hit.kind === 'boss') {
      expect(hit.charIndex).toBe(1);
    }
  });
});

describe('Theme Pool, Levels & Player Progression', () => {
  it('provides 6 complete cartoon themes in Theme Pool and 25 progressive levels', () => {
    expect(THEME_POOL.length).toBe(6);
    expect(ALL_SPRITES.length).toBe(54);
    expect(LEVELS.length).toBe(25);
    const random = pickRandomThemeFromPool(['fruit', 'veggie', 'animal'], 'fruit');
    expect(['veggie', 'animal']).toContain(random);
  });

  it('computes fair star ratings', () => {
    expect(computeStarRating(true, 96, 5, 5)).toBe(3);
    expect(computeStarRating(true, 84, 3, 5)).toBe(2);
    expect(computeStarRating(true, 70, 1, 5)).toBe(1);
    expect(computeStarRating(false, 95, 0, 5)).toBe(0);
  });

  it('unlocks next level, stickers, badges, and detects weak keys', () => {
    const profile = createDefaultProfile('test_kid', '小明');
    const result: GameResult = {
      victory: true,
      levelId: 1,
      mode: 'adventure',
      themeId: 'fruit',
      score: 420,
      stars: 3,
      coinsEarned: 65,
      accuracy: 100,
      wpm: 24,
      maxCombo: 16,
      clearedCount: 14,
      missedCount: 0,
      elapsedSeconds: 40,
      defeatedSprites: ['fruit_strawberry', 'fruit_banana'],
      wordsLearned: [{ word: 'APPLE', zh: '苹果' }],
      keyStatsDelta: {
        F: { hits: 10, misses: 0 },
        J: { hits: 2, misses: 4 },
      },
      bossDefeated: false,
    };

    const { updated, newStickers, newBadges } = applyGameResultToProfile(profile, result);
    expect(updated.highestLevelUnlocked).toBe(2);
    expect(newStickers).toEqual(['fruit_strawberry', 'fruit_banana']);
    expect(newBadges).toContain('first_win');
    expect(newBadges).toContain('perfect_aim');
    expect(newBadges).toContain('combo_15');
    expect(newBadges).toContain('speed_20');
    expect(getWeakKeys(updated)).toEqual(['J']);

    const weakLvl = createWeakKeysLevel(getWeakKeys(updated), 'fruit');
    expect(weakLvl.keyPool.length).toBeGreaterThanOrEqual(2);
  });
});
