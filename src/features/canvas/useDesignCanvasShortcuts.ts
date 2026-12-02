import { useEffect } from 'react';
import { Template, TemplateField } from '../../types/template';

interface UseDesignCanvasShortcutsOptions {
  studioMode: 'print' | 'design';
  template: Template | null;
  widthMm: number;
  heightMm: number;
  selectedFieldKey: string | null;
  selectedField: TemplateField | null;
  editingInlineKey: string | null;
  isGestureActive: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onDuplicateField?: (field: TemplateField) => void;
  onRemoveField?: (key: string) => void;
  onSelectField: (key: string | null) => void;
  onCancelGesture: () => void;
  onCancelInlineEdit: () => void;
  onUpdateTemplateFields?: (fields: TemplateField[]) => void;
  onCommitTemplateFields?: (fields: TemplateField[]) => void;
}

export function useDesignCanvasShortcuts({
  studioMode,
  template,
  widthMm,
  heightMm,
  selectedFieldKey,
  selectedField,
  editingInlineKey,
  isGestureActive,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onDuplicateField,
  onRemoveField,
  onSelectField,
  onCancelGesture,
  onCancelInlineEdit,
  onUpdateTemplateFields,
  onCommitTemplateFields,
}: UseDesignCanvasShortcutsOptions) {
  useEffect(() => {
    if (studioMode !== 'design') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (e.key === 'Escape' && isGestureActive) {
        e.preventDefault();
        onCancelGesture();
        return;
      }

      const activeTag = document.activeElement?.tagName.toLowerCase();
      const isInputFocused =
        activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select';

      if (editingInlineKey || isInputFocused) {
        if (e.key === 'Escape' && editingInlineKey) {
          e.preventDefault();
          onCancelInlineEdit();
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        if (canUndo && onUndo) onUndo();
        return;
      }

      if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        e.preventDefault();
        if (canRedo && onRedo) onRedo();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        if (selectedField && onDuplicateField) {
          e.preventDefault();
          onDuplicateField(selectedField);
        }
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedFieldKey && onRemoveField) {
          e.preventDefault();
          onRemoveField(selectedFieldKey);
        }
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        onSelectField(null);
        return;
      }

      if (
        ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) &&
        selectedField &&
        onUpdateTemplateFields &&
        template
      ) {
        if (selectedField.locked) return;
        e.preventDefault();
        const step = e.shiftKey ? 0.2 : e.altKey ? 5.0 : 1.0;
        let deltaX = 0;
        let deltaY = 0;
        if (e.key === 'ArrowLeft') deltaX = -step;
        if (e.key === 'ArrowRight') deltaX = step;
        if (e.key === 'ArrowUp') deltaY = -step;
        if (e.key === 'ArrowDown') deltaY = step;

        const curX = selectedField.xMm ?? 0;
        const curY = selectedField.yMm ?? 0;
        const curW = selectedField.widthMm ?? 30;
        const curH = selectedField.heightMm ?? 8;

        const nextX = Math.max(0, Math.min(widthMm - curW, Math.round((curX + deltaX) * 10) / 10));
        const nextY = Math.max(0, Math.min(heightMm - curH, Math.round((curY + deltaY) * 10) / 10));

        const nextFields = template.fields.map((f) =>
          f.key === selectedField.key ? { ...f, xMm: nextX, yMm: nextY } : f
        );
        onCommitTemplateFields?.(nextFields);
        onUpdateTemplateFields(nextFields);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    studioMode,
    editingInlineKey,
    isGestureActive,
    selectedFieldKey,
    selectedField,
    canUndo,
    canRedo,
    onUndo,
    onRedo,
    onDuplicateField,
    onRemoveField,
    onSelectField,
    onCancelGesture,
    onCancelInlineEdit,
    onUpdateTemplateFields,
    onCommitTemplateFields,
    template,
    widthMm,
    heightMm,
  ]);
}
