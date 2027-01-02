// 던전 브레이커 — 휴대폰에서 넓게: 확대 막기 · 아이폰 사파리 주소창 접기 · 홈 화면에 추가(저장도 같이)
(() => {
  if (!PHONE) return;
  const root = document.documentElement, IOS = /iPhone|iPod/.test(navigator.userAgent), solo = navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  const el = document.createElement('div'); el.id = 'wide'; let on = false;
  // ① 확대 막기: 사파리는 touch-action만으로는 두 손가락 확대를 안 막아요. 스틱과 단추를 같이 누르면 확대돼 버려서 직접 막아요
  const no = e => { if (e.cancelable) e.preventDefault(); }, opt = { passive: false, capture: true };
  const rolls = n => { for (; n && n.nodeType === 1; n = n.parentElement) { if (n.id === 'wide') return true; if (/^(TEXTAREA|SELECT)$/.test(n.tagName) || n.type === 'range') return true; const o = getComputedStyle(n).overflowY; if ((o === 'auto' || o === 'scroll') && n !== document.body && n !== root) return true; } return false; };
  for (const k of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(k, no, opt);
  document.addEventListener('touchmove', e => { if (e.touches.length > 1 || !rolls(e.target)) no(e); }, opt);
  let last = 0; document.addEventListener('touchend', e => { const now = performance.now(), quick = now - last < 350; last = now; audioInit(); if (quick && !(e.target.closest && e.target.closest('input,textarea,select,a,#wide,.ui,.turn,#du,#au,#bk,#op,#move'))) no(e); }, opt);
  document.addEventListener('dblclick', no, opt);
  // 그래도 확대된 채면 되돌려요
  const vp = document.querySelector('meta[name=viewport]'), base = vp.content, vv = window.visualViewport; let fixT = 0;
  const unzoom = () => { if (!vv || phTyping() || !(vv.scale > 1.02)) return; clearTimeout(fixT); fixT = setTimeout(() => { if (phTyping() || !(vv.scale > 1.02)) return; vp.content = base.replace(/,? *(initial|maximum|minimum)-scale=[\d.]+/g, '') + ',initial-scale=1,minimum-scale=1,maximum-scale=1'; setTimeout(() => { vp.content = base; fit(); }, 120); }, 120); };
  if (vv) { vv.addEventListener('resize', () => { unzoom(); if (!phTyping() && vv.scale < 1.02) fit(); }); vv.addEventListener('scroll', unzoom); }
  document.getElementById('nameIn').addEventListener('blur', () => setTimeout(unzoom, 300));
  if (!IOS) return;
  // ② 아이폰: 화면을 쓸어 올리면 사파리 주소창이 접혀요. 홈 화면에 추가하면 아예 없어요
  const man = document.querySelector('link[rel=manifest]'); if (man) man.remove();   // 있으면 홈 화면이 늘 첫 주소로 열려서, 저장을 못 실어 가요
  const short = () => Math.min(screen.width, screen.height), tight = () => innerWidth > innerHeight && innerHeight < Math.min(short(), innerWidth / 2) * .9;
  el.innerHTML = `<div class="card"><b>화면을 더 넓게 써요</b>
    <p><i>1</i><span><em>여기를 위로 쓸어 올려요</em><br>주소창이 접히고 게임이 커져요</span><u>↑</u></p>
    <p><i>2</i><span>가장 넓게: 사파리의 <em>공유 단추 → 홈 화면에 추가</em><br>그 아이콘으로 열면 주소창이 없어요. 지금 캐릭터도 같이 가요</span></p>
    <button type="button" class="no">그냥 할게요</button></div>`;
  document.getElementById('stage').after(el);
  const close = keep => { on = false; el.classList.remove('on'); if (!keep) { root.classList.remove('tall'); scrollTo(0, 0); } setTimeout(fit, 60); };
  const open = () => { on = true; el.classList.add('on'); root.classList.add('tall'); carry(); };
  el.querySelector('.no').addEventListener('click', () => { audioInit(); close(false); });
  let h0 = innerHeight, w0 = innerWidth; const grown = () => { if (innerWidth !== w0) { w0 = innerWidth; h0 = innerHeight; } if (on && innerWidth > innerHeight && innerHeight > h0 + 24) close(true); if (!on || innerHeight < h0) h0 = innerHeight; };
  addEventListener('resize', grown); addEventListener('scroll', () => setTimeout(grown, 250), { passive: true });
  addEventListener('orientationchange', () => setTimeout(fit, 500));
  window.wideOpen = () => { if (solo || window.self !== window.top) return false; open(); return true; };
  // ③ 저장 싣기: 홈 화면 앱은 저장 칸이 따로예요. 주소 끝(#save=)에 저장 코드를 달아 두면 아이콘이 그 주소를 기억해요. # 뒤는 서버로 안 가요
  async function carry() { try { if (!SAVE.slots.length || OP_REAL) return; const c = await bkEncode(saveOut()); if (c.length < 60000) history.replaceState(null, '', '#save=' + c); } catch (e) {} }
  const got = (location.hash.match(/^#save=(.+)/) || [])[1];
  if (got) {
    if (!SAVE.slots.length) bkDecode(decodeURIComponent(got)).then(ns => { if (ns && ns.slots && ns.slots.length && !SAVE.slots.length) bkApply(ns); }).catch(() => {});
    if (!solo) history.replaceState(null, '', location.pathname + location.search);
  }
  // 처음 한 번만 저절로
  let seen = false; try { seen = !!(sessionStorage.getItem('db_wide_seen')); sessionStorage.setItem('db_wide_seen', '1'); } catch (e) {}
  if (!seen && !solo && window.self === window.top) setTimeout(() => { if (tight() && scene === 'title') open(); }, 300);
})();
