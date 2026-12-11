import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { IconButton } from './button';
import { cn } from '../../utils/cn';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'dialog' | 'drawer' | 'navigation';
  hideHeader?: boolean;
  role?: 'dialog' | 'alertdialog';
  className?: string;
}

const focusableSelector = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]';
const modalStack: symbol[] = [];
let originalOverflow = '';
let originalRootInert = false;

export function Modal({
  open, onClose, title, description, children, footer, size = 'md', variant = 'dialog',
  hideHeader = false, role = 'dialog', className,
}: ModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const stackToken = useRef(Symbol('agrosphere-dialog')).current;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const root = document.getElementById('root');
    if (!modalStack.length) {
      originalOverflow = document.body.style.overflow;
      originalRootInert = root?.inert ?? false;
      document.body.style.overflow = 'hidden';
      if (root) root.inert = true;
    }
    modalStack.push(stackToken);
    const frame = requestAnimationFrame(() => {
      if (modalStack[modalStack.length - 1] !== stackToken) return;
      const first = panel.current?.querySelector<HTMLElement>('[data-autofocus]')
        ?? Array.from(panel.current?.querySelectorAll<HTMLElement>(focusableSelector) ?? [])
          .find((element) => element.tabIndex >= 0 && element.getClientRects().length > 0);
      (first ?? panel.current)?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (modalStack[modalStack.length - 1] !== stackToken) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
      }
      if (event.key !== 'Tab' || !panel.current) return;
      const elements = Array.from(panel.current.querySelectorAll<HTMLElement>(focusableSelector))
        .filter((element) => element.tabIndex >= 0 && element.getClientRects().length > 0);
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (!first) { event.preventDefault(); panel.current.focus(); return; }
      if (!panel.current.contains(document.activeElement)) {
        event.preventDefault(); (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', handleKeyDown);
      const wasTop = modalStack[modalStack.length - 1] === stackToken;
      const index = modalStack.indexOf(stackToken);
      if (index >= 0) modalStack.splice(index, 1);
      if (!modalStack.length) {
        document.body.style.overflow = originalOverflow;
        if (root) root.inert = originalRootInert;
      }
      if (wasTop && previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [open, stackToken]);

  return createPortal(
    <AnimatePresence>
      {open && <motion.div className={cn('modal-layer', `modal-layer-${variant}`)}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
        <div className="modal-backdrop" aria-hidden="true" onClick={onClose} />
        <motion.div ref={panel} tabIndex={-1} role={role} aria-modal="true"
          aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined}
          className={cn('modal-panel', `modal-${size}`, `modal-${variant}`, className)}
          initial={variant === 'dialog' ? { y: 12, scale: 0.98 } : { x: variant === 'navigation' ? -40 : 40 }}
          animate={{ y: 0, x: 0, scale: 1 }} exit={variant === 'dialog' ? { y: 6 } : { x: variant === 'navigation' ? -40 : 40 }}
          transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}>
          {hideHeader ? <><h2 id={titleId} className="sr-only">{title}</h2>{description && <p id={descriptionId} className="sr-only">{description}</p>}</> : (
            <div className="modal-header">
              <div><h2 id={titleId}>{title}</h2>{description && <p id={descriptionId}>{description}</p>}</div>
              <IconButton icon={X} label="Fechar janela" onClick={onClose} />
            </div>
          )}
          <div className="modal-body">{children}</div>
          {footer && <div className="modal-footer">{footer}</div>}
        </motion.div>
      </motion.div>}
    </AnimatePresence>,
    document.body,
  );
}