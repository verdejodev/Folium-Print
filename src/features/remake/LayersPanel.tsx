import { useState, type DragEvent, type ReactNode } from 'react';
import {
  Circle, Eye, EyeOff, Folder, Image as ImageIcon, Lock, Minus, PenTool, Shapes,
  Square, Type, Unlock,
} from 'lucide-react';
import styles from './Editor.module.css';

const OBJECT_NAMES: Record<string, string> = {
  svg: 'SVG',
  g: 'Grupo',
  text: 'Texto',
  rect: 'Retângulo',
  circle: 'Círculo',
  ellipse: 'Elipse',
  image: 'Imagem',
  path: 'Caminho',
  polygon: 'Polígono',
  polyline: 'Polilinha',
  line: 'Linha',
  use: 'Referência',
};

function layerIcon(tag: string) {
  switch (tag) {
    case 'text': return <Type aria-hidden="true" />;
    case 'rect': return <Square aria-hidden="true" />;
    case 'circle':
    case 'ellipse': return <Circle aria-hidden="true" />;
    case 'line': return <Minus aria-hidden="true" />;
    case 'image': return <ImageIcon aria-hidden="true" />;
    case 'path': return <PenTool aria-hidden="true" />;
    case 'g':
    case 'svg': return <Folder aria-hidden="true" />;
    default: return <Shapes aria-hidden="true" />;
  }
}

function textSummary(element: Element): string {
  const stored = element.getAttribute('data-folium-text');
  if (stored !== null) return stored.split('\n')[0] ?? '';
  return (element.textContent ?? '').split('\n')[0] ?? '';
}

export interface LayersPanelProps {
  root: Element;
  selected: string;
  onSelect: (id: string) => void;
  onToggleVisibility: (id: string) => void;
  onToggleLock: (id: string) => void;
  onReorderById: (draggedId: string, targetId: string, position: 'before' | 'after') => void;
}

export function LayersPanel({
  root,
  selected,
  onSelect,
  onToggleVisibility,
  onToggleLock,
  onReorderById,
}: LayersPanelProps) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<{ id: string; position: 'before' | 'after' } | null>(null);

  function renderList(parent: Element): ReactNode {
    return Array.from(parent.children).flatMap((child) => {
      const name = OBJECT_NAMES[child.localName];
      const id = child.getAttribute('data-folium-id');
      if (!name || !id) return [];

      if (child.hasAttribute('data-folium-cell')) {
        return [
          <li key={id} className={styles.layerGroup}>
            <span className={styles.layerCellLabel}>Célula da grade</span>
            <ul>{renderList(child)}</ul>
          </li>,
        ];
      }

      const label = child.localName === 'text'
        ? child.getAttribute('data-folium-label') || textSummary(child)
        : child.getAttribute('id');
      const hidden = child.getAttribute('display') === 'none';
      const locked = child.getAttribute('data-folium-locked') === 'true';
      const isDropBefore = dropTarget?.id === id && dropTarget.position === 'before';
      const isDropAfter = dropTarget?.id === id && dropTarget.position === 'after';

      return [
        <li
          key={id}
          className={[
            styles.layerRow,
            isDropBefore ? styles.dropBefore : '',
            isDropAfter ? styles.dropAfter : '',
          ].filter(Boolean).join(' ')}
          draggable
          onDragStart={(event: DragEvent<HTMLLIElement>) => {
            event.stopPropagation();
            setDraggedId(id);
            event.dataTransfer.effectAllowed = 'move';
            event.dataTransfer.setData('text/plain', id);
          }}
          onDragOver={(event: DragEvent<HTMLLIElement>) => {
            if (!draggedId || draggedId === id) return;
            event.preventDefault();
            event.stopPropagation();
            const rect = event.currentTarget.getBoundingClientRect();
            const position = event.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
            setDropTarget({ id, position });
          }}
          onDragLeave={() => {
            if (dropTarget?.id === id) setDropTarget(null);
          }}
          onDrop={(event: DragEvent<HTMLLIElement>) => {
            event.preventDefault();
            event.stopPropagation();
            const sourceId = draggedId || event.dataTransfer.getData('text/plain');
            if (sourceId && sourceId !== id && dropTarget?.id === id) {
              onReorderById(sourceId, id, dropTarget.position);
            }
            setDraggedId(null);
            setDropTarget(null);
          }}
          onDragEnd={() => {
            setDraggedId(null);
            setDropTarget(null);
          }}
        >
          <div className={styles.layerItem}>
            <button
              type="button"
              className={styles.layerSelectBtn}
              aria-pressed={selected === id}
              data-locked={locked || undefined}
              data-hidden={hidden || undefined}
              onClick={() => onSelect(id)}
            >
              {layerIcon(child.localName)}
              <span className={styles.layerText}>{label ? `${name} · ${label}` : name}</span>
            </button>
            <button
              type="button"
              className={styles.layerIconBtn}
              aria-label={hidden ? `Mostrar ${name}` : `Ocultar ${name}`}
              title={hidden ? 'Mostrar camada' : 'Ocultar camada'}
              aria-pressed={hidden}
              onClick={() => onToggleVisibility(id)}
            >
              {hidden ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
            </button>
            <button
              type="button"
              className={styles.layerIconBtn}
              aria-label={locked ? `Desbloquear ${name}` : `Bloquear ${name}`}
              title={locked ? 'Desbloquear camada' : 'Bloquear camada'}
              aria-pressed={locked}
              onClick={() => onToggleLock(id)}
            >
              {locked ? <Lock aria-hidden="true" /> : <Unlock aria-hidden="true" />}
            </button>
          </div>
          {(child.localName === 'g' || child.localName === 'svg') && <ul>{renderList(child)}</ul>}
        </li>,
      ];
    });
  }

  return root.querySelector('[data-folium-id]')
    ? <ul className={styles.layers}>{renderList(root)}</ul>
    : <p>Insira um elemento pela barra de ferramentas ou arraste uma imagem para o palco.</p>;
}
