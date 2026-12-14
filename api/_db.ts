/**
 * Conexão compartilhada com o Neon via API HTTP.
 * Evita falhas de empacotamento WebSocket/TCP em funções serverless.
 */

/** Entidades aceitas pela sincronização. Impede escrita em tabelas alheias. */
export const ENTITIES = [
  // Pessoas e parceiros
  'users', 'clients', 'employees', 'roles', 'suppliers', 'producers', 'carriers',
  // Cadastros e patrimônio
  'banks', 'asset_categories', 'brands', 'toll_tags',
  // Financeiro
  'bank_accounts', 'expense_cards', 'expense_categories', 'payable_categories', 'payable_doc_types', 'goals',
  // Operação
  'coordinations', 'supervisions', 'branches',
  'service_locations', 'service_location_types',
  'file_types', 'pending_types',
  'products', 'product_types', 'seeds', 'services', 'audit_results',
  // Plataforma e auditoria
  'notifications', 'report_exports', 'recent_pages', 'activity_log',
  'workspace_settings', 'theme', 'onboarding_steps', 'dashboard_widgets',
] as const;

export type EntityName = (typeof ENTITIES)[number];

export function isEntity(value: unknown): value is EntityName {
  return typeof value === 'string' && (ENTITIES as readonly string[]).includes(value);
}

function converterParametro(valor: unknown): unknown {
  if (Array.isArray(valor)) {
    return `{${valor.map((item) => {
      const texto = String(item).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      return `"${texto}"`;
    }).join(',')}}`;
  }
  if (valor instanceof Date) return valor.toISOString();
  return valor;
}

let cached: any = null;

export async function getSql(): Promise<any> {
  if (cached) return cached;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL não configurada no servidor.');
  const host = new URL(url).hostname;
  const indice = host.indexOf('.');
  if (indice < 0) throw new Error('Host Neon inválido.');
  const endpoint = `https://api.${host.slice(indice + 1)}/sql`;

  cached = async (strings: TemplateStringsArray, ...inserts: unknown[]) => {
    let query = '';
    const params: unknown[] = [];
    for (let i = 0; i < strings.length; i += 1) {
      query += strings[i];
      if (i < inserts.length) {
        params.push(converterParametro(inserts[i]));
        query += `$${params.length}`;
      }
    }
    const resposta = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Neon-Connection-String': url,
        'Neon-Raw-Text-Output': 'true',
        'Neon-Array-Mode': 'true',
      },
      body: JSON.stringify({ query, params }),
    });
    if (!resposta.ok) throw new Error(`Neon HTTP ${resposta.status}`);
    const dados = await resposta.json() as {
      fields?: { name: string }[];
      rows?: unknown[][];
      rowCount?: number;
    };
    const campos = dados.fields ?? [];
    return (dados.rows ?? []).map((linha) =>
      Object.fromEntries(campos.map((campo, indice) => [campo.name, linha[indice]])),
    );
  };
  return cached;
}
