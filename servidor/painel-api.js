const ORIGINS = ['https://evandojunior.com.br', 'https://www.evandojunior.com.br', 'http://evandojunior.com.br', 'http://www.evandojunior.com.br', 'https://evandonjr26.github.io'];
async function sha(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
export default {
  async fetch(req, env) {
    const o = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
      'Access-Control-Allow-Methods': 'GET,PUT,OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization,Content-Type',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin'
    };
    const out = (b, s = 200) => new Response(typeof b === 'string' ? b : JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (new URL(req.url).pathname !== '/data') return out({ error: 'not found' }, 404);
    const fk = 'fail:' + (req.headers.get('CF-Connecting-IP') || 'x');
    const fails = Number(await env.DATA.get(fk) || 0);
    if (fails >= 5) return out({ error: 'Muitas tentativas. Espere 1 hora.' }, 429);
    const pw = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
    if (!pw || await sha(pw) !== env.PASS_HASH) {
      await env.DATA.put(fk, String(fails + 1), { expirationTtl: 3600 });
      return out({ error: 'Senha incorreta' }, 401);
    }
    if (req.method === 'GET') return out(await env.DATA.get('state') || 'null');
    if (req.method === 'PUT') {
      const t = await req.text();
      if (t.length > 2e6) return out({ error: 'grande demais' }, 413);
      try { const v = JSON.parse(t); if (!v || !v.water) throw 0; } catch (e) { return out({ error: 'invalido' }, 400); }
      await env.DATA.put('state', t);
      return out({ ok: true });
    }
    return out({ error: 'metodo' }, 405);
  }
};
