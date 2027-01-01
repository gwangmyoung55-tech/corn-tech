// 던전 브레이커 — 실시간 결투의 연결: 방 서버(server-rooms/)로 만나서, 두 게임을 중계로 바로 잇기 · 받은 말 검사 (duelui.js 다음)
// 모든 파일은 같은 전역 공간을 써요. 싸움은 live.js, 창은 duelui.js. 여기를 열기 전에는 아무 연결도 안 해요.
/* LN.ph: off 안 엶 → dial 붙는 중 → in 방 고르는 중 → room 방에서 기다림 → link 상대와 잇는 중 → on 이어짐
   길 둘: fast 잃어도 되는 빠른 길(자리) · safe 꼭 차례대로 가는 길(때리기 · 판 진행) */
const LIVE_URL = 'wss://dungeon-breaker-rooms.dungeon-breaker.workers.dev/ws';   // 방 서버. 비우면 실시간 탭이 사라져요
const LIVE_TEST = /^(127\.0\.0\.1|localhost)$/.test(location.hostname) ? localStorage.getItem('db_live_url') : null;
const LIVE_V = 1;   // 실시간 약속의 판: 주고받는 말이나 싸움 규칙이 바뀌면 올려요 (다르면 새로고침하라고 알려요)
const LN_T = { link: 15000, quiet: 3000, retry: 4000, beat: 700, ping: 25000, pingOn: 4000, pong: 6000 }, LN_MAX = 16000, LN_RATE = 300;
const LN = { ph: 'off', no: '', ask: '', lock: false, host: false, foe: null, away: false, rooms: [], err: '', nick: '', ws: null, in: false, want: false, dialAt: 0, tries: 0, pingAt: 0, pongAt: 0, lone: '', ep: 0, ice: null, pc: null, fast: null, safe: null, g: 0, linkT: 0, linkAt: 0, links: 0, heard: 0, sentAt: 0, rate: [0, 0], q: Promise.resolve(), timer: 0, on: () => {}, change: () => {} };
const lnUrl = () => LIVE_TEST ?? LIVE_URL, lnCan = () => !!lnUrl() && !moveOld(), lnNow = () => performance.now();
const lnIce = (servers, test = LIVE_TEST !== null) => test ? { iceServers: servers } : { iceServers: servers, iceTransportPolicy: 'relay' };   // 늘 중계로만: 서로의 인터넷 주소가 안 보여요
// 초대 코드 없이: 이 기기의 열쇠(끊겼다 와도 나인 줄 알게)와 별명 번호. 별명 글은 서버가 지어요
function lnMe(again) {
  let o = null; try { o = JSON.parse(localStorage.getItem('db_live')); } catch (e) {} const r = n => crypto.getRandomValues(new Uint32Array(n));
  if (!o || !/^[0-9a-f]{32}$/.test(o.key)) o = { key: [...r(4)].map(x => x.toString(16).padStart(8, '0')).join(''), n: -1 }; else if (!again && Number.isInteger(o.n) && o.n >= 0) return o;
  o.n = r(1)[0] % 51840; try { localStorage.setItem('db_live', JSON.stringify(o)); } catch (e) {} return o;
}
const lnNick = () => { lnTell({ k: 'nick', n: lnMe(true).n }); };
const lnSet = o => { Object.assign(LN, o); LN.change(); };
/* ───────── 받은 말 검사: 아는 말 · 아는 칸만, 숫자는 범위 안으로. 하나라도 이상하면 통째로 버려요 ───────── */
const lnNum = (a, b) => v => typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : undefined;
const LN_K = Object.assign(Object.create(null), {
  '~': {},                                   // 살아 있어요
  f: { f: v => duelClean(v) || undefined },  // 내 캐릭터
  rd: { on: lnNum(0, 1000) },                // 준비
});
function lnClean(m) {
  if (!m || typeof m !== 'object' || typeof m.k !== 'string' || !LN_K[m.k]) return null;
  const o = { k: m.k }, K = LN_K[m.k]; for (const f in K) if ((o[f] = K[f](m[f])) === undefined) return null; return o;
}
/* ───────── 방 서버 ───────── */
const lnCard = () => { const s = slot(); return { cls: s.cls, job: s.job || '', lv: s.lv }; };
function lnOpen() { if (!lnCan() || LN.want) return; if (!LN.timer) LN.timer = setInterval(lnTick, 250); lnSet({ want: true, ph: 'dial', err: '', no: '', foe: null, rooms: [], tries: 0 }); lnDial(); }
function lnOff(err = '') { LN.want = false; lnDrop(); const w = LN.ws; LN.ws = null; LN.in = false; if (w) w.close(); clearInterval(LN.timer); LN.timer = 0; lnSet({ ph: 'off', no: '', foe: null, rooms: [], err }); }
function lnDial() {
  let w; try { w = new WebSocket(lnUrl()); } catch (e) { return lnNoHall('down'); } LN.ws = w; LN.in = false;
  w.onopen = () => { if (LN.ws === w) { const me = lnMe(); lnTell({ k: 'hello', key: me.key, n: me.n, v: LIVE_V, card: lnCard() }); }; };
  w.onmessage = e => { if (LN.ws !== w) return; LN.pongAt = lnNow(); if (e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m && typeof m === 'object') lnHall(m); };
  w.onclose = () => { if (LN.ws !== w) return; LN.ws = null; LN.in = false; if (!LN.want) return; if (++LN.tries > (LN.ph === 'dial' ? 1 : 6)) return lnNoHall('down'); LN.dialAt = lnNow() + 600 * LN.tries; };
}
// 방 서버에 못 붙음: 두 게임이 이어져 있으면 싸움은 그대로 두고 조금 뒤에 다시 붙어 봐요
function lnNoHall(e) { if (LN.ph !== 'on') return lnOff(e); const w = LN.ws; LN.ws = null; LN.in = false; if (w) w.close(); LN.tries = 0; LN.dialAt = lnNow() + 6000; }
const lnTell = m => { if (LN.ws && LN.ws.readyState === 1) { LN.ws.send(JSON.stringify(m)); return true; } return false; };
const lnMake = pw => { LN.err = ''; return lnTell({ k: 'make', pw }); }, lnJoin = (no, pw) => { LN.err = ''; LN.ask = String(no); return lnTell({ k: 'join', no: LN.ask, pw }); };   // pw 방 비밀번호 (숫자 4~8자리, 없으면 누구나)
function lnOut() { lnTell({ k: 'out' }); lnDrop(); lnSet({ ph: !LN.want ? 'off' : LN.in ? 'in' : 'dial', no: '', foe: null }); }
const lnFoe = f => f && typeof f === 'object' && typeof f.nick === 'string' ? { nick: f.nick.slice(0, 12), card: { cls: ORDER.includes((f.card || {}).cls) ? f.card.cls : ORDER[0], job: String((f.card || {}).job || ''), lv: int((f.card || {}).lv, 1, 99) } } : null;
function lnHall(m) {
  const keep = liveOn() && lnWell();   // 싸움이 잘 이어지는 동안은 방 소식만으로 안 끝내요
  if (m.k === 'in') { LN.in = true; LN.tries = 0; LN.pingAt = 0; LN.nick = String(m.nick || ''); lnSet(LN.ph === 'dial' ? { ph: 'in' } : {}); }
  else if (m.k === 'away') lnSet({ away: true });
  else if (m.k === 'list') { lnSet({ rooms: (Array.isArray(m.rooms) ? m.rooms : []).slice(0, 50).map(r => { const f = lnFoe(r); return f && { ...f, no: String(r.no), lock: !!r.lock }; }).filter(Boolean) }); if (LN.no && keep) LN.lone = 'foe'; else if (LN.no) { lnDrop(); lnSet({ ph: 'in', no: '', foe: null }); } }   // 목록은 방 밖에서만 와요
  else if (m.k === 'room') { const foe = lnFoe(m.foe); if (!foe && keep) { LN.lone = 'me'; return; } LN.lone = ''; if (!foe) lnDrop(); lnSet({ away: false, lock: !!m.lock, no: String(m.no), host: !!m.host, foe, ph: !foe ? 'room' : LN.ph === 'on' ? 'on' : 'link' }); if (foe && LN.ph === 'link' && !LN.linkT) LN.linkT = lnNow(); }
  else if (m.k === 'ice') { if (Array.isArray(m.servers)) LN.ice = m.servers; if (!LN.ice) { lnDrop(); lnSet({ ph: 'room', err: 'link' }); return; } if (!lnWell()) lnRelink(); }
  else if (m.k === 'sig') { LN.q = LN.q.then(() => Promise.race([lnSig(m), new Promise(r => setTimeout(r, 3000))])).catch(() => {}); }
  else if (m.k === 'err') { const e = String(m.e); if (['code', 'ban', 'wait', 'down', 'slow', 'twice'].includes(e)) ['wait', 'down', 'slow'].includes(e) ? lnNoHall(e) : lnOff(e); else { if (e === 'idle') lnDrop(), Object.assign(LN, { ph: 'in', no: '', foe: null }); lnSet({ err: e }); } }
}
/* ───────── 두 게임 잇기: 방장이 먼저 부르고(offer) 손님이 답해요. g = 몇 번째 부름인지 (늦게 온 옛 신호 거르기) ───────── */
const lnWell = () => LN.ph === 'on' && lnNow() - LN.heard < 1500;
function lnDrop() { const p = LN.pc; LN.pc = LN.fast = LN.safe = null; LN.linkT = 0; LN.lone = ''; LN.q = Promise.resolve();   // 멈춘 신호가 다음 방까지 막지 않게
  if (p) p.close(); }
