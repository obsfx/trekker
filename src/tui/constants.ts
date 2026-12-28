export const POLL_INTERVAL_MS = 250;
export const SNAPSHOT_COLUMNS = 100;
export const CHROME_ROWS = 2;

export const MARGIN = 1;
export const COLUMN_GAP = 2;
export const MIN_TITLE_WIDTH = 12;
export const ELLIPSIS = '...';

export const AGE_UNITS = [
  { unit: 'day', suffix: 'd' },
  { unit: 'hour', suffix: 'h' },
  { unit: 'minute', suffix: 'm' },
] as const;
export const AGE_UNDER_A_MINUTE = 'now';

export const SGR = {
  bold: 1,
  dim: 2,
  red: 31,
  green: 32,
  yellow: 33,
  cyan: 36,
} as const;

export type SgrCode = (typeof SGR)[keyof typeof SGR];

export const URGENT_PRIORITY_MAX = 1;
export const MARKER_WIDTH = 1;
export const PRIORITY_WIDTH = 2;
