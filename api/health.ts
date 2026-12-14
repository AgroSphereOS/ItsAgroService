/**
 * GET /api/health — verifica se a API e o banco Neon estão acessíveis.
 * O app usa este endpoint para decidir entre modo nuvem e modo local.
 * Público de propósito: não devolve nenhum dado do banco.
 */
export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') {
    res.status(405).json({ ok: false, error: 'method_not_allowed' });
    return;
  }
  try {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL missing');
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('missing');
    const host = new URL(url).hostname;
    const endpoint = `https://api.${host.slice(host.indexOf('.') + 1)}/sql`;
    const resposta = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Neon-Connection-String': url,
        'Neon-Raw-Text-Output': 'true',
        'Neon-Array-Mode': 'true',
      },
      body: JSON.stringify({ query: 'SELECT 1 AS ok', params: [] }),
    });
    if (!resposta.ok) throw new Error('health failed');
    const dados = await resposta.json() as { rows?: unknown[][] };
    const conectado = dados.rows?.[0]?.[0] === '1';
    res.status(200).json({
      ok: true,
      time: new Date().toISOString(),
      database: conectado ? 'connected' : 'unknown',
    });
  } catch {
    // Nunca vaza detalhes internos (ex.: string de conexão) na resposta.
    res.status(503).json({ ok: false, error: 'db_unreachable' });
  }
}
