export interface CsvSource {
  name: string;
  columns: string[];
  rows: string[][];
}

export function parseCsv(value: string, name: string): CsvSource {
  const input = value.replace(/^\uFEFF/, '');
  const header = input.match(/^(?:"(?:[^"]|"")*"|[^"\r\n])*/)?.[0] ?? '';
  const separators = header.replace(/"(?:[^"]|"")*"/g, '');
  const delimiter = (separators.match(/;/g)?.length ?? 0) > (separators.match(/,/g)?.length ?? 0) ? ';' : ',';
  const records: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  let closedQuote = false;

  for (let index = 0; index < input.length; index += 1) {
    const character = input[index];
    if (quoted) {
      if (character !== '"') field += character;
      else if (input[index + 1] === '"') {
        field += '"';
        index += 1;
      } else {
        quoted = false;
        closedQuote = true;
      }
    } else if (character === delimiter || character === '\n' || character === '\r') {
      row.push(field);
      field = '';
      closedQuote = false;
      if (character !== delimiter) {
        if (row.length > 1 || row[0].trim()) records.push(row);
        row = [];
        if (character === '\r' && input[index + 1] === '\n') index += 1;
      }
    } else if (character === '"' && !field && !closedQuote) {
      quoted = true;
    } else {
      if (closedQuote || character === '"') throw new Error('Aspas fora de posição no CSV.');
      field += character;
    }
  }

  if (quoted) throw new Error('O CSV tem um campo entre aspas sem fechamento.');
  row.push(field);
  if (row.length > 1 || row[0].trim()) records.push(row);
  const columns = records.shift()?.map((column) => column.trim()) ?? [];
  if (!columns.length || columns.some((column) => !column) || new Set(columns).size !== columns.length) {
    throw new Error('O CSV precisa de um cabeçalho com nomes de coluna únicos.');
  }
  if (!records.length || records.some((record) => record.length !== columns.length)) {
    throw new Error('O CSV precisa de registros com o mesmo número de colunas do cabeçalho.');
  }
  return { name, columns, rows: records };
}
