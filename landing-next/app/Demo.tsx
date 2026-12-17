import Image from 'next/image'
import { type ReactNode, useState } from 'react'

export function Demo({
  name,
  rename,
  appUrl,
  children,
}: {
  name: string
  rename: (s: string) => void
  appUrl: string
  children: ReactNode
}) {
  const [wide, setWide] = useState(false)
  const [count, setCount] = useState(3)
  const format = wide ? '100 × 50' : '60 × 40'
  const simulation = new URLSearchParams({
    name: name.trim() || 'Sem título',
    format: wide ? '100x50' : '60x40',
    copies: String(count),
  })
  const createUrl = appUrl.split('#')[0] + '#folium-v1?' + simulation
  const proof = (
    <div className="proof" data-wide={wide}>
      <strong data-long={name.length > 11}>
        {name.trim() || 'Sem título'}
      </strong>
      <div className="barcode" />
      <div className="flex justify-between">
        <span>LOT: 748920</span>
        <span>QT: 01</span>
      </div>
    </div>
  )
  return (
    <>
      <section id="processo">
        <div className="studio-panel">
          <h2>
            Do arquivo
            <br />à etiqueta<b>.</b>
          </h2>
          <div className="studio">
            <div className="workspace">
              <div className="toolrow flex justify-between">
                <span>Prévia</span>
                <output>
                  {count} {count === 1 ? 'etiqueta' : 'etiquetas'} · {format} mm
                </output>
              </div>
              <div className="canvas">
                <div className="sheet">
                  <div className="transfer-window">
                    <div className="transfer-label">{proof}</div>
                  </div>
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
              </div>
            </div>
            <div className="controls">
              <label>
                <small>01</small>Produto
                <input
                  type="text"
                  value={name}
                  maxLength={24}
                  onChange={(e) => rename(e.target.value)}
                />
              </label>
              <label>
                <small>02</small>Formato
                <select
                  value={wide ? 'wide' : 'small'}
                  onChange={(e) => setWide(e.target.value === 'wide')}
                >
                  <option value="small">60 × 40 mm</option>
                  <option value="wide">100 × 50 mm</option>
                </select>
              </label>
              <label>
                <small>03</small>Cópias
                <select
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                >
                  {[1, 2, 3].map((n) => (
                    <option key={n} value={n}>
                      0{n}
                    </option>
                  ))}
                </select>
              </label>
              <a href="#resultado">
                Conferir tiragem <span aria-hidden="true">↓</span>
              </a>
            </div>
          </div>
        </div>
      </section>
      <div id="resultado">
        <div className="result-panel">
          <section className="print-preview">
            <div className="printer">
              <Image
                unoptimized
                src="/printer.webp"
                width={1254}
                height={1254}
                alt="Impressora térmica"
                loading="lazy"
              />
              <div className="slot">
                <div className="feed">
                  {Array.from({ length: count }, (_, i) => (
                    <div className="paper" key={i}>
                      {proof}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="finish">
              <h2>
                Pronta para
                <br />
                imprimir<b>.</b>
              </h2>
              <p>
                {count} {count === 1 ? 'etiqueta' : 'etiquetas'} · {format} mm
              </p>
              <a href={createUrl} className="cta">
                Criar etiqueta <span aria-hidden="true">↗</span>
              </a>
              <small>
                O modelo será salvo neste dispositivo. Revise o lote e o código
                antes de imprimir.
              </small>
            </div>
          </section>
          {children}
        </div>
      </div>
    </>
  )
}
