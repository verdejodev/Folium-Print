import { useState } from 'react';

const TOTAL_CELLS = 21;
const INITIAL_START = 5;

export function A4SheetProof() {
  const [startPosition, setStartPosition] = useState(INITIAL_START);
  const remaining = TOTAL_CELLS + 1 - startPosition;

  return (
    <section className="fp-a4" id="folha-a4" aria-labelledby="fp-a4-title" tabIndex={-1}>
      <div className="fp-wrap fp-a4__layout">
        <div className="fp-a4__copy">
          <h2 id="fp-a4-title">Aproveite a<br /> folha até a<br /> última etiqueta.</h2>
          <p>
            Selecione a primeira etiqueta livre da folha A4.
          </p>
          <p className="fp-a4__status" role="status" aria-live="polite" data-testid="fp-a4-status">
            Posição inicial: {startPosition} · {remaining} de {TOTAL_CELLS} etiquetas aproveitadas
          </p>
        </div>

        <div className="fp-a4__workbench">
          <div className="fp-a4__sheet-head">
            <span>FOLHA A4 · 210 × 297 mm</span>
            <span>3 × 7</span>
          </div>
          <div className="fp-a4__grid" role="group" aria-label="Grade da folha A4 com 21 etiquetas">
            {Array.from({ length: TOTAL_CELLS }, (_, index) => {
              const position = index + 1;
              const state = position < startPosition ? 'used' : position === startPosition ? 'start' : 'ready';
              return (
                <button
                  key={position}
                  type="button"
                  className={`fp-a4__cell fp-a4__cell--${state}`}
                  aria-pressed={position === startPosition}
                  aria-label={`Iniciar impressão na posição ${position} de ${TOTAL_CELLS}`}
                  onClick={() => setStartPosition(position)}
                >
                  <span>{String(position).padStart(2, '0')}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
