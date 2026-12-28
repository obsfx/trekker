import { Ansi } from '@/src/tui/ansi';

interface ScreenListeners {
  onInput: (chunk: string) => void;
  onResize: () => void;
  onQuit: () => void;
}

const QUIT_SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP'] as const;

export class TerminalScreen {
  private readonly releases: (() => void)[] = [];

  get columns(): number {
    return process.stdout.columns;
  }

  get rows(): number {
    return process.stdout.rows;
  }

  open(listeners: ScreenListeners): void {
    const { stdin, stdout } = process;

    stdout.write(Ansi.enterScreen);
    this.releases.unshift(() => {
      stdout.write(Ansi.leaveScreen);
    });

    stdin.setRawMode(true);
    stdin.resume();
    this.releases.unshift(() => {
      stdin.setRawMode(false);
      stdin.pause();
    });

    const onData = (data: Buffer): void => {
      listeners.onInput(data.toString());
    };
    stdin.on('data', onData);
    this.releases.unshift(() => {
      stdin.off('data', onData);
    });

    stdout.on('resize', listeners.onResize);
    this.releases.unshift(() => {
      stdout.off('resize', listeners.onResize);
    });

    for (const signal of QUIT_SIGNALS) {
      process.on(signal, listeners.onQuit);
      this.releases.unshift(() => {
        process.off(signal, listeners.onQuit);
      });
    }
  }

  close(): void {
    for (const release of this.releases.splice(0)) {
      release();
    }
  }

  draw(lines: readonly string[]): void {
    const visible = lines.slice(0, this.rows).map((line) => {
      return `${line}${Ansi.clearLine}`;
    });
    process.stdout.write(`${Ansi.home}${visible.join(Ansi.lineBreak)}${Ansi.clearBelow}`);
  }

  drawStatus(text: string): void {
    process.stdout.write(`${Ansi.moveToRow(this.rows)}${text}${Ansi.clearLine}`);
  }
}
