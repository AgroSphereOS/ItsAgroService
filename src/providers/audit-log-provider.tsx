import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { usuarioDaAuditoria } from '../services/audit-logger';
import { AUDIT_CHAVE, aoMudarAuditoria, registrarAuditoria } from '../services/audit-logger';
import { aplicarValorExterno } from '../hooks/use-persistent-state';
import type { AuditLogRecord } from '../data/administracao-data';

type AuditInput = Pick<AuditLogRecord, 'acao' | 'modulo' | 'descricao' | 'tipo'>;

function isAudit(value: unknown): value is AuditLogRecord[] {
  return Array.isArray(value) && value.every((item: unknown) => {
    if (!item || typeof item !== 'object') return false;
    const r = item as Partial<AuditLogRecord>;
    return typeof r.id === 'string' && typeof r.descricao === 'string'
      && typeof r.dataHora === 'string' && Number.isFinite(Date.parse(r.dataHora));
  });
}

function lerLogsLocal(): AuditLogRecord[] {
  try {
    const bruto = localStorage.getItem(AUDIT_CHAVE);
    if (!bruto) return [];
    const valor: unknown = JSON.parse(bruto);
    return isAudit(valor) ? valor : [];
  } catch {
    return [];
  }
}

interface AuditContextValue {
  logs: AuditLogRecord[];
  addLog: (log: AuditInput) => void;
  clearLogs: () => void;
}

const AuditContext = createContext<AuditContextValue | null>(null);

export function AuditLogProvider({ children }: { children: ReactNode }) {
  const [logs, setLogs] = useState<AuditLogRecord[]>(lerLogsLocal);
  const sessaoRegistrada = useRef(false);

  // Assina o serviço central: alterações locais, de outras abas e vindas
  // do servidor (outra pessoa/dispositivo) aparecem na mesma trilha.
  useEffect(() => aoMudarAuditoria(() => setLogs(lerLogsLocal())), []);

  // Registra a abertura da sessão uma única vez por carregamento.
  useEffect(() => {
    if (sessaoRegistrada.current) return;
    sessaoRegistrada.current = true;
    registrarAuditoria({
      acao: 'Sessão iniciada',
      modulo: 'Plataforma',
      descricao: 'Acesso ao workspace pela plataforma.',
      tipo: 'sessao',
    });
    setLogs(lerLogsLocal());
  }, []);

  const addLog = useCallback((input: AuditInput) => {
    registrarAuditoria(input);
    setLogs(lerLogsLocal());
  }, []);

  const clearLogs = useCallback(() => {
    // Substitui a trilha mantendo apenas o registro do reset — ele também
    // sincroniza, então o histórico permanece consistente entre origens.
    const reset: AuditLogRecord = {
      id: crypto.randomUUID(),
      usuario: usuarioDaAuditoria(),
      dataHora: new Date().toISOString(),
      acao: 'Histórico limpo',
      modulo: 'Auditoria',
      descricao: 'A trilha de atividades foi reiniciada a partir desta origem.',
      tipo: 'exclusao',
    };
    try {
      localStorage.setItem(AUDIT_CHAVE, JSON.stringify([reset]));
    } catch {
      // Sem armazenamento, apenas notifica os ouvintes desta sessão.
    }
    aplicarValorExterno(AUDIT_CHAVE, [reset]);
    setLogs([reset]);
  }, []);

  return (
    <AuditContext.Provider value={{ logs, addLog, clearLogs }}>
      {children}
    </AuditContext.Provider>
  );
}

export function useAuditLog() {
  const context = useContext(AuditContext);
  if (!context) throw new Error('useAuditLog must be used within AuditLogProvider');
  return context;
}
