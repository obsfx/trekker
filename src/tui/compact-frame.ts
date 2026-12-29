import dayjs from 'dayjs';
import type { WorkCounts, WorkItem, WorkStatus } from '@/src/services/work-log';
import type { Painter } from '@/src/tui/ansi';
import { STATUS_GLYPHS } from '@/src/tui/glyphs';
import { TerminalText } from '@/src/tui/terminal-text';
import {
  AGE_UNDER_A_MINUTE,
  AGE_UNITS,
  COLUMN_GAP,
  MARGIN,
  MARKER_WIDTH,
  MIN_TITLE_WIDTH,
  PRIORITY_WIDTH,
  SGR,
  URGENT_PRIORITY_MAX,
} from '@/src/tui/constants';
import type { SgrCode } from '@/src/tui/constants';

export abstract class CompactFrame {
  static header(view: FrameView, painter: Painter): string {
    const margin = TerminalText.spaces(MARGIN);
    const left = `${margin}${painter.paint('trekker', SGR.bold)} ${painter.paint(TerminalText.clean(view.project), SGR.dim)}`;
    const inProgress = painter.paint(String(view.counts.inProgress), SGR.yellow, SGR.bold);
    const todo = painter.paint(String(view.counts.todo), SGR.bold);
    const completed = painter.paint(String(view.counts.completed), SGR.green, SGR.bold);
    const right = `${inProgress} in progress  ${todo} todo  ${completed} completed${margin}`;
    return TerminalText.spread(left, right, view.columns);
  }

  static rows(view: FrameView, painter: Painter): string[] {
    if (view.items.length === 0) {
      const empty = painter.paint('No todo, in-progress or completed tasks yet.', SGR.dim);
      return [`${TerminalText.spaces(MARGIN)}${empty}`];
    }
    const ages = view.items.map((item) => {
      return CompactFrame.age(item.updatedAt, view.now);
    });
    const layout = CompactFrame.layout(view, ages);
    return view.items.map((item, index) => {
      return CompactFrame.row(item, ages[index], layout, painter);
    });
  }

  static footer(view: FrameView, painter: Painter): string {
    const margin = TerminalText.spaces(MARGIN);
    let range = '';
    if (view.items.length > 0) {
      range = `${view.offset + 1}-${view.offset + view.items.length} of ${view.counts.total}`;
    }
    return TerminalText.spread(
      `${margin}${painter.paint(range, SGR.dim)}`,
      `${painter.paint('j/k scroll  g/G ends  q quit', SGR.dim)}${margin}`,
      view.columns
    );
  }

  private static age(updatedAt: Date, now: Date): string {
    for (const { unit, suffix } of AGE_UNITS) {
      const elapsed = dayjs(now).diff(updatedAt, unit);
      if (elapsed > 0) {
        return `${elapsed}${suffix}`;
      }
    }
    return AGE_UNDER_A_MINUTE;
  }

  private static layout(view: FrameView, ages: readonly string[]): RowLayout {
    const id = TerminalText.widest(
      view.items.map((item) => {
        return item.id;
      })
    );
    const parent = TerminalText.widest(
      view.items.map((item) => {
        return item.parentId ?? '';
      })
    );
    const age = TerminalText.widest(ages);
    const lead = MARGIN + MARKER_WIDTH + 1 + id + COLUMN_GAP;
    let meta = COLUMN_GAP + PRIORITY_WIDTH + COLUMN_GAP + age + MARGIN;
    if (parent > 0) {
      meta += COLUMN_GAP + parent;
    }
    const title = view.columns - lead - meta;
    if (title >= MIN_TITLE_WIDTH) {
      return { id, parent, age, title, showsMeta: true };
    }
    return { id, parent, age, title: view.columns - lead - MARGIN, showsMeta: false };
  }

  private static row(item: WorkItem, age: string, layout: RowLayout, painter: Painter): string {
    const gap = TerminalText.spaces(COLUMN_GAP);
    const style = ROW_STYLES[item.status];
    const title = TerminalText.truncate(TerminalText.clean(item.title), layout.title);
    const cells = [
      TerminalText.spaces(MARGIN),
      painter.paint(style.marker, style.markerColor),
      ' ',
      painter.paint(TerminalText.pad(item.id, layout.id), SGR.cyan),
      gap,
    ];
    if (!layout.showsMeta) {
      cells.push(painter.paint(title, ...style.title));
      return cells.join('');
    }

    let priorityColor: SgrCode = SGR.dim;
    if (item.priority <= URGENT_PRIORITY_MAX) {
      priorityColor = SGR.red;
    }
    cells.push(
      painter.paint(TerminalText.pad(title, layout.title), ...style.title),
      gap,
      painter.paint(`P${item.priority}`, priorityColor)
    );
    if (layout.parent > 0) {
      cells.push(gap, painter.paint(TerminalText.pad(item.parentId ?? '', layout.parent), SGR.dim));
    }
    cells.push(gap, painter.paint(age.padStart(layout.age), SGR.dim));
    return cells.join('');
  }
}

const ROW_STYLES: Record<WorkStatus, RowStyle> = {
  in_progress: { marker: STATUS_GLYPHS.in_progress, markerColor: SGR.yellow, title: [SGR.bold] },
  todo: { marker: STATUS_GLYPHS.todo, markerColor: SGR.dim, title: [] },
  completed: { marker: STATUS_GLYPHS.completed, markerColor: SGR.green, title: [] },
};

export interface FrameView {
  project: string;
  counts: WorkCounts;
  items: readonly WorkItem[];
  offset: number;
  columns: number;
  now: Date;
}

interface RowLayout {
  id: number;
  parent: number;
  age: number;
  title: number;
  showsMeta: boolean;
}

interface RowStyle {
  marker: string;
  markerColor: SgrCode;
  title: SgrCode[];
}
