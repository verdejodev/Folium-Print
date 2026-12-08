import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, Layers, ScanBarcode, SlidersHorizontal } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { BarcodeSvg } from '../components/CodeRenderer';
import workspaceLogo from '../assets/home/logo.svg';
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
      const lenis = new Lenis({ autoRaf: false, stopInertiaOnNavigate: true });
      const unsubscribe = lenis.on('scroll', ScrollTrigger.update);

      const onTick = (time: number) => {
        lenis.raf(time * 1000);
      };
      const hasTicker = typeof gsap.ticker?.add === 'function';
      if (hasTicker) {
        gsap.ticker.add(onTick);
        gsap.ticker.lagSmoothing?.(0);
      }

      const handleAnchorClick = (event: Event) => {
        const target = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
        if (!(target instanceof HTMLAnchorElement)) return;
        const hash = target.getAttribute('href');
        if (!hash || hash === '#') return;
        const section = document.querySelector(hash);
        if (!section) return;
        event.preventDefault();
        lenis.scrollTo(section as HTMLElement, { offset: -88 });
      };
      document.addEventListener('click', handleAnchorClick);

      gsap.set('.fp-scene__back', { x: 0, y: 0, xPercent: -65, yPercent: -64, rotation: -12 });
      gsap.set('.fp-scene__middle', { x: 0, y: 0, xPercent: -34, yPercent: -43, rotation: 12 });
      gsap.set('.fp-scene__front', { x: 0, y: 0, xPercent: -50, yPercent: -50, rotation: -5 });

      gsap.timeline({
        scrollTrigger: {
          trigger: stage,
          start: 'top 55%',
          end: 'bottom 5%',
          scrub: true,
        },
      })
        .to('.fp-scene__back', { xPercent: -72, yPercent: -67, rotation: -15, ease: 'none' }, 0)
        .to('.fp-scene__middle', { xPercent: -28, yPercent: -38, rotation: 15, ease: 'none' }, 0)
        .to('.fp-scene__front', { yPercent: -55, rotation: -2, ease: 'none' }, 0);

      return () => {
        document.removeEventListener('click', handleAnchorClick);
        if (hasTicker) {
          gsap.ticker.remove(onTick);
        }
        unsubscribe();
        lenis.destroy();
      };
    }, stage);

    media.add('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)', () => {
      if (typeof gsap.quickTo !== 'function') return;

      const frontX = gsap.quickTo('.fp-scene__front', 'x', { duration: 0.45, ease: 'power3.out' });
      const frontY = gsap.quickTo('.fp-scene__front', 'y', { duration: 0.45, ease: 'power3.out' });
      const backX = gsap.quickTo('.fp-scene__back', 'x', { duration: 0.45, ease: 'power3.out' });
      const backY = gsap.quickTo('.fp-scene__back', 'y', { duration: 0.45, ease: 'power3.out' });

      const handlePointerMove = (event: PointerEvent) => {
        const rect = stage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const normX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
        const normY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
        frontX(normX * 6);
        frontY(normY * 6);
        backX(normX * -4);
        backY(normY * -4);
      };

      const handlePointerLeave = () => {
        frontX(0);
        frontY(0);
        backX(0);
        backY(0);
      };

      stage.addEventListener('pointermove', handlePointerMove);
      stage.addEventListener('pointerleave', handlePointerLeave);

      return () => {
        stage.removeEventListener('pointermove', handlePointerMove);
        stage.removeEventListener('pointerleave', handlePointerLeave);
      };
    }, stage);

    return () => media.revert();
  }, []);

  return scene;
}

function Brand() {
  return (
    <a className="fp-brand" href="#top">
      <img src={workspaceLogo} width={116} height={42} alt="Folium Print" />
    </a>
  );
}

function LabelScene() {
  const scene = useLandingMotion();

  return (
    <figure className="fp-scene" aria-label="Etiqueta de café em camadas com marcas de corte e código de barras">
      <div className="fp-scene__stage studio-canvas-bg" ref={scene} aria-hidden="true">
        <div className="fp-scene__cross fp-scene__cross--left" />
        <div className="fp-scene__cross fp-scene__cross--right" />
        <div className="fp-scene__back">
          <span>Folium Print</span>
          <span>100 × 50 mm</span>
        </div>
        <div className="fp-scene__middle">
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
      </div>
      <figcaption><span>Composição em milímetros</span><span>Code 128</span></figcaption>
    </figure>
  );
}

