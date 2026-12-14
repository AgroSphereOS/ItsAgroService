import { createContext, useCallback, useContext, type ReactNode } from 'react';
import { usePersistentState } from '../hooks/use-persistent-state';
import { useAuditLog } from './audit-log-provider';
import {
  type CoordenacaoRecord,
  type LocalServicoRecord,
  type ProdutoRecord,
  type ProdutorRecord,
  type ResultadoAuditoriaRecord,
  type SementeRestritivaRecord,
  type ServicoRecord,
  type SupervisaoRecord,
  type TagPedagioRecord,
  type TipoArquivoIntegraRecord,
  type TipoLocalRecord,
  type TipoPendenciaIntegraRecord,
  type TipoProdutoRecord,
  type TransportadoraRecord,
  type VinculoRecord,
} from '../data/operacao-data';
import { qtd } from '../utils/plural';
import { colecaoInicial } from '../dados/dados';

const isArr = <T,>(v: unknown): v is T[] => Array.isArray(v);

interface OperacaoContextValue {
  coordenacoes: CoordenacaoRecord[];
  supervisoes: SupervisaoRecord[];
  vinculos: VinculoRecord[];
  tiposLocal: TipoLocalRecord[];
  locaisServico: LocalServicoRecord[];
  tiposArquivo: TipoArquivoIntegraRecord[];
  tiposPendencia: TipoPendenciaIntegraRecord[];
  produtores: ProdutorRecord[];
  produtos: ProdutoRecord[];
  tiposProduto: TipoProdutoRecord[];
  transportadoras: TransportadoraRecord[];
  resultadosAuditoria: ResultadoAuditoriaRecord[];
  sementes: SementeRestritivaRecord[];
  servicos: ServicoRecord[];
  tagsPedagio: TagPedagioRecord[];
  addSemente: (item: Omit<SementeRestritivaRecord, 'id' | 'ocorrencias'>) => void;
  toggleSemente: (id: string) => void;
  removeSementes: (ids: string[]) => void;
  addServico: (item: Omit<ServicoRecord, 'id'>) => void;
  toggleServico: (id: string) => void;
  removeServicos: (ids: string[]) => void;
  addTagPedagio: (numero: string) => { ok: boolean; motivo?: string };
  removeTags: (ids: string[]) => void;
  toggleTagStatus: (id: string) => void;
  addCoordenacao: (item: Omit<CoordenacaoRecord, 'id'>) => void;
  addSupervisao: (item: Omit<SupervisaoRecord, 'id'>) => void;
  addVinculo: (item: Omit<VinculoRecord, 'id'>) => void;
  addTipoLocal: (item: Omit<TipoLocalRecord, 'id'>) => void;
  addLocalServico: (item: Omit<LocalServicoRecord, 'id'>) => void;
  addTipoArquivo: (item: Omit<TipoArquivoIntegraRecord, 'id'>) => void;
  addTipoPendencia: (item: Omit<TipoPendenciaIntegraRecord, 'id'>) => void;
  addProdutor: (item: Omit<ProdutorRecord, 'id'>) => ProdutorRecord;
  toggleProdutor: (id: string) => void;
  addProduto: (item: Omit<ProdutoRecord, 'id'>) => void;
  addTipoProduto: (item: Omit<TipoProdutoRecord, 'id'>) => void;
  addTransportadora: (item: Omit<TransportadoraRecord, 'id'>) => void;
  toggleResultadoValor: (id: string) => void;
  addResultadoAuditoria: (item: Omit<ResultadoAuditoriaRecord, 'id'>) => void;
}

const OperacaoContext = createContext<OperacaoContextValue | null>(null);

