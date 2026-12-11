/**
 * Assistente do WhatsApp — motor de respostas.
 *
 * Segue o mesmo caminho do sistema real:
 *   pedido (texto ou áudio transcrito) -> consulta fechada -> conferência do
 *   perfil -> resposta em texto (WhatsApp) e roteiro de fala (áudio).
 *
 * No sistema real, a escolha da consulta é feita por uma IA com "tool
 * calling"; aqui, por regras locais. As consultas, os dados e as permissões
 * são exatamente os do site: a IA nunca acessa o banco direto, só escolhe
 * uma destas funções.
 */
import { pertenceAoCliente, podeAcessarTela, PERFIL_ROTULO, type Perfil } from '../config/access';
import type { ScreenId } from '../types/platform';
import type { CartaoDespesaRecord, ContaBancariaRecord, MetaMensalRecord } from '../data/administracao-data';
import type { LocalServicoRecord, ProdutorRecord, TransportadoraRecord } from '../data/operacao-data';
import type { ClienteRecord } from '../data/cadastros-data';
import type { LocalEmbarqueMapa } from '../data/gestao-data';

export interface ContextoAssistente {
  nome: string;
  perfil: Perfil;
  empresa: string | null;
  contas: ContaBancariaRecord[];
  cartoes: CartaoDespesaRecord[];
  metas: MetaMensalRecord[];
  produtores: ProdutorRecord[];
  transportadoras: TransportadoraRecord[];
  locais: LocalServicoRecord[];
  clientes: ClienteRecord[];
  ordens: LocalEmbarqueMapa[];
  producao: { realizado: number; meta: number; percentual: number };
}

export interface RespostaAssistente {
  /** Mensagem escrita, com *negrito* no estilo do WhatsApp. */
  texto: string;
  /** Roteiro do áudio: números por extenso, sem símbolos. */
  fala: string;
  /** Consulta escolhida, como apareceria no log do servidor. */
  consulta: string;
  /** Tela cuja permissão foi conferida (null = sem dado restrito). */
  tela: ScreenId | null;
  permitido: boolean;
}

/* ------------------------------------------------------------------ */
/* Números por extenso (para a voz)                                    */
/* ------------------------------------------------------------------ */

const UNIDADES = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze',
  'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
const DEZENAS = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const CENTENAS = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];

function feminino(palavra: string): string {
  return palavra.replace(/^um$/, 'uma').replace(/^dois$/, 'duas').replace(/entos$/, 'entas');
}

function ate999(n: number, fem: boolean): string {
  if (n === 0) return '';
  if (n === 100) return 'cem';
  const partes: string[] = [];
  const c = Math.floor(n / 100), r = n % 100;
  if (c) partes.push(fem ? feminino(CENTENAS[c]) : CENTENAS[c]);
  if (r) {
    if (r < 20) partes.push(fem ? feminino(UNIDADES[r]) : UNIDADES[r]);
    else {
      const d = Math.floor(r / 10), u = r % 10;
      partes.push(u ? `${DEZENAS[d]} e ${fem ? feminino(UNIDADES[u]) : UNIDADES[u]}` : DEZENAS[d]);
    }
  }
  return partes.join(' e ');
}

/** 1532 -> "mil quinhentos e trinta e dois". `fem` para toneladas, O.S. etc. */
export function extenso(valor: number, fem = false): string {
  let n = Math.round(Math.abs(valor));
  if (n === 0) return 'zero';
  const grupos: { valor: number; sing: string; plur: string }[] = [
    { valor: 1_000_000_000, sing: 'um bilhão', plur: 'bilhões' },
    { valor: 1_000_000, sing: 'um milhão', plur: 'milhões' },
    { valor: 1000, sing: 'mil', plur: 'mil' },
  ];
  const partes: string[] = [];
  for (const g of grupos) {
    const q = Math.floor(n / g.valor);
    if (!q) continue;
    if (g.valor === 1000) partes.push(q === 1 ? 'mil' : `${ate999(q, fem)} mil`);
    else partes.push(q === 1 ? g.sing : `${ate999(q, false)} ${g.plur}`);
    n %= g.valor;
  }
  if (n) partes.push(ate999(n, fem));
  // "mil e quinhentos", "um milhão e duzentos mil": "e" só antes do último grupo curto.
  if (partes.length > 1) {
    const ultimo = partes[partes.length - 1];
    const resto = valor % 1000;
    const usaE = resto < 100 || resto % 100 === 0;
    return usaE ? `${partes.slice(0, -1).join(', ')} e ${ultimo}` : partes.join(', ');
  }
  return (valor < 0 ? 'menos ' : '') + partes[0];
}

