import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCheck, CircleAlert, CircleCheck, Info, X } from 'lucide-react';
import type { ToastKind, ToastMessage } from '../types/platform';
import { useWorkspace } from './workspace-provider';

type ToastInput = Omit<ToastMessage, 'id' | 'kind'> & { kind?: ToastKind };
interface ToastContextValue { toast: (input: ToastInput) => void; dismiss: (id: string) => void }
const ToastContext = createContext<ToastContextValue | null>(null);
const icons = { success: CircleCheck, info: Info, warning: CircleAlert, error: CircleAlert };

export function ToastProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<ToastMessage[]>([]);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const { preferences } = useWorkspace();

  const dismiss = useCallback((id: string) => {
    setMessages((current) => current.filter((item) => item.id !== id));
    clearTimeout(timers.current.get(id)); timers.current.delete(id);
  }, []);

  const toast = useCallback((input: ToastInput) => {
    if (!preferences.notificationToasts) return;
    const id = crypto.randomUUID();
    setMessages((current) => [...current.slice(-3), { ...input, id, kind: input.kind ?? 'success' }]);
    timers.current.set(id, setTimeout(() => dismiss(id), 5500));
  }, [dismiss, preferences.notificationToasts]);

  useEffect(() => {
    const activeTimers = timers.current;
    return () => { activeTimers.forEach(clearTimeout); activeTimers.clear(); };
  }, []);

  return <ToastContext.Provider value={{ toast, dismiss }}>
    {children}
    {createPortal(<div className="toast-region" aria-label="Mensagens da plataforma" aria-live="polite" aria-atomic="false">
      <AnimatePresence initial={false}>
        {messages.map((message) => {
          const Icon = icons[message.kind] ?? CheckCheck;
          return <motion.div key={message.id} layout className={`toast toast-${message.kind}`}
            role={message.kind === 'error' ? 'alert' : 'status'}
            initial={{ opacity: 0, y: 16, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 30 }} transition={{ duration: 0.2 }}>
            <Icon size={21} strokeWidth={1.7} className="toast-icon" aria-hidden="true" />
            <div><strong>{message.title}</strong>{message.description && <p>{message.description}</p>}</div>
            <button type="button" className="toast-close" aria-label="Dispensar mensagem" onClick={() => dismiss(message.id)}><X size={16} /></button>
          </motion.div>;
        })}
      </AnimatePresence>
    </div>, document.body)}
  </ToastContext.Provider>;
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within ToastProvider');
  return context;
}