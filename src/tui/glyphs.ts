import type { WorkStatus } from '@/src/services/work-log';

export const STATUS_GLYPHS: Record<WorkStatus, string> = {
  in_progress: '◐',
  todo: '○',
  completed: '✔',
};
