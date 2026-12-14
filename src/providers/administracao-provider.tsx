import { createContext, useCallback, useContext, type ReactNode } from 'react';
import { usePersistentState } from '../hooks/use-persistent-state';
import { useAuditLog } from './audit-log-provider';
import {
  type CartaoDespesaRecord,
  type ContaBancariaRecord,
  type MetaMensalRecord,
  type RubricaContaPagarRecord,
  type TipoDocumentoPagarRecord,
} from '../data/administracao-data';
import { qtd } from '../utils/plural';
import { colecaoInicial } from '../dados/dados';

type All =
  | ContaBancariaRecord[] | CartaoDespesaRecord[] | RubricaContaPagarRecord[]
  | TipoDocumentoPagarRecord[] | MetaMensalRecord[];

const isData = (v: unknown): v is All => Array.isArray(v);

interface AdministracaoContextValue {
  contasBancarias: ContaBancariaRecord[];
  cartoes: CartaoDespesaRecord[];
  rubricas: RubricaContaPagarRecord[];
  tiposDocumento: TipoDocumentoPagarRecord[];
  metas: MetaMensalRecord[];
  saldoConsolidado: number;
  addContaBancaria: (item: Omit<ContaBancariaRecord, 'id' | 'criadaEm'>) => ContaBancariaRecord;
  removeContasBancarias: (ids: string[]) => void;
  addCartao: (item: Omit<CartaoDespesaRecord, 'id' | 'criadoEm'>) => CartaoDespesaRecord;
  toggleCartao: (id: string) => void;
  removeCartoes: (ids: string[]) => void;
  addRubrica: (item: Omit<RubricaContaPagarRecord, 'id' | 'ativo'>) => RubricaContaPagarRecord;
  toggleRubricaApp: (id: string) => void;
  saveMeta: (ano: number, mes: number, toneladas: number) => void;
  removeMeta: (ano: number, mes: number) => void;
  fillMetasComMedia: (ano: number) => number;
  clearMetas: (ano: number) => void;
}

const AdministracaoContext = createContext<AdministracaoContextValue | null>(null);

