import { useId, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

/* ============================================================
 * GRÁFICOS EM SVG PURO — leves, acessíveis e sem dependências
 * ============================================================ */

interface ChartFrameProps {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  footer?: ReactNode;
}

export function ChartCard({ title, description, action, children, className, footer }: ChartFrameProps) {
  return (
    <section className={cn('chart-card', className)}>
      <header className="chart-card-head">
        <div>
          <h3>{title}</h3>
          {description && <p>{description}</p>}
        </div>
        {action}
      </header>
      <div className="chart-card-body">{children}</div>
      {footer && <div className="chart-card-footer">{footer}</div>}
    </section>
  );
}

/* --------------------------- ÁREA ---------------------------- */

interface AreaSeries {
  nome: string;
  valores: number[];
  cor: string;
}

interface AreaChartProps {
  labels: string[];
  series: AreaSeries[];
  ariaLabel: string;
  altura?: number;
  formatValue?: (v: number) => string;
}

export function AreaChart({ labels, series, ariaLabel, altura = 220, formatValue }: AreaChartProps) {
  const uid = useId().replace(/:/g, '');
  const W = 760;
  const H = altura;
  const padL = 56;
  const padR = 14;
  const padT = 14;
  const padB = 26;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const maxValor = Math.max(...series.flatMap((s) => s.valores), 1);
  const steps = 4;

  const pointAt = (valor: number, index: number, total: number) => {
    const x = padL + (total === 1 ? innerW / 2 : (index / (total - 1)) * innerW);
    const y = padT + innerH - (valor / maxValor) * innerH;
    return { x, y };
  };

  return (
    <div className="chart-scroll">
      <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg" role="img" aria-label={ariaLabel} preserveAspectRatio="xMidYMid meet">
        <defs>
          {series.map((s, i) => (
            <linearGradient key={s.nome} id={`${uid}-grad-${i}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.cor} stopOpacity="0.34" />
              <stop offset="100%" stopColor={s.cor} stopOpacity="0.02" />
            </linearGradient>
          ))}
        </defs>

        {/* grade horizontal */}
        {Array.from({ length: steps + 1 }).map((_, i) => {
          const y = padT + (i / steps) * innerH;
          const valor = maxValor - (i / steps) * maxValor;
          return (
            <g key={i}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} className="chart-grid-line" />
              <text x={padL - 10} y={y + 3.5} className="chart-axis-text" textAnchor="end">
                {formatValue ? formatValue(valor) : Math.round(valor)}
              </text>
            </g>
          );
        })}

        {series.map((s, si) => {
          const pts = s.valores.map((v, i) => pointAt(v, i, s.valores.length));
          const linha = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
          const area = `${linha} L${pts[pts.length - 1].x.toFixed(1)},${padT + innerH} L${pts[0].x.toFixed(1)},${padT + innerH} Z`;
          return (
            <g key={s.nome}>
              <path d={area} fill={`url(#${uid}-grad-${si})`} />
              <path d={linha} fill="none" stroke={s.cor} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
              {pts.map((p, i) => (
                <circle key={i} cx={p.x} cy={p.y} r="2.6" fill={s.cor}>
                  <title>{`${s.nome} · ${labels[i]}: ${formatValue ? formatValue(s.valores[i]) : s.valores[i]}`}</title>
                </circle>
              ))}
            </g>
          );
        })}

        {labels.map((l, i) => {
          const x = padL + (labels.length === 1 ? innerW / 2 : (i / (labels.length - 1)) * innerW);
          return (
            <text key={l} x={x} y={H - 7} className="chart-axis-text" textAnchor="middle">{l}</text>
          );
        })}
      </svg>
    </div>
  );
}

/* ----------------------- BARRAS HORIZONTAIS ------------------ */

interface BarItem {
  rotulo: string;
  valor: number;
  destaque?: boolean;
}

interface BarChartHProps {
  itens: BarItem[];
  ariaLabel: string;
  formatValue?: (v: number) => string;
  cor?: string;
}

export function BarChartH({ itens, ariaLabel, formatValue, cor = 'var(--accent)' }: BarChartHProps) {
  const max = Math.max(...itens.map((i) => i.valor), 1);
  return (
    <ul className="hbar-list" aria-label={ariaLabel}>
      {itens.map((item) => (
        <li key={item.rotulo} className="hbar-row">
          <span className="hbar-label" title={item.rotulo}>{item.rotulo}</span>
          <span className="hbar-track">
            <span
              className="hbar-fill"
              style={{ width: `${Math.max((item.valor / max) * 100, 1.5)}%`, background: item.destaque ? 'var(--accent)' : cor }}
            />
          </span>
          <span className="hbar-value">{formatValue ? formatValue(item.valor) : item.valor}</span>
        </li>
      ))}
    </ul>
  );
}

/* ----------------------- SALDO DIVERGENTE ----------------------- */

interface ItemDivergente { rotulo: string; detalhe?: string; valor: number }

/** Barras a partir de um eixo central: positivos à direita, negativos à esquerda. */
export function SaldoDivergente({ itens, ariaLabel, formatValue }: { itens: ItemDivergente[]; ariaLabel: string; formatValue: (v: number) => string }) {
  const max = Math.max(...itens.map((i) => Math.abs(i.valor)), 1);
  return (
    <ul className="div-list" aria-label={ariaLabel}>
      {itens.map((item) => {
        const largura = `${Math.max((Math.abs(item.valor) / max) * 50, 0.8)}%`;
        const negativo = item.valor < 0;
        return (
          <li key={item.rotulo} className="div-row">
            <span className="div-label"><strong>{item.rotulo}</strong>{item.detalhe && <small>{item.detalhe}</small>}</span>
            <span className="div-track" aria-hidden="true">
              <span className={negativo ? 'div-fill div-neg' : 'div-fill div-pos'} style={negativo ? { right: '50%', width: largura } : { left: '50%', width: largura }} />
            </span>
            <span className={negativo ? 'div-value balance-negative' : 'div-value'}>{formatValue(item.valor)}</span>
          </li>
        );
      })}
    </ul>
  );
}

/* --------------------------- DONUT --------------------------- */

interface DonutItem {
  rotulo: string;
  quantidade: number;
  cor: string;
}

interface DonutChartProps {
  itens: DonutItem[];
  ariaLabel: string;
  centroValor?: string;
  centroRotulo?: string;
}

export function DonutChart({ itens, ariaLabel, centroValor, centroRotulo }: DonutChartProps) {
  const total = itens.reduce((acc, i) => acc + i.quantidade, 0);
  const raio = 54;
  const circunferencia = 2 * Math.PI * raio;
  let acumulado = 0;

  return (
    <div className="donut-wrap">
      <svg viewBox="0 0 140 140" className="donut-svg" role="img" aria-label={ariaLabel}>
        <circle cx="70" cy="70" r={raio} className="donut-track" />
        {total > 0 && itens.map((item) => {
          const fracao = item.quantidade / total;
          const dash = fracao * circunferencia;
          const offset = acumulado * circunferencia;
          acumulado += fracao;
          return (
            <circle
              key={item.rotulo}
              cx="70" cy="70" r={raio}
              fill="none"
              stroke={item.cor}
              strokeWidth="15"
              strokeDasharray={`${dash} ${circunferencia - dash}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 70 70)"
            >
              <title>{`${item.rotulo}: ${item.quantidade}`}</title>
            </circle>
          );
        })}
        {centroValor && (
          <>
            <text x="70" y="68" className="donut-center-value" textAnchor="middle">{centroValor}</text>
            <text x="70" y="84" className="donut-center-label" textAnchor="middle">{centroRotulo}</text>
          </>
        )}
      </svg>
      <ul className="donut-legend">
        {itens.map((item) => (
          <li key={item.rotulo}>
            <span className="donut-dot" style={{ background: item.cor }} />
            <span className="donut-legend-label">{item.rotulo}</span>
            <strong>{item.quantidade}</strong>
            <small>{total > 0 ? `${((item.quantidade / total) * 100).toFixed(1).replace('.', ',')}%` : '0%'}</small>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------------------- BARRA SEGMENTADA --------------------- */

export function SegmentedBar({ itens, ariaLabel }: { itens: DonutItem[]; ariaLabel: string }) {
  const total = itens.reduce((acc, i) => acc + i.quantidade, 0) || 1;
  return (
    <div className="segmented-bar" role="img" aria-label={ariaLabel}>
      {itens.filter((i) => i.quantidade > 0).map((item) => (
        <span
          key={item.rotulo}
          className="segmented-slice"
          style={{ width: `${(item.quantidade / total) * 100}%`, background: item.cor }}
          title={`${item.rotulo}: ${item.quantidade}`}
        />
      ))}
    </div>
  );
}

/* --------------------- TRILHA DE META ------------------------ */

interface MetaTrackProps {
  percentual: number;
  percentualProjecao?: number;
  ariaLabel: string;
}

export function MetaTrack({ percentual, percentualProjecao, ariaLabel }: MetaTrackProps) {
  return (
    <div
      className="meta-track"
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuenow={Number(percentual.toFixed(1))}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span className="meta-track-fill" style={{ width: `${Math.min(percentual, 100)}%` }} />
      {percentualProjecao !== undefined && (
        <span
          className="meta-track-projection"
          style={{ left: `${Math.min(percentualProjecao, 100)}%` }}
          title={`Projeção de fechamento: ${percentualProjecao.toFixed(1)}%`}
        />
      )}
    </div>
  );
}

/* --------------------------- SPARKLINE ----------------------- */

interface SparklineProps {
  valores: number[];
  cor?: string;
  ariaLabel: string;
  altura?: number;
}

export function Sparkline({ valores, cor = 'var(--accent)', ariaLabel, altura = 48 }: SparklineProps) {
  const uid = useId().replace(/:/g, '');
  const W = 240;
  const H = altura;
  const max = Math.max(...valores, 1);
  const min = Math.min(...valores, 0);
  const span = max - min || 1;

  const pts = valores.map((v, i) => ({
    x: (i / Math.max(valores.length - 1, 1)) * W,
    y: H - 3 - ((v - min) / span) * (H - 8),
  }));
  const linha = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area = `${linha} L${W},${H} L0,${H} Z`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="sparkline-svg" role="img" aria-label={ariaLabel} preserveAspectRatio="none">
      <defs>
        <linearGradient id={`${uid}-spark`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={cor} stopOpacity="0.28" />
          <stop offset="100%" stopColor={cor} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${uid}-spark)`} />
      <path d={linha} fill="none" stroke={cor} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/* ------------------------ BARRAS VERTICAIS ------------------- */

interface ColumnChartProps {
  labels: string[];
  valores: number[];
  ariaLabel: string;
  cor?: string;
  altura?: number;
}

export function ColumnChart({ labels, valores, ariaLabel, cor = 'var(--accent)', altura = 150 }: ColumnChartProps) {
  const max = Math.max(...valores, 1);
  return (
    <div className="column-chart" style={{ height: altura }} role="img" aria-label={ariaLabel}>
      {valores.map((v, i) => (
        <div key={labels[i]} className="column-item">
          <div className="column-bar-wrap">
            <span
              className="column-bar"
              style={{ height: `${Math.max((v / max) * 100, 2)}%`, background: cor }}
              title={`${labels[i]}: ${v}`}
            />
          </div>
          <span className="column-value">{v}</span>
          <span className="column-label">{labels[i]}</span>
        </div>
      ))}
    </div>
  );
}
