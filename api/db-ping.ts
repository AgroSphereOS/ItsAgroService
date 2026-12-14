export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') {
    res.status(405).json({ ok: false });
    return;
  }
  try {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('missing database url');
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
    if (!resposta.ok) throw new Error(`http ${resposta.status}`);
    const dados = await resposta.json() as { rows?: unknown[][] };
    res.status(200).json({ ok: true, database: dados.rows?.[0]?.[0] === '1' ? 'connected' : 'unknown' });
  } catch {
    res.status(503).json({ ok: false, database: 'unreachable' });
  }
}
