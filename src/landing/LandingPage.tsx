import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, Layers, ScanBarcode, SlidersHorizontal } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { BarcodeSvg } from '../components/CodeRenderer';
import { useRouter } from '../router/routerUtils';
import 'lenis/dist/lenis.css';
import './landing.css';

const REPOSITORY_URL = 'https://github.com/verdejodev/Folium-Print';
const SAMPLE_CODE = 'FP-0240-BR';

const formats = {
  '60x40': { label: '60 × 40 mm', width: 60, height: 40 },
  '100x50': { label: '100 × 50 mm', width: 100, height: 50 },
};

const features = [
  {
    Icon: SlidersHorizontal,
    title: 'Acerte o alinhamento',
    description: 'Ajuste o deslocamento nos eixos X e Y para compensar desvios da impressora sem mexer no modelo.',
  },
  {
    Icon: Layers,
    title: 'Aproveite a folha até o fim',
    description: 'Escolha a primeira posição livre ao imprimir em folhas A4 ou monte etiquetas para bobinas térmicas.',
  },
  {
    Icon: ScanBarcode,
    title: 'Gere códigos no dispositivo',
    description: 'Use Code 128, EAN-13, EAN-8, Code 39 e QR Code vetoriais nas suas etiquetas.',
  },
];

const questions = [
  {
    question: 'Quais impressoras posso usar?',
    answer: 'Use uma impressora térmica ou A4 instalada no sistema. No diálogo de impressão, selecione o tamanho do papel e mantenha a escala em 100%.',
  },
  {
    question: 'Onde ficam meus modelos e dados?',
    answer: 'O Folium Print guarda modelos e logotipos no dispositivo. A composição e a geração dos códigos também acontecem localmente.',
  },
  {
    question: 'Quais formatos posso importar e exportar?',
    answer: 'Importe e exporte modelos .folium e JSON. Você também pode usar um SVG como fundo, extrair texto de um HTML ou baixar um HTML autônomo para imprimir.',
  },
  {
    question: 'Posso usar o editor fora do navegador?',
    answer: 'Sim. O Folium Print também roda como aplicativo desktop para Linux, Windows e macOS.',
  },
];

gsap.registerPlugin(ScrollTrigger);

function useLandingMotion() {
  const scene = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = scene.current;
    if (!stage) return;

    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const lenis = new Lenis({ autoRaf: true, stopInertiaOnNavigate: true });
      const unsubscribe = lenis.on('scroll', ScrollTrigger.update);

      gsap.timeline({
        scrollTrigger: {
          trigger: stage,
          start: 'top 55%',
          end: 'bottom 5%',
          scrub: true,
        },
      })
        .to('.fp-scene__back', { '--fp-card-x': '-96%', '--fp-card-y': '-73%', '--fp-card-angle': '-24deg', ease: 'none' }, 0)
        .to('.fp-scene__middle', { '--fp-card-x': '-6%', '--fp-card-y': '-24%', '--fp-card-angle': '22deg', ease: 'none' }, 0)
        .to('.fp-scene__front', { '--fp-card-y': '-63%', '--fp-card-angle': '-2deg', ease: 'none' }, 0)
        .to('.fp-scene__shade', { opacity: 0.8, ease: 'power2.in' }, 0);

      return () => {
        unsubscribe();
        lenis.destroy();
      };
    }, stage);

    return () => media.revert();
  }, []);

  return scene;
}

function Brand() {
  return (
    <a className="fp-brand" href="#top">
      <span className="fp-brand__mark" aria-hidden="true"><i /><i /><i /></span>
      Folium Print
    </a>
  );
}

function LabelScene() {
  const scene = useLandingMotion();

  return (
    <figure className="fp-scene" aria-label="Etiqueta de café em camadas com marcas de corte e código de barras">
      <div className="fp-scene__stage" ref={scene} aria-hidden="true">
        <div className="fp-scene__cross fp-scene__cross--left" />
        <div className="fp-scene__cross fp-scene__cross--right" />
        <div className="fp-scene__back">
          <span>Folium Print</span>
          <span>100 × 50 mm</span>
        </div>
        <div className="fp-scene__middle">
          <span>03 / 04</span>
          <span>Bobina térmica</span>
        </div>
        <div className="fp-scene__front">
          <div className="fp-scene__label-head"><span>LOTE 0240</span><span>60 × 40 mm</span></div>
          <strong>Café em grãos</strong>
          <span className="fp-scene__weight">250 g</span>
          <div className="fp-scene__barcode">
            <BarcodeSvg value={SAMPLE_CODE} width={2.4} height={42} fontSize={11} />
          </div>
        </div>
        <div className="fp-scene__shade" />
      </div>
      <figcaption><span>Composição em milímetros</span><span>Code 128</span></figcaption>
    </figure>
  );
}

