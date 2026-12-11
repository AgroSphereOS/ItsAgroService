import { useId, useMemo, useState } from 'react';
import { Bell, CheckCheck, Search, Settings2, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageHeading } from '../components/ui/page-heading';
import { Button } from '../components/ui/button';
import { Tabs } from '../components/ui/tabs';
import { EmptyState } from '../components/ui/states';
import { ConfirmDialog } from '../components/ui/confirm-dialog';
import { NotificationItem } from '../components/platform/notification-item';
import { useNotifications } from '../providers/notification-provider';
import { useToast } from '../providers/toast-provider';
import { normalizeSearch } from '../utils/search';

type NotificationFilter = 'all' | 'unread';

export default function NotificationsPage() {
  const { notifications, unreadCount, markRead, markAllRead, clearNotifications, removeNotification } = useNotifications();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<NotificationFilter>('all');
  const [search, setSearch] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const panelId = useId();
  const filtered = useMemo(() => notifications.filter((item) => {
    const haystack = normalizeSearch(`${item.title} ${item.description}`);
    const query = normalizeSearch(search);
    return (filter === 'all' || !item.read) && haystack.includes(query);
  }), [notifications, filter, search]);

  return <>
    <PageHeading title={'Central de notifica\u00e7\u00f5es'} description={'As novidades do seu workspace, em um s\u00f3 lugar.'}
      action={<Button variant="secondary" size="sm" onClick={() => navigate('/configuracoes/notificacoes')}><Settings2 size={15} />Prefer&ecirc;ncias</Button>} />
    <div className="notification-page-toolbar"><Tabs<NotificationFilter> panelId={panelId} label="Filtrar notificacoes" value={filter} onChange={setFilter}
      items={[{ value: 'all', label: 'Todas', count: notifications.length }, { value: 'unread', label: 'N\u00e3o lidas', count: unreadCount }]} />
      <div className="notification-toolbar-actions"><Button variant="ghost" size="sm" disabled={!unreadCount} onClick={() => {
        markAllRead(); toast({ title: 'Voc\u00ea est\u00e1 em dia.', description: 'Todas as notifica\u00e7\u00f5es foram marcadas como lidas.' });
      }}><CheckCheck size={16} />Marcar todas como lidas</Button></div>
    </div>
    <div className="notification-search-row"><div className="search-input"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={'Buscar notifica\u00e7\u00f5es...'} aria-label="Buscar notificacoes" /></div>
      <Button variant="ghost" size="sm" disabled={!notifications.length} onClick={() => setConfirmClear(true)}><Trash2 size={15} />Limpar central</Button></div>
    <div className="notifications-list" role="tabpanel" id={panelId} aria-labelledby={`${panelId}-tab-${filter}`}>
      {filtered.length ? filtered.map((item) => <NotificationItem key={item.id} notification={item} onMarkRead={markRead} onRemove={removeNotification} />)
        : <EmptyState icon={search ? Search : Bell} title={search ? 'Nenhum resultado por aqui' : filter === 'unread' ? 'Voc\u00ea est\u00e1 em dia' : 'Tudo tranquilo por aqui'}
          description={search ? 'Tente outra palavra ou limpe sua busca.' : 'Quando houver uma novidade, voc\u00ea vai encontr\u00e1-la neste espa\u00e7o.'}
          action={search ? <Button variant="secondary" onClick={() => setSearch('')}>Limpar busca</Button> : <Button variant="secondary" onClick={() => navigate('/')}>Voltar ao workspace</Button>} />}
    </div>
    <p className="local-data-note"><Bell size={14} />Notifica&ccedil;&otilde;es locais da plataforma. Nenhum servi&ccedil;o externo conectado.</p>
    <ConfirmDialog open={confirmClear} onClose={() => setConfirmClear(false)} title={'Limpar a central de notifica\u00e7\u00f5es?'}
      description={'Todas as notifica\u00e7\u00f5es deste navegador ser\u00e3o removidas. Esta a\u00e7\u00e3o n\u00e3o pode ser desfeita.'} confirmLabel="Sim, limpar central"
      onConfirm={() => { clearNotifications(); toast({ title: 'Central limpa', description: 'As notifica\u00e7\u00f5es locais foram removidas.' }); }} />
  </>;
}