import { createContext, useCallback, useContext, type ReactNode } from 'react';
import { usePersistentState } from '../hooks/use-persistent-state';
import type { PlatformNotification } from '../types/platform';

type NewNotification = Pick<PlatformNotification, 'title' | 'description'> & { kind?: PlatformNotification['kind'] };

function isNotifications(value: unknown): value is PlatformNotification[] {
  return Array.isArray(value) && value.every((item: unknown) => {
    if (!item || typeof item !== 'object') return false;
    const record = item as Partial<PlatformNotification>;
    return typeof record.id === 'string' && typeof record.title === 'string'
      && typeof record.description === 'string' && typeof record.read === 'boolean'
      && typeof record.createdAt === 'string' && Number.isFinite(Date.parse(record.createdAt))
      && (record.kind === 'system' || record.kind === 'update');
  });
}

interface NotificationContextValue {
  notifications: PlatformNotification[];
  unreadCount: number;
  addNotification: (notification: NewNotification) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  clearNotifications: () => void;
  removeNotification: (id: string) => void;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = usePersistentState<PlatformNotification[]>(
    'agrosphere.notifications',
    () => [{
      id: 'foundation-ready',
      title: 'Seu novo workspace est\u00e1 pronto',
      description: 'Conhe\u00e7a o AgroSphere\'OS. Uma nova identidade, navega\u00e7\u00e3o simplificada e uma base pronta para evoluir.',
      createdAt: new Date().toISOString(),
      read: false,
      kind: 'system',
    }],
    isNotifications,
  );

  const addNotification = useCallback((input: NewNotification) => {
    setNotifications((current) => [{
      ...input, id: crypto.randomUUID(), kind: input.kind ?? 'system',
      createdAt: new Date().toISOString(), read: false,
    }, ...current].slice(0, 100));
  }, [setNotifications]);
  const markRead = useCallback((id: string) => {
    setNotifications((current) => current.map((item) => item.id === id ? { ...item, read: true } : item));
  }, [setNotifications]);
  const markAllRead = useCallback(() => {
    setNotifications((current) => current.map((item) => ({ ...item, read: true })));
  }, [setNotifications]);
  const clearNotifications = useCallback(() => setNotifications([]), [setNotifications]);
  const removeNotification = useCallback((id: string) => {
    setNotifications((current) => current.filter((item) => item.id !== id));
  }, [setNotifications]);

  return (
    <NotificationContext.Provider value={{
      notifications, unreadCount: notifications.filter((item) => !item.read).length,
      addNotification, markRead, markAllRead, clearNotifications, removeNotification,
    }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) throw new Error('useNotifications must be used within NotificationProvider');
  return context;
}