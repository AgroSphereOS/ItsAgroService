/** Plural do português para contagens na interface: "1 conta", "5 contas", "0 contas". */
export function plural(n: number, singular: string, pluralForma?: string): string {
  return n === 1 || n === -1 ? singular : (pluralForma ?? pluralDe(singular));
}

/** "5 contas", "1 cartão", "3 cartões". */
export function qtd(n: number, singular: string, pluralForma?: string): string {
  return `${n.toLocaleString('pt-BR')} ${plural(n, singular, pluralForma)}`;
}

function pluralDe(palavra: string): string {
  return palavra.split(' ').map((p) => {
    if (/ão$/.test(p)) return p.replace(/ão$/, 'ões');
    if (/ês$/.test(p)) return p.replace(/ês$/, 'eses');
    if (/[rz]$/.test(p)) return `${p}es`;
    if (/m$/.test(p)) return p.replace(/m$/, 'ns');
    if (/l$/.test(p)) return p.replace(/l$/, 'is');
    return `${p}s`;
  }).join(' ');
}
