import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, CornerDownLeft, Search } from 'lucide-react';
import { Modal } from '../ui/modal';
import { EmptyState } from '../ui/states';
import { cn } from '../../utils/cn';
import { normalizeSearch } from '../../utils/search';
import type { PlatformCommand } from '../../types/platform';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  commands: PlatformCommand[];
}

export function CommandPalette({ open, onClose, commands }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const listId = useId();
  const filtered = useMemo(() => {
    const tokens = normalizeSearch(query).split(/\s+/).filter(Boolean);
    return commands.filter((command) => {
      const searchable = normalizeSearch([command.group, command.label, command.description ?? '', ...(command.keywords ?? [])].join(' '));
      return tokens.every((token) => searchable.includes(token));
    });
  }, [commands, query]);
  const selectedCommand = filtered[selected];

  useEffect(() => { if (open) { setQuery(''); setSelected(0); } }, [open]);
  useEffect(() => {
    if (open) list.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [selected, open, query]);

  const selectCommand = (command: PlatformCommand) => { onClose(); command.onSelect(); };

  return <Modal open={open} onClose={onClose} title="Busca de comandos" hideHeader className="command-panel" size="lg">
    <div className="command-search">
      <Search size={22} strokeWidth={1.7} aria-hidden="true" />
      <input data-autofocus role="combobox" aria-label="Buscar paginas e comandos" autoComplete="off"
        aria-controls={listId} aria-expanded="true" aria-autocomplete="list"
        aria-activedescendant={selectedCommand ? `${listId}-${selectedCommand.id}` : undefined}
        placeholder={'Busque uma fun\u00e7\u00e3o, inclusive pelo nome antigo...'} value={query}
        onChange={(event) => { setQuery(event.target.value); setSelected(0); }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            if (filtered.length) setSelected((current) => (current + (event.key === 'ArrowDown' ? 1 : -1) + filtered.length) % filtered.length);
          }
          if (event.key === 'Enter' && selectedCommand) { event.preventDefault(); selectCommand(selectedCommand); }
        }} />
      <button type="button" className="keyboard-key command-escape" aria-label="Fechar busca" onClick={onClose}>Esc</button>
    </div>
    <div ref={list} className="command-results" id={listId} role="listbox" aria-label="Comandos disponiveis">
      {filtered.map((command, index) => <div key={command.id}>
        {(index === 0 || filtered[index - 1].group !== command.group) && <div className="command-group">{command.group}</div>}
        <button type="button" id={`${listId}-${command.id}`} role="option" aria-selected={selected === index}
          tabIndex={-1} className={cn('command-result', selected === index && 'command-selected')}
          onMouseMove={() => setSelected(index)} onClick={() => selectCommand(command)}>
          <command.icon size={19} strokeWidth={1.6} aria-hidden="true" />
          <span><strong>{command.label}</strong>{command.description && <small>{command.description}</small>}</span>
          {selected === index && <CornerDownLeft size={16} className="command-enter" aria-hidden="true" />}
        </button>
      </div>)}
      {!filtered.length && <EmptyState icon={Search} title="Nenhum comando encontrado"
        description={'Tente buscar por uma p\u00e1gina, um tema ou uma a\u00e7\u00e3o.'} />}
    </div>
    <div className="command-footer"><span><kbd><ArrowUp size={11} /></kbd><kbd><ArrowDown size={11} /></kbd> navegar</span>
      <span><kbd><CornerDownLeft size={11} /></kbd> abrir</span><span className="command-brand">IT'S AgroService<span className="command-brand-dev"> · powered by AgroSphere'OS</span></span></div>
  </Modal>;
}