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
    const { neon } = await import('@neondatabase/serverless');
    const sql = neon(process.env.DATABASE_URL);
    const ping = await sql`SELECT 1 AS ok`;
    res.status(200).json({
      ok: true,
      time: new Date().toISOString(),
      database: ping[0]?.ok === 1 ? 'connected' : 'unknown',
    });
  } catch {
    // Nunca vaza detalhes internos (ex.: string de conexão) na resposta.
    res.status(503).json({ ok: false, error: 'db_unreachable' });
  }
}
