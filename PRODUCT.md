# Folium Print

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

O público prioritário são pequenos negócios que criam e imprimem etiquetas para identificar produtos, organizar estoque e preparar envios.

## Product Purpose

Compor e imprimir etiquetas com controle sobre a posição e o tamanho físicos do conteúdo. O trabalho termina quando o conteúdo impresso se alinha à etiqueta ou à folha, considerando as dimensões do material e o desvio da impressora.

## Positioning

O Folium Print reúne composição vetorial em milímetros, pré-visualização sincronizada e calibração nos eixos X e Y. A composição, a geração de códigos e o armazenamento dos modelos acontecem no dispositivo, sem exigir conta ou serviço de impressão em nuvem.

## Operating Context

- O editor roda no navegador e compartilha a interface com o aplicativo desktop via Tauri para Linux, Windows e macOS. No navegador, a página inicial apresenta o produto. No desktop e no PWA instalado, a entrada leva diretamente ao catálogo de modelos.
- O usuário escolhe, cria ou importa um modelo, preenche os campos, confere a prévia, ajusta a mídia e imprime pelo navegador ou pelo sistema operacional.
- Em folhas A4 com etiquetas pré-cortadas, a posição inicial permite aproveitar as etiquetas restantes. Na impressão térmica, o fluxo contempla bobinas contínuas ou destacáveis e opções de corte.
- No diálogo de impressão, a escala de 100% (Tamanho Real) preserva as medidas. A calibração compensa desvios físicos de alimentação no eixo horizontal e vertical.

## Capabilities and Constraints

- Editor visual de modelos com posicionamento de campos, medidas em milímetros, margens, sangria e elementos SVG.
- Geração local de Code 128, EAN-13, EAN-8, Code 39 e QR Code.
- Persistência local de modelos personalizados e ajustes de calibração. Exportação de modelos em `.folium`, JSON e HTML autônomo.
- A composição e a geração de códigos não exigem rede. A versão web em produção usa Vercel Analytics para métricas de acesso. Os dados preenchidos em etiquetas e modelos permanecem no dispositivo.
- Arquivos importados e conteúdo SVG devem ser tratados como entradas não confiáveis e sanitizados.

## Brand Commitments

- O nome do produto é Folium Print e a interface atual usa português do Brasil.
- O projeto é licenciado sob a GNU AGPL v3.

## Evidence on Hand

- `README.md` documenta as mídias compatíveis e o procedimento de calibração.
- `src/landing/LandingPage.tsx` apresenta exemplos de uso e o fluxo de impressão.
- `Blue Folder.ico` é o ícone usado no README. `src-tauri/icons/` reúne os ícones do aplicativo desktop.

## Product Principles

- Manter a correspondência entre a prévia e a saída física, com medidas em milímetros ao longo do fluxo.
- Dar ao usuário controle sobre os ajustes de escala, alinhamento e uso de folhas parcialmente utilizadas.
- Manter a composição, os códigos e os dados de impressão sob controle local.
- Preservar os fluxos de composição e impressão no navegador e no desktop.

## Accessibility & Inclusion

Preservar navegação por teclado, foco visível, semântica acessível e respeito à preferência por movimento reduzido. O README registra WCAG 2.2 AA como referência do projeto.
