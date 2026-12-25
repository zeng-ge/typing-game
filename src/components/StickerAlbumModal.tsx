import { Award, BookOpen, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { BADGES } from '../data/shopItems';
import { ALL_SPRITES, THEME_POOL } from '../data/themes';
import { audioEngine } from '../engine/AudioEngine';
import type { PlayerProfile, SpriteDefinition, ThemeId } from '../types/game';
import { CartoonDialog } from './CartoonDialog';
import { SpriteAvatar } from './SpriteAvatar';

interface StickerAlbumModalProps {
  open: boolean;
  onClose: () => void;
  profile: PlayerProfile;
}

export function StickerAlbumModal({ open, onClose, profile }: StickerAlbumModalProps) {
  const [tab, setTab] = useState<'stickers' | 'badges'>('stickers');
  const [themeFilter, setThemeFilter] = useState<ThemeId | 'all'>('all');
  const [selectedSticker, setSelectedSticker] = useState<SpriteDefinition | null>(null);

  const unlockedSet = new Set(profile.unlockedStickers);
  const badgeSet = new Set(profile.unlockedBadges);

  const visibleSprites =
    themeFilter === 'all'
      ? ALL_SPRITES
      : ALL_SPRITES.filter((s) => s.themeId === themeFilter);

  return (
    <CartoonDialog
      open={open}
      onClose={onClose}
      title={<span>📒 萌物贴纸图鉴与勋章墙</span>}
      maxWidth={900}
    >
      {/* Tabs */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`btn-cartoon btn-sm ${tab === 'stickers' ? 'btn-leaf' : 'btn-cream'}`}
          onClick={() => {
            audioEngine.playClick();
            setTab('stickers');
          }}
        >
          <BookOpen size={15} />
          萌物贴纸 ({profile.unlockedStickers.length}/{ALL_SPRITES.length})
        </button>
        <button
          type="button"
          className={`btn-cartoon btn-sm ${tab === 'badges' ? 'btn-sun' : 'btn-cream'}`}
          onClick={() => {
            audioEngine.playClick();
            setTab('badges');
          }}
        >
          <Award size={15} />
          荣誉勋章 ({profile.unlockedBadges.length}/{BADGES.length})
        </button>
      </div>

      {tab === 'stickers' ? (
        <>
          {/* Theme Filter Pills */}
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 14 }}>
            <button
              type="button"
              className={`btn-cartoon btn-sm ${themeFilter === 'all' ? 'btn-sky' : 'btn-cream'}`}
              style={{ padding: '6px 10px', fontSize: '0.82rem' }}
              onClick={() => setThemeFilter('all')}
            >
              全部
            </button>
            {THEME_POOL.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`btn-cartoon btn-sm ${themeFilter === t.id ? 'btn-sky' : 'btn-cream'}`}
                style={{ padding: '6px 10px', fontSize: '0.82rem' }}
                onClick={() => setThemeFilter(t.id)}
              >
                {t.iconEmoji} {t.nameZh}
              </button>
            ))}
          </div>

          {/* Selected Sticker Story Card */}
          {selectedSticker && (
            <div
              className="anim-pop"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: '14px 18px',
                borderRadius: 20,
                background: '#fff7e6',
                border: '3px solid #ffd166',
                marginBottom: 14,
                flexWrap: 'wrap',
              }}
            >
              <SpriteAvatar spriteId={selectedSticker.id} size={78} />
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <strong style={{ fontSize: '1.15rem' }}>{selectedSticker.nameZh}</strong>
                  <span
                    className="pill-badge"
                    style={{ background: '#ffffff', fontSize: '0.88rem', color: '#3a86ff' }}
                  >
                    {selectedSticker.wordEn}
                  </span>
                </div>
                <p style={{ margin: '6px 0 0', color: 'var(--ink-secondary)', fontSize: '0.92rem' }}>
                  💡 小百科：{selectedSticker.factZh}
                </p>
              </div>
              <button
                type="button"
                className="btn-cartoon btn-sky btn-sm"
                onClick={() => audioEngine.speakSticker(selectedSticker.wordEn, selectedSticker.nameZh)}
              >
                <Volume2 size={16} /> 听发音
              </button>
            </div>
          )}

          {/* Stickers Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(126px, 1fr))',
              gap: 10,
            }}
          >
            {visibleSprites.map((sp) => {
              const unlocked = unlockedSet.has(sp.id);
              const isSelected = selectedSticker?.id === sp.id;
              return (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => {
                    if (!unlocked) {
                      audioEngine.playMiss();
                      return;
                    }
                    audioEngine.speakSticker(sp.wordEn, sp.nameZh);
                    setSelectedSticker(sp);
                  }}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 4,
                    padding: '10px 8px',
                    borderRadius: 18,
                    border: isSelected
                      ? '3px solid #ffb703'
                      : unlocked
                        ? '2px solid #ecd9be'
                        : '2px dashed #ded2c0',
                    background: unlocked ? '#ffffff' : '#f7f1e7',
                    cursor: unlocked ? 'pointer' : 'default',
                    boxShadow: unlocked ? '0 4px 0 rgba(42,36,56,0.07)' : 'none',
                  }}
                >
                  <SpriteAvatar spriteId={sp.id} size={64} locked={!unlocked} />
                  <span style={{ fontWeight: 800, fontSize: '0.84rem', color: unlocked ? 'var(--ink-primary)' : 'var(--ink-muted)' }}>
                    {unlocked ? (sp.isBoss ? `👑 ${sp.nameZh}` : sp.nameZh) : '???'}
                  </span>
                  <span style={{ fontSize: '0.74rem', fontWeight: 700, color: unlocked ? '#3a86ff' : '#b8ad9e' }}>
                    {unlocked ? sp.wordEn : '闯关点亮'}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
            gap: 12,
          }}
        >
          {BADGES.map((badge) => {
            const earned = badgeSet.has(badge.id);
            return (
              <div
                key={badge.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '14px 16px',
                  borderRadius: 18,
                  background: earned ? '#ffffff' : '#f5efe6',
                  border: earned ? `3px solid ${badge.color}` : '2px dashed #d8cbb8',
                  opacity: earned ? 1 : 0.68,
                }}
              >
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 15,
                    background: earned ? badge.color : '#e2d7c7',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.6rem',
                    flexShrink: 0,
                  }}
                >
                  {badge.iconEmoji}
                </div>
                <div>
                  <div style={{ fontWeight: 900, fontSize: '0.96rem' }}>
                    {badge.nameZh} {earned && '✅'}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', marginTop: 2 }}>
                    {badge.descZh}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </CartoonDialog>
  );
}