export function LivePreview() {
  const [productName, setProductName] = useState('Café em grãos 250 g');
  const [barcodeValue, setBarcodeValue] = useState(SAMPLE_CODE);
  const [labelSize, setLabelSize] = useState<keyof typeof formats>('60x40');
  const paperRef = useRef<HTMLDivElement>(null);
  const hasMountedRef = useRef(false);
  const format = formats[labelSize];
  const code = barcodeValue.trim() ? barcodeValue : '';
  const invalidCode = [...code].some((character) => {
    const point = character.codePointAt(0) ?? 0;
    return point < 32 || point > 126;
  });

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    const paperEl = paperRef.current;
    if (!paperEl) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if (typeof gsap.fromTo !== 'function') return;

    if (typeof gsap.killTweensOf === 'function') gsap.killTweensOf(paperEl);

    const tween = gsap.fromTo(
      paperEl,
      { scale: 0.97, opacity: 0.85 },
      { scale: 1, opacity: 1, duration: 0.2, ease: 'power3.out', clearProps: 'transform,opacity' }
    );

    return () => {
      tween?.kill?.();
    };
  }, [labelSize]);

  return (
    <section className="fp-wrap fp-section" id="editor-vivo" aria-labelledby="fp-preview-title" tabIndex={-1}>
      <div className="fp-section__intro">
        <h2 id="fp-preview-title">Teste uma etiqueta.</h2>
        <p>Altere os campos para ver o texto, o código de barras e o formato na prévia.</p>
      </div>
      <div className="fp-demo">
        <div className="fp-demo__controls">
          <label htmlFor="fp-demo-product">Nome do produto</label>
          <input className="fp-input" id="fp-demo-product" type="text" value={productName} maxLength={32} onChange={(event) => setProductName(event.target.value)} />
          <label htmlFor="fp-demo-code">Código de barras</label>
          <input className="fp-input" id="fp-demo-code" type="text" value={barcodeValue} maxLength={18}
            aria-invalid={invalidCode || undefined} aria-describedby={invalidCode ? 'fp-demo-code-error' : undefined}
            onChange={(event) => setBarcodeValue(event.target.value)} />
          {invalidCode && <p className="fp-demo__error" id="fp-demo-code-error" role="status">Use letras sem acento, números ou símbolos como hífen.</p>}
          <label htmlFor="fp-demo-size">Formato da etiqueta</label>
          <select className="fp-select" id="fp-demo-size" value={labelSize} onChange={(event) => setLabelSize(event.target.value as keyof typeof formats)}>
            <option value="60x40">Térmica 60 × 40 mm</option>
            <option value="100x50">Térmica 100 × 50 mm</option>
          </select>
        </div>
        <div className="fp-demo__canvas studio-canvas-bg">
          <div ref={paperRef} className="fp-demo__paper paper-shadow" style={{ width: `${format.width}mm`, aspectRatio: `${format.width} / ${format.height}` }}>
            <div className="fp-demo__paper-head"><span>PRODUTO</span><span>{format.label}</span></div>
            <strong>{productName.trim() || 'Etiqueta sem título'}</strong>
            {code && !invalidCode && <BarcodeSvg value={code} width={1.6} height={38} fontSize={10} />}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function LandingPage() {
  const { navigate } = useRouter();
  const landingRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // A rota é carregada sob demanda, então a âncora pode chegar antes da seção.
    const anchor = window.location.hash.slice(1);
    if (anchor) document.getElementById(anchor)?.scrollIntoView();
  }, []);

  useEffect(() => {
    const container = landingRef.current;
    if (!container || typeof gsap.matchMedia !== 'function') return;

    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.fp-hero__copy > *', {
        y: 12,
        opacity: 0,
        duration: 0.45,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      gsap.from('.fp-feature', {
        y: 14,
        opacity: 0,
        duration: 0.4,
        stagger: 0.07,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.fp-features',
          start: 'top 85%',
          once: true,
        },
      });
    }, container);

    return () => media.revert();
  }, []);

  function handleAppLink(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(event.currentTarget.pathname);
  }

  return (
    <div ref={landingRef} className="fp-landing">
      <a className="fp-skip" href="#top">Pular para o conteúdo</a>
      <header className="fp-header">
        <div className="fp-wrap fp-nav">
          <Brand />
          <nav className="fp-nav__links" aria-label="Principal">
            <a href="#recursos">Recursos</a>
            <a href="#editor-vivo">Prévia</a>
            <a href="#perguntas">Perguntas</a>
          </nav>
          <a className="fp-button fp-btn fp-btn--secondary btn-tactile" href="/editor" onClick={handleAppLink}>
            Abrir editor <ArrowRight aria-hidden="true" />
          </a>
        </div>
      </header>

      <main id="top" tabIndex={-1}>
        <section className="fp-wrap fp-hero" aria-labelledby="fp-hero-title">
          <div className="fp-hero__copy">
            <h1 id="fp-hero-title">Etiquetas, no ponto certo.</h1>
            <p>Crie e imprima etiquetas em milímetros para bobinas térmicas e folhas A4.</p>
            <div className="fp-hero__actions">
              <a className="fp-button fp-btn fp-btn--primary btn-tactile" href="/editor" onClick={handleAppLink}>
                Abrir editor <ArrowRight aria-hidden="true" />
              </a>
              <a className="fp-button fp-btn fp-btn--secondary btn-tactile" href="#editor-vivo">
                Testar prévia <ArrowDown aria-hidden="true" />
              </a>
            </div>
          </div>
          <LabelScene />
        </section>

        <section className="fp-flow" id="fluxo" aria-labelledby="fp-flow-title" tabIndex={-1}>
          <div className="fp-wrap fp-flow__inner">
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
            <a className="fp-button fp-btn fp-btn--primary btn-tactile" href="/editor" onClick={handleAppLink}>Abrir editor <ArrowRight aria-hidden="true" /></a>
          </div>
          <div className="fp-footer__links">
            <Brand />
            <nav aria-label="Rodapé">
              <a href="/modelos" onClick={handleAppLink}>Meus modelos</a>
              <a href={REPOSITORY_URL} target="_blank" rel="noopener noreferrer">Código-fonte <ArrowUpRight aria-hidden="true" /></a>
              <a href={`${REPOSITORY_URL}/blob/main/LICENSE`} target="_blank" rel="noopener noreferrer">Licença AGPL v3 <ArrowUpRight aria-hidden="true" /></a>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
