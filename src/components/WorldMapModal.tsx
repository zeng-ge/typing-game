import { Crown, Lock, Play, Sprout, Star, Unlock } from 'lucide-react';
import { useState } from 'react';
import { CHAPTERS, LEVELS } from '../data/levels';
import { audioEngine } from '../engine/AudioEngine';
import type { GameSettings, LevelConfig, PlayMode, PlayerProfile, SpeedPreset } from '../types/game';
import { CartoonDialog } from './CartoonDialog';

interface WorldMapModalProps {
  open: boolean;
  onClose: () => void;
  profile: PlayerProfile;
  settings: GameSettings;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onStartLevel: (level: LevelConfig, mode: PlayMode) => void;
  onUnlockAll: () => void;
}

const SPEED_OPTIONS: Array<{ id: SpeedPreset; label: string; emoji: string }> = [
  { id: 'slow', label: '萌新慢速 0.7x', emoji: '🐢' },
  { id: 'normal', label: '标准冒险 1.0x', emoji: '🐰' },
  { id: 'fast', label: '极速大神 1.3x', emoji: '🚀' },
];

export function WorldMapModal({
  open,
  onClose,
  profile,
  settings,
  onUpdateSettings,
  onStartLevel,
  onUnlockAll,
}: WorldMapModalProps) {
  const initialChapter =
    LEVELS.find((l) => l.id === profile.highestLevelUnlocked)?.chapter ?? 1;
  const [selectedChapter, setSelectedChapter] = useState<number>(initialChapter);
  const [mode, setMode] = useState<PlayMode>('adventure');

  const chapterLevels = LEVELS.filter((l) => l.chapter === selectedChapter);
  const currentChapter = CHAPTERS.find((c) => c.id === selectedChapter) ?? CHAPTERS[0];

  return (
    <CartoonDialog
      open={open}
      onClose={onClose}
      title={<span>🗺️ 冒险关卡地图</span>}
      maxWidth={900}
    >
      {/* Top Mode & Speed Controls */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
          marginBottom: 16,
          padding: '12px 14px',
          borderRadius: 18,
          background: '#fff6e5',
          border: '2px solid #f2dec0',
        }}
      >
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn-cartoon btn-sm ${mode === 'adventure' ? '' : 'btn-cream'}`}
            onClick={() => {
              audioEngine.playClick();
              setMode('adventure');
            }}
          >
            <Play size={14} /> 闯关模式 (计星)
          </button>
          <button
            type="button"
            className={`btn-cartoon btn-sm ${mode === 'zen' ? 'btn-mint' : 'btn-cream'}`}
            onClick={() => {
              audioEngine.playClick();
              setMode('zen');
            }}
          >
            <Sprout size={14} /> 开心练习 (无限爱心)
          </button>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {SPEED_OPTIONS.map((sp) => (
            <button
              key={sp.id}
              type="button"
              className={`btn-cartoon btn-sm ${settings.speedPreset === sp.id ? 'btn-sky' : 'btn-cream'}`}
              onClick={() => {
                audioEngine.playClick();
                onUpdateSettings({ speedPreset: sp.id });
              }}
            >
              {sp.emoji} {sp.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chapter Tabs */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'nowrap', marginBottom: 12, overflowX: 'auto' }}>
        {CHAPTERS.map((ch) => {
          const active = ch.id === selectedChapter;
          const shortLabels: Record<number, string> = {
            1: '1. 基准键',
            2: '2. 上排键',
            3: '3. 全字母',
            4: '4. 数字提速',
            5: '5. 英语单词',
          };
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => {
                audioEngine.playClick();
                setSelectedChapter(ch.id);
              }}
              style={{
                flex: '1 1 0',
                whiteSpace: 'nowrap',
                padding: '9px 10px',
                borderRadius: 14,
                border: active ? '3px solid #2a2438' : '2px solid #ebd9c2',
                background: active ? ch.color : '#ffffff',
                color: active ? '#ffffff' : 'var(--ink-primary)',
                fontWeight: 800,
                fontSize: '0.86rem',
                cursor: 'pointer',
                boxShadow: active ? '0 4px 0 #2a2438' : '0 3px 0 #e6d5be',
              }}
            >
              {shortLabels[ch.id] ?? ch.titleZh}
            </button>
          );
        })}
      </div>

      {/* Chapter Banner */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          marginBottom: 12,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <strong style={{ fontSize: '1.02rem', color: currentChapter.color }}>
            {currentChapter.titleZh}
          </strong>
          <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', marginTop: 1 }}>
            {currentChapter.descZh}
          </div>
        </div>
        {profile.highestLevelUnlocked < 25 && (
          <button
            type="button"
            className="btn-cartoon btn-cream btn-sm"
            onClick={() => {
              audioEngine.playClick();
              onUnlockAll();
            }}
            title="适合已有基础的小朋友或家长直接跳关体验"
          >
            <Unlock size={14} /> 自由选关：解锁全部
          </button>
        )}
      </div>

      {/* 5 Level Cards in Selected Chapter */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(245px, 1fr))',
          gap: 10,
        }}
      >
        {chapterLevels.map((lvl) => {
          const unlocked = lvl.id <= profile.highestLevelUnlocked || mode === 'zen';
          const prog = profile.levelProgress[lvl.id];
          const stars = prog?.stars ?? 0;
          const isBoss = Boolean(lvl.boss);

          return (
            <div
              key={lvl.id}
              style={{
                padding: '12px 14px',
                borderRadius: 18,
                background: isBoss
                  ? 'linear-gradient(145deg, #fff3e6, #ffe3ec)'
                  : '#ffffff',
                border: isBoss ? '3px solid #ff6b6b' : '2.5px solid #eee0cd',
                boxShadow: '0 4px 0 rgba(42,36,56,0.08)',
                opacity: unlocked ? 1 : 0.65,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      fontSize: '0.8rem',
                      fontWeight: 800,
                      padding: '2px 9px',
                      borderRadius: 99,
                      background: isBoss ? '#ff595e' : currentChapter.color,
                      color: '#fff',
                    }}
                  >
                    第 {lvl.id} 关
                  </span>
                  <div style={{ display: 'flex', gap: 2 }}>
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        size={17}
                        fill={s <= stars ? '#ffb703' : '#ece5d9'}
                        color={s <= stars ? '#d69300' : '#d5c9b8'}
                      />
                    ))}
                  </div>
                </div>

                <div style={{ fontWeight: 900, fontSize: '1.05rem', marginTop: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                  {isBoss && <Crown size={17} color="#f59f00" />}
                  {lvl.titleZh}
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', marginTop: 3 }}>
                  {lvl.subtitleZh}
                </div>

                {/* Focus keys preview */}
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 8 }}>
                  {lvl.focusKeys.slice(0, 8).map((k) => (
                    <span
                      key={k}
                      style={{
                        minWidth: 22,
                        height: 22,
                        padding: '0 5px',
                        borderRadius: 6,
                        background: '#fff4dc',
                        border: '1.5px solid #e6cfa9',
                        fontFamily: 'var(--font-display)',
                        fontWeight: 800,
                        fontSize: '0.78rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {k}
                    </span>
                  ))}
                  {lvl.focusKeys.length > 8 && (
                    <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', alignSelf: 'center' }}>
                      等{lvl.focusKeys.length}键
                    </span>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', fontWeight: 700 }}>
                  {prog ? `最高 ${prog.bestWpm} WPM · ${prog.bestAccuracy}%` : `速度 ${lvl.fallSpeed}`}
                </span>
                <button
                  type="button"
                  id={`btn-start-level-${lvl.id}`}
                  disabled={!unlocked}
                  className={`btn-cartoon btn-sm ${isBoss ? 'btn-berry' : 'btn-mint'}`}
                  onClick={() => {
                    audioEngine.unlock();
                    audioEngine.playClick();
                    onStartLevel(lvl, mode);
                  }}
                >
                  {unlocked ? (
                    <>
                      <Play size={14} fill="#fff" /> 开始
                    </>
                  ) : (
                    <>
                      <Lock size={14} /> 未解锁
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </CartoonDialog>
  );
}
