import { describe, expect, it } from 'vitest';
import { parsePath, penSegment, segmentPoints, serializePath } from './pathGeometry';

describe('edição de caminhos SVG', () => {
  it('expõe nós absolutos e alças de curvas relativas de fontes vetorizadas', () => {
    const commands = parsePath('m 2,3 4,5 h 5 v -4 c 1,1 2,2 3,3 s 4,2 7,1 z');
    expect(commands).toEqual([
      { command: 'M', values: [2, 3] },
      { command: 'L', values: [6, 8] },
      { command: 'L', values: [11, 8] },
      { command: 'L', values: [11, 4] },
      { command: 'C', values: [12, 5, 13, 6, 14, 7] },
      { command: 'C', values: [15, 8, 18, 9, 21, 8] },
      { command: 'Z', values: [] },
    ]);
    expect(segmentPoints(commands![5])).toEqual([
      { index: 4, label: 'Nó' }, { index: 0, label: 'Alça 1' }, { index: 2, label: 'Alça 2' },
    ]);
    expect(parsePath(serializePath(commands!))).toEqual(commands);
  });

  it('mantém arcos, flags compactas e controles quadráticos ao reabrir um caminho', () => {
    const commands = parsePath('M 0 0 Q 6 4 8 10 T 16 16 a 3 4 10 0110 12');
    expect(commands?.slice(2)).toEqual([
      { command: 'Q', values: [10, 16, 16, 16] },
      { command: 'A', values: [3, 4, 10, 0, 1, 26, 28] },
    ]);
    expect(parsePath(serializePath(commands!))).toEqual(commands);
  });

  it('gera trecho curvo ajustável pela caneta e rejeita comandos incompletos', () => {
    expect(penSegment({ x: 0, y: 0 }, { x: 12, y: 0 }, true))
      .toEqual({ command: 'C', values: [4, 3, 8, 3, 12, 0] });
    expect(parsePath('M 2 3 Z 4 5')).toBeNull();
    expect(parsePath('M 2 3 c 1 2 3 4')).toBeNull();
  });
});
