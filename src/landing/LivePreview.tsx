import { useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { BarcodeSvg } from '../components/CodeRenderer';
import './preview.css';

const SAMPLE_CODE = 'FP-0240-BR';

const formats = {
  '60x40': { label: '60 × 40 mm', width: 60, height: 40, ticks: [0, 20, 40, 60] },
  '100x50': { label: '100 × 50 mm', width: 100, height: 50, ticks: [0, 25, 50, 75, 100] },
};

function formatSignedMm(value: number): string {
  const formatted = value.toFixed(1);
  return value > 0 ? `+${formatted} mm` : `${formatted} mm`;
}

export function LivePreview() {
  const [productName, setProductName] = useState('Café em grãos 250 g');
  const [barcodeValue, setBarcodeValue] = useState(SAMPLE_CODE);
  const [labelSize, setLabelSize] = useState<keyof typeof formats>('60x40');
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const paperRef = useRef<HTMLDivElement>(null);
  const format = formats[labelSize];
  const code = barcodeValue.trim() ? barcodeValue : '';
  const invalidCode = [...code].some((character) => {
    const point = character.codePointAt(0) ?? 0;
    return point < 32 || point > 126;
  });
  const hasOffset = offsetX !== 0 || offsetY !== 0;

  function changeFormat(size: keyof typeof formats) {
    setLabelSize(size);
    const paper = paperRef.current;
    if (!paper?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    paper.getAnimations().forEach(animation => animation.cancel());
    paper.animate(
      [{ opacity: 0.75, transform: 'scale(.97)' }, { opacity: 1, transform: 'scale(1)' }],
      { duration: 180, easing: 'cubic-bezier(.23, 1, .32, 1)' }
    );
  }

  return (
    <section className="fp-wrap fp-demo-section" id="editor-vivo" aria-label="Bancada interativa de etiqueta" tabIndex={-1}>
      <div className="fp-demo__heading">
        <span>01 / PRÉVIA</span>
        <h2>Teste uma etiqueta.</h2>
      </div>
      <div className="fp-demo">
        <div className="fp-demo__stage">
          <div className="fp-demo__ruler-bar" aria-hidden="true">
            <div className="fp-demo__ticks">
              {format.ticks.map((tick) => (
                <span key={tick}>{tick} mm</span>
              ))}
            </div>
            <span className="fp-demo__offset-readout" data-testid="fp-demo-offset-readout">
              ΔX {formatSignedMm(offsetX)} · ΔY {formatSignedMm(offsetY)}
            </span>
          </div>

          <div className="fp-demo__canvas studio-canvas-bg">
            <div
              ref={paperRef}
              className="fp-demo__paper paper-shadow"
              style={{ width: `${format.width}mm`, aspectRatio: `${format.width} / ${format.height}` }}
            >
              <span className="fp-demo__cross fp-demo__cross--tl" aria-hidden="true">+</span>
              <span className="fp-demo__cross fp-demo__cross--tr" aria-hidden="true">+</span>
              <span className="fp-demo__cross fp-demo__cross--bl" aria-hidden="true">+</span>
              <span className="fp-demo__cross fp-demo__cross--br" aria-hidden="true">+</span>
              <div
                className="fp-demo__paper-content"
                style={{ transform: `translate(${offsetX}mm, ${offsetY}mm)` }}
              >
                <div className="fp-demo__paper-head">
                  <span>PRODUTO</span>
                  <span>{format.label}</span>
                </div>
                <strong>{productName.trim().replace(/(\d) (g|kg|ml|L)$/i, '$1\u00a0$2') || 'Etiqueta sem título'}</strong>
                {code && !invalidCode && <BarcodeSvg value={code} width={1.6} height={32} fontSize={10} />}
              </div>
            </div>
          </div>

          <div className="fp-demo__stage-foot">
            <span>{format.width} mm × {format.height} mm</span>
            <span>Prévia ilustrativa</span>
          </div>
        </div>

        <div className="fp-demo__controls">
          <div className="fp-demo__field">
            <label htmlFor="fp-demo-product">Nome do produto</label>
            <input
              className="fp-input"
              id="fp-demo-product"
              type="text"
              value={productName}
              maxLength={32}
              onChange={(event) => setProductName(event.target.value)}
            />
          </div>

          <div className="fp-demo__field">
            <label htmlFor="fp-demo-code">Código de barras</label>
            <input
              className="fp-input"
              id="fp-demo-code"
              type="text"
              value={barcodeValue}
              maxLength={18}
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              aria-invalid={invalidCode || undefined}
              aria-describedby={invalidCode ? 'fp-demo-code-error' : undefined}
              onChange={(event) => setBarcodeValue(event.target.value)}
            />
            <div className="fp-demo__error-slot">
              {invalidCode && (
                <p className="fp-demo__error" id="fp-demo-code-error" role="status">
                  Use letras sem acento, números ou símbolos como hífen.
                </p>
              )}
            </div>
          </div>

          <div className="fp-demo__field">
            <label htmlFor="fp-demo-size">Formato da etiqueta</label>
            <select
              className="fp-select"
              id="fp-demo-size"
              value={labelSize}
              onChange={(event) => changeFormat(event.target.value as keyof typeof formats)}
            >
              <option value="60x40">Térmica 60 × 40 mm</option>
              <option value="100x50">Térmica 100 × 50 mm</option>
            </select>
          </div>

          <hr className="fp-demo__rule" />

          <div className="fp-demo__offset-stack">
            <div className="fp-demo__offset-head">
              <span>Calibração de tração</span>
              <button
                type="button"
                id="fp-demo-offset-reset"
                className="fp-demo__reset"
                disabled={!hasOffset}
                onClick={() => {
                  setOffsetX(0);
                  setOffsetY(0);
                }}
              >
                <RotateCcw aria-hidden="true" />
                Zerar offset
              </button>
            </div>

            <div className="fp-demo__offset-row">
              <div className="fp-demo__offset-label">
                <label htmlFor="fp-demo-offset-x">Offset X</label>
                <output htmlFor="fp-demo-offset-x">{formatSignedMm(offsetX)}</output>
              </div>
              <input
                id="fp-demo-offset-x"
                type="range"
                min={-5}
                max={5}
                step={0.5}
                value={offsetX}
                onChange={(event) => setOffsetX(Number(event.target.value))}
              />
            </div>

            <div className="fp-demo__offset-row">
              <div className="fp-demo__offset-label">
                <label htmlFor="fp-demo-offset-y">Offset Y</label>
                <output htmlFor="fp-demo-offset-y">{formatSignedMm(offsetY)}</output>
              </div>
              <input
                id="fp-demo-offset-y"
                type="range"
                min={-5}
                max={5}
                step={0.5}
                value={offsetY}
                onChange={(event) => setOffsetY(Number(event.target.value))}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
