import { CustomTemplateDefinition, Template, TemplateField } from '../types/template';
import { sanitizeSvg } from './sanitizeSvg';
import { sanitizeTemplateDefinition } from './sanitization';
import { parseTemplateDefinition } from './templateValidation';
import { triggerBlobDownload } from '../infrastructure/web/webFileAdapter';

export type ExportFormat = 'folium' | 'json' | 'html';

export type ImportResult =
  | { success: true; data: Omit<CustomTemplateDefinition, 'id'> }
  | { success: false; error: string };

/**
 * Sanitiza o nome do arquivo para evitar caracteres ilegais no sistema operacional.
 */
const getCleanFilename = (name: string, extension: string): string => {
  const base = name.trim().toLowerCase().replace(/[^a-z0-9_-]/gi, '-').replace(/-+/g, '-');
  return `${base || 'modelo'}.${extension}`;
};

/**
 * Exporta a definição de um modelo como arquivo (.folium, .json ou .html).
 */
export const exportTemplateAsFile = async (
  template: CustomTemplateDefinition | Template,
  format: ExportFormat,
  options?: { sanitizePii?: boolean }
): Promise<void> => {
  const definition: CustomTemplateDefinition = { ...template };
  if ('render' in definition) delete definition.render;
  const targetTemplate = options?.sanitizePii
    ? sanitizeTemplateDefinition(definition).sanitized
    : definition;

  if (format === 'html') {
    const printable = 'render' in template && !options?.sanitizePii ? template : targetTemplate;
    const { generatePrintableHtml } = await import('../features/printing/standalonePrint');
    const html = generatePrintableHtml(printable);
    triggerBlobDownload(html, getCleanFilename(targetTemplate.name, format), 'text/html');
  } else {
    const json = JSON.stringify(targetTemplate, null, 2);
    triggerBlobDownload(json, getCleanFilename(targetTemplate.name, format), 'application/json');
  }
};

/**
 * Importa um arquivo local (.folium, .json, .svg, .html) e o converte para CustomTemplateDefinition.
 */
export const importTemplateFromFile = async (file: File): Promise<ImportResult> => {
  const fileName = file.name.toLowerCase();
  try {
    const rawText = await file.text();
    if (fileName.endsWith('.folium') || fileName.endsWith('.json')) {
      const { id: _id, ...data } = parseTemplateDefinition(JSON.parse(rawText), {
        importName: file.name.replace(/\.[^/.]+$/, ''),
      });
      return { success: true, data };
    }

    // 2. Arquivo vetorial .svg
    if (fileName.endsWith('.svg')) {
      const sanitized = sanitizeSvg(rawText);
      const parser = new DOMParser();
      const doc = parser.parseFromString(sanitized, 'image/svg+xml');
      const svgEl = doc.querySelector('svg');

      if (!svgEl) {
        return { success: false, error: 'Não foi possível encontrar a tag <svg> no arquivo selecionado.' };
      }

      let detectedWidth = 100;
      let detectedHeight = 50;

      // Tenta extrair largura e altura do viewBox ou atributos
      const viewBox = svgEl.getAttribute('viewBox');
      if (viewBox) {
        const parts = viewBox.trim().split(/[\s,]+/).map(Number);
        if (parts.length === 4 && parts.every(Number.isFinite) && parts[2] > 0 && parts[3] > 0) {
          detectedWidth = Math.max(1, Math.round(parts[2]));
          detectedHeight = Math.max(1, Math.round(parts[3]));
        }
      } else {
        const wAttr = parseFloat(svgEl.getAttribute('width') || '');
        const hAttr = parseFloat(svgEl.getAttribute('height') || '');
        if (Number.isFinite(wAttr) && Number.isFinite(hAttr) && wAttr > 0 && hAttr > 0) {
          detectedWidth = Math.max(1, Math.round(wAttr));
          detectedHeight = Math.max(1, Math.round(hAttr));
        }
      }

      // Normaliza proporções caso sejam valores em pixels elevados
      if (detectedWidth > 300) {
        const ratio = detectedHeight / detectedWidth;
        detectedWidth = 100;
        detectedHeight = Math.max(1, Math.round(100 * ratio));
      }

      const cleanTitle = file.name
        .replace(/\.svg$/i, '')
        .replace(/[-_]/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

      const svgTemplate: Omit<CustomTemplateDefinition, 'id'> = {
        name: cleanTitle,
        category: 'thermal',
        description: `Modelo gerado a partir do vetor SVG ${file.name}`,
        dimensions: {
          widthMm: detectedWidth,
          heightMm: detectedHeight,
          orientation: detectedWidth >= detectedHeight ? 'landscape' : 'portrait',
        },
        backgroundSvg: sanitized,
        fields: [
          {
            key: 'campo_principal',
            label: 'Texto Principal',
            type: 'text',
            required: true,
            defaultValue: cleanTitle,
            xMm: 5,
            yMm: 5,
            widthMm: Math.max(20, detectedWidth - 10),
            heightMm: 8,
            fontSizePt: 10,
            fontWeight: 'bold',
          },
        ],
      };

      return { success: true, data: svgTemplate };
    }

    // 3. Arquivo de layout .html ou .htm
    if (fileName.endsWith('.html') || fileName.endsWith('.htm')) {
      const fragment = document.createElement('template');
      fragment.innerHTML = rawText;
      fragment.content.querySelectorAll('script, style, template, noscript, head, title, [hidden]').forEach((item) => item.remove());

      // Procura por nós de texto relevantes para criar campos
      const textNodes: string[] = [];
      const walker = document.createTreeWalker(fragment.content, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        const text = node.textContent?.trim();
        if (text && text.length > 1 && !text.includes('{') && !text.includes('}')) {
          textNodes.push(text);
        }
      }

      const cleanTitle = file.name
        .replace(/\.html?$/i, '')
        .replace(/[-_]/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

      const fields: TemplateField[] = textNodes.slice(0, 6).map((text, idx) => ({
        key: `campo_${idx + 1}`,
        label: text.slice(0, 20),
        type: 'text',
        required: true,
        defaultValue: text,
        xMm: 5,
        yMm: 6 + idx * 9,
        widthMm: 90,
        heightMm: 7,
        fontSizePt: idx === 0 ? 11 : 9,
        fontWeight: idx === 0 ? 'bold' : 'normal',
      }));

      const htmlTemplate: Omit<CustomTemplateDefinition, 'id'> = {
        name: cleanTitle,
        category: 'thermal',
        description: `Modelo extraído de documento HTML ${file.name}`,
        dimensions: {
          widthMm: 100,
          heightMm: Math.max(50, fields.length * 10 + 15),
          orientation: 'landscape',
        },
        fields: fields.length > 0 ? fields : [
          {
            key: 'conteudo',
            label: 'Conteúdo',
            type: 'text',
            required: true,
            defaultValue: 'Conteúdo do HTML',
            xMm: 5,
            yMm: 5,
            widthMm: 90,
            heightMm: 8,
            fontSizePt: 10,
          },
        ],
      };

      return { success: true, data: htmlTemplate };
    }

    return {
      success: false,
      error: 'Formato de arquivo não suportado. Por favor, utilize arquivos .folium, .json, .svg ou .html.',
    };
  } catch (err) {
    return {
      success: false,
      error: `Erro ao processar o arquivo: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
};
