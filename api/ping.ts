export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') {
    res.status(405).json({ ok: false });
    return;
  }
  res.status(200).json({
    ok: true,
    time: new Date().toISOString(),
    databaseConfigured: typeof process.env.DATABASE_URL === 'string' && process.env.DATABASE_URL.length > 0,
  });
}
