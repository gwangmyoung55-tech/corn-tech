// 경매장 장부: 모든 거래를 여기서 한 번에 하나씩 처리해요.
// db = { all(sql, ...a) → 줄들, run(sql, ...a), tx(fn) } — Durable Object의 SQLite와 시험용 node:sqlite가 같은 모양이에요
import { R, floorPrice, feeOf, nextBid, cleanNick, cleanItem, isInt, okId } from './rules.js';
import { DUEL_TABLES, duelState, duelPut, duelEnd } from './duel.js';   // 결투장

const TABLES = [
  `CREATE TABLE IF NOT EXISTS players (pid TEXT PRIMARY KEY, hash TEXT UNIQUE NOT NULL, hint TEXT NOT NULL, nick TEXT UNIQUE, ban INTEGER NOT NULL DEFAULT 0, made INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS listings (lid TEXT PRIMARY KEY, seller TEXT NOT NULL, uid TEXT NOT NULL, item TEXT NOT NULL, start INTEGER NOT NULL, buy INTEGER, price INTEGER NOT NULL, top TEXT, bids INTEGER NOT NULL DEFAULT 0, ends INTEGER NOT NULL, state TEXT NOT NULL, fee INTEGER NOT NULL DEFAULT 0, made INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS listings_live ON listings (state, ends)`,
  `CREATE TABLE IF NOT EXISTS mail (mid TEXT PRIMARY KEY, pid TEXT NOT NULL, kind TEXT NOT NULL, gold INTEGER NOT NULL DEFAULT 0, uid TEXT, item TEXT, note TEXT NOT NULL, dev TEXT, done INTEGER NOT NULL DEFAULT 0, made INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS mail_box ON mail (pid, done)`,
  `CREATE TABLE IF NOT EXISTS ops (id TEXT PRIMARY KEY, pid TEXT NOT NULL, ans TEXT NOT NULL, made INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS items (uid TEXT PRIMARY KEY, owner TEXT NOT NULL)`,
];
const no = err => ({ ok: false, err });

export class House {
  constructor(db, { now, rand }) { this.db = db; this.now = now; this.rand = rand; for (const q of [...TABLES, ...DUEL_TABLES]) db.run(q); }
  one(q, ...a) { return this.db.all(q, ...a)[0]; }

  /* ── 사람 ── */
  newPlayer(hash, hint) {
    const pid = this.rand(); this.db.run('INSERT INTO players (pid, hash, hint, made) VALUES (?, ?, ?, ?)', pid, hash, hint, this.now()); return { ok: true, pid };
  }
  recode(pid, hash, hint) {
    if (!this.one('SELECT pid FROM players WHERE pid = ?', pid)) return no('gone');
    this.db.run('UPDATE players SET hash = ?, hint = ? WHERE pid = ?', hash, hint, pid); return { ok: true, pid };
  }
  who(hash) { return this.one('SELECT * FROM players WHERE hash = ?', hash); }
  // 처음이면 별명을 정해요. 이미 있으면 그대로
  join(hash, nick) {
    const p = this.who(hash); if (!p) return no('code');
    if (!p.nick) { const r = this.setNick(p.pid, nick); if (!r.ok) return r; p.nick = r.nick; }
    return { ok: true, pid: p.pid, nick: p.nick };
  }
  setNick(pid, nick) {
    const n = cleanNick(nick); if (!n) return no('nick');
    if (this.one('SELECT pid FROM players WHERE nick = ? COLLATE NOCASE AND pid <> ?', n, pid)) return no('taken');
    this.db.run('UPDATE players SET nick = ? WHERE pid = ?', n, pid); return { ok: true, nick: n };
  }

