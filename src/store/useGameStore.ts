import { useCallback, useEffect, useState } from 'react';
import { GACHA_COST, SHOP_ITEMS } from '../data/shopItems';
import { audioEngine } from '../engine/AudioEngine';
import type {
  BulletTrailId,
  GameResult,
  GameSettings,
  PlayerProfile,
  ShopItem,
  ThemeId,
  TurretSkinId,
} from '../types/game';

const STORAGE_KEY = 'keypop_adventure_save_v1';

export interface SaveState {
  profiles: PlayerProfile[];
  activeProfileId: string;
  settings: GameSettings;
}

export function createDefaultProfile(id: string, name: string, avatarEmoji = '🦊'): PlayerProfile {
  return {
    id,
    name,
    avatarEmoji,
    coins: 120, // Welcome gift so kids can try a gacha or skin early!
    totalCleared: 0,
    totalPlaySeconds: 0,
    bestEndlessScore: 0,
    highestLevelUnlocked: 1,
    levelProgress: {},
    unlockedThemes: ['fruit', 'veggie', 'animal'],
    selectedTheme: 'fruit',
    unlockedTurrets: ['juice_cannon'],
    equippedTurret: 'juice_cannon',
    unlockedTrails: ['bubble_pop'],
    equippedTrail: ['bubble_pop'],
    activeTrail: 'bubble_pop',
    unlockedStickers: ['fruit_apple'],
    unlockedBadges: [],
    keyStats: {},
    wpmHistory: [],
    dailyStreak: 1,
    lastPlayDate: null,
    wordsMastered: [],
  };
}

export const DEFAULT_SETTINGS: GameSettings = {
  bgmEnabled: true,
  sfxEnabled: true,
  voiceEnabled: true,
  showKeyboard: true,
  showFingerColors: true,
  eyeRestMinutes: 15,
  speedPreset: 'normal',
  randomThemePool: false,
};

