import { useId, useRef } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';

export interface TabItem<T extends string> { value: T; label: string; count?: number }

export function Tabs<T extends string>({
  items, value, onChange, label, panelId,
}: { items: TabItem<T>[]; value: T; onChange: (value: T) => void; label: string; panelId?: string }) {
  const id = useId();
  const tabRootId = panelId ?? id;
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  return <div className="tabs" role="tablist" aria-label={label}>
    {items.map((item, index) => <button key={item.value} ref={(element) => { refs.current[index] = element; }}
      type="button" role="tab" id={`${tabRootId}-tab-${item.value}`} aria-controls={panelId} aria-selected={value === item.value} tabIndex={value === item.value ? 0 : -1}
      className={cn('tab', value === item.value && 'tab-active')} onClick={() => onChange(item.value)}
      onKeyDown={(event) => {
        let next: number | undefined;
        if (event.key === 'ArrowRight') next = (index + 1) % items.length;
        if (event.key === 'ArrowLeft') next = (index - 1 + items.length) % items.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = items.length - 1;
        if (next === undefined) return;
        event.preventDefault(); onChange(items[next].value); refs.current[next]?.focus();
      }}>
      {item.label}{item.count !== undefined && <span className="tab-count">{item.count}</span>}
      {value === item.value && <motion.span layoutId={`tab-indicator-${id}`} className="tab-indicator" />}
    </button>)}
  </div>;
}