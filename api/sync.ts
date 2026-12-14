import { exigirUsuario, lerCorpo, neonSql, responder } from './_auth';
import { ehSoAcrescimo, podeAcrescentarEntidade, podeEscreverEntidade, podeLerEntidade } from '../src/config/access';

const ENTITIES = [
  'users','clients','employees','roles','suppliers','producers','carriers','banks','asset_categories','brands','toll_tags',
  'bank_accounts','expense_cards','expense_categories','payable_categories','payable_doc_types','goals',
  'coordinations','supervisions','branches','service_locations','service_location_types','file_types','pending_types',
  'products','product_types','seeds','services','audit_results','notifications','report_exports','recent_pages','activity_log',
  'workspace_settings','theme','onboarding_steps','dashboard_widgets',
] as const;
type EntityName = typeof ENTITIES[number];
function isEntity(value: unknown): value is EntityName {
  return typeof value === 'string' && (ENTITIES as readonly string[]).includes(value);
}

interface WriteRow {
  entity: string;
  id: string;
  data: Record<string, unknown>;
  updatedAt: string;
}

interface ReplaceSpec {
  entity: string;
  ids: string[];
  /** Último instante de servidor conhecido pelo cliente (concorrência otimista). */
  knownServerTime: string;
}

interface SyncBody {
  writes?: WriteRow[];
  replace?: ReplaceSpec[];
}

function isValidId(id: unknown): id is string {
  return typeof id === 'string' && id.length > 0 && id.length <= 128;
}

function isValidDate(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 40 && !Number.isNaN(Date.parse(value));
}

/** Tamanho máximo de um registro (JSON), para ninguém encher o banco com uma linha só. */
const MAX_BYTES_REGISTRO = 64 * 1024;

/**
 * Data de alteração enviada pelo cliente, limitada ao relógio do servidor.
 * Sem isso, um registro datado no futuro venceria qualquer edição seguinte
 * e travaria as exclusões daquela entidade.
 */
function dataLimitada(valor: string): string {
  const agora = Date.now();
  return new Date(Math.min(Date.parse(valor), agora)).toISOString();
}

/**
 * Sincronização bidirecional com o Neon — exige login.
 *
 * GET  /api/sync?since=ISO&entities=a,b — linhas alteradas após `since`,
 *      somente das entidades que o perfil da sessão pode ler.
 * POST /api/sync { writes, replace }    — grava alterações do cliente,
 *      somente nas entidades que o perfil pode gravar.
 *
 * Conflitos usam last-write-wins por registro. Exclusões só são aplicadas
 * quando o servidor não recebeu nada mais novo desde o `knownServerTime`
 * informado pelo cliente (concorrência otimista); caso contrário, o cliente
 * recebe `skipped` e baixa primeiro o estado atual.
 *
 * A trilha de auditoria e o histórico de exportações são só de acréscimo:
 * linhas existentes nunca são alteradas nem apagadas por /api/sync, e o
 * autor de cada registro novo é o usuário da sessão.
 */
export default async function handler(req: any, res: any) {
  try {
    const usuario = await exigirUsuario(req, res);
    if (!usuario) return;
    const sql = neonSql;
    const legiveis = ENTITIES.filter((entidade) => podeLerEntidade(usuario.perfil, entidade));

    if (req.method === 'GET') {
      const sinceRaw = typeof req.query?.since === 'string' ? req.query.since : '';
      const since = sinceRaw && !Number.isNaN(Date.parse(sinceRaw))
        ? new Date(sinceRaw).toISOString()
        : new Date(0).toISOString();
      const entitiesParam = typeof req.query?.entities === 'string' ? req.query.entities : '';
      const pedidas = entitiesParam.split(',').map((e: string) => e.trim()).filter(isEntity);
      const entities = pedidas.length ? pedidas.filter((e: string) => legiveis.includes(e as never)) : [...legiveis];

      const rows = entities.length
        ? await sql`SELECT entity, id, data, updated_at FROM records
            WHERE updated_at > ${since} AND entity = ANY(${entities}) ORDER BY updated_at ASC LIMIT 2000`
        : [];

      responder(res, 200, {
        serverTime: new Date().toISOString(),
        rows: rows.map((r: any) => ({
          entity: r.entity,
          id: r.id,
          data: r.data,
          updatedAt: new Date(r.updated_at).toISOString(),
        })),
      });
      return;
    }

    if (req.method === 'POST') {
      const body = lerCorpo(req) as SyncBody;
      const writes = Array.isArray(body.writes) ? body.writes : [];
      const replace = Array.isArray(body.replace) ? body.replace : [];
      let applied = 0;
      let denied = 0;

      for (const w of writes.slice(0, 2000)) {
        if (!w || !isEntity(w.entity) || !isValidId(w.id) || !isValidDate(w.updatedAt)) continue;
        if (!w.data || typeof w.data !== 'object' || Array.isArray(w.data)) continue;
        const json = JSON.stringify(w.data);
        if (json.length > MAX_BYTES_REGISTRO) { denied += 1; continue; }

        if (ehSoAcrescimo(w.entity)) {
          if (!podeAcrescentarEntidade(usuario.perfil, w.entity)) { denied += 1; continue; }
          const data = w.entity === 'activity_log' ? { ...w.data, usuario: usuario.nome } : w.data;
          await sql`
            INSERT INTO records (entity, id, data, updated_at)
            VALUES (${w.entity}, ${w.id}, ${JSON.stringify(data)}::jsonb, NOW())
            ON CONFLICT (entity, id) DO NOTHING`;
          applied += 1;
          continue;
        }

        if (!podeEscreverEntidade(usuario.perfil, w.entity)) { denied += 1; continue; }
        await sql`
          INSERT INTO records (entity, id, data, updated_at)
          VALUES (${w.entity}, ${w.id}, ${json}::jsonb, ${dataLimitada(w.updatedAt)})
          ON CONFLICT (entity, id) DO UPDATE SET
            data = CASE WHEN EXCLUDED.updated_at > records.updated_at THEN EXCLUDED.data ELSE records.data END,
            updated_at = GREATEST(records.updated_at, EXCLUDED.updated_at)`;
        applied += 1;
      }

      const skipped: string[] = [];
      let deleted = 0;
      for (const spec of replace.slice(0, 40)) {
        if (!spec || !isEntity(spec.entity) || !Array.isArray(spec.ids) || !isValidDate(spec.knownServerTime)) continue;
        // Apagar exige poder gravar E enxergar a entidade inteira; nunca em registros de auditoria.
        if (ehSoAcrescimo(spec.entity) || !podeEscreverEntidade(usuario.perfil, spec.entity)
          || !podeLerEntidade(usuario.perfil, spec.entity)) {
          continue;
        }
        const ids = spec.ids.filter(isValidId).slice(0, 2000);
        const [{ max }] = await sql`SELECT MAX(updated_at) AS max FROM records WHERE entity = ${spec.entity}`;
        const serverMax = max ? new Date(String(max)).getTime() : 0;
        if (serverMax > new Date(spec.knownServerTime).getTime()) {
          skipped.push(spec.entity);
          continue;
        }
        const result = await sql`DELETE FROM records WHERE entity = ${spec.entity} AND NOT (id = ANY(${ids})) RETURNING id`;
        deleted += result.length;
      }

      responder(res, 200, { serverTime: new Date().toISOString(), applied, deleted, skipped, denied });
      return;
    }

    responder(res, 405, { ok: false, error: 'method_not_allowed' });
  } catch {
    responder(res, 503, { ok: false, error: 'db_unreachable' });
  }
}