function reaisFala(valor: number): string {
  const inteiro = Math.round(Math.abs(valor));
  const texto = `${extenso(inteiro)} ${inteiro === 1 ? 'real' : 'reais'}`;
  return valor < 0 ? `menos ${texto}` : texto;
}

function toneladasFala(valor: number): string {
  const inteiro = Math.round(valor);
  return `${extenso(inteiro, true)} ${inteiro === 1 ? 'tonelada' : 'toneladas'}`;
}

const UF_NOME: Record<string, string> = Object.fromEntries(
  Object.entries({
    MS: 'Mato Grosso do Sul', MT: 'Mato Grosso', GO: 'Goiás', PR: 'Paraná', SP: 'São Paulo', MG: 'Minas Gerais', BA: 'Bahia',
    RS: 'Rio Grande do Sul', SC: 'Santa Catarina', RJ: 'Rio de Janeiro', DF: 'Distrito Federal', RO: 'Rondônia', TO: 'Tocantins',
    MA: 'Maranhão', PI: 'Piauí', PA: 'Pará', AM: 'Amazonas', AC: 'Acre', RR: 'Roraima', AP: 'Amapá', CE: 'Ceará',
    PE: 'Pernambuco', AL: 'Alagoas', SE: 'Sergipe', RN: 'Rio Grande do Norte', PB: 'Paraíba', ES: 'Espírito Santo',
  }),
);

/** Primeira letra maiúscula em cada frase do roteiro de fala. */
function frases(texto: string): string {
  return texto.replace(/\*/g, '').replace(/(^|[.!?]\s+)([a-zà-ú])/g, (_m, p: string, l: string) => p + l.toUpperCase());
}

function titulo(texto: string): string {
  return texto.toLowerCase().replace(/(^|\s)(\S)/g, (_m, e: string, l: string) => e + l.toUpperCase())
    .replace(/ (De|Da|Do|Dos|Das|E) /g, (m) => m.toLowerCase());
}

function telefoneFala(tel: string): string {
  const d = tel.replace(/\D/g, '');
  return [d.slice(0, 2), d.slice(2, -4), d.slice(-4)].filter(Boolean).map((g) => g.split('').join(' ')).join(', ');
}

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const ton = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2, minimumFractionDigits: 2 });

/* ------------------------------------------------------------------ */
/* Entendimento do pedido                                              */
/* ------------------------------------------------------------------ */

export function normalizar(texto: string): string {
  return ` ${texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()} `;
}

const tem = (t: string, ...padroes: RegExp[]) => padroes.some((p) => p.test(t));

const ESTADOS: Record<string, string> = {
  'mato grosso do sul': 'MS', 'mato grosso': 'MT', goias: 'GO', parana: 'PR', 'sao paulo': 'SP', 'minas gerais': 'MG', minas: 'MG',
  bahia: 'BA', 'rio grande do sul': 'RS', 'santa catarina': 'SC', 'rio de janeiro': 'RJ', 'distrito federal': 'DF',
  rondonia: 'RO', tocantins: 'TO', maranhao: 'MA', piaui: 'PI', para: 'PA', amazonas: 'AM', acre: 'AC', roraima: 'RR',
  amapa: 'AP', ceara: 'CE', pernambuco: 'PE', alagoas: 'AL', sergipe: 'SE', 'rio grande do norte': 'RN', paraiba: 'PB',
  'espirito santo': 'ES',
};
// Siglas que não se confundem com palavras comuns ("se", "to", "pe"...).
const SIGLAS_SEGURAS = ['mt', 'ms', 'go', 'pr', 'sp', 'mg', 'ba', 'rs', 'sc', 'rj', 'df', 'ro', 'rr', 'ap', 'ce', 'rn', 'pb'];