export function AdministracaoProvider({ children }: { children: ReactNode }) {
  const { addLog } = useAuditLog();
  const [contasBancarias, setContasBancarias] = usePersistentState<ContaBancariaRecord[]>('agrosphere.admin.contas', () => colecaoInicial<ContaBancariaRecord>('bank_accounts'), isData as (v: unknown) => v is ContaBancariaRecord[]);
  const [cartoes, setCartoes] = usePersistentState<CartaoDespesaRecord[]>('agrosphere.admin.cartoes', () => colecaoInicial<CartaoDespesaRecord>('expense_cards'), isData as (v: unknown) => v is CartaoDespesaRecord[]);
  const [rubricas, setRubricas] = usePersistentState<RubricaContaPagarRecord[]>('agrosphere.admin.rubricas', () => colecaoInicial<RubricaContaPagarRecord>('payable_categories'), isData as (v: unknown) => v is RubricaContaPagarRecord[]);
  const [tiposDocumento] = usePersistentState<TipoDocumentoPagarRecord[]>('agrosphere.admin.tipos-doc', () => colecaoInicial<TipoDocumentoPagarRecord>('payable_doc_types'), isData as (v: unknown) => v is TipoDocumentoPagarRecord[]);
  const [metas, setMetas] = usePersistentState<MetaMensalRecord[]>('agrosphere.admin.metas', () => colecaoInicial<MetaMensalRecord>('goals'), isData as (v: unknown) => v is MetaMensalRecord[]);

  const saldoConsolidado = contasBancarias.reduce((acc, c) => acc + c.saldo, 0);

  const addContaBancaria = useCallback((item: Omit<ContaBancariaRecord, 'id' | 'criadaEm'>) => {
    const nova: ContaBancariaRecord = { ...item, id: crypto.randomUUID(), criadaEm: new Date().toISOString() };
    setContasBancarias((c) => [nova, ...c]);
    addLog({ acao: 'Conta bancária cadastrada', modulo: 'Tesouraria', descricao: `Conta ${nova.identificacao} — ${nova.bancoNome}, ag. ${nova.agencia}, c/c ${nova.conta}.`, tipo: 'criacao' });
    return nova;
  }, [addLog, setContasBancarias]);

  const removeContasBancarias = useCallback((ids: string[]) => {
    setContasBancarias((c) => c.filter((item) => !ids.includes(item.id)));
    addLog({ acao: 'Contas bancárias removidas', modulo: 'Tesouraria', descricao: `${qtd(ids.length, 'conta excluída')} do cadastro local.`, tipo: 'exclusao' });
  }, [addLog, setContasBancarias]);

  const addCartao = useCallback((item: Omit<CartaoDespesaRecord, 'id' | 'criadoEm'>) => {
    const novo: CartaoDespesaRecord = { ...item, id: crypto.randomUUID(), criadoEm: new Date().toISOString() };
    setCartoes((c) => [novo, ...c]);
    addLog({ acao: 'Cartão de despesa cadastrado', modulo: 'Cartões', descricao: `Cartão ${novo.nome} (final ${novo.finalQuatro}) titular ${novo.titular}.`, tipo: 'criacao' });
    return novo;
  }, [addLog, setCartoes]);

  const toggleCartao = useCallback((id: string) => {
    setCartoes((c) => c.map((item) => item.id === id ? { ...item, ativo: !item.ativo } : item));
    addLog({ acao: 'Status de cartão alterado', modulo: 'Cartões', descricao: 'Alternado o status de ativação de um cartão corporativo.', tipo: 'edicao' });
  }, [addLog, setCartoes]);

  const removeCartoes = useCallback((ids: string[]) => {
    setCartoes((c) => c.filter((item) => !ids.includes(item.id)));
    addLog({ acao: 'Cartões removidos', modulo: 'Cartões', descricao: `${qtd(ids.length, 'cartão removido')}.`, tipo: 'exclusao' });
  }, [addLog, setCartoes]);

  const addRubrica = useCallback((item: Omit<RubricaContaPagarRecord, 'id' | 'ativo'>) => {
    const nova: RubricaContaPagarRecord = { ...item, id: crypto.randomUUID(), ativo: true };
    setRubricas((c) => [...c, nova]);
    addLog({ acao: 'Rubrica criada', modulo: 'Contas a Pagar', descricao: `Rubrica "${nova.nome}" criada no grupo ${nova.grupo}.`, tipo: 'criacao' });
    return nova;
  }, [addLog, setRubricas]);

  const toggleRubricaApp = useCallback((id: string) => {
    setRubricas((c) => c.map((item) => item.id === id ? { ...item, visivelNoAplicativo: !item.visivelNoAplicativo } : item));
  }, [setRubricas]);

  const saveMeta = useCallback((ano: number, mes: number, toneladas: number) => {
    setMetas((c) => [...c.filter((m) => !(m.ano === ano && m.mes === mes)), { ano, mes, toneladas, atualizadaEm: new Date().toISOString() }]);
    addLog({ acao: 'Meta definida', modulo: 'Metas', descricao: `Meta de ${toneladas.toLocaleString('pt-BR')} t definida para ${mes}/${ano}.`, tipo: 'edicao' });
  }, [addLog, setMetas]);

  const removeMeta = useCallback((ano: number, mes: number) => {
    setMetas((c) => c.filter((m) => !(m.ano === ano && m.mes === mes)));
    addLog({ acao: 'Meta removida', modulo: 'Metas', descricao: `Meta de ${mes}/${ano} removida.`, tipo: 'exclusao' });
  }, [addLog, setMetas]);

  const fillMetasComMedia = useCallback((ano: number) => {
    const definidas = metas.filter((m) => m.ano === ano && m.toneladas > 0);
    if (!definidas.length) return 0;
    const media = Number((definidas.reduce((a, m) => a + m.toneladas, 0) / definidas.length).toFixed(2));
    const criadas: MetaMensalRecord[] = [];
    for (let mes = 1; mes <= 12; mes += 1) {
      if (!definidas.some((m) => m.mes === mes)) criadas.push({ ano, mes, toneladas: media, atualizadaEm: new Date().toISOString() });
    }
    setMetas((c) => [...c.filter((m) => m.ano !== ano), ...definidas, ...criadas]);
    addLog({ acao: 'Metas preenchidas em lote', modulo: 'Metas', descricao: `${qtd(criadas.length, 'mês')} de ${ano} preenchidos com a média de ${media.toLocaleString('pt-BR')} t.`, tipo: 'edicao' });
    return criadas.length;
  }, [addLog, metas, setMetas]);

  const clearMetas = useCallback((ano: number) => {
    setMetas((c) => c.filter((m) => m.ano !== ano));
    addLog({ acao: 'Metas zeradas', modulo: 'Metas', descricao: `Todas as metas de ${ano} foram removidas.`, tipo: 'exclusao' });
  }, [addLog, setMetas]);

  return (
    <AdministracaoContext.Provider value={{
      contasBancarias, cartoes, rubricas, tiposDocumento, metas, saldoConsolidado,
      addContaBancaria, removeContasBancarias, addCartao, toggleCartao, removeCartoes,
      addRubrica, toggleRubricaApp, saveMeta, removeMeta, fillMetasComMedia, clearMetas,
    }}>
      {children}
    </AdministracaoContext.Provider>
  );
}

export function useAdministracao() {
  const context = useContext(AdministracaoContext);
  if (!context) throw new Error('useAdministracao must be used within AdministracaoProvider');
  return context;
}
