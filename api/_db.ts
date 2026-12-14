import type { NeonQueryFunction } from '@neondatabase/serverless';

/**
 * Conexão compartilhada com o Neon (serverless).
 * Arquivos com prefixo `_` em /api não viram endpoints no Vercel.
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

let cached: NeonQueryFunction<false, false> | null = null;

export async function getSql(): Promise<NeonQueryFunction<false, false>> {
  if (cached) return cached;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL não configurada no servidor.');
  const { neon } = await import('@neondatabase/serverless');
  cached = neon(url);
  return cached;
}