function ufMencionada(t: string): string | null {
  for (const nome of Object.keys(ESTADOS).sort((a, b) => b.length - a.length)) {
    // "para" só conta como estado em "no para"/"do para".
    if (nome === 'para' ? / (no|do) para /.test(t) : t.includes(` ${nome} `)) return ESTADOS[nome];
  }
  for (const sigla of SIGLAS_SEGURAS) if (t.includes(` ${sigla} `)) return sigla.toUpperCase();
  return null;
}

type Status = LocalEmbarqueMapa['status'];

function statusMencionado(t: string): Status | null {
  if (tem(t, / alerta/, / problema/, / atras/, / errad/, / complica/)) return 'Com alerta';
  if (tem(t, / check ?in/, / chegou /, / chegada/, / nao chegaram/, / sem equipe/)) return 'Sem check-in';
  if (tem(t, / parad/, / sem movimento/)) return 'Sem movimento';
  if (tem(t, / em dia /, / tudo certo/, / ok /, / normal/)) return 'Em dia';
  return null;
}

const PALAVRAS_GENERICAS = new Set(['agro', 'agricola', 'alimentos', 'comercio', 'industria', 'agroindustrial', 'ltda', 'brasil',
  'do', 'da', 'de', 'e', 'sa', 's', 'a', 'cooperativa', 'trading', 'log', 'mt', 'ms', 'go', 'pr', 'cereais', 'armazens', 'gerais',
  'agronegocio', 'unidade', 'santa', 'maria']);

function empresaMencionada(t: string, ordens: LocalEmbarqueMapa[]): string | null {
  for (const o of ordens) {
    const chave = normalizar(o.cliente).trim().split(' ').find((p) => p.length >= 3 && !PALAVRAS_GENERICAS.has(p));
    if (chave && t.includes(` ${chave} `)) return chave.toUpperCase();
  }
  return null;
}

function cidadeMencionada(t: string, ordens: LocalEmbarqueMapa[]): string | null {
  const cidades = [...new Set(ordens.map((o) => o.cidade))].sort((a, b) => b.length - a.length);
  return cidades.find((c) => t.includes(normalizar(c))) ?? null;
}

/* ------------------------------------------------------------------ */
/* Respostas                                                           */
/* ------------------------------------------------------------------ */

function primeiroNome(nome: string) {
  return nome.split(' ')[0];
}

function negar(ctx: ContextoAssistente, assunto: string, consulta: string, tela: ScreenId): RespostaAssistente {
  const alternativa = ctx.perfil === 'cliente'
    ? 'Posso te mostrar as suas ordens de serviço ou quanto foi embarcado hoje.'
    : 'Posso te ajudar com as ordens de serviço, produtores e transportadoras.';
  return {
    texto: `Desculpe, ${primeiroNome(ctx.nome)}, *${assunto}* não faz parte do seu acesso (${PERFIL_ROTULO[ctx.perfil]}).\n\n${alternativa}`,
    fala: frases(`Desculpe, ${primeiroNome(ctx.nome)}. ${assunto} não faz parte do seu acesso. ${alternativa}`),
    consulta, tela, permitido: false,
  };
}

function exemplos(perfil: Perfil): string[] {
  if (perfil === 'gerencia') return ['Quanto temos de saldo hoje?', 'Tem alguma carga com problema?', 'Como está a produção do dia?', 'Tem alguma conta negativa?'];
  if (perfil === 'funcionario') return ['Quais O.S. estão sem check-in em Mato Grosso?', 'Tem carga com alerta?', 'Qual o telefone do produtor Adelar?', 'Quanto embarcou hoje?'];
  return ['Como estão minhas cargas?', 'Quanto foi embarcado hoje?', 'Tem alguma carga com problema?'];
}

