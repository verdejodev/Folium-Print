export const workspacePaths = {
  home: '/modelos',
  editor: '/editor',
  print: '/imprimir',
  data: '/fontes-de-dados',
  printers: '/impressoras',
  queue: '/fila-de-impressao',
  scripts: '/scripts',
  gs1: '/assistente-gs1-128',
  rfid: '/assistente-rfid',
  settings: '/configuracoes',
} as const;

export type WorkspacePage = keyof typeof workspacePaths;
