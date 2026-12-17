import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft, ArrowUpRight, Copy, Download, FileUp, FolderOpen, HelpCircle,
  Layers, Pencil, Plus, Printer, Save, SlidersHorizontal, Trash2,
} from 'lucide-react';
import { triggerBlobDownload } from '../../infrastructure/web/webFileAdapter';
import { loadCustomTemplates } from '../../utils/customTemplatesStorage';
import { getTodayIso } from '../../utils/dateUtils';
import type { CustomTemplateDefinition } from '../../types/template';
import { Editor } from './Editor';
import {
  deleteModel, deleteRun, LIBRARY_KEY, loadModels, loadRuns, RUNS_KEY, saveModel, saveRun,
  type SavedModel, type SavedRun,
} from './library';
import { formatVolume, printSvgPages, svgImage } from './print';
import {
  blankModel, composeSheets, convertLegacy, exampleSvg, exportSvg, importSvg, isVolumeModel,
  modelFields, modelGrid, resizeModel, textModel, volumeModel, volumePages, type SvgModel,
} from './svg';
import logo from '../../assets/home/logo.svg';
import './remake.css';

type View = 'home' | 'fill' | 'editor' | 'help';
type Mode = 'batch' | 'one';
const errorMessage = (error: unknown) => error instanceof Error ? error.message : 'Ocorreu um erro inesperado.';

function initialValues(model: SvgModel) {
  return Object.fromEntries(modelFields(model).map((field) => [
    field.key, field.defaultValue || (field.key === 'data' && isVolumeModel(model) ? getTodayIso() : ''),
  ]));
}

