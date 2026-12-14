import { getSql } from './_db';

export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') {
    res.status(405).json({ ok: false });
    return;
  }
  try {
    const sql = await getSql();
    const rows = await sql`SELECT 1 AS ok`;
    res.status(200).json({ ok: true, row: rows[0] });
  } catch (error) {
    res.status(503).json({ ok: false, error: 'helper_failed' });
  }
}
