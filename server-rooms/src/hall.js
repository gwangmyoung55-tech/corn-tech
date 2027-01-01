// 실시간 방 규칙: 누가 어느 방에 있는지만 알아요. 싸움은 여기를 거치지 않아요 (시계 · 난수는 밖에서 받아요)
import { nickOf } from './nick.js';
export const DAY_MAX = 500, IDLE_MS = 5 * 60e3, BACK_MS = 20e3, ROOM_MAX = 200, ME_MAX = 60, PW_TRY = 10, PW_MS = 10 * 60e3;
const int = (v, a, b) => { v = Math.floor(+v); return v >= a && v <= b ? v : a; };
const word = v => typeof v === 'string' ? v.replace(/[^a-z]/g, '').slice(0, 12) : '';
export const cleanCard = c => ({ cls: word(c && c.cls), job: word(c && c.job), lv: int(c && c.lv, 1, 99) });

export class Hall {
  constructor({ now, rand }) { this.now = now; this.rand = rand; this.ppl = new Map(); this.rooms = new Map(); this.day = ''; this.used = 0; this.me = new Map(); this.bad = new Map(); this.out = []; }
  // 잠들었다 깨어날 때를 위해 통째로 꺼내고 넣어요
  save() { return { ppl: [...this.ppl], rooms: [...this.rooms], day: this.day, used: this.used, me: [...this.me], bad: [...this.bad] }; }
  load(o) { this.ppl = new Map(o.ppl); this.rooms = new Map(o.rooms); this.day = o.day; this.used = o.used; this.me = new Map(o.me || []); this.bad = new Map(o.bad || []); }
  // 서버가 새로 켜진 뒤: 연결이 없어진 사람은 나간 걸로 (ids 지금 살아 있는 연결)
  sync(ids) { return this.run(() => { for (const id of [...this.ppl.keys()]) if (!ids.has(id)) this.lose(id); }); }
  foeOf(id) { const p = this.ppl.get(id), r = p && this.rooms.get(p.no), f = r && r.seats.find(s => s.pid !== p.pid); return (f && f.id) || null; }

  enter(id, o) {
    return this.run(() => {
      for (const [k, p] of this.ppl) if (p.pid === o.pid) { this.say(k, { k: 'err', e: 'twice' }); this.ppl.delete(k); const r = this.rooms.get(p.no); if (r) this.seat(r, o.pid).id = null; }
      const p = { pid: o.pid, ip: o.ip, nick: o.nick, card: cleanCard(o.card), v: int(o.v, 0, 1e6), no: null }; this.ppl.set(id, p);
      this.say(id, { k: 'in', nick: p.nick });
      for (const r of this.rooms.values()) { const s = this.seat(r, p.pid); if (!s) continue; if (r.v !== p.v) { this.drop(r, p.pid); break; } s.id = id; s.gone = 0; p.no = r.no; this.tell(r, true); this.lists(); return; }
      this.say(id, this.list());
    });
  }
  on(id, m) {
    return this.run(() => {
      const p = this.ppl.get(id); if (!p || !m || typeof m !== 'object') return;
      if (m.k === 'make') this.make(id, p, m.pw); else if (m.k === 'join') this.join(id, p, m.no, m.pw);
      else if (m.k === 'kick') this.kick(p);
      else if (m.k === 'nick') { if (!p.no) { p.nick = nickOf(m.n); this.say(id, { k: 'in', nick: p.nick }); } }
      else if (m.k === 'out') { this.quit(p); this.lists(); }
      else if (m.k === 'sig') { const r = this.rooms.get(p.no), f = r && r.seats.find(s => s.pid !== p.pid); if (f && f.id) { const s = { k: 'sig' }; if (m.d !== undefined) s.d = m.d; if (m.c !== undefined) s.c = m.c; this.say(f.id, s); } }
    });
  }
  leave(id) { return this.run(() => this.lose(id)); }
  lose(id) {
      const p = this.ppl.get(id); if (!p) return; this.ppl.delete(id);
      const r = this.rooms.get(p.no); if (!r) return; const s = this.seat(r, p.pid); s.id = null; s.gone = this.now();
      for (const f of r.seats) if (f.id) this.say(f.id, { k: 'away' });
      this.lists();
  }
  // 때때로 불러요: 안 돌아온 자리와 오래 혼자인 방 치우기
  tick() {
    return this.run(() => {
      const t = this.now(); let ch = false;
      for (const r of [...this.rooms.values()]) {
        for (const s of r.seats.slice()) if (!s.id && t - s.gone >= BACK_MS) { this.drop(r, s.pid); ch = true; }
        if (r.seats.length === 1 && r.seats[0].id && t - r.since >= IDLE_MS) { const id = r.seats[0].id; this.rooms.delete(r.no); this.ppl.get(id).no = null; this.say(id, { k: 'err', e: 'idle' }); ch = true; }
      }
      if (ch) this.lists();
    });
  }

