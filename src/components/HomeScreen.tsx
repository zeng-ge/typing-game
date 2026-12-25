import {
  BarChart3,
  BookOpen,
  Dices,
  Flame,
  Lock,
  Map,
  Play,
  Settings,
  ShoppingBag,
  Sparkles,
  Sprout,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import { getLevelById } from '../data/levels';
import { getThemeConfig, THEME_POOL } from '../data/themes';
import { audioEngine } from '../engine/AudioEngine';
import { BackgroundRenderer } from '../engine/BackgroundRenderer';
import { renderSpritePreview } from '../engine/SpriteRenderer';
import type { GameSettings, PlayMode, PlayerProfile, ThemeId } from '../types/game';

interface HomeScreenProps {
  profile: PlayerProfile;
  settings: GameSettings;
  onSelectTheme: (themeId: ThemeId) => void;
  onStartQuickPlay: (mode: PlayMode) => void;
  onOpenWorldMap: () => void;
  onOpenShop: () => void;
  onOpenAlbum: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
}

export function HomeScreen({
  profile,
  settings,
  onSelectTheme,
  onStartQuickPlay,
  onOpenWorldMap,
  onOpenShop,
  onOpenAlbum,
  onOpenStats,
  onOpenSettings,
  onUpdateSettings,
}: HomeScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const theme = getThemeConfig(profile.selectedTheme);
  let recommendedId = profile.highestLevelUnlocked;
  for (let id = 1; id <= profile.highestLevelUnlocked; id++) {
    if ((profile.levelProgress[id]?.stars ?? 0) === 0) {
      recommendedId = id;
      break;
    }
  }
  const nextLevel = getLevelById(recommendedId);

  // Live Animated Storybook Background + Floating Theme Mascots!
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bg = new BackgroundRenderer();
    let raf = 0;
    let last = performance.now();
    let elapsed = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round((rect.width || 1000) * dpr);
      canvas.height = Math.round((rect.height || 700) * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const floaters = theme.sprites.slice(0, 6).map((s, idx) => ({
      spriteId: s.id,
      xFrac: idx < 3 ? 0.08 + idx * 0.08 : 0.78 + (idx - 3) * 0.08,
      yFrac: 0.24 + (idx % 3) * 0.19,
      phase: idx * 1.15,
      radius: 26 + (idx % 2) * 5,
    }));

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      elapsed += dt;

      const w = canvas.clientWidth || 1000;
      const h = canvas.clientHeight || 700;
      bg.update(dt);
      bg.render(ctx, w, h, profile.selectedTheme, false, false);

      // Cute bouncing mascot sprites floating on left/right margins
      for (const f of floaters) {
        const fx = f.xFrac * w + Math.sin(elapsed * 1.1 + f.phase) * 14;
        const fy = f.yFrac * h + Math.cos(elapsed * 1.6 + f.phase) * 16;
        renderSpritePreview(ctx, f.spriteId, fx, fy, f.radius, elapsed);
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [profile.selectedTheme, theme.sprites]);

  const totalStars = Object.values(profile.levelProgress).reduce((sum, p) => sum + p.stars, 0);

  return (
    <div className="app-shell">
      {/* Live Animated Canvas Backdrop */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
        }}
        aria-hidden="true"
      />

      {/* Foreground Content */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '14px 22px 18px',
          overflowY: 'auto',
        }}
        className="scroll-area"
      >
        {/* Top Bar: Profile, Coins, Stars, Sound */}
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            id="btn-home-profile"
            className="pill-badge"
            onClick={() => {
              audioEngine.playClick();
              onOpenSettings();
            }}
            style={{ cursor: 'pointer', fontSize: '0.98rem' }}
            title="切换小玩家档案与设置"
          >
            <span style={{ fontSize: '1.25rem' }}>{profile.avatarEmoji}</span>
            <span>{profile.name}</span>
            <span style={{ color: 'var(--ink-muted)', fontSize: '0.82rem' }}>切换</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="pill-badge" style={{ background: '#fff5cc' }}>
              🪙 {profile.coins} 金币
            </span>
            <span className="pill-badge" style={{ background: '#ffe8d6' }}>
              ⭐ {totalStars} / 75 星
            </span>
            <span className="pill-badge" style={{ background: '#ffe3e8', color: '#c92a49' }}>
              <Flame size={16} /> 连续 {profile.dailyStreak} 天
            </span>
            <button
              type="button"
              className="btn-cartoon btn-cream btn-sm"
              onClick={() => {
                const next = !(settings.bgmEnabled || settings.sfxEnabled);
                onUpdateSettings({ bgmEnabled: next, sfxEnabled: next });
              }}
              aria-label="声音开关"
            >
              {settings.bgmEnabled || settings.sfxEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </button>
          </div>
        </header>

        {/* Center Hero Card */}
        <main
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 16,
            margin: '10px auto',
            maxWidth: 780,
            width: '100%',
          }}
        >
          <div style={{ textAlign: 'center' }} className="anim-float">
            <h1
              style={{
                margin: 0,
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(2.2rem, 5vw, 3.4rem)',
                fontWeight: 900,
                color: '#ffffff',
                letterSpacing: '0.03em',
                textShadow:
                  '0 5px 0 #2a2438, 0 10px 26px rgba(42, 36, 56, 0.34)',
                WebkitTextStroke: '2px #2a2438',
              }}
            >
              萌键大冒险
            </h1>
            <p
              style={{
                margin: '6px 0 0',
                fontFamily: 'var(--font-display)',
                fontSize: '1.05rem',
                fontWeight: 700,
                color: '#2a2438',
                background: 'rgba(255, 253, 248, 0.88)',
                display: 'inline-block',
                padding: '5px 16px',
                borderRadius: 99,
                border: '2px solid rgba(42,36,56,0.14)',
              }}
            >
              KeyPop Adventure · 盲打指法 × 英语单词 × 卡通射击乐园
            </p>
          </div>

          {/* Primary Play Action Panel */}
          <div
            className="cartoon-card"
            style={{
              width: '100%',
              padding: '20px 24px',
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            {/* Current Progress CTA */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 14,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--ink-muted)' }}>
                  当前冒险进度 · 第 {nextLevel.chapter} 章 {nextLevel.chapterTitleZh}
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.28rem', fontWeight: 800, marginTop: 2 }}>
                  第 {nextLevel.id} 关：{nextLevel.titleZh}
                </div>
                <div style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)', marginTop: 2 }}>
                  {nextLevel.subtitleZh}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  id="btn-play-adventure"
                  className="btn-cartoon btn-lg"
                  onClick={() => {
                    audioEngine.unlock();
                    audioEngine.playClick();
                    onStartQuickPlay('adventure');
                  }}
                >
                  <Play size={22} fill="#fff" />
                  开始闯关
                </button>
                <button
                  type="button"
                  id="btn-play-zen"
                  className="btn-cartoon btn-mint"
                  onClick={() => {
                    audioEngine.unlock();
                    audioEngine.playClick();
                    onStartQuickPlay('zen');
                  }}
                  title="无限爱心，安心熟悉键盘与指法"
                >
                  <Sprout size={19} />
                  开心练习
                </button>
                <button
                  type="button"
                  id="btn-play-endless"
                  className="btn-cartoon btn-sun"
                  onClick={() => {
                    audioEngine.unlock();
                    audioEngine.playClick();
                    onStartQuickPlay('endless');
                  }}
                >
                  <Zap size={19} />
                  无尽挑战
                </button>
              </div>
            </div>

            {/* Theme Pool Selector Strip */}
            <div
              style={{
                borderTop: '2px dashed #eee0cc',
                paddingTop: 14,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 10,
                  gap: 8,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: '0.95rem' }}>
                  <Sparkles size={17} color="#ff922b" />
                  <span>百变主题池</span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--ink-muted)' }}>
                    (点击即刻切换动态世界与专属英语词库)
                  </span>
                </div>
                <button
                  type="button"
                  id="btn-random-theme-toggle"
                  className={`btn-cartoon btn-sm ${settings.randomThemePool ? 'btn-berry' : 'btn-cream'}`}
                  onClick={() => {
                    audioEngine.playClick();
                    onUpdateSettings({ randomThemePool: !settings.randomThemePool });
                  }}
                >
                  <Dices size={15} />
                  {settings.randomThemePool ? '每关随机主题：开' : '每关随机主题：关'}
                </button>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(112px, 1fr))',
                  gap: 9,
                }}
              >
                {THEME_POOL.map((t) => {
                  const unlocked = profile.unlockedThemes.includes(t.id);
                  const selected = profile.selectedTheme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      id={`btn-theme-${t.id}`}
                      onClick={() => {
                        audioEngine.playClick();
                        if (unlocked) {
                          onSelectTheme(t.id);
                        } else {
                          onOpenShop();
                        }
                      }}
                      style={{
                        position: 'relative',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 4,
                        padding: '10px 8px',
                        borderRadius: 16,
                        border: selected
                          ? '3px solid #2a2438'
                          : '2px solid rgba(42,36,56,0.12)',
                        background: selected
                          ? `linear-gradient(180deg, ${t.badgeBg}, #ffffff)`
                          : unlocked
                            ? '#fffcf7'
                            : '#f4efe6',
                        boxShadow: selected ? '0 4px 0 #2a2438' : '0 3px 0 rgba(42,36,56,0.08)',
                        cursor: 'pointer',
                        transition: 'transform 0.16s ease',
                        opacity: unlocked ? 1 : 0.78,
                      }}
                    >
                      <span style={{ fontSize: '1.65rem', lineHeight: 1 }}>{t.iconEmoji}</span>
                      <span style={{ fontWeight: 800, fontSize: '0.84rem', color: 'var(--ink-primary)' }}>
                        {t.nameZh}
                      </span>
                      {!unlocked ? (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            color: '#b45309',
                          }}
                        >
                          <Lock size={11} /> {t.unlockCost}🪙
                        </span>
                      ) : selected ? (
                        <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#1d968a' }}>
                          ● 使用中
                        </span>
                      ) : (
                        <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                          点击切换
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </main>

        {/* Bottom Toybox Navigation Dock */}
        <nav
          aria-label="主功能导航"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            id="btn-nav-map"
            className="btn-cartoon btn-sky"
            onClick={() => {
              audioEngine.playClick();
              onOpenWorldMap();
            }}
          >
            <Map size={18} />
            关卡地图 (25关)
          </button>
          <button
            type="button"
            id="btn-nav-shop"
            className="btn-cartoon btn-berry"
            onClick={() => {
              audioEngine.playClick();
              onOpenShop();
            }}
          >
            <ShoppingBag size={18} />
            扭蛋与商店
          </button>
          <button
            type="button"
            id="btn-nav-album"
            className="btn-cartoon btn-leaf"
            onClick={() => {
              audioEngine.playClick();
              onOpenAlbum();
            }}
          >
            <BookOpen size={18} />
            贴纸与勋章 ({profile.unlockedStickers.length})
          </button>
          <button
            type="button"
            id="btn-nav-stats"
            className="btn-cartoon btn-sun"
            onClick={() => {
              audioEngine.playClick();
              onOpenStats();
            }}
          >
            <BarChart3 size={18} />
            成长与热力图
          </button>
          <button
            type="button"
            id="btn-nav-settings"
            className="btn-cartoon btn-cream"
            onClick={() => {
              audioEngine.playClick();
              onOpenSettings();
            }}
          >
            <Settings size={18} />
            设置
          </button>
        </nav>
      </div>
    </div>
  );
}
