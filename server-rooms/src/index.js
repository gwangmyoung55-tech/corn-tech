// 던전 브레이커 실시간 방: 방 목록과 소개만 맡아요. 싸움은 두 게임이 중계로 바로 주고받아요
import { DurableObject } from 'cloudflare:workers';
import { Hall } from './hall.js';
import { nickOf } from './nick.js';

const MAX_MSG = 9000, PER_SEC = 30, MAX_BAD = 20, MAX_CONN = 500, HELLO_MS = 10e3, TICK_MS = 10e3, ICE_TTL = 7200, ICE_KEEP = 3600e3, QUIET_MS = 7e3, MAX_NEW = 10, MAX_IP = 20;
// 알아볼 수 없게 바꾸기: 인터넷 주소 · 열쇠 · 방 비밀번호를 그대로 적어 두지 않으려고요
const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
const net = ip => ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip;   // 새 방식 주소(IPv6)는 한 집을 한 곳으로
const origins = env => env.ORIGINS.split(',').map(s => s.trim());

export default {
  async fetch(req, env) {
    const text = (s, status) => new Response(s, { status, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    if (new URL(req.url).pathname !== '/ws' || req.headers.get('upgrade') !== 'websocket') return text('던전 브레이커 실시간 방 서버예요', 404);
    if (!origins(env).includes(req.headers.get('origin') || '')) return text('bad', 403);
    return env.ROOMS.get(env.ROOMS.idFromName('main'), { locationHint: 'apac' }).fetch(req);
  },
};

export class RoomHall extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.rate = new WeakMap(); this.iceBox = new Map();
    this.hall = new Hall({ now: () => Date.now(), rand: () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32 });
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => { const s = await ctx.storage.get('hall'); if (!s) return; this.hall.load(s);
      const live = new Set(ctx.getWebSockets().map(w => w.deserializeAttachment()).filter(a => a.st === 2).map(a => a.id)), out = this.hall.sync(live);   // 새로 켜졌으면 없어진 연결 정리
      if (out.length || live.size !== s.ppl.length) await this.send(out, true); });
  }
  async fetch(req) {
    if (this.ctx.getWebSockets().length >= MAX_CONN) return new Response('busy', { status: 503 });
    const ip = await hash((this.env.TURN_KEY || '') + net(req.headers.get('cf-connecting-ip') || '-')), same = this.ctx.getWebSockets().map(w => w.deserializeAttachment()).filter(a => a.ip === ip && a.st < 3);
    if (same.length >= MAX_IP || same.filter(a => a.st < 2).length >= MAX_NEW) return new Response('slow', { status: 429 });
    const [a, b] = Object.values(new WebSocketPair()), id = crypto.randomUUID();
    this.ctx.acceptWebSocket(b, [id]); b.serializeAttachment({ id, ip, st: 0, t: Date.now() });
    await this.wake(); return new Response(null, { status: 101, webSocket: a });
  }
  async webSocketMessage(ws, raw) {
    const r = this.rate.get(ws) || { t: 0, n: 0, bad: 0 }, t = Date.now(); this.rate.set(ws, r);
    if (t - r.t >= 1000) { r.t = t; r.n = 0; }
    let m = null; if (typeof raw === 'string' && raw.length <= MAX_MSG && ++r.n <= PER_SEC) try { m = JSON.parse(raw); } catch (e) {}
    if (!m || typeof m !== 'object') { if (++r.bad >= MAX_BAD) this.bye(ws); return; }
    const a = ws.deserializeAttachment();
    if (a.st === 2 && m.k === 'foe') return this.look(ws, a);
    if (a.st === 2 && (m.k === 'make' || m.k === 'join')) m.pw = typeof m.pw === 'string' && /^\d{4,8}$/.test(m.pw) ? await hash('pw' + m.pw) : undefined;
    if (a.st === 2) return this.send(this.hall.on(a.id, m), m.k !== 'sig');
    if (a.st === 0 && m.k === 'hello') return this.hello(ws, a, m);
  }
  // 초대 코드 없이 들어와요. 열쇠(key)는 게임이 스스로 지은 긴 글이고, 끊겼다 온 사람을 알아보는 데만 써요
  async hello(ws, a, m) {
    a.st = 1; ws.serializeAttachment(a); if (typeof m.key !== 'string' || !/^[0-9a-f]{32}$/.test(m.key)) { this.put(ws, { k: 'err', e: 'ver' }); return this.bye(ws); }
    const pid = await hash('key' + m.key); if (ws.readyState !== WebSocket.OPEN) return;   // 그 사이에 나갔어요
    a.st = 2; ws.serializeAttachment(a); await this.send(this.hall.enter(a.id, { pid, ip: a.ip, nick: nickOf(m.n), card: m.card, v: m.v }), true);
  }
  // 상대가 아직 있나: 게임은 4초마다 ping을 보내요. 조용하면 나간 걸로 해요
  async look(ws, a) {
    const id = this.hall.foeOf(a.id), f = id && this.ctx.getWebSockets(id)[0]; if (!id) return this.put(ws, { k: 'away' });
    if (f) { const p = this.ctx.getWebSocketAutoResponseTimestamp(f), r = this.rate.get(f); if (Date.now() - Math.max(p ? +p : 0, r ? r.t : 0, f.deserializeAttachment().t) < QUIET_MS) return; this.bye(f); return this.gone(f); }
    await this.send(this.hall.leave(id), true);
  }
  async webSocketClose(ws) { this.bye(ws); await this.gone(ws); }   // 닫는 인사에 바로 답해요
  async webSocketError(ws) { await this.gone(ws); }
  async gone(ws) { const a = ws.deserializeAttachment(); if (a.st === 2) { a.st = 3; ws.serializeAttachment(a); await this.send(this.hall.leave(a.id), true); } }
  async alarm() {
    const t = Date.now(); for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a.st < 2 && t - a.t >= HELLO_MS - 500) { this.put(ws, { k: 'err', e: 'slow' }); this.bye(ws); } }
    await this.send(this.hall.tick(), true);
  }

  async send(out, save) {
    // 말은 기다리지 않고 바로 보내요: 다른 사람 일이 끼어들어 순서가 바뀌지 않게
    for (const { to, msg } of out) if (msg.k !== 'ice') for (const ws of this.ctx.getWebSockets(to)) { this.put(ws, msg); if (msg.e === 'twice') this.bye(ws); }
    if (save) {   // 잠들어도 방을 잊지 않게 잠깐 적어 두고, 아무도 없으면 하루 경기 수만 남겨요
      this.ctx.storage.put('hall', this.hall.save()); await this.wake();
    }
    const who = out.filter(o => o.msg.k === 'ice').map(o => o.to); if (!who.length) return;
    const servers = await this.iceFor(out.find(o => o.msg.k === 'ice').key); for (const id of who) for (const ws of this.ctx.getWebSockets(id)) this.put(ws, { k: 'ice', servers });
  }
  // 같은 방의 같은 두 사람이면 한 시간 동안 같은 이름표를 다시 써요
  async iceFor(key) {
    const t = Date.now(); for (const [k, v] of this.iceBox) if (t - v.t > ICE_KEEP) this.iceBox.delete(k);
    const old = this.iceBox.get(key); if (old) return old.s; const s = await this.ice(); if (s) this.iceBox.set(key, { t, s }); return s;
  }
  // 두 명이 모였을 때만 2시간짜리 중계 이름표. 열쇠는 서버 비밀 값에만 있어요
  async ice() {
    if (this.env.ICE_TEST) return JSON.parse(this.env.ICE_TEST);
    try {
      const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${this.env.TURN_ID}/credentials/generate-ice-servers`, { method: 'POST', headers: { authorization: 'Bearer ' + this.env.TURN_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ ttl: ICE_TTL }) });
      if (r.ok) return (await r.json()).iceServers; console.error('ice', r.status);
    } catch (e) { console.error('ice', e.message); }
    return null;
  }
  async wake() {   // 인사를 기다리는 연결이 있으면 5초, 방만 있으면 10초마다
    const wait = this.ctx.getWebSockets().some(w => w.deserializeAttachment().st < 2); if (!wait && !this.hall.rooms.size) return;
    if (await this.ctx.storage.getAlarm() === null) await this.ctx.storage.setAlarm(Date.now() + (wait ? 5e3 : TICK_MS));
  }
  put(ws, m) { try { ws.send(JSON.stringify(m)); } catch (e) {} }
  bye(ws) { try { ws.close(4000, 'bye'); } catch (e) {} }
}
