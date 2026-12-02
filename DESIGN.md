# Folium Print — Sistema Visual & Design System

## Direção e Atmosfera
**Papel Técnico & Precisão Gráfica** — sistema claro unificado entre a Landing Page (`/`, modo **Persuade**) e o Estúdio/Catálogo (`/modelos` e `/editor`, modo **Operate**).

- A escolha pelo modo claro em toda a jornada elimina a ruptura visual entre apresentação e operação e reforça a materialidade física de papel, tinta carvão e medidas em milímetros.
- Na Landing Page, uma faixa de contraste carvão (`#141413`) ancora os indicadores de prova (`counter-rolls`) dentro do ritmo editorial.

---

## Tokens de Cor (`src/styles/tokens.css`)

| Papel | Token | Valor | Uso |
| --- | --- | --- | --- |
| Superfície base | `--surface-app` | `#f7f6f3` | Fundo geral da aplicação e landing |
| Cartão / Papel | `--surface-card` | `#ffffff` | Painéis, cards, modais e folha da etiqueta |
| Superfície sutil | `--surface-subtle` | `#f0efe9` | Controles segmentados, badges neutras, seções internas |
| Prancheta | `--surface-canvas` | `#e9e8e2` | Área de visualização WYSIWYG com micro-grade técnica |
| Texto primário | `--foreground-primary` | `#141413` | Títulos, labels principais e ação primária |
| Texto secundário | `--foreground-secondary` | `#52514d` | Subtítulos, descrições, ícones de barra |
| Texto atenuado | `--foreground-muted` | `#686761` | Metadados, dimensões, placeholders |
| Borda padrão | `--border-default` | `#e2e1db` | Divisórias 1px e contornos de inputs |
| Accent técnico | `--accent-primary` | `#1d6ce0` | Seleção na prancheta, foco, guias X/Y, Modo Design |
| Sucesso | `--feedback-success` | `#15803d` | Estado salvo, offline/LGPD, pronto para impressão |
| Aviso | `--feedback-warning` | `#b45309` | Alertas de armazenamento, ambiente preview |
| Erro | `--feedback-error` | `#c81e3a` | Exclusão destrutiva, campos inválidos/obrigatórios |

**Regras cromáticas estritas:**
- Proibido uso de violeta/lavanda (`#8338ec` ou derivados) em qualquer superfície ou estado.
- Proibido uso de cores decorativas distintas por tipo de ícone no Editor (modo *Restrained*: cor comunica exclusivamente estado, foco ou seleção).

---

## Tipografia
- **Sans-serif:** `Geist Sans` (`400`, `500`, `600`, `700`, `800`) auto-hospedada via `@fontsource/geist-sans`.
- **Monoespaçada:** `Geist Mono` (`400`, `500`, `600`) auto-hospedada via `@fontsource/geist-mono`, reservada a dimensões em milímetros, códigos de barras/QR, atalhos (`<kbd>`) e valores numéricos tabulares.

---

## Primitivos, Componentes e Arquitetura CSS
- **Zero Tailwind CSS:** estilização integral via CSS Tokens (`src/styles/tokens.css`), Reset (`src/styles/reset.css`), Primitivos (`src/styles/primitives.css`) e CSS Modules (`*.module.css`).
- **Impressão autocontida:** `TemplateRenderer.tsx` e `CodeRenderer.tsx` utilizam estilos inline explícitos para preservar medidas exatas em milímetros na captura `innerHTML` e no HTML autônomo exportado.
- **Primitivos acessíveis (Radix UI):** `Dialog`, `AlertDialog`, `Tabs`, `Tooltip` (`delayDuration={350}`, `skipDelayDuration={300}`), `Switch`.
- **ReactBits (`@react-bits` `-TS-CSS`):** `BlurText` e `SpotlightCard` integrados em `src/components/reactbits/` na Landing Page.

---

## Física de Interação (`emil-design-eng`)
- Curvas customizadas: `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`, `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`.
- Durações de UI abaixo de `300ms` (`120ms`–`220ms`); nunca `transition: all`.
- Resposta tátil `.btn-tactile`: `scale(0.97)` no `:active:not(:disabled)`.
- Entradas de modais/dialogs a partir de `scale(0.96)` (nunca `scale(0)`), orquestradas com `motion/react` sob `<MotionConfig reducedMotion="user">`.
- Animações de hover com transform protegidas por `@media (hover: hover) and (pointer: fine)`.
- Zero animação em ações repetitivas iniciadas por atalho de teclado.

---

## Acessibilidade (WCAG 2.2 AA)
- Indicador de foco visível `:focus-visible` (`2px solid var(--accent-primary)`, `outline-offset: 2px`).
- Suporte explícito a `prefers-reduced-motion: reduce`, `prefers-reduced-transparency: reduce` e `prefers-contrast: more`.
- Navegação completa por teclado (`Tab`, `Esc`, setas em tabs Radix, atalhos operacionais).
