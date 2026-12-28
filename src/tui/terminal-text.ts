import { ELLIPSIS } from '@/src/tui/constants';

const SEGMENTER = new Intl.Segmenter();

export abstract class TerminalText {
  static clean(text: string): string {
    return text.replaceAll(/\p{Cc}+/gu, ' ').trim();
  }

  static width(text: string): number {
    return Bun.stringWidth(text);
  }

  static widest(texts: readonly string[]): number {
    return Math.max(
      0,
      ...texts.map((text) => {
        return TerminalText.width(text);
      })
    );
  }

  static truncate(text: string, width: number): string {
    if (TerminalText.width(text) <= width) {
      return text;
    }
    const budget = width - ELLIPSIS.length;
    let kept = '';
    let used = 0;
    for (const { segment } of SEGMENTER.segment(text)) {
      const next = used + TerminalText.width(segment);
      if (next > budget) {
        break;
      }
      kept += segment;
      used = next;
    }
    return `${kept}${ELLIPSIS.slice(0, Math.max(0, width))}`;
  }

  static pad(text: string, width: number): string {
    return `${text}${TerminalText.spaces(width - TerminalText.width(text))}`;
  }

  static spaces(count: number): string {
    return ' '.repeat(Math.max(0, count));
  }

  static spread(left: string, right: string, columns: number): string {
    const gap = columns - TerminalText.width(left) - TerminalText.width(right);
    if (gap < 1) {
      return left;
    }
    return `${left}${TerminalText.spaces(gap)}${right}`;
  }
}
