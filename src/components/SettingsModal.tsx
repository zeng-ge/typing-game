import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { audioEngine } from '../engine/AudioEngine';
import type { GameSettings, PlayerProfile } from '../types/game';
import { CartoonDialog } from './CartoonDialog';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  profiles: PlayerProfile[];
  activeProfileId: string;
  settings: GameSettings;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onSwitchProfile: (id: string) => void;
  onAddProfile: (name: string, avatarEmoji: string) => void;
}

const AVATARS = ['🦊', '🐼', '🐰', '🦁', '🐱', '🦖', '🦄', '🐸'];

export function SettingsModal({
  open,
  onClose,
  profiles,
  activeProfileId,
  settings,
  onUpdateSettings,
  onSwitchProfile,
  onAddProfile,
}: SettingsModalProps) {
  const [newName, setNewName] = useState('');
  const [newAvatar, setNewAvatar] = useState('🐼');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    audioEngine.playClick();
    onAddProfile(newName, newAvatar);
    setNewName('');
  };

  return (
    <CartoonDialog open={open} onClose={onClose} title={<span>⚙️ 档案与游戏设置</span>} maxWidth={700}>
      {/* Kid Profiles Section */}
      <section style={sectionStyle}>
        <h2 style={secTitle}>👧👦 小玩家档案（支持多小朋友切换）</h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
          {profiles.map((p) => {
            const active = p.id === activeProfileId;
            return (
              <button
                key={p.id}
                type="button"
                className={`btn-cartoon btn-sm ${active ? 'btn-mint' : 'btn-cream'}`}
                onClick={() => {
                  audioEngine.playClick();
                  onSwitchProfile(p.id);
                }}
              >
                <span style={{ fontSize: '1.15rem' }}>{p.avatarEmoji}</span>
                <span>{p.name}</span>
                <span style={{ fontSize: '0.78rem', opacity: 0.9 }}>({p.coins}🪙)</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleCreate} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 4 }}>
            {AVATARS.map((av) => (
              <button
                key={av}
                type="button"
                onClick={() => setNewAvatar(av)}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  border: newAvatar === av ? '2.5px solid #2a2438' : '2px solid #ebd9c2',
                  background: newAvatar === av ? '#fff3bf' : '#ffffff',
                  fontSize: '1.15rem',
                  cursor: 'pointer',
                }}
              >
                {av}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="输入小朋友昵称..."
            maxLength={12}
            style={{
              flex: '1 1 150px',
              padding: '8px 12px',
              borderRadius: 12,
              border: '2px solid #e2d1ba',
              fontSize: '0.92rem',
              fontWeight: 700,
            }}
          />
          <button type="submit" className="btn-cartoon btn-sky btn-sm" disabled={!newName.trim()}>
            <UserPlus size={15} /> 添加新玩家
          </button>
        </form>
      </section>

      {/* Audio & Phonics */}
      <section style={sectionStyle}>
        <h2 style={secTitle}>🎵 声音与自然拼读</h2>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <ToggleBtn
            label="背景音乐 BGM"
            checked={settings.bgmEnabled}
            onChange={(v) => onUpdateSettings({ bgmEnabled: v })}
          />
          <ToggleBtn
            label="卡通打击音效"
            checked={settings.sfxEnabled}
            onChange={(v) => onUpdateSettings({ sfxEnabled: v })}
          />
          <ToggleBtn
            label="英语单词/字母朗读"
            checked={settings.voiceEnabled}
            onChange={(v) => onUpdateSettings({ voiceEnabled: v })}
          />
        </div>
      </section>

      {/* Touch-Typing Aids */}
      <section style={sectionStyle}>
        <h2 style={secTitle}>⌨️ 盲打指法辅助</h2>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <ToggleBtn
            label="显示底部虚拟键盘"
            checked={settings.showKeyboard}
            onChange={(v) => onUpdateSettings({ showKeyboard: v })}
          />
          <ToggleBtn
            label="显示 8 色指法分区"
            checked={settings.showFingerColors}
            onChange={(v) => onUpdateSettings({ showFingerColors: v })}
          />
          <ToggleBtn
            label="主题池每关随机切换"
            checked={settings.randomThemePool}
            onChange={(v) => onUpdateSettings({ randomThemePool: v })}
          />
        </div>
      </section>

      {/* Eye Rest Guard */}
      <section style={sectionStyle}>
        <h2 style={secTitle}>👀 护眼休息小提醒</h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[
            { val: 15, label: '每 15 分钟提醒' },
            { val: 20, label: '每 20 分钟提醒' },
            { val: 0, label: '暂不提醒' },
          ].map((opt) => (
            <button
              key={opt.val}
              type="button"
              className={`btn-cartoon btn-sm ${settings.eyeRestMinutes === opt.val ? 'btn-leaf' : 'btn-cream'}`}
              onClick={() => {
                audioEngine.playClick();
                onUpdateSettings({ eyeRestMinutes: opt.val });
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>
    </CartoonDialog>
  );
}

function ToggleBtn({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      className={`btn-cartoon btn-sm ${checked ? 'btn-mint' : 'btn-cream'}`}
      aria-pressed={checked}
      onClick={() => {
        audioEngine.playClick();
        onChange(!checked);
      }}
    >
      {checked ? '✅ ' : '⬜ '}
      {label}
    </button>
  );
}

const sectionStyle: React.CSSProperties = {
  padding: '14px 16px',
  borderRadius: 18,
  background: '#ffffff',
  border: '2px solid #efe0cc',
  marginBottom: 14,
};

const secTitle: React.CSSProperties = {
  margin: '0 0 10px',
  fontSize: '0.98rem',
  fontWeight: 900,
};
