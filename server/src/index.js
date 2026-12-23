// 던전 브레이커 경매장: 요청을 받아 장부(House) 하나로 넘겨요
import { DurableObject } from 'cloudflare:workers';
import { House } from './house.js';
import ADMIN from './admin.html';

const MAX_BODY = 4000, TRY_MAX = 10, TRY_MS = 10 * 60e3;
const ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';   // 헷갈리는 0 O 1 I 뺌, 32글자
const json = (o, status = 200, h = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...h } });
const hex = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, '0')).join('');
const newCode = () => [...crypto.getRandomValues(new Uint8Array(12))].map(x => ABC[x & 31]).join('').replace(/(.{4})(?=.)/g, '$1-');
const tidy = v => String(v || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
const newId = () => crypto.randomUUID().replace(/-/g, '');

export default {
  async fetch(req, env) {
    const url = new URL(req.url), from = req.headers.get('origin') || '';
    if (url.pathname === '/admin' && req.method === 'GET') return new Response(ADMIN, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'" } });
    const admin = url.pathname === '/admin/api';
    if (!admin && url.pathname !== '/api') return new Response('던전 브레이커 경매장 서버예요', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    // 게임은 정해 둔 주소에서만, 관리 페이지는 이 주소에서만
    const ok = admin ? from === url.origin : env.ORIGINS.split(',').map(s => s.trim()).includes(from);
    const cors = ok && !admin ? { 'access-control-allow-origin': from, vary: 'Origin' } : {};
    if (req.method === 'OPTIONS') return new Response(null, { status: ok ? 204 : 403, headers: { ...cors, 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'POST', 'access-control-max-age': '86400' } });
    if (!ok || req.method !== 'POST') return json({ ok: false, err: 'bad' }, 403);
    const text = await req.text(); if (text.length > MAX_BODY) return json({ ok: false, err: 'bad' }, 413, cors);
    let body; try { body = JSON.parse(text); } catch (e) { return json({ ok: false, err: 'bad' }, 400, cors); }
    if (!body || typeof body !== 'object') return json({ ok: false, err: 'bad' }, 400, cors);
    const key = (req.headers.get('authorization') || '').replace(/^Bearer /, '').slice(0, 200), ip = req.headers.get('cf-connecting-ip') || '-';
    try { return json(await env.HOUSE.get(env.HOUSE.idFromName('main')).ask(admin, key, ip, body), 200, cors); }
    catch (e) { console.error(e); return json({ ok: false, err: 'server' }, 500, cors); }
  },
};

export class AuctionHouse extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); const sql = ctx.storage.sql;
    this.house = new House({ all: (q, ...a) => sql.exec(q, ...a).toArray(), run: (q, ...a) => { sql.exec(q, ...a); }, tx: f => ctx.storage.transactionSync(f) }, { now: () => Date.now(), rand: newId });
    this.miss = new Map();   // 틀린 횟수 (메모리에만 두고 저장하지 않아요)
  }
  // 틀린 코드를 10분에 10번 넣으면 10분 동안 막아요
  blocked(ip) { const m = this.miss.get(ip); if (m && m.t < Date.now()) { this.miss.delete(ip); return false; } return !!m && m.n >= TRY_MAX; }
  wrong(ip) { const m = this.miss.get(ip) || { n: 0 }; m.n++; m.t = Date.now() + TRY_MS; if (this.miss.size > 5000) this.miss.clear(); this.miss.set(ip, m); }
  async ask(admin, key, ip, b) {
    if (admin) {
      ip = 'admin ' + ip; if (this.blocked(ip)) return { ok: false, err: 'wait' };
      const pw = this.env.ADMIN_PW || '';
      if (pw.length < 8) return { ok: false, err: 'setup' };
      let k = ''; try { k = decodeURIComponent(key); } catch (e) {}
      if (await hex(k) !== await hex(pw)) { this.wrong(ip); return { ok: false, err: 'code' }; }
      if (b.op === 'new') {
        const n = Math.min(30, Math.max(1, Math.floor(+b.n) || 1)), codes = [];
        for (let i = 0; i < n; i++) { const c = newCode(); this.house.newPlayer(await hex(tidy(c)), c.slice(-4)); codes.push(c); }
        return { ok: true, codes };
      }
      if (b.op === 'recode') { const c = newCode(), r = this.house.recode(String(b.pid), await hex(tidy(c)), c.slice(-4)); return r.ok ? { ok: true, codes: [c] } : r; }
      return this.house.admin(b);
    }
    const h = await hex(tidy(key)), p = this.house.who(h);
    // 맞는 코드는 언제나 통과: 학교처럼 여럿이 한 인터넷을 써도 한 명의 오타로 모두 막히지 않게
    if (!p) { if (this.blocked(ip)) return { ok: false, err: 'wait' }; this.wrong(ip); return { ok: false, err: 'code' }; }
    return b.op === 'join' ? this.house.join(h, b.nick) : this.house.call(p.pid, b);
  }
}
