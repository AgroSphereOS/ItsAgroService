import { useMemo } from 'react';
import {
  AlertTriangle, ArrowRight, MessageCircle, ArrowUpRight, Building2, CircleDot, Clock3, FileSpreadsheet, Landmark, MapPin,
  Plus, Search, Ship, Sprout, Truck, UserRoundX, type LucideIcon,
} from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';
import { findPage } from '../config/navigation';
import { PERFIL_ROTULO, podeAcessarTela } from '../config/access';
import { useNavigationHistory } from '../providers/navigation-provider';
import { useAcesso, useNavegacaoPermitida, useUsuario } from '../providers/auth-provider';
import { useAdministracao } from '../providers/administracao-provider';
import { useAuditLog } from '../providers/audit-log-provider';
import { useLiveMetrics } from '../hooks/use-live-metrics';
import {
  COLABORADORES_ATENCAO, LOCAIS_MAPA, formatMoeda, formatPercent, formatTon, type LocalEmbarqueMapa,
} from '../data/gestao-data';
import { Button } from '../components/ui/button';
import { cn } from '../utils/cn';
import type { ShellContext } from '../types/platform';

/* ------------------------------ peças ------------------------------ */

function plural(n: number, um: string, varios: string) {
  return `${n} ${n === 1 ? um : varios}`;
}

function saudacao(nome: string) {
  const hora = new Date().getHours();
  const periodo = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
  const data = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  return `${periodo}, ${nome.split(' ')[0]} · ${data}`;
}

type Tom = 'neutro' | 'positivo' | 'alerta' | 'critico';

interface Indicador {
  rotulo: string;
  valor: string;
  detalhe: string;
  icone: LucideIcon;
  para: string;
  tom?: Tom;
  progresso?: number;
}

function Indicadores({ itens }: { itens: Indicador[] }) {
  return <div className="home-kpis">
    {itens.map((item) => <Link key={item.rotulo} to={item.para} className={cn('home-kpi', item.tom && `home-kpi-${item.tom}`)}>
      <span className="home-kpi-label"><item.icone size={16} strokeWidth={1.8} />{item.rotulo}</span>
      <strong className="home-kpi-value">{item.valor}</strong>
      {item.progresso !== undefined && <span className="home-kpi-bar" aria-hidden="true">
        <span style={{ width: `${Math.min(100, Math.max(2, item.progresso))}%` }} />
      </span>}
      <span className="home-kpi-detail">{item.detalhe}</span>
    </Link>)}
  </div>;
}

const STATUS_CLASSE: Record<LocalEmbarqueMapa['status'], string> = {
  'Em dia': 'status-ok',
  'Sem check-in': 'status-critico',
  'Com alerta': 'status-alerta',
  'Sem movimento': 'status-neutro',
};

function StatusOs({ status }: { status: LocalEmbarqueMapa['status'] }) {
  return <span className={cn('home-status', STATUS_CLASSE[status])}><span aria-hidden="true" />{status}</span>;
}

/** Ordem de prioridade: o que precisa de ação primeiro. */
const PRIORIDADE: Record<LocalEmbarqueMapa['status'], number> = { 'Com alerta': 0, 'Sem check-in': 1, 'Sem movimento': 2, 'Em dia': 3 };

function ListaOs({ locais, vazio, limite }: { locais: LocalEmbarqueMapa[]; vazio: string; limite?: number }) {
  const ordenados = [...locais].sort((a, b) => PRIORIDADE[a.status] - PRIORIDADE[b.status] || b.embarcadoHoje - a.embarcadoHoje);
  const visiveis = limite ? ordenados.slice(0, limite) : ordenados;
  if (!visiveis.length) return <p className="home-empty">{vazio}</p>;
  return <ul className="home-os-list">
    {visiveis.map((local) => <li key={local.id}>
      <Link to="/operacoes" className="home-os-row">
        <span className="home-os-id">O.S. {local.os}</span>
        <span className="home-os-main"><strong>{local.cliente}</strong><small>{local.cidade} - {local.uf}</small></span>
        <span className="home-os-ton">{formatTon(local.embarcadoHoje)} t</span>
        <StatusOs status={local.status} />
      </Link>
    </li>)}
  </ul>;
}