  // pw는 index.js가 알아볼 수 없게 바꾼 글이에요 (없으면 누구나)
  make(id, p, pw) {
    this.quit(p);
    if (this.rooms.size >= ROOM_MAX) { this.lists(); return this.say(id, { k: 'err', e: 'busy' }); }
    let no; do no = String(Math.floor(this.rand() * 9000) + 1000); while (this.rooms.has(no));
    const r = { no, v: p.v, host: p.pid, since: this.now(), seats: [this.sit(id, p)], out: [] }; if (typeof pw === 'string') r.pw = pw; this.rooms.set(no, r); p.no = no; this.tell(r); this.lists();
  }
  join(id, p, no, pw) {
    const r = typeof no === 'string' && this.rooms.get(no), e = e => this.say(id, { k: 'err', e });
    if (!r) return e('gone'); if (r.no === p.no) return;
    if (r.seats.length > 1) return e('full'); if (!r.seats[0].id) return e('gone'); if (r.v !== p.v) return e('ver');
    if (r.out.includes(p.pid)) return e('kick');
    if (r.pw) {
      const t = this.now(); for (const [k, b] of this.bad) if (t - b.t >= PW_MS) this.bad.delete(k);
      const b = this.bad.get(p.ip) || { t, n: 0 }; if (b.n >= PW_TRY) return e('many'); if (typeof pw !== 'string') return e('need');
      if (pw !== r.pw) { b.n++; this.bad.set(p.ip, b); return e('pw'); }
    }
    const d = new Date(this.now()).toISOString().slice(0, 10); if (d !== this.day) { this.day = d; this.used = 0; this.me.clear(); }
    const n = this.me.get(p.ip) || 0; if (this.used >= DAY_MAX || n >= ME_MAX) return e('day');   // 한 곳에서 모두의 몫을 다 쓰지 못하게
    this.used++; this.me.set(p.ip, n + 1); this.quit(p); r.seats.push(this.sit(id, p)); p.no = r.no; this.tell(r, true); this.lists();
  }
  // 방장만: 상대를 내보내고, 그 사람은 이 방에 다시 못 와요
  kick(p) {
    const r = this.rooms.get(p.no), f = r && r.host === p.pid && r.seats.find(s => s.pid !== p.pid); if (!f) return;
    r.out.push(f.pid); if (f.id) { this.ppl.get(f.id).no = null; this.say(f.id, { k: 'err', e: 'kick' }); } this.drop(r, f.pid); this.lists();
  }
  sit(id, p) { return { pid: p.pid, nick: p.nick, card: p.card, id, gone: 0 }; }
  seat(r, pid) { return r.seats.find(s => s.pid === pid); }
  quit(p) { const r = this.rooms.get(p.no); p.no = null; if (r) this.drop(r, p.pid); }
  drop(r, pid) {
    r.seats = r.seats.filter(s => s.pid !== pid); if (!r.seats.length) { this.rooms.delete(r.no); return; }
    r.host = r.seats[0].pid; r.since = this.now(); this.tell(r);
  }
  // 방 모습을 둘에게. 둘 다 있으면 새로 이을 수 있게 중계 이름표도 (index.js가 채워요)
  tell(r, link) {
    const all = r.seats.length > 1 && r.seats.every(s => s.id);
    for (const s of r.seats) if (s.id) {
      const f = r.seats.find(o => o !== s); this.say(s.id, { k: 'room', no: r.no, host: r.host === s.pid, foe: f ? { nick: f.nick, card: f.card } : null, ...(r.pw ? { lock: true } : {}) });
      if (link && all) this.say(s.id, { k: 'ice' }, r.no + r.seats.map(o => o.pid).sort().join());   // 마지막 칸은 서버만 봐요
    }
  }
  list() { return { k: 'list', rooms: [...this.rooms.values()].filter(r => r.seats.length === 1 && r.seats[0].id).slice(0, 50).map(r => ({ no: r.no, nick: r.seats[0].nick, card: r.seats[0].card, ...(r.pw ? { lock: true } : {}) })) }; }
  lists() { const l = this.list(); for (const [id, p] of this.ppl) if (!p.no) this.say(id, l); }
  say(to, msg, key) { this.out.push(key ? { to, msg, key } : { to, msg }); }
  run(f) { this.out = []; f(); return this.out; }
}
