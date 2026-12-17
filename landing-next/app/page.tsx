'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import { mountSequence } from './sequence'
import { Demo } from './Demo'
import Image from 'next/image'

const appUrl =
  process.env.NEXT_PUBLIC_FOLIUM_URL ||
  (process.env.NODE_ENV === 'development'
    ? 'http://localhost:5173/modelos'
    : '/modelos')

const models = [
  ['Envios', 'Expresso 03', 0],
  ['Estoque', 'FP–0240', 4],
  ['Produtos', 'Lote 08', 5],
  ['Cafés', 'Serra', 1],
  ['Eventos', 'Acesso 01', 3],
  ['Catálogos', 'PDT–0041', 2],
] as const
const photo = (i: number) => ({
  backgroundPosition: (i % 3) * 50 + '% ' + Math.floor(i / 3) * 100 + '%',
})
function Logo() {
  return (
    <a className="brand" href="#inicio">
      <Image
        src="/folium.svg"
        alt="Folium Print"
        width={116}
        height={42}
        priority
      />
    </a>
  )
}

function ThemeToggle() {
  const [dark, setDark] = useState(false)
  useLayoutEffect(() => {
    const system = window.matchMedia('(prefers-color-scheme: dark)')
    const sync = () =>
      setDark(
        document.documentElement.dataset.theme
          ? document.documentElement.dataset.theme === 'dark'
          : system.matches,
      )
    sync()
    system.addEventListener('change', sync)
    return () => system.removeEventListener('change', sync)
  }, [])

  function toggle() {
    const theme = dark ? 'light' : 'dark'
    document.documentElement.dataset.theme = theme
    setDark(!dark)
    try {
      localStorage.setItem('folium-landing-theme', theme)
    } catch {
      // The selected theme still works when browser storage is disabled.
    }
  }

  return (
    <button
      type="button"
      className="theme-switch"
      aria-label="Modo escuro"
      aria-pressed={dark}
      title={dark ? 'Ativar modo claro' : 'Ativar modo escuro'}
      onClick={toggle}
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path className="moon" d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z" />
        <g className="sun">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4L19 5" />
        </g>
      </svg>
    </button>
  )
}

export default function Home() {
  const root = useRef<HTMLElement>(null)
  const jump = useRef<((index: number) => void) | null>(null)
  const [active, setActive] = useState(0)
  const [name, rename] = useState<string>(models[1][1])
  const [still, setStill] = useState(false)
  function choose(i: number) {
    if (jump.current) jump.current(i)
    else setActive(i)
    rename(models[i][1])
  }
  function explore(index: number) {
    choose(index)
    if (!jump.current) document.getElementById('categorias')?.scrollIntoView()
    root.current
      ?.querySelectorAll<HTMLButtonElement>('.choices button')
      [index]?.focus({ preventScroll: true })
  }
  useLayoutEffect(() => {
    if (!still) return mountSequence(root.current!, setActive, jump)
  }, [still])

  useLayoutEffect(() => {
    // Hydration adds the scroll tracks after the browser resolves a deep link.
    const hash = window.location.hash
    const target = document.getElementById(hash.slice(1))
    if (!target) return
    const frame = requestAnimationFrame(() => {
      if (window.location.hash === hash)
        target.scrollIntoView({ block: 'start' })
    })
    return () => cancelAnimationFrame(frame)
  }, [])
  return (
    <main ref={root} id="inicio">
      <a className="skip" href="#processo">
        Pular para o simulador
      </a>
      <div className="opening">
        <div className="opening-stage">
          <section className="intro">
            <header className="flex justify-between items-center">
              <Logo />
              <nav aria-label="Principal" className="flex">
                <a href="#galeria">Galeria</a>
                <a href="#categorias">Modelos</a>
                <a href="#processo">Como funciona</a>
              </nav>
              <div className="header-actions flex items-center">
                <ThemeToggle />
                <a className="cta" href={appUrl}>
                  Abrir app <span aria-hidden="true">↗</span>
                </a>
              </div>
            </header>
            <h1 className="flex justify-between">
              <span>
                Você
                <br />
                cria<b>.</b>
              </span>
              <span>
                O Folium
                <br />
                imprime<b>.</b>
              </span>
            </h1>
            <div className="hero-scene">
              <div className="hero-art">
                <Image
                  className="hero-photo"
                  priority
                  unoptimized
                  src="/roll.webp"
                  width={1774}
                  height={887}
                  alt="Bobina térmica entre etiquetas de estoque, envio e café"
                />
                {[1, 0, 3].map((index) => (
                  <button
                    type="button"
                    key={index}
                    className="hero-pin"
                    aria-label={'Explorar modelo de ' + models[index][0]}
                    onClick={() => explore(index)}
                  >
                    <span aria-hidden="true">+</span>
                    <span>{models[index][0]} ↗</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="caption flex justify-between items-end">
              <p>
                Etiquetas sob medida<b>.</b>
                <br />
                Da tela ao papel<b>.</b>
              </p>
              <a href="#galeria">
                Explorar modelos <span aria-hidden="true">↓</span>
              </a>
            </div>
          </section>
          <section className="gallery" aria-label="Galeria de etiquetas">
            <div className="strip">
              {[0, 1, 3, 4, 5, 2].map((i) => (
                <a
                  key={i}
                  href="#categorias"
                  aria-label={'Ver modelo de ' + models[i][0]}
                  onClick={(event) => {
                    if (jump.current) {
                      event.preventDefault()
                      event.stopPropagation()
                    }
                    choose(i)
                  }}
                >
                  <span className="stock" style={photo(models[i][2])} />
                </a>
              ))}
            </div>
          </section>
        </div>
        <div id="galeria" aria-hidden="true" />
      </div>
      <section id="categorias" aria-label="Modelos de etiquetas">
        <div className="model-stage">
          <div className="choices">
            <span
              className="model-arrow"
              aria-hidden="true"
              style={{ transform: 'translateY(' + active * 100 + '%)' }}
            >
              →
            </span>
            {models.map(([label], i) => (
              <button
                type="button"
                key={label}
                aria-pressed={i === active}
                onClick={() => choose(i)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="sample">
            <div className="model-track">
              {models.map(([label, , i], k) => (
                <div
                  key={label}
                  role="img"
                  aria-label={'Etiqueta de ' + label}
                  aria-hidden={active !== k}
                  className="model-slide"
                >
                  <span className="stock" style={photo(i)} />
                </div>
              ))}
            </div>
            <a
              className="cta"
              href="#processo"
              onClick={() => rename(models[active][1])}
            >
              Personalizar <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>
        <div className="model-transfer" aria-hidden="true">
          <span className="stock" style={photo(models[models.length - 1][2])} />
        </div>
      </section>
      <Demo name={name} rename={rename} appUrl={appUrl}>
        <footer className="flex items-center justify-between">
          <Logo />
          <hr />
          <button
            type="button"
            className="toggle"
            aria-pressed={still}
            onClick={() => setStill(!still)}
          >
            {still ? 'Ativar movimento' : 'Reduzir movimento'}
          </button>
          <a href="#inicio">
            Voltar ao início <span aria-hidden="true">↑</span>
          </a>
        </footer>
      </Demo>
    </main>
  )
}
