// API da lista compartilhada. Quem abre o app edita a mesma lista.
import { INICIAL, CONFIG_INICIAL } from './inicial.js';

const LISTAS = ['a', 'b', 'sa', 'sb'];
const CAMPOS = {
  k: (x) => (LISTAS.includes(x) ? x : undefined),
  n: (x) => (typeof x === 'string' ? x.trim().slice(0, 40) : undefined),
  v: (x) => (Number.isFinite(x) ? Math.max(0, Math.min(999999, Math.round(x))) : undefined),
  dia: (x) => (x === 0 || x === 1 ? x : undefined),
  ic: (x) => (typeof x === 'string' && /^[a-z]$/.test(x) ? x : undefined),
  divi: (x) => (x === 0 || x === 1 ? x : undefined),
  pos: (x) => (Number.isFinite(x) ? x : undefined),
  sug: (x) => (x === 0 || x === 1 ? x : undefined),
  fora: (x) => (x === 0 || x === 1 ? x : undefined),
};
const inteiro = (a, b) => (x) => (Number.isInteger(x) && x >= a && x <= b ? x : undefined);
const nome = (x) => (typeof x === 'string' ? x.trim().slice(0, 14) : undefined);
const meses = (x) => (Array.isArray(x) && x.length <= 12 && x.every((m) => Number.isInteger(m) && m >= 0 && m < 12) ? [...new Set(x)].sort((p, q) => p - q) : undefined);
const CONFIG = { na: nome, nb: nome, ma: meses, mb: meses, da: inteiro(0, 31), db: inteiro(0, 31), n: inteiro(1, 12), d: inteiro(1, 30), lim: inteiro(0, 5000) };

let pronto;
function preparar(db) {
  return (pronto ??= (async () => {
    await db.batch([
      db.prepare('CREATE TABLE IF NOT EXISTS viagem_item (id TEXT PRIMARY KEY, k TEXT NOT NULL, n TEXT NOT NULL DEFAULT \'\', v INTEGER NOT NULL DEFAULT 0, dia INTEGER NOT NULL DEFAULT 0, ic TEXT NOT NULL DEFAULT \'n\', divi INTEGER NOT NULL DEFAULT 0, pos REAL NOT NULL DEFAULT 0, sug INTEGER NOT NULL DEFAULT 0, fora INTEGER NOT NULL DEFAULT 0)'),
      db.prepare('CREATE TABLE IF NOT EXISTS viagem_config (chave TEXT PRIMARY KEY, valor TEXT NOT NULL)'),
      db.prepare('CREATE TABLE IF NOT EXISTS viagem_rev (id INTEGER PRIMARY KEY, rev INTEGER NOT NULL)'),
    ]);
    if (await db.prepare('SELECT rev FROM viagem_rev WHERE id = 1').first()) return;
    await db.batch([
      ...INICIAL.map((r) => db.prepare('INSERT OR IGNORE INTO viagem_item (id, k, n, v, dia, ic, divi, pos, sug) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(r.id, r.k, r.n, r.v, r.dia, r.ic, r.divi, r.pos, r.sug)),
      ...Object.entries(CONFIG_INICIAL).map(([c, v]) => db.prepare('INSERT OR IGNORE INTO viagem_config (chave, valor) VALUES (?, ?)').bind(c, JSON.stringify(v))),
      db.prepare('INSERT OR IGNORE INTO viagem_rev (id, rev) VALUES (1, 1)'),
    ]);
  })().catch((e) => { pronto = undefined; throw e; }));
}

async function estado(db) {
  const [r, i, c] = await db.batch([
    db.prepare('SELECT rev FROM viagem_rev WHERE id = 1'),
    db.prepare('SELECT id, k, n, v, dia, ic, divi, pos, sug FROM viagem_item WHERE fora = 0 ORDER BY pos, id'),
    db.prepare('SELECT chave, valor FROM viagem_config'),
  ]);
  const cfg = {};
  for (const x of c.results) cfg[x.chave] = JSON.parse(x.valor);
  return { rev: r.results[0].rev, itens: i.results, cfg };
}

function comandos(db, ops) {
  const out = [];
  for (const op of ops) {
    if (op?.t === 'cfg' && Object.hasOwn(CONFIG, op.chave)) {
      const v = CONFIG[op.chave](op.valor);
      if (v === undefined) return null;
      out.push(db.prepare('INSERT INTO viagem_config (chave, valor) VALUES (?1, ?2) ON CONFLICT(chave) DO UPDATE SET valor = ?2').bind(op.chave, JSON.stringify(v)));
    } else if (op?.t === 'item' && typeof op.id === 'string' && /^[\w-]{1,40}$/.test(op.id) && op.set && typeof op.set === 'object') {
      const cols = [], vals = [];
      for (const [c, x] of Object.entries(op.set)) {
        if (!Object.hasOwn(CAMPOS, c)) return null;
        const v = CAMPOS[c](x);
        if (v === undefined) return null;
        cols.push(c); vals.push(v);
      }
      if (!cols.length) return null;
      // Só grava os campos que mudaram: duas pessoas mexendo no mesmo gasto não se atropelam.
      out.push(op.novo && cols.includes('k')
        ? db.prepare(`INSERT INTO viagem_item (id, ${cols.join(', ')}) SELECT ?, ${cols.map(() => '?').join(', ')} WHERE (SELECT COUNT(*) FROM viagem_item WHERE fora = 0) < 300 ON CONFLICT(id) DO UPDATE SET ${cols.map((c) => `${c} = excluded.${c}`).join(', ')}`).bind(op.id, ...vals)
        : db.prepare(`UPDATE viagem_item SET ${cols.map((c) => c + ' = ?').join(', ')} WHERE id = ?`).bind(...vals, op.id));
    } else return null;
  }
  return out;
}

const json = (x, status = 200) => new Response(JSON.stringify(x), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (!u.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    try {
      if (u.pathname === '/api/viagem' && req.method === 'GET') {
        await preparar(env.DB);
        const visto = Number(u.searchParams.get('rev'));
        if (visto) {
          const r = await env.DB.prepare('SELECT rev FROM viagem_rev WHERE id = 1').first();
          if (r.rev === visto) return json({ rev: visto });
        }
        return json(await estado(env.DB));
      }
      if (u.pathname === '/api/viagem' && req.method === 'POST') {
        const o = req.headers.get('origin');
        if (o && o !== u.origin) return json({ erro: 'origem' }, 403);
        const txt = await req.text();
        if (txt.length > 50000) return json({ erro: 'grande' }, 413);
        let corpo;
        try { corpo = JSON.parse(txt); } catch { return json({ erro: 'formato' }, 400); }
        if (!Array.isArray(corpo?.ops) || !corpo.ops.length || corpo.ops.length > 80) return json({ erro: 'formato' }, 400);
        await preparar(env.DB);
        const cs = comandos(env.DB, corpo.ops);
        if (!cs) return json({ erro: 'formato' }, 400);
        await env.DB.batch([...cs, env.DB.prepare('UPDATE viagem_rev SET rev = rev + 1 WHERE id = 1')]);
        return json(await estado(env.DB));
      }
      return json({ erro: 'nao existe' }, 404);
    } catch (e) {
      console.error(e);
      return json({ erro: 'falhou' }, 500);
    }
  },
};
