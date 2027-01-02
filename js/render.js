// 던전 브레이커 — 그리기: 배경 · 플레이어 · 적 · 문 · HUD
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요.
/* ───────── 그리기: 배경 ───────── */
function drawTrees(cam, k, spacing, base, hMin, hVar, col, seed) {
  const off = cam * k, i0 = Math.floor(off / spacing) - 1;
  ctx.fillStyle = col;
  for (let i = i0; i < i0 + W / spacing + 3; i++) {
    const x = i * spacing - off + hash(i + seed) * spacing * .5, h = hMin + hash(i * 7 + seed) * hVar, w = h * .42;
    ctx.beginPath();
    for (let j = 0; j < 4; j++) { const yy = base - h * (j / 4) * .9, ww = w * (1 - j * .2); ctx.moveTo(x - ww, yy); ctx.lineTo(x, yy - h * .38); ctx.lineTo(x + ww, yy); }
    ctx.fill(); ctx.fillRect(x - 4, base - 10, 8, 14);
  }
}
/* 배경 그림(Pixelcore로 빛까지 계산해서 구운 층): 먼 숲+하늘, 가까운 숲, 담·바닥·횃불 기둥.
   도트 픽셀 단위 그림이라 논리 좌표로는 1/SC배로 그린다. 그림이 아직 없으면 아래 drawBGCode가 그린다. */
