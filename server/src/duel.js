// 던전 브레이커 서버 — 결투장: 분신 등록 · 상대 목록 · 결과 · 순위
// 경매장 표(listings · mail · items)는 건드리지 않아요. 분신의 자세한 정리는 게임(duelClean)이 해요
export const DUEL_TABLES = [
  `CREATE TABLE IF NOT EXISTS fighters (pid TEXT PRIMARY KEY, f TEXT NOT NULL, made INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS duels (id TEXT PRIMARY KEY, pid TEXT NOT NULL, foe TEXT NOT NULL, res TEXT NOT NULL, add_pts INTEGER NOT NULL, day INTEGER NOT NULL, made INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS duels_day ON duels (pid, foe, day)`
];
const PTS = new Map([["win", 3], ["draw", 1], ["loss", 0]]), PER_DAY = 3, F_MAX = 3500, LIST = 50, RANK = 20;
const CLS = ["aren", "mujin", "serin"];
const no = (err) => ({ ok: false, err });
const dayOf = (t) => Math.floor((t + 9 * 36e5) / 864e5);   // 한국 날짜
const okF = (f) => !!f && typeof f === "object" && f.v === 1 && CLS.includes(f.cls) && Number.isInteger(f.lv) && f.lv >= 1 && f.lv <= 40 && JSON.stringify(f).length <= F_MAX;
const left = (h, pid, foe) => Math.max(0, PER_DAY - h.one("SELECT COUNT(*) n FROM duels WHERE pid = ? AND foe = ? AND day = ?", pid, foe, dayOf(h.now())).n);
const score = (h, pid) => h.one(`SELECT COALESCE(SUM(add_pts), 0) pts, COALESCE(SUM(res = 'win'), 0) w, COALESCE(SUM(res = 'loss'), 0) l, COALESCE(SUM(res = 'draw'), 0) d FROM duels WHERE pid = ?`, pid);

export function duelState(h, p) {
  const my = h.one("SELECT f FROM fighters WHERE pid = ?", p.pid);
  const list = h.db.all("SELECT f.pid, f.f, p.nick FROM fighters f JOIN players p ON p.pid = f.pid WHERE f.pid <> ? AND p.ban = 0 ORDER BY f.made DESC LIMIT ?", p.pid, LIST);
  const rank = h.db.all(`SELECT d.pid, p.nick, SUM(d.add_pts) pts, SUM(d.res = 'win') w FROM duels d JOIN players p ON p.pid = d.pid WHERE p.ban = 0 GROUP BY d.pid ORDER BY pts DESC, w DESC, MIN(d.made) LIMIT ?`, RANK);
  return {
    ok: true, me: { ...score(h, p.pid), f: my ? JSON.parse(my.f) : null },
    list: list.map((e) => ({ pid: e.pid, nick: e.nick, f: JSON.parse(e.f), left: left(h, p.pid, e.pid) })),
    rank: rank.map((e) => ({ nick: e.nick, pts: e.pts, w: e.w, mine: e.pid === p.pid }))
  };
}
export function duelPut(h, p, b) {
  if (p.ban) return no("ban");
  if (!okF(b.f)) return no("bad");
  h.db.run("INSERT INTO fighters (pid, f, made) VALUES (?, ?, ?) ON CONFLICT (pid) DO UPDATE SET f = excluded.f, made = excluded.made", p.pid, JSON.stringify(b.f), h.now());
  return { ok: true };
}
// 같은 번호(b.id)는 House.call이 ops 표로 한 번만 세요. 하루 세 경기가 넘으면 기록도 승점도 안 남아요
export function duelEnd(h, p, b) {
  if (p.ban) return no("ban");
  if (!PTS.has(b.res)) return no("bad");
  if (typeof b.foe !== "string" || b.foe === p.pid || !h.one("SELECT f.pid FROM fighters f JOIN players p ON p.pid = f.pid WHERE f.pid = ? AND p.ban = 0", b.foe)) return no("gone");
  const n = left(h, p.pid, b.foe), add = n > 0 ? PTS.get(b.res) : 0, t = h.now();
  if (n > 0) h.db.run("INSERT INTO duels (id, pid, foe, res, add_pts, day, made) VALUES (?, ?, ?, ?, ?, ?, ?)", b.id, p.pid, b.foe, b.res, add, dayOf(t), t);
  return { ok: true, add, pts: score(h, p.pid).pts, left: Math.max(0, n - 1) };
}