function Painel({ titulo, acao, children, className }: { titulo: string; acao?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return <section className={cn('home-panel', className)}>
    <header><h2>{titulo}</h2>{acao}</header>
    {children}
  </section>;
}

function Recentes() {
  const { recentPages } = useNavigationHistory();
  const { areaDe } = useNavegacaoPermitida();
  const { perfil } = useUsuario();
  const recentes = recentPages.map((item) => findPage(item.path))
    .filter((page): page is NonNullable<typeof page> => page !== undefined && podeAcessarTela(perfil, page.id)).slice(0, 4);
  return <Painel titulo="Retomar trabalho">
    {recentes.length ? <ul className="home-links">
      {recentes.map((page) => <li key={page.id}><Link to={page.path}>
        <page.icon size={17} strokeWidth={1.7} /><span><strong>{page.label}</strong><small>{areaDe(page)?.label}</small></span><ArrowRight size={15} />
      </Link></li>)}
    </ul> : <p className="home-empty">As p&aacute;ginas que voc&ecirc; abrir aparecem aqui para voltar com um clique.</p>}
  </Painel>;
}

interface Acao { rotulo: string; para: string; icone: LucideIcon }

function Atalhos({ acoes }: { acoes: Acao[] }) {
  return <Painel titulo="Atalhos">
    <div className="home-actions">
      {acoes.map((acao) => <Link key={acao.rotulo} to={acao.para} className="home-action">
        <acao.icone size={17} strokeWidth={1.8} />{acao.rotulo}
      </Link>)}
    </div>
  </Painel>;
}

/* ------------------------------ perfis ------------------------------ */

function InicioGerencia() {
  const live = useLiveMetrics();
  const { contasBancarias } = useAdministracao();
  const { logs } = useAuditLog();
  const negativas = contasBancarias.filter((conta) => conta.saldo < 0);
  const comAlerta = LOCAIS_MAPA.filter((l) => l.status === 'Com alerta');
  const criticos = COLABORADORES_ATENCAO.filter((c) => c.severidade !== 'info');

  const alertas: { texto: string; detalhe: string; para: string; tom: Tom; icone: LucideIcon }[] = [];
  if (comAlerta.length) alertas.push({ texto: `${comAlerta.length} O.S. com alerta`, detalhe: comAlerta.slice(0, 2).map((l) => `${l.os} · ${l.cidade}`).join(', '), para: '/operacoes', tom: 'alerta', icone: AlertTriangle });
  if (live.semCheckin) alertas.push({ texto: `${live.semCheckin} locais sem check-in`, detalhe: 'Embarques sem confirmação de chegada da equipe', para: '/operacoes', tom: 'critico', icone: MapPin });
  if (negativas.length) alertas.push({ texto: `${negativas.length} ${negativas.length === 1 ? 'conta negativa' : 'contas negativas'}`, detalhe: negativas.map((c) => c.identificacao).join(', '), para: '/financeiro/contas-bancarias', tom: 'critico', icone: Landmark });
  if (criticos.length) alertas.push({ texto: `${criticos.length} colaboradores precisam de atenção`, detalhe: criticos.slice(0, 2).map((c) => c.problema.toLowerCase()).join(', '), para: '/pessoas/desempenho', tom: 'alerta', icone: UserRoundX });

  return <>
    <Indicadores itens={[
      { rotulo: 'Produção × meta', valor: `${formatTon(live.producaoRealizada)} t`, detalhe: `${formatPercent(live.percentualMeta)} de ${formatTon(live.metaProducao, 0)} t`, icone: Sprout, para: '/gestao', progresso: live.percentualMeta, tom: 'positivo' },
      { rotulo: 'Saldo consolidado', valor: formatMoeda(live.saldoConsolidado), detalhe: `${live.contasBancarias} contas · ${negativas.length} negativas`, icone: Landmark, para: '/financeiro/contas-bancarias', tom: live.saldoConsolidado < 0 ? 'critico' : 'neutro' },
      { rotulo: 'Embarcado hoje', valor: `${formatTon(live.embarcadoHoje)} t`, detalhe: `${live.locaisEmbarque} locais de embarque`, icone: Ship, para: '/operacoes' },
      { rotulo: 'Precisa de atenção', valor: String(live.semCheckin + live.comAlerta), detalhe: `${live.semCheckin} sem check-in · ${live.comAlerta} com alerta`, icone: AlertTriangle, para: '/operacoes', tom: live.comAlerta ? 'alerta' : 'neutro' },
    ]} />
    <div className="home-grid">
      <div className="home-col">
      <Painel titulo="Precisa de atenção">
        {alertas.length ? <ul className="home-alerts">
          {alertas.map((alerta) => <li key={alerta.texto}><Link to={alerta.para} className={`home-alert home-alert-${alerta.tom}`}>
            <alerta.icone size={18} strokeWidth={1.8} />
            <span><strong>{alerta.texto}</strong><small>{alerta.detalhe}</small></span>
            <ArrowRight size={15} />
          </Link></li>)}
        </ul> : <p className="home-empty">Nada pendente agora.</p>}
      </Painel>
      <Atalhos acoes={[
        { rotulo: 'Cadastrar usuário', para: '/configuracoes/usuarios', icone: Plus },
        { rotulo: 'Definir metas', para: '/gestao/metas', icone: Sprout },
        { rotulo: 'Central de relatórios', para: '/relatorios', icone: FileSpreadsheet },
        { rotulo: 'Assistente no WhatsApp', para: '/assistente', icone: MessageCircle },
      ]} />
      </div>
      <div className="home-col">
      <Painel titulo="Atividade recente" acao={<Link to="/configuracoes/historico" className="home-panel-link">Ver hist&oacute;rico<ArrowRight size={14} /></Link>}>
        {logs.length ? <ul className="home-activity">
          {logs.slice(0, 6).map((log) => <li key={log.id}>
            <span className="home-activity-who">{log.usuario}</span>
            <span className="home-activity-what">{log.descricao}</span>
            <time dateTime={log.dataHora}>{new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(log.dataHora))}</time>
          </li>)}
        </ul> : <p className="home-empty">As a&ccedil;&otilde;es da equipe aparecem aqui.</p>}
      </Painel>
      <Recentes />
      </div>
    </div>
  </>;
}

