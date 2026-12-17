type PathCommand = 'M' | 'L' | 'C' | 'Q' | 'A' | 'Z';
export type PathPoint = { x: number; y: number };
export type PathSegment = { command: PathCommand; values: number[] };

const arity: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
const numberToken = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/;

export function parsePath(source: string): PathSegment[] | null {
  let remaining = source.trim();
  let token = '';
  let x = 0;
  let y = 0;
  let start = { x: 0, y: 0 };
  const segments: PathSegment[] = [];
  while (remaining) {
    if (/^[a-z]/i.test(remaining)) {
      token = remaining[0];
      remaining = remaining.slice(1).trimStart();
    }
    const command = token.toUpperCase();
    const count = arity[command];
    if (count === undefined || (!segments.length && command !== 'M')) return null;
    const relative = token !== command;
    const values: number[] = [];
    for (let index = 0; index < count; index++) {
      remaining = remaining.replace(/^[\s,]+/, '');
      const arcFlag = command === 'A' && (index === 3 || index === 4);
      const match = remaining.match(arcFlag ? /^[01]/ : numberToken);
      if (!match) return null;
      const value = Number(match[0]);
      if (!Number.isFinite(value)) return null;
      values.push(value);
      remaining = remaining.slice(match[0].length);
    }
    remaining = remaining.replace(/^[\s,]+/, '');
    let result: PathSegment;
    if (command === 'Z') {
      result = { command: 'Z', values: [] };
      x = start.x;
      y = start.y;
      token = '';
    } else {
      const originX = relative ? x : 0;
      const originY = relative ? y : 0;
      const pair = (index: number) => [values[index] + originX, values[index + 1] + originY];
      const previous = segments[segments.length - 1];
      switch (command) {
        case 'H': result = { command: 'L', values: [values[0] + originX, y] }; break;
        case 'V': result = { command: 'L', values: [x, values[0] + originY] }; break;
        case 'A': result = { command: 'A', values: [...values.slice(0, 5), ...pair(5)] }; break;
        case 'C': result = { command: 'C', values: [...pair(0), ...pair(2), ...pair(4)] }; break;
        case 'S':
          result = { command: 'C', values: [
            ...(previous?.command === 'C' ? [2 * x - previous.values[2], 2 * y - previous.values[3]] : [x, y]),
            ...pair(0), ...pair(2),
          ] };
          break;
        case 'Q': result = { command: 'Q', values: [...pair(0), ...pair(2)] }; break;
        case 'T':
          result = { command: 'Q', values: [
            ...(previous?.command === 'Q' ? [2 * x - previous.values[0], 2 * y - previous.values[1]] : [x, y]),
            ...pair(0),
          ] };
          break;
        case 'M': result = { command: 'M', values: pair(0) }; break;
        default: result = { command: 'L', values: pair(0) }; break;
      }
      [x, y] = result.values.slice(-2);
      if (command === 'M') {
        start = { x, y };
        token = relative ? 'l' : 'L';
      }
    }
    segments.push(result);
  }
  return segments;
}

export function serializePath(segments: PathSegment[]): string {
  return segments.map(({ command, values }) => [command, ...values].join(' ')).join(' ');
}

export function segmentPoints(segment: PathSegment): { index: number; label: string }[] {
  if (segment.command === 'Z') return [];
  const endpoint = { index: segment.values.length - 2, label: 'Nó' };
  if (segment.command === 'C') {
    return [endpoint, { index: 0, label: 'Alça 1' }, { index: 2, label: 'Alça 2' }];
  }
  if (segment.command === 'Q') return [endpoint, { index: 0, label: 'Alça' }];
  return [endpoint];
}

export function penSegment(start: PathPoint, end: PathPoint, curved: boolean): PathSegment {
  if (!curved) return { command: 'L', values: [end.x, end.y] };
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  return {
    command: 'C',
    values: [
      start.x + dx / 3 - dy / 4, start.y + dy / 3 + dx / 4,
      start.x + 2 * dx / 3 - dy / 4, start.y + 2 * dy / 3 + dx / 4, end.x, end.y,
    ],
  };
}