  /* ── 게임에서 온 요청 ── */
  call(pid, b) {
    return this.db.tx(() => {
      this.settle();
      const p = this.one('SELECT * FROM players WHERE pid = ?', pid); if (!p || !p.nick) return no('code');
      if (!b || typeof b !== 'object') return no('bad');
      if (b.op === 'state') return this.state(p);
      if (b.op === 'duel') return duelState(this, p);
      if (b.op === 'duelPut') return duelPut(this, p, b);
      if (b.op === 'claim' || b.op === 'ack') return okId(b.mid) && okId(b.dev) ? this[b.op](p, b) : no('bad');
      if (!['put', 'bid', 'cancel', 'duelEnd'].includes(b.op) || !okId(b.id)) return no('bad');
      // 같은 번호가 다시 오면 새로 처리하지 않고 처음 답을 돌려줘요
      const old = this.one('SELECT pid, ans FROM ops WHERE id = ?', b.id);
      if (old) return old.pid === pid ? JSON.parse(old.ans) : no('other');
      const ans = b.op === 'duelEnd' ? duelEnd(this, p, b) : this[b.op](p, b);
      this.db.run('INSERT INTO ops (id, pid, ans, made) VALUES (?, ?, ?, ?)', b.id, pid, JSON.stringify(ans), this.now());
      return ans;
    });
  }
  live(lid) { return typeof lid === 'string' ? this.one(`SELECT * FROM listings WHERE lid = ? AND state = 'live'`, lid) : undefined; }
  state(p) {
    const list = this.db.all(`SELECT l.*, s.nick FROM listings l JOIN players s ON s.pid = l.seller WHERE l.state = 'live' ORDER BY l.ends`);
    const mail = this.db.all('SELECT * FROM mail WHERE pid = ? AND done = 0 ORDER BY made', p.pid);
    return {
      ok: true, now: this.now(), pid: p.pid, nick: p.nick, ban: !!p.ban,
      list: list.map(l => ({ lid: l.lid, item: JSON.parse(l.item), nick: l.nick, mine: l.seller === p.pid, top: l.top === p.pid, price: l.price, next: nextBid(l), buy: l.buy || 0, bids: l.bids, end: l.ends })),
      mail: mail.map(m => ({ mid: m.mid, kind: m.kind, gold: m.gold, item: m.item ? JSON.parse(m.item) : null, note: m.note })),
    };
  }
  put(p, b) {
    if (p.ban) return no('ban');
    const it = cleanItem(b.item); if (!it) return no('item');
    const buy = b.buy === undefined || b.buy === null || b.buy === 0 ? null : b.buy;
    if (!isInt(b.start, floorPrice(it), R.maxPrice) || !R.hours.includes(b.hours) || (buy !== null && !isInt(buy, b.start + 1, R.maxPrice))) return no('bad');
    if (this.one(`SELECT COUNT(*) n FROM listings WHERE seller = ? AND state = 'live'`, p.pid).n >= R.maxList) return no('max');
    const own = this.one('SELECT owner FROM items WHERE uid = ?', it.uid); if (own && own.owner !== p.pid) return no('moved');
    if (this.one(`SELECT lid FROM listings WHERE uid = ? AND state = 'live'`, it.uid) || this.one('SELECT mid FROM mail WHERE uid = ? AND done = 0', it.uid)) return no('dup');
    const lid = this.rand(), t = this.now();
    this.own(it.uid, p.pid);
    this.db.run(`INSERT INTO listings (lid, seller, uid, item, start, buy, price, ends, state, made) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'live', ?)`, lid, p.pid, it.uid, JSON.stringify(it), b.start, buy, b.start, t + b.hours * 3600e3, t);
    return { ok: true, lid };
  }
  bid(p, b) {
    if (p.ban) return no('ban');
    const l = this.live(b.lid); if (!l) return no('gone'); if (l.seller === p.pid) return no('mine');
    if (!isInt(b.amount, 1, R.maxPrice) || !isInt(b.pay, 0, R.maxPrice)) return no('bad');
    if (l.buy && b.amount > l.buy) return no('over');
    const now = l.buy === b.amount, mine = l.top === p.pid;
    if (mine && !now) return no('top');
    if (b.amount < nextBid(l)) return no('low');
    if (b.pay !== b.amount - (mine ? l.price : 0)) return no('pay');
    if (l.top && !mine) this.send(l.top, 'out', { gold: l.price, note: this.name(l) });
    l.top = p.pid; l.price = b.amount; l.bids++;
    if (!now) l.ends = Math.max(l.ends, this.now() + R.extend);
    this.db.run('UPDATE listings SET top = ?, price = ?, bids = ?, ends = ? WHERE lid = ?', l.top, l.price, l.bids, l.ends, l.lid);
    if (now) this.sell(l);
    return { ok: true, sold: now };
  }
  cancel(p, b) {
    const l = this.live(b.lid); if (!l || l.seller !== p.pid) return no('gone'); if (l.top) return no('bids');
    this.back(l); return { ok: true };
  }

