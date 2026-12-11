import { Bell, CheckCheck, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../../providers/notification-provider';
import { Modal } from '../ui/modal';
import { Button } from '../ui/button';
import { EmptyState } from '../ui/states';
import { NotificationItem } from './notification-item';

export function NotificationDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { notifications, unreadCount, markAllRead, markRead } = useNotifications();
  const navigate = useNavigate();
  return <Modal open={open} onClose={onClose} title={'Notifica\u00e7\u00f5es'} variant="drawer" className="notification-drawer"
    description={unreadCount ? `${unreadCount} ${unreadCount === 1 ? 'novidade para voc\u00ea' : 'novidades para voc\u00ea'}` : 'Voc\u00ea est\u00e1 em dia.'}
    footer={<Button variant="secondary" className="full-width" onClick={() => { onClose(); navigate('/notificacoes'); }}>Abrir central de notifica&ccedil;&otilde;es<ArrowRight size={16} /></Button>}>
    {unreadCount > 0 && <div className="drawer-toolbar"><Button variant="ghost" size="sm" onClick={markAllRead}><CheckCheck size={16} />Marcar todas como lidas</Button></div>}
    {notifications.length ? notifications.slice(0, 6).map((item) => <NotificationItem key={item.id} notification={item} onMarkRead={markRead} compact />)
      : <EmptyState icon={Bell} title="Tudo tranquilo por aqui" description={'As novidades da plataforma aparecer\u00e3o neste espa\u00e7o.'} />}
  </Modal>;
}