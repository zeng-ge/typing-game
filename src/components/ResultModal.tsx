import { ArrowRight, Map, RotateCcw, Star, Volume2 } from 'lucide-react';
import { BADGES } from '../data/shopItems';
import { SPRITE_MAP } from '../data/themes';
import { audioEngine } from '../engine/AudioEngine';
import type { GameResult } from '../types/game';
import { CartoonDialog } from './CartoonDialog';
import { SpriteAvatar } from './SpriteAvatar';

interface ResultModalProps {
  result: GameResult | null;
  onClose: () => void;
  onReplay: () => void;
  onNextLevel: () => void;
  onOpenMap: () => void;
  hasNextLevel: boolean;
}

export function ResultModal({
  result,
  onClose,
  onReplay,
  onNextLevel,
  onOpenMap,
  hasNextLevel,
}: ResultModalProps) {
  if (!result) return null;

  const badgeMap = Object.fromEntries(BADGES.map((b) => [b.id, b]));
  const newStickers = result.newStickers ?? [];
  const newBadges = result.newBadges ?? [];

  return (
    <CartoonDialog
      open={Boolean(result)}
      onClose={onClose}
      title={
        <span>
          {result.victory ? '🎉 太棒啦！闯关成功！' : '💪 加油！差一点点就成功啦！'}
        </span>
      }
      maxWidth={680}
      allowLightDismiss={false}
    >
      {/* Stars Showcase */}
      <div style={{ textAlign: 'center', marginBottom: 18 }}>
        <div style={{ display: 'inline-flex', gap: 14, marginBottom: 10 }}>
          {[1, 2, 3].map((s) => {
            const earned = s <= result.stars;
            return (
              <div
                key={s}
                className={earned ? 'anim-pop' : ''}
                style={{
                  transform: s === 2 ? 'translateY(-8px) scale(1.18)' : 'none',
                }}
              >
                <Star
                  size={48}
                  fill={earned ? '#ffb703' : '#e6dfd3'}
                  color={earned ? '#d69300' : '#c9beae'}
                  strokeWidth={2.5}
                />
              </div>
            );
          })}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(90px, 1fr))',
            gap: 10,
            marginTop: 8,
          }}
        >
          <div style={statBox('#fff5d6')}>
            <div style={statLabel}>得分</div>
            <div style={statValue}>{result.score}</div>
          </div>
          <div style={statBox('#dcfce7')}>
            <div style={statLabel}>准确率</div>
            <div style={statValue}>{result.accuracy}%</div>
          </div>
          <div style={statBox('#e0f2fe')}>
            <div style={statLabel}>速度</div>
            <div style={statValue}>{result.wpm} WPM</div>
          </div>
          <div style={statBox('#ffe4ec')}>
            <div style={statLabel}>赢得金币</div>
            <div style={statValue}>+{result.coinsEarned} 🪙</div>
          </div>
        </div>
      </div>

      {/* Newly Unlocked Stickers */}
      {newStickers.length > 0 && (
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 18,
            background: '#fff8ea',
            border: '2px solid #f4dcb5',
            marginBottom: 14,
          }}
        >
          <div style={{ fontWeight: 800, fontSize: '0.94rem', marginBottom: 8 }}>
            📒 新点亮萌物贴纸 ({newStickers.length})：
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {newStickers.slice(0, 6).map((sid) => {
              const sp = SPRITE_MAP[sid];
              if (!sp) return null;
              return (
                <button
                  key={sid}
                  type="button"
                  onClick={() => audioEngine.speakSticker(sp.wordEn, sp.nameZh)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    padding: '6px 10px',
                    borderRadius: 14,
                    background: '#ffffff',
                    border: '2px solid #eed8b8',
                    cursor: 'pointer',
                  }}
                  title="点击听中英文发音！"
                >
                  <SpriteAvatar spriteId={sid} size={52} />
                  <span style={{ fontWeight: 800, fontSize: '0.78rem' }}>{sp.nameZh}</span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>{sp.wordEn}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Newly Unlocked Badges */}
      {newBadges.length > 0 && (
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 18,
            background: '#eefbf6',
            border: '2px solid #bce8d8',
            marginBottom: 14,
          }}
        >
          <div style={{ fontWeight: 800, fontSize: '0.94rem', marginBottom: 8 }}>
            🏅 获得新荣誉勋章（每枚额外奖励 +25 金币！）：
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {newBadges.map((bid) => {
              const b = badgeMap[bid];
              if (!b) return null;
              return (
                <span key={bid} className="pill-badge" style={{ background: '#ffffff' }}>
                  <span>{b.iconEmoji}</span>
                  <span>{b.nameZh}</span>
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Words Learned This Round (with Click-to-Hear Phonics!) */}
      {result.wordsLearned.length > 0 && (
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 18,
            background: '#f3f7ff',
            border: '2px solid #d5e2ff',
            marginBottom: 16,
          }}
        >
          <div style={{ fontWeight: 800, fontSize: '0.94rem', marginBottom: 8 }}>
            📚 本局熟悉的英语单词（点击朗读）：
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {result.wordsLearned.map((w) => (
              <button
                key={w.word}
                type="button"
                onClick={() => audioEngine.speakEnglish(w.word)}
                className="pill-badge"
                style={{ cursor: 'pointer', fontSize: '0.84rem' }}
              >
                <Volume2 size={14} color="#3a86ff" />
                <strong>{w.word}</strong>
                {w.zh && <span style={{ color: 'var(--ink-muted)' }}>{w.zh}</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap', marginTop: 8 }}>
        <button type="button" className="btn-cartoon btn-cream" onClick={onOpenMap}>
          <Map size={18} />
          返回地图
        </button>
        <button type="button" className="btn-cartoon btn-sun" onClick={onReplay}>
          <RotateCcw size={18} />
          再玩一次
        </button>
        {result.victory && hasNextLevel && (
          <button type="button" className="btn-cartoon btn-mint" autoFocus onClick={onNextLevel}>
            下一关
            <ArrowRight size={18} />
          </button>
        )}
      </div>
    </CartoonDialog>
  );
}

const statBox = (bg: string): React.CSSProperties => ({
  padding: '10px 8px',
  borderRadius: 16,
  background: bg,
  border: '2px solid rgba(42,36,56,0.08)',
});

const statLabel: React.CSSProperties = {
  fontSize: '0.78rem',
  fontWeight: 700,
  color: 'var(--ink-secondary)',
};

const statValue: React.CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontSize: '1.35rem',
  fontWeight: 900,
  marginTop: 2,
};
