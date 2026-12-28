import type { SgrCode } from '@/src/tui/constants';

const ESC = '\u001B';
const CSI = `${ESC}[`;

export abstract class Ansi {
  static readonly escape = ESC;
  static readonly enterScreen = `${CSI}?1049h${CSI}?25l${CSI}?7l`;
  static readonly leaveScreen = `${CSI}?7h${CSI}?25h${CSI}?1049l`;
  static readonly home = `${CSI}H`;
  static readonly clearLine = `${CSI}K`;
  static readonly clearBelow = `${CSI}J`;
  static readonly lineBreak = '\r\n';

  static moveToRow(row: number): string {
    return `${CSI}${row};1H`;
  }
}

export class Painter {
  constructor(private readonly enabled: boolean) {}

  paint(text: string, ...codes: SgrCode[]): string {
    if (!this.enabled || codes.length === 0 || text.length === 0) {
      return text;
    }
    return `${CSI}${codes.join(';')}m${text}${CSI}0m`;
  }
}
