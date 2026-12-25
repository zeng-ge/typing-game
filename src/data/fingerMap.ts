import type { FingerId } from '../types/game';

export interface FingerInfo {
  id: FingerId;
  hand: 'left' | 'right';
  labelZh: string;
  shortZh: string;
  color: string;
  bgSoft: string;
  borderColor: string;
}

export const FINGER_INFO: Record<FingerId, FingerInfo> = {
  L_PINKY: {
    id: 'L_PINKY',
    hand: 'left',
    labelZh: '左手小指',
    shortZh: '左小指',
    color: '#ff6b8b',
    bgSoft: '#ffe3ea',
    borderColor: '#ff8fa3',
  },
  L_RING: {
    id: 'L_RING',
    hand: 'left',
    labelZh: '左手无名指',
    shortZh: '左无名',
    color: '#ff9636',
    bgSoft: '#ffecd6',
    borderColor: '#ffb366',
  },
  L_MIDDLE: {
    id: 'L_MIDDLE',
    hand: 'left',
    labelZh: '左手中指',
    shortZh: '左中指',
    color: '#e5a900',
    bgSoft: '#fff5cc',
    borderColor: '#ffd166',
  },
  L_INDEX: {
    id: 'L_INDEX',
    hand: 'left',
    labelZh: '左手食指',
    shortZh: '左食指',
    color: '#34a853',
    bgSoft: '#def7e3',
    borderColor: '#7bd389',
  },
  R_INDEX: {
    id: 'R_INDEX',
    hand: 'right',
    labelZh: '右手食指',
    shortZh: '右食指',
    color: '#00a8c6',
    bgSoft: '#daf7fb',
    borderColor: '#56cfe1',
  },
  R_MIDDLE: {
    id: 'R_MIDDLE',
    hand: 'right',
    labelZh: '右手中指',
    shortZh: '右中指',
    color: '#3b82f6',
    bgSoft: '#deeaff',
    borderColor: '#72a1ff',
  },
  R_RING: {
    id: 'R_RING',
    hand: 'right',
    labelZh: '右手无名指',
    shortZh: '右无名',
    color: '#8b5cf6',
    bgSoft: '#eee5ff',
    borderColor: '#b388ff',
  },
  R_PINKY: {
    id: 'R_PINKY',
    hand: 'right',
    labelZh: '右手小指',
    shortZh: '右小指',
    color: '#db4ca2',
    bgSoft: '#fce2f2',
    borderColor: '#f284c6',
  },
};

export interface KeyCapMeta {
  char: string;
  code: string;
  finger: FingerId;
  row: 0 | 1 | 2 | 3;
  isHomeRow?: boolean;
  isHomeBump?: boolean;
}

