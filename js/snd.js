// 효과음 · 기합 표본 틀기 (완성도 ⑦) — 소리: ElevenLabs (무료 플랜, 비상업용)
// SND_DATA(snd_data.js, base64 mp3)를 첫 소리 켜기(audioInit) 때 한 번 풀어 SND에 두고,
// sfx(k)가 playSnd(k)로 표본을 틀어요. 표본이 없거나 아직 못 풀었으면 sfx가 예전 전자음(synth)을 내요.
// 키 끝 숫자는 변형(hit1 · hit2 → 무리 'hit')이고, 무리 안에서 무작위로 고르되 직전 것은 피해요.
const SND = {}, SND_GRP = {}, SND_LAST = {}, SND_T = {}, SND_NODE = {};
let sndReady = null, SNDBUS = null;
const SND_GAIN = .9, SND_GAP = .03;   // 표본 전체 크기 · 같은 소리를 이보다 빨리 겹쳐 틀지 않음(초)

function sndLoad() {
  if (sndReady || !AC || typeof SND_DATA !== 'object') return sndReady;
  try { SNDBUS = AC.createDynamicsCompressor(); SNDBUS.threshold.value = -10; SNDBUS.ratio.value = 6; SNDBUS.connect(SFXG); } catch (e) { SNDBUS = SFXG; }
  const jobs = Object.entries(SND_DATA).map(([k, b64]) => new Promise(res => {
    try {
      const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
      AC.decodeAudioData(u.buffer, buf => { SND[k] = buf; const g = k.replace(/\d+$/, ''); (SND_GRP[g] = SND_GRP[g] || []).push(k); res(1); }, () => res(0));
    } catch (e) { res(0); }
  }));
  return sndReady = Promise.all(jobs).then(r => { for (const g in SND_GRP) SND_GRP[g].sort(); return r.reduce((a, n) => a + n, 0); });
}

// base 무리에서 하나 틀기. 틀었으면(또는 방금 같은 소리를 틀었으면) 그 소스, 표본이 없으면 null
function playSnd(base, o = {}) {
  if (!AC || !soundOn || !SFXG) return null;
  const g = SND_GRP[base]; if (!g || !g.length) return null;
  if (!o.force && SND_NODE[base] && AC.currentTime - (SND_T[base] || -9) < SND_GAP) return SND_NODE[base];   // 여러 적을 한 번에 칠 때 같은 소리가 쌓이지 않게
  let k = g[Math.floor(Math.random() * g.length)];
  if (g.length > 1 && k === SND_LAST[base]) k = g[(g.indexOf(k) + 1) % g.length];
  const s = AC.createBufferSource(), gn = AC.createGain();
  s.buffer = SND[k]; s.playbackRate.value = o.rate || 1 + (Math.random() - .5) * .08;
  gn.gain.value = SND_GAIN * (SND_VOL[k] ?? SND_VOL[base] ?? 1) * (o.vol ?? 1);
  s.connect(gn); gn.connect(SNDBUS || SFXG); s.start();
  SND_LAST[base] = k; SND_T[base] = AC.currentTime; SND_NODE[base] = s;
  return s;
}

// 기합: 키 v_<캐릭터>_<kind><n> (sk 4 · awk · hurt 2 · die · win · job)
// sk · hurt는 앞 목소리가 끝나고 gap초가 지나야(hurt는 hurtP 확률로만) 내고, awk · die · win · job은 앞 목소리를 끊고 늘 내요.
const VOICE = { gap: 1.1, hurtP: .35, last: -9, dur: 0, src: null, prev: '' };
function voice(kind) {
  if (typeof DEMO !== 'undefined' && DEMO) return false;
  if (typeof CH === 'undefined' || !CH) return false;
  const now = performance.now() / 1000, soft = kind === 'sk' || kind === 'hurt', base = `v_${CH.id}_${kind}`;
  if (soft && now - VOICE.last < Math.max(VOICE.gap, VOICE.dur)) return false;
  if (kind === 'hurt' && Math.random() >= VOICE.hurtP) return false;
  if (!SND_GRP[base] || !SND_GRP[base].length || !AC || !soundOn) return false;
  if (!soft && VOICE.src) try { VOICE.src.stop(); } catch (e) {}
  const s = playSnd(base, { force: 1, rate: 1, vol: SND_VOL['v_' + CH.id] ?? 1 });
  if (!s) return false;
  VOICE.last = now; VOICE.dur = s.buffer ? s.buffer.duration : 0; VOICE.src = s; VOICE.prev = SND_LAST[base];
  return true;
}
