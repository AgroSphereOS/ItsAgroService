import { qtd } from '../utils/plural';
/**
 * Geração de PDF profissional para relatórios e listagens.
 *
 * Documento PDF 1.4 gerado nativamente no navegador, sem dependências
 * externas. Suporta A4 em retrato ou paisagem, com margens simétricas:
 * todo texto é alinhado dentro da área útil, nunca na borda da folha.
 *
 * O conteúdo usa duas camadas por página (dados + decoração), permitindo
 * cabeçalho institucional e rodapé numerado sem interferir na tabela.
 */

export interface PdfColuna {
  /** Chave da propriedade na linha de dados. */
  chave: string;
  header: string;
  formato?: 'texto' | 'numero' | 'moeda' | 'percentual';
}

export interface PdfMetadados {
  empresa: string;
  desenvolvedor: string;
  usuario: string;
  geradoEm: Date;
}

export type PdfOrientacao = 'retrato' | 'paisagem';

export interface PdfOpcoes {
  titulo: string;
  descricao?: string;
  categoria?: string;
  colunas: PdfColuna[];
  /** Linhas já ordenadas e filtradas exatamente como exibidas na tabela. */
  linhas: Record<string, string | number>[];
  metadados: PdfMetadados;
  /** Orientação da folha. Paisagem é recomendada para muitas colunas. */
  orientacao?: PdfOrientacao;
}

export interface PdfResultado {
  blob: Blob;
  paginas: number;
  orientacao: PdfOrientacao;
}

/* --------------------------- geometria --------------------------- */

const A4_CURTO = 595.28;
const A4_LONGO = 841.89;
const MARGEM = 40;
const CAB_TOP = 62;
const RODAPE = 34;
const LINHA = 13;
const FONTE = 8.4;
const FONTE_CAB = 8.4;
const FONTE_MINI = 7.4;

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const numeroBr = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
const percentualBr = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatar(valor: string | number | undefined, formato?: string): string {
  if (valor === undefined || valor === null || valor === '') return '-';
  if (typeof valor === 'string') return valor;
  if (formato === 'moeda') return moeda.format(valor);
  if (formato === 'percentual') return `${percentualBr.format(valor)}%`;
  if (formato === 'numero') return numeroBr.format(valor);
  return String(valor);
}

