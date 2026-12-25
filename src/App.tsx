import { useCallback, useEffect, useState } from 'react';
import { CartoonDialog } from './components/CartoonDialog';
import { GameScreen } from './components/GameScreen';
import { HomeScreen } from './components/HomeScreen';
import { ResultModal } from './components/ResultModal';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { StatsDashboardModal } from './components/StatsDashboardModal';
import { StickerAlbumModal } from './components/StickerAlbumModal';
import { WorldMapModal } from './components/WorldMapModal';
import {
  createEndlessLevel,
  createWeakKeysLevel,
  getLevelById,
  LEVELS,
} from './data/levels';
import { pickRandomThemeFromPool } from './data/themes';
import { useGameStore } from './store/useGameStore';
import type { GameResult, LevelConfig, PlayMode, ThemeId } from './types/game';

interface ActiveSession {
  level: LevelConfig;
  mode: PlayMode;
  themeId: ThemeId;
  sessionKey: number;
}

type ModalType = 'none' | 'map' | 'shop' | 'album' | 'stats' | 'settings';

export function App() {
  const {
    state,
    activeProfile,
    settings,
    updateSettings,
    recordGameResult,
    selectTheme,
    buyOrEquipItem,
    spinGacha,
    addProfile,
    switchProfile,
    unlockAllForDemo,
  } = useGameStore();

  const [session, setSession] = useState<ActiveSession | null>(null);
  const [modal, setModal] = useState<ModalType>('none');
  const [lastResult, setLastResult] = useState<GameResult | null>(null);
  const [eyeRestOpen, setEyeRestOpen] = useState(false);

  // Gentle Eye-Rest Timer
  useEffect(() => {
    if (!settings.eyeRestMinutes || settings.eyeRestMinutes <= 0) return;
    const ms = settings.eyeRestMinutes * 60 * 1000;
    const timer = window.setInterval(() => {
      setEyeRestOpen(true);
    }, ms);
    return () => window.clearInterval(timer);
  }, [settings.eyeRestMinutes]);

  const pickSessionTheme = useCallback(
    (exclude?: ThemeId): ThemeId => {
      if (settings.randomThemePool) {
        return pickRandomThemeFromPool(activeProfile.unlockedThemes, exclude);
      }
      return activeProfile.selectedTheme;
    },
    [settings.randomThemePool, activeProfile.unlockedThemes, activeProfile.selectedTheme],
  );

  const launchLevel = useCallback(
    (level: LevelConfig, mode: PlayMode, overrideTheme?: ThemeId) => {
      const themeId = overrideTheme ?? pickSessionTheme();
      setModal('none');
      setLastResult(null);
      setSession({
        level,
        mode,
        themeId,
        sessionKey: Date.now(),
      });
    },
    [pickSessionTheme],
  );

  const handleQuickPlay = useCallback(
    (mode: PlayMode) => {
      const themeId = pickSessionTheme();
      if (mode === 'endless') {
        launchLevel(createEndlessLevel(themeId), 'endless', themeId);
      } else {
        let recommendedId = activeProfile.highestLevelUnlocked;
        for (let id = 1; id <= activeProfile.highestLevelUnlocked; id++) {
          if ((activeProfile.levelProgress[id]?.stars ?? 0) === 0) {
            recommendedId = id;
            break;
          }
        }
        const nextLevel = getLevelById(recommendedId);
        launchLevel(nextLevel, mode, themeId);
      }
    },
    [activeProfile.highestLevelUnlocked, activeProfile.levelProgress, launchLevel, pickSessionTheme],
  );

  const handleGameComplete = useCallback(
    (rawResult: GameResult) => {
      const enriched = recordGameResult(rawResult);
      setLastResult(enriched);
    },
    [recordGameResult],
  );

  const handleReplay = useCallback(() => {
    if (!session) return;
    const nextTheme = settings.randomThemePool
      ? pickRandomThemeFromPool(activeProfile.unlockedThemes, session.themeId)
      : session.themeId;
    setLastResult(null);
    setSession({
      ...session,
      themeId: nextTheme,
      sessionKey: Date.now(),
    });
  }, [session, settings.randomThemePool, activeProfile.unlockedThemes]);

  const handleNextLevel = useCallback(() => {
    if (!session) return;
    const nextId = Math.min(LEVELS.length, session.level.id + 1);
    const nextLvl = getLevelById(nextId);
    const nextTheme = settings.randomThemePool
      ? pickRandomThemeFromPool(activeProfile.unlockedThemes, session.themeId)
      : activeProfile.selectedTheme;
    launchLevel(nextLvl, session.mode, nextTheme);
  }, [session, settings.randomThemePool, activeProfile.unlockedThemes, activeProfile.selectedTheme, launchLevel]);

  const handleWeakKeyPractice = useCallback(
    (weakKeys: string[]) => {
      const themeId = pickSessionTheme();
      const custom = createWeakKeysLevel(weakKeys, themeId);
      launchLevel(custom, 'weak_keys', themeId);
    },
    [launchLevel, pickSessionTheme],
  );

  return (
    <>
      {session ? (
        <GameScreen
          key={session.sessionKey}
          level={session.level}
          themeId={session.themeId}
          mode={session.mode}
          turretSkin={activeProfile.equippedTurret}
          bulletTrail={activeProfile.activeTrail}
          settings={settings}
          onUpdateSettings={updateSettings}
          onExit={() => {
            setLastResult(null);
            setSession(null);
          }}
          onGameComplete={handleGameComplete}
        />
      ) : (
        <HomeScreen
          profile={activeProfile}
          settings={settings}
          onSelectTheme={selectTheme}
          onStartQuickPlay={handleQuickPlay}
          onOpenWorldMap={() => setModal('map')}
          onOpenShop={() => setModal('shop')}
          onOpenAlbum={() => setModal('album')}
          onOpenStats={() => setModal('stats')}
          onOpenSettings={() => setModal('settings')}
          onUpdateSettings={updateSettings}
        />
      )}

      {/* Modals */}
      <WorldMapModal
        open={modal === 'map'}
        onClose={() => setModal('none')}
        profile={activeProfile}
        settings={settings}
        onUpdateSettings={updateSettings}
        onStartLevel={(lvl, mode) => launchLevel(lvl, mode)}
        onUnlockAll={unlockAllForDemo}
      />

      <ShopModal
        open={modal === 'shop'}
        onClose={() => setModal('none')}
        profile={activeProfile}
        onBuyOrEquip={buyOrEquipItem}
        onSpinGacha={spinGacha}
      />

      <StickerAlbumModal
        open={modal === 'album'}
        onClose={() => setModal('none')}
        profile={activeProfile}
      />

      <StatsDashboardModal
        open={modal === 'stats'}
        onClose={() => setModal('none')}
        profile={activeProfile}
        onStartWeakKeyPractice={handleWeakKeyPractice}
      />

      <SettingsModal
        open={modal === 'settings'}
        onClose={() => setModal('none')}
        profiles={state.profiles}
        activeProfileId={state.activeProfileId}
        settings={settings}
        onUpdateSettings={updateSettings}
        onSwitchProfile={switchProfile}
        onAddProfile={addProfile}
      />

      <ResultModal
        result={lastResult}
        onClose={() => {
          setLastResult(null);
          setSession(null);
        }}
        onReplay={handleReplay}
        onNextLevel={handleNextLevel}
        onOpenMap={() => {
          setLastResult(null);
          setSession(null);
          setModal('map');
        }}
        hasNextLevel={Boolean(
          session && session.mode === 'adventure' && session.level.id < LEVELS.length,
        )}
      />

      {/* Eye-Rest Care Dialog */}
      <CartoonDialog
        open={eyeRestOpen}
        onClose={() => setEyeRestOpen(false)}
        title={<span>👀 护眼休息时间到啦！</span>}
        maxWidth={480}
      >
        <div style={{ textAlign: 'center', padding: '10px 6px' }}>
          <div style={{ fontSize: '3.2rem', marginBottom: 8 }}>🌿🤸‍♂️☀️</div>
          <p style={{ fontSize: '1.02rem', fontWeight: 700, lineHeight: 1.6, margin: '0 0 18px' }}>
            你已经认真练习了 {settings.eyeRestMinutes} 分钟啦！
            <br />
            站起来伸个懒腰，看看窗外远处的绿树 20 秒，保护好亮晶晶的小眼睛哦~
          </p>
          <button
            type="button"
            className="btn-cartoon btn-leaf"
            autoFocus
            onClick={() => setEyeRestOpen(false)}
          >
            我休息好啦，继续冒险！
          </button>
        </div>
      </CartoonDialog>
    </>
  );
}

export default App;
