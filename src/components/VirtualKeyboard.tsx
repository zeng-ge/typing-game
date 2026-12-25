import { FINGER_INFO, getFingerForChar, KEYBOARD_ROWS } from '../data/fingerMap';
import type { FingerId } from '../types/game';

interface VirtualKeyboardProps {
  urgentChar: string | null;
  pressedChar: string | null;
  wrongChar: string | null;
  focusKeys?: string[];
  showFingerColors: boolean;
  showNumbersRow: boolean;
  onVirtualKeyPress?: (char: string) => void;
}

const LEFT_FINGERS: FingerId[] = ['L_PINKY', 'L_RING', 'L_MIDDLE', 'L_INDEX'];
const RIGHT_FINGERS: FingerId[] = ['R_INDEX', 'R_MIDDLE', 'R_RING', 'R_PINKY'];

function MiniHandGuide({ activeFinger }: { activeFinger: FingerId | null }) {
  const renderHand = (fingers: FingerId[], isLeft: boolean) => (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3 }} aria-hidden="true">
      {fingers.map((fid, idx) => {
        const info = FINGER_INFO[fid];
        const active = activeFinger === fid;
        const heights = isLeft ? [15, 20, 23, 19] : [19, 23, 20, 15];
        return (
          <div
            key={fid}
            title={info.labelZh}
            style={{
              width: 9,
              height: heights[idx],
              borderRadius: '5px 5px 3px 3px',
              background: active ? info.color : info.bgSoft,
              border: `2px solid ${active ? '#2a2438' : info.borderColor}`,
              transform: active ? 'translateY(-4px) scale(1.18)' : 'none',
              transition: 'transform 0.14s ease, background-color 0.14s ease',
              boxShadow: active ? `0 0 0 3px ${info.bgSoft}` : 'none',
            }}
          />
        );
      })}
    </div>
  );

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 10,
        padding: '3px 10px',
        background: '#fff7ea',
        borderRadius: 99,
        border: '2px solid #f2dfc2',
      }}
    >
      <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', fontWeight: 700 }}>左手</span>
      {renderHand(LEFT_FINGERS, true)}
      <span style={{ width: 2, height: 14, background: '#e8d5ba', borderRadius: 2 }} />
      {renderHand(RIGHT_FINGERS, false)}
      <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', fontWeight: 700 }}>右手</span>
    </div>
  );
}

export function VirtualKeyboard({
  urgentChar,
  pressedChar,
  wrongChar,
  focusKeys = [],
  showFingerColors,
  showNumbersRow,
  onVirtualKeyPress,
}: VirtualKeyboardProps) {
  const activeFinger = urgentChar ? getFingerForChar(urgentChar) : null;
  const rows = showNumbersRow ? KEYBOARD_ROWS : KEYBOARD_ROWS.slice(1);
  const focusSet = new Set(focusKeys.map((k) => k.toUpperCase()));

  const rowIndents: Record<number, number> = {
    0: 0,
    1: 12,
    2: 24,
    3: 44,
  };

  return (
    <section className="vk-container" aria-label="互动指法彩色键盘">
      {/* Finger Guidance Bar */}
      <div className="vk-finger-legend">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {urgentChar && activeFinger ? (
            <>
              <span style={{ color: 'var(--ink-secondary)' }}>👉 下一个键</span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: 28,
                  height: 26,
                  padding: '0 8px',
                  borderRadius: 8,
                  background: '#ffb703',
                  color: '#2a2438',
                  fontFamily: 'var(--font-display)',
                  fontWeight: 900,
                  border: '2px solid #2a2438',
                }}
              >
                {urgentChar}
              </span>
              <span
                style={{
                  padding: '2px 10px',
                  borderRadius: 99,
                  background: activeFinger.bgSoft,
                  color: '#2a2438',
                  border: `2px solid ${activeFinger.color}`,
                }}
              >
                请用 <strong>{activeFinger.labelZh}</strong>
              </span>
            </>
          ) : (
            <span style={{ color: 'var(--ink-muted)' }}>
              🖐️ 双手食指轻放 <strong>F</strong> 和 <strong>J</strong> 小凸点上，准备发射！
            </span>
          )}
        </div>
        <MiniHandGuide activeFinger={activeFinger ? activeFinger.id : null} />
      </div>

      {/* QWERTY Rows */}
      {rows.map((row) => {
        const rowNum = row[0]?.row ?? 1;
        return (
          <div
            key={rowNum}
            className="vk-row"
            style={{ paddingLeft: rowIndents[rowNum] ?? 0 }}
          >
            {row.map((keyMeta) => {
              const fInfo = FINGER_INFO[keyMeta.finger];
              const isTarget = urgentChar === keyMeta.char;
              const isPressed = pressedChar === keyMeta.char;
              const isWrong = wrongChar === keyMeta.char;
              const isFocus = focusSet.size > 0 && focusSet.size <= 12 && focusSet.has(keyMeta.char);

              const bg = isTarget
                ? '#ffd43b'
                : showFingerColors
                  ? fInfo.bgSoft
                  : '#ffffff';
              const borderCol = isTarget
                ? '#2a2438'
                : showFingerColors
                  ? fInfo.borderColor
                  : 'rgba(42,36,56,0.16)';

              return (
                <button
                  key={keyMeta.char}
                  type="button"
                  tabIndex={-1}
                  className={[
                    'vk-key',
                    keyMeta.isHomeBump ? 'vk-home-bump' : '',
                    isTarget ? 'vk-target anim-pulse' : '',
                    isPressed ? 'vk-pressed' : '',
                    isWrong ? 'vk-wrong' : '',
                    isFocus && !isTarget ? 'vk-focus-ring' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  style={{
                    backgroundColor: bg,
                    borderColor: borderCol,
                  }}
                  title={`${keyMeta.char} (${fInfo.labelZh})`}
                  onClick={() => onVirtualKeyPress?.(keyMeta.char)}
                >
                  <span>{keyMeta.char}</span>
                </button>
              );
            })}
          </div>
        );
      })}
    </section>
  );
}