function LivePreview() {
  const [productName, setProductName] = useState('Café em grãos 250 g');
  const [barcodeValue, setBarcodeValue] = useState(SAMPLE_CODE);
  const [labelSize, setLabelSize] = useState<keyof typeof formats>('60x40');
  const format = formats[labelSize];
  const code = barcodeValue.trim() || SAMPLE_CODE;

  return (
    <section className="fp-wrap fp-section" id="editor-vivo" aria-labelledby="fp-preview-title" tabIndex={-1}>
      <div className="fp-section__intro">
        <h2 id="fp-preview-title">Teste uma etiqueta.</h2>
        <p>Altere os campos para ver o texto, o código de barras e o formato na prévia.</p>
      </div>
      <div className="fp-demo">
        <div className="fp-demo__controls">
          <label htmlFor="fp-demo-product">Nome do produto</label>
          <input id="fp-demo-product" type="text" value={productName} maxLength={32} onChange={(event) => setProductName(event.target.value)} />
          <label htmlFor="fp-demo-code">Código de barras</label>
          <input id="fp-demo-code" type="text" value={barcodeValue} maxLength={18} onChange={(event) => setBarcodeValue(event.target.value)} />
          <label htmlFor="fp-demo-size">Formato da etiqueta</label>
          <select id="fp-demo-size" value={labelSize} onChange={(event) => setLabelSize(event.target.value as keyof typeof formats)}>
            <option value="60x40">Térmica 60 × 40 mm</option>
            <option value="100x50">Térmica 100 × 50 mm</option>
          </select>
        </div>
        <div className="fp-demo__canvas">
          <div className="fp-demo__paper" style={{ width: `${format.width}mm`, aspectRatio: `${format.width} / ${format.height}` }}>
            <div className="fp-demo__paper-head"><span>PRODUTO</span><span>{format.label}</span></div>
            <strong>{productName.trim() || 'Etiqueta sem título'}</strong>
            <BarcodeSvg value={code} width={1.6} height={38} fontSize={10} />
          </div>
        </div>
      </div>
    </section>
  );
}

export default function LandingPage() {
  const { navigate } = useRouter();

  useEffect(() => {
    // A rota é carregada sob demanda, então a âncora pode chegar antes da seção.
    const anchor = window.location.hash.slice(1);
    if (anchor) document.getElementById(anchor)?.scrollIntoView();
  }, []);

  function handleAppLink(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(event.currentTarget.pathname);
  }

  return (
    <div className="fp-landing">
      <a className="fp-skip" href="#top">Pular para o conteúdo</a>
      <header className="fp-wrap fp-nav">
        <Brand />
        <nav className="fp-nav__links" aria-label="Principal">
          <a href="#recursos">Recursos</a>
          <a href="#editor-vivo">Prévia</a>
          <a href="#perguntas">Perguntas</a>
        </nav>
        <a className="fp-button fp-button--ink" href="/editor" onClick={handleAppLink}>Abrir editor <ArrowUpRight aria-hidden="true" /></a>
      </header>

      <main id="top" tabIndex={-1}>
        <section className="fp-wrap fp-hero" aria-labelledby="fp-hero-title">
          <div className="fp-hero__copy">
            <div>
              <p className="fp-hero__kicker">Editor de etiquetas</p>
              <h1 id="fp-hero-title">Etiquetas, no<br className="fp-hero__break" /> ponto certo.</h1>
            </div>
            <div className="fp-hero__actions">
              <p>Crie e imprima etiquetas em milímetros para bobinas térmicas e folhas A4.</p>
              <a className="fp-button fp-button--outline" href="#editor-vivo">Testar prévia <ArrowDown aria-hidden="true" /></a>
            </div>
          </div>
          <LabelScene />
        </section>

        <section className="fp-dark" id="fluxo" aria-labelledby="fp-flow-title" tabIndex={-1}>
          <div className="fp-wrap fp-dark__inner">
            <h2 id="fp-flow-title">Do primeiro traço à última etiqueta.</h2>
            <div>
              <p>Monte seu modelo, confira as medidas e ajuste a impressão ao papel. A composição roda no próprio dispositivo, sem exigir conta.</p>
              <a className="fp-text-link" href="#recursos">Ver recursos <ArrowDown aria-hidden="true" /></a>
            </div>
          </div>
        </section>

        <section className="fp-wrap fp-section" id="recursos" aria-labelledby="fp-features-title" tabIndex={-1}>
          <div className="fp-section__intro">
            <h2 id="fp-features-title">Controle até o corte.</h2>
            <p>Prepare o arquivo para o papel e a impressora que você usa.</p>
          </div>
          <div className="fp-features">
            {features.map(({ Icon, title, description }) => (
              <article className="fp-feature" key={title}>
                <Icon aria-hidden="true" />
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>

        <LivePreview />

        <section className="fp-wrap fp-section fp-faq" id="perguntas" aria-labelledby="fp-faq-title" tabIndex={-1}>
          <h2 id="fp-faq-title">Perguntas frequentes.</h2>
          <div>
            {questions.map(({ question, answer }) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="fp-footer">
        <div className="fp-wrap">
          <div className="fp-footer__cta">
            <h2>Pronto para imprimir?</h2>
            <a className="fp-button fp-button--ink" href="/editor" onClick={handleAppLink}>Abrir editor <ArrowRight aria-hidden="true" /></a>
          </div>
          <div className="fp-footer__links">
            <Brand />
            <nav aria-label="Rodapé">
              <a href="/modelos" onClick={handleAppLink}>Meus modelos</a>
              <a href={REPOSITORY_URL}>Código-fonte</a>
              <a href={`${REPOSITORY_URL}/blob/main/LICENSE`}>Licença AGPL v3</a>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