function lnRelink() {
  if (!LN.foe || !LN.ice) return; if (LN.ph !== 'link' || !LN.linkT) { LN.linkT = lnNow(); lnSet({ ph: 'link' }); } LN.linkAt = lnNow();
  if (LN.host) lnCall(); else lnTell({ k: 'sig', d: { type: 'again' } });
}
function lnPeer(g) {
  const old = LN.pc, p = LN.pc = new RTCPeerConnection(lnIce(LN.ice)); LN.g = g; if (old) old.close();
  const mk = (n, id, o) => { const c = p.createDataChannel(n, { negotiated: true, id, ...o }); c.onopen = () => { if (LN.pc === p && LN.fast.readyState === 'open' && LN.safe.readyState === 'open') { LN.links++; LN.heard = lnNow(); LN.linkT = 0; lnSet({ ph: 'on', err: '' }); } }; c.onmessage = e => { if (LN.pc === p) lnGot(e.data); }; c.onclose = () => { if (LN.pc === p && LN.ph === 'on') lnRelink(); }; return c; };
  LN.fast = mk('fast', 0, { ordered: false, maxRetransmits: 0 }); LN.safe = mk('safe', 1, { ordered: true });
  let box = [], t = 0; p.onicecandidate = e => { if (!e.candidate) return; box.push(e.candidate.toJSON()); if (!t) t = setTimeout(() => { t = 0; if (LN.pc === p) lnTell({ k: 'sig', c: { g, l: box } }); box = []; }, 80); };   // 모아서 보내요
  p.onconnectionstatechange = () => { if (LN.pc === p && p.connectionState === 'failed') lnRelink(); }; return p;
}
async function lnCall() { const g = LN.g + 1, p = lnPeer(g); await p.setLocalDescription(await p.createOffer()); if (LN.pc === p) lnTell({ k: 'sig', d: { type: 'offer', sdp: p.localDescription.sdp, g } }); }
async function lnSig(m) {
  const d = m.d, c = m.c; if (!LN.foe) return;
  if (d && d.type === 'again' && LN.host) { if (LN.ice && !(LN.ph === 'link' && LN.pc && LN.pc.connectionState !== 'failed' && lnNow() - LN.linkAt < 1000)) { LN.ph = 'link'; lnRelink(); } }
  else if (d && d.type === 'offer' && !LN.host && LN.ice) { if (LN.ph !== 'link') lnSet({ ph: 'link' }); LN.linkT = LN.linkT || lnNow(); LN.linkAt = lnNow(); const p = lnPeer(+d.g); await p.setRemoteDescription({ type: 'offer', sdp: String(d.sdp) }); await p.setLocalDescription(await p.createAnswer()); if (LN.pc === p) lnTell({ k: 'sig', d: { type: 'answer', sdp: p.localDescription.sdp, g: LN.g } }); }
  else if (d && d.type === 'answer' && LN.host && d.g === LN.g && LN.pc && LN.pc.signalingState === 'have-local-offer') await LN.pc.setRemoteDescription({ type: 'answer', sdp: String(d.sdp) });
  else if (c && c.g === LN.g && LN.pc && Array.isArray(c.l)) for (const i of c.l.slice(0, 40)) await LN.pc.addIceCandidate(i).catch(() => {});
}
// 때때로: 방 서버에 다시 붙기 · 조용해진 상대와 다시 잇기 · 살아 있다고 알리기
function lnTick() {
  const t = lnNow(); if (!LN.want) return;
  if (!LN.ws && t >= LN.dialAt) lnDial();
  if (LN.in && LN.ws && LN.pingAt > LN.pongAt && t - LN.pingAt > LN_T.pong) { const w = LN.ws; w.onclose(); w.close(); return; }   // 답이 없으면 끊고 다시 붙어요
  if (LN.in && t - LN.pingAt > (LN.ph === 'on' || LN.ph === 'link' ? LN_T.pingOn : LN_T.ping) && !(LN.pingAt > LN.pongAt)) { LN.pingAt = t; if (LN.ws && LN.ws.readyState === 1) LN.ws.send('ping'); }
  if (LN.ph === 'on') { if (t - LN.sentAt > LN_T.beat) lnSend({ k: '~' }); if (t - LN.heard > LN_T.quiet) lnRelink(); }
  else if (LN.ph === 'link') { if (LN.linkT && t - LN.linkT > LN_T.link) { lnDrop(); lnSet({ ph: 'room', err: 'link' }); } else if (LN.ice && LN.linkAt && t - LN.linkAt > LN_T.retry) lnRelink(); }
}
/* ───────── 주고받기 ───────── */
function lnSend(o, sure) { if (LN.ph !== 'on') return false; LN.sentAt = lnNow(); return lnRaw(JSON.stringify(o), !!sure); }
function lnRaw(s, sure) { const c = sure ? LN.safe : LN.fast; if (!c || c.readyState !== 'open' || !sure && c.bufferedAmount > 65536) return false; try { c.send(s); return true; } catch (e) { return false; } }
function lnGot(s) {
  const t = lnNow(); LN.heard = t; if (t - LN.rate[0] >= 1000) LN.rate = [t, 0]; if (++LN.rate[1] > LN_RATE || typeof s !== 'string' || s.length > LN_MAX) return;
  let m; try { m = lnClean(JSON.parse(s)); } catch (e) { return; } if (m && m.k !== '~') LN.on(m);
}
