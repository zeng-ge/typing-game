import type { BossEntity, FallingTarget } from '../types/game';

export type TargetMatch =
  | { kind: 'target'; target: FallingTarget; charIndex: number; isFinalChar: boolean }
  | { kind: 'boss'; charIndex: number; isFinalChar: boolean }
  | { kind: 'miss'; expectedChar: string | null };

/**
 * Determines the next character index expected on a target, accounting for
 * projectiles already in flight so rapid typists can type ahead smoothly!
 */
export function getNextTargetChar(target: FallingTarget): { char: string; index: number } | null {
  const idx = target.typedCount + target.pendingHits;
  if (idx >= target.text.length) return null;
  return { char: target.text[idx], index: idx };
}

export function getNextBossChar(
  boss: BossEntity | null,
  pendingBossHits: number,
): { char: string; index: number; phaseWord: string } | null {
  if (!boss || !boss.active || boss.hp <= 0) return null;
  const phaseWord = boss.phases[boss.currentPhaseIndex];
  if (!phaseWord) return null;
  const idx = boss.typedCount + pendingBossHits;
  if (idx >= phaseWord.length) return null;
  return { char: phaseWord[idx], index: idx, phaseWord };
}

/**
 * Picks which target (or Boss) a pressed uppercase character should shoot.
 * Priority:
 * 1. Currently locked multi-letter target (if its next char matches).
 * 2. Active Boss already mid-word (typedCount + pending > 0) if its next char matches.
 * 3. Lowest (most urgent) unlocked falling target whose next char matches.
 * 4. Active Boss (starting a new phase word) if its first char matches.
 */
export function matchKeystroke(
  pressedChar: string,
  targets: FallingTarget[],
  boss: BossEntity | null,
  pendingBossHits: number,
): TargetMatch {
  const ch = pressedChar.toUpperCase();

  // 1. Check locked falling target first (ZType style word lock-on)
  const lockedTarget = targets.find((t) => t.locked);
  if (lockedTarget) {
    const next = getNextTargetChar(lockedTarget);
    if (next && next.char === ch) {
      return {
        kind: 'target',
        target: lockedTarget,
        charIndex: next.index,
        isFinalChar: next.index === lockedTarget.text.length - 1,
      };
    }
    // If locked target still expects a specific character, treat other keys as miss
    // unless the locked target already has all final hits in flight
    if (next) {
      return { kind: 'miss', expectedChar: next.char };
    }
  }

  // 2. Check Boss if already mid-word
  const bossNext = getNextBossChar(boss, pendingBossHits);
  if (boss && bossNext && bossNext.index > 0) {
    if (bossNext.char === ch) {
      return {
        kind: 'boss',
        charIndex: bossNext.index,
        isFinalChar: bossNext.index === bossNext.phaseWord.length - 1,
      };
    }
  }

  // 3. Find lowest (largest y) falling target whose next char matches
  let bestTarget: FallingTarget | null = null;
  let bestNext: { char: string; index: number } | null = null;
  for (const t of targets) {
    const next = getNextTargetChar(t);
    if (!next || next.char !== ch) continue;
    if (!bestTarget || t.y > bestTarget.y) {
      bestTarget = t;
      bestNext = next;
    }
  }

  if (bestTarget && bestNext) {
    return {
      kind: 'target',
      target: bestTarget,
      charIndex: bestNext.index,
      isFinalChar: bestNext.index === bestTarget.text.length - 1,
    };
  }

  // 4. Check Boss phase start
  if (bossNext && bossNext.char === ch) {
    return {
      kind: 'boss',
      charIndex: bossNext.index,
      isFinalChar: bossNext.index === bossNext.phaseWord.length - 1,
    };
  }

  return {
    kind: 'miss',
    expectedChar: findMostUrgentChar(targets, boss, pendingBossHits),
  };
}

/**
 * Returns the single most urgent character the kid should press next
 * (used to highlight the Virtual Keyboard and finger hint badge).
 */
export function findMostUrgentChar(
  targets: FallingTarget[],
  boss: BossEntity | null,
  pendingBossHits: number,
): string | null {
  // Locked target always wins
  const locked = targets.find((t) => t.locked);
  if (locked) {
    const next = getNextTargetChar(locked);
    if (next) return next.char;
  }

  // Boss mid-word wins next
  const bossNext = getNextBossChar(boss, pendingBossHits);
  if (bossNext && bossNext.index > 0) {
    return bossNext.char;
  }

  // Lowest active falling target
  let lowest: FallingTarget | null = null;
  let lowestChar: string | null = null;
  for (const t of targets) {
    const next = getNextTargetChar(t);
    if (!next) continue;
    if (!lowest || t.y > lowest.y) {
      lowest = t;
      lowestChar = next.char;
    }
  }
  if (lowestChar) return lowestChar;

  // Otherwise boss next char
  if (bossNext) return bossNext.char;

  return null;
}
