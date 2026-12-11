import { Check, Sparkles, Trash2 } from 'lucide-react';
import type { PlatformNotification } from '../../types/platform';
import { IconButton } from '../ui/button';
import { Tooltip } from '../ui/tooltip';
import { cn } from '../../utils/cn';

function formatTime(value: string) {
  const date = new Date(value);
  const now = new Date();
  if (now.getTime() - date.getTime() < 60_000) return 'Agora';
  const time = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(date);
  if (date.toDateString() === now.toDateString()) return `Hoje, ${time}`;
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(date);
}

export function NotificationItem({
  notification, onMarkRead, onRemove, compact = false,
}: {
  notification: PlatformNotification;
  onMarkRead: (id: string) => void;
  onRemove?: (id: string) => void;
  compact?: boolean;
}) {
  return <article className={cn('notification-item', !notification.read && 'notification-unread', compact && 'notification-compact')}>
    <span className="notification-icon"><Sparkles size={19} strokeWidth={1.6} aria-hidden="true" /></span>
    <button type="button" className="notification-content" onClick={() => onMarkRead(notification.id)}
      aria-label={`${notification.title}. ${notification.read ? 'Lida' : 'Marcar como lida'}`}>
      <span className="notification-title">{notification.title}{!notification.read && <span className="unread-dot" />}</span>
      <span className="notification-description">{notification.description}</span>
      <span className="notification-meta"><span>{notification.kind === 'system' ? 'Sistema' : 'Atualiza\u00e7\u00e3o'}</span><span className="meta-dot" /><time dateTime={notification.createdAt}>{formatTime(notification.createdAt)}</time></span>
    </button>
    {!compact && <div className="notification-actions">
      {!notification.read && <Tooltip content="Marcar como lida"><IconButton icon={Check} label="Marcar como lida" onClick={() => onMarkRead(notification.id)} /></Tooltip>}
      {onRemove && <Tooltip content={'Remover notifica\u00e7\u00e3o'}><IconButton icon={Trash2} label="Remover notificacao" onClick={() => onRemove(notification.id)} /></Tooltip>}
    </div>}
  </article>;
}