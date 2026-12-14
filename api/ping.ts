export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') {
    res.status(405).json({ ok: false });
    return;
  }
  try {
    if (!process.env.DATABASE_URL) {
      res.status(503).json({ ok: false, error: 'database_not_configured' });
      return;
    }
    const { neon } = await import('@neondatabase/serverless');
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`SELECT 1 AS ok`;
    res.status(200).json({ ok: rows[0]?.ok === 1, time: new Date().toISOString() });
  } catch (error) {
    res.status(503).json({
      ok: false,
      error: 'database_unreachable',
    });
  }
}
