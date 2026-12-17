import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = path.resolve(__dirname, '../../..');

describe('Auditoria Front-End Checklist: Metadados, PWA e Segurança HTTP', () => {
  it('index.html aponta para favicon existente em public/, canonical, description, manifest e JSON-LD válido', () => {
    const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf-8');

    expect(html).toContain('<link rel="icon" href="/favicon.ico" sizes="32x32" />');
    expect(html).toContain('<link rel="icon" type="image/svg+xml" href="/favicon.svg" />');
    expect(html).toContain('<link rel="icon" type="image/png" href="/app-icon.png" />');
    expect(fs.existsSync(path.join(ROOT_DIR, 'public/favicon.ico'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT_DIR, 'public/favicon.svg'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT_DIR, 'public/app-icon.png'))).toBe(true);
    const faviconSvg = fs.readFileSync(path.join(ROOT_DIR, 'public/favicon.svg'), 'utf-8');
    expect(faviconSvg).toContain('#E83715');
    expect(html).toContain('<link rel="canonical" href="https://folium-print.vercel.app/" />');
    expect(html).toContain('<meta name="description"');
    expect(html).toContain('<link rel="manifest" href="/manifest.webmanifest" />');
    expect(html).toContain('property="og:url" content="https://folium-print.vercel.app/"');
    expect(html).toContain('name="twitter:card"');

    const jsonLdMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    expect(jsonLdMatch).not.toBeNull();
    const parsed = JSON.parse(jsonLdMatch![1]);
    expect(parsed['@context']).toBe('https://schema.org');
    expect(parsed['@type']).toBe('SoftwareApplication');
    expect(parsed.url).toBe('https://folium-print.vercel.app/');
  });

  it('public/manifest.webmanifest é JSON válido com ícones existentes', () => {
    const raw = fs.readFileSync(path.join(ROOT_DIR, 'public/manifest.webmanifest'), 'utf-8');
    const manifest = JSON.parse(raw);

    expect(manifest.name).toBe('Folium Print');
    expect(manifest.id).toBe('/');
    expect(manifest.start_url).toBe('/modelos');
    expect(manifest.display).toBe('standalone');
    expect(Array.isArray(manifest.icons)).toBe(true);
    expect(manifest.icons.length).toBeGreaterThan(0);
    expect(manifest.icons[0].src).toBe('/app-icon.png');
  });

  it('public/robots.txt e public/sitemap.xml referenciam a URL de produção', () => {
    const robots = fs.readFileSync(path.join(ROOT_DIR, 'public/robots.txt'), 'utf-8');
    const sitemap = fs.readFileSync(path.join(ROOT_DIR, 'public/sitemap.xml'), 'utf-8');

    expect(robots).toContain('Sitemap: https://folium-print.vercel.app/sitemap.xml');
    expect(sitemap).toContain('<loc>https://folium-print.vercel.app/</loc>');
  });

  it('vercel.json configura headers de segurança incluindo HSTS', () => {
    const raw = fs.readFileSync(path.join(ROOT_DIR, 'vercel.json'), 'utf-8');
    const config = JSON.parse(raw);

    const catchAllRule = config.headers.find((h: { source: string }) => h.source === '/(.*)');
    expect(catchAllRule).toBeDefined();

    const headerKeys = catchAllRule.headers.map((item: { key: string }) => item.key);
    expect(headerKeys).toContain('Strict-Transport-Security');
    expect(headerKeys).toContain('X-Content-Type-Options');
    expect(headerKeys).toContain('X-Frame-Options');
    expect(headerKeys).toContain('Referrer-Policy');
    expect(headerKeys).toContain('Permissions-Policy');
  });
});
