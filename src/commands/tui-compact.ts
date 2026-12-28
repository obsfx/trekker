import dayjs from 'dayjs';
import { ProjectService } from '@/src/services/project';
import { WorkLogService } from '@/src/services/work-log';
import { Painter } from '@/src/tui/ansi';
import { CompactFrame } from '@/src/tui/compact-frame';
import type { FrameView } from '@/src/tui/compact-frame';
import { CompactSession } from '@/src/tui/compact-session';
import { TerminalScreen } from '@/src/tui/terminal-screen';
import { SNAPSHOT_COLUMNS } from '@/src/tui/constants';
import { Output } from '@/src/utils/output';

export abstract class TuiCompactCommand {
  static readonly run = async (): Promise<void> => {
    try {
      const project = ProjectService.getProjectSummary().name;
      if (!process.stdout.isTTY || !process.stdin.isTTY) {
        console.log(TuiCompactCommand.snapshot(project));
        return;
      }
      const painter = new Painter(!process.env.NO_COLOR);
      await CompactSession.run({ screen: new TerminalScreen(), project, painter });
    } catch (err) {
      Output.handleCommandError(err);
    }
  };

  private static snapshot(project: string): string {
    const counts = WorkLogService.countWork();
    const view: FrameView = {
      project,
      counts,
      items: WorkLogService.listWork(0, counts.inProgress + counts.completed),
      offset: 0,
      columns: SNAPSHOT_COLUMNS,
      now: dayjs().toDate(),
    };
    const painter = new Painter(false);
    return [CompactFrame.header(view, painter), ...CompactFrame.rows(view, painter)].join('\n');
  }
}
