import type { CSSProperties, ReactNode } from 'react';
import { Inbox, LoaderCircle, RefreshCw, TriangleAlert, type LucideIcon } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Button } from './button';

export function Loading({ label = 'Carregando...', className }: { label?: string; className?: string }) {
  return <div role="status" className={cn('loading-state', className)}>
    <LoaderCircle size={27} strokeWidth={1.6} className="spinner text-accent" aria-hidden="true" />
    <span>{label}</span>
  </div>;
}

export function Skeleton({ className, style }: { className?: string; style?: CSSProperties }) {
  return <div aria-hidden="true" className={cn('skeleton', className)} style={style} />;
}

export function PageSkeleton() {
  return <div className="page-skeleton" role="status" aria-label="Carregando pagina">
    <Skeleton style={{ width: 220, height: 28 }} /><Skeleton style={{ width: 'min(340px, 85%)', height: 13, marginTop: 14 }} />
    <Skeleton style={{ width: '100%', height: 220, marginTop: 40 }} />
    <Skeleton style={{ width: '80%', height: 16, marginTop: 30 }} /><Skeleton style={{ width: '60%', height: 16, marginTop: 18 }} />
    <span className="sr-only">Carregando p&aacute;gina</span>
  </div>;
}

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: LucideIcon;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, icon: Icon = Inbox, action, className }: EmptyStateProps) {
  return <div className={cn('empty-state', className)}>
    <div className="state-icon"><Icon size={28} strokeWidth={1.35} aria-hidden="true" /></div>
    <h3>{title}</h3><p>{description}</p>{action && <div className="state-action">{action}</div>}
  </div>;
}

export function ErrorState({
  title = 'Algo n\u00e3o saiu como esperado',
  description = 'N\u00e3o foi poss\u00edvel concluir esta a\u00e7\u00e3o. Tente novamente.',
  onRetry,
}: { title?: string; description?: string; onRetry?: () => void }) {
  return <div role="alert" className="empty-state error-state">
    <div className="state-icon"><TriangleAlert size={28} strokeWidth={1.4} aria-hidden="true" /></div>
    <h3>{title}</h3><p>{description}</p>
    {onRetry && <Button variant="secondary" onClick={onRetry}><RefreshCw size={15} />Tentar novamente</Button>}
  </div>;
}