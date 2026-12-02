# Uso do kit visual na landing page

A entrada é `src/landing/LandingPage.tsx`. Ela carrega os seguintes arquivos de
`public/landing-kit/`:

- `system.css` e `system.js`
- `backgrounds/backgrounds.css` e `backgrounds/backgrounds.js`
- `layout/layout.css` e `layout/layout.js`
- `motion/motion.css` e `motion/motion.js`
- `ui/cards.css`
- `moments/letters-assemble/moment.css`

O atributo `data-moment="letters-assemble"` ativa os imports dinâmicos
`moments/moments.js`, `moments/lib.js` e `moments/letters-assemble/moment.js`.

## Arquivos sem referência na landing page atual

| Arquivos | Uso encontrado no kit |
| --- | --- |
| `backgrounds/demo.html`, `check.html`, `check.mjs`, `pick.mjs` e `index.json` | Demonstração, catálogo, seleção e verificação de fundos. |
| `layout/hero-*.html`, `fonts.html`, `demo.css`, `img/`, `heroes.json`, `deal.mjs`, `check.mjs` e `layout-check.js` | Exemplos de hero e tipografia, com imagens, catálogo e ferramentas de auditoria. |
| `motion/demo.html`, `_hover-test.html` e `meta.json` | Páginas de teste e catálogo de animações. |
| `moments/index.json`, `gallery.html`, `_demo/`, as demais pastas de momentos e `letters-assemble/{demo.html,meta.json}` | Galeria, páginas de exemplo, imagens e metadados de animação. |
| `ui/` exceto `cards.css`, e `effects/` | Galerias, fragmentos, ícones e efeitos. `system.js` pode carregar esses módulos com `data-ui`, `data-ui-load`, `data-fx` ou `data-glow`. A landing atual não usa esses atributos. |
| `diagrams/` | Renderizador, presets e exemplos de diagramas. |

Os arquivos seguem disponíveis para as demonstrações, referências entre páginas e
acesso por URL. A tabela registra a ausência de uso pela landing atual.