export function exemplosDoPerfil(perfil: Perfil) {
  return exemplos(perfil);
}

function menu(ctx: ContextoAssistente): RespostaAssistente {
  const lista = exemplos(ctx.perfil);
  return {
    texto: `Olá, ${primeiroNome(ctx.nome)}! Sou o assistente da IT'S AgroService. Pode escrever ou mandar áudio. Por exemplo:\n\n${lista.map((e) => `• ${e}`).join('\n')}`,
    fala: `Olá, ${primeiroNome(ctx.nome)}! Sou o assistente da IT'S AgroService. Pode me mandar um áudio perguntando, por exemplo: ${lista.slice(0, 2).join(' Ou: ')}`,
    consulta: 'menu_de_ajuda()', tela: null, permitido: true,
  };
}

function naoEntendi(ctx: ContextoAssistente): RespostaAssistente {
  const lista = exemplos(ctx.perfil).slice(0, 3);
  return {
    texto: `Não entendi bem. Você quer saber alguma destas coisas?\n\n${lista.map((e) => `• ${e}`).join('\n')}`,
    fala: `Desculpe, não entendi bem. Você quer saber, por exemplo: ${lista.slice(0, 2).join(' Ou: ')}`,
    consulta: 'nenhuma: pedido não reconhecido', tela: null, permitido: true,
  };
}

function saldo(ctx: ContextoAssistente, soNegativas: boolean): RespostaAssistente {
  const consulta = soNegativas ? 'contas_negativas()' : 'saldo_contas()';
  if (!podeAcessarTela(ctx.perfil, 'bank-accounts')) return negar(ctx, 'o saldo das contas bancárias', consulta, 'bank-accounts');
  const total = ctx.contas.reduce((s, c) => s + c.saldo, 0);
  const negativas = ctx.contas.filter((c) => c.saldo < 0);
  const lista = (soNegativas ? negativas : [...ctx.contas].sort((a, b) => b.saldo - a.saldo))
    .map((c) => `• ${c.identificacao}: ${brl.format(c.saldo)}`).join('\n');
  if (soNegativas) {
    return {
      texto: negativas.length ? `*${negativas.length} contas estão negativas:*\n\n${lista}` : 'Nenhuma conta está negativa agora. 👍',
      fala: negativas.length
        ? frases(`${extenso(negativas.length, true)} contas estão negativas. ${negativas.map((c) => `${c.identificacao}, com ${reaisFala(c.saldo)}`).join('. ')}.`)
        : 'Nenhuma conta está negativa agora.',
      consulta, tela: 'bank-accounts', permitido: true,
    };
  }
  return {
    texto: `*Saldo consolidado hoje: ${brl.format(total)}*\n\n${lista}\n\n${negativas.length ? `⚠️ ${negativas.length} contas estão negativas.` : 'Nenhuma conta negativa.'}`,
    fala: `O saldo consolidado hoje é de ${reaisFala(total)}, somando ${extenso(ctx.contas.length, true)} contas. ${negativas.length ? `Atenção: ${extenso(negativas.length, true)} delas estão negativas, ${negativas.map((c) => c.identificacao).join(' e ')}.` : 'Nenhuma conta está negativa.'}`,
    consulta, tela: 'bank-accounts', permitido: true,
  };
}

function cartoes(ctx: ContextoAssistente): RespostaAssistente {
  if (!podeAcessarTela(ctx.perfil, 'expense-cards')) return negar(ctx, 'os cartões de despesa', 'cartoes_ativos()', 'expense-cards');
  const ativos = ctx.cartoes.filter((c) => c.ativo);
  return {
    texto: ativos.length ? `*${ativos.length} cartões ativos:*\n\n${ativos.map((c) => `• ${c.nome} (final ${c.finalQuatro}): limite ${brl.format(c.limiteMensal)}`).join('\n')}` : 'Nenhum cartão de despesa ativo no momento.',
    fala: ativos.length ? `Há ${extenso(ativos.length)} cartões ativos.` : 'Nenhum cartão de despesa está ativo no momento.',
    consulta: 'cartoes_ativos()', tela: 'expense-cards', permitido: true,
  };
}

