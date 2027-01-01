// 던전 브레이커 — 배경음악 (Web Audio로 직접 합성하는 우리만의 칩튠)
// 곡마다 박자 · 음계 · 화음 진행 · 악기만 정해 두고, 멜로디는 정해진 씨앗(seed)으로 만들어요.
// 그래서 늘 같은 곡이 나오고, 8마디를 돌고 나면 처음으로 돌아가요.
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요.
const SCALES = { maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10], dor: [0, 2, 3, 5, 7, 9, 10], phr: [0, 1, 3, 5, 7, 8, 10], hmin: [0, 2, 3, 5, 7, 8, 11], lyd: [0, 2, 4, 6, 7, 9, 11] };
// prog: 8마디 화음(음계 몇 번째 음 위의 3화음) · lead/bass: 악기 소리 · bassP: 베이스 리듬 · drum: 북 무늬 · arp: 화음을 잘게 쪼개 울리기 · pad: 길게 까는 화음
const SONGS = {
  select: { bpm: 92, root: 50, sc: 'dor', prog: [0, 5, 3, 4, 0, 5, 6, 4], lead: 'triangle', bass: 'triangle', bassP: 'long', drum: 'soft', arp: 1, pad: 1, seed: 7, busy: .45 },
  town: { bpm: 112, root: 53, sc: 'maj', prog: [0, 3, 4, 0, 5, 3, 1, 4], lead: 'square', bass: 'triangle', bassP: 'bounce', drum: 'light', arp: 0, pad: 0, seed: 23, busy: .7 },
  forest: { bpm: 128, root: 57, sc: 'min', prog: [0, 5, 6, 0, 3, 5, 6, 4], lead: 'square', bass: 'triangle', bassP: 'eighth', drum: 'beat', arp: 0, pad: 0, seed: 41, busy: .75 },
  mine: { bpm: 112, root: 52, sc: 'phr', prog: [0, 1, 0, 6, 5, 1, 0, 4], lead: 'triangle', bass: 'sawtooth', bassP: 'gallop', drum: 'clank', arp: 1, pad: 0, seed: 59, busy: .55 },
  fort: { bpm: 132, root: 48, sc: 'min', prog: [0, 0, 5, 6, 3, 5, 4, 4], lead: 'square', bass: 'sawtooth', bassP: 'eighth', drum: 'march', arp: 0, pad: 1, seed: 71, busy: .65 },
  ice: { bpm: 100, root: 59, sc: 'min', prog: [0, 5, 2, 6, 0, 3, 5, 4], lead: 'sine', bass: 'triangle', bassP: 'long', drum: 'soft', arp: 2, pad: 1, seed: 83, busy: .5 },
  lava: { bpm: 144, root: 50, sc: 'hmin', prog: [0, 0, 5, 4, 0, 3, 5, 4], lead: 'sawtooth', bass: 'sawtooth', bassP: 'drive', drum: 'beat', arp: 0, pad: 0, seed: 97, busy: .8 },
  spire: { bpm: 138, root: 50, sc: 'dor', prog: [0, 4, 5, 3, 0, 4, 6, 5], lead: 'square', bass: 'sawtooth', bassP: 'gallop', drum: 'beat', arp: 1, pad: 1, seed: 149, busy: .7 },
  temple: { bpm: 92, root: 52, sc: 'min', prog: [0, 3, 5, 4, 0, 6, 5, 4], lead: 'triangle', bass: 'sine', bassP: 'eighth', drum: 'beat', arp: 1, pad: 1, seed: 113, busy: .55 },
  memory: { bpm: 60, root: 57, sc: 'lyd', prog: [0, 4, 5, 3, 0, 2, 3, 4], lead: 'sine', bass: 'sine', bassP: 'long', drum: 'none', arp: 1, pad: 1, seed: 41, busy: .28 },   // 고요한 기억
  void: { bpm: 148, root: 47, sc: 'phr', prog: [0, 1, 0, 5, 0, 1, 6, 4], lead: 'sawtooth', bass: 'sawtooth', bassP: 'drive', drum: 'boss', arp: 1, pad: 1, seed: 211, busy: .7 },   // 공허의 왕
  endsong: { bpm: 66, root: 53, sc: 'maj', prog: [0, 3, 4, 0, 5, 3, 1, 4], lead: 'triangle', bass: 'sine', bassP: 'long', drum: 'none', arp: 2, pad: 1, seed: 23, busy: .7 },   // 두 엔딩: 마을 곡 가락을 느리게
  boss: { bpm: 156, root: 49, sc: 'hmin', prog: [0, 5, 0, 4, 0, 5, 3, 4], lead: 'square', bass: 'sawtooth', bassP: 'drive', drum: 'boss', arp: 1, pad: 0, seed: 131, busy: .85 },
};
const DRUMS = {   // 16칸 무늬: k 큰북 · s 작은북 · h 심벌
  none: { k: '', s: '', h: '' },
  soft: { k: 'x.......x.......', s: '................', h: '....x.......x...' },
  light: { k: 'x.......x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
  beat: { k: 'x.....x.x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
  clank: { k: 'x.....x...x.....', s: '....x.......x..x', h: '..x...x...x...x.' },
  march: { k: 'x...x...x...x...', s: '....x..x....x.xx', h: 'x.x.x.x.x.x.x.x.' },
  boss: { k: 'x.x...x.x.x...x.', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx' },
};
const RHY = [   // 한 마디 멜로디 리듬: [시작 칸, 길이]
  [[0, 4], [4, 2], [6, 2], [8, 4], [12, 4]], [[0, 3], [3, 3], [6, 2], [8, 6], [14, 2]], [[0, 2], [2, 2], [4, 4], [8, 2], [10, 2], [12, 4]],
  [[0, 6], [6, 2], [8, 4], [12, 2], [14, 2]], [[0, 2], [2, 2], [4, 2], [6, 2], [8, 8]], [[0, 4], [4, 4], [8, 3], [11, 3], [14, 2]],
];
const CAD = [[0, 4], [4, 4], [8, 8]];
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const degMidi = (S, d) => S.root + SCALES[S.sc][((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
// 곡 한 도막(8마디 × 16칸 = 128칸) 악보. 칸마다 [소리 종류, 음, 길이(칸)]
function compileSec(S, prog, seed) {
  S = { ...S, prog, seed }; const R = rng(seed), steps = Array.from({ length: 128 }, () => []);
  const pA = RHY[Math.floor(R() * RHY.length)], pB = RHY[Math.floor(R() * RHY.length)];
  const mel = []; let d = 7 + S.prog[0];
  for (let b = 0; b < 8; b++) {
    const ch = S.prog[b], tones = [ch, ch + 2, ch + 4, ch + 7, ch + 9];
    if (b >= 4 && b <= 5) { mel.push(mel[b - 4].map(n => n.slice())); continue; }   // 5 · 6마디는 1 · 2마디를 되풀이
    const pat = b === 3 || b === 7 ? CAD : b % 2 ? pB : pA, bar = [];
    pat.forEach(([st, ln], i) => {
      if (st === 0 || st === 8) { let best = 99; for (const tn of tones) for (const o of [0, 7]) { const c = tn + o; if (Math.abs(c - d) < Math.abs(best - d)) best = c; } d = best; }
      else d += [-2, -1, -1, 1, 1, 2][Math.floor(R() * 6)];
      d = clamp(d, 3, 15);
      if (b === 7 && i === pat.length - 1) d = 7;   // 끝은 으뜸음으로
      const rest = i > 0 && st !== 8 && R() > S.busy + .2;
      bar.push([st, ln, rest ? null : d]);
    });
    mel.push(bar);
  }
  mel.forEach((bar, b) => bar.forEach(([st, ln, dd]) => { if (dd !== null) steps[b * 16 + st].push(['lead', degMidi(S, dd) + 12, ln]); }));
  const D = DRUMS[S.drum];
  for (let b = 0; b < 8; b++) {
    const ch = S.prog[b], r0 = degMidi(S, ch) - 12, r5 = degMidi(S, ch + 4) - 12, at = (i, x) => steps[b * 16 + i].push(x);
    if (S.bassP === 'long') { at(0, ['bass', r0, 8]); at(8, ['bass', r0, 8]); }
    else if (S.bassP === 'bounce') [[0, r0], [4, r5], [8, r0 + 12], [12, r5]].forEach(([i, m]) => at(i, ['bass', m, 3]));
    else if (S.bassP === 'eighth') for (let i = 0; i < 16; i += 2) at(i, ['bass', i === 6 || i === 14 ? r5 : r0, 2]);
    else if (S.bassP === 'gallop') for (let i = 0; i < 16; i += 4) { at(i, ['bass', r0, 2]); at(i + 2, ['bass', r0, 1]); at(i + 3, ['bass', r0, 1]); }
    else if (S.bassP === 'drive') for (let i = 0; i < 16; i++) at(i, ['bass', i % 4 === 3 ? r0 + 12 : r0, 1]);
    for (let i = 0; i < 16; i++) { if (D.k[i] === 'x') at(i, ['kick']); if (D.s[i] === 'x') at(i, ['snare']); if (D.h[i] === 'x') at(i, ['hat']); }
    if (S.arp) { const tn = [ch, ch + 2, ch + 4, ch + 7]; for (let i = 0; i < 16; i += S.arp === 2 ? 2 : 1) at(i, ['arp', degMidi(S, tn[(i / (S.arp === 2 ? 2 : 1)) % 4]) + 12, 1]); }
    if (S.pad) [ch, ch + 2, ch + 4].forEach(x => at(0, ['pad', degMidi(S, x), 16]));
  }
  return steps;
}
// 곡 = 앞 도막(A) + 화음 순서를 돌린 뒷 도막(B) → 16마디를 돌고 처음으로
const compileSong = S => compileSec(S, S.prog, S.seed).concat(compileSec(S, S.prog.slice(4).concat(S.prog.slice(0, 4)).map((x, i) => i === 7 ? 4 : x), S.seed + 101));
const SONG_N = {}; const songSteps = id => SONG_N[id] || (SONG_N[id] = compileSong(SONGS[id]));
/* ───────── 악기 ───────── */
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function mOsc(out, t, m, dur, type, g, cut) {
  const o = AC.createOscillator(), gn = AC.createGain(); o.type = type; o.frequency.setValueAtTime(hz(m), t);
  gn.gain.setValueAtTime(.0001, t); gn.gain.exponentialRampToValueAtTime(g, t + .012); gn.gain.setValueAtTime(g, t + Math.max(.02, dur * .55)); gn.gain.exponentialRampToValueAtTime(.0001, t + dur);
  if (cut) { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; o.connect(f); f.connect(gn); } else o.connect(gn);
  gn.connect(out); o.start(t); o.stop(t + dur + .03);
}
function mNoise(out, t, dur, f, type, g) {
  const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), gn = AC.createGain(); s.buffer = NB; fl.type = type; fl.frequency.value = f;
  gn.gain.setValueAtTime(g, t); gn.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(fl); fl.connect(gn); gn.connect(out); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
}
function mKick(out, t) { const o = AC.createOscillator(), gn = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .12); gn.gain.setValueAtTime(.5, t); gn.gain.exponentialRampToValueAtTime(.0001, t + .16); o.connect(gn); gn.connect(out); o.start(t); o.stop(t + .18); }
function playStep(S, ev, t, sp, out) {
  for (const e of ev) {
    const k = e[0];
    if (k === 'lead') mOsc(out, t, e[1], e[2] * sp * .92, S.lead, S.lead === 'sawtooth' ? .05 : S.lead === 'square' ? .055 : .09, S.lead === 'sawtooth' ? 2400 : S.lead === 'square' ? 3200 : 0);
    else if (k === 'bass') mOsc(out, t, e[1], e[2] * sp * .9, S.bass, S.bass === 'sawtooth' ? .07 : .12, S.bass === 'sawtooth' ? 700 : 0);
    else if (k === 'arp') mOsc(out, t, e[1], sp * .8, S.arp === 2 ? 'sine' : 'square', S.arp === 2 ? .035 : .018, S.arp === 2 ? 0 : 2600);
    else if (k === 'pad') mOsc(out, t, e[1], e[2] * sp, 'triangle', .025, 0);
    else if (k === 'kick') mKick(out, t);
    else if (k === 'snare') { mNoise(out, t, .12, 1800, 'bandpass', .22); }
    else if (k === 'hat') mNoise(out, t, .03, 7000, 'highpass', S.drum === 'boss' ? .045 : .06);
  }
}
/* ───────── 곡 바꾸기 · 예약 재생 (조금 앞의 소리를 미리 예약해서 끊기지 않게) ───────── */
const MU = { id: '', step: 0, next: 0, out: null };
function musicWant(id) {
  if (!AC || !MUSG) { MU.id = ''; return; }
  if (id === MU.id) return;
  const now = AC.currentTime;
  if (MU.out) { const o = MU.out; o.gain.cancelScheduledValues(now); o.gain.setValueAtTime(o.gain.value, now); o.gain.linearRampToValueAtTime(0, now + .7); setTimeout(() => { try { o.disconnect(); } catch (e) {} }, 1500); }
  MU.id = id; MU.out = null;
  if (!id || !SONGS[id]) return;
  MU.out = AC.createGain(); MU.out.gain.setValueAtTime(0, now); MU.out.gain.linearRampToValueAtTime(1, now + .5); MU.out.connect(MUSG);
  MU.step = 0; MU.next = now + .12;
}
function musicTick() {
  if (!AC || !MU.out || AC.state !== 'running') return;
  const S = SONGS[MU.id], steps = songSteps(MU.id), sp = 60 / S.bpm / 4, now = AC.currentTime;
  if (MU.next < now - .25) MU.next = now + .05;   // 탭이 쉬었다 돌아오면 밀린 소리는 건너뛰어요
  let n = 0;
  while (MU.next < now + .2 && n++ < 32) { try { playStep(S, steps[MU.step], MU.next, sp, MU.out); } catch (e) {} MU.step = (MU.step + 1) % steps.length; MU.next += sp; }
}
setInterval(musicTick, 40);
// 지금 화면에 맞는 곡: 고르기 화면 · 마을 · 던전마다 · 보스방
function sceneSong() {
  if (scene === 'title' || scene === 'ending') return 'select';
  if (scene === 'finale') return 'endsong';
  if (scene === 'town') return 'town';
  if (!G || G.mode === 'over') return '';
  if (G.mode === 'clear') return '';
  if (DUNGEON.special === 'dojo') return 'town';
  if (G.void) return voidLock() || G.void.fin ? '' : G.room && G.room.boss ? 'void' : 'memory';   // 이름을 빼앗기면 음악이 멎어요
  if (G.mem && G.room && G.room.quiet) return 'memory';
  if (DUNGEON.special === 'exam' || (G.room && G.room.boss)) return 'boss';
  return SONGS[DUNGEON.id] ? DUNGEON.id : 'forest';
}
