/**
 * Gera `src/data/mapa-ufs.ts` a partir das malhas oficiais do IBGE.
 *
 * Uso:
 *   node scripts/gerar-mapa-ufs.mjs
 *
 * Fonte: IBGE — Malhas territoriais (unidades da federação).
 * O GeoJSON é simplificado pela API (`qualidade=minima`) e reamostrado em
 * uma grade local, o que reduz o volume sem alterar o reconhecimento visual.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SOURCE = 'https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR?formato=application/vnd.geo+json&qualidade=minima&intrarregiao=UF';
const OUTPUT = resolve(HERE, '../src/data/mapa-ufs.ts');

/** Código IBGE → UF, nome e região. */
const UNIDADES = {
  11: ['RO', 'Rondônia', 'Norte'], 12: ['AC', 'Acre', 'Norte'], 13: ['AM', 'Amazonas', 'Norte'],
  14: ['RR', 'Roraima', 'Norte'], 15: ['PA', 'Pará', 'Norte'], 16: ['AP', 'Amapá', 'Norte'],
  17: ['TO', 'Tocantins', 'Norte'], 21: ['MA', 'Maranhão', 'Nordeste'], 22: ['PI', 'Piauí', 'Nordeste'],
  23: ['CE', 'Ceará', 'Nordeste'], 24: ['RN', 'Rio Grande do Norte', 'Nordeste'],
  25: ['PB', 'Paraíba', 'Nordeste'], 26: ['PE', 'Pernambuco', 'Nordeste'],
  27: ['AL', 'Alagoas', 'Nordeste'], 28: ['SE', 'Sergipe', 'Nordeste'], 29: ['BA', 'Bahia', 'Nordeste'],
  31: ['MG', 'Minas Gerais', 'Sudeste'], 32: ['ES', 'Espírito Santo', 'Sudeste'],
  33: ['RJ', 'Rio de Janeiro', 'Sudeste'], 35: ['SP', 'São Paulo', 'Sudeste'],
  41: ['PR', 'Paraná', 'Sul'], 42: ['SC', 'Santa Catarina', 'Sul'], 43: ['RS', 'Rio Grande do Sul', 'Sul'],
  50: ['MS', 'Mato Grosso do Sul', 'Centro-Oeste'], 51: ['MT', 'Mato Grosso', 'Centro-Oeste'],
  52: ['GO', 'Goiás', 'Centro-Oeste'], 53: ['DF', 'Distrito Federal', 'Centro-Oeste'],
};

const anel = (coordenadas) => (Array.isArray(coordenadas[0][0]) ? coordenadas : [coordenadas]);
const maiorAnel = (geometria) => {
  const aneis = (geometria.type === 'MultiPolygon' ? geometria.coordinates : [geometria.coordinates]).flat(1);
  return aneis.reduce((maior, atual) => (atual.length > maior.length ? atual : maior), aneis[0]);
};

/** Mantém o contorno em WGS84 e preserva o ponto mais ao norte de cada estado. */
function limitar(pontos, casas = 2) {
  return pontos.map(([lon, lat]) => [Number(lon.toFixed(casas)), Number(lat.toFixed(casas))]);
}

function dentro(ponto, anelPoligono) {
  const [x, y] = ponto;
  let interno = false;
  for (let i = 0, j = anelPoligono.length - 1; i < anelPoligono.length; j = i++) {
    const [xi, yi] = anelPoligono[i];
    const [xj, yj] = anelPoligono[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) interno = !interno;
  }
  return interno;
}

function distanciaAresta(ponto, a, b) {
  const [x, y] = ponto;
  const [x1, y1] = a;
  const [x2, y2] = b;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const comprimento = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / comprimento));
  return Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
}

/**
 * Escolhe o rótulo pelo "polo de inacessibilidade": o ponto interno mais
 * distante das fronteiras. Evita que siglas caiam fora de estados côncavos
 * como PA, BA, MG e AL.
 */