function producao(ctx: ContextoAssistente): RespostaAssistente {
  if (!podeAcessarTela(ctx.perfil, 'cockpit')) return negar(ctx, 'a produção e as metas', 'producao_do_dia()', 'cockpit');
  const { realizado, meta, percentual } = ctx.producao;
  return {
    texto: `*Produção classificada: ${ton.format(realizado)} t*\nMeta do período: ${ton.format(meta)} t (${percentual.toLocaleString('pt-BR')}%)\nFaltam ${ton.format(Math.max(meta - realizado, 0))} t.`,
    fala: `A produção classificada está em ${toneladasFala(realizado)}, de uma meta de ${toneladasFala(meta)}. Isso é ${extenso(Math.round(percentual))} por cento da meta.`,
    consulta: 'producao_do_dia()', tela: 'cockpit', permitido: true,
  };
}

function metas(ctx: ContextoAssistente): RespostaAssistente {
  if (!podeAcessarTela(ctx.perfil, 'goals')) return negar(ctx, 'as metas', 'metas_do_mes()', 'goals');
  const hoje = new Date();
  const meta = ctx.metas.find((m) => m.ano === hoje.getFullYear() && m.mes === hoje.getMonth() + 1);
  const ano = ctx.metas.filter((m) => m.ano === hoje.getFullYear()).reduce((s, m) => s + m.toneladas, 0);
  return {
    texto: meta ? `*Meta de ${hoje.toLocaleDateString('pt-BR', { month: 'long' })}: ${ton.format(meta.toneladas)} t*\nTotal planejado no ano: ${ton.format(ano)} t.` : 'Ainda não há meta cadastrada para este mês. Dá pra definir em Gestão › Metas.',
    fala: meta ? `A meta deste mês é de ${toneladasFala(meta.toneladas)}. No ano, o planejado soma ${toneladasFala(ano)}.` : 'Ainda não há meta cadastrada para este mês.',
    consulta: 'metas_do_mes()', tela: 'goals', permitido: true,
  };
}

function buscarContato<T extends { nome: string; telefone: string }>(
  ctx: ContextoAssistente, t: string, lista: T[], tipo: string, tela: ScreenId, detalhe: (item: T) => string,
  detalheFala: (item: T) => string = () => '',
): RespostaAssistente {
  const consultaBase = `buscar_${tipo}`;
  if (!podeAcessarTela(ctx.perfil, tela)) return negar(ctx, `os dados de ${tipo}s`, `${consultaBase}()`, tela);
  const palavras = t.trim().split(' ').filter((p) => p.length >= 4 && !['qual', 'telefone', 'numero', 'contato', 'produtor', 'transportadora', 'cliente', 'empresa', 'passa', 'manda', 'quero', 'sobre'].includes(p));
  const achados = lista.filter((item) => palavras.some((p) => normalizar(item.nome).includes(` ${p}`)));
  const consulta = `${consultaBase}(nome: "${palavras.join(' ')}")`;
  if (!palavras.length || !achados.length) {
    return {
      texto: `Não encontrei ${tipo === 'produtor' ? 'esse produtor' : tipo === 'cliente' ? 'esse cliente' : 'essa transportadora'}. Pode me dizer o nome de novo?`,
      fala: `Não encontrei ${tipo === 'produtor' ? 'esse produtor' : tipo === 'cliente' ? 'esse cliente' : 'essa transportadora'}. Pode me dizer o nome de novo?`,
      consulta, tela, permitido: true,
    };
  }
  const top = achados.slice(0, 3);
  return {
    texto: top.map((item) => `*${item.nome}*\n📞 ${item.telefone}\n${detalhe(item)}`).join('\n\n') + (achados.length > 3 ? `\n\n…e mais ${achados.length - 3}.` : ''),
    fala: top.length === 1
      ? frases(`${titulo(top[0].nome)}${detalheFala(top[0])}. O telefone é ${telefoneFala(top[0].telefone)}.`)
      : `Encontrei ${extenso(achados.length)} resultados. O primeiro é ${top[0].nome}. Mandei os telefones por escrito.`,
    consulta, tela, permitido: true,
  };
}

