"use client";
import { useEffect, useRef, type ReactNode } from 'react';

export default function Modal({ children, labelId, className = '', onClose, fallbackFocusId }: { children: ReactNode; labelId: string; className?: string; onClose: () => void; fallbackFocusId?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    dialog.showModal(); document.body.style.overflow = 'hidden';
    return () => {
      dialog.close(); document.body.style.overflow = overflow;
      if (previous && previous !== document.body && previous.isConnected) previous.focus();
      else if (fallbackFocusId) document.getElementById(fallbackFocusId)?.focus();
    };
  }, [fallbackFocusId]);
  return <dialog ref={ref} className={`accessible-modal ${className}`} aria-labelledby={labelId} onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>{children}</dialog>;
}