function pontoRotulo(poligono, amostras = 24) {
  const lons = poligono.map((p) => p[0]);
  const lats = poligono.map((p) => p[1]);
  const [minLon, maxLon] = [Math.min(...lons), Math.max(...lons)];
  const [minLat, maxLat] = [Math.min(...lats), Math.max(...lats)];
  let melhor = [(minLon + maxLon) / 2, (minLat + maxLat) / 2];
  let melhorDistancia = -1;
  for (let i = 1; i < amostras; i += 1) {
    for (let j = 1; j < amostras; j += 1) {
      const candidato = [minLon + ((maxLon - minLon) * i) / amostras, minLat + ((maxLat - minLat) * j) / amostras];
      if (!dentro(candidato, poligono)) continue;
      let menor = Infinity;
      for (let k = 0, l = poligono.length - 1; k < poligono.length; l = k++) {
        menor = Math.min(menor, distanciaAresta(candidato, poligono[l], poligono[k]));
      }
      if (menor > melhorDistancia) { melhorDistancia = menor; melhor = candidato; }
    }
  }
  return melhor.map((valor) => Number(valor.toFixed(2)));
}

console.log('Buscando malhas do IBGE...');
const resposta = await fetch(SOURCE, { signal: AbortSignal.timeout(120_000) });
if (!resposta.ok) throw new Error(`IBGE respondeu ${resposta.status}`);
const geo = await resposta.json();

const estados = geo.features
  .map((feature) => {
    const codigo = Number(feature.properties.codarea);
    const unidade = UNIDADES[codigo];
    if (!unidade) throw new Error(`Código IBGE não mapeado: ${codigo}`);
    const contorno = limitar(maiorAnel(feature.geometry));
    return { uf: unidade[0], nome: unidade[1], regiao: unidade[2], poligono: contorno, rotulo: pontoRotulo(contorno) };
  })
  .sort((a, b) => a.uf.localeCompare(b.uf, 'pt-BR'));

const achatado = estados.reduce((total, estado) => total + estado.poligono.length, 0);
const conteudo = `/* ------------------------------------------------------------------
 * Divisão política do Brasil — gerado por \`scripts/gerar-mapa-ufs.mjs\`.
 *
 * Fonte: IBGE, malhas territoriais das unidades da federação
 * (https://servicodados.ibge.gov.br/api/v3/malhas). Não editar à mão:
 * rode o script para atualizar.
 *
 * Cada \`poligono\` é uma lista plana de [lon, lat] em WGS84, já fechada.
 * \`rotulo\` é o polo de inacessibilidade, usado para posicionar a sigla.
 * ------------------------------------------------------------------ */

export type RegiaoBrasil = 'Norte' | 'Nordeste' | 'Centro-Oeste' | 'Sudeste' | 'Sul';

export interface EstadoBrasil {
  /** Sigla da unidade da federação. */
  uf: string;
  nome: string;
  regiao: RegiaoBrasil;
  /** Sequência plana [lon, lat, lon, lat, ...] do contorno simplificado. */
  poligono: number[];
  /** Coordenada [lon, lat] recomendada para o rótulo da sigla. */
  rotulo: [number, number];
}

export const estadosBrasil: EstadoBrasil[] = [
${estados.map((e) => `  { uf: '${e.uf}', nome: '${e.nome}', regiao: '${e.regiao}', poligono: [${e.poligono.flat().join(',')}], rotulo: [${e.rotulo[0]},${e.rotulo[1]}] },`).join('\n')}
];

/** Cores por região, usadas no preenchimento do mapa. */
export const COR_REGIAO: Record<RegiaoBrasil, string> = {
  'Norte': '#3f9d6d',
  'Nordeste': '#d9a03f',
  'Centro-Oeste': '#4f9fd8',
  'Sudeste': '#9b7fd4',
  'Sul': '#4fb8c4',
};
`;

mkdirSync(dirname(OUTPUT), { recursive: true });
writeFileSync(OUTPUT, conteudo);
console.log(`${estados.length} UFs gravadas em src/data/mapa-ufs.ts`);
console.log(`Vértices: ${achatado} · tamanho: ${(conteudo.length / 1024).toFixed(1)} KB`);
console.log(`Rótulos: ${estados.map((e) => `${e.uf}@${e.rotulo.join(',')}`).join(' ')}`);