const bgImg = id => { const im = new Image(); im.src = `img/${id}.png`; return im; };
const BGL = [['bg_sky', .02], ['bg_moon', 0], ['bg_far', .15], ['bg_mid', .35], ['bg_play', 1]].map(([id, k]) => ({ id, im: bgImg(id), k }));
// 광산 · 성채: 먼 벽(천천히) → 중간 기둥 → 바닥, 모두 가로로 이어 붙인다
for (const D of [...DUNGEONS, ...Object.values(JOB_DG)]) if (D.id !== 'forest' && D.id !== 'dojo') { const b = D.bgFrom || D.id; D.bg = { far: bgImg(`bg_${b}_far`), mid: bgImg(`bg_${b}_mid`), floor: bgImg(`bg_${D.bgFloor || b}_floor`) }; } // bgFrom: 그림이 오기 전엔 다른 던전 배경에 색을 입혀 쓴다
const VOID_BG = { far: bgImg('bg_void_far'), mid: bgImg('bg_void_mid'), floor: bgImg('bg_void_floor') };   // 공허의 틈 (void.js · ending.js)
const bgReady = D => D.bg && ['far', 'mid', 'floor'].every(k => D.bg[k].complete && D.bg[k].naturalWidth);
const TOWN_BG = bgImg('town_bg');
function tileX(im, k, cam, y) {
  const w = im.width / SC, h = im.height / SC; let x = -((cam * k) % w); x = Math.round(x * SC) / SC;
  for (; x < W; x += w) ctx.drawImage(im, x, y, w, h);
}
function drawDungeonBG(D, cam, t) {
  ctx.save(); ctx.imageSmoothingEnabled = false;
  tileX(D.bg.far, .2, cam, 0);
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-OX, 0, W + 2 * OX, CFG.floorTop);
  tileX(D.bg.mid, .55, cam, CFG.floorTop + 6 - D.bg.mid.height / SC);
  tileX(D.bg.floor, 1, cam, CFG.floorTop - 4);
  if (D.floorTint) { ctx.globalCompositeOperation = 'color'; ctx.fillStyle = D.floorTint; ctx.fillRect(-OX, CFG.floorTop - 4, W + 2 * OX, H); ctx.globalCompositeOperation = 'source-over'; }   // 빌린 바닥만 물들이기 (bgFloor)
  const g = ctx.createLinearGradient(0, CFG.floorTop - 6, 0, CFG.floorTop + 26); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(-OX, CFG.floorTop - 6, W + 2 * OX, 32);
  if (D.bgTint) { ctx.globalCompositeOperation = 'color'; ctx.fillStyle = D.bgTint[0]; ctx.fillRect(-OX, 0, W + 2 * OX, H); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = D.bgTint[1]; ctx.fillRect(-OX, 0, W + 2 * OX, H); }
  ctx.restore();
}
// 빙판: 반투명 얼음판 + 지나가는 빛줄기
function drawIce(cam, t) {
  if (!G.ice || !G.ice.length) return;
  ctx.save();
  for (const q of G.ice) {
    const a = q.r ? Math.min(1, q.t / .25, (q.life - q.t) / .8) : 1; if (a <= 0) continue;
    const fr = floorPool('ice', q, cam, a); // ⑨ 그림이 있으면 그림 (floor.js), 없으면 아래 도형
    ctx.globalAlpha = a;
    if (fr) { if (fr.x > W || fr.x + fr.w < 0) continue; floorInner('ice', q, fr, cam); }
    else {
      ctx.beginPath();
      if (q.r) ctx.ellipse(q.x - cam, q.y, q.r, q.r * .45, 0, 0, Math.PI * 2);
      else { const x0 = q.x0 - cam, w = q.x1 - q.x0, y0 = q.y0 + 4, h = q.y1 - q.y0 - 8; if (x0 > W || x0 + w < 0) continue; if (ctx.roundRect) ctx.roundRect(x0, y0, w, h, 18); else ctx.rect(x0, y0, w, h); }
      ctx.fillStyle = 'rgba(175,225,255,.30)'; ctx.fill(); ctx.strokeStyle = 'rgba(235,250,255,.65)'; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.save(); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
    const bx = q.r ? q.x - q.r : q.x0, bw = q.r ? q.r * 2 : q.x1 - q.x0, by = q.r ? q.y - q.r * .45 : q.y0, bh = q.r ? q.r * .9 : q.y1 - q.y0;
    for (let i = 0; i < 3; i++) { // 빛줄기: 천천히 가로질러 지나간다
      const s = ((t * 60 + q.seed * 13 + i * 170) % (bw + 160)) - 80, x = bx - cam + s;
      ctx.fillStyle = `rgba(255,255,255,${.10 + i * .04})`; ctx.beginPath(); ctx.moveTo(x, by); ctx.lineTo(x + 16 + i * 6, by); ctx.lineTo(x - 30 + i * 6, by + bh); ctx.lineTo(x - 46, by + bh); ctx.fill();
    }
    for (let i = 0; i < 4; i++) { const h = hash(q.seed + i), sx = bx - cam + h * bw, sy = by + hash(q.seed * 3 + i) * bh, tw = .5 + .5 * Math.sin(t * 4 + i * 2 + q.seed); ctx.fillStyle = `rgba(255,255,255,${.5 * tw})`; ctx.fillRect(sx - 1, sy - 1, 2, 2); }
    ctx.restore();
  }
  ctx.restore();
}
// 용암 웅덩이: 어두운 테두리 + 끓어오르는 빛 + 거품
function drawLava(cam, t) {
  if (!G.lava || !G.lava.length) return;
  ctx.save();
  for (const q of G.lava) {
    const a = q.r ? Math.min(1, q.t / .2, (q.life - q.t) / .8) : 1; if (a <= 0) continue;
    const bx = q.r ? q.x - q.r : q.x0, bw = q.r ? q.r * 2 : q.x1 - q.x0, by = q.r ? q.y - q.r * .45 : q.y0, bh = q.r ? q.r * .9 : q.y1 - q.y0;
    const fr = floorPool('lava', q, cam, a); // ⑨ 그림이 있으면 그림 (floor.js, 화면 밖이어도 굽기는 해 둠), 없으면 아래 도형
    if (bx - cam > W || bx + bw - cam < 0) continue;
    ctx.globalAlpha = a;
    if (fr) floorInner('lava', q, fr, cam);
    else {
      ctx.beginPath();
      if (q.r) ctx.ellipse(q.x - cam, q.y, q.r, q.r * .45, 0, 0, Math.PI * 2);
      else { const x0 = bx - cam, y0 = by + 4, h = bh - 8; if (ctx.roundRect) ctx.roundRect(x0, y0, bw, h, 18); else ctx.rect(x0, y0, bw, h); }
      const g = ctx.createLinearGradient(0, by, 0, by + bh); g.addColorStop(0, 'rgba(255,120,30,.75)'); g.addColorStop(1, 'rgba(200,40,10,.8)');
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(60,14,6,.9)'; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.save(); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) { // 천천히 흐르는 밝은 줄
      const s = ((t * 26 + q.seed * 11 + i * 130) % (bw + 120)) - 60, x = bx - cam + s, pul = .5 + .5 * Math.sin(t * 3 + i * 2 + q.seed);
      ctx.fillStyle = `rgba(255,210,90,${.12 + .1 * pul})`; ctx.beginPath(); ctx.ellipse(x, by + bh * (.3 + i * .2), 40 + i * 10, 5, 0, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 5; i++) { // 거품: 부풀었다 터져요
      const ph = (t * .9 + hash(q.seed + i * 7)) % 1, sx = bx - cam + hash(q.seed + i) * bw, sy = by + (.2 + .6 * hash(q.seed * 3 + i)) * bh, r = 2 + ph * 5;
      ctx.fillStyle = `rgba(255,236,160,${.55 * (1 - ph)})`; ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}
// 불기둥 (용암 분출 · 화염 마법진): k = 0 → 1 동안 솟았다가 사그라져요
function drawFirePillar(x, y, r, k) {
  const h = (z => z * 190)(k < .25 ? k / .25 : 1 - (k - .25) * .9), w = r * (.75 - k * .3);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, 1 - k * .9);
  const g = ctx.createLinearGradient(0, y - h, 0, y); g.addColorStop(0, 'rgba(255,80,20,0)'); g.addColorStop(.35, 'rgba(255,120,30,.75)'); g.addColorStop(1, 'rgba(255,230,140,.95)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x - w * .7, y - h * .55, x, y - h); ctx.quadraticCurveTo(x + w * .7, y - h * .55, x + w, y); ctx.fill();
  ctx.fillStyle = 'rgba(255,250,210,.7)'; ctx.beginPath(); ctx.ellipse(x, y - 4, w * .8, w * .3, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 6; i++) { const a = hash(x + i * 3), d = 10 + k * 70; ctx.fillStyle = i % 2 ? 'rgba(255,200,90,.9)' : 'rgba(255,120,40,.9)'; ctx.fillRect(x + (a - .5) * w * 2.2, y - h * .3 - d * hash(i + x), 3, 3); }
  ctx.restore();
}
// 고드름 (떨어지는 중 · 부서짐)
function drawIcicle(x, y, s, a) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= a;
  poly('#5f9fd6', [[-9, -46], [9, -46], [0, 0]]); poly('#bfe6ff', [[-6, -46], [3, -46], [-1, -8]]); poly('#ffffff', [[-4, -44], [-1, -44], [-2, -24]]);
  ctx.restore();
}
function drawBG(cam, t) {
  if (scene === 'town' && TOWN_BG.complete && TOWN_BG.naturalWidth) { ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(TOWN_BG, 0, 0, W, H); ctx.restore(); return; }
  if (scene === 'game' && bgReady(DUNGEON)) return drawDungeonBG(DUNGEON, cam, t);
  if (!BGL.every(l => l.im.complete && l.im.naturalWidth)) return drawBGCode(cam, t);
  ctx.save(); ctx.imageSmoothingEnabled = false;
  for (const l of BGL) {
    const w = l.im.width / SC, h = l.im.height / SC;
    if (l.id === 'bg_moon') {
      // 달: 원래 자리(화면 오른쪽 위)에 두고 아주 천천히 흐른다. 은은한 달무리는 코드로
      const mx = Math.round((520 - cam * .04) * SC) / SC, my = 50;
      const mg = ctx.createRadialGradient(mx, my, 10, mx, my, 120); mg.addColorStop(0, 'rgba(230,240,200,.18)'); mg.addColorStop(1, 'rgba(230,240,200,0)');
      ctx.fillStyle = mg; ctx.fillRect(mx - 120, my - 120, 240, 240);
      ctx.drawImage(l.im, Math.round((mx - w / 2) * SC) / SC, Math.round((my - h / 2) * SC) / SC, w, h);
      for (let i = 0; i < 24; i++) { const sx = (hash(i) * 1400 - cam * .02) % W, sy = hash(i + 50) * 110, al = .15 + .35 * Math.max(0, Math.sin(t * 1.3 + i)); if (al < .2) continue; ctx.fillStyle = `rgba(255,255,230,${al})`; ctx.fillRect(sx < 0 ? sx + W : sx, sy, 2, 2); }
      continue;
    }
    ctx.drawImage(l.im, -Math.round(cam * l.k * SC) / SC, 0, w, h);
  }
  // 횃불 불꽃과 그 빛 웅덩이는 일렁이니 코드로 그린다
  for (let i = 0; i < 6; i++) {
    const x = 230 + i * 340 - cam; if (x < -100 || x > W + 100) continue;
    const y = CFG.floorTop - 6, fl = Math.sin(t * 13 + i * 2) * 3 + Math.sin(t * 7 + i) * 2;
    ctx.globalCompositeOperation = 'lighter';
    const lg = ctx.createRadialGradient(x, y - 70, 4, x, y - 40, 190 + fl * 3); lg.addColorStop(0, 'rgba(255,150,60,.30)'); lg.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = lg; ctx.fillRect(x - 200, y - 250, 400, 430); ctx.globalCompositeOperation = 'source-over';
    ell(x, y - 86 - fl * .5, 7, 13 + fl, "#ff8a2a"); ell(x, y - 82, 4, 7 + fl * .5, "#ffe08a");
  }
  ctx.restore();
}
function drawBGCode(cam, t) {
  const g = ctx.createLinearGradient(0, 0, 0, CFG.floorTop);
  g.addColorStop(0, '#061a19'); g.addColorStop(1, '#16423b');
  ctx.fillStyle = g; ctx.fillRect(-30, -30, W + 60, CFG.floorTop + 40);
  const mx = 770 - cam * .04;
  const mg = ctx.createRadialGradient(mx, 82, 10, mx, 82, 150); mg.addColorStop(0, 'rgba(230,240,200,.35)'); mg.addColorStop(1, 'rgba(230,240,200,0)');
  ctx.fillStyle = mg; ctx.fillRect(mx - 150, -70, 300, 300); circ(mx, 82, 34, '#eef0d2'); circ(mx - 10, 74, 6, 'rgba(180,190,160,.5)'); circ(mx + 12, 92, 4, 'rgba(180,190,160,.4)');
  for (let i = 0; i < 40; i++) { const sx = (hash(i) * 1400 - cam * .02) % W, sy = hash(i + 50) * 150; ctx.fillStyle = `rgba(255,255,230,${.25 + .35 * Math.abs(Math.sin(t * 1.3 + i))})`; ctx.fillRect(sx < 0 ? sx + W : sx, sy, 2, 2); }
  const seed = G && G.room ? G.rooms.indexOf(G.room) * 37 : 0;
  drawTrees(cam, .15, 70, 250, 60, 70, '#0f322d', 3 + seed);
  drawTrees(cam, .35, 95, 285, 90, 90, '#0a2622', 11 + seed);
  // 무너진 돌담
  ctx.fillStyle = '#1b2a26'; ctx.fillRect(-30, CFG.floorTop - 40, W + 60, 44);
  const off = cam % 64;
  for (let r = 0; r < 3; r++) for (let i = -1; i < W / 64 + 2; i++) {
    const x = i * 64 - off + (r % 2) * 32, y = CFG.floorTop - 40 + r * 14, id = Math.floor((i * 64 + cam) / 64) + r * 31;
    ctx.fillStyle = hash(id) > .5 ? '#24372f' : '#2a3e36'; ctx.fillRect(x + 1, y + 1, 62, 12);
    if (hash(id + 9) > .8) { ctx.fillStyle = '#3d6b3a'; ctx.fillRect(x + 4, y, 20, 4); }
  }
  // 바닥 돌판
  const fg = ctx.createLinearGradient(0, CFG.floorTop, 0, 470); fg.addColorStop(0, '#29332d'); fg.addColorStop(1, '#3b4237');
  ctx.fillStyle = fg; ctx.fillRect(-30, CFG.floorTop, W + 60, 470 - CFG.floorTop + 30);
  const rows = [312, 328, 348, 372, 400, 432, 470];
  ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 2;
  for (let r = 0; r < rows.length - 1; r++) {
    const y0 = rows[r], y1 = rows[r + 1], sw = 60 + (y0 - 312) * .9, o = (cam * (0.85 + r * .05) + (r % 2) * sw / 2) % sw;
    ctx.beginPath(); ctx.moveTo(-30, y0); ctx.lineTo(W + 30, y0);
    for (let x = -o; x < W + sw; x += sw) { ctx.moveTo(x, y0); ctx.lineTo(x, y1); }
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.035)'; ctx.fillRect(-30, y0 + 1, W + 60, 2);
  }
  // 횃불
  for (let i = 0; i < 6; i++) {
    const x = 230 + i * 340 - cam; if (x < -100 || x > W + 100 || x + cam > RW - 120) continue;
    const y = CFG.floorTop - 6, fl = Math.sin(t * 13 + i * 2) * 3 + Math.sin(t * 7 + i) * 2;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const lg = ctx.createRadialGradient(x, y - 50, 4, x, y - 30, 190 + fl * 3); lg.addColorStop(0, 'rgba(255,150,60,.32)'); lg.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = lg; ctx.fillRect(x - 200, y - 240, 400, 420); ctx.restore();
    ctx.fillStyle = '#3a2618'; ctx.fillRect(x - 4, y - 46, 8, 50); ctx.fillStyle = '#5b3b22'; ctx.fillRect(x - 9, y - 50, 18, 7);
    ell(x, y - 62 - fl * .5, 9, 16 + fl, '#ff8a2a'); ell(x, y - 58, 5, 9 + fl * .5, '#ffe08a');
  }
}

/* ───────── 그리기: 플레이어 ───────── */
function drawArc(cx, cy, r, a0, a1, alpha, skill) {
  if (Math.abs(a1 - a0) < .05) return;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.lineCap = 'butt';
  const ccw = a1 < a0;
  ctx.strokeStyle = skill ? 'rgba(120,225,255,.55)' : 'rgba(255,255,255,.42)'; ctx.lineWidth = 22;
  ctx.beginPath(); ctx.arc(cx, cy, r - 6, a0, a1, ccw); ctx.stroke();
  ctx.strokeStyle = skill ? '#d9f8ff' : '#ffffff'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(cx, cy, r + 5, a0, a1, ccw); ctx.stroke();
  ctx.restore();
}
/* ───────── 도객(무진) 칼선: 양 끝이 뾰족한 가는 초승달 ───────── */
// 각도 s→e 를 따라 바깥 반지름 r, 가장 두꺼운 곳 w. 두께는 앞쪽(칼끝 쪽)으로 쏠려 있다
function bladePath(cx, cy, r, s, e, w) {
  const N = 20; ctx.beginPath();
  for (let i = 0; i <= N; i++) { const a = s + (e - s) * i / N; ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
  for (let i = N; i >= 0; i--) { const u = i / N, a = s + (e - s) * u, th = w * Math.pow(Math.sin(Math.PI * Math.pow(u, .75)), .8); ctx.lineTo(cx + Math.cos(a) * (r - th), cy + Math.sin(a) * (r - th)); }
  ctx.closePath();
}
// 한 번 휘두름: q(0~1) 동안 칼끝(head)이 먼저 지나가고 꼬리(tail)가 따라와 지워진다
const MJ = { glow: 'rgba(150,80,255,.55)', mid: '#8f5cff', light: '#e2d2ff', core: '#ffffff', dark: 'rgba(110,50,220,.55)' };
// 납작하게 기울인 타원을 따라 휘두르기 (sw: cx, cy 중심 · rx, ry 반지름 · rot 기울기 · a0→a1 지나가는 각도)
function drawSweep(S, q, w, alpha, trail) {
  ctx.save(); ctx.translate(S.cx, S.cy); ctx.rotate(S.rot); ctx.scale(1, S.ry / S.rx);
  drawBlade(0, 0, S.rx, S.a0, S.a1, q, w * S.rx / S.ry * .5, alpha, trail); ctx.restore();
}
function drawBlade(cx, cy, r, a0, a1, q, w, alpha, trail) {
  const head = 1 - Math.pow(1 - Math.min(1, q / .42), 3), tail = Math.pow(Math.max(0, (q - .3) / .7), 1.4);
  const s = a0 + (a1 - a0) * tail, e = a0 + (a1 - a0) * head; if (Math.abs(e - s) < .03) return;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.globalCompositeOperation = 'lighter';
  for (let i = trail || 0; i >= 1; i--) { // 큰 베기: 뒤따르는 잔상 칼선
    const lag = .22 * i * Math.sign(a1 - a0); ctx.fillStyle = MJ.dark; ctx.globalAlpha = alpha * (.55 - i * .15);
    bladePath(cx, cy, r - i * 9, s - lag, e - lag, w * 1.1); ctx.fill();
  }
  ctx.globalAlpha = alpha;
  const wc = wpnRGB(); ctx.fillStyle = wc ? `rgba(${wc},.6)` : MJ.glow; bladePath(cx, cy, r + 5, s, e, w * (wc ? 2.8 : 2.3)); ctx.fill();   // 강화한 무기는 칼빛 테두리가 단계 색
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = alpha * .92; ctx.fillStyle = MJ.mid; bladePath(cx, cy, r, s, e, w); ctx.fill();
  ctx.globalAlpha = alpha; ctx.fillStyle = MJ.light; bladePath(cx, cy, r, s, e, w * .55); ctx.fill();
  ctx.fillStyle = MJ.core; bladePath(cx, cy, r, s, e, w * .22); ctx.fill();
  // 칼끝 반짝임
  if (q < .5) { const a = e, px = cx + Math.cos(a) * (r - 2), py = cy + Math.sin(a) * (r - 2), g = 7 * (1 - q * 2) + 2; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(px - g * 2, py); ctx.lineTo(px, py - g * .5); ctx.lineTo(px + g * 2, py); ctx.lineTo(px, py + g * .5); ctx.fill(); ctx.beginPath(); ctx.moveTo(px, py - g * 1.6); ctx.lineTo(px + g * .4, py); ctx.lineTo(px, py + g * 1.6); ctx.lineTo(px - g * .4, py); ctx.fill(); }
  ctx.restore();
}
// 베인 선: 마름모처럼 가운데가 두꺼운 가는 선이 빠르게 그어지고 흩어진다 (a: 기울기, L: 길이)
function drawNick(x, y, a, L, k, big) {
  const grow = Math.min(1, k / .3), fade = k < .45 ? 1 : 1 - (k - .45) / .55, len = L * (.35 + .65 * grow), th = (big ? 5 : 3.2) * (1 - k * .6);
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.globalCompositeOperation = 'lighter';
  const dia = (l, t, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-l / 2, 0); ctx.lineTo(0, -t); ctx.lineTo(l / 2, 0); ctx.lineTo(0, t); ctx.closePath(); ctx.fill(); };
  ctx.globalAlpha = fade * .7; dia(len * 1.1, th * 3.2, 'rgba(150,90,255,.6)');
  ctx.globalAlpha = fade; dia(len, th, '#f2eaff');
  if (big && k > .25) { // 늦게 터지는 자국: 선을 따라 작은 조각이 튄다
    const sp = (k - .25) / .75; ctx.globalAlpha = fade; ctx.fillStyle = '#d9c4ff';
    for (let i = 0; i < 7; i++) { const u = (i / 6 - .5) * len * .9, off = (i % 2 ? 1 : -1) * (6 + sp * 26) * (.6 + (i * 37 % 10) / 20); ctx.fillRect(u - 1.5, off - 1.5, 3, 3); }
  }
  ctx.restore();
}
// 베기 궤적 · 일섬 · X자 · 회전 고리 — 이펙트 시트가 오기 전까지 코드로 그린다
function drawSwingFx(p, m, x, y) {
  if (skSwingOk(p, m)) return;   // 새 스킬 효과가 대신 그려요 (skillfx.js)
  const f = p.face;
  if (m.ring && p.mt >= m.acts[0][0] && p.mt <= m.lastAct) {
    ctx.save(); ctx.translate(x, y); ctx.scale(f * CFG.PS, CFG.PS); ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(120,225,255,.55)'; ctx.setLineDash([60, 28]); ctx.lineDashOffset = -p.mt * 700;
    ctx.beginPath(); ctx.ellipse(0, -42, 112, 30, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 4; ctx.strokeStyle = '#e6fbff'; ctx.lineDashOffset = -p.mt * 900; ctx.beginPath(); ctx.ellipse(0, -46, 100, 26, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    for (const a of m.acts) {
      if (p.mt < a[0] || p.mt > a[1] + .12) continue;
      const q = clamp((p.mt - a[0]) / (a[1] - a[0] + .12), 0, .999), side = m.acts.indexOf(a) % 2 ? -1 : 1;
      drawFx('aren_slash', Math.floor(q * 3), x + side * f * 70 * CFG.PS, y - 48 * CFG.PS, { face: side * f, sx: 1.05 * CFG.PS, sy: .7 * CFG.PS });
    }
    return;
  }
  for (const a of m.acts) {
    if (p.mt < a[0] || p.mt > a[1] + .12) continue;
    const k = clamp((p.mt - a[0]) / (a[1] - a[0]), 0, 1), fade = p.mt > a[1] ? 1 - (p.mt - a[1]) / .12 : 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(f, 1);
    // 이펙트 칸: 타격 구간 + 사라지는 0.12초 동안 차례로 넘긴다
    const q = clamp((p.mt - a[0]) / (a[1] - a[0] + .12), 0, .999);
    if (m.flashLine) {
      const n = FXS.mujin_flash.length, i = Math.floor(q * n), wd = m.range[1] - m.range[0];
      drawFx('mujin_flash', i, (m.range[0] + m.range[1]) / 2, -44, { sx: wd * SC / FXS.mujin_flash[1][2] * 1.15, sy: 1.4, alpha: fade * .5 + .5 });
    } else if (m.xslash) {
      const i = m.acts.indexOf(a), last = i === m.acts.length - 1;
      drawFx('mujin_x', Math.floor(q * 3), 62, -46, { sx: (last ? 1.15 : .8) * CFG.PS, rot: i % 2 ? .35 : -.2 });
    } else if (m.arc && CH.id === 'aren') {
      // 아렌: 베기 궤적 그림. 초승달은 오른쪽으로 불룩 — 궤적의 가운데 방향으로 돌린다
      const mid = (m.arc.a0 + m.arc.a1) / 2, r = m.arc.r * CFG.PS;
      drawFx('aren_slash', Math.floor(q * 3), 6 * CFG.PS + Math.cos(mid) * r * .35, -54 * CFG.PS + Math.sin(mid) * r * .35, { rot: mid, sx: r / 75, alpha: m.skill ? 1 : .9 });
      const wc = wpnRGB(); if (wc) { const hd = 1 - (1 - Math.min(1, q / .42)) ** 3, tl = Math.max(0, (q - .3) / .7) ** 1.4, at = v => m.arc.a0 + (m.arc.a1 - m.arc.a0) * v; ctx.save(); ctx.globalCompositeOperation = 'lighter'; if (hd - tl > .03) for (const [a, w] of [[.28, 20], [.5, 7]]) { ctx.fillStyle = `rgba(${wc},${a})`; bladePath(6 * CFG.PS + Math.cos(mid) * r * .12, -54 * CFG.PS + Math.sin(mid) * r * .12, r * .66, at(tl), at(hd), w); ctx.fill(); } ctx.restore(); }   // 강화한 무기: 단계 색 궤적
    } else if (m.arc && CH.id === 'mujin') {
      // 무진: 끝이 뾰족한 보랏빛 칼선 (겹베기는 타격마다 다른 방향)
      ctx.scale(CFG.PS, CFG.PS);
      if (m.sw) drawSweep(m.sw[Math.min(m.acts.indexOf(a), m.sw.length - 1)], q, m.blade, 1, m.trail);
      else drawBlade(6, -54, m.arc.r, m.arc.a0, m.arc.a1, q, m.skill ? 13 : 10, 1, m.trail);
    } else if (m.arc) {
      ctx.scale(CFG.PS, CFG.PS); drawArc(6, -54, m.arc.r, m.arc.a0, lerp(m.arc.a0, m.arc.a1, 1 - (1 - k) ** 3), fade, m.skill);
    }
    ctx.restore();
  }
}
function drawPlayer(p, cam, t) {
  const x = p.x - cam + (p.jit > 0 ? (Math.random() - .5) * 3 : 0), y = p.y - p.z;
  let alpha = 1; if (p.inv > 0 && p.state !== 'dodge' && p.state !== 'grab' && Math.floor(t * 20) % 2) alpha = .45; if (p.state === 'dodge' || p.iframe) alpha = .72; if (p.shadeT > 0) alpha = .38;   // 영검객 은신
  const m = p.state === 'move' ? MOVES[p.move] : null;
  const f = jobFrame(heroFrame(p, t));
  const ghosts = m && m.ghost && m.goT && p.mt >= m.goT[0] && p.mt <= m.goT[1] + .05 ? [1, 2, 3].map(i => ({ dx: -Math.sign(m.goV) * p.face * i * 26, a: .3 / i })) : null;
  if (m && m.charge && p.chargeT > 0 && p.fired === 0) {
    const k = Math.min(1, p.chargeT / m.charge.max);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x + p.face * 44, y - 52, 2, x + p.face * 44, y - 52, 18 + k * 26);
    g.addColorStop(0, `rgba(255,240,170,${.5 + k * .4})`); g.addColorStop(1, 'rgba(255,200,60,0)'); ctx.fillStyle = g; ctx.fillRect(x + p.face * 44 - 50, y - 102, 100, 100); ctx.restore();
  }
  if (p.jd > 0 || p.state === 'awk') {
    const c = p.state === 'awk' ? awkOf().col : '#7fdcff', k = p.state === 'awk' ? 1 : Math.min(1, p.jd);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .35 * k + .1 * Math.sin(t * 20);
    const g = ctx.createRadialGradient(x, y - 40, 4, x, y - 40, 60); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - 60, y - 100, 120, 120); ctx.restore();
  }
  decoWorld('game', slot(), f, x, y, p.face * (f[2] || 1), alpha, { wx: p.x, wy: y, a: decoDim(p) });   // 등 장식 (deco.js)
  if (imgReady(CH.id)) drawHeroSprite(CH.id, f, x, y, p.face * (f[2] || 1), alpha, p.state === 'hurt' && p.st < .07, ghosts, p.chillT > 0 ? Math.min(1, p.chillT * 2) * (.38 + .1 * Math.sin(t * 9)) : 0, 1, dyeOf(slot()));
  if (m) drawSwingFx(p, m, x, y);
  if (p.shield > 0) {   // 수호 보호막 (전설 '수호'): 남은 만큼 진한 푸른 막
    const k = Math.min(1, p.shield / Math.max(1, p.shieldMax || p.shield)); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .18 + .22 * k + .05 * Math.sin(t * 6);
    ctx.strokeStyle = '#9fd3ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y - 44, 38, 56, 0, 0, 7); ctx.stroke(); ctx.globalAlpha *= .5; ctx.fillStyle = '#5aa8ff'; ctx.fill(); ctx.restore();
  }
}
function drawGoblin(e, t) {
  const L = ETYPES[e.t].look, K = L.pal, wp = L.weapon;
  let lean = 0, club = .7, la = 0, lb = 0, arm2 = .5;
  if (e.walking) { la = Math.sin(t * 10 + e.x * .1) * .5; lb = -la; arm2 = .5 - la * .5; }
  if (e.state === 'wind') { club = -2.1; lean = -.15; ctx.translate(Math.sin(t * 60) * 1.2, 0); }
  else if (e.state === 'act' || e.state === 'rec') { club = 1.4; lean = .2; arm2 = 1.2; }
  else if (e.state === 'hurt') { lean = -.35; club = 1.6; arm2 = -.3; }
  else if (e.state === 'slamPrep') { club = -2.4; lean = .1; ctx.translate(0, 6); }
  else if (e.state === 'leap') { club = -1.6; la = .6; lb = -.6; }
  else if (e.state === 'roar') { club = -1.2; lean = -.3; arm2 = -.8; }
  else if (e.state === 'prep') { club = -.9; lean = .28; ctx.translate(Math.sin(t * 60) * 1.5, 0); }
  else if (e.state === 'charge') { club = .2; lean = .42; la = Math.sin(t * 26) * .8; lb = -la; }
  ctx.rotate(lean);
  if (L.cape) {
    poly(L.cape[0], [[-8, -60], [-40, -34], [-36, -2], [-6, -12]]);
    poly(L.cape[1], [[-6, -60], [-32, -36], [-28, -6], [-4, -16]]);
  }
  limb(-6, -24, lb, 20, K.sh, 9); ell(-6 + Math.sin(lb) * 20 + 3, -3, 7, 3.5, '#3a2a18');
  limb(-12, -48, arm2 + .3, 18, K.sh, 7); circ(-12 + Math.sin(arm2 + .3) * 18, -48 + Math.cos(arm2 + .3) * 18, 4.5, K.sh);
  ell(0, -38, 19, 21, K.skin); ell(-7, -36, 11, 17, K.sh); ell(6, -31, 10, 11, K.hi);
  if (L.armor) { rr(-17, -50, 34, 24, 6, L.armor); rr(-17, -50, 12, 24, 5, '#4a5058'); for (let i = 0; i < 3; i++) rr(-15, -46 + i * 7, 30, 2, 1, '#8b939e'); }
  if (L.pauldron) { ell(10, -54, 12, 8, '#7d848e'); ell(10, -52, 12, 5, '#565c64'); for (let i = 0; i < 3; i++) poly('#c9cdd3', [[3 + i * 6, -59], [6 + i * 6, -68], [9 + i * 6, -59]]); }
  poly(K.cloth, [[-17, -28], [17, -28], [13, -12], [4, -16], [-2, -9], [-10, -14], [-16, -12]]);
  rr(-17, -30, 34, 5, 2, K.clothS);
  if (L.skull) { circ(1, -28, 5, '#ece3cc'); rr(-2, -28, 2, 2, 0, '#3c2614'); rr(2, -28, 2, 2, 0, '#3c2614'); }
  limb(6, -24, la, 20, K.skin, 9); ell(6 + Math.sin(la) * 20 + 3, -3, 7, 3.5, '#3a2a18');
  circ(6, -62, 16, K.skin); ell(-2, -58, 9, 11, K.sh);
  poly(K.skin, [[-4, -68], [-30, -84], [-24, -76], [-8, -58]]); poly('#c8766a', [[-8, -66], [-24, -80], [-12, -62]]);
  poly(K.skin, [[14, -72], [32, -90], [28, -78], [18, -62]]); poly('#c8766a', [[17, -70], [28, -85], [19, -64]]);
  poly(K.sh, [[18, -66], [30, -58], [26, -55], [18, -56]]);
  const angry = ['wind', 'slamPrep', 'roar', 'prep', 'charge'].includes(e.state) || e.enraged;
  rr(9, -72, 10, 8, 2, angry ? '#ff5a3a' : '#ffe25a'); rr(14, -71, 4, 6, 1, '#1a0c05');
  poly('#1e3a12', [[7, -78], [21, -73], [20, -70], [7, -74]]);
  poly('#3a1a12', [[8, -54], [24, -57], [22, -47], [11, -46]]);
  poly('#f4f0dc', [[11, -54], [14, -54], [12.5, -50]]); poly('#f4f0dc', [[18, -55], [21, -55], [19.5, -51]]);
  if (L.hat === 'hood') { poly(K.cloth === '#6b4a2a' ? '#6b4a2a' : K.cloth, [[-12, -62], [-10, -76], [2, -82], [14, -79], [20, -72], [12, -74], [0, -74], [-8, -66]]); poly('#4a321c', [[-12, -62], [-10, -76], [-4, -79], [-6, -64]]); rr(-12, -52, 26, 6, 3, '#8a6a3a'); }
  if (L.hat === 'helm') { ctx.fillStyle = C('#8c939c'); ctx.beginPath(); ctx.arc(6, -66, 17, Math.PI, Math.PI * 2); ctx.fill(); rr(-12, -68, 36, 5, 2, '#5f656d'); rr(-2, -82, 8, 4, 2, '#c3c9d0'); rr(18, -69, 3, 12, 1, '#5f656d'); }
  if (L.hat === 'miner') {
    ctx.fillStyle = C('#d8a63a'); ctx.beginPath(); ctx.arc(6, -67, 17, Math.PI, Math.PI * 2); ctx.fill(); rr(-13, -69, 38, 5, 2, '#a87a22');
    rr(18, -80, 8, 8, 2, '#5a5040'); circ(24, -76, 3.5, '#fff6b0');
  }
  if (L.hat === 'knight') {
    ctx.fillStyle = C('#5a5e6a'); ctx.beginPath(); ctx.arc(6, -64, 19, Math.PI * .95, Math.PI * 2.05); ctx.fill(); rr(-13, -66, 38, 16, 4, '#5a5e6a');
    rr(8, -68, 18, 3, 1, '#16161e'); rr(8, -62, 18, 2, 1, '#16161e'); rr(4, -86, 5, 8, 2, '#8a8e9a');
    poly(L.cape ? L.cape[1] : '#a02a2a', [[6, -84], [-12, -96], [-20, -80], [-4, -80]]);
  }
  if (L.hat === 'wizard') {
    poly(K.cloth, [[-12, -70], [28, -70], [14, -110], [-2, -96]]); poly(K.clothS, [[-14, -72], [30, -72], [28, -66], [-12, -66]]);
    circ(14, -108, 3, '#ffd84a');
  }
  if (L.hat === 'horn') {
    ctx.fillStyle = C('#7d848e'); ctx.beginPath(); ctx.arc(6, -67, 17, Math.PI, Math.PI * 2); ctx.fill(); rr(-12, -69, 36, 5, 2, '#565c64'); rr(0, -84, 10, 3, 1, '#b4bcc6');
    poly('#ece3cc', [[-6, -78], [-24, -86], [-22, -106], [-14, -90], [0, -82]]); poly('#b9ae92', [[-6, -78], [-20, -84], [-22, -100], [-17, -88], [-2, -80]]);
    poly('#ece3cc', [[16, -80], [30, -92], [26, -112], [22, -94], [10, -82]]); poly('#b9ae92', [[16, -80], [27, -90], [26, -106], [22, -92], [12, -82]]);
  }
  ctx.save(); ctx.translate(12, -46); ctx.rotate(club);
  seg(0, 0, 0, -12, K.skin, 8); circ(0, -13, 5, K.skin);
  if (wp === 'axe') {
    rr(-3, -16, 60, 7, 3, '#5b3b22'); rr(-3, -16, 60, 2.5, 1, '#7a5232');
    poly('#b4bcc6', [[44, -14], [58, -38], [80, -20], [80, -2], [58, 8], [44, -6]]);
    poly('#7c8591', [[44, -10], [58, 8], [80, -2], [78, -10], [58, -2]]);
    poly('#e8eef5', [[58, -38], [80, -20], [80, -2], [76, -18]]);
  } else if (wp === 'greatsword') {
    rr(-6, -17, 14, 9, 2, '#2a2a34'); rr(8, -19, 6, 13, 1, '#8a6a2a');
    poly('#b8c0cc', [[14, -17], [84, -15], [92, -12.5], [84, -10], [14, -8]]); poly('#e6ecf4', [[14, -17], [84, -15], [84, -13], [14, -14]]);
    if (e.enraged) { ctx.globalAlpha = .5; poly('#b06aff', [[14, -20], [96, -12.5], [14, -5]]); ctx.globalAlpha = 1; }
  } else if (wp === 'sword') {
    rr(-2, -16, 10, 7, 2, '#3a3020'); rr(8, -18, 4, 11, 1, '#8a6a2a'); poly('#c0c6cf', [[12, -15.5], [48, -14], [54, -12.5], [48, -11], [12, -9.5]]);
  } else if (wp === 'pick') {
    rr(-2, -16, 46, 6, 3, '#6a4a2a'); ctx.save(); ctx.translate(42, -13); poly('#9aa0a8', [[-4, -20], [6, -18], [4, 0], [6, 18], [-4, 20], [-1, 0]]); poly('#c9cdd3', [[-4, -20], [2, -18], [0, 0], [-1, 0]]); ctx.restore();
  } else if (wp === 'bomb') {
    circ(10, -13, 10, '#2a2a30'); circ(7, -16, 3, '#5a5a66'); seg(14, -21, 20, -28, '#8a6a3a', 2); if (Math.sin(t * 30) > 0) circ(20, -29, 3, '#ffd84a');
  } else if (wp === 'bow') {
    ctx.strokeStyle = C('#6a4a2a'); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(4, -13, 22, -1.2, 1.2); ctx.stroke();
    ctx.strokeStyle = C('#e8e0c8'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(4 + Math.cos(-1.2) * 22, -13 + Math.sin(-1.2) * 22); ctx.lineTo(e.state === 'wind' ? -6 : 4, -13); ctx.lineTo(4 + Math.cos(1.2) * 22, -13 + Math.sin(1.2) * 22); ctx.stroke();
  } else if (wp === 'staff') {
    rr(-6, -16, 50, 5, 2, '#4a3220'); circ(46, -13.5, 7, e.state === 'wind' ? '#e8b0ff' : '#9a5ad8'); circ(44, -16, 2.5, '#f4e0ff');
  } else if (wp === 'sling') {
    seg(2, -16, 14, -2, '#4a3220', 3); seg(14, -2, 24, -14, '#4a3220', 3); circ(18, -4, 5, '#9a9a90'); circ(17, -5, 2, '#c9c7ba');
  } else if (wp === 'club') {
    rr(2, -18, 30, 9, 4, '#8a5a32'); rr(2, -18, 30, 3, 2, '#a8743e'); circ(33, -13.5, 8, '#8a5a32'); circ(31, -16, 3, '#a8743e');
    for (const nx of [26, 32, 38]) rr(nx - 1, -23, 3, 4, 0, '#c9cdd3');
  }
  ctx.restore();
  if (L.shield) {
    const sx = 22 + (e.state === 'act' ? 10 : e.state === 'wind' ? -4 : 0);
    ell(sx, -42, 13, 27, '#a7adb5'); ell(sx + 1, -42, 10, 24, '#8a5a32'); ell(sx - 2, -44, 5, 18, '#a8743e');
    seg(sx + 1, -64, sx + 1, -20, '#5a3a20', 3); seg(sx - 8, -42, sx + 10, -42, '#5a3a20', 3);
    rr(sx - 4, -48, 10, 12, 3, '#b33a2c'); circ(sx + 1, -42, 3.5, '#d7dbe0');
  }
}
function drawGolem(e, t) {
  const L = ETYPES[e.t].look, wind = e.state === 'wind' || e.state === 'slamPrep' || e.state === 'shockPrep', hit = e.state === 'act' || e.state === 'rec';
  const sw = e.walking ? Math.sin(t * 7 + e.x * .05) * .35 : 0, arm = wind ? -2.2 : hit ? 1.2 : .25 + sw * .5;
  if (wind) ctx.translate(Math.sin(t * 50) * 1.2, 0);
  const rock = (x, y, rx, ry) => { ell(x, y, rx, ry, L.rock); ell(x - rx * .25, y + ry * .3, rx * .7, ry * .55, L.rockS); ell(x + rx * .2, y - ry * .35, rx * .5, ry * .35, L.rockH); };
  rock(-12 + sw * 6, -12, 11, 12); rock(12 - sw * 6, -12, 11, 12);
  ctx.save(); ctx.translate(-20, -62); ctx.rotate(-arm * .6 - .3); rock(0, 20, 11, 20); ctx.restore();
  rock(0, -52, 32, 34);
  for (let i = 0; i < 4; i++) rr(-18 + i * 10, -64 + (i % 2) * 18, 8, 3, 1, L.rockS);
  ell(6, -55, 6, 4, L.glow); circ(6, -55, 2, '#ffffff');
  rock(10, -94, 17, 14);
  rr(8, -98, 12, 5, 2, '#1a1418'); rr(12, -97, 6, 3, 1, wind || e.enraged ? '#ff5a3a' : L.glow);
  if (L.crown) for (let i = 0; i < 4; i++) poly(i % 2 ? '#ffb04a' : '#7fe0ff', [[-2 + i * 7, -104], [1 + i * 7, -120 - (i % 2) * 5], [5 + i * 7, -104]]);
  ctx.save(); ctx.translate(22, -64); ctx.rotate(arm); rock(0, 22, 13, 22); rock(0, 46, 16, 13); ctx.restore();
}
function drawBoar(e, t) {
  const ch = e.state === 'charge', prep = e.state === 'prep', gait = ch ? Math.sin(t * 30) * .9 : e.walking ? Math.sin(t * 12 + e.x * .1) * .5 : 0;
  if (prep) ctx.translate(Math.sin(t * 60) * 1.5, 0);
  ctx.rotate(ch ? .08 : prep ? .14 : 0);
  const fur = '#7a5232', sh = '#4e331d', hi = '#9c6e44', mane = '#3a2414';
  limb(-20, -16, -gait, 14, sh, 7); rr(-20 + Math.sin(-gait) * 14 - 3, -4, 7, 4, 1, '#1e140c');
  limb(12, -16, gait, 14, sh, 7); rr(12 + Math.sin(gait) * 14 - 3, -4, 7, 4, 1, '#1e140c');
  poly(sh, [[-34, -32], [-30, -18], [-42, -24]]);
  ell(-2, -30, 33, 19, fur); ell(-6, -24, 27, 11, sh); ell(4, -38, 22, 8, hi);
  for (let i = 0; i < 7; i++) { const bx = -26 + i * 8; poly(mane, [[bx, -42], [bx + 4, -54 - (i % 2) * 4], [bx + 9, -42]]); }
  limb(-14, -16, gait, 14, fur, 7); rr(-14 + Math.sin(gait) * 14 - 3, -4, 7, 4, 1, '#2a1c12');
  limb(20, -16, -gait, 14, fur, 7); rr(20 + Math.sin(-gait) * 14 - 3, -4, 7, 4, 1, '#2a1c12');
  circ(28, -29, 15, fur); ell(24, -24, 10, 8, sh);
  ell(42, -24, 8, 7, '#c48f78'); ell(43, -21, 6, 4, '#9c6a58'); rr(44, -26, 2, 3, 0, '#3a2010'); rr(44, -22, 2, 3, 0, '#3a2010');
  poly(sh, [[20, -40], [24, -54], [31, -40]]); poly('#c48f78', [[23, -42], [25, -50], [28, -42]]);
  rr(29, -36, 5, 4, 1, prep || ch ? '#ffe25a' : '#ffffff'); rr(31, -35, 2.5, 3, 0, '#1a0c05');
  poly('#2a1a10', [[26, -40], [36, -37], [35, -35], [26, -38]]);
  ctx.strokeStyle = C('#f4f0dc'); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(38, -18); ctx.quadraticCurveTo(50, -19, 48, -33); ctx.stroke();
}
// 적 상태 → 시트의 [줄, 칸]
function enemyFrame(e, t) {   // 줄이 없거나 칸이 모자라면 맞춰 줘요 (균열 몬스터는 원래 안 하던 동작도 해요)
  const f = enemyFrame0(e, t), Rw = SHEETS['e_' + e.t], row = Rw[f[0]] ? f[0] : 'idle';
  return [row, clamp(row === f[0] ? f[1] : 0, 0, Rw[row].length - 1)];
}
function enemyFrame0(e, t) {
  const d = ETYPES[e.t], Rw = SHEETS['e_' + e.t], st = e.st, slow = e.enraged ? .7 : 1;
  const L = (row, fps) => { if (!Rw[row]) row = 'idle'; return [row, Math.floor(t * fps + hash(e.yOff) * 7) % Rw[row].length]; };
  const S = (row, a, b, k) => [row, clamp(a + Math.floor(k * (b - a + 1)), a, b)];
  const w = d.ai === 'sling' || d.ai === 'mage' ? 2 : 1;          // 마지막 준비 칸
  if (e.dead) return ['hurt', e.z > 0 ? 2 : 3];
  switch (e.state) {
    case 'enter': case 'idle': return e.walking ? L('walk', 9) : L('idle', 6);
    case 'wind': if (!Rw.attack) return ['charge', 0]; return S('attack', 0, w, st / (d.wind * slow));
    case 'act': return ['attack', w + 1];
    case 'rec': { if (!Rw.attack) return L('idle', 6); const row = Rw[e.recRow] ? e.recRow : 'attack', n = Rw[row].length, a = { slam: 4, pound: 2, wave: 3 }[row] ?? w + 2; return S(row, Math.min(a, n - 1), n - 1, st / (d.rec * slow)); }
    case 'hurt': return S('hurt', 0, 1, st / Math.max(.1, e.stunT || .3));
    case 'air': return ['hurt', 2];
    case 'down': case 'dying': return ['hurt', 3];
    case 'getup': return S('hurt', 4, 5, st / .35);
    case 'slamPrep': return Rw.slam ? ['slam', 0] : ['attack', 0];   // 찍기 줄이 없는 보스(폭풍 거신)는 공격 줄로
    case 'leap': return Rw.slam ? S('slam', 1, 3, st / .75) : S('attack', 0, 3, st / .75);
    case 'shockPrep': return S(d.shockRow, 0, 1, st / (.6 * slow));
    case 'prep': if (Rw.soar && d.soar) return S('soar', 0, Rw.soar.length - 1, st / d.charge.prep);   // 그리폰: 하늘로 솟는 칸
      return !Rw.charge ? ['attack', 0] : Rw.charge.length > 4 ? S('charge', 0, 1, st / d.charge.prep) : ['charge', 0];
    case 'charge': if (Rw.dive && d.dive && st < .12) return ['dive', 3];   // 돌격 상어: 땅에서 튀어나오는 칸
      return !Rw.charge ? L('walk', 16) : Rw.charge.length > 4 ? ['charge', 2 + Math.floor(t * 12) % 4] : L('charge', 12);
    case 'roar': return S('roar', 0, Rw.roar.length - 1, st);
    case 'spinPrep': return S('attack', 0, 2, st / .6);
    case 'spin': return ['attack', 3 + Math.floor(t * 16) % 3];
    case 'rainPrep': return Rw.pound ? S('pound', 0, 1, st / .7) : Rw.slam ? ['slam', 0] : Rw.cast ? S('cast', 0, 2, st / .7) : ['attack', 0];
    case 'held': return ['hurt', 1];
    case 'blinkOut': return ['idle', 0];
    case 'blinkIn': return ['attack', 0];
    case 'rrush': return L('walk', 18);
    case 'rburrow': return Rw.burrow ? S('burrow', 0, 2, st / .3) : ['hurt', 3];   // 새 그림 줄이 오면 그걸 써요
    case 'rheal': return Rw.heal ? L('heal', 8) : ['attack', 1];
    case 'rparry': return Rw.parry ? L('parry', 6) : ['attack', 0];
    case 'rpounce': return Rw.pounce ? S('pounce', 0, Rw.pounce.length - 1, st / RB.pounceT) : Rw.charge ? ['charge', 2] : ['walk', 1];
    case 'rblast': return Rw.blast ? L('blast', 14) : L('walk', 20);
  }
  return ['idle', 0];
}
function drawEnemy(e, cam, t) {
  if (e.t === 'duel') { drawDuelFoe(e, cam, t); return; }   // 결투장 분신 (duel.js)
  if (e.diveT > 0 && !e.dead) {   // 숨은 돌격 상어: 그림이 있으면 'dive' 줄(웅크림 → 반쯤 잠김 → 지느러미만), 없으면 도형 지느러미 (water.js)
    const Rw = SHEETS['e_' + e.t], pr = ETYPES[e.t].charge.prep;
    if (Rw && Rw.dive && imgReady('e_' + e.t)) { const k = 1 - e.diveT / pr; drawHeroSprite('e_' + e.t, ['dive', k < .2 ? 0 : k < .4 ? 1 : 2], e.x - cam, e.y, e.face, 1, e.flash > 0, null, 0, 1); return; }
    drawFin(e, cam, t); return;
  }
  const r = ETYPES[e.t].r, amp = e.jit > 0 ? 2 + e.jit * 70 : 0, air = e.z > 0;
  if (e.soarH > 0 && !e.dead) drawSoarShadow(e, cam);   // 솟은 그리폰: 땅 그림자 (storm.js)
  const x = e.x - cam + (Math.random() - .5) * amp, y = e.y - e.z - (e.soarH > 0 ? e.soarH : 0) + (air ? (Math.random() - .5) * amp : 0);
  const ma = memAlpha(e); let alpha = ma; if (e.dead) alpha = clamp(1 - (e.deadT - .7) / .7, 0, 1); if (e.state === 'getup' && Math.floor(t * 20) % 2) alpha *= .6;
  if (e.state === 'blinkOut' || e.state === 'rblink') alpha *= clamp(1 - e.st / (e.state === 'rblink' ? .5 : .35), 0, 1); else if (e.state === 'blinkIn') alpha *= clamp(e.st / .28, 0, 1); if (e.state === 'rburrow') alpha *= clamp(1 - e.st / .3, 0, 1); // 그림자 베기: 사라졌다 나타남
  if (e.enraged && !e.dead) { ctx.save(); ctx.translate(x, y); ctx.scale(r, r); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(0, -50, 5, 0, -50, 70); g.addColorStop(0, `rgba(255,60,30,${.35 + .2 * Math.sin(t * 8)})`); g.addColorStop(1, 'rgba(255,40,20,0)'); ctx.fillStyle = g; ctx.fillRect(-80, -130, 160, 160); ctx.restore(); }
  if (e.elite && !e.dead) {   // 정예: 발밑 고리 + 특성 색 기운
    const c = afOf(e.elite[0]).c, c2 = afOf(e.elite[e.elite.length - 1]).c, pul = .5 + .5 * Math.sin(t * 5 + e.x * .01);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y - 44 * r, 6, x, y - 44 * r, 78 * r); g.addColorStop(0, c + '55'); g.addColorStop(1, c + '00');
    ctx.fillStyle = g; ctx.fillRect(x - 80 * r, y - 124 * r, 160 * r, 150 * r);
    ctx.globalAlpha = .55 + .4 * pul; ctx.strokeStyle = c2; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y + 2, 34 * r, 9 * r, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  const rd = ETYPES[e.t].rift; if (rd && !e.dead) riftAura(e, x, y, r, t);   // 균열 아우라 (riftfx.js)
  const tl = (e.tellT > 0 || e.state === 'rblast') && Math.floor(t * (e.state === 'rblast' ? 18 : 12)) % 2 === 0;   // 균열 두뇌: 공격 전 번쩍임
  if (e.t === 'king') { drawKing(e, x, y, t, alpha); return; }   // 공허의 왕 (void.js)
  MEM_IM = G.void && !isBoss(e) ? voidShade('e_' + e.t) : memShade('e_' + e.t);
  if (SHEETS['e_' + e.t] && imgReady('e_' + e.t)) drawHeroSprite('e_' + e.t, enemyFrame(e, t), x, y, e.face, alpha * (e.fake ? .92 : 1), e.flash > 0 || tl, null, 0, rd && !ESHEETS[e.t] ? RIFT_K : 1);
  else sprite(e.t, x, y, alpha, () => {
    ctx.scale(e.face * r, r);
    const lying = (e.state === 'down' || e.state === 'getup' && e.st < .15 || (e.dead && e.z <= 0));
    const dr = ETYPES[e.t].draw;
    if (lying && dr === 'boar') { ctx.translate(0, -52); ctx.scale(1, -1); }
    else if (lying) { ctx.translate(-4, -8); ctx.rotate(-Math.PI / 2); }
    else if (e.state === 'air' || (e.dead && e.z > 0)) ctx.rotate(-Math.min(1.3, .4 + e.z / 260));
    FLASH = e.flash > 0;
    if (dr === 'boar') drawBoar(e, t); else if (dr === 'golem') drawGolem(e, t); else drawGoblin(e, t);
  });
  MEM_IM = null; if (ma < .5) return;
  if (e.state === 'charge' && !e.dead) { ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { const yy = y - (30 - i * 10) * r; ctx.beginPath(); ctx.moveTo(x - e.face * (40 + i * 6) * r, yy); ctx.lineTo(x - e.face * (75 + i * 10) * r, yy); ctx.stroke(); } }
  if (!e.dead && !isBoss(e) && e.elite) {   // 정예 체력 막대: 늘 보이고 금테
    rr(x - 34, y - 100 * r, 68, 9, 2, '#ffd84a'); rr(x - 33, y - 99 * r, 66, 7, 1, 'rgba(0,0,0,.8)'); rr(x - 32, y - 98 * r, 64 * clamp(e.hp / e.maxHp, 0, 1), 5, 0, e.raged ? '#ff8a3a' : '#e04848');
  } else if (!e.dead && !isBoss(e) && e.hp < e.maxHp) {
    rr(x - 22, y - 98 * r, 44, 6, 1, 'rgba(0,0,0,.65)'); rr(x - 21, y - 97 * r, 42 * clamp(e.hp / e.maxHp, 0, 1), 4, 0, '#e04848');
  }
}
// 아직 못 깬 방은 어두워요: 주인공 둘레만 밝고, 방을 깨면 서서히 환해져요 (난이도가 높을수록 더 어둡게)
function drawDark(cam, dt) {
  if (G && G.mem) { memDark(cam, dt); return; }
  if (!G || (DUNGEON.special && !G.tower)) return;
  const want = G.room.cleared || G.room.boss ? 0 : towerRule('dark') ? .88 : G.tower ? .5 : [.5, .6, .7, .78][diffIdx()];
  G.dark = (G.dark ?? want) + (want - (G.dark ?? want)) * Math.min(1, dt * (want > (G.dark ?? 0) ? 6 : 1.5));
  if (G.dark < .01) return;
  const p = G.p, x = p.x - cam, y = p.y - p.z - 50, g = ctx.createRadialGradient(x, y, 90, x, y, 520);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.45, `rgba(0,0,0,${G.dark * .55})`); g.addColorStop(1, `rgba(0,0,0,${G.dark})`);
  ctx.fillStyle = g; ctx.fillRect(-OX, 0, W + 2 * OX, 470);
}
/* 글자는 도트 화면 위, 선명한 해상도에서 */
// 큰 공격 예고: 머리 위 '!' (각성 효과 위에도 etefx.js가 한 번 더 그려요)
const bangOn = e => (isBoss(e) && ['wind', 'slamPrep', 'shockPrep', 'spinPrep', 'rainPrep', 'blinkIn'].includes(e.state)) || e.state === 'prep';
function drawBang(x, y, r) {
  ctx.font = `bold 34px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffdf4a'; ctx.strokeStyle = '#3a0d05'; ctx.lineWidth = 6;
  ctx.strokeText('!', x, y - 118 * r); ctx.fillText('!', x, y - 118 * r);
}
function drawWorldUI(cam, t) {
  const p = G.p;
  for (const e of G.enemies) if (e.elite && !e.dead) {   // 정예 이름표
    const r = ETYPES[e.t].r, x = e.x - cam, y = e.y - e.z - 106 * r;
    ctx.textAlign = 'center'; ctx.font = `bold 13px ${FONT}`; const s = `정예 ${G.void ? '???' : ETYPES[e.t].name || ''}`;   // 균열 특성도 afOf로
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(s, x, y); ctx.fillStyle = '#ffd84a'; ctx.fillText(s, x, y);
    ctx.font = `bold 11px ${FONT}`; const a = e.elite.map(k => afOf(k).n).join(' · ');
    ctx.strokeText(a, x, y - 15); ctx.fillStyle = afOf(e.elite[0]).c; ctx.fillText(a, x, y - 15);
  }
  riftSignals(cam, t);   // 균열: 말풍선 · 머리 표시 · 선 · 틈 · 폭주 (riftfx.js)
  for (const it of G.items) if (it.k === 'box' && it.z <= 0 && it.t > .3) {
    const B = BOX[it.b.k]; ctx.font = `bold 13px ${FONT}`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.8)';
    ctx.strokeText(B.n, it.x - cam, it.y - 38); ctx.fillStyle = B.col; ctx.fillText(B.n, it.x - cam, it.y - 38);
  }
  if (jobIs('xbow') && G.p.state !== 'dead') { // 석궁사 탄창: 머리 위 8칸 · 장전 중엔 차오르는 막대
    const p = G.p, x0 = p.x - cam - 31, y0 = p.y - p.z - 128;
    if (p.reloadT > 0) { rr(x0, y0, 62, 6, 3, 'rgba(0,0,0,.55)'); rr(x0, y0, 62 * (1 - p.reloadT / (p.ammo > 0 ? .6 : XB_RELOAD)), 6, 3, '#e0c070'); }
    else for (let i = 0; i < XB_AMMO; i++) rr(x0 + i * 8, y0, 6, 8, 2, i < p.ammo ? (i < p.powerAmmo ? '#ffd84a' : '#f4e6c0') : 'rgba(0,0,0,.45)');
  }
  for (const e of G.enemies) {
    if (e.dead) continue;
    const r = ETYPES[e.t].r, x = e.x - cam, y = e.y - e.z;
    if (e.markT > 0) { // 특성 표식: 머리 위 분홍 과녁
      const a = Math.min(1, e.markT * 2), yy = y - 108 * r, s = 7 + Math.sin(t * 8) * 1.2; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#ff8ab0'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x, yy - s); ctx.lineTo(x + s, yy); ctx.lineTo(x, yy + s); ctx.lineTo(x - s, yy); ctx.closePath(); ctx.stroke(); circ(x, yy, 2.5, '#ffd0e0'); ctx.restore();
    }
    if (e.poisN > 0) for (let i = 0; i < e.poisN; i++) { // 독: 머리 위 초록 방울 (중첩 수만큼)
      const bx = x + (i - (e.poisN - 1) / 2) * 11, by = y - 96 * r - Math.abs(Math.sin(t * 5 + i)) * 5;
      if (EFXS.e_sk_poison && imgReady('efx')) drawFx('e_sk_poison', Math.floor(t * 6 + i * 1.7) % 4, bx, by - 4); else { circ(bx, by, 4, '#5fcf4a'); circ(bx - 1, by - 1, 1.5, '#d8ffc0'); }
    }
    if (e.slowT > 0 && !e.dead) { // 느려짐 (서리 · 한기): 발밑 얼음 고리
      ctx.save(); ctx.globalAlpha = Math.min(1, e.slowT * 2) * .7; ctx.strokeStyle = '#bfefff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, e.y, 30 * r, 9 * r, 0, 0, 7); ctx.stroke(); ctx.restore();
    }
    if (e.burnT > 0 && !e.dead) { // 화상 (업화): 머리 위 작은 불꽃
      const by = y - 104 * r - (e.poisN > 0 ? 14 : 0), f = 1 + .15 * Math.sin(t * 14); ctx.save(); ctx.globalAlpha = Math.min(1, e.burnT * 2);
      ctx.fillStyle = '#ff6a2a'; ctx.beginPath(); ctx.moveTo(x, by - 10 * f); ctx.quadraticCurveTo(x + 6, by - 2, x, by + 4); ctx.quadraticCurveTo(x - 6, by - 2, x, by - 10 * f); ctx.fill();
      ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.arc(x, by + 1, 2.4, 0, 7); ctx.fill(); ctx.restore();
    }
    if (bangOn(e)) drawBang(x, y, r);
    if ((e.dazed > 0 || e.brokenT > 0) && pxReady('stun')) pxDraw('stun', 0, pxFrame('stun', t), x, y, SC * .8 / r); // 머리 위로 도는 별과 새
    else if (e.dazed > 0) for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; ctx.font = `bold 14px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe14a'; ctx.fillText('★', x + Math.cos(a) * 18 * r, y - 84 * r + Math.sin(a) * 5); }
  }
  if (slowMo && p.state === 'move') { const x = p.x - cam, y = p.y - p.z; ctx.font = `bold 15px ${FONT}`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.75)'; const nm = MOVES[p.move].label || MOVES[p.move].name; ctx.strokeText(nm, x, y - 108); ctx.fillStyle = '#ffe9c4'; ctx.fillText(nm, x, y - 108); }
  eteLive(t); drawAwk(cam, t); eteWarn(cam, t);
  if (G.jdFlash > 0) {
    const g = ctx.createRadialGradient(W / 2, 240, 160, W / 2, 240, 560); g.addColorStop(0, 'rgba(120,220,255,0)'); g.addColorStop(1, `rgba(120,220,255,${G.jdFlash * .7})`);
    ctx.fillStyle = g; ctx.fillRect(-OX, 0, W + 2 * OX, 470);
  }
  ctx.textAlign = 'center';
  for (const n of G.nums) {
    const a = n.t < .6 ? 1 : 1 - (n.t - .6) / .3, pop = n.t < .08 ? 1.4 - n.t * 5 : 1;
    ctx.globalAlpha = clamp(a, 0, 1); ctx.font = `bold ${Math.round((n.big ? 28 : n.small ? 16 : 21) * pop)}px ${FONT}`;
    ctx.lineWidth = n.crit ? 7 : 5; ctx.strokeStyle = n.crit ? '#4a0800' : '#1a0c05'; const y = n.wy - n.t * 55;
    if (n.crit && n.t < .5) { ctx.save(); ctx.font = `bold 14px ${FONT}`; ctx.lineWidth = 4; ctx.strokeText('치명타', n.wx - cam, y - 32 * pop); ctx.fillStyle = '#ffd0a0'; ctx.fillText('치명타', n.wx - cam, y - 32 * pop); ctx.restore(); }
    ctx.strokeText(n.v, n.wx - cam, y); ctx.fillStyle = n.c; ctx.fillText(n.v, n.wx - cam, y);
  }
  ctx.globalAlpha = 1;
}
function awkLine(f, k, cam, col) {
  const x = f.x - cam, len = W * (f.fin ? 1.2 : .9);
  ctx.save(); ctx.translate(x, f.y); ctx.rotate(f.a); ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 1 - k; ctx.fillStyle = col; ctx.fillRect(-len / 2, -f.w * (1 - k) * 1.6, len, f.w * (1 - k) * 3.2);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-len / 2, -f.w * (1 - k) * .5, len, f.w * (1 - k)); ctx.restore();
}
function drawAwk(cam, t) {
  const A = G.awk;
  if (A && A.d.sty === 'frenzy' && A.t > AWK_CUT && A.t < AWK_END - .2) { ctx.save(); ctx.globalAlpha = .12 + .1 * Math.sin(A.t * 30); ctx.fillStyle = '#ff2020'; ctx.fillRect(-OX, 0, W + 2 * OX, 470); ctx.restore(); }   // 광도객: 붉게 고동
  for (const f of G.awkFx) {
    if (f.k) { if (!(f.top && A)) awkFxDraw(f, cam); continue; }
    awkLine(f, f.t / f.dur, cam, A ? A.d.col : '#fff');
  }
  if (liveOn()) lfAwk(cam);
  if (!A) return;
  const d = A.d, at = A.t;
  // 어둡게: 컷인 동안 짙게, 무진은 일섬 전까지 깜깜하게
  const dark = at < AWK_CUT ? Math.min(.6, at * 3) : CH.id === 'mujin' && at < d.hits[0] ? .82 : Math.max(0, .45 - (at - AWK_CUT) * .5);
  if (dark > 0) { ctx.fillStyle = `rgba(4,2,10,${dark})`; ctx.fillRect(-OX, 0, W + 2 * OX, 470); }
  for (const f of G.awkFx) if (f.top) awkFxDraw(f, cam);   // 어둠 위에 보이는 효과 (기 모임 · 빛기둥)
  if (CH.id === 'mujin' && at >= d.hits[0] && at < d.hits[0] + .12) { ctx.fillStyle = `rgba(255,255,255,${1 - (at - d.hits[0]) / .12})`; ctx.fillRect(-OX, 0, W + 2 * OX, 470); }
  if (at < AWK_CUT + .15) {
    // 컷인: 비스듬한 띠 위에 캐릭터를 크게, 이름을 크게
    const k = Math.min(1, at / .18), out = Math.max(0, (at - AWK_CUT + .05) / .2), cy = 230, bh = 150;
    ctx.save(); ctx.globalAlpha = 1 - out;
    ctx.translate((1 - k) * -W + out * W, 0);
    ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.beginPath(); ctx.moveTo(0, cy - bh / 2 - 10); ctx.lineTo(W, cy - bh / 2 - 40); ctx.lineTo(W, cy + bh / 2 - 20); ctx.lineTo(0, cy + bh / 2 + 10); ctx.fill();
    const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, d.col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, cy - bh / 2); ctx.lineTo(W, cy - bh / 2 - 30); ctx.lineTo(W, cy + bh / 2 - 30); ctx.lineTo(0, cy + bh / 2); ctx.fill();
    for (let i = 0; i < 9; i++) { const yy = cy - 60 + ((i * 37 + at * 900) % 130); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(((i * 211 + at * 2400) % (W + 300)) - 300, yy, 220, 2); }
    const jc = IMGS['cut_' + CH.id + '_' + curJob()], cut = jc && jc.complete && jc.naturalWidth ? jc : IMGS['cut_' + CH.id];
    if (cut && cut.complete && cut.naturalWidth) { const s = 300 / cut.naturalHeight; ctx.imageSmoothingEnabled = false; ctx.drawImage(dyeCut(cut === jc ? CH.id + '_' + curJob() : CH.id, dyeOf(slot())) || cut, Math.max(0, 140 - cut.naturalWidth * s / 2), cy + bh / 2 + 6 - 300, cut.naturalWidth * s, 300); }
    else if (imgReady(CH.id)) {
      const fr = SHEETS[CH.id].idle[0], s2 = 4.2, dc = dyeCell(CH.id, 'idle', 0, dyeOf(slot())); ctx.imageSmoothingEnabled = false;
      ctx.drawImage(dc || IMGS[CH.id], dc ? 0 : fr[0], dc ? 0 : fr[1], fr[2], fr[3], 170 - fr[4] * s2, cy + bh / 2 + 4 - fr[5] * s2, fr[2] * s2, fr[3] * s2);
    }
    ctx.textAlign = 'left'; ctx.font = `bold 22px ${FONT}`; ctx.lineWidth = 5; ctx.strokeStyle = '#120612';
    ctx.strokeText('각성', 380, cy - 26); ctx.fillStyle = d.col2; ctx.fillText('각성', 380, cy - 26);
    ctx.font = `bold 64px ${FONT}`; ctx.lineWidth = 9; ctx.strokeText(d.name, 380, cy + 40); ctx.fillStyle = '#ffffff'; ctx.fillText(d.name, 380, cy + 40);
    ctx.restore();
  }
}
/* ───────── 그리기: 떨어진 아이템 (문은 door.js) ───────── */
function drawItem(it, cam, t) {
  const x = it.x - cam, y = it.y - it.z - (it.z <= 0 ? 4 + Math.sin(t * 5 + it.x) * 2 : 4);
  if (it.k === 'box') {
    // 상자 종류 색 빛기둥 + 상자 (등급은 비밀이라 색으로 알려 주지 않아요)
    const B = BOX[it.b.k], gx = it.x - cam, gy = it.y - it.z, hgt = it.b.k === 'mob' ? 70 : 130;
    if (it.z <= 0) {
      const g = ctx.createLinearGradient(0, gy - hgt, 0, gy); g.addColorStop(0, B.col + '00'); g.addColorStop(1, B.col + 'aa');
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .5 + .15 * Math.sin(t * 4 + it.x); ctx.fillStyle = g; ctx.fillRect(gx - 11, gy - hgt, 22, hgt); ell(gx, gy, 20, 6, B.col); ctx.restore();
    }
    boxIcon(it.b.k, gx, y + 2, 1.5); return;
  }
  if (it.k === 'gold') {
    const sq = Math.abs(Math.cos(t * 6 + it.x));
    ctx.fillStyle = '#b8860b'; ctx.beginPath(); ctx.ellipse(x, y, 7 * sq + 1.5, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.ellipse(x, y, 5.5 * sq + 1, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    rr(x - 6, y - 8, 12, 13, 4, '#d8302a'); rr(x - 3, y - 13, 6, 6, 1, '#d9c9a8'); rr(x - 4, y - 15, 8, 3, 1, '#7a4f2a');
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(x - 3, y - 6, 2, 6);
  }
}
function drawMinimap() {
  if (G.duel) return;
  if (G.tower) {   // 탑: 지도 대신 층 · 최고 기록 · 이번에 얻은 정수
    const T = G.tower, R = TRULES[T.rule], x = W - 196, y = 48;
    rr(x, y, 184, R ? 66 : 48, 8, 'rgba(3,10,8,.72)'); ctx.textAlign = 'left'; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#c89cff'; ctx.fillText(`${T.f}층  ·  최고 ${Math.max(slot().tower || 0, 0)}층`, x + 10, y + 20);
    ctx.fillStyle = '#9fe8ff'; ctx.fillText(`이번 정수 +${T.ess}`, x + 10, y + 38);
    if (R) { ctx.fillStyle = R.c; ctx.font = `bold 12px ${FONT}`; ctx.fillText(`${R.n} — ${R.d}`, x + 10, y + 57); }
    return;
  }
  // 안개: 들어간 방과 그 옆 방(「?」)만 보이고, 보스방은 들어가기 전엔 몰라요
  const fog = !DUNGEON.special, seen = r => !fog || r.visited, near = r => seen(r) || Object.values(doorsOf(r)).some(o => o && o.visited);
  const cw = 20, ch = 14, gp = 6, cols = fog ? MAP_W : 1 + Math.max(...G.rooms.map(r => r.gx)), rows = fog ? MAP_H : 1 + Math.max(...G.rooms.map(r => r.gy));
  const w = cols * cw + (cols - 1) * gp, h = rows * ch + (rows - 1) * gp, x0 = W - 18 - w, y0 = 18;
  rr(x0 - 10, y0 - 10, w + 20, h + 20, 8, 'rgba(3,10,8,.72)');
  ctx.strokeStyle = '#4f7d6c'; ctx.lineWidth = 3;
  for (const r of G.rooms) { const d = doorsOf(r), cx = x0 + r.gx * (cw + gp) + cw / 2, cy = y0 + r.gy * (ch + gp) + ch / 2;
    if (d.R && !(seen(r) || seen(d.R))) d.R = null; if (d.D && !(seen(r) || seen(d.D))) d.D = null;
    if (d.R) { ctx.beginPath(); ctx.moveTo(cx + cw / 2, cy); ctx.lineTo(cx + cw / 2 + gp, cy); ctx.stroke(); }
    if (d.D) { ctx.beginPath(); ctx.moveTo(cx, cy + ch / 2); ctx.lineTo(cx, cy + ch / 2 + gp); ctx.stroke(); } }
  const blink = .55 + .45 * Math.sin(performance.now() / 160);
  for (const r of G.rooms) {
    const x = x0 + r.gx * (cw + gp), y = y0 + r.gy * (ch + gp), cur = r === G.room;
    if (!near(r)) continue;
    if (!seen(r)) { rr(x, y, cw, ch, 3, '#0c1613'); ctx.strokeStyle = 'rgba(120,160,140,.35)'; ctx.lineWidth = 1; ctx.strokeRect(x + .5, y + .5, cw - 1, ch - 1); ctx.textAlign = 'center'; ctx.font = `bold 10px ${FONT}`; ctx.fillStyle = '#5f7d72'; ctx.fillText('?', x + cw / 2, y + ch / 2 + 4); continue; }
    rr(x, y, cw, ch, 3, cur ? `rgba(255,154,60,${blink})` : r.cleared ? '#3f6b5c' : r.visited ? '#2c4a40' : '#182823');
    if (r.boss) { ctx.strokeStyle = '#ff4a32'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, cw - 2, ch - 2); circ(x + cw / 2, y + ch / 2, 3.5, '#ffdfd6'); }
  }
}
function drawArrow(len, big) {
  ctx.fillStyle = '#5a3a20'; ctx.fillRect(-len, -1.5, len, 3);
  ctx.fillStyle = '#c0c6cf'; ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(10, 0); ctx.lineTo(0, 5); ctx.fill();
  ctx.fillStyle = '#b8323f'; ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(-len - 8, -6); ctx.lineTo(-len + 6, -1); ctx.lineTo(-len + 6, 1); ctx.lineTo(-len - 8, 6); ctx.fill();
  if (big) { ctx.fillStyle = 'rgba(255,240,170,.9)'; ctx.fillRect(-len - 30, -1, 30, 2); }
}
// 소환물: 검(빛나는 작은 칼날) · 분신(반투명 그림자) · 매(작은 새)
// 연막: 회색 연기 덩어리 (끝날 때 옅어짐)
function drawSmoke(q, cam, t) {
  const a = Math.min(1, q.t * 4, (q.dur - q.t) * 2) * .55;
  if (EFXS.e_sk_smoke && imgReady('efx')) {   // 연막 그림: 두 겹으로 천천히 뭉게뭉게
    const k = 2 * q.rx * SC / 160 * 1.15, x = q.x - cam, f = Math.floor(t * 5 + q.seed);
    drawFx('e_sk_smoke', (f + 2) % 4, x - q.rx * .25, q.y - q.ry * .3, { sx: k * .8, alpha: Math.min(.8, a * 1.3) });
    drawFx('e_sk_smoke', f % 4, x, q.y + q.ry * .4, { sx: k, alpha: Math.min(.9, a * 1.6) });
    return;
  }
  ctx.save();
  for (let i = 0; i < 14; i++) {
    const k = (q.seed + i * 2.39) % 6.283, rr = .35 + (i % 5) * .13, x = q.x - cam + Math.cos(k + t * .4) * q.rx * rr, y = q.y + Math.sin(k + t * .3) * q.ry * rr - 30 - (i % 3) * 18;
    ctx.globalAlpha = a * (.6 + (i % 3) * .15); circ(x, y, 26 + (i % 4) * 8, i % 2 ? '#8a8a98' : '#a6a6b4');
  }
  ctx.restore();
}
const drawStuck = (s, cam) => drawFx('serin_fall', s.t < .08 ? 1 : s.t < .2 ? 2 : 3, s.x - cam, s.y, { face: s.f, alpha: s.t > .7 ? (1 - s.t) / .3 : 1, sx: s.big ? 2.4 : 1 });
// 덫 볼트: 땅에 박힌 볼트 · 깜빡이는 불빛
function drawTrap(q, cam, t) {
  const x = q.x - cam, on = q.t > .3, bl = on && Math.floor(t * (q.t > 6 ? 12 : 4)) % 2;
  ctx.save(); ctx.translate(x, q.y);
  const tk = q.m && q.m.icon;
  if ((tk === 'btrap' || tk === 'bomb') && EFXS.e_sk_traps && imgReady('efx')) { ell(0, 0, 16, 5, 'rgba(0,0,0,.3)'); drawFx('e_sk_traps', tk === 'btrap' ? (q.done ? 1 : 0) : (bl ? 3 : 2), 0, 2, { sx: 1.3 }); }
  else if (EFXS.e_xtrap && imgReady('efx')) { ell(0, 0, 16, 5, 'rgba(0,0,0,.3)'); drawFx('e_xtrap', bl ? 1 : 0, 0, 3, { sx: 1.3 }); if (bl) circ(5, -5, 3, 'rgba(255,110,60,.6)'); }
  else { ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-10, -2); ctx.lineTo(8, -16); ctx.stroke(); ell(0, 0, 12, 4, 'rgba(0,0,0,.35)'); circ(0, -4, 4, bl ? '#ff5a3a' : '#7a2a1a'); }
  if (on) { ctx.strokeStyle = `rgba(255,120,80,${bl ? .5 : .2})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(0, 0, q.o.rx * .6, q.o.ry, 0, 0, 7); ctx.stroke(); }
  ctx.restore();
}
function drawSummon(q, cam, t) {
  const x = q.x - cam, y = q.y - q.z, k = q.t < .15 ? q.t / .15 : q.t > q.dur ? Math.max(0, 1 - (q.t - q.dur) / .2) : 1;
  if (q.kind === 'clone') {   // 그림자 분신: 지금 주인공 모습을 반투명 보라로
    if (EFXS.e_sk_shadow && imgReady('efx')) {   // 나타날 때 · 사라질 때 보라 연기
      const pf = q.t < .36 ? Math.floor(q.t / .12) : q.t > q.dur ? Math.floor((q.t - q.dur) / .07) : -1;
      if (pf >= 0 && pf < 3) drawFx('e_sk_shadow', pf, x, q.y, { alpha: .9 });
    }
    if (!imgReady(CH.id)) return; const f = jobFrame(heroFrame(G.p, 0));
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawHeroSprite(CH.id, f, x, q.y, q.face * (f[2] || 1), .45 * k, false, null, 0, 1, dyeOf(slot())); ctx.restore(); return;
  }
  ctx.save(); ctx.globalAlpha = k; ctx.translate(x, y);
  ell(0, q.z, 10, 3, 'rgba(0,0,0,.25)');
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 22); g.addColorStop(0, q.col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.globalAlpha = .45 * k; ctx.fillRect(-22, -22, 44, 44); ctx.globalAlpha = k;
  ctx.globalCompositeOperation = 'source-over';
  if (q.kind === 'hawk' && EFXS.e_sk_hawk && imgReady('efx')) drawFx('e_sk_hawk', Math.floor(t * 10 + q.i * 2) % 4, 0, 0, { face: q.face });
  else if (q.kind === 'hawk') {
    const fl = Math.sin(t * 22 + q.i) * 6; ctx.scale(q.face, 1); ctx.fillStyle = q.col;
    ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-8, -3); ctx.lineTo(-12, 0); ctx.lineTo(-8, 3); ctx.fill();
    ctx.beginPath(); ctx.moveTo(2, -1); ctx.lineTo(-6, -10 - fl); ctx.lineTo(-4, -1); ctx.fill(); ctx.beginPath(); ctx.moveTo(2, 1); ctx.lineTo(-6, 8 + fl * .5); ctx.lineTo(-4, 1); ctx.fill();
  } else {   // 검 (분신도 2단계 그림 전까지 같은 칼날로)
    const ang = q.tgt ? Math.atan2(q.tgt.y - q.tgt.z - 40 - y, q.tgt.x - cam - x) : Math.PI / 2 + Math.sin(t * 3 + q.i) * .25;
    ctx.rotate(ang);
    if (EFXS.e_sk_sword && imgReady('efx')) drawFx('e_sk_sword', Math.floor(t * 6 + q.i) % 4, 0, 0);
    else { ctx.fillStyle = '#e8f6ff'; ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-4, -3.5); ctx.lineTo(-4, 3.5); ctx.fill();
    ctx.fillStyle = q.col; ctx.fillRect(-8, -5, 4, 10); ctx.fillRect(-14, -1.5, 6, 3); }
  }
  ctx.restore();
}
// 검의 결계 같은 영역: 바닥 고리 위를 칼날이 빙빙 돌아요
function drawBladeZone(q, cam, t) {
  const x = q.x - cam, k = q.t < .15 ? q.t / .15 : q.t > q.dur ? Math.max(0, 1 - (q.t - q.dur) / .25) : 1, col = q.col || '#9fe8ff';
  ctx.save(); ctx.globalAlpha = .5 * k; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, q.y, q.rx, q.ry, 0, 0, 7); ctx.stroke();
  ctx.globalAlpha = .18 * k; ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, q.y, q.rx, q.ry, 0, 0, 7); ctx.fill();
  if (EFXS.e_sk_blades && imgReady('efx')) { ctx.restore(); drawFx('e_sk_blades', Math.floor(t * 14) % 4, x, q.y - 30, { sx: 2 * q.rx * SC / 150, sy: 2 * q.ry * SC / 74 * 1.2, alpha: k }); return; }
  for (let i = 0; i < 6; i++) {
    const a = t * 7 + i * 1.047, bx = x + Math.cos(a) * q.rx * .9, by = q.y + Math.sin(a) * q.ry * .9 - 34;
    ctx.globalAlpha = k * (Math.sin(a) > 0 ? 1 : .55); ctx.save(); ctx.translate(bx, by); ctx.rotate(a + 1.57);
    ctx.fillStyle = '#eef8ff'; ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(3, 6); ctx.lineTo(-3, 6); ctx.fill(); ctx.fillStyle = col; ctx.fillRect(-4, 6, 8, 3); ctx.restore();
  }
  ctx.restore();
}
// 풍검사 회오리: 하늘빛 바람 줄기가 돌며 솟는다
function drawTwister(q, cam, t) {
  if (skTwist(q, cam)) return;   // 회오리 · 불 회오리 (skillfx.js)
  if (q.look === 'blades') return drawBladeZone(q, cam, t);
  if (q.look === 'fire') return drawFire(q, cam, t);
  if (q.look === 'saw') return drawSaw(q, cam, t);
  if (q.look === 'gravity') return drawGravity(q, cam, t);
  if (q.look === 'titan') return drawTitan(q, cam);
  const x = q.x - cam, k = q.t < .15 ? q.t / .15 : q.t > q.dur ? Math.max(0, 1 - (q.t - q.dur) / .25) : 1, H = 170 * k;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, q.y - 60, 6, x, q.y - 60, q.rx * 1.6); g.addColorStop(0, `rgba(160,225,255,${.35 * k})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - q.rx * 2, q.y - H - 20, q.rx * 4, H + 40);
  for (let i = 0; i < 7; i++) {
    const yy = q.y - i * H / 7, w = q.rx * (.45 + i * .1), ph = t * 14 + i * 1.3;
    if (q.col) { ctx.strokeStyle = i % 2 ? '#ffffff' : q.col; ctx.globalAlpha = .75 * k; } else ctx.strokeStyle = `rgba(${i % 2 ? '200,240,255' : '127,216,255'},${.75 * k})`; ctx.lineWidth = 3 - i * .2;
    ctx.beginPath(); ctx.ellipse(x + Math.sin(ph) * 6, yy, w, w * .28, 0, ph % 6.28, ph % 6.28 + 4.2); ctx.stroke();
  }
  ctx.restore();
}
function drawProj(q, cam, t) {
  if (q.delay > 0) return;
  const x = q.x - cam, y = q.y - q.z;
  if (q.own === 'p') {
    const f = Math.sign(q.vx) || 1;
    if (q.kind === 'hawk') { drawFx('e_sk_hawk', Math.floor(t * 14) % 4, x, y, { face: f, sx: q.sc, sy: q.sc }); return; }   // 천공의 매
    ctx.save(); ctx.translate(x, y);
    ctx.restore();
    if (q.kind === 'gshock') { // 광검사 충격파: 땅을 가르며 기어가는 주황빛 파동
      const sc = q.sc || 1; ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(x, q.y - 10, 4, x, q.y - 10, 56 * sc); g.addColorStop(0, 'rgba(255,170,80,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - 60 * sc, q.y - 70 * sc, 120 * sc, 90 * sc); ctx.restore();
      if (imgReady('efx')) drawFx('e_shock', Math.floor(t * 14) % 4, x, q.y + 4, { face: f, sx: 1.6 * sc, sy: 1.6 * sc });
      return;
    }
    if (q.kind === 'xwave' && skXWave(q, cam)) return;   // skillfx.js
    if (q.kind === 'swave' || q.kind === 'xwave') {
      const sc = q.sc || 1, sp = Math.abs(q.vx) || 1;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(x, y, 4, x, y, 60 * sc); g.addColorStop(0, q.kind === 'xwave' ? 'rgba(200,150,255,.45)' : 'rgba(150,220,255,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 70 * sc, y - 70 * sc, 140 * sc, 140 * sc); ctx.restore();
      if (q.kind === 'xwave') { // X자 검기: 두 칼선이 엇갈린 채 날아가고 뒤로 잔상이 남는다
        const pulse = 1 + Math.sin(t * 40) * .05;
        for (let i = 3; i >= 0; i--) {
          const xx = x - f * i * 26 * sc, al = i ? .4 - i * .1 : 1, s = sc * pulse * (1 - i * .08);
          ctx.save(); ctx.translate(xx, y); ctx.scale(f * s, s); ctx.globalAlpha = al;
          if (i) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = MJ.dark; bladePath(-44, 0, 60, -.95, .95, 12); ctx.fill(); ctx.restore(); continue; }
          for (const sg of [1, -1]) { ctx.save(); ctx.rotate(sg * .78); ctx.scale(1, 1.1); ctx.translate(-52, 0); drawBlade(0, 0, 56, -1.0, 1.0, .45, 11, 1); ctx.restore(); } // 두 칼선의 가운데가 겹쳐 X가 된다
          ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill();
          ctx.restore();
        }
        return;
      }
      for (let i = 3; i >= 0; i--) drawFx('aren_slash', 1, x - f * i * sp * .022, y, { face: f, sx: sc * .62, sy: sc * (1.05 - i * .08), add: i > 0, alpha: i ? .45 - i * .1 : 1 });
      return;
    }
    if (q.kind === 'star' && EFXS.e_sk_star && imgReady('efx')) { drawFx('e_sk_star', Math.floor(t * 20) % 2, x, y, { rot: t * 12, sx: (q.back ? 1.7 : 1) * (q.sc || 1) }); return; }
    if (q.kind === 'star') {   // 표창: 빙글빙글 도는 네 갈래 칼날
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * 24); ctx.fillStyle = '#d8dee8'; ctx.strokeStyle = '#5a5f6e'; ctx.lineWidth = 1;
      ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 3 : 10, a = i * Math.PI / 4; i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(r, 0); } ctx.closePath(); ctx.fill(); ctx.stroke();
      circ(0, 0, 1.8, '#3a3f4e'); ctx.restore(); return;
    }
    if (q.kind === 'vine') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 2, x, y, 26); g.addColorStop(0, 'rgba(140,240,110,.7)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - 30, y - 30, 60, 60); ctx.restore();
      ctx.save(); ctx.translate(x, y); ctx.scale(f, 1); ctx.strokeStyle = '#5fbf4a'; ctx.lineWidth = 2.5; ctx.beginPath();
      for (let i = 0; i <= 8; i++) { const xx = -i * 6, yy = Math.sin(t * 30 + i) * 4; i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); ctx.restore();
      if (imgReady('fx')) drawFx('serin_arrow', 0, x, y, { face: f }); else { ctx.save(); ctx.translate(x, y); ctx.scale(f, 1); drawArrow(30, false); ctx.restore(); }
      return;
    }
    const wc = wpnRGB(); if (wc) {   // 강화한 무기: 화살에 단계 색 빛 꼬리
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 1, x, y, 22); g.addColorStop(0, `rgba(${wc},.65)`); g.addColorStop(1, `rgba(${wc},0)`); ctx.fillStyle = g; ctx.fillRect(x - 22, y - 22, 44, 44);
      if (q.kind !== 'fall' && q.kind !== 'up') { const l = ctx.createLinearGradient(x, y, x - f * 64, y); l.addColorStop(0, `rgba(${wc},.8)`); l.addColorStop(1, `rgba(${wc},0)`); ctx.fillStyle = l; ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x - f * 64, y); ctx.lineTo(x, y + 4); ctx.fill(); } ctx.restore();
    }
    if (!imgReady('fx')) { ctx.save(); ctx.translate(x, y); ctx.scale(f, 1); drawArrow(30, q.kind === 'big'); ctx.restore(); return; }
    // 화살 그림: 떨어지는 화살은 촉이 (x, y)에 오도록, 차지 화살은 두 칸을 번갈아
    if (q.kind === 'fall') { const fr = FXS.serin_fall[0]; if (q.big) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y - 40, 4, x, y - 40, 70); g.addColorStop(0, 'rgba(200,255,170,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - 70, y - 110, 140, 140); ctx.restore(); } drawFx('serin_fall', 0, x, y, { face: f, ay: fr[3] - 2, sx: q.big ? 2.4 : 1 }); }
    else if (q.kind === 'up') drawFx('serin_charged', Math.floor(t * 14) % 2, x, y, { rot: -Math.PI / 2, sx: .8 });
    else if (q.kind === 'big') drawFx('serin_charged', Math.floor(t * 14) % 2, x, y, { face: f, sx: 1 + q.power * .45 });
    else if (q.kind === 'bolt') { // 석궁 볼트: 짧고 굵게 · 강화 볼트는 금빛
      if (q.power) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 2, x, y, 24); g.addColorStop(0, 'rgba(255,220,120,.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - 26, y - 26, 52, 52); ctx.restore(); }
      if (EFXS.e_xbolt) drawFx('e_xbolt', 0, x, y, { face: f }); else drawFx('serin_arrow', 0, x, y, { face: f, sx: .7, sy: 1.1 });
    }
    else drawFx('serin_arrow', 0, x, y, { face: f });
  } else {
    const f = Math.sign(q.vx) || 1;
    if (q.kind === 'bomb' && q.magma && EFXS.e_magma && imgReady('efx')) drawFx('e_magma', Math.floor(t * 12) % 2, x, y, { sx: 1.1 });
    else if (q.kind === 'bomb' && imgReady('efx')) drawFx('e_bomb', Math.floor(t * 12) % 2, x, y);
    else if (q.kind === 'arrow' && q.fea && EFXS.e_feather && imgReady('efx')) drawFx('e_feather', Math.floor(t * 10) % 2, x, y, { face: f });   // 하피 깃털 화살
    else if (q.kind === 'arrow' && imgReady('efx')) drawFx('e_arrow', 0, x, y, { face: f });
    else if (q.kind === 'wave' && q.lava && EFXS.e_lavawave && imgReady('efx')) drawFx('e_lavawave', Math.floor(t * 10) % 3, x, q.y + 6, { face: f });
    else if (q.kind === 'wave' && bfxWave(q, cam, t)) return;   // 얼음 · 번개 충격파 (bossfx.js)
    else if (q.kind === 'wave' && q.fx && EFXS[q.fx] && imgReady('efx')) drawFx(q.fx, Math.floor(t * (q.fx === 'e_twave' ? 8 : 14)) % 4, x, q.fx === 'e_wave' ? q.y - 44 : q.y + 4, q.fx === 'e_shock' ? { face: f, sx: 1.8, sy: 1.8 } : q.big ? { face: f, sx: 1.6, sy: 2.2 } : { face: f });
    else if (q.kind === 'bomb') { ctx.save(); ctx.translate(x, y); circ(0, 0, 9, '#2a2a30'); circ(-3, -3, 3, '#5a5a66'); if (Math.sin(t * 40) > 0) circ(5, -9, 3.5, '#ffd84a'); ctx.restore(); }
    else if (q.kind === 'arrow') { ctx.save(); ctx.translate(x, y); ctx.scale(f, 1); drawArrow(34, false); ctx.restore(); }
    else if (q.kind === 'coral') { ctx.save(); ctx.translate(x, y); ctx.rotate(t * 14); poly('#ff7a8a', [[0, -9], [6, 0], [0, 9], [-6, 0]]); poly('#ffd0d6', [[0, -5], [3, 0], [0, 3]]); ctx.restore(); }
    else if (q.kind === 'ice' && imgReady('efx')) drawFx('e_ice', Math.floor(t * 10) % 2, x, y, { sx: 1.4 });
    else if (q.kind === 'ice') { ctx.save(); ctx.translate(x, y); ctx.rotate(q.rot); poly('#6fb6ff', [[0, -11], [7, 0], [0, 11], [-7, 0]]); poly('#e6f6ff', [[0, -7], [3, 0], [0, 4], [-3, 0]]); ctx.restore(); }
    else if (q.kind === 'wave') {
      ctx.save(); ctx.translate(x, q.y); ctx.scale(f, 1); ctx.globalCompositeOperation = 'lighter';
      const c = q.lava ? '255,110,30' : DUNGEON.id === 'fort' ? '176,106,255' : DUNGEON.id === 'temple' ? '120,220,255' : '255,170,80';
      for (let i = 0; i < 3; i++) { ctx.fillStyle = `rgba(${c},${.5 - i * .14})`; ctx.beginPath(); ctx.ellipse(-i * 16, -20 + i * 2, 12 - i * 2, 26 - i * 5, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    else if (imgReady('efx')) drawFx('e_stone', 0, x, y, { rot: q.rot, sx: 1.3 });
    else { ctx.save(); ctx.translate(x, y); ctx.rotate(q.rot); circ(0, 0, 7, '#9c9a8e'); circ(-2, -2, 2.5, '#c9c7ba'); ctx.restore(); }
  }
}
// 바닥 예고 색 (render.js · etefx.js가 같이 써요)
const zoneRGB = z => z.kind === 'rift' ? '200,80,255' : z.kind === 'magic' ? '190,110,255' : z.kind === 'ice' || z.kind === 'icicle' ? '110,190,255' : FIRE(z.kind) ? '255,130,30' : z.kind === 'bolt' ? '255,240,110' : z.kind === 'geyser' ? '90,220,255' : z.kind === 'shock' ? '255,240,110' : '255,70,40';
function drawWorld(cam, t) {
  const p = G.p;
  bfxTick();   // 보스 공격 효과 (bossfx.js)
  skTick();   // 주인공 스킬 효과 (skillfx.js)
  for (const e of G.enemies) if (e.state === 'spinPrep' || e.state === 'spin') { // 도끼 회오리: 바닥 경고 + 도는 고리
    const x = e.x - cam, sp = e.state === 'spin';
    ctx.save(); ctx.fillStyle = `rgba(255,60,40,${sp ? .16 : .1 + .1 * Math.sin(t * 20)})`; ctx.strokeStyle = 'rgba(255,90,60,.8)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(x, e.y, 100, 40, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (sp && !bfxSpinOk(e)) { ctx.globalCompositeOperation = 'lighter'; ctx.setLineDash([50, 26]);
      for (let i = 0; i < 2; i++) { ctx.lineDashOffset = -t * (900 + i * 300); ctx.strokeStyle = i ? 'rgba(255,240,200,.8)' : 'rgba(255,140,70,.65)'; ctx.lineWidth = i ? 4 : 10; ctx.beginPath(); ctx.ellipse(x, e.y - 50 - i * 6, 105 - i * 10, 30, 0, 0, Math.PI * 2); ctx.stroke(); } }
    ctx.restore();
  }
  for (const e of G.enemies) if (e.state === 'leap') {
    const k = Math.min(1, e.st / .75), x = e.tx - cam;
    ctx.save(); ctx.globalAlpha = .35 + .4 * k; ctx.fillStyle = 'rgba(255,60,40,.22)'; ctx.strokeStyle = '#ff4a32'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, e.ty, 115, 45, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, e.ty, 115 * k, 45 * k, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  drawIce(cam, t); drawLava(cam, t); drawWater(cam, t); drawStorm(cam, t); riftTrailDraw(cam, t);
  drawSeal(cam, t);   // 봉인 상자 (mathui.js)
  voidWorld(cam, t);   // 공허: 지워지는 바닥 · 문 (void.js)
  memWorld(cam, t);   // 기억: 종 · 모닥불 · 닫히는 벽 · 고요한 기억 (memory.js)
  drawDoors(cam, t);   // 문은 바닥 장판 위 · 캐릭터 아래 (door.js)
  for (const z of G.zones) {
    const x = z.x - cam, k = Math.min(1, z.t / z.delay), col = zoneRGB(z);
    if (!z.done) {
      ctx.save(); ctx.fillStyle = `rgba(${col},.18)`; ctx.strokeStyle = `rgba(${col},${.5 + .4 * Math.sin(t * 20)})`; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(x, z.y, z.r, z.r * .45, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = `rgba(${col},.3)`; ctx.beginPath(); ctx.ellipse(x, z.y, z.r * k, z.r * .45 * k, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      const im = imgReady('efx');
      if (z.kind === 'rock') { const h = (1 - k) * 420; if (im) drawFx('e_rock', 0, x, z.y - h, { ay: 40 }); else { ctx.save(); ctx.translate(x, z.y - h); ctx.rotate(t * 5); ell(0, -10, 16, 13, '#7d7a72'); ell(-4, -6, 10, 7, '#56534d'); ctx.restore(); } }
      if (z.kind === 'magic' && im) drawFx('e_magic', Math.min(2, Math.floor(k * 3)), x, z.y, { ay: EFXS.e_magic[0][3] - 17, add: true });
      if (z.kind === 'magma' && im && EFXS.e_magma) drawFx('e_magma', Math.floor(t * 16) % 2, x, z.y - 8, { sx: 1.1 });
      else if ((z.kind === 'bomb' || z.kind === 'magma') && im) drawFx('e_bomb', Math.floor(t * 16) % 2, x, z.y - 6);
      if (z.kind === 'erupt' && im && EFXS.e_erupt) drawFx('e_erupt', 0, x, z.y + 4, { sx: z.r / 46, alpha: Math.min(1, k * 1.6) }); // 땅이 갈라지며 빛나요
      if (z.kind === 'fire' && im && EFXS.e_firemagic) { const f = Math.min(2, Math.floor(k * 3)), F = EFXS.e_firemagic[f]; drawFx('e_firemagic', f, x, z.y, { sx: z.r * 2 / 88, ay: F[3] - 23, alpha: .55 + .45 * k }); }
      if (z.kind === 'erupt' || z.kind === 'fire') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const ph = (t * 2.2 + i * .25) % 1; ctx.fillStyle = `rgba(255,${150 + i * 20},60,${.6 * k * (1 - ph)})`; ctx.fillRect(x + (hash(z.x + i) - .5) * z.r * 1.4, z.y - 4 - ph * 30 * k, 3, 3); } ctx.restore(); } // 땅 밑에서 불똥이 올라와요
      if (z.kind === 'geyser' && im && EFXS.e_geyser) drawFx('e_geyser', 0, x, z.y + 2, { sx: z.r / 50, alpha: .35 + .65 * k });   // 물기둥: 바닥에서 물이 끓어요
      if (z.fis && im && EFXS.e_rift_fissure) drawFx('e_rift_fissure', k < .55 ? 0 : 1, x, z.y + 2, { sx: z.r / 40, alpha: Math.min(1, k * 1.8) });   // 균열 골렘 왕 땅 가르기: 금이 벌어져요
      else if (z.kind === 'rift' && im && EFXS.e_rift_seed) drawFx('e_rift_seed', k < .6 ? 0 : 1, x, z.y + 6, { sx: z.r / 90, alpha: .5 + .5 * k });   // 균열 씨앗 · 흩뿌리기: 땅의 금이 점점 밝아져요
      if (z.kind === 'icicle') { if (im) drawFx('e_icicle', 0, x, z.y - (1 - k * k) * 420, { sx: z.r / 44, alpha: Math.min(1, k * 3) }); else drawIcicle(x, z.y - (1 - k * k) * 420, z.r / 44, Math.min(1, k * 3)); }
      if (z.kind === 'ice' && im) { const f = Math.min(2, Math.floor(k * 3)); drawFx('e_icemagic', f, x, z.y, { sx: z.r * 2 / 95, ay: EFXS.e_icemagic[f][3] - 21, alpha: .55 + .45 * k }); }
      else if (z.kind === 'ice') { ctx.save(); ctx.translate(x, z.y); ctx.scale(1, .45); ctx.rotate(t * 2); ctx.strokeStyle = `rgba(220,245,255,${.4 + .5 * k})`; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(-z.r * .8 * k, 0); ctx.lineTo(z.r * .8 * k, 0); ctx.stroke(); } ctx.restore(); }
    } else if ((z.kind === 'erupt' || z.kind === 'fire') && imgReady('efx') && EFXS.e_erupt) { // 그림: 불기둥이 솟았다 사그라져요 (화염 마법진은 진이 사라지며)
      const k2 = (z.t - z.delay) / .35;
      if (z.kind === 'fire' && EFXS.e_firemagic) drawFx('e_firemagic', 3, x, z.y, { sx: z.r * 2 / 88, ay: EFXS.e_firemagic[3][3] - 23, alpha: Math.max(0, 1 - k2) });
      drawFx('e_erupt', 1 + Math.min(3, Math.floor(k2 * 4)), x, z.y + 4, { sx: z.r / 46 });
    } else if (z.fis && imgReady('efx') && EFXS.e_rift_fissure) { const k2 = (z.t - z.delay) / .35; drawFx('e_rift_fissure', 2 + Math.min(2, Math.floor(k2 * 3)), x, z.y + 2, { sx: z.r / 40 });   // 보라 빛 · 돌 조각이 솟았다 사그라져요
    } else if (z.kind === 'rift' && imgReady('efx') && EFXS.e_rift_seed) { const k2 = (z.t - z.delay) / .35; drawFx('e_rift_seed', 2 + Math.min(2, Math.floor(k2 * 3)), x, z.y + 6, { sx: z.r / 90 });   // 보라 수정이 솟았다 흩어져요
    } else if (z.kind === 'erupt' || z.kind === 'fire') drawFirePillar(x, z.y, z.r, (z.t - z.delay) / .35);
    else if (COLD(z.kind) && imgReady('efx')) { // 그림: 고드름이 깨지고 · 마법진에서 얼음 가시가 솟는다
      const k2 = (z.t - z.delay) / .35;
      if (z.kind === 'icicle') drawFx('e_icicle', 1 + Math.min(2, Math.floor(k2 * 3)), x, z.y + 4, { sx: z.r / 44 });
      else drawFx('e_icemagic', 3, x, z.y, { sx: z.r * 2 / 95, ay: EFXS.e_icemagic[3][3] - 21, alpha: Math.max(0, 1 - k2 * .8) });
    } else if (COLD(z.kind)) { // 얼음이 부서지며 튄다
      const k2 = (z.t - z.delay) / .35; ctx.save(); ctx.globalAlpha = Math.max(0, 1 - k2);
      ctx.strokeStyle = 'rgba(230,248,255,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, z.y, z.r * (.6 + k2 * .7), z.r * .45 * (.6 + k2 * .7), 0, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + z.x, d = 10 + k2 * 46; poly(i % 2 ? '#bfe6ff' : '#ffffff', [[x + Math.cos(a) * d, z.y - 14 - Math.sin(a) * d * .7 + k2 * k2 * 30], [x + Math.cos(a) * d + 5, z.y - 10 - Math.sin(a) * d * .7 + k2 * k2 * 30], [x + Math.cos(a) * d, z.y - 4 - Math.sin(a) * d * .7 + k2 * k2 * 30]]); }
      ctx.restore();
    } else if (z.kind === 'bolt' && EFXS.e_sbolt && imgReady('efx')) {   // 낙뢰 그림은 storm.js drawStorm(drawBoltFx)이 그려요
    } else if (imgReady('efx') && (z.kind === 'geyser' && EFXS.e_geyser || z.kind === 'shock' && EFXS.e_tshock)) {   // 그림: 물기둥이 솟았다 흩어지고 · 번개가 땅에 튀어요
      const k2 = (z.t - z.delay) / .35;
      if (z.kind === 'geyser') drawFx('e_geyser', 1 + Math.min(3, Math.floor(k2 * 4)), x, z.y + 4, { sx: z.r / 50 });
      else drawFx('e_tshock', Math.min(3, Math.floor(k2 * 4)), x, z.y + 2, { sx: z.r * 2 / 90, add: true });
  } else if (imgReady('efx')) {
      const k2 = (z.t - z.delay) / .35;
      if (z.kind === 'magic') drawFx('e_magic', 3, x, z.y, { ay: EFXS.e_magic[3][3] - 17, add: true, alpha: 1 - k2 });
      else if (z.kind === 'rock') drawFx('e_rock', 1 + Math.min(2, Math.floor(k2 * 3)), x, z.y + 4);
      else drawFx('e_boom', Math.min(4, Math.floor(k2 * 5)), x, z.y + 6);
    } else { const a = 1 - (z.t - z.delay) / .35; ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(${col},.6)`; ctx.beginPath(); ctx.ellipse(x, z.y - 10, z.r * 1.1, z.r * .6, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  }
  for (const z of G.pz) drawVine(z, cam, t);
  if (liveOn()) lfUnder(cam, t);
  for (const f of G.efx) if (f.k === 'ring' && !skHide(f)) drawRing(f, cam);
  const shadow = (x, y, z, r) => { const s = 1 - Math.min(z, 220) / 440; ell(x - cam, y, 24 * r * s, 7 * r * s, 'rgba(0,0,0,.38)'); };
  shadow(p.x, p.y, p.z, CFG.PS);
  for (const it of G.items) shadow(it.x, it.y, it.z, .35);
  for (const e of G.enemies) if (!(e.dead && e.deadT > 1) && !e.fake && !(e.state === 'rburrow' && e.st > .3)) shadow(e.x, e.y, e.z, ETYPES[e.t].r);
  for (const q of G.projs) if (!(q.delay > 0) && q.kind !== 'up') shadow(q.x, q.y, Math.max(0, q.z), q.kind === 'fall' ? .3 : .5);
  petGame(cam, t);   // 펫 (pet.js)
  const list = [{ y: p.y, d: () => drawPlayer(p, cam, t) }];
  for (const e of G.enemies) list.push({ y: e.y, d: () => drawEnemy(e, cam, t) });
  for (const q of G.projs) list.push({ y: q.y + .1, d: () => drawProj(q, cam, t) });
  // 땅에 꽂힌 화살: 흙먼지 두 칸 → 꽂힌 채로 있다가 사라진다
  for (const s of G.stuck) list.push({ y: s.y + .05, d: () => drawStuck(s, cam) });
  for (const it of G.items) list.push({ y: it.y - .1, d: () => drawItem(it, cam, t) });
  voidList(list, cam, t);   // 동료 · 구슬 (void.js)
  bfxList(list, cam, t);   // 보스 공격 효과: 주인공 뒤 (bossfx.js)
  skList(list, cam);   // 주인공 스킬 효과 (skillfx.js)
  if (liveOn()) lfList(list, cam, t);
  list.sort((a, b) => a.y - b.y).forEach(o => o.d());
  for (const e of G.enemies) if (!e.dead && (e.root > 0 || e.rootOff < 1.1)) drawRoot(e, cam, t);
  for (const f of G.efx) if (f.k !== 'ring' && f.t >= 0 && !skHide(f)) drawSkillFx(f, cam, t);
  for (const q of G.tw || []) drawTwister(q, cam, t);
  for (const q of G.sum || []) drawSummon(q, cam, t);
  drawSerinFx(cam, t);
  for (const q of G.smoke || []) { drawSmoke(q, cam, t); if (q.mist) drawMist(q, cam, t); }
  for (const q of G.traps || []) drawTrap(q, cam, t);
  if (liveOn()) lfOver(cam, t);   // 상대의 효과 (live_fx.js)
  pxDrawAll(cam);
  if (!G.mem || G.mem.id !== 'forest') pxWeather(cam, t);   // 기억 속 숲에는 고운 낙엽이 안 날려요
  for (const q of G.parts) {
    ctx.globalAlpha = clamp(q.life / q.max, 0, 1);
    if (q.puff) ell(q.wx - cam, q.wy, q.puff * (1.6 - q.life), q.puff * .6 * (1.6 - q.life), q.c);
    else { const l = Math.hypot(q.vx, q.vy) || 1; ctx.strokeStyle = q.c; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(q.wx - cam, q.wy); ctx.lineTo(q.wx - cam - q.vx / l * q.len, q.wy - q.vy / l * q.len); ctx.stroke(); }
  }
  ctx.globalAlpha = 1;
  for (const f of G.fx) {
    if (bfxStar(f)) continue;
    const k = f.t / f.dur, r = (f.big ? 46 : 30) * (.6 + k);
    ctx.save(); ctx.translate(f.wx - cam, f.wy); ctx.globalAlpha = 1 - k; ctx.fillStyle = '#ffffff'; ctx.beginPath();
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, rr2 = i % 2 ? r * .35 : r; ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
    ctx.fill(); ctx.restore();
  }
}

// 덩굴 장판: 바닥 타원 + 꿈틀대는 덩굴 줄기
function drawVine(z, cam, t) {
  const x = z.x - cam, a = Math.min(1, z.t / .2) * Math.min(1, (z.dur - z.t) / .35), grow = Math.min(1, z.t / .25);
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(46,110,40,.32)'; ctx.strokeStyle = 'rgba(130,220,100,.75)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(x, z.y, z.rx * grow, z.ry * grow, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (z.vuln) { ctx.strokeStyle = `rgba(255,220,120,${.35 + .25 * Math.sin(t * 10)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, z.y, z.rx * grow * .8, z.ry * grow * .8, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const h1 = hash(z.seed + i), h2 = hash(z.seed + i * 7 + 3), bx = x + (h1 - .5) * 1.6 * z.rx * grow, by = z.y + (h2 - .5) * 1.4 * z.ry * grow, hh = (18 + h2 * 22) * grow, sw = Math.sin(t * 5 + i) * 6;
    ctx.strokeStyle = i % 2 ? '#3f8f34' : '#62b84a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + sw, by - hh * .6, bx - sw * .5, by - hh); ctx.stroke();
    ell(bx - sw * .5, by - hh, 3.5, 2.2, '#8fe07a');
  }
  ctx.restore();
}
// 묶인 적: 발목에 감긴 덩굴
function drawRoot(e, cam, t) {
  const x = e.x - cam, y = e.y - e.z, r = ETYPES[e.t].r;
  if (pxReady('root')) { // pixelfx 덩굴: 감기고 → 조이고 → 풀리면 부서짐
    pxDraw('root', 0, pxRootFrame(e), x, y, SC * .9 / r);
    if (e.root > 0 && e.vulnK) { ctx.font = `bold 12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe08a'; ctx.fillText('약점', x, y - 92 * r); }
    return;
  }
  if (!(e.root > 0)) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, e.root * 5); ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const yy = y - 6 - i * 13 * r, w = (20 - i * 3) * r, sw = Math.sin(t * 6 + i) * 3;
    ctx.strokeStyle = i % 2 ? '#3f8f34' : '#62b84a'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.ellipse(x + sw, yy, w, 5, -.15, Math.PI * .1, Math.PI * 1.9); ctx.stroke();
  }
  if (e.vulnK) { ctx.font = `bold 12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe08a'; ctx.fillText('약점', x, y - 92 * r); }
  ctx.restore();
}
// 둘레 충격파 고리
function drawRing(f, cam) {
  const k = f.t / f.dur, x = f.wx - cam;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - k;
  ctx.strokeStyle = f.col; ctx.lineWidth = 10 * (1 - k) + 2;
  ctx.beginPath(); ctx.ellipse(x, f.wy, f.rx * (.35 + .75 * k), f.ry * (.35 + .75 * k), 0, 0, Math.PI * 2); ctx.stroke();
  if (k < .35) { ctx.fillStyle = f.col; ctx.globalAlpha = .35 * (1 - k / .35); ctx.beginPath(); ctx.ellipse(x, f.wy - 6, f.rx * .8, f.ry * 1.1, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
// 잔상 · 순간이동 줄 · 다시 터지는 일섬 · 검기 기둥 · 잔상 베기
function drawSkillFx(f, cam, t) {
  const k = clamp(f.t / f.dur, 0, 1), x = (f.wx ?? 0) - cam;
  if (f.k === 'after') { if (imgReady(CH.id)) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawHeroSprite(CH.id, f.f, x, f.wy, f.face * (f.f[2] || 1), .6 * (1 - k), false, null, 0, 1, dyeOf(slot())); ctx.restore(); } return; }
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if (f.k === 'dash') {
    ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#c9a0ff'; ctx.lineWidth = 12 * (1 - k) + 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(f.x0 - cam, f.wy - 46); ctx.lineTo(f.x1 - cam, f.wy - 46); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3 * (1 - k); ctx.beginPath(); ctx.moveTo(f.x0 - cam, f.wy - 46); ctx.lineTo(f.x1 - cam, f.wy - 46); ctx.stroke();
  } else if (f.k === 'line') {
    const n = FXS.mujin_flash.length;
    drawFx('mujin_flash', Math.min(n - 1, Math.floor(k * n)), x, f.wy - 44, { sx: f.w * SC / FXS.mujin_flash[1][2] * 1.15, sy: 1.8, add: true, alpha: 1 - k * .5 });
  } else if (f.k === 'pillar') {
    const w = 46 * (1 - k) + 8, g = ctx.createLinearGradient(0, f.wy, 0, f.wy - 240);
    g.addColorStop(0, `rgba(160,230,255,${.8 * (1 - k)})`); g.addColorStop(1, 'rgba(160,230,255,0)');
    ctx.fillStyle = g; ctx.fillRect(x - w / 2, f.wy - 240, w, 240);
    ctx.fillStyle = `rgba(255,255,255,${.9 * (1 - k)})`; ctx.fillRect(x - w / 6, f.wy - 220, w / 3, 220);
  } else if (f.k === 'cut') { // 늦게 터지는 베인 자국: 굵은 선 + 엇갈린 가는 선
    drawNick(x, f.wy, f.a, 130, k, true); drawNick(x, f.wy, f.a + .5, 70, Math.min(1, k * 1.3), false);
  } else if (f.k === 'nick') {
    drawNick(x, f.wy, f.a, f.L, k, false);
  }
  ctx.restore();
}

/* ───────── 그리기: 화면 정보(HUD) ───────── */
function orb(cx, cy, r, frac, col, label, val) {
  circ(cx, cy, r + 4, '#050c0a'); circ(cx, cy, r, '#14201c');
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  const g = ctx.createLinearGradient(0, cy - r, 0, cy + r); g.addColorStop(0, col[0]); g.addColorStop(1, col[1]);
  ctx.fillStyle = g; ctx.fillRect(cx - r, cy + r - 2 * r * frac, 2 * r, 2 * r * frac);
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.ellipse(cx - r * .3, cy - r * .45, r * .45, r * .25, -.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#c9a25a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r + 2, 0, Math.PI * 2); ctx.stroke();
  ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.55)';
  ctx.font = `bold 11px ${FONT}`; ctx.strokeText(label, cx, cy - 6); ctx.fillStyle = '#ffe9c4'; ctx.fillText(label, cx, cy - 6);
  ctx.font = `bold 13px "Galmuri11",sans-serif`; ctx.strokeText(Math.ceil(val), cx, cy + 11); ctx.fillStyle = '#fff'; ctx.fillText(Math.ceil(val), cx, cy + 11);
}
function skillIcon(k, cx, cy) {
  ctx.save(); ctx.translate(cx, cy); ctx.strokeStyle = '#e9f6ff'; ctx.fillStyle = '#e9f6ff'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const L = (...pts) => { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.stroke(); };
  ctx.beginPath();
  if (k === 'thrust') { L(-15, 0, 12, 0); L(5, -6, 14, 0, 5, 6); L(-12, -8, 4, -8); L(-12, 8, 4, 8); }
  else if (k === 'dive') { L(-12, -14, 4, 6); L(-4, 6, 4, 6, 4, -2); L(-14, 13, 14, 13); L(-9, 9, -12, 4); L(9, 9, 12, 4); }
  else if (k === 'guard') { L(-10, -12, -10, 4, 0, 13, 10, 4, 10, -12, -10, -12); L(-4, 0, 4, 0); L(0, -6, 0, 6); }
  else if (k === 'lance') { L(-15, 0, 15, 0); L(7, -7, 15, 0, 7, 7); L(-15, -6, -9, -6); L(-15, 6, -9, 6); ctx.beginPath(); ctx.arc(-12, 0, 4, 0, 7); ctx.stroke(); }
  else if (k === 'ward') { ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4; L(Math.cos(a) * 6, Math.sin(a) * 6, Math.cos(a) * 16, Math.sin(a) * 16); } }
  else if (k === 'trip') { L(-14, 12, 14, 12); L(-12, 6, 10, 6); L(4, 0, 10, 6, 4, 12); ctx.beginPath(); ctx.arc(-4, -8, 5, 0, 7); ctx.stroke(); }
  else if (k === 'smoke') { for (const [x, y, r] of [[-7, 4, 7], [5, 2, 8], [-1, -7, 7], [9, -8, 5]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); } }
  else if (k === 'btrap') { L(-14, 10, 14, 10); for (const dx of [-9, 0, 9]) L(dx - 4, 10, dx, -2, dx + 4, 10); L(-12, -12, 12, -12); }
  else if (k === 'clone') { for (const [dx, a] of [[-7, .45], [5, 1]]) { ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(dx, -8, 5, 0, 7); ctx.stroke(); L(dx, -3, dx, 8, dx - 5, 15); L(dx, 8, dx + 5, 15); } ctx.globalAlpha = 1; }
  else if (k === 'venom') { L(-15, 6, 9, -6); L(3, -9, 9, -6, 5, 0); ctx.beginPath(); ctx.arc(-6, 10, 4, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(4, 12, 2.5, 0, 7); ctx.stroke(); }
  else if (k === 'rope') { L(-15, 0, 15, 0); L(7, -7, 15, 0, 7, 7); ctx.beginPath(); for (let x = -14; x <= 0; x += 2) ctx.lineTo(x, 8 + Math.sin(x * .8) * 3); ctx.stroke(); }
  else if (k === 'bomb') { ctx.beginPath(); ctx.arc(2, 4, 9, 0, 7); ctx.stroke(); L(8, -4, 13, -11); L(11, -15, 13, -11, 16, -12); L(-14, -10, -6, -10); L(-10, -14, -14, -10, -10, -6); }
  else if (k === 'hawk') { L(-15, -2, -4, 2, 0, -8, 4, 2, 15, -2); L(-4, 2, 0, 10, 4, 2); L(0, -8, 0, -13); }
  else if (k === 'swords') { for (const dx of [-9, 0, 9]) { L(dx, -14, dx, 8); L(dx - 4, 4, dx + 4, 4); } ctx.beginPath(); ctx.ellipse(0, 12, 15, 4, 0, 0, Math.PI * 2); ctx.stroke(); }
  else if (k === 'star') { ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 4 : 14, a = i * Math.PI / 4 + .3; i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.stroke(); }
  else if (k === 'gale') { L(-14, 10, -4, -2, 4, 8, 14, -6); L(8, -9, 14, -6, 12, 0); L(-14, -10, -6, -10); }
  else if (k === 'pierce') { L(-15, 0, 15, 0); L(7, -7, 15, 0, 7, 7); for (const dx of [-6, 2]) { ctx.beginPath(); ctx.ellipse(dx, 0, 3, 9, 0, 0, Math.PI * 2); ctx.stroke(); } }
  else if (k === 'whirl') { for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(0, 8 - i * 9, 13 - i * 3, 4, 0, .3, 5.4); ctx.stroke(); } L(-14, -14, -2, -14); L(-6, -18, -2, -14, -6, -10); }
  else if (k === 'rise') { ctx.arc(-4, 8, 14, Math.PI * .1, -Math.PI * .55, true); ctx.stroke(); L(-14, -6, -10, -14, -3, -9); }
  else if (k === 'dash') { L(-14, 0, 13, 0); L(5, -8, 14, 0, 5, 8); L(-15, -8, -6, -8); L(-15, 8, -6, 8); }
  else if (k === 'spin') { ctx.arc(0, 0, 12, -Math.PI * .3, Math.PI * 1.45); ctx.stroke(); L(7, -16, 9, -8, 1, -7); }
  else if (k === 'roll') { ctx.arc(-2, 2, 10, Math.PI * .9, Math.PI * 2.3); ctx.stroke(); L(-14, 12, 14, 12); }
  else if (k === 'parry') { L(-10, 12, 10, -12); L(-12, -4, -4, -12); L(2, 6, 14, 6); L(9, 1, 14, 6, 9, 11); }
  else if (k === 'iaido') { ctx.fillRect(-15, -2, 30, 4); ctx.fillRect(-15, 6, 10, 4); L(8, -10, 15, 0, 8, 10); }
  else if (k === 'flurry') { L(-12, -12, 12, 12); L(-12, 12, 12, -12); L(0, -15, 0, 15); }
  else if (k === 'slide') { L(-14, 12, 14, 12); L(-10, 4, 12, 4); L(5, -3, 12, 4, 5, 11); }
  else if (k === 'flip') { ctx.arc(2, 2, 11, -Math.PI * .1, Math.PI * 1.2, true); ctx.stroke(); L(-14, 1, -9, 6, -3, 1); }
  else if (k === 'charge') { L(-14, 0, 8, 0); L(2, -6, 10, 0, 2, 6); ctx.beginPath(); ctx.arc(10, 0, 6, 0, Math.PI * 2); ctx.stroke(); }
  else if (k === 'rain') { for (const dx of [-9, 0, 9]) { L(dx, -14, dx, 8); L(dx - 4, 4, dx, 10, dx + 4, 4); } }
  else if (k === 'wave') { ctx.arc(-6, 0, 15, -1.05, 1.05); ctx.stroke(); ctx.beginPath(); ctx.arc(-12, 0, 13, -.9, .9); ctx.stroke(); L(-15, -5, -9, -5); L(-15, 5, -9, 5); }
  else if (k === 'shadow') { const fig = (x, al) => { ctx.globalAlpha = al; ctx.beginPath(); ctx.arc(x, -9, 4, 0, Math.PI * 2); ctx.fill(); L(x, -4, x, 6); L(x, 6, x - 4, 13); L(x, 6, x + 4, 13); }; fig(-11, .35); fig(-4, .6); ctx.globalAlpha = 1; L(5, 12, 15, -13); L(2, -2, 13, 6); }
  else if (k === 'vine') { ctx.beginPath(); ctx.moveTo(-10, 14); ctx.bezierCurveTo(10, 6, -12, -2, 6, -14); ctx.stroke(); ctx.beginPath(); ctx.ellipse(-6, 4, 5, 2.6, -.6, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(4, -6, 5, 2.6, .6, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
// 장비 그림 (코드로 그린 임시 아이콘): 가운데 (cx, cy), 크기 k (1이면 약 40px)
// 그린 아이콘 (img/gear.png): 줄 = 아렌 무기 · 무진 무기 · 세린 무기 · 투구 · 갑옷 · 신발 · 장신구 · 장갑 · 허리띠, 칸 = 단계 Ⅰ~Ⅴ (tools/art/build_gear2.py)
const GEAR_IMG = new Image(); GEAR_IMG.src = 'img/gear.png';
const XBOW_IMG = new Image(); XBOW_IMG.src = 'img/gear_xbow.png';   // 석궁사 무기 한 줄 (단계 Ⅰ~Ⅴ)
const GEAR_ROW = { head: 3, body: 4, feet: 5, acc: 6, glove: 7, belt: 8 }, GEAR_CELL = 96;
function gearIcon(s, cx, cy, k, col, ch, lv) {
  const xb = isXbow(s, ch), img = xb ? XBOW_IMG : GEAR_IMG;
  if (img.complete && img.naturalWidth && (s === 'wpn' || GEAR_ROW[s] !== undefined)) {   // 그림을 아직 못 불러왔으면 아래 코드 그림
    const row = xb ? 0 : s === 'wpn' ? Math.max(0, ORDER.indexOf(ch)) : GEAR_ROW[s], c = tierOf(lv || 1), sz = 46 * k;
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, c * GEAR_CELL, row * GEAR_CELL, GEAR_CELL, GEAR_CELL, cx - sz / 2, cy - sz / 2, sz, sz); ctx.restore(); return;
  }
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const line = (w, c, pts) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); };
  const fill = (c, pts) => { ctx.fillStyle = c; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); };
  if (xb) {
    ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(-10, 0, 20, -1.1, 1.1); ctx.stroke();
    line(5, '#6b3a20', [[-20, 0], [12, 0]]); line(1.5, '#e8e8e8', [[-1, -18], [-9, 0], [-1, 18]]);
    line(3, col, [[8, -4], [8, 4]]); line(2, '#d9c9a8', [[-9, 0], [16, 0]]); fill('#c9d3dc', [[15, -4], [21, 0], [15, 4]]);
  } else if (s === 'wpn' && ch === 'serin') {
    ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(-14, 0, 22, -1.2, 1.2); ctx.stroke();
    line(1.5, '#e8e8e8', [[-14 + 22 * Math.cos(-1.2), 22 * Math.sin(-1.2)], [-14 + 22 * Math.cos(1.2), 22 * Math.sin(1.2)]]);
    line(3, col, [[-4, -3], [-4, 3]]); line(2, '#d9c9a8', [[-12, 0], [16, 0]]); fill('#c9d3dc', [[16, -4], [22, 0], [16, 4]]);
  } else if (s === 'wpn') {
    const kat = ch === 'mujin';
    if (kat) { ctx.strokeStyle = '#dfe7ee'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-6, 6); ctx.quadraticCurveTo(6, -8, 18, -18); ctx.stroke(); }
    else fill('#dfe7ee', [[-4, 2], [14, -16], [19, -19], [16, -14], [2, 4]]);
    line(4, col, [[-12, -2], [2, 12]]); line(4, '#5a3a22', [[-6, 6], [-15, 15]]); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(-16, 16, 2.6, 0, 7); ctx.fill();
  } else if (s === 'head') {
    ctx.fillStyle = '#aab6c2'; ctx.beginPath(); ctx.arc(0, 4, 16, Math.PI, 0); ctx.fill(); ctx.fillRect(-16, 3, 32, 8);
    ctx.fillStyle = '#26303a'; ctx.fillRect(-10, 4, 20, 4); line(3, col, [[0, -12], [0, 2]]); fill(col, [[-3, -12], [0, -19], [3, -12]]);
  } else if (s === 'body') {
    fill('#9aa8b6', [[-16, -14], [-6, -16], [0, -11], [6, -16], [16, -14], [14, 16], [-14, 16]]);
    fill('rgba(0,0,0,.25)', [[0, -11], [6, -16], [16, -14], [14, 16], [0, 16]]); line(3, col, [[-13, 4], [13, 4]]);
  } else if (s === 'glove' || s === 'belt') {   // 단계마다 재질 색: 천 · 가죽 · 강철 · 용린 · 성좌
    const ti = tierOf(lv || 1), mat = ['#c9b48a', '#8a5a34', '#aab6c2', '#5f8f6a', '#5a6ad0'][ti], dk = 'rgba(0,0,0,.3)';
    if (s === 'glove') {
      fill(mat, [[-11, 16], [-12, -2], [-14, -8], [-10, -10], [-6, -3], [-6, -16], [-2, -17], [-1, -6], [1, -18], [5, -18], [5, -6], [8, -16], [12, -15], [11, -4], [13, -11], [16, -9], [12, 16]]);
      fill(dk, [[2, 2], [12, 2], [12, 16], [2, 16]]); line(3, col, [[-11, 9], [12, 9]]);
      if (ti >= 3) { ctx.fillStyle = ti === 4 ? '#fff3b0' : '#bff0c8'; ctx.beginPath(); ctx.arc(0, 2, 2.6, 0, 7); ctx.fill(); }
    } else {
      rr(-19, -6, 38, 12, 3, mat); fill(dk, [[-19, 2], [19, 2], [19, 6], [-19, 6]]);
      rr(-7, -9, 14, 18, 3, col); rr(-4, -6, 8, 12, 2, '#1a2420'); line(2, mat, [[0, -4], [0, 4]]);
      for (const x of [-14, 12]) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x, -3, 2, 2); }
    }
  } else if (s === 'feet') {
    fill('#8a5a34', [[-8, -16], [4, -16], [4, 6], [16, 8], [17, 15], [-9, 15]]); line(3, col, [[-8, -8], [4, -8]]); fill('#4a2e1a', [[-9, 12], [17, 12], [17, 15], [-9, 15]]);
  } else {
    ctx.strokeStyle = '#e8c45a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 4, 11, 0, 7); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(6, -7); ctx.lineTo(0, 0); ctx.lineTo(-6, -7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(-2, -10, 2, 3);
  }
  ctx.restore();
}
/* ── 강화한 장비: 단계마다 다른 빛 · 불꽃 (gear.js EN_TIERS). 빛은 한 번만 그려 두고 다시 써요 ── */
const EN_GLOW = {};
function enGlow(g, T) {
  const xb = isXbow(g.s, g.ch), img = xb ? XBOW_IMG : GEAR_IMG; if (!(img.complete && img.naturalWidth)) return null;
  const key = [g.s, g.s === 'wpn' ? g.ch : '', xb, tierOf(g.lv), T].join(); if (EN_GLOW[key]) return EN_GLOW[key];
  const c = document.createElement('canvas'); c.width = c.height = 160; const keep = ctx; ctx = c.getContext('2d');
  try { ctx.shadowColor = `rgb(${EN_TIERS[T].rgb})`; ctx.shadowBlur = 7 + T * 5; for (let i = 0; i < (T > 2 ? 3 : 2); i++) gearIcon(g.s, 80, 80, 2, '#fff', g.ch, g.lv); } finally { ctx = keep; }
  return EN_GLOW[key] = c;
}
function gearIconE(g, cx, cy, k, t = 0) {
  const T = g.brk ? 0 : enTier(g.en || 0), col = RARITY[g.r].col, z = 46 * k;
  if (g.brk) { ctx.save(); ctx.globalAlpha *= .4; gearIcon(g.s, cx, cy, k, col, g.ch, g.lv); ctx.restore(); return; }
  const gl = T && enGlow(g, T);
  if (gl) { ctx.save(); ctx.globalAlpha *= .8 + .2 * Math.sin(t * (2 + T * .7)); ctx.imageSmoothingEnabled = true; ctx.drawImage(gl, cx - 40 * k, cy - 40 * k, 80 * k, 80 * k); ctx.restore(); }
  gearIcon(g.s, cx, cy, k, col, g.ch, g.lv); if (!T) return;
  const n = Math.ceil([0, 4, 8, 13, 15][T] * (k < 1.5 ? .45 : 1)), q0 = Math.sqrt(k); ctx.save();
  for (let i = 0; i < n; i++) {
    const p = (t * (T === 1 || T === 4 ? .45 : .8) + i * .618) % 1, a = ((i * .377 + .13) % 1 - .5) * z * .85, q = (.7 + (i % 3) * .4) * q0, c = T === 4 && i % 3 ? (i % 3 === 1 ? '150,215,255' : '255,170,220') : EN_TIERS[T].rgb;
    if (T === 1 || T === 4) { const b = ((i * .719 + .3) % 1 - .5) * z * .85; ctx.fillStyle = `rgba(${c},${Math.sin(p * Math.PI)})`; ctx.fillRect(cx + a - q * 2, cy + b - q / 3, q * 4, q * .66); ctx.fillRect(cx + a - q / 3, cy + b - q * 2, q * .66, q * 4); }
    else { const x = cx + a + Math.sin(p * 6 + i) * q, y = cy + z * (.34 - p * .8); ctx.fillStyle = `rgba(${c},${.95 * (1 - p)})`; ctx.beginPath(); ctx.moveTo(x - q, y); ctx.quadraticCurveTo(x - q * .8, y - q * 2, x, y - q * 4); ctx.quadraticCurveTo(x + q * 1.2, y - q * 2, x + q, y); ctx.quadraticCurveTo(x, y + q * 1.6, x - q, y); ctx.fill(); }
  }
  ctx.restore();
}
// 강화 수치 표시: 오른쪽 끝 x, 글자 바닥 y
function enBadge(g, x, y, size) {
  if (!g.en && !g.brk) return; ctx.save(); ctx.textAlign = 'right'; ctx.font = `bold ${g.brk ? size * .8 : size}px ${FONT}`; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, size / 5); ctx.strokeStyle = '#120a08';
  const s = g.brk ? '파손' : '+' + g.en; ctx.strokeText(s, x, y); ctx.fillStyle = g.brk ? '#ff6a5a' : EN_TIERS[enTier(g.en)].col; ctx.fillText(s, x, y); ctx.restore();
}
// 낀 무기의 강화 단계 색 (전투: 화살 · 칼 궤적). 단계가 없으면 빈 글자
const wpnRGB = () => { const w = slot() && slot().eq.wpn, T = w && !w.brk ? enTier(w.en || 0) : 0; return T ? EN_TIERS[T].rgb : ''; };
function potionIcon(cx, cy, col, a) {
  ctx.save(); ctx.globalAlpha = a;
  rr(cx - 4, cy - 15, 8, 6, 2, '#c9a25a'); rr(cx - 3, cy - 10, 6, 4, 1, '#d8e8f0');
  circ(cx, cy + 2, 10, '#d8e8f0'); circ(cx, cy + 3, 8, col); ell(cx - 3, cy - 1, 2.5, 3.5, 'rgba(255,255,255,.6)');
  ctx.restore();
}
// 휴대폰 던전: 체력 · 마력 · 각성 · 경험치를 왼쪽 위에 (결투는 체력이 가운데 위에 있어서 나머지만)
function phoneBars(t) {
  const p = G.p, sl = slot(), full = p.awk >= 100, col = awkOf().col; if (HVg > 470) { ctx.fillStyle = '#070d0b'; ctx.fillRect(-OX, 470, W + 2 * OX, H - 470); }
  const bar = (y, w, h, k, c, s) => { rr(16, y - 2, w + 4, h + 4, 5, 'rgba(3,8,7,.85)'); rr(18, y, w, h, 3, '#1c2522'); if (k > 0) rr(18, y, Math.max(3, w * clamp(k, 0, 1)), h, 3, c); if (s) { ctx.textAlign = 'left'; ctx.font = `bold 15px ${FONT}`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.strokeText(s, 25, y + h / 2 + 5.5); ctx.fillStyle = '#fff'; ctx.fillText(s, 25, y + h / 2 + 5.5); } };
  const hk = p.hp / CFG.player.hp; let y = 12;
  if (!G.duel) { bar(y, 230, 20, hk, hk < .3 && Math.floor(t * 6) % 2 ? '#ff9a7a' : '#d8402e', `HP ${Math.ceil(p.hp)}`); y += 26; }
  bar(y, G.duel ? 140 : 190, 16, p.mp / CFG.player.mp, '#2f78d0', `MP ${Math.floor(p.mp)}`); y += 21;
  bar(y, G.duel ? 140 : 190, 7, p.awk / 100, full && Math.floor(t * 8) % 2 ? '#ffffff' : col, ''); y += 11;
  if (!G.duel) { bar(y, 190, 3, sl.lv >= LV_MAX ? 1 : sl.xp / xpNeed(sl.lv), sl.lv >= LV_MAX ? '#ffd84a' : '#8fd8ff', ''); ctx.save(); ctx.translate(217, -440); petHUD(t); ctx.restore(); }
  const s = `Lv${sl.lv}   ${G.gold.toLocaleString()} G`; if (!G.duel) { ctx.textAlign = 'left'; ctx.font = `bold 14px ${FONT}`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(s, 18, 122); ctx.fillStyle = G.lvPop > 0 && Math.floor(t * 10) % 2 ? '#ffffff' : '#ffd84a'; ctx.fillText(s, 18, 122); }
}
function drawHUD(t) {
  const p = G.p; if (PHH) phoneBars(t); else {
  const hg = ctx.createLinearGradient(0, 470, 0, H); hg.addColorStop(0, '#13231e'); hg.addColorStop(1, '#08110e');
  ctx.fillStyle = hg; ctx.fillRect(-OX, 470, W + 2 * OX, H - 470);
  ctx.fillStyle = '#c9a25a'; ctx.fillRect(-OX, 470, W + 2 * OX, 2); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(-OX, 472, W + 2 * OX, 2);
  orb(52, 503, 26, clamp(p.hp / CFG.player.hp, 0, 1), ['#ff6a52', '#9a1d14'], 'HP', p.hp);
  orb(W - 52, 503, 26, clamp(p.mp / CFG.player.mp, 0, 1), ['#62b6ff', '#1d4f9a'], 'MP', p.mp);
  petHUD(t);
  const sl = slot(), lvT = `Lv${sl.lv}`;
  ctx.textAlign = 'left'; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = G.lvPop > 0 && Math.floor(t * 10) % 2 ? '#ffffff' : '#ffd84a'; ctx.fillText(lvT, 92, 498); const lw = ctx.measureText(lvT).width + 6;
  ctx.font = `bold 16px ${FONT}`; ctx.fillStyle = G.void && G.void.gold > 0 ? '#ffd84a' : voidLock() ? '#8f8a98' : '#ffe9c4'; ctx.fillText(heroName(), 92 + lw, 498); ctx.font = `bold 12px ${FONT}`; const jx = 92 + lw + ctx.measureText(heroName()).width * 1.4 + 6; ctx.fillStyle = jobColor(); ctx.fillText(jobName(), jx, 498); const goldX = Math.max(196, jx + ctx.measureText(jobName()).width + 10);
  { // 경험치 줄 (각성 게이지 아래)
    const k = sl.lv >= LV_MAX ? 1 : clamp(sl.xp / xpNeed(sl.lv), 0, 1);
    rr(92, 523, 170, 4, 2, '#0e1614'); if (k > 0) rr(92, 523, 170 * k, 4, 2, sl.lv >= LV_MAX ? '#ffd84a' : '#8fd8ff');
  }
  { // 각성 게이지
    const full = p.awk >= 100, bx = 92, by = 508, bw = 170, bh = 10, col = awkOf().col;
    rr(bx - 2, by - 2, bw + 4, bh + 4, 4, '#050c0a'); rr(bx, by, bw, bh, 3, '#1a2420');
    if (p.awk > 0) rr(bx, by, bw * p.awk / 100, bh, 3, full ? (Math.floor(t * 8) % 2 ? '#ffffff' : col) : col);
    ctx.textAlign = 'left'; ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = full ? '#fff3b0' : '#9fb3aa';
    ctx.fillText(full ? 'V 각성!' : `각성 ${Math.floor(p.awk)}%`, bx + bw + 8, by + 10);
    if (G.denyK === 'V' && G.denyT > 0) { ctx.strokeStyle = `rgba(255,80,60,${G.denyT * 2.5})`; ctx.lineWidth = 2; ctx.strokeRect(bx - 2, by - 2, bw + 4, bh + 4); }
  }
  ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#ffd84a'; ctx.fillText(`${G.gold.toLocaleString()} G`, goldX, 498);
  }
  const keysK = ['A', 'S', 'D', 'F'], sz = 50, gap = 12, x0 = W / 2 - (sz * 4 + gap * 3) / 2 + (PHH ? 0 : 40);
  // 공중 스킬 알림: 뛰어 있을 때나 쿨타임 중에만 스킬 칸 위에 작게
  const am = MOVES.as, acd = p.airCd || 0;
  if (am && (p.z > 0 || acd > 0)) {
    const ready = p.z > 0 && !p.airSkUsed && acd <= 0 && p.mp >= am.mp, bw = sz * 4 + gap * 3, ax = x0, ay = PHH ? HVg - 30 : 452;
    rr(ax, ay, bw, 20, 6, 'rgba(5,12,10,.8)');
    if (acd > 0) rr(ax, ay, bw * (1 - acd / (p.airCdMax || am.cd)), 20, 6, 'rgba(90,140,200,.45)');
    if (ready) { ctx.strokeStyle = `rgba(255,214,110,${.6 + .4 * Math.sin(t * 24)})`; ctx.lineWidth = 2; ctx.strokeRect(ax + 1, ay + 1, bw - 2, 18); }
    if (G.denyK === 'air' && G.denyT > 0) { ctx.strokeStyle = `rgba(255,80,60,${G.denyT * 2.5})`; ctx.lineWidth = 2; ctx.strokeRect(ax + 1, ay + 1, bw - 2, 18); }
    ctx.textAlign = 'center'; ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = ready ? '#ffe9a8' : '#a8c4d8';
    ctx.fillText(`${PHH ? '공중에서 스킬' : '공중 스킬 (점프 중 A~F)'} · ${am.name}${acd > 0 ? ' ' + acd.toFixed(1) : ''}`, ax + bw / 2, ay + 14);
  }
  if (!PHH) keysK.forEach((k, i) => {
    const m = MOVES[SK[k]], x = x0 + i * (sz + gap), y = 478, cd = p.cds[k], low = p.mp < m.mp;
    rr(x, y, sz, sz, 8, '#050c0a'); rr(x + 2, y + 2, sz - 4, sz - 4, 7, low ? '#16243a' : '#1e3a4f');
    skillIcon(m.icon, x + sz / 2, y + sz / 2 - 3);
    if (cd > 0) {
      ctx.save(); ctx.beginPath(); ctx.rect(x + 2, y + 2, sz - 4, sz - 4); ctx.clip();
      ctx.fillStyle = 'rgba(0,0,0,.66)'; ctx.beginPath(); ctx.moveTo(x + sz / 2, y + sz / 2); ctx.arc(x + sz / 2, y + sz / 2, sz, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (cd / (p.cdMax[k] || m.cd))); ctx.fill(); ctx.restore();
      ctx.textAlign = 'center'; ctx.font = `bold 16px "Galmuri11",sans-serif`; ctx.fillStyle = '#fff'; ctx.fillText(cd.toFixed(1), x + sz / 2, y + sz / 2 + 2);
    }
    if (G.denyK === k && G.denyT > 0) { ctx.strokeStyle = `rgba(255,80,60,${G.denyT * 2.5})`; ctx.lineWidth = 3; ctx.strokeRect(x + 1, y + 1, sz - 2, sz - 2); }
    // 지금 끊고 이을 수 있는 스킬은 금빛 테두리
    const cur = p.state === 'move' && p.move ? MOVES[p.move] : null;
    if (cur && SK[k] !== p.move && cd <= 0 && !low && p.mt >= cancelAt(cur)) { ctx.strokeStyle = `rgba(255,214,110,${.6 + .4 * Math.sin(t * 24)})`; ctx.lineWidth = 3; ctx.strokeRect(x + 1.5, y + 1.5, sz - 3, sz - 3); }
    ctx.textAlign = 'left'; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#ffd98a'; ctx.fillText(k, x + 5, y + 15);
    ctx.textAlign = 'right'; ctx.font = 'bold 10.5px "Galmuri11",sans-serif'; ctx.fillStyle = low ? '#ff8a7a' : '#8fd0ff'; ctx.fillText(m.mp, x + sz - 5, y + sz - 5);
  });
  if (p.chain > 0 && p.state === 'move') {
    const s2 = 1 + (G.chainPop || 0) * .3, cx = x0 + 2 * (sz + gap) - gap / 2;
    ctx.save(); ctx.translate(cx, 458); ctx.scale(s2, s2); ctx.textAlign = 'center';
    bigText(`연계 ×${p.chain + 1}  피해 +${Math.round((chainMul(p) - 1) * 100)}%`, 0, 0, 15, '#ffcf6a'); ctx.restore();
  }
  if (!G.duel && !PHH) ['hp', 'mp'].forEach((t, i) => {
    const P = POT[t], n = slot().pot[t], x = W / 2 + 192 + i * 56, y = 482, sz = 44;
    rr(x, y, sz, sz, 8, '#050c0a'); rr(x + 2, y + 2, sz - 4, sz - 4, 7, n ? '#2a2318' : '#171512');
    potionIcon(x + sz / 2, y + sz / 2 + 2, t === 'hp' ? '#ff5a4a' : '#4aa8ff', n ? 1 : .35);
    if (p.potCd > 0) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x + 2, y + 2 + (sz - 4) * (1 - p.potCd), sz - 4, (sz - 4) * p.potCd); }
    if (G.denyK === P.key && G.denyT > 0) { ctx.strokeStyle = `rgba(255,80,60,${G.denyT * 2.5})`; ctx.lineWidth = 3; ctx.strokeRect(x + 1, y + 1, sz - 2, sz - 2); }
    ctx.textAlign = 'left'; ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = '#ffd98a'; ctx.fillText(P.key, x + 4, y + 13);
    ctx.textAlign = 'right'; ctx.font = 'bold 12px "Galmuri11",sans-serif'; ctx.fillStyle = n ? '#fff' : '#ff8a7a'; ctx.fillText('×' + n, x + sz - 4, y + sz - 4);
  });
  ctx.textAlign = 'left'; ctx.font = `bold 20px ${FONT}`; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.6)';
  const dojo = DUNGEON.special === 'dojo', T = G.tower, wl = G.duel ? '결투장' : dojo ? `전직 체험 · ${jobName()}` : T ? `도전의 탑  ${T.f}층${TRULES[T.rule] ? '  · ' + TRULES[T.rule].n : ''}${T.f % 5 === 0 ? '  · 보스' : ''}` : `${DUNGEON.name}${DIFF.id === 'n' ? '' : ' · ' + DIFF.name}  ${G.rooms.filter(r => r.cleared).length} / ${G.rooms.length}`;
  const hy = PHH ? G.duel ? 58 : 66 : 0; if (PHH) ctx.font = `bold 17px ${FONT}`; ctx.strokeText(wl, 18, 34 + hy); ctx.fillStyle = dojo ? jobColor() : '#ffe9c4'; ctx.fillText(wl, 18, 34 + hy);
  if (G.duel) drawDuelHud();
  const tm = G.duel ? '' : dojo ? `초당 피해 ${dojoDps().toLocaleString()}   ·   C 갈래 바꾸기` : `${Math.floor(G.playT / 60)}:${String(Math.floor(G.playT % 60)).padStart(2, '0')}${G.scr && Object.keys(G.scr).length ? '   ·   주문서 ' + SCROLLS.filter(q => G.scr[q.id]).map(q => q.name.replace('의 주문서', '')).join(' · ') : ''}${memMark()}${voidMark()}`;
  ctx.font = 'bold 15px "Galmuri11",sans-serif'; const ty = PHH ? 142 : 56; ctx.strokeText(tm, 18, ty); ctx.fillStyle = '#cfe0d8'; ctx.fillText(tm, 18, ty);
  const boss = G.enemies.find(e => isBoss(e) && !e.dead);
  if (boss) {
    const per = Math.round(boss.maxHp / 8), n = Math.ceil(boss.hp / per), frac = (boss.hp - (n - 1) * per) / per, cols = ['#e04848', '#e08a2e', '#d6c23a', '#4fb04f', '#3f8fd6'];
    const bw = 290, bx = W / 2 - bw / 2, by = 50;   // 둘째 줄 가운데: 맨 윗줄은 던전 이름 · 오른쪽 위 버튼 자리
    rr(bx - 3, by - 3, bw + 6, 22, 5, '#050c0a'); rr(bx, by, bw, 16, 3, n > 1 ? cols[(n - 2) % 5] : '#2a2a2a'); rr(bx, by, bw * frac, 16, 3, cols[(n - 1) % 5]);
    ctx.textAlign = 'left'; ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 4;
    const bn = ETYPES[boss.t].name + (boss.phase ? ` · ${boss.phase + 1}단계` : ''); ctx.strokeText(bn, bx + 6, by + 14); ctx.fillText(bn, bx + 6, by + 14);
    ctx.textAlign = 'right'; ctx.strokeText('×' + n, bx + bw + 40, by + 15); ctx.fillText('×' + n, bx + bw + 40, by + 15);
    // 무력화 게이지: 평소엔 보라색으로 줄어들고, 무력화 중엔 남은 시간이 금색으로 깜빡인다
    const gy = by + 21, broke = boss.brokenT > 0, fr = clamp(broke ? boss.brokenT / BRK.time : (boss.brk ?? brkMax(boss)) / brkMax(boss), 0, 1);
    rr(bx - 3, gy - 2, bw + 6, 10, 3, '#050c0a'); rr(bx, gy, bw, 6, 2, '#2a2236');
    if (fr > .01) rr(bx, gy, bw * fr, 6, 2, broke ? (Math.floor(G.playT * 8) % 2 ? '#fff6a0' : '#ffc83a') : '#b88cff');
    if (broke) { ctx.textAlign = 'center'; ctx.font = `bold 18px ${FONT}`; ctx.lineWidth = 4; ctx.strokeText('무력화!  마음껏 띄우세요', bx + bw / 2, gy + 26); ctx.fillStyle = '#ffd23a'; ctx.fillText('무력화!  마음껏 띄우세요', bx + bw / 2, gy + 26); }
  }
  if (G.combo >= 2) {
    const s = 1 + G.comboPop * .35, a = clamp(G.comboT / .5, 0, 1);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(W - 40, PHH ? 150 : 200); ctx.scale(PHH ? s * .8 : s, PHH ? s * .8 : s); ctx.textAlign = 'right';
    ctx.font = `bold 60px ${FONT}`; ctx.lineWidth = 8; ctx.strokeStyle = '#2a0e04'; ctx.strokeText(G.combo, 0, 0);
    const g = ctx.createLinearGradient(0, -50, 0, 0); g.addColorStop(0, '#fff3b0'); g.addColorStop(1, '#ff8a2a'); ctx.fillStyle = g; ctx.fillText(G.combo, 0, 0);
    ctx.font = `bold 20px ${FONT}`; ctx.lineWidth = 5; ctx.strokeText('COMBO', 0, 26); ctx.fillStyle = '#ffe1a8'; ctx.fillText('COMBO', 0, 26);
    ctx.restore();
  }
  if (G.waveBanner > 0 && G.mode === 'play' && !paused) {
    const a = clamp(Math.min(G.waveBanner * 2, (1.8 - G.waveBanner) * 5), 0, 1), boss2 = G.room.boss;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(-OX, 160, W + 2 * OX, 76);
    ctx.textAlign = 'center'; ctx.font = `bold 46px ${FONT}`; ctx.lineWidth = 7; ctx.strokeStyle = '#2a0e04';
    const x = W / 2 + (1 - a) * 60; ctx.strokeText(G.bannerText, x, 214); ctx.fillStyle = boss2 ? '#ff6a4a' : '#ffe9c4'; ctx.fillText(G.bannerText, x, 214); ctx.restore();
  }
  if (G.lvPop > 0) { // 레벨 업 알림
    const a = clamp(Math.min((2.4 - G.lvPop) * 6, G.lvPop * 2), 0, 1), sc = 1 + Math.max(0, G.lvPop - 2.1) * 1.5;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2, 150); ctx.scale(sc, sc); ctx.textAlign = 'center';
    ctx.font = `bold 34px ${FONT}`; ctx.lineWidth = 7; ctx.strokeStyle = '#3a2204'; ctx.strokeText(`LEVEL UP  Lv${slot().lv}`, 0, 0); ctx.fillStyle = '#ffd84a'; ctx.fillText(`LEVEL UP  Lv${slot().lv}`, 0, 0);
    ctx.restore();
  }
  drawMinimap();
  if (slowMo) { ctx.textAlign = 'left'; ctx.font = `bold 16px ${FONT}`; ctx.fillStyle = '#9fffe0'; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 4; ctx.strokeText('슬로모션 ×0.25 (T)', 18, 80); ctx.fillText('슬로모션 ×0.25 (T)', 18, 80); }
  if (G.tipT > 0 && G.mode === 'play') {
    ctx.save(); ctx.globalAlpha = clamp(Math.min(G.tipT * 2, (3.5 - G.tipT) * 4), 0, 1); ctx.font = 'bold 15px "Galmuri11",sans-serif'; ctx.textAlign = 'center';
    const tw = ctx.measureText(G.tip).width + 36, ty = boss ? 106 : 62; rr(W / 2 - tw / 2, ty, tw, 32, 16, 'rgba(3,10,8,.8)'); ctx.fillStyle = '#ffd98a'; ctx.fillText(G.tip, W / 2, ty + 21); ctx.restore();
  }
  if (G.msgT > 0 && G.mode === 'play') {
    ctx.save(); ctx.globalAlpha = clamp(G.msgT * 2, 0, 1); ctx.textAlign = 'center';
    ctx.font = `bold 26px ${FONT}`; ctx.lineWidth = 6; ctx.strokeStyle = '#06201a'; ctx.strokeText(G.msg, W / 2, 120); ctx.fillStyle = '#9fffe0'; ctx.fillText(G.msg, W / 2, 120); ctx.restore();
  }
  if (G.flashRed > 0) {
    const g = ctx.createRadialGradient(W / 2, 240, 200, W / 2, 240, 560); g.addColorStop(0, 'rgba(200,0,0,0)'); g.addColorStop(1, `rgba(200,0,0,${G.flashRed * .55})`);
    ctx.fillStyle = g; ctx.fillRect(-OX, 0, W + 2 * OX, 470);
  }
}
function panel(alpha) { ctx.fillStyle = `rgba(3,10,8,${alpha})`; ctx.fillRect(-OX, 0, W + 2 * OX, H); }
function fitText(txt, x, y, maxW, size = 13, min = 11, bold = false) {
  const f = s => { ctx.font = `${bold ? 'bold ' : ''}${s}px ${FONT}`; return ctx.measureText(txt).width; };
  let s = size; while (s > min && f(s) > maxW) s -= .5;
  if (f(s) <= maxW) { ctx.fillText(txt, x, y); return; }
  if (PHK && ctx === mctx && f(s) <= maxW * 1.3) { ctx.fillText(txt, x, y, maxW); return; }   // 휴대폰: 글자를 키운 만큼은 살짝 좁혀서
  let t = txt; while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
  ctx.fillText(t + '…', x, y);
}
function bigText(txt, x, y, size, fill, stroke) { ctx.font = `bold ${size}px ${FONT}`; ctx.lineWidth = Math.max(4, size / 7); ctx.strokeStyle = stroke || '#2a0e04'; ctx.strokeText(txt, x, y); ctx.fillStyle = fill; ctx.fillText(txt, x, y); }
const keysGuide = () => [
  ['방향키', '이동 · →→ 달리기'], ['Z', '공격 (연타 3타)'], ['X', '점프'], ['Space', '백스텝'],
  ...['A', 'S', 'D', 'F'].map(k => [k, MOVES[SK[k]].name]),
  ['V', '각성기 (게이지 가득)'], ['↓+Z', '찍기 (쓰러진 적)'], ['Q', '체력 물약'], ['W', '마력 물약'], ['P', '일시정지'], ['R', '다시 시작'], ['Enter', '마을로 (일시정지 중)'], ['C', '캐릭터 바꾸기']
];
function drawKeys(y0) {
  const colW = 210, x0 = W / 2 - colW * 2;
  keysGuide().forEach(([k, v], i) => {
    const x = x0 + (i % 4) * colW, y = y0 + Math.floor(i / 4) * 34;
    ctx.font = `bold 14px ${FONT}`; const kw = Math.max(30, ctx.measureText(k).width + 16);
    rr(x, y - 18, kw, 25, 5, '#173029'); ctx.strokeStyle = '#3b5f55'; ctx.lineWidth = 1.5; ctx.strokeRect(x + .5, y - 17.5, kw - 1, 24);
    ctx.textAlign = 'center'; ctx.fillStyle = '#f4fbf6'; ctx.fillText(k, x + kw / 2, y);
    ctx.textAlign = 'left'; ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = '#cfe0d8'; ctx.fillText(v, x + kw + 8, y);
  });
}
function drawEnd(t) {
  if (G.duel) { drawDuelEnd(t); return; }
  const a = clamp(G.endT / .6, 0, 1); ctx.save(); ctx.globalAlpha = a; panel(.62); ctx.textAlign = 'center';
  if (G.mode === 'clear' && G.result.job) {
    const b = G.result.job, s = 1 + Math.max(0, .7 - G.endT) * 1.2;
    bigText('전직 완료!', W / 2, 120, 46, '#fff1dc');
    ctx.save(); ctx.translate(W / 2, 214); ctx.scale(s, s); bigText(b.name, 0, 0, 76, b.color, '#1a0a2a'); ctx.restore();
    ctx.font = `bold 18px ${FONT}`; ctx.fillStyle = '#e8efe9'; ctx.fillText(`${heroName()} — ${b.desc}`, W / 2, 272);
    ctx.fillStyle = b.color; ctx.fillText(`패시브 「${b.passive.n}」 ${b.passive.d}`, W / 2, 304);
    ctx.font = `15px ${FONT}`; ctx.fillStyle = '#cfe0d8';
    b.skills.forEach(([k, n, d], i) => ctx.fillText(`${k}  ${n} — ${d}`, W / 2, 338 + i * 22));
  } else if (G.mode === 'clear') {
    const r = G.result, rc = { SSS: '#ffe14a', SS: '#ffc23a', S: '#ff9f3a', A: '#7fe08a', B: '#7fc8ff', C: '#c9c9c9', D: '#a0a0a0' }[r.rank];
    bigText(r.mem ? '기억을 찾았다' : 'DUNGEON CLEAR', W / 2, 110, 48, '#fff1dc');
    const s = 1 + Math.max(0, .6 - G.endT) * 1.5; ctx.save(); ctx.translate(W / 2, 236); ctx.scale(s, s); bigText(r.rank, 0, 0, 110, rc, '#2a0e04'); ctx.restore();
    ctx.font = `bold 18px ${FONT}`; ctx.fillStyle = '#e8efe9';
    const tm = `${Math.floor(r.t / 60)}분 ${Math.floor(r.t % 60)}초`;
    ctx.fillText(`${heroName()} · ${jobName()}`, W / 2, 282);
    ctx.fillText(`클리어 시간  ${tm}   ·   최대 콤보  ${r.mc}   ·   맞은 횟수  ${r.h}`, W / 2, 312); ctx.fillStyle = '#ffd84a'; ctx.fillText(`얻은 골드  ${G.gold.toLocaleString()} G  +  랭크 보너스 ${r.bonus} G`, W / 2, 344);
    ctx.fillStyle = '#8fd8ff'; ctx.fillText(`경험치 +${(r.xp || 0).toLocaleString()} (클리어 +${r.xpBonus || 0})   ·   Lv${slot().lv}${r.lvUp ? '  레벨 업!' : ''}`, W / 2, 374);
    const news = [r.mem && `기억 조각 ${r.mem} / 5`, r.memGear && `기억의 선물: ${r.memGear}`, r.gifts && r.gifts.length && `공허의 선물: ${r.gifts.join(' · ')}`, r.rsh && `균열 조각 +${r.rsh}`, r.newBest && '최고 랭크 갱신!', r.unlock && `새 던전 「${r.unlock}」 열림!`, r.unlockD && `「${r.unlockD}」 열림!`].filter(Boolean);
    if (news.length) { ctx.fillStyle = '#9fffe0'; ctx.fillText(news.join('   ·   '), W / 2, 404); }
    if (r.chest) pxDraw('chest', 0, pxFrame('chest', G.endT - .5, 42), 790, 250, .5);
    drawLoot(r.chest ? '마을 장비 창에서 열 수 있어요' : '', 140);
  } else {
    bigText('쓰러졌다…', W / 2, 200, 60, '#ff8a7a');
    ctx.font = `bold 18px ${FONT}`; ctx.fillStyle = '#e8efe9'; ctx.fillText(`최대 콤보  ${G.maxCombo}   ·   버틴 시간  ${Math.floor(G.playT)}초`, W / 2, 262);
    if (DUNGEON.special === 'exam') { ctx.fillStyle = '#ffb0d8'; ctx.fillText('전직 시험 실패 — 아직 아무것도 확정되지 않았어요', W / 2, 292); ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#cfe0d8'; ctx.fillText('R로 다시 도전하거나, 마을에서 다른 갈래를 골라도 돼요', W / 2, 322); }
    else if (G.tower) { const T = G.tower; ctx.fillStyle = '#c89cff'; ctx.fillText(`도전의 탑 ${T.f}층에서 쓰러졌어요   ·   최고 기록 ${slot().tower || 0}층`, W / 2, 292); ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#ffd84a'; ctx.fillText(`이번에 얻은 정수 ${T.ess} · 골드 ${G.gold.toLocaleString()} G는 그대로 가져가요   ·   R ${T.start}층부터 다시`, W / 2, 322); }
    else {
    ctx.fillStyle = '#ffd84a'; ctx.fillText(`주운 골드 ${G.gold.toLocaleString()} G와 경험치 ${(G.xp || 0).toLocaleString()}는 그대로 가져가요`, W / 2, 292);
    ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#cfe0d8'; ctx.fillText('마을에서 장비를 강화하면 더 버틸 수 있어요', W / 2, 322); }
    drawLoot('', 360);
  }
  if (G.endT > 1) { ctx.globalAlpha = .6 + .4 * Math.sin(t * 4); bigText(G.result && G.result.job ? 'Enter 마을로   ·   C 캐릭터 바꾸기' : 'Enter 마을로   ·   R 다시 도전   ·   C 캐릭터 바꾸기', W / 2, 460, 22, '#ffb05a'); }
  ctx.restore();
}
// 이번 판에 얻은 상자: 종류마다 그림과 개수 + 한 줄 설명
function drawLoot(head, y) {
  const L = G.loot || []; if (!L.length && !head) return;
  const kinds = Object.keys(BOX).map(k => [k, L.filter(b => b.k === k).length]).filter(q => q[1]), x0 = 24;
  ctx.save(); ctx.textAlign = 'left'; rr(x0 - 8, y - 22, 236, 32 + (kinds.length ? 48 : 0) + (head ? 20 : 0), 10, 'rgba(3,10,8,.7)');
  ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#ffe39a'; ctx.fillText(`얻은 상자 ${L.length}개`, x0, y);
  kinds.forEach(([k, n], i) => { boxIcon(k, x0 + 14 + i * 56, y + 44, 1.6); ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = BOX[k].col; ctx.fillText('×' + n, x0 + 31 + i * 56, y + 42); });
  if (head) { ctx.fillStyle = '#ffe9c4'; fitText(head, x0, y + (kinds.length ? 68 : 20), 220, 13, 10, true); }
  ctx.restore();
}
function drawPause() {
  panel(.6); ctx.textAlign = 'center'; bigText('일시정지', W / 2, 170, 48, '#fff1dc');
  ctx.font = `bold 16px ${FONT}`; ctx.fillStyle = '#cfe0d8'; ctx.fillText(paused ? 'P를 누르면 이어서 해요 · Enter 마을로 (주운 골드는 챙겨요)' : '게임 화면을 클릭하면 이어서 해요', W / 2, 212);
  if (!PHK) drawKeys(290);
}

