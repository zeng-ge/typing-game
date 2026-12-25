import {
  ArrowLeft,
  Flame,
  Heart,
  Keyboard,
  Pause,
  Play,
  RotateCcw,
  Snowflake,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { resolveTypingChar } from '../data/fingerMap';
import { getThemeConfig } from '../data/themes';
import { audioEngine } from '../engine/AudioEngine';
import { GameEngine } from '../engine/GameEngine';
import type {
  BulletTrailId,
  GameHudSnapshot,
  GameResult,
  GameSettings,
  LevelConfig,
  PlayMode,
  ThemeId,
  TurretSkinId,
} from '../types/game';
import { VirtualKeyboard } from './VirtualKeyboard';

interface GameScreenProps {
  level: LevelConfig;
  themeId: ThemeId;
  mode: PlayMode;
  turretSkin: TurretSkinId;
  bulletTrail: BulletTrailId;
  settings: GameSettings;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onExit: () => void;
  onGameComplete: (result: GameResult) => void;
}

const INITIAL_HUD: GameHudSnapshot = {
  score: 0,
  coinsEarned: 0,
  combo: 0,
  maxCombo: 0,
  lives: 5,
  maxLives: 5,
  progress: 0,
  clearedCount: 0,
  totalTargets: 15,
  feverMeter: 0,
  feverActive: false,
  feverRemainingMs: 0,
  freezeRemainingMs: 0,
  accuracy: 100,
  wpm: 0,
  urgentChar: null,
  lockedWord: null,
  lockedTyped: 0,
  boss: null,
  paused: false,
  elapsedSeconds: 0,
};

export function GameScreen({
  level,
  themeId,
  mode,
  turretSkin,
  bulletTrail,
  settings,
  onUpdateSettings,
  onExit,
  onGameComplete,
}: GameScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [hud, setHud] = useState<GameHudSnapshot>(INITIAL_HUD);
  const [pressedChar, setPressedChar] = useState<string | null>(null);
  const [wrongChar, setWrongChar] = useState<string | null>(null);
  const [imeNotice, setImeNotice] = useState(false);
  const [bossBanner, setBossBanner] = useState<string | null>(null);
  const [runNonce, setRunNonce] = useState(0);

  const imeTimerRef = useRef<number | null>(null);
  const keyFlashTimerRef = useRef<number | null>(null);

  const theme = getThemeConfig(themeId);
  const showNumbersRow =
    level.keyPool.some((k) => /[0-9]/.test(k)) || level.chapter === 4;

  // Mount / Restart GameEngine
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GameEngine(canvas, {
      level,
      themeId,
      mode,
      speedPreset: settings.speedPreset,
      turretSkin,
      bulletTrail,
      callbacks: {
        onHudUpdate: (nextHud) => setHud(nextHud),
        onGameOver: (result) => onGameComplete(result),
        onWrongKey: (pressed) => {
          setWrongChar(pressed);
          window.setTimeout(() => setWrongChar((cur) => (cur === pressed ? null : cur)), 240);
        },
        onHitKey: (ch) => {
          setPressedChar(ch);
          if (keyFlashTimerRef.current) window.clearTimeout(keyFlashTimerRef.current);
          keyFlashTimerRef.current = window.setTimeout(() => setPressedChar(null), 150);
        },
        onBossBanner: (bossNameZh) => {
          setBossBanner(bossNameZh);
          window.setTimeout(() => setBossBanner(null), 2400);
        },
      },
    });

    engineRef.current = engine;
    engine.start();

    const onResize = () => engine.resize();
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      engine.stop();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level, themeId, mode, settings.speedPreset, turretSkin, bulletTrail, runNonce]);

  // Resize canvas smoothly when virtual keyboard is toggled
  useEffect(() => {
    const t = window.setTimeout(() => engineRef.current?.resize(), 50);
    return () => window.clearTimeout(t);
  }, [settings.showKeyboard]);

  // Keyboard listener with Chinese IME / CapsLock resilience!
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        const eng = engineRef.current;
        if (eng) eng.setPaused(!eng.isPaused());
        return;
      }

      const { char, imeDetected } = resolveTypingChar(e);
      if (imeDetected) {
        setImeNotice(true);
        if (imeTimerRef.current) window.clearTimeout(imeTimerRef.current);
        imeTimerRef.current = window.setTimeout(() => setImeNotice(false), 3800);
      }

      if (!char) return;
      e.preventDefault();
      setPressedChar(char);
      if (keyFlashTimerRef.current) window.clearTimeout(keyFlashTimerRef.current);
      keyFlashTimerRef.current = window.setTimeout(() => setPressedChar(null), 140);
      engineRef.current?.handleKey(char);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleTogglePause = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    audioEngine.playClick();
    eng.setPaused(!eng.isPaused());
  }, []);

  const handleRestart = useCallback(() => {
    audioEngine.playClick();
    setRunNonce((n) => n + 1);
  }, []);

  const handleVirtualPress = useCallback((char: string) => {
    setPressedChar(char);
    window.setTimeout(() => setPressedChar(null), 140);
    engineRef.current?.handleKey(char);
  }, []);

  const modeLabel =
    mode === 'zen'
      ? '🌱 开心练习'
      : mode === 'endless'
        ? '🚀 无尽冲刺'
        : mode === 'weak_keys'
          ? '🎯 薄弱键特训'
          : `第 ${level.id} 关`;

  return (
    <div
      className="app-shell"
      style={{
        background: `linear-gradient(180deg, ${theme.skyTop} 0%, ${theme.groundBottom} 100%)`,
      }}
    >
      {/* Top Cartoon HUD Bar */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          padding: '10px 16px',
          background: 'rgba(255, 253, 248, 0.92)',
          borderBottom: '3px solid rgba(42, 36, 56, 0.1)',
          zIndex: 10,
          flexWrap: 'wrap',
        }}
      >
        {/* Left controls & level badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            id="btn-game-exit"
            className="btn-cartoon btn-cream btn-sm"
            onClick={() => {
              audioEngine.playClick();
              onExit();
            }}
            aria-label="返回菜单"
          >
            <ArrowLeft size={16} />
            返回
          </button>
          <button
            type="button"
            id="btn-game-pause"
            className="btn-cartoon btn-sun btn-sm"
            onClick={handleTogglePause}
            aria-label={hud.paused ? '继续游戏' : '暂停游戏'}
          >
            {hud.paused ? <Play size={16} /> : <Pause size={16} />}
            {hud.paused ? '继续' : '暂停'}
          </button>
          <span className="pill-badge" style={{ background: theme.badgeBg }}>
            <span>{theme.iconEmoji}</span>
            <span>{modeLabel} · {level.titleZh}</span>
          </span>
        </div>

        {/* Center Progress, Hearts & Fever Meter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          {/* Hearts or Zen Badge */}
          {mode === 'zen' ? (
            <span className="pill-badge" style={{ background: '#dcfce7', color: '#166534' }}>
              🌱 无限爱心
            </span>
          ) : (
            <div className="pill-badge" aria-label={`剩余生命 ${hud.lives}`}>
              {Array.from({ length: hud.maxLives }).map((_, i) => (
                <Heart
                  key={i}
                  size={18}
                  fill={i < hud.lives ? '#ff4d6d' : '#e5e7eb'}
                  color={i < hud.lives ? '#d93855' : '#cbd5e1'}
                />
              ))}
            </div>
          )}

          {/* Level Progress Bar */}
          {mode !== 'endless' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div
                style={{
                  width: 112,
                  height: 16,
                  borderRadius: 99,
                  background: '#efe5d6',
                  border: '2px solid rgba(42,36,56,0.14)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${Math.round(hud.progress * 100)}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #2ec4b6, #80ed99)',
                    transition: 'width 0.2s ease',
                  }}
                />
              </div>
              <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--ink-secondary)' }}>
                {hud.clearedCount}/{hud.totalTargets}
              </span>
            </div>
          )}

          {/* Fever Rainbow Bar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }} title="连续答对10次触发彩虹狂热2倍得分！">
            <Flame size={18} color={hud.feverActive ? '#ff4d6d' : '#ff922b'} />
            <div
              style={{
                width: 84,
                height: 14,
                borderRadius: 99,
                background: '#efe5d6',
                border: '2px solid rgba(42,36,56,0.14)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${Math.round(hud.feverMeter * 100)}%`,
                  height: '100%',
                  background: hud.feverActive
                    ? 'linear-gradient(90deg, #ff595e, #ffca3a, #8ac926, #1982c4, #ff66c4)'
                    : 'linear-gradient(90deg, #ffb703, #ff6b6b)',
                  transition: 'width 0.15s ease',
                }}
              />
            </div>
          </div>

          {hud.freezeRemainingMs > 0 && (
            <span className="pill-badge" style={{ background: '#e0f2fe', color: '#0369a1' }}>
              <Snowflake size={15} />
              {(hud.freezeRemainingMs / 1000).toFixed(1)}s
            </span>
          )}
        </div>

        {/* Right Stats & Quick Toggles */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="pill-badge" style={{ background: '#fff4d6' }}>
            ⭐ {hud.score}
          </span>
          {hud.combo >= 2 && (
            <span
              className="pill-badge anim-pop"
              style={{ background: '#ffe3e3', color: '#d93855' }}
            >
              🔥 x{hud.combo}
            </span>
          )}
          <span className="pill-badge" style={{ fontSize: '0.84rem' }}>
            ⚡ {hud.wpm} WPM · {hud.accuracy}%
          </span>

          <button
            type="button"
            className={`btn-cartoon btn-sm ${settings.showKeyboard ? 'btn-sky' : 'btn-cream'}`}
            onClick={() => onUpdateSettings({ showKeyboard: !settings.showKeyboard })}
            title="显示/隐藏指法键盘"
            aria-label="切换虚拟指法键盘"
          >
            <Keyboard size={16} />
          </button>

          <button
            type="button"
            className="btn-cartoon btn-cream btn-sm"
            onClick={() => {
              const next = !(settings.sfxEnabled || settings.bgmEnabled);
              onUpdateSettings({ sfxEnabled: next, bgmEnabled: next });
            }}
            title="声音开关"
            aria-label="切换声音"
          >
            {settings.sfxEnabled || settings.bgmEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
        </div>
      </header>

      {/* Main Playfield Canvas Area */}
      <main style={{ flex: 1, position: 'relative', minHeight: 0, overflow: 'hidden' }}>
        <canvas
          ref={canvasRef}
          style={{ width: '100%', height: '100%', display: 'block' }}
        />

        {/* Boss HP Bar Overlay */}
        {hud.boss && hud.boss.active && (
          <div
            className="anim-pop"
            style={{
              position: 'absolute',
              top: 12,
              left: '50%',
              transform: 'translateX(-50%)',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '8px 18px',
              borderRadius: 99,
              background: 'rgba(255, 250, 236, 0.94)',
              border: '3px solid #ff595e',
              boxShadow: '0 6px 18px rgba(42,36,56,0.2)',
            }}
          >
            <span style={{ fontWeight: 900, color: '#d93855' }}>👑 {hud.boss.nameZh}</span>
            <div
              style={{
                width: 150,
                height: 16,
                borderRadius: 99,
                background: '#ffe3e3',
                border: '2px solid #2a2438',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${Math.round((hud.boss.hp / hud.boss.maxHp) * 100)}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #ff595e, #ffb703)',
                  transition: 'width 0.25s ease',
                }}
              />
            </div>
            <span style={{ fontWeight: 800, fontSize: '0.88rem' }}>
              护盾 {hud.boss.hp}/{hud.boss.maxHp}
            </span>
          </div>
        )}

        {/* Boss Incoming Banner */}
        {bossBanner && (
          <div
            className="anim-pop"
            style={{
              position: 'absolute',
              top: '38%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              padding: '16px 34px',
              borderRadius: 24,
              background: 'linear-gradient(135deg, #ff595e, #ff922b)',
              color: '#fff',
              border: '4px solid #fff9ec',
              boxShadow: '0 12px 32px rgba(42,36,56,0.34)',
              fontFamily: 'var(--font-display)',
              fontSize: '1.65rem',
              fontWeight: 900,
              textAlign: 'center',
              pointerEvents: 'none',
            }}
          >
            👑 守关大王 {bossBanner} 来啦！
            <div style={{ fontSize: '0.95rem', marginTop: 4, opacity: 0.95 }}>
              连续拼出它的护盾单词击败它！
            </div>
          </div>
        )}

        {/* Friendly Chinese IME Toast */}
        {imeNotice && (
          <div
            role="status"
            aria-live="polite"
            className="anim-pop"
            style={{
              position: 'absolute',
              bottom: 14,
              left: '50%',
              transform: 'translateX(-50%)',
              padding: '8px 18px',
              borderRadius: 99,
              background: 'rgba(42, 36, 56, 0.88)',
              color: '#fff9ec',
              fontSize: '0.88rem',
              fontWeight: 700,
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            💡 检测到中文输入法，已自动为你精准识别按键！也可以按 Shift 切回英文哦~
          </div>
        )}

        {/* Pause Overlay */}
        {hud.paused && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(31, 27, 46, 0.48)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 20,
            }}
          >
            <div
              className="cartoon-card anim-pop"
              style={{ padding: '28px 36px', textAlign: 'center', minWidth: 300 }}
            >
              <h2 style={{ margin: '0 0 8px', fontFamily: 'var(--font-display)', fontSize: '1.6rem' }}>
                ⏸️ 休息一下吧！
              </h2>
              <p style={{ margin: '0 0 22px', color: 'var(--ink-secondary)', fontSize: '0.95rem' }}>
                双手食指找好 F 和 J 小凸点，随时继续冒险
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <button type="button" className="btn-cartoon btn-mint" onClick={handleTogglePause}>
                  <Play size={18} />
                  继续闯关 (Esc)
                </button>
                <button type="button" className="btn-cartoon btn-sun" onClick={handleRestart}>
                  <RotateCcw size={18} />
                  重新开始本关
                </button>
                <button type="button" className="btn-cartoon btn-cream" onClick={onExit}>
                  <ArrowLeft size={18} />
                  返回关卡地图
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Interactive Touch-Typing Virtual Keyboard Dock */}
      {settings.showKeyboard && (
        <footer
          style={{
            padding: '8px 14px 10px',
            background: 'rgba(42, 36, 56, 0.14)',
            backdropFilter: 'blur(6px)',
          }}
        >
          <VirtualKeyboard
            urgentChar={hud.urgentChar}
            pressedChar={pressedChar}
            wrongChar={wrongChar}
            focusKeys={level.focusKeys}
            showFingerColors={settings.showFingerColors}
            showNumbersRow={showNumbersRow}
            onVirtualKeyPress={handleVirtualPress}
          />
        </footer>
      )}
    </div>
  );
}
