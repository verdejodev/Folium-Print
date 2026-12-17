# Folium Print — landing

A página Next.js é independente do editor Vite/Tauri. Na raiz do projeto, execute `pnpm dev` para disponibilizar o editor em localhost:5173. Em outro terminal, entre em `landing-next` e execute `pnpm install --frozen-lockfile` e `pnpm dev`. Abra http://localhost:3000.

Para validar, rode `pnpm typecheck` e `pnpm build`. Use `pnpm start` para servir a compilação. Em produção, configure `NEXT_PUBLIC_FOLIUM_URL` com a URL completa da tela de modelos antes do build ou encaminhe a rota /modelos ao aplicativo existente.

## Direção visual

O conceito “Do digital ao físico” conecta a fotografia da bobina à impressão simulada. O projeto usa Inter Tight local, o logotipo Folium e três arquivos WebP autorais. As fotos são ilustrações geradas para a landing. A galeria e os modelos compartilham as seis imagens de prints.webp.

A seleção de um modelo preenche o nome do produto. O simulador e a tira da impressora usam o mesmo componente visual. O lote, os códigos e a escala física são ilustrativos. Os dados ficam na página e não são enviados ao editor.

No desktop, Lenis e ScrollTrigger acompanham a rolagem nativa com duas transições, na abertura e na saída da tira. O botão no rodapé e a preferência de movimento reduzido desativam essas transições. Em telas menores que 768 px a página usa o fluxo normal. Para conferir, alterne os dois formatos e as três quantidades e compare a prévia com a tira.
