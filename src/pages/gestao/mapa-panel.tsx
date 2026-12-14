import { useMemo, useState } from 'react';
import { CircleDot, Flag, Layers, MapPin, MousePointerClick, Package, ShieldAlert, Ship, TriangleAlert, Truck } from 'lucide-react';
import { ChartCard } from '../../components/charts/charts';
import { Button } from '../../components/ui/button';
import {
  formatTon, type LocalEmbarqueMapa,
} from '../../data/gestao-data';
import { useLiveMetrics } from '../../hooks/use-live-metrics';
import { COR_REGIAO, estadosBrasil, type EstadoBrasil, type RegiaoBrasil } from '../../data/mapa-ufs';
import { cn } from '../../utils/cn';
import { useAcesso } from '../../providers/auth-provider';
import { qtd } from '../../utils/plural';
import { usePainel } from '../../dados/dados';

/* Projeção equiretangular calibrada nas malhas do IBGE. */
const BOUNDS = { minLon: -74.2, maxLon: -33.4, minLat: -34.0, maxLat: 5.6 };
const MAP_W = 640;
const MAP_H = 660;

const projetar = (lat: number, lon: number) => ({
  x: ((lon - BOUNDS.minLon) / (BOUNDS.maxLon - BOUNDS.minLon)) * MAP_W,
  y: ((BOUNDS.maxLat - lat) / (BOUNDS.maxLat - BOUNDS.minLat)) * MAP_H,
});

