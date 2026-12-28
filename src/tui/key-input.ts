import { Ansi } from '@/src/tui/ansi';

export type KeyAction = 'quit' | 'up' | 'down' | 'pageUp' | 'pageDown' | 'top' | 'bottom';

const CTRL_C = '\u0003';

const PLAIN_KEYS: ReadonlyMap<string, KeyAction> = new Map<string, KeyAction>([
  ['q', 'quit'],
  [CTRL_C, 'quit'],
  ['k', 'up'],
  ['j', 'down'],
  ['b', 'pageUp'],
  [' ', 'pageDown'],
  ['g', 'top'],
  ['G', 'bottom'],
]);

const ESCAPE_KEYS: ReadonlyMap<string, KeyAction> = new Map<string, KeyAction>([
  ['', 'quit'],
  ['[A', 'up'],
  ['OA', 'up'],
  ['[B', 'down'],
  ['OB', 'down'],
  ['[5~', 'pageUp'],
  ['[6~', 'pageDown'],
  ['[H', 'top'],
  ['[1~', 'top'],
  ['[F', 'bottom'],
  ['[4~', 'bottom'],
]);

export abstract class KeyInput {
  static parse(chunk: string): KeyAction[] {
    const [plain, ...sequences] = chunk.split(Ansi.escape);
    const actions: KeyAction[] = [];
    for (const char of plain) {
      const action = PLAIN_KEYS.get(char);
      if (action) {
        actions.push(action);
      }
    }
    for (const sequence of sequences) {
      const action = ESCAPE_KEYS.get(sequence);
      if (action) {
        actions.push(action);
      }
    }
    return actions;
  }
}