function ordens(ctx: ContextoAssistente, t: string, apenasTotal: boolean): RespostaAssistente {
  if (!podeAcessarTela(ctx.perfil, 'shipments')) return negar(ctx, 'as ordens de serviço', 'ordens_servico()', 'shipments');
  const status = statusMencionado(t);
  const uf = ufMencionada(t);
  const cidade = cidadeMencionada(t, ctx.ordens);
  const empresa = empresaMencionada(t, ctx.ordens);
  const filtros: string[] = [];
  let aviso = '';
  let base = ctx.ordens;

  if (ctx.perfil === 'cliente') {
    base = base.filter((o) => pertenceAoCliente(o.cliente, ctx.empresa));
    filtros.push(`empresa: "${ctx.empresa}" (forçado pelo perfil)`);
    if (empresa && !pertenceAoCliente(empresa, ctx.empresa)) {
      aviso = `Só posso mostrar as ordens da *${ctx.empresa}*. `;
    }
  } else if (empresa) {
    base = base.filter((o) => normalizar(o.cliente).includes(` ${empresa.toLowerCase()}`));
    filtros.push(`cliente: "${empresa}"`);
  }
  if (status) { base = base.filter((o) => o.status === status); filtros.push(`status: "${status}"`); }
  if (cidade) { base = base.filter((o) => o.cidade === cidade); filtros.push(`cidade: "${cidade}"`); }
  else if (uf) { base = base.filter((o) => o.uf === uf); filtros.push(`uf: "${uf}"`); }

  const embarcado = base.reduce((s, o) => s + o.embarcadoHoje, 0);
  const consulta = `${apenasTotal ? 'embarcado_hoje' : 'ordens_servico'}(${filtros.join(', ')})`;
  const onde = cidade ? ` em ${cidade}` : uf ? ` em ${uf}` : '';
  const ondeFala = cidade ? ` em ${cidade}` : uf ? ` em ${UF_NOME[uf] ?? uf}` : '';
  const qual = status ? ` ${status.toLowerCase()}` : '';

  if (apenasTotal) {
    return {
      texto: `${aviso}*Embarcado hoje${onde}: ${ton.format(embarcado)} t*\nEm ${base.length} ${base.length === 1 ? 'ordem de serviço' : 'ordens de serviço'}.`,
      fala: frases(`${aviso}Hoje foram embarcadas ${toneladasFala(embarcado)}${ondeFala}, em ${extenso(base.length, true)} ${base.length === 1 ? 'ordem de serviço' : 'ordens de serviço'}.`),
      consulta, tela: 'shipments', permitido: true,
    };
  }
  if (!base.length) {
    return {
      texto: `${aviso}Nenhuma ordem de serviço${qual}${onde} agora. ✅`,
      fala: frases(`${aviso}Não tem nenhuma ordem de serviço${qual}${ondeFala} agora.`),
      consulta, tela: 'shipments', permitido: true,
    };
  }
  const lista = base.slice(0, 5).map((o) => `• *O.S. ${o.os}* · ${o.cidade}/${o.uf}\n   ${o.cliente}\n   ${o.status} · ${ton.format(o.embarcadoHoje)} t hoje`).join('\n');
  const contagem = (s: Status) => base.filter((o) => o.status === s).length;
  const partes = (['Em dia', 'Sem check-in', 'Com alerta', 'Sem movimento'] as Status[])
    .filter((s) => contagem(s) > 0).map((s) => `${extenso(contagem(s), true)} ${s.toLowerCase()}`);
  const plural = base.length === 1 ? 'ordem de serviço' : 'ordens de serviço';
  const resumoFala = status || partes.length < 2
    ? `${extenso(base.length, true)} ${plural}${qual}${ondeFala}.`
    : `${extenso(base.length, true)} ${plural}${ondeFala}: ${partes.slice(0, -1).join(', ')} e ${partes[partes.length - 1]}.`;
  const primeira = base[0];
  return {
    texto: `${aviso}*${base.length} ${plural}${qual}${onde}:*\n\n${lista}${base.length > 5 ? `\n\n…e mais ${base.length - 5}. A lista completa está em Relatórios, no site.` : ''}`,
    fala: frases(`${aviso}Encontrei ${resumoFala} ${base.length === 1 ? 'É' : 'A primeira é'} a ordem ${primeira.os.split('').join(' ')}, em ${primeira.cidade}, ${primeira.status.toLowerCase()}. ${base.length > 1 ? 'Mandei a lista por escrito.' : ''}`).trim(),
    consulta, tela: 'shipments', permitido: true,
  };
}

