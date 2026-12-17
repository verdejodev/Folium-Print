# Folium Print — landing

A página Next.js é independente do editor Vite/Tauri. Na raiz do projeto, execute `pnpm dev` para disponibilizar o editor em localhost:5173. Em outro terminal, entre em `landing-next` e execute `pnpm install --frozen-lockfile` e `pnpm dev`. Abra http://localhost:3000.

Para validar, rode `pnpm typecheck` e `pnpm build`. Use `pnpm start` para servir a compilação. Em produção, configure `NEXT_PUBLIC_FOLIUM_URL` com a URL completa da tela de modelos antes do build ou encaminhe a rota /modelos ao aplicativo existente.

## Direção visual

O conceito “Do digital ao físico” conecta a fotografia da bobina à impressão simulada. O projeto usa Inter Tight local, o logotipo Folium e três arquivos WebP autorais. As fotos são ilustrações geradas para a landing. A galeria e os modelos compartilham as seis imagens de prints.webp.

A seleção de um modelo preenche o nome do produto. O simulador e a tira da impressora usam o mesmo componente visual. O lote, os códigos e a escala física são ilustrativos. “Criar etiqueta” abre /modelos com nome, formato e cópias no fragmento #folium-v1. O app valida os dados, cria um modelo térmico local e substitui o endereço pelo do editor. O código CODE128 usa o lote de exemplo 748920.

No desktop, Lenis e ScrollTrigger acompanham a rolagem nativa no encaixe das seis fotos do Hero no mosaico, na passagem entre os seis modelos e na transferência da prévia até a impressora, onde a tira sai conforme a rolagem. A rolagem apenas muda a prévia. Clique em um modelo ou em “Personalizar” para preencher o simulador. O botão no rodapé e a preferência de movimento reduzido desativam essas transições. Em telas menores que 768 px a página usa o fluxo normal. Para conferir, alterne os dois formatos e as três quantidades e compare a prévia com a tira.

## Preview na Vercel

A Vercel instala os dois projetos com seus respectivos lockfiles. Para reproduzir o build depois das instalações, execute `pnpm run build:web` na raiz. A exportação estática do Next.js ocupa `dist/index.html`. O rewrite em `vercel.json` direciona as rotas do aplicativo, como `/modelos` e `/editor/...`, para `dist/editor-shell.html`. O build local do Tauri continua usando apenas `pnpm run build`.
