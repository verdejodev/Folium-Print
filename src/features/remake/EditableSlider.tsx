import { useState } from 'react';
import styles from './Editor.module.css';

export interface EditableSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}

export function EditableSlider({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  onChange,
}: EditableSliderProps) {
  const [draft, setDraft] = useState(String(value));
  const [editing, setEditing] = useState(false);

  const clamped = Math.max(min, Math.min(max, Number.isFinite(value) ? value : min));

  function commitDraft() {
    setEditing(false);
    const parsed = parseFloat(draft);
    if (!Number.isFinite(parsed)) {
      setDraft(String(value));
      return;
    }
    const next = Math.max(min, Math.min(max, parsed));
    setDraft(String(next));
    if (next !== value) onChange(next);
  }

  return (
    <div className={styles.sliderField}>
      <div className={styles.sliderHeader}>
        <span>{label}</span>
        <span className={styles.sliderValueWrap}>
          <input
            type="number"
            aria-label={label}
            className={styles.sliderNumber}
            min={min}
            max={max}
            step={step}
            value={editing ? draft : value}
            onFocus={() => {
              setEditing(true);
              setDraft(String(value));
            }}
            onChange={(event) => setDraft(event.currentTarget.value)}
            onBlur={commitDraft}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur();
              if (event.key === 'Escape') {
                setEditing(false);
                setDraft(String(value));
                event.currentTarget.blur();
              }
            }}
          />
          {unit && <span className={styles.sliderUnit}>{unit}</span>}
        </span>
      </div>
      <input
        type="range"
        aria-label={`${label} (controle deslizante)`}
        className={styles.sliderRange}
        min={min}
        max={max}
        step={step}
        value={clamped}
        onChange={(event) => {
          const next = event.currentTarget.valueAsNumber;
          if (Number.isFinite(next)) onChange(next);
        }}
      />
    </div>
  );
}
