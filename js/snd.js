// 효과음 · 기합 표본 틀기 (완성도 ⑦) — 소리: ElevenLabs · Typecast (무료 플랜, 비상업용)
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