export const KEYBOARD_ROWS: KeyCapMeta[][] = [
  // Row 0: Numbers
  [
    { char: '1', code: 'Digit1', finger: 'L_PINKY', row: 0 },
    { char: '2', code: 'Digit2', finger: 'L_RING', row: 0 },
    { char: '3', code: 'Digit3', finger: 'L_MIDDLE', row: 0 },
    { char: '4', code: 'Digit4', finger: 'L_INDEX', row: 0 },
    { char: '5', code: 'Digit5', finger: 'L_INDEX', row: 0 },
    { char: '6', code: 'Digit6', finger: 'R_INDEX', row: 0 },
    { char: '7', code: 'Digit7', finger: 'R_INDEX', row: 0 },
    { char: '8', code: 'Digit8', finger: 'R_MIDDLE', row: 0 },
    { char: '9', code: 'Digit9', finger: 'R_RING', row: 0 },
    { char: '0', code: 'Digit0', finger: 'R_PINKY', row: 0 },
  ],
  // Row 1: Top row
  [
    { char: 'Q', code: 'KeyQ', finger: 'L_PINKY', row: 1 },
    { char: 'W', code: 'KeyW', finger: 'L_RING', row: 1 },
    { char: 'E', code: 'KeyE', finger: 'L_MIDDLE', row: 1 },
    { char: 'R', code: 'KeyR', finger: 'L_INDEX', row: 1 },
    { char: 'T', code: 'KeyT', finger: 'L_INDEX', row: 1 },
    { char: 'Y', code: 'KeyY', finger: 'R_INDEX', row: 1 },
    { char: 'U', code: 'KeyU', finger: 'R_INDEX', row: 1 },
    { char: 'I', code: 'KeyI', finger: 'R_MIDDLE', row: 1 },
    { char: 'O', code: 'KeyO', finger: 'R_RING', row: 1 },
    { char: 'P', code: 'KeyP', finger: 'R_PINKY', row: 1 },
  ],
  // Row 2: Home row
  [
    { char: 'A', code: 'KeyA', finger: 'L_PINKY', row: 2, isHomeRow: true },
    { char: 'S', code: 'KeyS', finger: 'L_RING', row: 2, isHomeRow: true },
    { char: 'D', code: 'KeyD', finger: 'L_MIDDLE', row: 2, isHomeRow: true },
    { char: 'F', code: 'KeyF', finger: 'L_INDEX', row: 2, isHomeRow: true, isHomeBump: true },
    { char: 'G', code: 'KeyG', finger: 'L_INDEX', row: 2, isHomeRow: true },
    { char: 'H', code: 'KeyH', finger: 'R_INDEX', row: 2, isHomeRow: true },
    { char: 'J', code: 'KeyJ', finger: 'R_INDEX', row: 2, isHomeRow: true, isHomeBump: true },
    { char: 'K', code: 'KeyK', finger: 'R_MIDDLE', row: 2, isHomeRow: true },
    { char: 'L', code: 'KeyL', finger: 'R_RING', row: 2, isHomeRow: true },
    { char: ';', code: 'Semicolon', finger: 'R_PINKY', row: 2, isHomeRow: true },
  ],
  // Row 3: Bottom row
  [
    { char: 'Z', code: 'KeyZ', finger: 'L_PINKY', row: 3 },
    { char: 'X', code: 'KeyX', finger: 'L_RING', row: 3 },
    { char: 'C', code: 'KeyC', finger: 'L_MIDDLE', row: 3 },
    { char: 'V', code: 'KeyV', finger: 'L_INDEX', row: 3 },
    { char: 'B', code: 'KeyB', finger: 'L_INDEX', row: 3 },
    { char: 'N', code: 'KeyN', finger: 'R_INDEX', row: 3 },
    { char: 'M', code: 'KeyM', finger: 'R_INDEX', row: 3 },
  ],
];

export const CHAR_TO_META: Record<string, KeyCapMeta> = {};
export const CODE_TO_CHAR: Record<string, string> = {};

for (const row of KEYBOARD_ROWS) {
  for (const key of row) {
    CHAR_TO_META[key.char] = key;
    CODE_TO_CHAR[key.code] = key.char;
  }
}

export function getFingerForChar(ch: string): FingerInfo | null {
  const meta = CHAR_TO_META[ch.toUpperCase()];
  return meta ? FINGER_INFO[meta.finger] : null;
}

/**
 * Resolves a physical keyboard event into a canonical typing character (A-Z, 0-9, ;),
 * working seamlessly even when CapsLock or Chinese IME is turned on!
 */
export function resolveTypingChar(event: {
  key: string;
  code: string;
  isComposing?: boolean;
}): { char: string | null; imeDetected: boolean } {
  const imeDetected =
    Boolean(event.isComposing) ||
    event.key === 'Process' ||
    event.key === 'Unidentified' ||
    (event.key.length === 1 && /[\u4e00-\u9fff]/.test(event.key));

  // Prefer physical key code so Chinese IME or CapsLock never blocks a kid's keystroke
  if (event.code && CODE_TO_CHAR[event.code]) {
    return { char: CODE_TO_CHAR[event.code], imeDetected };
  }

  // Fallback to event.key (e.g. mobile/virtual keyboard clicks)
  const upper = event.key.toUpperCase();
  if (CHAR_TO_META[upper]) {
    return { char: upper, imeDetected };
  }

  return { char: null, imeDetected };
}
