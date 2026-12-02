import { describe, it, expect } from 'vitest';
import { generatePrintableHtml } from '../templateFileIO';
import { CustomTemplateDefinition } from '../../types/template';

describe('generatePrintableHtml', () => {
  it('escapes HTML in template name and field contents and sanitizes backgroundSvg', () => {
    const maliciousTemplate: CustomTemplateDefinition = {
      id: 'tmpl-xss',
      name: '</title><script>alert("name")</script>',
      category: 'thermal',
      description: 'Test',
      dimensions: { widthMm: 100, heightMm: 50, orientation: 'landscape' },
      backgroundSvg:
        '<svg viewBox="0 0 100 50"><script>alert("svg")</script><rect width="100" height="50" onload="alert(1)" /></svg>',
      fields: [
        {
          key: 'campo1',
          label: '<b>Label</b>',
          type: 'text',
          required: true,
          defaultValue: '<img src=x onerror=alert("field")>',
          textAlign: 'left',
        },
      ],
    };

    const html = generatePrintableHtml(maliciousTemplate);
    expect(html).not.toContain('<script>alert("name")</script>');
    expect(html).not.toContain('<script>alert("svg")</script>');
    expect(html).not.toContain('<img src=x onerror=alert("field")>');
    expect(html).not.toContain('onload="alert(1)"');
    expect(html).toContain('&lt;script&gt;alert(&quot;name&quot;)&lt;/script&gt;');
    expect(html).toContain('&lt;img src=x onerror=alert(&quot;field&quot;)&gt;');
  });
});
