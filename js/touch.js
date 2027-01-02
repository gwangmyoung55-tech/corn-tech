// 던전 브레이커 — 모바일 터치 조작
// 왼쪽: 이동 스틱 (끝까지 밀면 달리기) · 오른쪽: 공격 · 점프 · 회피 · 스킬 · 각성 · 물약 · 일시정지
// 키보드와 같은 길(keys · pressed)로 들어가서 게임 규칙은 하나도 바뀌지 않아요.
(() => {
  const isTouch = PHONE;
  const box = document.getElementById('box');
  const pad = document.createElement('div'); pad.id = 'touch'; pad.setAttribute('aria-hidden', 'true');
  pad.innerHTML = `
    <div class="stick"><div class="base"><div class="knob"></div></div></div>
    <div class="btns">
      <button data-k="atk" class="big">공격</button>
      <button data-k="jump" class="mid j">점프</button>
      <button data-k="dodge" class="mid d">회피</button>
      <button data-k="A" class="sk s1">A</button><button data-k="S" class="sk s2">S</button>
      <button data-k="D" class="sk s3">D</button><button data-k="F" class="sk s4">F</button>
      <button data-k="awk" class="sk awk">각성</button>
      <button data-k="menu" class="mid vm">메뉴</button>
      <button data-k="bag" class="mid vb">가방</button>
    </div>
    <div class="top"><button data-k="Q" class="sm">Q 체력</button><button data-k="W" class="sm">W 마력</button><button data-k="pause" class="sm">일시정지</button></div>
    <div class="menu"><button data-k="pause">계속하기</button><button data-k="start">마을로</button><button data-k="restart">다시 시작</button><button data-k="char">캐릭터 바꾸기</button><button data-k="opt">설정</button></div>
    <div class="turn"><b>가로 화면에서 해요</b><button type="button" class="go">전체 화면으로 하기</button><span>휴대폰을 옆으로 돌려도 돼요</span><span class="tip">공유 → 홈 화면에 추가로 열면 주소창 없이 꽉 차요</span></div>`;
  box.appendChild(pad); const fsOk = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const down = k => {
    hasFocus = true; audioInit();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
  };
  const up = k => keys.delete(k);
  // 버튼
  const turn = pad.querySelector('.turn'); document.getElementById('stage').appendChild(turn); turn.classList.toggle('no', !fsOk); turn.querySelector('.go').addEventListener('click', () => { audioInit(); fsGo(); });
  for (const b of pad.querySelectorAll('button')) {
    const k = b.dataset.k;
    b.addEventListener('pointerdown', ev => { ev.preventDefault(); b.setPointerCapture(ev.pointerId); b.classList.add('on'); down(k); });
    const end = ev => { b.classList.remove('on'); up(k); };
    b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end); b.addEventListener('lostpointercapture', end);
    b.addEventListener('contextmenu', ev => ev.preventDefault());
  }
  // 이동 스틱
  const stick = pad.querySelector('.stick'), base = pad.querySelector('.base'), knob = pad.querySelector('.knob');
  let sid = null, ox = 0, oy = 0, far = 0;
  const DIRS = ['left', 'right', 'up', 'down'];
  const setDir = (dx, dy) => {
    const R = base.offsetWidth / 2, dz = R * .28, want = new Set();
    if (dx < -dz) want.add('left'); if (dx > dz) want.add('right');
    if (dy < -dz) want.add('up'); if (dy > dz) want.add('down');
    for (const d of DIRS) { if (want.has(d)) { if (!keys.has(d)) down(d); } else if (keys.has(d)) up(d); }
    // 끝까지 밀면 달리기 (키보드의 →→ 와 같아요)
    const f = Math.abs(dx) > R * .8 ? Math.sign(dx) : 0;
    if (f && f !== far) runReq = f;
    far = f;
    const l = Math.min(R, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
    knob.style.transform = `translate(${Math.cos(a) * l}px, ${Math.sin(a) * l}px)`;
  };
  let tap = null;   // 마을에서 스틱 자리를 톡 누르면 그 자리를 누른 것으로 (주민 · 문)
  stick.addEventListener('pointerdown', ev => {
    tap = { x: ev.clientX, y: ev.clientY, t: performance.now() };
    ev.preventDefault(); sid = ev.pointerId; stick.setPointerCapture(sid);
    const r = stick.getBoundingClientRect(); ox = ev.clientX; oy = ev.clientY;
    base.style.left = (ox - r.left) + 'px'; base.style.top = (oy - r.top) + 'px'; base.classList.add('on');
    setDir(0, 0);
  });
  stick.addEventListener('pointermove', ev => { if (ev.pointerId === sid) setDir(ev.clientX - ox, ev.clientY - oy); });
  const release = ev => { if (ev.pointerId !== sid) return; sid = null;
    if (ev.type === 'pointerup' && tap && scene === 'town' && !TOWN.open && !TALK && performance.now() - tap.t < 260 && Math.hypot(ev.clientX - tap.x, ev.clientY - tap.y) < 9) villageClick(...cvAt(ev, !viewWide()));
    tap = null; far = 0; for (const d of DIRS) up(d); knob.style.transform = ''; base.classList.remove('on'); base.style.left = ''; base.style.top = ''; };
  stick.addEventListener('pointerup', release); stick.addEventListener('pointercancel', release); stick.addEventListener('lostpointercapture', release);
  // 화면에 따라 보이기: 던전 안에서만, 일시정지면 메뉴
  let shown = isTouch;
  addEventListener('touchstart', () => { shown = true; }, { passive: true, once: true });
  const tick = () => {
    const inGame = shown && scene === 'game' && G;
    const inVil = shown && scene === 'town' && !TOWN.open && !VT.ask;   // 걷는 마을: 스틱 · 말 걸기 · 메뉴만
    pad.classList.toggle('show', !!(inGame || inVil) && !OPT_OPEN && !TALK && !MIR && !mqOn());
    pad.classList.toggle('town', !!inVil); pad.classList.toggle('quiet', memQuiet()); pad.classList.toggle('lock', voidLock());
    const ab = pad.querySelector('.big'), at = inVil ? (!VT.near ? (petNear() ? '쓰다듬기' : '…') : VT.near.folk ? '말 걸기' : VT.near.to === 'street' ? '나가기' : VT.near.to ? '들어가기' : '보기') : inGame && mathNear() ? '열기' : '공격'; if (ab.textContent !== at) ab.textContent = at;
    pad.classList.toggle('paused', !!(inGame && !OPT_OPEN && (paused || (G.mode !== 'play'))));
    pad.classList.toggle('over', !!(inGame && G.mode !== 'play'));
    turn.classList.toggle('on', shown && innerHeight > innerWidth && !duIsOpen());
    if (inGame) {
      const full = G.p.awk >= 100; pad.querySelector('.awk').classList.toggle('ready', full);
      for (const k of ['A', 'S', 'D', 'F']) { const b = pad.querySelector('.s' + ' A S D F'.split(' ').indexOf(k)); b.classList.toggle('cd', G.p.cds[k] > 0); }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();
