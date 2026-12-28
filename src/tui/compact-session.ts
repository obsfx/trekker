import dayjs from 'dayjs';
import { DbClient } from '@/src/db/client';
import { WorkLogService } from '@/src/services/work-log';
import type { Painter } from '@/src/tui/ansi';
import { CompactFrame } from '@/src/tui/compact-frame';
import type { FrameView } from '@/src/tui/compact-frame';
import { KeyInput } from '@/src/tui/key-input';
import type { KeyAction } from '@/src/tui/key-input';
import type { TerminalScreen } from '@/src/tui/terminal-screen';
import { CHROME_ROWS, POLL_INTERVAL_MS, SGR } from '@/src/tui/constants';

export abstract class CompactSession {
  private static offset = 0;
  private static drawnVersion: number | null = null;
  private static drawnMinute: number | null = null;

  static async run(surface: SessionSurface): Promise<void> {
    let timer: ReturnType<typeof setInterval> | undefined;
    try {
      await new Promise<void>((quit) => {
        surface.screen.open({
          onInput: (chunk) => {
            CompactSession.handleInput(surface, chunk, quit);
          },
          onResize: () => {
            CompactSession.refresh(surface);
          },
          onQuit: () => {
            quit();
          },
        });
        timer = setInterval(() => {
          CompactSession.tick(surface);
        }, POLL_INTERVAL_MS);
        CompactSession.refresh(surface);
      });
    } finally {
      clearInterval(timer);
      surface.screen.close();
    }
  }

  private static capacity(screen: TerminalScreen): number {
    return Math.max(1, screen.rows - CHROME_ROWS);
  }

  private static currentMinute(): number {
    return dayjs().startOf('minute').valueOf();
  }

  private static handleInput(surface: SessionSurface, chunk: string, quit: () => void): void {
    const capacity = CompactSession.capacity(surface.screen);
    for (const action of KeyInput.parse(chunk)) {
      if (action === 'quit') {
        quit();
        return;
      }
      CompactSession.offset = CompactSession.scrolled(action, capacity);
    }
    CompactSession.refresh(surface);
  }

  private static scrolled(action: Exclude<KeyAction, 'quit'>, capacity: number): number {
    switch (action) {
      case 'up': {
        return CompactSession.offset - 1;
      }
      case 'down': {
        return CompactSession.offset + 1;
      }
      case 'pageUp': {
        return CompactSession.offset - capacity;
      }
      case 'pageDown': {
        return CompactSession.offset + capacity;
      }
      case 'top': {
        return 0;
      }
      case 'bottom': {
        return Number.MAX_SAFE_INTEGER;
      }
    }
  }

  private static tick(surface: SessionSurface): void {
    if (CompactSession.isStale()) {
      CompactSession.refresh(surface);
    }
  }

  private static isStale(): boolean {
    try {
      return (
        DbClient.getDataVersion() !== CompactSession.drawnVersion ||
        CompactSession.currentMinute() !== CompactSession.drawnMinute
      );
    } catch {
      return true;
    }
  }

  private static refresh(surface: SessionSurface): void {
    const { screen, project, painter } = surface;
    try {
      const version = DbClient.getDataVersion();
      const minute = CompactSession.currentMinute();
      const capacity = CompactSession.capacity(screen);
      const counts = WorkLogService.countWork();
      const lastOffset = Math.max(0, counts.inProgress + counts.completed - capacity);
      CompactSession.offset = Math.min(Math.max(0, CompactSession.offset), lastOffset);
      const view: FrameView = {
        project,
        counts,
        items: WorkLogService.listWork(CompactSession.offset, capacity),
        offset: CompactSession.offset,
        columns: screen.columns,
        now: dayjs().toDate(),
      };
      const rows = CompactFrame.rows(view, painter);
      const filler = Array.from({ length: capacity - rows.length }, () => {
        return '';
      });
      screen.draw([
        CompactFrame.header(view, painter),
        ...rows,
        ...filler,
        CompactFrame.footer(view, painter),
      ]);
      CompactSession.drawnVersion = version;
      CompactSession.drawnMinute = minute;
    } catch (error) {
      CompactSession.drawnVersion = null;
      let reason = String(error);
      if (error instanceof Error) {
        reason = error.message;
      }
      screen.drawStatus(painter.paint(` ${reason}, retrying`, SGR.red));
    }
  }
}

interface SessionSurface {
  screen: TerminalScreen;
  project: string;
  painter: Painter;
}