/** Constrói o `path` de um contorno plano [lon, lat, ...] em WGS84. */
function caminhoEstado(poligono: number[]): string {
  let d = '';
  for (let i = 0; i < poligono.length; i += 2) {
    const p = projetar(poligono[i + 1], poligono[i]);
    d += `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }
  return `${d} Z`;
}

const CORES_STATUS: Record<LocalEmbarqueMapa['status'], string> = {
  'Em dia': 'var(--accent)',
  'Sem check-in': '#ee827b',
  'Com alerta': '#e9ba69',
  'Sem movimento': '#8d9a8b',
};

const REGIOES: RegiaoBrasil[] = ['Norte', 'Nordeste', 'Centro-Oeste', 'Sudeste', 'Sul'];

type FiltroStatus = 'todos' | LocalEmbarqueMapa['status'];

export function MapaEmbarquePanel() {
  const { LOCAIS_MAPA } = usePainel();
  const live = useLiveMetrics();
  const { escopoCliente } = useAcesso();
  // Cliente enxerga só as próprias ordens de serviço; os demais perfis, todas.
  const base = useMemo(() => (escopoCliente ? LOCAIS_MAPA.filter((local) => escopoCliente(local.cliente)) : LOCAIS_MAPA), [escopoCliente]);
  const [filtro, setFiltro] = useState<FiltroStatus>('todos');
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const [ufSel, setUfSel] = useState<string | null>(null);
  const [regiaoSel, setRegiaoSel] = useState<RegiaoBrasil | null>(null);

  /* Estado: cada rota tem o caminho pré-calculado, em ordem de grandeza,
     para que estados pequenos fiquem acima dos vizinhos maiores. */
  const estados = useMemo<{ estado: EstadoBrasil; d: string; pontos: number }[]>(() => estadosBrasil
    .map((estado) => ({ estado, d: caminhoEstado(estado.poligono), pontos: estado.poligono.length / 2 }))
    .sort((a, b) => b.pontos - a.pontos), []);

  const porUf = useMemo(() => {
    const contagem = new Map<string, number>();
    base.forEach((local) => contagem.set(local.uf, (contagem.get(local.uf) ?? 0) + 1));
    return contagem;
  }, [base]);

  const locais = useMemo(() => base.filter((local) =>
    (filtro === 'todos' || local.status === filtro)
    && (!ufSel || local.uf === ufSel)
    && (!regiaoSel || estadosBrasil.find((e) => e.uf === local.uf)?.regiao === regiaoSel)),
  [base, filtro, ufSel, regiaoSel]);

  const detalhe = base.find((l) => l.id === selecionado) ?? null;
  const estadoSel = estadosBrasil.find((e) => e.uf === ufSel) ?? null;
  const temFiltroMapa = Boolean(ufSel || regiaoSel);

  const limparMapa = () => { setUfSel(null); setRegiaoSel(null); };

  const contar = (status: LocalEmbarqueMapa['status']) => base.filter((l) => l.status === status).length;
  const kpis = escopoCliente ? [
    { rotulo: 'Locais de embarque', valor: new Set(base.map((l) => `${l.cidade}-${l.uf}`)).size, icone: MapPin, tom: 'neutro' },
    { rotulo: "OS's", valor: new Set(base.map((l) => l.os)).size, icone: Package, tom: 'info' },
    { rotulo: 'Embarcado (t)', valor: formatTon(base.reduce((soma, l) => soma + l.embarcadoHoje, 0)), icone: Ship, tom: 'positivo' },
    { rotulo: 'Em dia', valor: contar('Em dia'), icone: Flag, tom: 'positivo' },
    { rotulo: 'Sem movimento', valor: contar('Sem movimento'), icone: CircleDot, tom: 'neutro' },
    { rotulo: 'Sem check-in', valor: contar('Sem check-in'), icone: Truck, tom: 'critico' },
    { rotulo: 'Com alerta', valor: contar('Com alerta'), icone: TriangleAlert, tom: 'alerta' },
  ] : [
    { rotulo: 'Locais de embarque', valor: live.locaisEmbarque, icone: MapPin, tom: 'neutro' },
    { rotulo: "OS's", valor: live.ordensServico, icone: Package, tom: 'info' },
    { rotulo: 'Embarcado (t)', valor: formatTon(live.embarcadoHoje), icone: Ship, tom: 'positivo' },
    { rotulo: 'NHE', valor: live.sementesAtivas, icone: Flag, tom: 'neutro' },
    { rotulo: 'Sem movimento', valor: LOCAIS_MAPA.length - live.semCheckin, icone: CircleDot, tom: 'neutro' },
    { rotulo: 'Sem check-in', valor: live.semCheckin, icone: Truck, tom: 'critico' },
    { rotulo: 'Com alerta', valor: live.comAlerta, icone: TriangleAlert, tom: 'alerta' },
  ];

  return (
    <div className="mapa-shell">
      <div className="mapa-kpi-row">
        {kpis.map((k) => (
          <div key={k.rotulo} className={`mapa-kpi tom-${k.tom}`}>
            <k.icone size={15} />
            <div>
              <strong>{k.valor}</strong>
              <span>{k.rotulo}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="mapa-grid">
        <ChartCard
          title="Mapa de embarques"
          description={
            temFiltroMapa
              ? `${qtd(locais.length, 'ponto')} em ${estadoSel?.nome ?? regiaoSel} · clique no estado ou use “Limpar” para voltar`
              : 'Clique em um estado para filtrar as ordens de serviço ou em um marcador para ver a O.S.'
          }
          className="mapa-card"
          action={
            <div className="mapa-filtros">
              {(['todos', 'Em dia', 'Sem check-in', 'Com alerta', 'Sem movimento'] as FiltroStatus[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  className={cn('filter-chip', filtro === f && 'filter-chip-selected')}
                  onClick={() => setFiltro(f)}
                >
                  {f === 'todos' ? 'Todos' : f}
                </button>
              ))}
            </div>
          }
        >
          <div className="mapa-canvas">
            <svg
              viewBox={`0 0 ${MAP_W} ${MAP_H}`}
              className="mapa-svg"
              role="img"
              aria-label={`Mapa do Brasil por estados. ${locais.length} pontos de embarque exibidos.`}
            >
              <defs>
                <linearGradient id="mapa-fundo" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1b2b1e" />
                  <stop offset="100%" stopColor="#141a15" />
                </linearGradient>
                <radialGradient id="mapa-brilho" cx="0.32" cy="0.24" r="0.85">
                  <stop offset="0%" stopColor="#b6e77e" stopOpacity="0.07" />
                  <stop offset="100%" stopColor="#b6e77e" stopOpacity="0" />
                </radialGradient>
                <filter id="mapa-sombra" x="-20%" y="-20%" width="145%" height="145%">
                  <feDropShadow dx="0" dy="3" stdDeviation="5" floodColor="#000" floodOpacity="0.45" />
                </filter>
              </defs>

              <rect width={MAP_W} height={MAP_H} fill="url(#mapa-fundo)" />
              <rect width={MAP_W} height={MAP_H} fill="url(#mapa-brilho)" />

              {/* Meridianos e paralelos de referencia */}
              <g className="mapa-grid-lines">
                {[-70, -60, -50, -40].map((lon) => {
                  const p = projetar(0, lon);
                  return <line key={`lon-${lon}`} x1={p.x} y1={0} x2={p.x} y2={MAP_H} />;
                })}
                {[0, -10, -20, -30].map((lat) => {
                  const p = projetar(lat, 0);
                  return <line key={`lat-${lat}`} x1={0} y1={p.y} x2={MAP_W} y2={p.y} />;
                })}
              </g>

              {/* Estados com divisao politica */}
              <g className="mapa-estados">
                {estados.map(({ estado, d }) => {
                  const ativo = ufSel === estado.uf;
                  const apagado = (regiaoSel !== null && estado.regiao !== regiaoSel) || (ufSel !== null && ufSel !== estado.uf);
                  return (
                    <path
                      key={estado.uf}
                      d={d}
                      data-uf={estado.uf}
                      className={cn('mapa-estado', ativo && 'is-active', apagado && 'is-dimmed')}
                      style={{ '--cor-uf': COR_REGIAO[estado.regiao] } as React.CSSProperties}
                      tabIndex={0}
                      role="button"
                      aria-label={`${estado.nome}: ${qtd(porUf.get(estado.uf) ?? 0, 'ponto')} de embarque`}
                      onClick={() => { setUfSel(ativo ? null : estado.uf); setSelecionado(null); }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          setUfSel(ativo ? null : estado.uf);
                        }
                      }}
                    >
                      <title>{`${estado.nome} · ${qtd(porUf.get(estado.uf) ?? 0, 'ponto')} de embarque`}</title>
                    </path>
                  );
                })}
              </g>

              {/* Siglas das unidades da federacao */}
              <g className="mapa-siglas" aria-hidden="true">
                {estadosBrasil.map((estado) => {
                  const p = projetar(estado.rotulo[1], estado.rotulo[0]);
                  const ativo = ufSel === estado.uf;
                  const pontos = porUf.get(estado.uf) ?? 0;
                  return (
                    <g key={`rotulo-${estado.uf}`} className={cn('mapa-sigla', ativo && 'is-active', ufSel && !ativo && 'is-dimmed')}>
                      <text x={p.x} y={p.y} className="mapa-sigla-texto">{estado.uf}</text>
                      {pontos > 0 && <text x={p.x} y={p.y + 11} className="mapa-sigla-contagem">{pontos}</text>}
                    </g>
                  );
                })}
              </g>

              {/* Marcadores de embarque */}
              <g className="mapa-marcadores">
                {locais.map((local) => {
                  const p = projetar(local.lat, local.lon);
                  const ativo = selecionado === local.id;
                  return (
                    <g key={local.id} className="mapa-ponto-group">
                      {ativo && <circle cx={p.x} cy={p.y} r="14" className="mapa-ponto-halo" />}
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={ativo ? 6.5 : 5}
                        fill={CORES_STATUS[local.status]}
                        className="mapa-ponto"
                        tabIndex={0}
                        role="button"
                        aria-label={`${local.cidade} ${local.uf}, O.S. ${local.os}, ${local.status}`}
                        onClick={() => setSelecionado(ativo ? null : local.id)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            setSelecionado(ativo ? null : local.id);
                          }
                        }}
                      >
                        <title>{`${local.cidade} - ${local.uf} · O.S. ${local.os} · ${local.status}`}</title>
                      </circle>
                    </g>
                  );
                })}
              </g>
            </svg>

            <div className="mapa-legendas">
              <ul className="mapa-legenda" aria-label="Situacao dos pontos de embarque">
                {(Object.keys(CORES_STATUS) as LocalEmbarqueMapa['status'][]).map((s) => (
                  <li key={s}>
                    <span className="donut-dot" style={{ background: CORES_STATUS[s] }} />
                    {s}
                  </li>
                ))}
              </ul>
              <ul className="mapa-legenda" aria-label="Regioes do Brasil">
                {REGIOES.map((regiao) => (
                  <li key={regiao}>
                    <button
                      type="button"
                      className={cn('mapa-legenda-btn', regiaoSel === regiao && 'is-active')}
                      onClick={() => { setRegiaoSel(regiaoSel === regiao ? null : regiao); setUfSel(null); setSelecionado(null); }}
                      aria-pressed={regiaoSel === regiao}
                    >
                      <span className="mapa-regiao-cor" style={{ background: COR_REGIAO[regiao] }} />
                      {regiao}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </ChartCard>

        <div className="mapa-lista">
          <div className="mapa-lista-head">
            <h3>Ordens de Serviço</h3>
            <span>{locais.length} registros</span>
          </div>

          {temFiltroMapa && (
            <div className="mapa-filtro-ativo">
              <Layers size={13} />
              <span>{estadoSel ? `${estadoSel.nome} (${estadoSel.uf})` : regiaoSel}</span>
              <button type="button" className="text-link" onClick={limparMapa}>Limpar</button>
            </div>
          )}

          {detalhe && (
            <div className="mapa-detalhe">
              <div className="mapa-detalhe-head">
                <span className="status-pill status-pill-accent"><MapPin size={11} />{detalhe.cidade} - {detalhe.uf}</span>
                <button type="button" className="text-link" onClick={() => setSelecionado(null)}>Fechar</button>
              </div>
              <h4>O.S. #{detalhe.os}</h4>
              <p>{detalhe.cliente}</p>
              <div className="mapa-detalhe-grid">
                <div><span>Embarcado hoje</span><strong>{formatTon(detalhe.embarcadoHoje)} t</strong></div>
                <div><span>Check-in</span><strong className={detalhe.checkin ? 'text-accent' : 'text-error'}>{detalhe.checkin ? 'Realizado' : 'Não realizado'}</strong></div>
              </div>
            </div>
          )}

          <ul className="mapa-os-list">
            {locais.map((local) => (
              <li key={local.id}>
                <button
                  type="button"
                  className={cn('mapa-os-item', selecionado === local.id && 'is-active')}
                  onClick={() => setSelecionado(selecionado === local.id ? null : local.id)}
                >
                  <span className="mapa-os-status" style={{ background: CORES_STATUS[local.status] }} />
                  <span className="mapa-os-body">
                    <span className="mapa-os-top">
                      <strong>#{local.os}</strong>
                      <span className="mapa-os-local">{local.cidade} - {local.uf}</span>
                    </span>
                    <span className="mapa-os-cliente">{local.cliente}</span>
                    <span className="mapa-os-meta">
                      <ShieldAlert size={10} />
                      {local.status}
                      <span className="meta-dot" />
                      {formatTon(local.embarcadoHoje)} t hoje
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          {locais.length === 0 && (
            <div className="mapa-lista-vazia">
              <MousePointerClick size={22} className="text-muted" />
              <p>Nenhum ponto de embarque {estadoSel ? `em ${estadoSel.nome}` : regiaoSel ? `na região ${regiaoSel}` : 'com este status'}.</p>
              <Button variant="secondary" size="sm" onClick={temFiltroMapa ? limparMapa : () => setFiltro('todos')}>
                {temFiltroMapa ? 'Ver todo o Brasil' : 'Ver todos os status'}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
