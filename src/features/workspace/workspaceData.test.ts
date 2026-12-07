import { describe, expect, it } from 'vitest';
import { parseCsv } from './csvSource';
import { encodeEpc, encodeGs1 } from './identifiers';

describe('workspace CSV', () => {
  it('preserves leading zeros, escaped quotes and line breaks in spreadsheet exports', () => {
    expect(parseCsv('\uFEFFpedido;destino\r\n0001;"Doca ""A""\r\nSão Paulo"\r\n', 'pedidos.csv')).toEqual({
      name: 'pedidos.csv',
      columns: ['pedido', 'destino'],
      rows: [['0001', 'Doca "A"\r\nSão Paulo']],
    });
  });

  it('rejects malformed rows before mapping', () => {
    expect(() => parseCsv('pedido,destino\n1,Campinas,SP', 'pedidos.csv')).toThrow('mesmo número');
    expect(() => parseCsv('pedido,destino\n1,"Campinas', 'pedidos.csv')).toThrow('sem fechamento');
  });
});

describe('label identifiers', () => {
  it('separates a variable-length AI followed by another identifier', () => {
    expect(encodeGs1('(01)09504000059118(10)LT1(17)281231')?.data).toBe('010950400005911810LT1\x1d17281231');
    expect(encodeGs1('(01)09504000059117')).toBeNull();
    expect(encodeGs1('(01)09504000059118(17)280231')).toBeNull();
  });

  it('encodes a 96-bit EPC and rejects a serial outside the field', () => {
    expect(encodeEpc('sgtin-96', '0614141', '812345', '6789', 3)).toEqual({
      hex: '3074257BF7194E4000001A85',
      uri: 'urn:epc:tag:sgtin-96:3.0614141.812345.6789',
    });
    expect(encodeEpc('sgtin-96', '0614141', '812345', '274877906944', 3)).toBeNull();
  });
});
