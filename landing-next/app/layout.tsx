import '@fontsource-variable/inter-tight/wght.css'
import './globals.css'
import './studio.css'
import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'

const softwareApplicationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Folium Print',
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Web, Windows, macOS, Linux',
  inLanguage: 'pt-BR',
  url: 'https://folium-print.vercel.app/',
  description:
    'Editor e sistema local de composição e impressão precisa de etiquetas térmicas e folhas A4 em milímetros, com códigos de barras, QR Code e calibração.',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'BRL',
  },
}

export const metadata: Metadata = {
  metadataBase: new URL('https://folium-print.vercel.app'),
  title: 'Folium Print — Do arquivo à etiqueta',
  description:
    'Crie e imprima etiquetas térmicas e folhas A4 com precisão milimétrica no seu dispositivo.',
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
  },
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/app-icon.png', type: 'image/png' },
    ],
    apple: '/app-icon.png',
  },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    url: 'https://folium-print.vercel.app/',
    siteName: 'Folium Print',
    title: 'Folium Print — Do arquivo à etiqueta',
    description:
      'Crie e imprima etiquetas térmicas e folhas A4 com precisão milimétrica no seu dispositivo.',
    images: [
      {
        url: '/landing-share.jpg',
        width: 1440,
        height: 900,
        alt: 'Folium Print: editor de etiquetas em milímetros com prévia ao vivo.',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Folium Print — Do arquivo à etiqueta',
    description:
      'Crie e imprima etiquetas térmicas e folhas A4 com precisão milimétrica no seu dispositivo.',
    images: ['/landing-share.jpg'],
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fae8d3' },
    { media: '(prefers-color-scheme: dark)', color: '#171614' },
  ],
}

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
          try {
            const saved = localStorage.getItem('folium-landing-theme')
            if (saved === 'dark' || saved === 'light') document.documentElement.dataset.theme = saved
          } catch {}
        `,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(softwareApplicationJsonLd),
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  )
}
