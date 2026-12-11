import { useEffect, useState } from 'react';
import { Cloud, RefreshCw, Wifi } from 'lucide-react';
import { cn } from '../../utils/cn';

interface LiveBadgeProps {
  updated: number;
  context: string;
  label?: string;
  className?: string;
  onRefresh?: () => void;
  /** true quando a sincronização com o banco Neon está ativa. */
  cloud?: boolean;
}

/**
 * Indicador de atualização dos dados.
 *
 * Mostra quando o conjunto de dados foi alterado e permite atualizar
 * os indicadores da tela com um clique.
 */
export function LiveBadge({ updated, context, label = 'Dados atualizados', className, onRefresh, cloud = false }: LiveBadgeProps) {
  const [pulsando, setPulsando] = useState(false);

  useEffect(() => {
    setPulsando(true);
    const timer = setTimeout(() => setPulsando(false), 900);
    return () => clearTimeout(timer);
  }, [updated]);

  return (
    <div className={cn('live-badge', className)} role="status" aria-live="polite">
      <span className={cn('live-badge-icon', pulsando && 'is-pulsing')}>
        <Wifi size={13} strokeWidth={1.8} />
      </span>
      <span className="live-badge-copy">
        <strong>{label}</strong>
        <small>{context}</small>
      </span>
      {cloud && (
        <span className="live-cloud" title="Sincronizado com o banco de dados">
          <Cloud size={11} strokeWidth={2} /> Nuvem
        </span>
      )}
      {onRefresh && (
        <button type="button" className="live-badge-refresh" onClick={onRefresh} aria-label="Atualizar dados">
          <RefreshCw size={13} />
        </button>
      )}
    </div>
  );
}
