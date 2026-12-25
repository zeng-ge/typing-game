import { Target } from 'lucide-react';
import { KEYBOARD_ROWS } from '../data/fingerMap';
import { audioEngine } from '../engine/AudioEngine';
import { getWeakKeys } from '../store/useGameStore';
import type { PlayerProfile } from '../types/game';
import { CartoonDialog } from './CartoonDialog';

interface StatsDashboardModalProps {
  open: boolean;
  onClose: () => void;
  profile: PlayerProfile;
  onStartWeakKeyPractice: (weakKeys: string[]) => void;
}

export function StatsDashboardModal({
  open,
  onClose,
  profile,
  onStartWeakKeyPractice,
}: StatsDashboardModalProps) {
  const weakKeys = getWeakKeys(profile, 6);
  const avgWpm =
    profile.wpmHistory.length > 0
      ? Math.round(
          profile.wpmHistory.reduce((s, r) => s + r.wpm, 0) / profile.wpmHistory.length,
        )
      : 0;
  const playMinutes = Math.max(1, Math.round(profile.totalPlaySeconds / 60));

  const getKeyHeatColor = (ch: string) => {
    const stat = profile.keyStats[ch];
    if (!stat || stat.hits + stat.misses === 0) {
      return { bg: '#f4efe6', border: '#dfd4c4', text: '未练' };
    }
    const total = stat.hits + stat.misses;
    const acc = Math.round((stat.hits / total) * 100);
    if (acc >= 90) return { bg: '#d3f9d8', border: '#51cf66', text: `${acc}%` };
    if (acc >= 75) return { bg: '#fff3bf', border: '#fcc419', text: `${acc}%` };
    return { bg: '#ffe3e3', border: '#ff6b6b', text: `${acc}%` };
  };

  return (
    <CartoonDialog
      open={open}
      onClose={onClose}
      title={<span>📊 {profile.name} 的成长报告</span>}
      maxWidth={880}
    >
      {/* Top KPI Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
          gap: 10,
          marginBottom: 18,
        }}
      >
        <div style={cardStyle('#fff5d6')}>
          <div style={labelStyle}>累计击落目标</div>
          <div style={valStyle}>{profile.totalCleared}</div>
        </div>
        <div style={cardStyle('#e0f2fe')}>
          <div style={labelStyle}>平均打字速度</div>
          <div style={valStyle}>{avgWpm} WPM</div>
        </div>
        <div style={cardStyle('#dcfce7')}>
          <div style={labelStyle}>已熟悉英语单词</div>
          <div style={valStyle}>{profile.wordsMastered.length} 词</div>
        </div>
        <div style={cardStyle('#ffe4ec')}>
          <div style={labelStyle}>无尽最高分</div>
          <div style={valStyle}>{profile.bestEndlessScore}</div>
        </div>
        <div style={cardStyle('#f3e8ff')}>
          <div style={labelStyle}>累计练习时长</div>
          <div style={valStyle}>{playMinutes} 分钟</div>
        </div>
      </div>

      {/* Keyboard Accuracy Heatmap */}
      <div
        style={{
          padding: '16px 18px',
          borderRadius: 22,
          background: '#ffffff',
          border: '2.5px solid #eee0cd',
          marginBottom: 16,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            flexWrap: 'wrap',
            marginBottom: 12,
          }}
        >
          <div>
            <strong style={{ fontSize: '1.05rem' }}>⌨️ 键盘熟练度热力图</strong>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', marginTop: 2 }}>
              🟢 ≥90% 熟练 · 🟡 75–89% 进步中 · 🔴 &lt;75% 建议多练 · ⚪ 尚未练习
            </div>
          </div>

          <button
            type="button"
            id="btn-weak-key-practice"
            className="btn-cartoon btn-sm"
            onClick={() => {
              audioEngine.unlock();
              audioEngine.playClick();
              onStartWeakKeyPractice(weakKeys);
            }}
          >
            <Target size={15} />
            {weakKeys.length > 0 ? `特训薄弱键 (${weakKeys.slice(0, 4).join(' ')})` : '开启键位热身局'}
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {KEYBOARD_ROWS.map((row, rIdx) => (
            <div
              key={rIdx}
              style={{
                display: 'flex',
                justifyContent: 'center',
                gap: 5,
                paddingLeft: rIdx * 10,
              }}
            >
              {row.map((k) => {
                const heat = getKeyHeatColor(k.char);
                const stat = profile.keyStats[k.char];
                return (
                  <div
                    key={k.char}
                    title={
                      stat
                        ? `${k.char}：命中 ${stat.hits} 次，失误 ${stat.misses} 次`
                        : `${k.char}：暂未练习`
                    }
                    style={{
                      flex: 1,
                      maxWidth: 60,
                      minWidth: 38,
                      height: 46,
                      borderRadius: 11,
                      background: heat.bg,
                      border: `2px solid ${heat.border}`,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <span style={{ fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: '0.94rem' }}>
                      {k.char}
                    </span>
                    <span style={{ fontSize: '0.66rem', fontWeight: 700, color: 'var(--ink-secondary)' }}>
                      {heat.text}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Recent WPM Trend & Mastered Words */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
        <div
          style={{
            padding: '14px 16px',
            borderRadius: 20,
            background: '#ffffff',
            border: '2.5px solid #eee0cd',
          }}
        >
          <strong style={{ fontSize: '0.98rem' }}>📈 最近练习速度曲线 (WPM)</strong>
          {profile.wpmHistory.length === 0 ? (
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.88rem', marginTop: 12 }}>
              完成第一关后，这里就会记录你的速度成长曲线哦！
            </p>
          ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                gap: 6,
                height: 92,
                marginTop: 14,
                paddingBottom: 4,
              }}
            >
              {profile.wpmHistory.slice(-12).map((entry, idx) => {
                const maxVal = Math.max(25, ...profile.wpmHistory.map((e) => e.wpm));
                const pct = Math.max(14, Math.round((entry.wpm / maxVal) * 100));
                return (
                  <div
                    key={idx}
                    style={{
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 4,
                      height: '100%',
                      justifyContent: 'flex-end',
                    }}
                    title={`${entry.date}: ${entry.wpm} WPM (${entry.accuracy}%)`}
                  >
                    <span style={{ fontSize: '0.7rem', fontWeight: 800 }}>{entry.wpm}</span>
                    <div
                      style={{
                        width: '100%',
                        maxWidth: 26,
                        height: `${pct}%`,
                        borderRadius: '8px 8px 4px 4px',
                        background: 'linear-gradient(180deg, #3a86ff, #56cfe1)',
                      }}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div
          style={{
            padding: '14px 16px',
            borderRadius: 20,
            background: '#ffffff',
            border: '2.5px solid #eee0cd',
          }}
        >
          <strong style={{ fontSize: '0.98rem' }}>📚 已掌握单词本 ({profile.wordsMastered.length})</strong>
          {profile.wordsMastered.length === 0 ? (
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.88rem', marginTop: 12 }}>
              进入 Boss 战或单词关卡，每拼出一个单词都会自动收入单词本！
            </p>
          ) : (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
              {profile.wordsMastered.slice(0, 24).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => audioEngine.speakEnglish(w)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 99,
                    background: '#f0f7ff',
                    border: '1.5px solid #c5ddff',
                    fontFamily: 'var(--font-display)',
                    fontWeight: 800,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                  }}
                  title="点击听英语发音"
                >
                  🔊 {w}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </CartoonDialog>
  );
}

const cardStyle = (bg: string): React.CSSProperties => ({
  padding: '12px 14px',
  borderRadius: 18,
  background: bg,
  border: '2px solid rgba(42,36,56,0.08)',
  textAlign: 'center',
});

const labelStyle: React.CSSProperties = {
  fontSize: '0.8rem',
  fontWeight: 700,
  color: 'var(--ink-secondary)',
};

const valStyle: React.CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontSize: '1.45rem',
  fontWeight: 900,
  marginTop: 2,
};