  /* ── 받을 것: 한 기기에 배정(claim) → 게임이 저장 → 받았다고 알림(ack) ── */
  claim(p, b) {
    const m = this.one('SELECT * FROM mail WHERE mid = ? AND pid = ? AND done = 0', b.mid, p.pid); if (!m) return no('gone');
    if (m.dev && m.dev !== b.dev) return no('device');
    if (!m.dev) this.db.run('UPDATE mail SET dev = ? WHERE mid = ?', b.dev, m.mid);
    return { ok: true, gold: m.gold, item: m.item ? JSON.parse(m.item) : null };
  }
  ack(p, b) {
    const m = this.one('SELECT * FROM mail WHERE mid = ? AND pid = ?', b.mid, p.pid); if (!m) return no('gone');
    if (m.done) return { ok: true }; if (m.dev !== b.dev) return no('device');
    this.db.run('UPDATE mail SET done = 1 WHERE mid = ?', m.mid); return { ok: true };
  }

  /* ── 안에서 쓰는 것 ── */
  name(l) { const it = JSON.parse(l.item); return (it.en ? `+${it.en} ` : '') + it.n; }
  own(uid, pid) { this.db.run('INSERT INTO items (uid, owner) VALUES (?, ?) ON CONFLICT (uid) DO UPDATE SET owner = excluded.owner', uid, pid); }
  send(pid, kind, { gold = 0, l = null, note }) {
    this.db.run('INSERT INTO mail (mid, pid, kind, gold, uid, item, note, made) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', this.rand(), pid, kind, gold, l && l.uid, l && l.item, note, this.now());
  }
  close(l, state, fee = 0) { this.db.run('UPDATE listings SET state = ?, fee = ? WHERE lid = ?', state, fee, l.lid); }
  sell(l) {
    const fee = feeOf(l.price); this.close(l, 'sold', fee); this.own(l.uid, l.top);
    this.send(l.seller, 'sold', { gold: l.price - fee, note: this.name(l) }); this.send(l.top, 'won', { l, note: this.name(l) });
  }
  back(l) { this.close(l, 'back'); this.send(l.seller, 'back', { l, note: this.name(l) }); }
  settle() { for (const l of this.db.all(`SELECT * FROM listings WHERE state = 'live' AND ends <= ? ORDER BY ends`, this.now())) l.top ? this.sell(l) : this.back(l); }

  /* ── 관리 ── (코드 만들기는 index.js가 newPlayer · recode로) */
  admin(b) {
    return this.db.tx(() => {
      this.settle();
      if (b.op === 'all') return {
        ok: true, now: this.now(),
        players: this.db.all('SELECT pid, nick, hint, ban, made FROM players ORDER BY made'),
        list: this.db.all(`SELECT l.lid, l.item, l.price, l.bids, l.ends, s.nick FROM listings l JOIN players s ON s.pid = l.seller WHERE l.state = 'live' ORDER BY l.ends`).map(l => ({ ...l, item: this.name(l) })),
        stuck: this.db.all('SELECT m.mid, m.kind, m.gold, m.note, p.nick FROM mail m JOIN players p ON p.pid = m.pid WHERE m.done = 0 AND m.dev IS NOT NULL'),
      };
      if (b.op === 'ban') { this.db.run('UPDATE players SET ban = ? WHERE pid = ?', b.on ? 1 : 0, String(b.pid)); return { ok: true }; }
      if (b.op === 'nick') return this.setNick(String(b.pid), b.nick);
      if (b.op === 'free') { this.db.run('UPDATE mail SET dev = NULL WHERE mid = ? AND done = 0', String(b.mid)); return { ok: true }; }
      if (b.op === 'pull') {
        const l = this.live(b.lid); if (!l) return no('gone');
        if (l.top) this.send(l.top, 'out', { gold: l.price, note: this.name(l) }); this.back(l); return { ok: true };
      }
      return no('bad');
    });
  }
}