/** Escolhe a consulta para o pedido e devolve a resposta já filtrada pelo perfil. */
export function responder(pergunta: string, ctx: ContextoAssistente): RespostaAssistente {
  const t = normalizar(pergunta);
  if (t.trim().length < 2 || tem(t, /^ (oi|ola|opa|bom dia|boa tarde|boa noite|ajuda|menu|inicio) ?$/, / o que (voce|vc) (faz|sabe)/, / como (funciona|usa)/)) return menu(ctx);

  if (tem(t, / negativ/, / no vermelho/) && tem(t, / conta/, / saldo/, / banco/)) return saldo(ctx, true);
  if (tem(t, / saldo/, / dinheiro/, / conta bancaria/, / contas bancarias/, / quanto (temos|tem) (em|no) (caixa|banco)/, / itau/, / sicoob/, / btg/)) return saldo(ctx, false);
  if (tem(t, / cartao/, / cartoes/, / cartoes de despesa/)) return cartoes(ctx);
  if (tem(t, / meta/)) return tem(t, / producao/) ? producao(ctx) : metas(ctx);
  if (tem(t, / producao/, / produziu/, / classificad/, / classificou/)) return producao(ctx);
  if (tem(t, / produtor/)) return buscarContato(ctx, t, ctx.produtores, 'produtor', 'producers', (p) => `${p.cidade}/${p.uf} · ${p.tipoDocumento} ${p.documento}`,
    (p) => `, de ${titulo(p.cidade)}, ${UF_NOME[p.uf] ?? p.uf}`);
  if (tem(t, / transportadora/, / frete/)) return buscarContato(ctx, t, ctx.transportadoras, 'transportadora', 'carriers', (tr) => `Contato: ${tr.contato} · ${tr.regiao}`,
    (tr) => `, contato ${tr.contato}`);
  if (ctx.perfil !== 'cliente' && tem(t, / telefone do cliente/, / contato do cliente/, / dados do cliente/)) {
    const lista = ctx.clientes.map((c) => ({ ...c, nome: c.razaoSocial }));
    return buscarContato(ctx, t, lista, 'cliente', 'clients', (c) => `${c.cidade}/${c.uf} · CNPJ ${c.cnpj}`);
  }
  if (tem(t, / embarc(ou|ado|ada|amos|aram)/, / quanto (saiu|carregou|carregamos)/, / toneladas/)) return ordens(ctx, t, true);
  if (tem(t, / o ?s /, / ordem/, / ordens/, / carga/, / cargas/, / embarque/, / check ?in/, / alerta/, / atras/, / problema/, / pendenc/, / parad/))
    return ordens(ctx, t, false);
  return naoEntendi(ctx);
}

/** Duração aproximada da fala, como um áudio do WhatsApp (≈14 caracteres/s). */
export function duracaoFala(fala: string): number {
  return Math.max(2, Math.round(fala.length / 14));
}

/** Telefones de exemplo dos usuários de demonstração. */
export const TELEFONES_DEMO: Record<string, string> = {
  'demo-gerencia': '+55 66 99901-2040',
  'demo-funcionario': '+55 66 99923-1187',
  'demo-cliente': '+55 49 99812-3345',
};
