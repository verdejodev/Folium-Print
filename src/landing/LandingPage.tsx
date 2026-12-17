import { useEffect, type MouseEvent } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react';
import label from './label.webp';
import workspaceLogo from '../assets/home/logo.svg';
import { useRouter } from '../router/routerUtils';
import { workspacePaths } from '../router/workspacePages';
import { A4SheetProof } from './A4SheetProof';
import { LivePreview } from './LivePreview';
import './landing.css';

export { LivePreview } from './LivePreview';
export { A4SheetProof } from './A4SheetProof';

const REPOSITORY_URL = 'https://github.com/verdejodev/Folium-Print';

const specRows = [
  { label: 'Mídias', value: 'Bobinas térmicas e folhas A4 pré-cortadas' },
  { label: 'Calibração', value: 'Ajuste em milímetros nos eixos X e Y' },
  { label: 'Códigos', value: 'Code 128, EAN-13, QR Code, GS1-128 e RFID' },
  { label: 'Arquivos', value: 'CSV, .folium, JSON, SVG e HTML' },
  { label: 'Dados', value: 'Processamento local, sem criar conta' },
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

function Brand() {
  return (
    <a className="fp-brand" href="#top">
      <img src={workspaceLogo} width={116} height={42} alt="Folium Print" />
    </a>
  );
}

export default function LandingPage() {
  const { navigate } = useRouter();

  useEffect(() => {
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
      <header className="fp-header">
        <div className="fp-wrap fp-nav">
          <Brand />
          <nav className="fp-nav__links" aria-label="Principal">
            <a href="#editor-vivo">Prévia</a>
            <a href="#folha-a4">Folha A4</a>
            <a href="#especificacoes">Especificações</a>
            <a href="#perguntas">Perguntas</a>
          </nav>
          <a className="fp-button fp-btn fp-btn--secondary btn-tactile" href={workspacePaths.home} onClick={handleAppLink}>
            Abrir app <ArrowUpRight aria-hidden="true" />
          </a>
        </div>
      </header>

      <main id="top" tabIndex={-1}>
        <section className="fp-wrap fp-hero" aria-labelledby="fp-hero-title">
          <div className="fp-hero__copy">
            <h1 id="fp-hero-title">
              Etiquetas, <br />no ponto <br />certo<span className="fp-hero__period">.</span>
            </h1>
            <p>Crie e imprima etiquetas com precisão milimétrica. Tudo no seu dispositivo.</p>
            <div className="fp-hero__actions">
              <a className="fp-button fp-btn fp-btn--primary btn-tactile" href={workspacePaths.home} onClick={handleAppLink}>
                Abrir app <ArrowUpRight aria-hidden="true" />
              </a>
              <a className="fp-text-link" href="#editor-vivo">
                Testar prévia <ArrowDown aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="fp-proof" aria-hidden="true">
            <span className="fp-proof__width">60 mm</span>
            <span className="fp-proof__height">40 mm</span>
            <img src={label} width="1536" height="1024" alt="" />
          </div>
        </section>

        <LivePreview />
        <A4SheetProof />

        <div className="fp-wrap fp-information">
          <section className="fp-section" id="especificacoes" aria-labelledby="fp-specs-title" tabIndex={-1}>
            <h2 id="fp-specs-title">Especificações técnicas</h2>
            <table className="fp-spec-table">
              <thead className="sr-only">
                <tr>
                  <th scope="col">Especificação</th>
                  <th scope="col">Capacidade real</th>
                </tr>
              </thead>
              <tbody>
                {specRows.map((row) => (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    <td>{row.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="fp-section fp-faq" id="perguntas" aria-labelledby="fp-faq-title" tabIndex={-1}>
            <h2 id="fp-faq-title">Perguntas frequentes</h2>
            <div>
              {questions.map(({ question, answer }) => (
                <details key={question}>
                  <summary>{question}</summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </section>
        </div>
      </main>

      <footer className="fp-footer">
        <div className="fp-wrap">
          <div className="fp-footer__cta">
            <Brand />
            <p>Software brasileiro de criação e impressão de etiquetas.</p>
            <a className="fp-button fp-btn fp-btn--primary btn-tactile" href={workspacePaths.home} onClick={handleAppLink}>
              Abrir app <ArrowRight aria-hidden="true" />
            </a>
          </div>
          <div className="fp-footer__links">
            <nav aria-label="Rodapé">
              <a href="/modelos" onClick={handleAppLink}>Meus modelos</a>
              <a href="/v2">Experimentar Folium V2</a>
              <a href={REPOSITORY_URL} target="_blank" rel="noopener noreferrer">Código-fonte <ArrowUpRight aria-hidden="true" /></a>
              <a href={`${REPOSITORY_URL}/blob/main/LICENSE`} target="_blank" rel="noopener noreferrer">Licença AGPL v3 <ArrowUpRight aria-hidden="true" /></a>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