/** Escapa a sintaxe PDF e reduz ao conjunto Latin-1 das fontes base. */
function escapar(texto: string): string {
  return texto.normalize('NFC')
    .replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-').replace(/\u00A0/g, ' ')
    .replace(/[^\x20-\x7E\u00A1-\u00FF]/g, '')
    .replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

/** Largura aproximada em pontos na Helvetica (métricas AFM simplificadas). */
function largura(texto: string, tamanho: number, negrito = false): number {
  let soma = 0;
  for (const caractere of texto) {
    if ('iljt.,:;|!'.includes(caractere)) soma += 0.29;
    else if ('ftrI()[]{}-'.includes(caractere)) soma += 0.35;
    else if ('mwMW@'.includes(caractere)) soma += 0.86;
    else if (caractere >= 'A' && caractere <= 'Z') soma += 0.68;
    else if (caractere >= 'a' && caractere <= 'z') soma += 0.53;
    else soma += 0.52;
  }
  return soma * tamanho * (negrito ? 1.04 : 1);
}

/** Quebra por palavra; palavras isoladas maiores são cortadas por caractere. */
function quebrar(texto: string, maximo: number, tamanho: number): string[] {
  const limpo = escapar(texto).replace(/\s+/g, ' ').trim();
  if (!limpo) return ['-'];
  if (largura(limpo, tamanho) <= maximo) return [limpo];
  const linhas: string[] = [];
  let atual = '';
  for (const palavra of limpo.split(' ')) {
    if (!atual) {
      if (largura(palavra, tamanho) <= maximo) { atual = palavra; continue; }
      let pedaco = '';
      for (const caractere of palavra) {
        if (largura(pedaco + caractere, tamanho) > maximo) { linhas.push(pedaco); pedaco = caractere; }
        else pedaco += caractere;
      }
      atual = pedaco;
      continue;
    }
    const candidata = `${atual} ${palavra}`;
    if (largura(candidata, tamanho) <= maximo) atual = candidata;
    else { linhas.push(atual); atual = palavra; }
  }
  if (atual) linhas.push(atual);
  return linhas;
}

function valorDaLinha(linha: Record<string, string | number>, coluna: PdfColuna, indice: number) {
  const valor = linha[coluna.chave];
  return valor === undefined ? linha[Object.keys(linha)[indice]] : valor;
}

export function gerarPdf(opcoes: PdfOpcoes): PdfResultado {
  const { titulo, descricao, categoria, colunas, linhas, metadados } = opcoes;
  const orientacao: PdfOrientacao = opcoes.orientacao ?? 'retrato';

  const LARGURA = orientacao === 'paisagem' ? A4_LONGO : A4_CURTO;
  const ALTURA = orientacao === 'paisagem' ? A4_CURTO : A4_LONGO;
  const AREA = LARGURA - MARGEM * 2;
  const TOPO = ALTURA - CAB_TOP;
  const BASE = MARGEM + RODAPE;
  /** Posição inicial para texto alinhado à direita dentro da margem. */
  const direita = (texto: string, tamanho: number, negrito = false) =>
    LARGURA - MARGEM - largura(texto, tamanho, negrito);

  /* 1. Larguras: cada coluna recebe o mínimo necessário. A sobra vai para a
        coluna textual mais larga, que aceita quebra de linha sem truncar. */
  const naturais = colunas.map((coluna, indice) => {
    const maiorConteudo = linhas.reduce((maior, linha) => {
      const texto = formatar(valorDaLinha(linha, coluna, indice), coluna.formato);
      return Math.max(maior, largura(texto, FONTE) + 12);
    }, largura(coluna.header, FONTE_CAB, true) + 14);
    return Math.min(maiorConteudo, AREA * 0.5);
  });
  const somaNaturais = naturais.reduce((total, largura) => total + largura, 0);
  let larguras = naturais;
  if (somaNaturais < AREA) {
    let indiceMaior = 0;
    naturais.forEach((largura, indice) => { if (largura > naturais[indiceMaior]) indiceMaior = indice; });
    larguras = [...naturais];
    larguras[indiceMaior] += AREA - somaNaturais;
  } else {
    const fator = AREA / somaNaturais;
    larguras = naturais.map((largura) => Math.max(largura * fator, 30));
  }
  larguras = larguras.map((largura) => Math.max(largura, 30));

  /* 2. Conteúdo das células e altura real de cada linha. */
  const celulas = linhas.map((linha) => colunas.map((coluna, indice) =>
    quebrar(formatar(valorDaLinha(linha, coluna, indice), coluna.formato), larguras[indice] - 10, FONTE)));
  const cabecalhos = colunas.map((coluna, indice) =>
    quebrar(coluna.header, larguras[indice] - 10, FONTE_CAB));
  const alturaCabecalho = Math.max(...cabecalhos.map((celula) => celula.length)) * LINHA + 9;
  const alturas = celulas.map((linhaCelulas) =>
    Math.max(...linhaCelulas.map((celula) => celula.length)) * LINHA + 7);

  /* 3. Paginação: quebra apenas entre linhas inteiras. */
  const conteudos: string[] = [];
  const decoracoes: string[] = [];
  let atual: string[] = [];
  let y = 0;

  /** Logotipo vetorial no cabeçalho. */
  const logo = (x: number, y0: number) => {
    const cx = x + 11;
    const cy = y0 + 11;
    const r = 11;
    const k = 0.5523 * r;
    return [
      '0.984 0.937 0.827 rg',
      `${cx + r} ${cy} m ${cx + r} ${cy + k} ${cx + k} ${cy + r} ${cx} ${cy + r} c ${cx - k} ${cy + r} ${cx - r} ${cy + k} ${cx - r} ${cy} c ${cx - r} ${cy - k} ${cx - k} ${cy - r} ${cx} ${cy - r} c ${cx + k} ${cy - r} ${cx + r} ${cy - k} ${cx + r} ${cy} c f`,
      `0.949 0.678 0.106 rg ${x + 5.4} ${y0 + 5.6} 3.2 10.8 re f`,
      `0.40 0.44 0.18 RG 3.6 w 1 J 1 j`,
      `${x + 5} ${y0 + 12} m ${x + 7} ${y0 + 16} ${x + 9} ${y0 + 16.4} ${x + 10.4} ${y0 + 13} c ${x + 11.8} ${y0 + 9.4} ${x + 12.4} ${y0 + 7.2} ${x + 14.4} ${y0 + 8} c ${x + 16.2} ${y0 + 8.8} ${x + 15.8} ${y0 + 13.4} ${x + 16.8} ${y0 + 14} c S`,
      `BT /F2 12 Tf 0.36 0.40 0.16 rg ${x + 26} ${y0 + 8.4} Td (IT'S) Tj ET`,
      `BT /F1 4.4 Tf 0.36 0.40 0.16 rg ${x + 26.3} ${y0 + 3.6} Td (AGRO SERVICE) Tj ET`,
    ].join('\n');
  };

  const decorar = (numero: number, total: number) => {
    const geradoEm = `Gerado em ${metadados.geradoEm.toLocaleString('pt-BR')}`;
    const usuario = metadados.usuario;
    const rodape = `${metadados.desenvolvedor} \u00b7 documento gerado pelo sistema`;
    const paginacao = `Pagina ${numero} de ${total}`;
    return [
      logo(MARGEM, ALTURA - 46),
      `0.72 0.90 0.49 rg ${MARGEM + 94} ${ALTURA - 32} 1.6 18 re f`,
      `BT /F2 8.6 Tf 0.40 0.46 0.40 rg ${MARGEM + 101} ${ALTURA - 31} Td (${escapar(categoria ? categoria.toUpperCase() : 'RELATORIO')}) Tj ET`,
      `BT /F1 7.2 Tf 0.48 0.53 0.48 rg ${MARGEM + 101} ${ALTURA - 42} Td (${escapar(quebrar(titulo, AREA - 130, 7.2)[0])}) Tj ET`,
      // Data e usuário terminam na margem direita, nunca na borda da folha.
      `BT /F1 ${FONTE_MINI} Tf 0.40 0.46 0.40 rg ${direita(geradoEm, FONTE_MINI)} ${ALTURA - 31} Td (${escapar(geradoEm)}) Tj ET`,
      `BT /F1 ${FONTE_MINI} Tf 0.48 0.53 0.48 rg ${direita(usuario, FONTE_MINI)} ${ALTURA - 42} Td (${escapar(quebrar(usuario, AREA * 0.4, FONTE_MINI)[0])}) Tj ET`,
      `0.85 0.89 0.84 RG 0.7 w ${MARGEM} ${ALTURA - CAB_TOP + 12} m ${LARGURA - MARGEM} ${ALTURA - CAB_TOP + 12} l S`,
      `BT /F1 7 Tf 0.40 0.46 0.40 rg ${MARGEM} ${MARGEM + 16} Td (${escapar(rodape)}) Tj ET`,
      `BT /F1 7 Tf 0.40 0.46 0.40 rg ${direita(paginacao, 7)} ${MARGEM + 16} Td (${escapar(paginacao)}) Tj ET`,
    ].join('\n');
  };

  const desenharCabecalhoTabela = () => {
    atual.push(`0.10 0.16 0.09 rg ${MARGEM} ${y - alturaCabecalho + 5} ${AREA} ${alturaCabecalho - 1} re f`);
    let x = MARGEM + 5;
    cabecalhos.forEach((celula, indice) => {
      const aDireita = Boolean(colunas[indice].formato && colunas[indice].formato !== 'texto');
      let linhaTexto = y - FONTE_CAB + 2;
      celula.forEach((trecho) => {
        const deslocamento = aDireita ? larguras[indice] - 10 - largura(trecho, FONTE_CAB, true) : 0;
        atual.push(`BT /F2 ${FONTE_CAB} Tf 1 1 1 rg ${x + deslocamento} ${linhaTexto} Td (${trecho}) Tj ET`);
        linhaTexto -= LINHA;
      });
      x += larguras[indice];
    });
    y -= alturaCabecalho;
  };

  // Primeira página: título, resumo e tabela.
  atual.push(`BT /F2 15.5 Tf 0.09 0.14 0.08 rg ${MARGEM} ${TOPO - 16} Td (${escapar(titulo)}) Tj ET`);
  y = TOPO - 33;
  if (descricao) {
    atual.push(`BT /F1 8.8 Tf 0.36 0.42 0.36 rg ${MARGEM} ${y} Td (${escapar(quebrar(descricao, AREA, 8.8)[0])}) Tj ET`);
    y -= 13;
  }
  const resumo = `${qtd(linhas.length, 'registro')} \u00b7 ${qtd(colunas.length, 'coluna')} \u00b7 ${orientacao === 'paisagem' ? 'A4 paisagem' : 'A4 retrato'} \u00b7 ordena\u00e7\u00e3o e filtros conforme a listagem`;
  atual.push(`BT /F1 7.6 Tf 0.44 0.49 0.44 rg ${MARGEM} ${y} Td (${escapar(resumo)}) Tj ET`);
  y -= 20;
  desenharCabecalhoTabela();

  celulas.forEach((linhaCelulas, indiceLinha) => {
    const alturaLinha = alturas[indiceLinha];
    if (y - alturaLinha < BASE) {
      conteudos.push(atual.join('\n'));
      y = TOPO - 18;
      atual = [];
      desenharCabecalhoTabela();
    }
    if (indiceLinha % 2 === 1) {
      atual.push(`0.952 0.963 0.945 rg ${MARGEM} ${y - alturaLinha + 6} ${AREA} ${alturaLinha - 1} re f`);
    }
    let x = MARGEM + 5;
    linhaCelulas.forEach((celula, indiceColuna) => {
      const aDireita = Boolean(colunas[indiceColuna].formato && colunas[indiceColuna].formato !== 'texto');
      let linhaTexto = y - FONTE + 2;
      celula.forEach((trecho, indiceTrecho) => {
        const deslocamento = aDireita && indiceTrecho === 0
          ? larguras[indiceColuna] - 10 - largura(trecho, FONTE) : 0;
        atual.push(`BT /F1 ${FONTE} Tf 0.15 0.19 0.14 rg ${x + deslocamento} ${linhaTexto} Td (${trecho}) Tj ET`);
        linhaTexto -= LINHA;
      });
      x += larguras[indiceColuna];
    });
    y -= alturaLinha;
  });

  /* 4. Total geral das colunas numéricas. */
  const indiceTotal = colunas.findIndex((coluna) => coluna.formato === 'numero' || coluna.formato === 'moeda');
  if (indiceTotal >= 0 && linhas.length) {
    const soma = linhas.reduce((total, linha) => {
      const valor = valorDaLinha(linha, colunas[indiceTotal], indiceTotal);
      return typeof valor === 'number' ? total + valor : total;
    }, 0);
    const alturaLinha = LINHA + 8;
    if (y - alturaLinha < BASE) {
      conteudos.push(atual.join('\n'));
      y = TOPO - 18;
      atual = [];
      desenharCabecalhoTabela();
    }
    atual.push(`0.72 0.90 0.49 rg ${MARGEM} ${y - alturaLinha + 6} ${AREA} ${alturaLinha - 1} re f`);
    atual.push(`BT /F2 ${FONTE} Tf 0.09 0.14 0.08 rg ${MARGEM + 5} ${y - FONTE + 2} Td (TOTAL GERAL) Tj ET`);
    const textoTotal = formatar(soma, colunas[indiceTotal].formato);
    let xTotal = MARGEM + 5;
    for (let i = 0; i < indiceTotal; i += 1) xTotal += larguras[i];
    atual.push(`BT /F2 ${FONTE} Tf 0.09 0.14 0.08 rg ${xTotal + larguras[indiceTotal] - 10 - largura(textoTotal, FONTE, true)} ${y - FONTE + 2} Td (${escapar(textoTotal)}) Tj ET`);
  }

  conteudos.push(atual.join('\n'));
  const totalPaginas = conteudos.length;
  conteudos.forEach((_, indice) => decoracoes.push(decorar(indice + 1, totalPaginas)));

  /* 5. Serialização PDF 1.4 byte a byte. */
  const objetos: string[] = ['<< /Type /Catalog /Pages 2 0 R >>'];
  objetos.push(`<< /Type /Pages /Kids [${conteudos.map((_, indice) => `${6 + indice * 3} 0 R`).join(' ')}] /Count ${totalPaginas} >>`);
  objetos.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  objetos.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  objetos.push(`<< /Title (${escapar(`${titulo} \u00b7 ${metadados.empresa}`)}) /Author (${escapar(metadados.usuario)}) /Creator (${escapar(metadados.desenvolvedor)}) /Producer (AgroSphere OS) >>`);
  conteudos.forEach((conteudo, indice) => {
    const idConteudo = objetos.length + 2;
    const idDecoracao = objetos.length + 3;
    objetos.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${LARGURA} ${ALTURA}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents [${idConteudo} 0 R ${idDecoracao} 0 R] >>`);
    const fluxo = `1 1 1 rg 0 0 ${LARGURA} ${ALTURA} re f\n${conteudo}`;
    objetos.push(`<< /Length ${fluxo.length} >>\nstream\n${fluxo}\nendstream`);
    objetos.push(`<< /Length ${decoracoes[indice].length} >>\nstream\n${decoracoes[indice]}\nendstream`);
  });

  const partes: string[] = ['%PDF-1.4\n'];
  const deslocamentos: number[] = [];
  let posicao = partes[0].length;
  objetos.forEach((conteudo, indice) => {
    const bloco = `${indice + 1} 0 obj\n${conteudo}\nendobj\n`;
    deslocamentos.push(posicao);
    partes.push(bloco);
    posicao += bloco.length;
  });
  let xref = `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  deslocamentos.forEach((deslocamento) => { xref += `${String(deslocamento).padStart(10, '0')} 00000 n \n`; });
  xref += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${posicao}\n%%EOF`;
  partes.push(xref);

  const saida = partes.join('');
  const bytes = new Uint8Array(saida.length);
  for (let i = 0; i < saida.length; i += 1) bytes[i] = saida.charCodeAt(i) & 0xFF;
  return { blob: new Blob([bytes], { type: 'application/pdf' }), paginas: totalPaginas, orientacao };
}

/** Nome de arquivo padronizado, sem acentos e com data. */
export function nomeArquivoPdf(titulo: string): string {
  const slug = titulo.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${slug}_${new Date().toISOString().slice(0, 10)}.pdf`;
}