export function OperacaoProvider({ children }: { children: ReactNode }) {
  const { addLog } = useAuditLog();
  const [coordenacoes, setCoordenacoes] = usePersistentState<CoordenacaoRecord[]>('agrosphere.op.coordenacoes', () => colecaoInicial<CoordenacaoRecord>('coordinations'), isArr);
  const [supervisoes, setSupervisoes] = usePersistentState<SupervisaoRecord[]>('agrosphere.op.supervisoes', () => colecaoInicial<SupervisaoRecord>('supervisions'), isArr);
  const [vinculos, setVinculos] = usePersistentState<VinculoRecord[]>('agrosphere.op.vinculos', () => colecaoInicial<VinculoRecord>('branches'), isArr);
  const [tiposLocal, setTiposLocal] = usePersistentState<TipoLocalRecord[]>('agrosphere.op.tipos-local', () => colecaoInicial<TipoLocalRecord>('service_location_types'), isArr);
  const [locaisServico, setLocais] = usePersistentState<LocalServicoRecord[]>('agrosphere.op.locais', () => colecaoInicial<LocalServicoRecord>('service_locations'), isArr);
  const [tiposArquivo, setTiposArquivo] = usePersistentState<TipoArquivoIntegraRecord[]>('agrosphere.op.tipos-arquivo', () => colecaoInicial<TipoArquivoIntegraRecord>('file_types'), isArr);
  const [tiposPendencia, setTiposPendencia] = usePersistentState<TipoPendenciaIntegraRecord[]>('agrosphere.op.tipos-pendencia', () => colecaoInicial<TipoPendenciaIntegraRecord>('pending_types'), isArr);
  const [produtores, setProdutores] = usePersistentState<ProdutorRecord[]>('agrosphere.op.produtores', () => colecaoInicial<ProdutorRecord>('producers'), isArr);
  const [produtos, setProdutos] = usePersistentState<ProdutoRecord[]>('agrosphere.op.produtos', () => colecaoInicial<ProdutoRecord>('products'), isArr);
  const [tiposProduto, setTiposProduto] = usePersistentState<TipoProdutoRecord[]>('agrosphere.op.tipos-produto', () => colecaoInicial<TipoProdutoRecord>('product_types'), isArr);
  const [transportadoras, setTransportadoras] = usePersistentState<TransportadoraRecord[]>('agrosphere.op.transportadoras', () => colecaoInicial<TransportadoraRecord>('carriers'), isArr);
  const [resultadosAuditoria, setResultados] = usePersistentState<ResultadoAuditoriaRecord[]>('agrosphere.op.resultados', () => colecaoInicial<ResultadoAuditoriaRecord>('audit_results'), isArr);
  const [sementes, setSementes] = usePersistentState<SementeRestritivaRecord[]>('agrosphere.op.sementes', () => colecaoInicial<SementeRestritivaRecord>('seeds'), isArr);
  const [servicos, setServicos] = usePersistentState<ServicoRecord[]>('agrosphere.op.servicos', () => colecaoInicial<ServicoRecord>('services'), isArr);
  const [tagsPedagio, setTagsPedagio] = usePersistentState<TagPedagioRecord[]>('agrosphere.op.tags', () => colecaoInicial<TagPedagioRecord>('toll_tags'), isArr);

  const addLocalServico = useCallback((item: Omit<LocalServicoRecord, 'id'>) => {
    setLocais((c) => [{ ...item, id: crypto.randomUUID() }, ...c]);
    addLog({ acao: 'Local de serviço cadastrado', modulo: 'Locais de Serviço', descricao: `${item.nome} — ${item.tipo} em ${item.localizacao}.`, tipo: 'criacao' });
  }, [addLog, setLocais]);

  const addProdutor = useCallback((item: Omit<ProdutorRecord, 'id'>) => {
    const novo: ProdutorRecord = { ...item, id: crypto.randomUUID() };
    setProdutores((c) => [novo, ...c]);
    addLog({ acao: 'Produtor cadastrado', modulo: 'Produtores', descricao: `${novo.nome} (${novo.documento}) adicionado à base.`, tipo: 'criacao' });
    return novo;
  }, [addLog, setProdutores]);

  const toggleProdutor = useCallback((id: string) => {
    setProdutores((c) => c.map((p) => p.id === id ? { ...p, ativo: !p.ativo } : p));
  }, [setProdutores]);

  const addTransportadora = useCallback((item: Omit<TransportadoraRecord, 'id'>) => {
    setTransportadoras((c) => [{ ...item, id: crypto.randomUUID() }, ...c]);
    addLog({ acao: 'Transportadora cadastrada', modulo: 'Transportadoras', descricao: `${item.nome} (${item.cnpj}).`, tipo: 'criacao' });
  }, [addLog, setTransportadoras]);

  const toggleResultadoValor = useCallback((id: string) => {
    setResultados((c) => c.map((r) => r.id === id ? { ...r, precisaValor: !r.precisaValor } : r));
  }, [setResultados]);

  const addResultadoAuditoria = useCallback((item: Omit<ResultadoAuditoriaRecord, 'id'>) => {
    setResultados((c) => [...c, { ...item, id: crypto.randomUUID() }]);
    addLog({ acao: 'Resultado de auditoria criado', modulo: 'Resultados de Auditorias', descricao: `${item.nome} — ${item.categoria}.`, tipo: 'criacao' });
  }, [addLog, setResultados]);

  const addCoordenacao = useCallback((item: Omit<CoordenacaoRecord, 'id'>) => {
    setCoordenacoes((current) => [{ ...item, id: crypto.randomUUID() }, ...current]);
    addLog({ acao: 'Coordenação cadastrada', modulo: 'Coordenações', descricao: `${item.nome} — coordenador ${item.coordenador}.`, tipo: 'criacao' });
  }, [addLog, setCoordenacoes]);
  const addSupervisao = useCallback((item: Omit<SupervisaoRecord, 'id'>) => {
    setSupervisoes((current) => [{ ...item, id: crypto.randomUUID() }, ...current]);
    addLog({ acao: 'Supervisão cadastrada', modulo: 'Supervisões', descricao: `${item.nome} — supervisor ${item.supervisor}.`, tipo: 'criacao' });
  }, [addLog, setSupervisoes]);
  const addVinculo = useCallback((item: Omit<VinculoRecord, 'id'>) => {
    setVinculos((current) => [{ ...item, id: crypto.randomUUID() }, ...current]);
    addLog({ acao: 'Vínculo criado', modulo: 'Vínculos Cid./Sup.', descricao: `${item.cidade} vinculada à supervisão ${item.supervisaoNome}.`, tipo: 'criacao' });
  }, [addLog, setVinculos]);
  const addTipoLocal = useCallback((item: Omit<TipoLocalRecord, 'id'>) => {
    setTiposLocal((current) => [{ ...item, id: crypto.randomUUID() }, ...current]);
    addLog({ acao: 'Tipo de local criado', modulo: 'Locais de Serviço', descricao: `Tipo "${item.nome}".`, tipo: 'criacao' });
  }, [addLog, setTiposLocal]);
  const addTipoArquivo = useCallback((item: Omit<TipoArquivoIntegraRecord, 'id'>) => {
    setTiposArquivo((current) => [{ ...item, id: crypto.randomUUID() }, ...current]);
    addLog({ acao: 'Tipo de arquivo criado', modulo: 'Módulo Integra', descricao: `${item.nome} — ${item.quemPodeEnviar}.`, tipo: 'criacao' });
  }, [addLog, setTiposArquivo]);
  const addTipoPendencia = useCallback((item: Omit<TipoPendenciaIntegraRecord, 'id'>) => {
    setTiposPendencia((current) => [{ ...item, id: crypto.randomUUID() }, ...current]);
    addLog({ acao: 'Tipo de pendência criado', modulo: 'Módulo Integra', descricao: `${item.descricao} — ${item.categoria}.`, tipo: 'criacao' });
  }, [addLog, setTiposPendencia]);
  const addProduto = useCallback((item: Omit<ProdutoRecord, 'id'>) => {
    setProdutos((current) => [{ ...item, id: crypto.randomUUID() }, ...current]);
    addLog({ acao: 'Produto cadastrado', modulo: 'Produtos', descricao: `${item.nome}.`, tipo: 'criacao' });
  }, [addLog, setProdutos]);
  const addTipoProduto = useCallback((item: Omit<TipoProdutoRecord, 'id'>) => {
    setTiposProduto((current) => [{ ...item, id: crypto.randomUUID() }, ...current]);
    addLog({ acao: 'Tipo de produto criado', modulo: 'Produtos', descricao: `${item.nome}.`, tipo: 'criacao' });
  }, [addLog, setTiposProduto]);

  const addSemente = useCallback((item: Omit<SementeRestritivaRecord, 'id' | 'ocorrencias'>) => {
    setSementes((c) => [{ ...item, id: crypto.randomUUID(), ocorrencias: 0 }, ...c]);
    addLog({ acao: 'Semente restritiva cadastrada', modulo: 'Sementes Restritivas', descricao: `${item.nome} — ${item.classe} (${item.risco}).`, tipo: 'criacao' });
  }, [addLog, setSementes]);

  const toggleSemente = useCallback((id: string) => {
    setSementes((c) => c.map((s) => s.id === id ? { ...s, ativo: !s.ativo } : s));
  }, [setSementes]);

  const removeSementes = useCallback((ids: string[]) => {
    setSementes((c) => c.filter((s) => !ids.includes(s.id)));
    addLog({ acao: 'Sementes removidas', modulo: 'Sementes Restritivas', descricao: `${qtd(ids.length, 'registro excluído')}.`, tipo: 'exclusao' });
  }, [addLog, setSementes]);

  const addServico = useCallback((item: Omit<ServicoRecord, 'id'>) => {
    setServicos((c) => [...c, { ...item, id: crypto.randomUUID() }]);
    addLog({ acao: 'Serviço cadastrado', modulo: 'Serviços', descricao: `${item.nome} — ${item.tipo} / ${item.fase}.`, tipo: 'criacao' });
  }, [addLog, setServicos]);

  const toggleServico = useCallback((id: string) => {
    setServicos((c) => c.map((s) => s.id === id ? { ...s, exigeValor: !s.exigeValor } : s));
  }, [setServicos]);

  const removeServicos = useCallback((ids: string[]) => {
    setServicos((c) => c.filter((s) => !ids.includes(s.id)));
    addLog({ acao: 'Serviços removidos', modulo: 'Serviços', descricao: `${qtd(ids.length, 'serviço excluído')}.`, tipo: 'exclusao' });
  }, [addLog, setServicos]);

  const addTagPedagio = useCallback((numero: string) => {
    const limpo = numero.replace(/\D/g, '');
    if (limpo.length !== 11) return { ok: false, motivo: 'A tag deve conter exatamente 11 dígitos.' };
    if (tagsPedagio.some((t) => t.numero === limpo)) return { ok: false, motivo: 'Já existe uma tag com este número.' };
    setTagsPedagio((c) => [{ id: crypto.randomUUID(), numero: limpo, status: 'Disponível', criadaEm: new Date().toISOString() }, ...c]);
    addLog({ acao: 'Tag de pedágio cadastrada', modulo: 'Tags de Pedágio', descricao: `Tag ${limpo} adicionada ao estoque.`, tipo: 'criacao' });
    return { ok: true };
  }, [addLog, setTagsPedagio, tagsPedagio]);

  const removeTags = useCallback((ids: string[]) => {
    setTagsPedagio((c) => c.filter((t) => !ids.includes(t.id)));
    addLog({ acao: 'Tags removidas', modulo: 'Tags de Pedágio', descricao: `${qtd(ids.length, 'tag excluída')}.`, tipo: 'exclusao' });
  }, [addLog, setTagsPedagio]);

  const toggleTagStatus = useCallback((id: string) => {
    setTagsPedagio((c) => c.map((t) => {
      if (t.id !== id) return t;
      return { ...t, status: t.status === 'Bloqueada' ? 'Disponível' : 'Bloqueada' };
    }));
    addLog({ acao: 'Status de tag alterado', modulo: 'Tags de Pedágio', descricao: 'Alterado o bloqueio/ liberação de uma tag de pedágio.', tipo: 'edicao' });
  }, [addLog, setTagsPedagio]);

  return (
    <OperacaoContext.Provider value={{
      coordenacoes, supervisoes, vinculos, tiposLocal, locaisServico, tiposArquivo, tiposPendencia,
      produtores, produtos, tiposProduto, transportadoras, resultadosAuditoria,
      sementes, servicos, tagsPedagio,
      addCoordenacao, addSupervisao, addVinculo, addTipoLocal, addLocalServico, addTipoArquivo,
      addTipoPendencia, addProdutor, toggleProdutor, addProduto, addTipoProduto, addTransportadora,
      toggleResultadoValor, addResultadoAuditoria,
      addSemente, toggleSemente, removeSementes,
      addServico, toggleServico, removeServicos,
      addTagPedagio, removeTags, toggleTagStatus,
    }}>
      {children}
    </OperacaoContext.Provider>
  );
}

export function useOperacao() {
  const context = useContext(OperacaoContext);
  if (!context) throw new Error('useOperacao must be used within OperacaoProvider');
  return context;
}
