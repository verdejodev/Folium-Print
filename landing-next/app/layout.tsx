import '@fontsource-variable/inter-tight/wght.css'
import './globals.css'
import './studio.css'
import type { ReactNode } from 'react'

export const metadata = {
  title: 'Folium Print — Do arquivo à etiqueta',
  description:
    'Crie e imprima etiquetas térmicas e folhas A4 com precisão milimétrica no seu dispositivo.',
}

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  )
}