function InicioFuncionario() {
  const live = useLiveMetrics();
  const pendentes = LOCAIS_MAPA.filter((l) => l.status === 'Com alerta' || l.status === 'Sem check-in');
  return <>
    <Indicadores itens={[
      { rotulo: 'Com alerta', valor: String(live.comAlerta), detalhe: 'Resolva primeiro', icone: AlertTriangle, para: '/operacoes', tom: live.comAlerta ? 'alerta' : 'neutro' },
      { rotulo: 'Sem check-in', valor: String(live.semCheckin), detalhe: 'Aguardando a equipe chegar', icone: MapPin, para: '/operacoes', tom: live.semCheckin ? 'critico' : 'neutro' },
      { rotulo: 'Embarcado hoje', valor: `${formatTon(live.embarcadoHoje)} t`, detalhe: `${live.locaisEmbarque} locais no mapa`, icone: Ship, para: '/operacoes' },
      { rotulo: 'Em dia', valor: String(LOCAIS_MAPA.filter((l) => l.status === 'Em dia').length), detalhe: 'Embarques sem pendência', icone: CircleDot, para: '/operacoes', tom: 'positivo' },
    ]} />
    <div className="home-grid">
      <div className="home-col">
      <Painel titulo="O.S. que precisam de você"
        acao={<Link to="/operacoes" className="home-panel-link">Abrir mapa<ArrowRight size={14} /></Link>}>
        <ListaOs locais={pendentes} limite={8} vazio="Todas as O.S. estão em dia." />
      </Painel>
      </div>
      <div className="home-col">
      <Atalhos acoes={[
        { rotulo: 'Novo local de serviço', para: '/operacoes/locais', icone: Building2 },
        { rotulo: 'Novo produtor', para: '/pessoas/produtores', icone: Sprout },
        { rotulo: 'Nova transportadora', para: '/pessoas/transportadoras', icone: Truck },
        { rotulo: 'Relatórios', para: '/relatorios', icone: FileSpreadsheet },
        { rotulo: 'Assistente no WhatsApp', para: '/assistente', icone: MessageCircle },
      ]} />
      <Recentes />
      </div>
    </div>
  </>;
}

