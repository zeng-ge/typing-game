import { Check, Gift, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { GACHA_COST, SHOP_ITEMS } from '../data/shopItems';
import { audioEngine } from '../engine/AudioEngine';
import type { BulletTrailId, PlayerProfile, ShopItem, ThemeId, TurretSkinId } from '../types/game';
import { CartoonDialog } from './CartoonDialog';

interface ShopModalProps {
  open: boolean;
  onClose: () => void;
  profile: PlayerProfile;
  onBuyOrEquip: (item: ShopItem) => { ok: boolean; message: string };
  onSpinGacha: () => { ok: boolean; reward?: ShopItem; refundCoins?: number; message: string };
}

export function ShopModal({
  open,
  onClose,
  profile,
  onBuyOrEquip,
  onSpinGacha,
}: ShopModalProps) {
  const [tab, setTab] = useState<'turret' | 'trail' | 'theme'>('turret');
  const [spinning, setSpinning] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const items = SHOP_ITEMS.filter((i) => i.category === tab);

  const isOwned = (item: ShopItem) => {
    if (item.category === 'turret') return profile.unlockedTurrets.includes(item.itemId as TurretSkinId);
    if (item.category === 'trail') return profile.unlockedTrails.includes(item.itemId as BulletTrailId);
    return profile.unlockedThemes.includes(item.itemId as ThemeId);
  };

  const isEquipped = (item: ShopItem) => {
    if (item.category === 'turret') return profile.equippedTurret === item.itemId;
    if (item.category === 'trail') return profile.activeTrail === item.itemId;
    return profile.selectedTheme === item.itemId;
  };

  const handleGacha = () => {
    if (spinning) return;
    audioEngine.unlock();
    if (profile.coins < GACHA_COST) {
      audioEngine.playMiss();
      setToast(`需要 ${GACHA_COST} 金币才能扭蛋哦，再去闯关赚金币吧！`);
      return;
    }
    setSpinning(true);
    setToast('🎰 扭蛋机咕噜咕噜转动中...');
    audioEngine.playClick();

    window.setTimeout(() => {
      const res = onSpinGacha();
      setSpinning(false);
      setToast(res.message);
      if (res.ok) audioEngine.playVictory();
    }, 680);
  };

  return (
    <CartoonDialog
      open={open}
      onClose={onClose}
      title={
        <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span>🛍️ 扭蛋与装扮商店</span>
          <span className="pill-badge" style={{ background: '#fff4cc', fontSize: '0.92rem' }}>
            🪙 {profile.coins}
          </span>
        </span>
      }
      maxWidth={860}
    >
      {/* Lucky Cartoon Gacha Banner */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
          padding: '16px 20px',
          borderRadius: 22,
          background: 'linear-gradient(135deg, #ffe5ec 0%, #fff3cc 55%, #dff6ff 100%)',
          border: '3px solid #ffd166',
          marginBottom: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            className={spinning ? 'anim-gacha' : 'anim-float'}
            style={{
              width: 62,
              height: 62,
              borderRadius: 20,
              background: '#ffffff',
              border: '3px solid #2a2438',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '2.1rem',
              boxShadow: '0 4px 0 #2a2438',
            }}
          >
            🎁
          </div>
          <div>
            <div style={{ fontWeight: 900, fontSize: '1.12rem', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={18} color="#ff5d8f" />
              幸运惊喜扭蛋机
            </div>
            <div style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)', marginTop: 2 }}>
              每次仅需 <strong>{GACHA_COST} 金币</strong>，必出尚未拥有的炮台皮肤、酷炫弹道或新主题世界！
            </div>
          </div>
        </div>

        <button
          type="button"
          id="btn-spin-gacha"
          className="btn-cartoon btn-berry"
          disabled={spinning || profile.coins < GACHA_COST}
          onClick={handleGacha}
        >
          <Gift size={18} />
          {spinning ? '开启中...' : `扭一次 (${GACHA_COST}🪙)`}
        </button>
      </div>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="anim-pop"
          style={{
            padding: '10px 16px',
            borderRadius: 14,
            background: '#fff4d6',
            border: '2px solid #ffb703',
            fontWeight: 800,
            marginBottom: 14,
            textAlign: 'center',
          }}
        >
          {toast}
        </div>
      )}

      {/* Category Tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {[
          { id: 'turret', label: '🔫 卡通炮台皮肤 (6)' },
          { id: 'trail', label: '✨ 炫酷弹道特效 (5)' },
          { id: 'theme', label: '🌍 主题池新世界 (3)' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            className={`btn-cartoon btn-sm ${tab === t.id ? 'btn-sky' : 'btn-cream'}`}
            onClick={() => {
              audioEngine.playClick();
              setTab(t.id as 'turret' | 'trail' | 'theme');
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Items Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(235px, 1fr))',
          gap: 12,
        }}
      >
        {items.map((item) => {
          const owned = isOwned(item);
          const equipped = isEquipped(item);
          return (
            <div
              key={item.id}
              style={{
                padding: '16px',
                borderRadius: 20,
                background: equipped ? '#eefcf8' : '#ffffff',
                border: equipped ? '3px solid #2ec4b6' : '2.5px solid #eee0cd',
                boxShadow: '0 4px 0 rgba(42,36,56,0.08)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    style={{
                      width: 50,
                      height: 50,
                      borderRadius: 16,
                      background: item.previewColor,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.75rem',
                      border: '2.5px solid rgba(42,36,56,0.18)',
                    }}
                  >
                    {item.iconEmoji}
                  </div>
                  <div>
                    <div style={{ fontWeight: 900, fontSize: '1.02rem' }}>{item.nameZh}</div>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: owned ? '#1d968a' : '#b45309' }}>
                      {equipped ? '✓ 正在使用' : owned ? '已拥有' : `${item.price} 🪙`}
                    </div>
                  </div>
                </div>
                <p style={{ margin: '10px 0 0', fontSize: '0.85rem', color: 'var(--ink-secondary)', lineHeight: 1.45 }}>
                  {item.descZh}
                </p>
              </div>

              <button
                type="button"
                className={`btn-cartoon btn-sm ${
                  equipped ? 'btn-cream' : owned ? 'btn-mint' : ''
                }`}
                disabled={equipped || (!owned && profile.coins < item.price)}
                onClick={() => {
                  const res = onBuyOrEquip(item);
                  setToast(res.message);
                  if (res.ok) audioEngine.playCoin();
                  else audioEngine.playMiss();
                }}
              >
                {equipped ? (
                  <>
                    <Check size={15} /> 已装备
                  </>
                ) : owned ? (
                  '立即使用'
                ) : (
                  `解锁 (${item.price}🪙)`
                )}
              </button>
            </div>
          );
        })}
      </div>
    </CartoonDialog>
  );
}
