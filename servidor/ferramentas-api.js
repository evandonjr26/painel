// Ferramentas do Evando: LinkAula (sala em tempo real) e Transfere Fácil (arquivos temporários)
const ORIGINS = ['https://evandojunior.com.br', 'https://www.evandojunior.com.br', 'http://evandojunior.com.br', 'http://www.evandojunior.com.br', 'https://evandonjr26.github.io'];
const MAX = 25 * 1024 * 1024 - 1024; // limite do KV por arquivo
const TTL = 3600; // arquivos somem em 1 hora

export class Room {
  constructor(state) { this.state = state; }
  async fetch(req) {
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('ws', { status: 426 });
    const [c, s] = Object.values(new WebSocketPair());
    const role = new URL(req.url).searchParams.get('r') === 'show' ? 'show' : 'ctl';
    this.state.acceptWebSocket(s, [role]);
    // avisa quem já está na sala
    const hello = JSON.stringify({ t: 'join', role });
    for (const w of this.state.getWebSockets()) if (w !== s) try { w.send(hello) } catch (e) {}
    return new Response(null, { status: 101, webSocket: c });
  }
  webSocketMessage(ws, msg) {
    if (typeof msg !== 'string' || msg.length > 900000) return;
    if (msg === 'ping') { try { ws.send('pong') } catch (e) {} return; }
    for (const w of this.state.getWebSockets()) if (w !== ws) try { w.send(msg) } catch (e) {}
  }
  webSocketClose(ws) { try { ws.close() } catch (e) {} }
  webSocketError(ws) { try { ws.close() } catch (e) {} }
}

const code = () => String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));

export default {
  async fetch(req, env) {
    const o = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type,X-Name,X-Code',
      'Access-Control-Expose-Headers': 'X-Name',
      'Access-Control-Max-Age': '86400', 'Vary': 'Origin'
    };
    const out = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    const u = new URL(req.url), p = u.pathname.split('/').filter(Boolean);

    // LinkAula: /sala/123456?r=show|ctl  (WebSocket)
    if (p[0] === 'sala' && /^\d{4,8}$/.test(p[1] || '')) {
      return env.ROOM.get(env.ROOM.idFromName(p[1])).fetch(req);
    }

    // Transfere Fácil
    if (p[0] === 'envio') {
      // POST /envio  (corpo = arquivo; X-Name; X-Code opcional p/ juntar vários arquivos)
      if (req.method === 'POST' && !p[1]) {
        const ip = req.headers.get('CF-Connecting-IP') || 'x', rk = 'rate:' + ip;
        const n = Number(await env.FILES.get(rk) || 0);
        if (n >= 60) return out({ error: 'Muitos envios. Tente mais tarde.' }, 429);
        const buf = await req.arrayBuffer();
        if (!buf.byteLength) return out({ error: 'Arquivo vazio' }, 400);
        if (buf.byteLength > MAX) return out({ error: 'Arquivo maior que 25 MB' }, 413);
        const name = decodeURIComponent(req.headers.get('X-Name') || 'arquivo').slice(0, 200);
        const type = (req.headers.get('Content-Type') || 'application/octet-stream').slice(0, 100);
        let c = req.headers.get('X-Code') || '', list = [];
        if (c) { const m = await env.FILES.get('m:' + c, 'json'); if (!m) return out({ error: 'Código expirou' }, 404); list = m; }
        else c = code();
        if (list.length >= 20) return out({ error: 'Máximo de 20 arquivos por código' }, 400);
        const id = list.length;
        await env.FILES.put('f:' + c + ':' + id, buf, { expirationTtl: TTL });
        list.push({ id, name, type, size: buf.byteLength, at: Date.now() });
        await env.FILES.put('m:' + c, JSON.stringify(list), { expirationTtl: TTL });
        await env.FILES.put(rk, String(n + 1), { expirationTtl: 3600 });
        return out({ code: c, files: list });
      }
      // GET /envio/123456  → lista
      if (req.method === 'GET' && /^\d{6}$/.test(p[1] || '') && !p[2]) {
        const m = await env.FILES.get('m:' + p[1], 'json');
        return m ? out({ code: p[1], files: m }) : out({ error: 'Código não encontrado ou expirou' }, 404);
      }
      // GET /envio/123456/0  → arquivo
      if (req.method === 'GET' && /^\d{6}$/.test(p[1] || '') && /^\d+$/.test(p[2] || '')) {
        const m = await env.FILES.get('m:' + p[1], 'json'), f = m && m[Number(p[2])];
        const b = f && await env.FILES.get('f:' + p[1] + ':' + p[2], 'arrayBuffer');
        if (!b) return out({ error: 'Arquivo não encontrado ou expirou' }, 404);
        return new Response(b, { headers: { ...cors, 'Content-Type': f.type, 'X-Name': encodeURIComponent(f.name), 'Content-Disposition': "attachment; filename*=UTF-8''" + encodeURIComponent(f.name), 'Cache-Control': 'no-store' } });
      }
    }
    return out({ error: 'not found' }, 404);
  }
};
