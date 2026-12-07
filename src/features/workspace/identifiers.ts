export function modulo10(value: string): number {
  const sum = [...value].reverse().reduce((total, digit, index) => total + Number(digit) * (index % 2 ? 1 : 3), 0);
  return (10 - (sum % 10)) % 10;
}

export const applicationIdentifiers = {
  '00': { name: 'SSCC — Código de unidade logística', format: /^\d{18}$/, variable: false },
  '01': { name: 'GTIN-14 — Código do item comercial', format: /^\d{14}$/, variable: false },
  '02': { name: 'GTIN dos itens contidos', format: /^\d{14}$/, variable: false },
  '10': { name: 'Número do lote / partida', format: /^[0-9A-Za-z!"%&'()*+,./:;<=>?_-]{1,20}$/, variable: true },
  '17': { name: 'Data de validade (AAMMDD)', format: /^\d{6}$/, variable: false },
  '37': { name: 'Contagem dos itens contidos', format: /^\d{1,8}$/, variable: true },
};

export type ApplicationIdentifier = keyof typeof applicationIdentifiers;

export function isValidIdentifier(ai: ApplicationIdentifier, value: string): boolean {
  if (!applicationIdentifiers[ai].format.test(value)) return false;
  if (ai === '00' || ai === '01' || ai === '02') return modulo10(value.slice(0, -1)) === Number(value.at(-1));
  if (ai === '17') {
    const [year, month, day] = [value.slice(0, 2), value.slice(2, 4), value.slice(4)].map(Number);
    return month >= 1 && month <= 12 && day >= 1 && day <= new Date(2000 + year, month, 0).getDate();
  }
  return true;
}

export function encodeGs1(value: string) {
  const identifiers = [...value.matchAll(/\((00|01|02|10|17|37)\)((?:(?!\(\d{2,4}\)).)+)/g)];
  if (identifiers.map(([part]) => part).join('') !== value) return null;

  const codes = new Set(identifiers.map(([, ai]) => ai));
  if (codes.size !== identifiers.length || !['00', '01', '02'].some((ai) => codes.has(ai))) return null;
  if ((codes.has('02') || codes.has('37')) && !(codes.has('00') && codes.has('02') && codes.has('37') && !codes.has('01'))) return null;
  if (!identifiers.every(([, ai, data]) => isValidIdentifier(ai as ApplicationIdentifier, data))) return null;

  const parts = identifiers.map(([, ai, data], index) =>
    ai + data + (applicationIdentifiers[ai as ApplicationIdentifier].variable && index < identifiers.length - 1 ? '\x1d' : '')
  );
  return { data: parts.join(''), display: value };
}

const prefixBitWidths = [20, 24, 27, 30, 34, 37, 40];

export type EpcScheme = 'sgtin-96' | 'sscc-96' | 'grai-96';

export function encodeEpc(scheme: EpcScheme, prefix: string, reference: string, serial: string, filter: number) {
  const prefixLength = prefix.length;
  const isSscc = scheme === 'sscc-96';
  if (!/^\d{6,12}$/.test(prefix) || !Number.isInteger(filter) || filter < 0 || filter > 7) return null;
  const referenceLength = (isSscc ? 17 : scheme === 'grai-96' ? 12 : 13) - prefixLength;
  if (reference.length !== referenceLength || !/^\d*$/.test(reference)) return null;
  if (!isSscc && (!/^(0|[1-9]\d{0,11})$/.test(serial) || BigInt(serial) >= (1n << 38n))) return null;

  const header = { 'sgtin-96': 0x30, 'sscc-96': 0x31, 'grai-96': 0x33 }[scheme];
  const prefixBits = prefixBitWidths[prefixLength - 6];
  const referenceBits = (isSscc ? 58 : 44) - prefixBits;
  let bits = (BigInt(header) << 6n) | (BigInt(filter) << 3n) | BigInt(12 - prefixLength);
  bits = (bits << BigInt(prefixBits)) | BigInt(prefix);
  bits = (bits << BigInt(referenceBits)) | BigInt(reference || '0');
  bits = isSscc ? bits << 24n : (bits << 38n) | BigInt(serial);
  return {
    hex: bits.toString(16).toUpperCase().padStart(24, '0'),
    uri: `urn:epc:tag:${scheme}:${filter}.${prefix}.${reference}${isSscc ? '' : `.${serial}`}`,
  };
}
