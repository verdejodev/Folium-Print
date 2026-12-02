import { useEffect, useRef } from 'react';

interface UseKeyboardShortcutsOptions {
  onPrint: () => void;
  onNextTemplate: () => void;
  onToggleShortcutsModal: () => void;
  onToggleLeftSidebar?: () => void;
  onToggleRightSidebar?: () => void;
  onToggleFocusMode?: () => void;
  onCloseFile?: () => void;
  onToggleHome?: () => void;
  onToggleStudioMode?: () => void;
  isModalOpen: boolean;
  onCloseModal: () => void;
}

function isEditableElement(target: EventTarget | null): boolean {
  const el = (target as HTMLElement | null) ?? (document.activeElement as HTMLElement | null);
  if (!el) return false;
  return (
    el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement ||
    el.isContentEditable
  );
}

export const useKeyboardShortcuts = (options: UseKeyboardShortcutsOptions) => {
  const optionsRef = useRef(options);

  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const {
        onPrint,
        onNextTemplate,
        onToggleShortcutsModal,
        onToggleLeftSidebar,
        onToggleRightSidebar,
        onToggleFocusMode,
        onCloseFile,
        onToggleHome,
        onToggleStudioMode,
        isModalOpen,
        onCloseModal,
      } = optionsRef.current;

      if (isModalOpen && e.key === 'Escape') {
        e.preventDefault();
        onCloseModal();
        return;
      }

      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      const editingText = isEditableElement(e.target);

      // Ctrl/Cmd + H -> Toggle Home / Dashboard
      if (mod && key === 'h' && onToggleHome) {
        e.preventDefault();
        onToggleHome();
        return;
      }

      // Ctrl/Cmd + W -> Fechar arquivo aberto
      if (mod && key === 'w' && onCloseFile) {
        e.preventDefault();
        onCloseFile();
        return;
      }

      // Ctrl/Cmd + P -> Trigger Print
      if (mod && key === 'p') {
        e.preventDefault();
        onPrint();
        return;
      }

      // Ctrl/Cmd + Shift + F -> Toggle Focus Mode
      if (mod && (e.shiftKey || e.altKey) && key === 'f' && onToggleFocusMode) {
        e.preventDefault();
        onToggleFocusMode();
        return;
      }

      // Ctrl/Cmd + E -> Alternar Modo Impressão / Design
      if (mod && key === 'e' && onToggleStudioMode) {
        e.preventDefault();
        onToggleStudioMode();
        return;
      }

      // Ctrl/Cmd + B -> Toggle Left Sidebar (preserva atalho tipográfico em inputs)
      if (mod && key === 'b' && !editingText && onToggleLeftSidebar) {
        e.preventDefault();
        onToggleLeftSidebar();
        return;
      }

      // Ctrl/Cmd + I -> Toggle Right Inspector (preserva atalho em inputs)
      if (mod && key === 'i' && !editingText && onToggleRightSidebar) {
        e.preventDefault();
        onToggleRightSidebar();
        return;
      }

      // Ctrl/Cmd + Enter -> Trigger Print
      if (mod && e.key === 'Enter') {
        e.preventDefault();
        onPrint();
        return;
      }

      // Ctrl/Cmd + T -> Cycle Template
      if (mod && key === 't' && !editingText) {
        e.preventDefault();
        onNextTemplate();
        return;
      }

      // F1 ou Shift + ? -> Toggle Shortcuts Help (nunca dispara ao digitar '?' em campos de texto)
      if (!editingText && (e.key === 'F1' || (e.shiftKey && e.key === '?'))) {
        e.preventDefault();
        onToggleShortcutsModal();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
};
