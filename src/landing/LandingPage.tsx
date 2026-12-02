import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { BarcodeSvg } from '../components/CodeRenderer';
import { useRouter } from '../router/routerUtils';
import './landing.css';

const REPOSITORY_URL = 'https://github.com/verdejodev/Folium-Print';

const KIT_STYLESHEETS = [
  '/landing-kit/system.css',
  '/landing-kit/ui/cards.css',
  '/landing-kit/motion/motion.css',
  '/landing-kit/backgrounds/backgrounds.css',
  '/landing-kit/layout/layout.css',
  '/landing-kit/moments/counter-rolls/moment.css',
];

const KIT_SCRIPTS = [
  '/landing-kit/system.js',
  '/landing-kit/motion/motion.js',
  '/landing-kit/layout/layout.js',
];

export default function LandingPage() {
  const { navigate } = useRouter();
  const [productName, setProductName] = useState('Café em grãos 250g');
  const [barcodeValue, setBarcodeValue] = useState('FP-0240-BR');
  const [labelSize, setLabelSize] = useState<'60x40' | '100x50'>('60x40');
  const heroWindowRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const html = document.documentElement;
    const prevAttrs = {
      type: html.getAttribute('data-type'),
      radius: html.getAttribute('data-radius'),
      buttons: html.getAttribute('data-buttons'),
      motion: html.getAttribute('data-motion'),
    };

    html.setAttribute('data-type', 'software');
    html.setAttribute('data-radius', 'soft');
    html.setAttribute('data-buttons', 'pill');
    html.setAttribute('data-motion', '');
    html.classList.add('fp-landing', 'm-enter', 'mo-js');

    const enterTimer = window.setTimeout(() => html.classList.add('m-enter-done'), 700);
    const safeTimer = window.setTimeout(() => html.classList.add('mo-safe'), 2500);

    const addedLinks = KIT_STYLESHEETS.map((href) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.dataset.foliumLandingAsset = 'true';
      document.head.appendChild(link);
      return link;
    });

    const bgScript = document.createElement('script');
    bgScript.src = '/landing-kit/backgrounds/backgrounds.js';
    bgScript.dataset.foliumLandingAsset = 'true';
    document.head.appendChild(bgScript);

    const addedScripts = KIT_SCRIPTS.map((src) => {
      const script = document.createElement('script');
      script.type = 'module';
      script.src = src;
      script.dataset.foliumLandingAsset = 'true';
      document.head.appendChild(script);
      return script;
    });

    return () => {
      window.clearTimeout(enterTimer);
      window.clearTimeout(safeTimer);
      addedLinks.forEach((el) => el.remove());
      bgScript.remove();
      addedScripts.forEach((el) => el.remove());
      html.classList.remove('fp-landing', 'm-enter', 'm-enter-done', 'mo-js', 'mo-safe');
      Object.entries(prevAttrs).forEach(([key, val]) => {
        if (val === null) html.removeAttribute(`data-${key}`);
        else html.setAttribute(`data-${key}`, val);
      });
    };
  }, []);

  useEffect(() => {
    if (!heroWindowRef.current) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from(heroWindowRef.current, {
        y: 16,
        opacity: 0,
        duration: 0.5,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, heroWindowRef);

    return () => ctx.revert();
  }, []);

  const handleOpenEditor = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    navigate('/editor');
  };

  return (
    <>
      <header className="nav nav--mega">
        <div className="wrap nav__bar">
          <a className="skip-link" href="#top">Pular para o conteúdo</a>

          <a className="nav__logo" href="#top">
            <span className="mark" data-mark="arc" aria-hidden="true" />
            Folium Print
          </a>

          <nav className="nav__links" aria-label="Principal">
            <div className="nav__item">
              <a className="nav__link" href="#editor-vivo">
                Editor
                <svg className="chev" viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
              <div className="nav__menu">
                <div className="wrap grid">
                  <div className="menu-col span-4">
                    <p className="t-label">Composição</p>
                    <a href="#editor-vivo">Prévia em milímetros<span>Escala física em tempo real</span></a>
                    <a href="#recursos">Calibração X e Y<span>Ajuste de avanço por impressora</span></a>
                  </div>
                  <div className="menu-col span-4">
                    <p className="t-label">Impressão</p>
                    <a href="#recursos">Folhas A4 parciais<span>Escolha a etiqueta inicial</span></a>
                    <a href="#perguntas">Processamento local<span>Dados ficam no dispositivo</span></a>
                  </div>
                </div>
              </div>
            </div>
            <div className="nav__item"><a className="nav__link" href="#recursos">Recursos</a></div>
            <div className="nav__item"><a className="nav__link" href="#perguntas">Perguntas</a></div>
          </nav>

          <div className="nav__actions">
            <a className="nav__link" href={REPOSITORY_URL} target="_blank" rel="noreferrer">Código</a>
            <a className="btn btn--primary" href="/editor" onClick={handleOpenEditor}>Abrir editor</a>
          </div>

          <button className="nav__toggle" type="button" aria-expanded="false" aria-label="Menu">
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path d="M2 5h14M2 13h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </header>

      <main id="top" tabIndex={-1}>
        <section className="hero hero--centred" data-enter aria-labelledby="hero-h">
          <div className="wrap">
            <div className="hero-text">
              <div className="hero__c">
                <h1 id="hero-h">Editor de etiquetas em milímetros</h1>
                <p className="hero__lead">
                  Crie etiquetas com Code 128, EAN-13 e QR Code no dispositivo, calibradas para impressoras térmicas ou folhas A4.
                </p>
                <div className="btn-row">
                  <a className="btn btn--primary" href="/editor" onClick={handleOpenEditor}>Abrir editor</a>
                  <a className="btn btn--secondary" href="#editor-vivo">Testar prévia</a>
                </div>
              </div>

              <div
                className="hero__window"
                role="img"
                aria-label="Janela do estúdio Folium Print mostrando biblioteca de modelos, etiqueta em milímetros e calibração X e Y"
              >
                <div ref={heroWindowRef} className="ly-piece d-win d-win--studio" aria-hidden="true">
                  <div className="d-win__bar">
                    <span className="d-win__dots"><i /><i /><i /></span>
                    <span>Folium Print · Café em grãos 250g</span>
                    <span className="d-win__sp" />
                    <span className="d-win__dim">60 × 40 mm</span>
                  </div>
                  <div className="d-win__body">
                    <ul className="d-side">
                      <li className="d-side__item is-on"><span>Produto 60×40</span><small>Térmica</small></li>
                      <li className="d-side__item"><span>Envio 100×150</span><small>Bobina</small></li>
                      <li className="d-side__item"><span>Grade A4 5×2</span><small>Folha</small></li>
                      <li className="d-side__item"><span>Patrimônio</span><small>QR</small></li>
                    </ul>

                    <div className="d-canvas">
                      <div className="d-label-sheet">
                        <div className="d-label-sheet__guides" />
                        <div className="d-label-sheet__top">
                          <span>LOTE 04</span>
                          <span>60 × 40 mm</span>
                        </div>
                        <strong>Café em grãos 250g</strong>
                        <BarcodeSvg value="FP-0240-BR" width={1.45} height={32} fontSize={9} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="editor-vivo" aria-labelledby="live-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="live-h">
                Prévia da etiqueta no navegador. <span className="muted">Teste os dados na escala antes de abrir o editor.</span>
              </h2>
            </div>

            <div className="app-frame fp-live-frame">
              <div className="fp-live-body">
                <div className="fp-live-controls">
                  <label htmlFor="fp-demo-product">Nome do produto</label>
                  <input
                    id="fp-demo-product"
                    type="text"
                    value={productName}
                    maxLength={32}
                    onChange={(e) => setProductName(e.target.value)}
                  />
                  <label htmlFor="fp-demo-code">Código de barras</label>
                  <input
                    id="fp-demo-code"
                    type="text"
                    value={barcodeValue}
                    maxLength={18}
                    onChange={(e) => setBarcodeValue(e.target.value)}
                  />
                  <label htmlFor="fp-demo-size">Formato da etiqueta</label>
                  <select
                    id="fp-demo-size"
                    value={labelSize}
                    onChange={(e) => setLabelSize(e.target.value as '60x40' | '100x50')}
                  >
                    <option value="60x40">Térmica 60 × 40 mm</option>
                    <option value="100x50">Térmica 100 × 50 mm</option>
                  </select>
                  <div className="fp-live-meta">
                    <span>Code 128</span>
                    <span>Escala 1:1 mm</span>
                  </div>
                </div>

                <div className="fp-live-canvas">
                  <div className={`fp-label-paper${labelSize === '100x50' ? ' fp-label-paper--wide' : ''}`}>
                    <div className="fp-label-paper__head">
                      <span>PRODUTO</span>
                      <span>{labelSize === '60x40' ? '60 × 40 mm' : '100 × 50 mm'}</span>
                    </div>
                    <strong>{productName.trim() || 'Etiqueta sem título'}</strong>
                    <div role="img" aria-label={`Código de barras ${barcodeValue || 'FP-0240-BR'}`}>
                      <BarcodeSvg value={barcodeValue.trim() || 'FP-0240-BR'} width={1.6} height={38} fontSize={10} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section g2" id="recursos" aria-labelledby="features-h">
          <div className="wrap">
            <div className="group">
              <div className="section-head">
                <h2 id="features-h">
                  Controle físico do papel ao corte. <span className="muted">Feito para impressoras térmicas e folhas A4.</span>
                </h2>
              </div>
              <div className="grid">
                <article className="card card--row card--open span-6">
                  <h3>Calibre o avanço em milímetros</h3>
                  <p>Compense desvios mecânicos nos eixos X e Y por modelo sem refazer o layout.</p>
                  <div className="panel" role="img" aria-label="Ajuste de calibração com deslocamento horizontal +0.5 mm e vertical -0.3 mm">
                    <div className="fp-mini-card" aria-hidden="true">
                      <div className="fp-note-line"><span>Deslocamento horizontal</span><b>+0.5 mm</b></div>
                      <div className="fp-note-line"><span>Deslocamento vertical</span><b>-0.3 mm</b></div>
                      <div className="fp-note-line"><span>Salvo por impressora</span><b>Local</b></div>
                    </div>
                  </div>
                </article>

                <article className="card card--row card--open span-6">
                  <h3>Aproveite folhas A4 parciais</h3>
                  <p>Escolha em qual célula iniciar a impressão para não perder etiquetas restantes.</p>
                  <div className="panel" role="img" aria-label="Grade A4 mostrando três posições usadas e cinco etiquetas livres">
                    <div className="fp-mini-card" aria-hidden="true">
                      <div className="fp-mini-grid">
                        <span className="is-used" />
                        <span className="is-used" />
                        <span className="is-used" />
                        <span className="is-active" />
                        <span className="is-active" />
                        <span className="is-active" />
                        <span className="is-active" />
                        <span className="is-active" />
                      </div>
                    </div>
                  </div>
                </article>
              </div>
            </div>

            <div className="group">
              <div className="grid">
                <article className="card card--row card--open span-6">
                  <h3>Códigos de barras e QR Code locais</h3>
                  <p>Gere Code 128, EAN-13 e QR Code em vetor no próprio dispositivo.</p>
                  <div className="panel" role="img" aria-label="Código de barras vetorial 789123456789 gerado localmente">
                    <div className="fp-mini-card" aria-hidden="true">
                      <BarcodeSvg value="789123456789" width={1.35} height={34} fontSize={10} />
                    </div>
                  </div>
                </article>

                <article className="card card--row card--open span-6">
                  <h3>Modelos e logotipos salvos no dispositivo</h3>
                  <p>Modelos e logotipos SVG ficam salvos no armazenamento local do navegador ou aplicativo.</p>
                  <div className="panel" role="img" aria-label="Fluxo local: formulário, motor em milímetros e impressão">
                    <div className="fp-local-flow" aria-hidden="true">
                      <span>Formulário</span><span>→</span>
                      <span>Motor mm</span><span>→</span>
                      <span>Impressão</span>
                    </div>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </section>

        <section
          className="section ground-inverse"
          id="fluxo"
          data-moment="counter-rolls"
          aria-labelledby="moment-h"
        >
          <div className="wrap">
            <h2 id="moment-h">Composição e impressão locais</h2>
            <p className="t-lead">Sem conta, sem assinatura e sem dependência de servidor para imprimir.</p>
            <div className="fp-proof-row">
              <div className="fp-proof-item">
                <strong data-roll>0.1 mm</strong>
                <b>Calibração física X e Y</b>
                <span>Compense desvios de tração em impressoras térmicas e folhas A4 sem alterar o gabarito.</span>
              </div>
              <div className="fp-proof-item">
                <strong data-roll>5</strong>
                <b>Padrões vetoriais locais</b>
                <span>Gere Code 128, EAN-13, EAN-8, Code 39 e QR Code em SVG nítido no próprio dispositivo.</span>
              </div>
              <div className="fp-proof-item">
                <strong data-roll>100%</strong>
                <b>Privacidade e autonomia</b>
                <span>Modelos .folium, JSON e logotipos ficam salvos localmente sem exigir conta ou nuvem.</span>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="perguntas" aria-labelledby="faq-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="faq-h">Perguntas sobre etiquetas e impressão</h2>
            </div>
            <div className="grid">
              <div className="span-5">
                <div className="fp-faq-card" role="img" aria-label="Resumo técnico de formatos de arquivo e calibração do Folium Print">
                  <span className="fp-faq-card__title">Formatos suportados no editor</span>
                  <div className="fp-note-line"><span>Modelos</span><b>.folium / JSON</b></div>
                  <div className="fp-note-line"><span>Vetores</span><b>SVG sanitizado</b></div>
                  <div className="fp-note-line"><span>Saída web</span><b>HTML autônomo</b></div>
                  <div className="fp-note-line"><span>Códigos</span><b>Code 128 · EAN-13 · QR</b></div>
                  <div className="fp-note-line"><span>Passo X / Y</span><b>0.5 mm</b></div>
                </div>
              </div>
              <div className="faq span-7">
                <div className="faq__item">
                  <h3>Quais impressoras funcionam com o Folium Print?</h3>
                  <p>Use o diálogo de impressão do sistema para selecionar uma impressora térmica ou A4 instalada e configurar o tamanho do papel.</p>
                </div>
                <div className="faq__item">
                  <h3>Os modelos e dados das etiquetas saem do computador?</h3>
                  <p>Não. Todo o cálculo em milímetros, geração de códigos de barras e armazenamento local acontece no próprio dispositivo.</p>
                </div>
                <div className="faq__item">
                  <h3>Como importar e exportar modelos de etiqueta?</h3>
                  <p>Importe modelos .folium e JSON, aproveite um SVG como fundo ou extraia texto de um HTML. Exporte modelos como .folium ou JSON, ou baixe um HTML autônomo para imprimir.</p>
                </div>
                <div className="faq__item">
                  <h3>O editor funciona no desktop além do navegador?</h3>
                  <p>Sim. O mesmo código roda no navegador e como aplicativo nativo via Tauri para Linux, Windows e macOS.</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="closing">
        <div className="wrap">
          <div className="closing__cta close--type">
            <h2 id="close-h">Abra o editor de etiquetas agora</h2>
            <p className="t-lead">Crie ou importe seu primeiro modelo em milímetros direto no navegador.</p>
            <a className="btn btn--primary" href="/editor" onClick={handleOpenEditor}>Abrir editor</a>
          </div>

          <div className="closing__links">
            <div className="grid">
              <div className="span-4 stack-4">
                <a className="nav__logo" href="#top">
                  <span className="mark" data-mark="arc" aria-hidden="true" />
                  Folium Print
                </a>
                <p className="footer__lede">Composição vetorial e impressão calibrada em milímetros.</p>
              </div>
              <div className="span-2 footer__col">
                <h3>Produto</h3>
                <ul>
                  <li><a href="#editor-vivo">Prévia ao vivo</a></li>
                  <li><a href="#recursos">Recursos</a></li>
                </ul>
              </div>
              <div className="span-2 footer__col">
                <h3>Fluxo</h3>
                <ul>
                  <li><a href="#fluxo">Execução local</a></li>
                  <li><a href="#perguntas">Perguntas</a></li>
                </ul>
              </div>
              <div className="span-2 footer__col">
                <h3>Aplicativo</h3>
                <ul>
                  <li><a href="/modelos" onClick={(e) => { e.preventDefault(); navigate('/modelos'); }}>Meus modelos</a></li>
                  <li><a href="/editor" onClick={handleOpenEditor}>Abrir editor</a></li>
                </ul>
              </div>
              <div className="span-2 footer__col">
                <h3>Projeto</h3>
                <ul>
                  <li><a href={REPOSITORY_URL} target="_blank" rel="noreferrer">Código-fonte</a></li>
                  <li><a href={`${REPOSITORY_URL}/blob/main/LICENSE`} target="_blank" rel="noreferrer">Licença AGPL v3</a></li>
                </ul>
              </div>
            </div>
            <div className="footer__legal">
              <span>&copy; 2026 Folium Print</span>
              <span />
              <span>Software livre sob licença AGPL v3</span>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
