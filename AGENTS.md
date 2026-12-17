# Instruções para agentes

- Responda e apresente planos e explicações em português do Brasil; preserve nomes de APIs, código e comandos.
- Consulte o README para entender o produto e preserve alterações existentes no diretório de trabalho.

## Projeto

Folium Print é uma aplicação de composição e impressão de etiquetas. A interface usa React, TypeScript, Vite e Tailwind CSS; `src-tauri/` contém a integração desktop com Tauri e Rust. Também há uma versão web.

- `src/components/`: interface e editor; `src/hooks/`: lógica de estado e interação.
- `src/templates/` e `src/types/`: modelos e tipos; `src/utils/`: renderização, impressão, unidades, sanitização e persistência.
- `src/utils/__tests__/`: testes com Vitest. `src/styles/` contém tokens de estilo.

## Desenvolvimento e validação

Use pnpm e mantenha `pnpm-lock.yaml` sincronizado ao alterar dependências. O CI usa Node.js 22 e pnpm 9.

- `pnpm install --frozen-lockfile`: instalar as dependências registradas.
- `pnpm dev`: iniciar a versão web; `pnpm tauri dev`: iniciar a aplicação desktop quando os pré-requisitos do Tauri estiverem instalados.
- `pnpm typecheck`, `pnpm lint` e `pnpm test`: verificar tipagem, lint e testes, conforme a alteração.
- `pnpm build`: verificar a compilação de produção. O CI também executa o build com `VERCEL_ENV=preview` e `VERCEL_GIT_COMMIT_REF` definido.

## Cuidados específicos

- Preserve a precisão das medidas em milímetros, a calibração e a correspondência entre pré-visualização e impressão. Ao alterar esses fluxos, verifique os casos relevantes para folhas e etiquetas térmicas.
- Preserve o processamento local de modelos e dados de impressão. Trate SVGs e arquivos importados como entrada não confiável; mantenha a sanitização e acrescente testes relevantes quando modificar esses caminhos.
- Mantenha acessibilidade, navegação por teclado e suporte a movimento reduzido nas alterações de interface. Considere tanto a execução web quanto a desktop quando o código for compartilhado.
- Não edite artefatos gerados como `dist/` e `coverage/` manualmente.