export default function Remake() {
  const [view, setView] = useState<View>('home');
  const [resumeView, setResumeView] = useState<'editor' | 'fill'>('fill');
  const [document, setDocument] = useState<SavedModel | null>(null);
  const [library, setLibrary] = useState<SavedModel[]>([]);
  const [legacy, setLegacy] = useState<CustomTemplateDefinition[]>([]);
  const [runs, setRuns] = useState<SavedRun[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [mode, setMode] = useState<Mode>('batch');
  const [unit, setUnit] = useState('1');
  const [copies, setCopies] = useState('1');
  const [start, setStart] = useState('1');
  const [preview, setPreview] = useState(1);
  const [reprinting, setReprinting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const defaults = useRef<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    function load() {
      const failures: string[] = [];
      try { setLibrary(loadModels()); } catch (error) { failures.push(errorMessage(error)); }
      try { setRuns(loadRuns()); } catch (error) { failures.push(errorMessage(error)); }
      try { setLegacy(loadCustomTemplates()); } catch (error) { failures.push(errorMessage(error)); }
      if (failures.length) setError(failures.join(' '));
    }
    queueMicrotask(() => { if (active) load(); });
    function handleStorage(event: StorageEvent) {
      if (event.key === LIBRARY_KEY || event.key === RUNS_KEY || event.key === null) load();
    }
    window.addEventListener('storage', handleStorage);
    return () => { active = false; window.removeEventListener('storage', handleStorage); };
  }, []);

  useEffect(() => { heading.current?.focus(); }, [view]);

  const examples = useMemo(() => [
    {
      key: 'volume',
      title: 'Etiqueta de volumes',
      subtitle: 'Cliente, cidade, data e sequência',
      model: volumeModel(),
      target: 'fill' as const,
    },
    {
      key: 'text',
      title: 'Etiqueta de texto livre',
      subtitle: 'Três linhas com ajuste automático',
      model: textModel(),
      target: 'editor' as const,
    },
    {
      key: 'curve',
      title: 'SVG com curva',
      subtitle: 'Texto, grupo, forma e caminho editáveis',
      model: importSvg(exampleSvg, 'Exemplo vetorial'),
      target: 'editor' as const,
    },
  ], []);

  const model = document?.model;
  const savedEntry = document ? library.find((item) => item.id === document.id) : undefined;
  const isUnsaved = Boolean(
    document && (
      !savedEntry
      || savedEntry.model.svg !== document.model.svg
      || savedEntry.model.name !== document.model.name
      || savedEntry.model.widthMm !== document.model.widthMm
      || savedEntry.model.heightMm !== document.model.heightMm
    ),
  );

  const { fields, volumes, grid } = useMemo(() => ({
    fields: model ? modelFields(model) : [],
    volumes: Boolean(model && isVolumeModel(model)),
    grid: model ? modelGrid(model) : undefined,
  }), [model]);
  const capacity = grid ? grid.rows * grid.cols : 999;
  const total = Number(values.total);
  const only = Number(unit);
  const count = volumes ? (mode === 'one' ? 1 : total) : Number(copies);
  const first = Number(start);
  const validStart = Number.isInteger(first) && first >= 1 && first <= capacity;
  const maxCopies = validStart ? capacity - first + 1 : capacity;
  const validVolume = Number.isInteger(total) && total >= 1 && total <= 999;
  const validUnit = Number.isInteger(only) && only >= 1 && only <= total;
  const validCopies = validStart && Number.isInteger(count) && count >= 1 && count <= maxCopies;
  const validQuantity = volumes ? validVolume && (mode === 'batch' || validUnit) : validCopies;
  const previewIndex = Math.max(1, Math.min(preview, validVolume ? total : 1));
  const displayUnit = mode === 'one' ? only : previewIndex;
  const artwork = useMemo(() => {
    if (view !== 'fill' || !model || !validQuantity) return {};
    try {
      const svg = volumes ? volumePages(model, values, total, displayUnit)[0]
        : composeSheets(model, values, grid ? count : 1, first - 1)[0];
      return { svg };
    } catch (error) {
      return { error: errorMessage(error) };
    }
  }, [view, model, volumes, validQuantity, values, total, displayUnit, grid, count, first]);

  function notify(value = '') {
    setMessage(value);
    setError('');
  }

  function open(entry: SavedModel, target: 'fill' | 'editor', original?: SavedRun) {
    notify();
    setConfirmDeleteId(null);
    setDocument(entry);
    defaults.current = initialValues(entry.model);
    setValues(original?.values ?? defaults.current);
    setResumeView(target);
    setMode(original ? 'one' : 'batch');
    setReprinting(Boolean(original));
    setUnit('1');
    setCopies('1');
    setStart('1');
    setPreview(1);
    setView(target);
  }

  function openNew(next: SvgModel, target: 'fill' | 'editor') {
    open({ id: crypto.randomUUID(), model: next }, target);
  }

  function updateModel(next: SvgModel) {
    setDocument((previous) => previous && { ...previous, model: next });
  }

  function save(entry = document) {
    if (!entry) return;
    try {
      if (!entry.model.name.trim()) throw new Error('Digite um nome para o modelo.');
      setLibrary(saveModel(entry.model, entry.id));
      notify('Modelo salvo nesta biblioteca.');
    } catch (error) { setError(errorMessage(error)); }
  }

  function duplicateSavedModel(entry: SavedModel) {
    try {
      const copy: SavedModel = {
        id: crypto.randomUUID(),
        model: { ...entry.model, name: `${entry.model.name} (cópia)` },
      };
      setLibrary(saveModel(copy.model, copy.id));
      setConfirmDeleteId(null);
      notify('Modelo duplicado na biblioteca.');
    } catch (error) { setError(errorMessage(error)); }
  }

  function removeSavedModel(id: string) {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      return;
    }
    try {
      setLibrary(deleteModel(id));
      setConfirmDeleteId(null);
      if (document?.id === id) setDocument(null);
      notify('Modelo removido da biblioteca.');
    } catch (error) { setError(errorMessage(error)); }
  }

  function removeSavedRun(id: string) {
    try {
      setRuns(deleteRun(id));
      notify('Registro de tiragem removido.');
    } catch (error) { setError(errorMessage(error)); }
  }

  function convert(definition: CustomTemplateDefinition) {
    try {
      const entry = { id: crypto.randomUUID(), model: convertLegacy(definition) };
      open(entry, 'fill');
      save(entry);
    } catch (error) { setError(errorMessage(error)); }
  }

  async function openFile(file: File) {
    notify();
    try {
      if (file.size > 12 * 1024 * 1024) throw new Error('Escolha um arquivo de até 12 MB.');
      const source = await file.text();
      const name = file.name.replace(/\.[^.]+$/, '');
      if (/\.svg$/i.test(file.name)) {
        const next = importSvg(source, name);
        openNew(next, modelFields(next).length ? 'fill' : 'editor');
      } else if (/\.(folium|json)$/i.test(file.name)) {
        const entry = { id: crypto.randomUUID(), model: convertLegacy(JSON.parse(source)) };
        open(entry, 'fill');
        save(entry);
      } else {
        throw new Error('Escolha um arquivo SVG, .folium ou .json.');
      }
    } catch (error) { setError(errorMessage(error)); }
  }

  function download() {
    if (!model) return;
    try {
      const name = model.name.trim().replace(/[^\p{L}\p{N} ._-]/gu, '-') || 'etiqueta';
      triggerBlobDownload(exportSvg(model), `${name}.svg`, 'image/svg+xml');
      notify('Arquivo SVG exportado.');
    } catch (error) { setError(errorMessage(error)); }
  }

  async function print(event: FormEvent) {
    event.preventDefault();
    if (!model || busy || !validQuantity) return;
    const form = new FormData(event.currentTarget as HTMLFormElement);
    const records = Object.fromEntries(fields.map(({ key }) => [key, String(form.get(key) ?? '')]));
    const missing = fields.find((field) => field.required && !records[field.key].trim());
    if (missing) {
      setError(`Preencha ${missing.label} para imprimir.`);
      const input = (event.currentTarget as HTMLFormElement).elements.namedItem(missing.key);
      if (input instanceof HTMLElement) input.focus();
      return;
    }
    notify();
    setBusy(true);
    try {
      if (model.svg.length * count > 32 * 1024 * 1024) {
        throw new Error('Divida a tiragem em lotes menores para imprimir este arquivo.');
      }
      const pages = volumes ? volumePages(model, records, total, mode === 'one' ? only : undefined)
        : composeSheets(model, records, count, first - 1);
      await printSvgPages(model, pages);
      notify(`Diálogo de impressão aberto para ${pages.length} ${pages.length === 1 ? 'página' : 'páginas'}.`);
      if (volumes && !reprinting) {
        try {
          setRuns(saveRun({ id: crypto.randomUUID(), model, values: records, total }));
        } catch (error) {
          setError(`A tiragem foi enviada ao diálogo, mas o histórico não foi salvo. ${errorMessage(error)}`);
        }
      }
    } catch (error) {
      setError(`Não foi possível preparar a impressão. ${errorMessage(error)}`);
    } finally {
      setBusy(false);
    }
  }

  function changeView(next: View) {
    if (next === 'fill' && view === 'editor' && model) {
      const original = defaults.current;
      const updated = initialValues(model);
      defaults.current = updated;
      setValues((previous) => Object.fromEntries(Object.entries(updated).map(([key, value]) =>
        [key, previous[key] !== undefined && previous[key] !== original[key] ? previous[key] : value]
      )));
    }
    notify();
    setConfirmDeleteId(null);
    if (next === 'fill' || next === 'editor') setResumeView(next);
    setView(next);
  }

  const isStudio = view === 'editor' && Boolean(model);
  const title = view === 'home' ? 'Etiquetas' : view === 'help' ? 'Ajuda'
    : view === 'editor' ? 'Editar modelo' : reprinting ? 'Repor volume' : 'Preencher e imprimir';

  return (
    <div className={isStudio ? 'fpv2 fpv2-studio' : 'fpv2'}>
      <a className="fpv2-skip" href="#fpv2-main">Ir para o conteúdo</a>

      {isStudio && model ? (
        <header className="fpv2-studio-bar">
          <div className="fpv2-studio-left">
            <button type="button" className="fpv2-back fpv2-back-compact" onClick={() => changeView('home')}>
              <ArrowLeft aria-hidden="true" /> Biblioteca
            </button>
            <h1 className="fpv2-sr-only" tabIndex={-1} ref={heading}>{title}</h1>
            <input
              className="fpv2-studio-name"
              type="text"
              aria-label="Nome do modelo"
              value={model.name}
              maxLength={120}
              onChange={(event) => updateModel({ ...model, name: event.target.value })}
            />
            <details className="fpv2-dim-popover">
              <summary><SlidersHorizontal aria-hidden="true" /> {model.widthMm} × {model.heightMm} mm</summary>
              <form key={`${model.widthMm}×${model.heightMm}`} className="fpv2-dim-form" onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                try {
                  updateModel(resizeModel(model, Number(form.get('width')), Number(form.get('height'))));
                  notify('Dimensões atualizadas.');
                  const details = event.currentTarget.closest('details');
                  if (details) details.open = false;
                } catch (error) { setError(errorMessage(error)); }
              }}>
                <label>Largura (mm)<input name="width" type="number" min={1} max={2000} step="any" defaultValue={model.widthMm} required /></label>
                <label>Altura (mm)<input name="height" type="number" min={1} max={2000} step="any" defaultValue={model.heightMm} required /></label>
                <button type="submit" className="fpv2-primary">Aplicar dimensões</button>
              </form>
            </details>
            {isUnsaved && <span className="fpv2-unsaved">Não salvo</span>}
          </div>
          <div className="fpv2-actions">
            <button type="button" className="fpv2-secondary" onClick={() => changeView('fill')}><Printer aria-hidden="true" /> Preencher e imprimir</button>
            <button className="fpv2-primary" type="button" onClick={() => save()}><Save aria-hidden="true" /> Salvar modelo</button>
            <button type="button" onClick={download}><Download aria-hidden="true" /> Exportar SVG</button>
          </div>
        </header>
      ) : (
        <header className="fpv2-header">
          <button type="button" className="fpv2-brand" onClick={() => changeView('home')}>
            <img src={logo} alt="Folium Print" /> <small>V2</small>
          </button>
          <nav aria-label="Navegação do protótipo">
            <button type="button" aria-current={view === 'home' ? 'page' : undefined} onClick={() => changeView('home')}>
              <Layers aria-hidden="true" /> Biblioteca
            </button>
            <button type="button" aria-current={view === 'help' ? 'page' : undefined} onClick={() => changeView('help')}>
              <HelpCircle aria-hidden="true" /> Ajuda
            </button>
          </nav>
        </header>
      )}

      <main id="fpv2-main" tabIndex={-1} className={isStudio ? 'fpv2-main fpv2-studio-main' : 'fpv2-main'}>
        {!isStudio && (
          <div className="fpv2-titlebar">
            <div>
              {view === 'fill' && (
                <button type="button" className="fpv2-back" onClick={() => changeView('home')}>
                  <ArrowLeft aria-hidden="true" /> Biblioteca
                </button>
              )}
              <h1 tabIndex={-1} ref={heading}>{title}</h1>
              {view === 'home' && <p>Crie, abra ou reutilize uma etiqueta neste dispositivo.</p>}
              {view === 'fill' && model && <p>{model.name} · {model.widthMm} × {model.heightMm} mm</p>}
            </div>
            {model && view === 'fill' && (
              <div className="fpv2-actions">
                {!reprinting && <>
                  <button type="button" className="fpv2-secondary" onClick={() => changeView('editor')}>Editar modelo</button>
                  {isUnsaved && <button type="button" onClick={() => save()}><Save aria-hidden="true" /> Salvar modelo</button>}
                </>}
                <button type="button" onClick={download}><Download aria-hidden="true" /> Exportar SVG</button>
              </div>
            )}
          </div>
        )}

        {error && <p className="fpv2-feedback fpv2-error" role="alert">{error}</p>}
        <div role="status" aria-live="polite" className={message ? 'fpv2-feedback' : undefined}>{message}</div>
        <input ref={fileInput} type="file" aria-label="Arquivo do modelo" accept=".svg,.folium,.json" hidden onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) void openFile(file);
        }} />

        {view === 'home' && <>
          <div className="fpv2-entry">
            <button type="button" className="fpv2-primary" onClick={() => openNew(blankModel(), 'editor')}><Plus aria-hidden="true" /> Criar em branco</button>
            <button type="button" className="fpv2-secondary" onClick={() => fileInput.current?.click()}><FileUp aria-hidden="true" /> Abrir arquivo</button>
            <button type="button" onClick={() => window.document.getElementById('fpv2-library')?.focus()}><FolderOpen aria-hidden="true" /> Usar modelo salvo</button>
          </div>
          {document && <p className="fpv2-resume"><button type="button" onClick={() => changeView(resumeView)}>Retomar {document.model.name || 'etiqueta em andamento'}</button></p>}

          <section className="fpv2-section" aria-labelledby="fpv2-library">
            <h2 id="fpv2-library" tabIndex={-1}>Biblioteca local</h2>
            {library.length ? <ul className="fpv2-items">{library.map((entry) => (
              <li key={entry.id}>
                <div className="fpv2-item-info">
                  <div className="fpv2-thumb"><img src={svgImage(entry.model.svg)} alt="" /></div>
                  <span><strong>{entry.model.name}</strong><small>{entry.model.widthMm} × {entry.model.heightMm} mm</small></span>
                </div>
                <div className="fpv2-item-actions">
                  <button type="button" className="fpv2-secondary" onClick={() => open(entry, 'fill')} aria-label={`Preencher ${entry.model.name}`}><Printer aria-hidden="true" /> Preencher</button>
                  <button type="button" onClick={() => open(entry, 'editor')} aria-label={`Editar ${entry.model.name}`}><Pencil aria-hidden="true" /> Editar</button>
                  <button type="button" onClick={() => duplicateSavedModel(entry)} aria-label={`Duplicar ${entry.model.name}`}><Copy aria-hidden="true" /> Duplicar</button>
                  <button
                    type="button"
                    className={confirmDeleteId === entry.id ? 'fpv2-danger-confirm' : 'fpv2-danger'}
                    onClick={() => removeSavedModel(entry.id)}
                    aria-label={confirmDeleteId === entry.id ? `Confirmar exclusão de ${entry.model.name}` : `Excluir ${entry.model.name}`}
                  >
                    <Trash2 aria-hidden="true" /> {confirmDeleteId === entry.id ? 'Confirmar' : 'Excluir'}
                  </button>
                </div>
              </li>
            ))}</ul> : <p>Nenhum modelo SVG salvo. Crie, abra ou experimente um dos exemplos.</p>}
          </section>

          <section className="fpv2-section" aria-labelledby="fpv2-examples">
            <h2 id="fpv2-examples">Exemplos</h2>
            <div className="fpv2-examples">
              {examples.map((example) => (
                <button key={example.key} type="button" onClick={() => openNew(example.model, example.target)}>
                  <div className="fpv2-thumb fpv2-thumb-wide"><img src={svgImage(example.model.svg)} alt="" /></div>
                  <span>{example.title}</span>
                  <small>{example.subtitle}</small>
                </button>
              ))}
            </div>
          </section>

          {runs.length > 0 && <section className="fpv2-section" aria-labelledby="fpv2-runs">
            <h2 id="fpv2-runs">Repor uma etiqueta</h2>
            <ul className="fpv2-items">{runs.map((run) => (
              <li key={run.id}>
                <span><strong>{run.values.cliente || run.model.name}</strong><small>{run.values.data?.split('-').reverse().join('/')} · {run.total} volumes</small></span>
                <div className="fpv2-item-actions">
                  <button type="button" onClick={() => open(run, 'fill', run)} aria-label={`Repor volume de ${run.values.cliente || run.model.name}`}>Selecionar volume</button>
                  <button type="button" className="fpv2-danger" onClick={() => removeSavedRun(run.id)} aria-label={`Remover histórico de ${run.values.cliente || run.model.name}`}><Trash2 aria-hidden="true" /></button>
                </div>
              </li>
            ))}</ul>
          </section>}

          {legacy.length > 0 && <section className="fpv2-section" aria-labelledby="fpv2-legacy">
            <h2 id="fpv2-legacy">Modelos da versão anterior</h2>
            <p>Converter cria uma cópia na biblioteca SVG e mantém o modelo original.</p>
            <ul className="fpv2-items">{legacy.map((definition) => (
              <li key={definition.id}><strong>{definition.name}</strong>
                <button type="button" onClick={() => convert(definition)} aria-label={`Converter ${definition.name} em cópia SVG`}>Criar cópia SVG</button></li>
            ))}</ul>
          </section>}
        </>}

        {isStudio && model && <Editor model={model} onChange={updateModel} />}

        {view === 'fill' && model && <div className="fpv2-fill">
          <form className="fpv2-panel fpv2-form" onSubmit={(event) => void print(event)}>
            <h2>Dados da etiqueta</h2>
            {volumes && !reprinting && <fieldset className="fpv2-mode">
              <legend>Tiragem</legend>
              <label><input type="radio" name="mode" checked={mode === 'batch'} onChange={() => setMode('batch')} /> Sequência completa</label>
              <label><input type="radio" name="mode" checked={mode === 'one'} onChange={() => setMode('one')} /> Repor um volume manualmente</label>
            </fieldset>}
            {reprinting && <p>Os dados e a data desta tiragem foram recuperados do histórico local.</p>}
            {!fields.length && <p>O conteúdo pode ser alterado em Editar modelo.</p>}
            {fields.map((field) => <label key={field.key}>
              {field.label}{!field.required && <small> (opcional)</small>}
              <input type={field.type} name={field.key} value={values[field.key] ?? ''} required={field.required}
                readOnly={reprinting} maxLength={field.type === 'text' ? 500 : undefined}
                min={field.key === 'total' ? 1 : undefined} max={field.key === 'total' ? 999 : undefined}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  setValues((previous) => ({ ...previous, [field.key]: value }));
                }} />
            </label>)}
            {volumes && mode === 'one' && <label>Número do volume<input type="number" min={1} max={validVolume ? total : 999} value={unit}
              onChange={(event) => setUnit(event.target.value)} required /></label>}
            {!volumes && <>
              {grid && <label>Posição inicial na folha<input type="number" min={1} max={capacity} value={start}
                onChange={(event) => { setStart(event.target.value); setCopies('1'); }} required /></label>}
              <label>Cópias<input type="number" min={1} max={maxCopies} value={copies} onChange={(event) => setCopies(event.target.value)} required /></label>
            </>}
            <div className="fpv2-submit">
              <output aria-live="polite">{validQuantity ? `${count} ${count === 1 ? 'etiqueta' : 'etiquetas'}` : 'Revise a quantidade'}</output>
              <button className="fpv2-primary" type="submit" disabled={busy || !validQuantity || Boolean(artwork.error)}>
                <Printer aria-hidden="true" /> {busy ? 'Preparando impressão…' : 'Imprimir'}
              </button>
            </div>
          </form>
          <section className="fpv2-panel fpv2-proof" aria-labelledby="fpv2-proof">
            <div className="fpv2-proof-header">
              <h2 id="fpv2-proof">Prévia de impressão</h2>
              {volumes && validVolume && mode === 'batch' && total > 1 && <label>Volume na prévia
                <input type="number" min={1} max={total} value={previewIndex} onChange={(event) => setPreview(Number(event.target.value))} />
              </label>}
            </div>
            {artwork.svg ? <div className="fpv2-paper">
              <img src={svgImage(artwork.svg)} alt={volumes ? `Etiqueta de volume ${formatVolume(displayUnit, total)}` : `Prévia de ${model.name}`}
                style={{ aspectRatio: model.widthMm / model.heightMm }} />
            </div> : <p>{artwork.error ?? 'Informe uma quantidade válida para visualizar a etiqueta.'}</p>}
            {volumes && validQuantity && <p className="fpv2-range">
              {mode === 'one' || total === 1 ? formatVolume(displayUnit, total) : `${formatVolume(1, total)} a ${formatVolume(total, total)}`}
            </p>}
          </section>
        </div>}

        {view === 'help' && <section className="fpv2-panel fpv2-help">
          <h2>Arquivos e impressão</h2>
          <p>O Folium Print é gratuito, de código aberto e funciona sem conta. Os modelos e as tiragens ficam neste dispositivo. Exporte os SVGs para guardá-los ou abri-los em outro editor.</p>
          <p>Na Elgin, selecione a mídia com espaçamento de 100 × 70 mm no driver. Use escala de 100% e confira uma etiqueta antes da tiragem. Para repor um volume sem histórico, selecione a reposição manual e copie os dados e a data da etiqueta danificada.</p>
          <p>O histórico registra a abertura do diálogo, sem confirmação da saída física.</p>
          <div className="fpv2-actions">
            <a href="https://github.com/verdejodev/Folium-Print" target="_blank" rel="noreferrer">Código-fonte <ArrowUpRight aria-hidden="true" /></a>
            <a href="https://github.com/sponsors/verdejodev" target="_blank" rel="noreferrer">Apoie o projeto <ArrowUpRight aria-hidden="true" /></a>
          </div>
          <p>O apoio financeiro é voluntário.</p>
        </section>}
      </main>
    </div>
  );
}
