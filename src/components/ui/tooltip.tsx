import { cloneElement, useId, useLayoutEffect, useRef, useState, type ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '../../utils/cn';

interface TooltipProps {
  content: string;
  children: ReactElement<{ 'aria-describedby'?: string }>;
  side?: 'top' | 'bottom' | 'right';
  className?: string;
}

export function Tooltip({ content, children, side = 'top', className }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const anchor = useRef<HTMLSpanElement>(null);
  const tooltip = useRef<HTMLSpanElement>(null);
  const [position, setPosition] = useState({ left: 0, top: 0 });

  useLayoutEffect(() => {
    if (!open) return;
    const updatePosition = () => {
      if (!anchor.current || !tooltip.current) return;
      const rect = anchor.current.getBoundingClientRect();
      const size = tooltip.current.getBoundingClientRect();
      let left = rect.left + (rect.width - size.width) / 2;
      let top = side === 'bottom' ? rect.bottom + 8 : rect.top - size.height - 8;
      if (side === 'right') { left = rect.right + 9; top = rect.top + (rect.height - size.height) / 2; }
      setPosition({ left: Math.max(8, Math.min(left, window.innerWidth - size.width - 8)), top: Math.max(8, Math.min(top, window.innerHeight - size.height - 8)) });
    };
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, side, content]);
  return (
    <span ref={anchor} className={cn('tooltip-wrap', className)}
      onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) { event.stopPropagation(); setOpen(false); }
      }}>
      {cloneElement(children, { 'aria-describedby': open ? id : undefined })}
      {createPortal(<AnimatePresence>
        {open && <motion.span ref={tooltip} id={id} role="tooltip" className="tooltip-content"
          style={{ position: 'fixed', left: position.left, top: position.top, maxWidth: 'calc(100vw - 16px)', whiteSpace: 'normal' }}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
          {content}
        </motion.span>}
      </AnimatePresence>, document.body)}
    </span>
  );
}