export function createInitialSaveState(): SaveState {
  const first = createDefaultProfile('kid_1', '小小探险家', '🦊');
  return {
    profiles: [first],
    activeProfileId: first.id,
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function loadSaveState(): SaveState {
  if (typeof window === 'undefined') return createInitialSaveState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSaveState();
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    if (!parsed.profiles || parsed.profiles.length === 0) return createInitialSaveState();
    return {
      profiles: parsed.profiles,
      activeProfileId: parsed.activeProfileId ?? parsed.profiles[0].id,
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
    };
  } catch {
    return createInitialSaveState();
  }
}

export function applyGameResultToProfile(
  profile: PlayerProfile,
  result: GameResult,
): { updated: PlayerProfile; newStickers: string[]; newBadges: string[] } {
  const today = new Date().toISOString().slice(0, 10);
  let dailyStreak = profile.dailyStreak;
  if (profile.lastPlayDate !== today) {
    if (profile.lastPlayDate) {
      const diffMs = Date.parse(today) - Date.parse(profile.lastPlayDate);
      dailyStreak = diffMs <= 86400000 * 1.5 ? profile.dailyStreak + 1 : 1;
    } else {
      dailyStreak = 1;
    }
  }

  // Merge key stats
  const keyStats = { ...profile.keyStats };
  for (const [k, delta] of Object.entries(result.keyStatsDelta)) {
    const prev = keyStats[k] ?? { hits: 0, misses: 0 };
    keyStats[k] = {
      hits: prev.hits + delta.hits,
      misses: prev.misses + delta.misses,
    };
  }

  // Merge unlocked stickers
  const stickerSet = new Set(profile.unlockedStickers);
  const newStickers: string[] = [];
  for (const sid of result.defeatedSprites) {
    if (!stickerSet.has(sid)) {
      stickerSet.add(sid);
      newStickers.push(sid);
    }
  }

  // Merge mastered words
  const wordSet = new Set(profile.wordsMastered);
  for (const w of result.wordsLearned) {
    wordSet.add(w.word);
  }

  // Level progress & unlocking next level
  const levelProgress = { ...profile.levelProgress };
  let highestLevelUnlocked = profile.highestLevelUnlocked;
  if (result.mode === 'adventure' && result.levelId >= 1 && result.levelId <= 25) {
    const prev = levelProgress[result.levelId];
    if (result.victory) {
      levelProgress[result.levelId] = {
        stars: Math.max(prev?.stars ?? 0, result.stars),
        bestScore: Math.max(prev?.bestScore ?? 0, result.score),
        bestAccuracy: Math.max(prev?.bestAccuracy ?? 0, result.accuracy),
        bestWpm: Math.max(prev?.bestWpm ?? 0, result.wpm),
        completedCount: (prev?.completedCount ?? 0) + 1,
      };
      if (result.levelId >= highestLevelUnlocked && result.levelId < 25) {
        highestLevelUnlocked = result.levelId + 1;
      }
    }
  }

  const totalCleared = profile.totalCleared + result.clearedCount;
  const bestEndlessScore =
    result.mode === 'endless'
      ? Math.max(profile.bestEndlessScore, result.score)
      : profile.bestEndlessScore;

  const wpmHistory = [
    ...profile.wpmHistory,
    { date: today, wpm: result.wpm, accuracy: result.accuracy },
  ].slice(-24);

  // Check newly earned achievement badges!
  const badgeSet = new Set(profile.unlockedBadges);
  const newBadges: string[] = [];
  const grant = (id: string, cond: boolean) => {
    if (cond && !badgeSet.has(id)) {
      badgeSet.add(id);
      newBadges.push(id);
    }
  };

  grant('first_win', result.victory);
  grant('perfect_aim', result.victory && result.accuracy === 100);
  grant('combo_15', result.maxCombo >= 15);
  grant('combo_30', result.maxCombo >= 30);
  grant('speed_20', result.wpm >= 20);
  grant('speed_35', result.wpm >= 35);
  grant('boss_slayer', result.bossDefeated);
  grant('home_row_master', [1, 2, 3, 4, 5].every((id) => (levelProgress[id]?.stars ?? 0) >= 1));
  grant('word_explorer', wordSet.size >= 15);
  grant('sticker_10', stickerSet.size >= 10);
  grant('theme_explorer', profile.unlockedThemes.length >= 4);
  grant('clear_200', totalCleared >= 200);

  const updated: PlayerProfile = {
    ...profile,
    coins: profile.coins + result.coinsEarned + newBadges.length * 25,
    totalCleared,
    totalPlaySeconds: profile.totalPlaySeconds + result.elapsedSeconds,
    bestEndlessScore,
    highestLevelUnlocked,
    levelProgress,
    unlockedStickers: Array.from(stickerSet),
    unlockedBadges: Array.from(badgeSet),
    keyStats,
    wpmHistory,
    dailyStreak,
    lastPlayDate: today,
    wordsMastered: Array.from(wordSet),
  };

  return { updated, newStickers, newBadges };
}

export function getWeakKeys(profile: PlayerProfile, count = 6): string[] {
  const entries = Object.entries(profile.keyStats)
    .map(([key, stat]) => {
      const total = stat.hits + stat.misses;
      const acc = total > 0 ? stat.hits / total : 1;
      return { key, total, misses: stat.misses, acc };
    })
    .filter((e) => e.total >= 2 && e.misses > 0)
    .sort((a, b) => a.acc - b.acc || b.misses - a.misses);

  return entries.slice(0, count).map((e) => e.key);
}

export function useGameStore() {
  const [state, setState] = useState<SaveState>(() => loadSaveState());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    audioEngine.bgmEnabled = state.settings.bgmEnabled;
    audioEngine.sfxEnabled = state.settings.sfxEnabled;
    audioEngine.voiceEnabled = state.settings.voiceEnabled;
  }, [state.settings]);

  const activeProfile =
    state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0];

  const updateActiveProfile = useCallback(
    (updater: (profile: PlayerProfile) => PlayerProfile) => {
      setState((prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) =>
          p.id === prev.activeProfileId ? updater(p) : p,
        ),
      }));
    },
    [],
  );

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const recordGameResult = useCallback((result: GameResult): GameResult => {
    let enriched: GameResult = result;
    setState((prev) => {
      const current = prev.profiles.find((p) => p.id === prev.activeProfileId) ?? prev.profiles[0];
      const { updated, newStickers, newBadges } = applyGameResultToProfile(current, result);
      enriched = { ...result, newStickers, newBadges };
      return {
        ...prev,
        profiles: prev.profiles.map((p) => (p.id === current.id ? updated : p)),
      };
    });
    return enriched;
  }, []);

  const selectTheme = useCallback(
    (themeId: ThemeId) => {
      updateActiveProfile((p) => ({ ...p, selectedTheme: themeId }));
    },
    [updateActiveProfile],
  );

  const buyOrEquipItem = useCallback(
    (item: ShopItem): { ok: boolean; message: string } => {
      let outcome = { ok: false, message: '金币不够哦，再去闯一关吧！' };
      setState((prev) => {
        const p = prev.profiles.find((x) => x.id === prev.activeProfileId) ?? prev.profiles[0];
        let nextProfile = p;

        if (item.category === 'turret') {
          const skinId = item.itemId as TurretSkinId;
          if (p.unlockedTurrets.includes(skinId)) {
            nextProfile = { ...p, equippedTurret: skinId };
            outcome = { ok: true, message: `已装备 ${item.nameZh}！` };
          } else if (p.coins >= item.price) {
            nextProfile = {
              ...p,
              coins: p.coins - item.price,
              unlockedTurrets: [...p.unlockedTurrets, skinId],
              equippedTurret: skinId,
            };
            outcome = { ok: true, message: `成功解锁并装备 ${item.nameZh}！` };
          }
        } else if (item.category === 'trail') {
          const trailId = item.itemId as BulletTrailId;
          if (p.unlockedTrails.includes(trailId)) {
            nextProfile = { ...p, activeTrail: trailId };
            outcome = { ok: true, message: `已切换弹道特效 ${item.nameZh}！` };
          } else if (p.coins >= item.price) {
            nextProfile = {
              ...p,
              coins: p.coins - item.price,
              unlockedTrails: [...p.unlockedTrails, trailId],
              activeTrail: trailId,
            };
            outcome = { ok: true, message: `成功解锁 ${item.nameZh}！` };
          }
        } else if (item.category === 'theme') {
          const tId = item.itemId as ThemeId;
          if (p.unlockedThemes.includes(tId)) {
            nextProfile = { ...p, selectedTheme: tId };
            outcome = { ok: true, message: `已切换主题 ${item.nameZh}！` };
          } else if (p.coins >= item.price) {
            const newBadges = [...p.unlockedBadges];
            const nextThemes = [...p.unlockedThemes, tId];
            if (nextThemes.length >= 4 && !newBadges.includes('theme_explorer')) {
              newBadges.push('theme_explorer');
            }
            nextProfile = {
              ...p,
              coins: p.coins - item.price,
              unlockedThemes: nextThemes,
              selectedTheme: tId,
              unlockedBadges: newBadges,
            };
            outcome = { ok: true, message: `已解锁新世界 ${item.nameZh}！` };
          }
        }

        return {
          ...prev,
          profiles: prev.profiles.map((x) => (x.id === p.id ? nextProfile : x)),
        };
      });
      return outcome;
    },
    [],
  );

  const spinGacha = useCallback((): { ok: boolean; reward?: ShopItem; refundCoins?: number; message: string } => {
    const p = activeProfile;
    if (p.coins < GACHA_COST) {
      return { ok: false, message: `需要 ${GACHA_COST} 金币才能扭蛋哦！` };
    }

    const lockedItems = SHOP_ITEMS.filter((item) => {
      if (item.category === 'turret') return !p.unlockedTurrets.includes(item.itemId as TurretSkinId);
      if (item.category === 'trail') return !p.unlockedTrails.includes(item.itemId as BulletTrailId);
      return !p.unlockedThemes.includes(item.itemId as ThemeId);
    });

    if (lockedItems.length === 0) {
      // Already own everything -> lucky gold jackpot!
      updateActiveProfile((cur) => ({ ...cur, coins: cur.coins + 20 }));
      return { ok: true, refundCoins: 80, message: '你已集齐全部宝藏！扭蛋机送你幸运奖励 +20 金币！' };
    }

    const picked = lockedItems[Math.floor(Math.random() * lockedItems.length)];
    updateActiveProfile((cur) => {
      const next: PlayerProfile = { ...cur, coins: cur.coins - GACHA_COST };
      if (picked.category === 'turret') {
        next.unlockedTurrets = [...cur.unlockedTurrets, picked.itemId as TurretSkinId];
        next.equippedTurret = picked.itemId as TurretSkinId;
      } else if (picked.category === 'trail') {
        next.unlockedTrails = [...cur.unlockedTrails, picked.itemId as BulletTrailId];
        next.activeTrail = picked.itemId as BulletTrailId;
      } else {
        next.unlockedThemes = [...cur.unlockedThemes, picked.itemId as ThemeId];
        next.selectedTheme = picked.itemId as ThemeId;
      }
      return next;
    });

    return { ok: true, reward: picked, message: `🎉 哇！扭蛋抽中了 ${picked.iconEmoji} ${picked.nameZh}！` };
  }, [activeProfile, updateActiveProfile]);

  const addProfile = useCallback((name: string, avatarEmoji: string) => {
    const trimmed = name.trim() || '新小伙伴';
    const id = `kid_${Date.now()}`;
    const created = createDefaultProfile(id, trimmed, avatarEmoji);
    setState((prev) => ({
      ...prev,
      profiles: [...prev.profiles, created],
      activeProfileId: id,
    }));
  }, []);

  const switchProfile = useCallback((profileId: string) => {
    setState((prev) => ({ ...prev, activeProfileId: profileId }));
  }, []);

  const unlockAllForDemo = useCallback(() => {
    updateActiveProfile((cur) => ({
      ...cur,
      highestLevelUnlocked: 25,
    }));
  }, [updateActiveProfile]);

  return {
    state,
    activeProfile,
    settings: state.settings,
    updateSettings,
    recordGameResult,
    selectTheme,
    buyOrEquipItem,
    spinGacha,
    addProfile,
    switchProfile,
    unlockAllForDemo,
  };
}