function InicioCliente() {
  const { escopoCliente, usuario } = useAcesso();
  const minhas = useMemo(() => (escopoCliente ? LOCAIS_MAPA.filter((l) => escopoCliente(l.cliente)) : []), [escopoCliente]);
  const conta = (status: LocalEmbarqueMapa['status']) => minhas.filter((l) => l.status === status).length;
  const pendencias = conta('Com alerta') + conta('Sem check-in');
  return <>
    <Indicadores itens={[
      { rotulo: 'Suas O.S.', valor: String(new Set(minhas.map((l) => l.os)).size), detalhe: plural(new Set(minhas.map((l) => `${l.cidade}-${l.uf}`)).size, 'local de embarque', 'locais de embarque'), icone: MapPin, para: '/operacoes' },
      { rotulo: 'Embarcado hoje', valor: `${formatTon(minhas.reduce((s, l) => s + l.embarcadoHoje, 0))} t`, detalhe: 'Soma das suas O.S.', icone: Ship, para: '/operacoes', tom: 'positivo' },
      { rotulo: 'Em dia', valor: String(conta('Em dia')), detalhe: 'Sem nenhuma pendência', icone: CircleDot, para: '/operacoes', tom: 'positivo' },
      { rotulo: 'Acompanhando', valor: String(pendencias), detalhe: 'Sem check-in ou com alerta', icone: Clock3, para: '/operacoes', tom: pendencias ? 'alerta' : 'neutro' },
    ]} />
    <div className="home-grid">
      <div className="home-col">
      <Painel titulo={`Ordens de serviço · ${usuario.empresa ?? ''}`}
        acao={<Link to="/relatorios?relatorio=locais-embarque" className="home-panel-link"><FileSpreadsheet size={14} />Exportar</Link>}>
        <ListaOs locais={minhas} vazio="Nenhuma ordem de serviço da sua empresa hoje." />
      </Painel>
      </div>
      <div className="home-col">
      <Atalhos acoes={[
        { rotulo: 'Ver no mapa', para: '/operacoes', icone: MapPin },
        { rotulo: 'Relatório de embarques', para: '/relatorios?relatorio=locais-embarque', icone: FileSpreadsheet },
        { rotulo: 'Serviços oferecidos', para: '/operacoes/servicos', icone: Building2 },
        { rotulo: 'Perguntar pelo WhatsApp', para: '/assistente', icone: MessageCircle },
      ]} />
      </div>
    </div>
  </>;
}

export default function OverviewPage() {
  const { openCommandPalette } = useOutletContext<ShellContext>();
  const usuario = useUsuario();
  return <>
    <div className="page-heading home-heading">
      <div className="page-heading-copy">
        <span className={`perfil-chip perfil-${usuario.perfil}`}>{PERFIL_ROTULO[usuario.perfil]}{usuario.empresa ? ` · ${usuario.empresa}` : ''}</span>
        <h1>In&iacute;cio</h1>
        <p>{saudacao(usuario.nome)}</p>
      </div>
      <div className="page-heading-tools">
        <Button variant="secondary" size="sm" onClick={openCommandPalette}><Search size={15} />Encontrar uma fun&ccedil;&atilde;o<kbd className="inline-shortcut">Ctrl K</kbd></Button>
      </div>
    </div>
    {usuario.perfil === 'gerencia' && <InicioGerencia />}
    {usuario.perfil === 'funcionario' && <InicioFuncionario />}
    {usuario.perfil === 'cliente' && <InicioCliente />}
    <p className="home-foot"><Link to="/ajuda">Guia de navega&ccedil;&atilde;o<ArrowUpRight size={13} /></Link></p>
  </>;
}
