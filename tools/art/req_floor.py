# 11-4 ⑨ 바닥 함정 그림 요청서: 긴 용암 웅덩이 · 둥근 용암 · 긴 빙판 · 둥근 빙판 (4장)
# 쓰는 법: python3 tools/art/req_floor.py <저장소> <출력 pdf>   (참고 화면이 없으면 게임을 띄워 찍어요)
#          python3 tools/art/req_floor.py --check <pdf>          (요청서 점검, 틀리면 exit 1)
# 저장 이름: floor_lava_long.png · floor_lava_round.png · floor_ice_long.png · floor_ice_round.png
#   → 받으면 모서리 · 가장자리 · 가운데로 잘라 어떤 크기 웅덩이에도 늘려 붙여요 (설계 docs/superpowers/specs/2026-12-18-floor-hazard-art-design.md)
import sys, os, re, json, html, subprocess

SAVES = ['floor_lava_long.png', 'floor_lava_round.png', 'floor_ice_long.png', 'floor_ice_round.png']
BAD = ['던전앤파이터', 'Dungeon Fighter', 'DNF', 'Dungeon & Fighter']

def check(pdf):
    bad = []
    if not os.path.exists(pdf): print('FAIL', ['PDF 없음: ' + pdf]); sys.exit(1)
    txt = subprocess.run(['pdftotext', '-layout', pdf, '-'], capture_output=True, text=True).stdout
    one = re.sub(r'\s+', ' ', txt)   # 줄바꿈으로 끊긴 말도 찾게
    pages = int(re.search(r'Pages:\s+(\d+)', subprocess.run(['pdfinfo', pdf], capture_output=True, text=True).stdout).group(1))
    imgs = len([l for l in subprocess.run(['pdfimages', '-list', pdf], capture_output=True, text=True).stdout.splitlines()[2:] if l.strip()])
    for s in SAVES:
        if s not in one: bad.append('files: 저장 이름 없음 ' + s)
    if pages < 5: bad.append(f'pages: {pages}쪽 (5쪽 이상)')
    if imgs < 2: bad.append(f'refs: 그림 {imgs}개 (참고 화면 2개 이상)')
    if one.count('foreshortened') < 4: bad.append('persp: foreshortened ' + str(one.count('foreshortened')))
    if '#FF00FF' not in one or one.count('no glow outside') < 4: bad.append('edge: #FF00FF · no glow outside ' + str(one.count('no glow outside')))
    for s in ('floor_lava_long.png', 'floor_ice_long.png'):
        seg = one.rsplit(s, 1)[-1][:1500] if s in one else ''   # 카드의 저장 이름 바로 뒤가 그 프롬프트 (목록 표 이름은 줄바꿈으로 끊길 수 있음)
        if 'edges must be straight' not in seg: bad.append('straight: 긴 웅덩이 프롬프트에 곧은 가장자리 없음 ' + s)
    if one.count('do not draw any character') < 4: bad.append('nochar: ' + str(one.count('do not draw any character')))
    for b in BAD:
        if b in one: bad.append('names: 다른 게임 이름 ' + b)
    print('FAIL' if bad else 'OK', bad, f'({pages}쪽, 그림 {imgs}개)')
    sys.exit(1 if bad else 0)

if __name__ == '__main__' and sys.argv[1] == '--check': check(sys.argv[2])

# ───────── 만들기 ─────────
if __name__ == '__main__':
    from PIL import Image, ImageDraw
    REPO, OUT = sys.argv[1], sys.argv[2]
    E = html.escape; WORK = '/tmp/req_floor'; os.makedirs(WORK, exist_ok=True)
    REF = {'ice': os.path.join(REPO, 'art/ref/참고_바닥함정_얼음.png'), 'lava': os.path.join(REPO, 'art/ref/참고_바닥함정_용암.png')}
    # 참고 화면: 적 없이 주인공 한 명, 방 웅덩이 둘 + 둥근 웅덩이 하나, 웅덩이 자리는 빨간 선
    SHOT = {'ice': ('ice', 'i1', 680, 'ice'), 'lava': ('lava', 'l2', 730, 'lava')}
    need = [k for k in REF if not os.path.exists(REF[k])]
    if need:
        js = """const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } }); const out = {};
  await pg.goto('file://%s/index.html'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); });
  for (const [k, [dg, rid, px]] of Object.entries(%s)) {
    await pg.reload(); await pg.waitForTimeout(900);
    out[k] = await pg.evaluate(([dg, rid, px]) => {
      SAVE.cur = 0; useSlot(0); TOWN.dg = DUNGEONS.findIndex(d => d.id === dg); TOWN.diff = 0; newGame();
      const r = { ...DUNGEON.rooms.find(q => q.id === rid), cleared: false, visited: false }; G.rooms.push(r); enterRoom(r);
      G.tut = null; for (const e of G.enemies) { e.dead = true; e.deadT = 9; }
      const p = G.p; p.x = px; p.y = 350; p.ivx = 0; p.ivy = 0; p.face = 1;
      const spot = { x: px + 150, y: 432, r: 58 };
      if (dg === 'ice') iceSpot(spot.x, spot.y, spot.r, 999); else G.lava.push({ x: spot.x, y: spot.y, r: spot.r, life: 999, t: 1, seed: 7 });
      for (const el of document.querySelectorAll('button')) el.style.visibility = 'hidden';
      return { spot };
    }, [dg, rid, px]);
    await pg.waitForTimeout(2500); G0 = await pg.evaluate(() => ({ camX: G.camX, rects: (G.ice.length ? G.ice : G.lava).filter(q => !q.r).map(q => [q.x0, q.x1, q.y0, q.y1]) }));
    Object.assign(out[k], G0); await pg.screenshot({ path: '%s/shot_' + k + '.png' });
  }
  console.log(JSON.stringify(out)); await b.close(); })();""" % (os.path.abspath(REPO), json.dumps({k: SHOT[k][:3] for k in need}), WORK)
        jp = os.path.join(WORK, 'shot.js'); open(jp, 'w').write(js.replace('G0 = await', 'const G0 = await'))
        info = json.loads(subprocess.run(['node', jp], check=True, capture_output=True, text=True).stdout.strip().splitlines()[-1])
        for k, v in info.items():
            im = Image.open(os.path.join(WORK, f'shot_{k}.png')).convert('RGB'); d = ImageDraw.Draw(im); cx = v['camX']
            for x0, x1, y0, y1 in v['rects']: d.rectangle([x0 - cx, y0, x1 - cx, y1], outline=(255, 30, 30), width=3)
            s = v['spot']; d.ellipse([s['x'] - s['r'] - cx, s['y'] - s['r'] * .45, s['x'] + s['r'] - cx, s['y'] + s['r'] * .45], outline=(255, 30, 30), width=3)
            im.crop((0, 96, 960, 472)).save(REF[k]); print('참고 화면', REF[k])
    src103 = open(os.path.join(REPO, 'tools/art/req103.py'), encoding='utf-8').read()
    css = re.search(r"H = \['''(.*?)'''\]", src103, re.S).group(1)
    css = css.replace('.cb{padding:8px 10px}', '.cb{padding:8px 10px}.ref{text-align:center;font-size:8.5pt;color:#55607a;margin-bottom:8px}.ref img{max-width:100%;border:1px solid #cdd5e3;border-radius:4px;margin-bottom:3px}.card{page-break-before:always}')
    HEAD = ("A single pixel art floor decal for an original 2D side-scrolling beat 'em up action RPG.\n"
            "The attached image is a screenshot of the game: the red outlines show where this decal lies on the floor. Match its pixel size, outline, shading and colors.\n"
            "Inside the red outlines the game now shows only a plain placeholder shape: do NOT copy it, draw a real detailed pixel art decal instead.\n"
            "The camera looks at the floor from a low side angle, so the floor plane is foreshortened: the decal lies flat on the ground and looks squashed vertically (NOT seen from straight above).\n")
    END = ("Hard pixel edge against the background: no glow outside the rim, no shadow, no sparks, no smoke, no steam around it.\n"
           "Strict pixel art: hard square pixels, no anti-aliasing, no blur, limited palette.\n"
           "Solid flat magenta background (#FF00FF) around the decal. Only the decal: do not draw any character, no walls, no floor tiles around it, no text, no frame.")
    LONG = ("Shape: a wide rounded rectangle about 4 times wider than tall, filling most of the image width.\n"
            "The top and bottom edges must be straight and level along the middle half (only the four corners are rounded), so the middle can be repeated to make it longer.\n")
    ROUND = "Shape: a flat oval about 2.2 times wider than tall, centered, with a slightly irregular but closed outline.\n"
    cards = [
        ('용암', '방에 깔린 긴 용암 웅덩이', '모서리 · 가장자리 · 가운데로 잘라 방마다 크기에 맞춰 늘려요 (폭 160~660, 높이 66~162)', 'lava', 'floor_lava_long.png',
         HEAD + "Subject: a long pool of molten lava sunk into the stone floor of a volcanic cavern.\n" + LONG +
         "Rim: a thick border of black cooled lava crust and dark volcanic rock, about one tenth of the pool height, with thin glowing orange cracks.\n"
         "Inside: bright molten lava from deep orange to yellow, with a few darker cooling streaks and a few small bubbles. The lava stays inside the rim.\n" + END),
        ('용암', '잠깐 생기는 둥근 용암', '용암 폭탄 · 분출 자국 — 크기에 맞춰 그대로 줄여요', 'lava', 'floor_lava_round.png',
         HEAD + "Subject: a small round puddle of molten lava left on the stone floor after a magma blast.\n" + ROUND +
         "Rim: black cooled lava crust with a few glowing orange cracks.\nInside: bright orange to yellow molten lava with one or two bubbles.\n" + END),
        ('빙판', '방에 깔린 긴 빙판', '모서리 · 가장자리 · 가운데로 잘라 방마다 크기에 맞춰 늘려요 (폭 210~520, 높이 80~162)', 'ice', 'floor_ice_long.png',
         HEAD + "Subject: a long sheet of slippery ice frozen onto the stone floor of an ice cave.\n" + LONG +
         "Rim: a thin edge of white packed snow and frost, about one twelfth of the sheet height.\n"
         "Inside: smooth pale sky-blue ice with a few darker blue cracks and faint white light reflections, drawn with solid pixels (no transparency).\n" + END),
        ('빙판', '잠깐 생기는 둥근 빙판', '얼음 적의 마법 자국 — 크기에 맞춰 그대로 줄여요', 'ice', 'floor_ice_round.png',
         HEAD + "Subject: a small round patch of ice left on the stone floor by a frost spell.\n" + ROUND +
         "Rim: white frost and snow.\nInside: pale sky-blue ice with one or two darker cracks and a small white reflection.\n" + END),
    ]
    f = lambda p: 'file://' + os.path.abspath(p)
    H = [css, f'''<div class="hero"><small>던전 브레이커 · 완성도 ⑨ · 2026-12-18</small><h1>바닥 함정 그림 요청서</h1>
<p>얼음 동굴의 <b>빙판</b>과 용암 심연의 <b>용암 웅덩이</b>가 지금은 코드 도형이라 도트 배경 위에서 메뉴 창처럼 보여요. 배경과 같은 도트 그림으로 바꿀 거예요.</p>
<div class="pills"><span class="pill"><b>2</b>용암</span><span class="pill"><b>2</b>빙판</span><span class="pill"><b>{len(cards)}</b>장 합계</span></div></div>
<h2>뽑는 방법</h2><ol>
<li>그림마다 <b>새 대화</b>에서, 카드에 있는 <b>참고 화면을 첨부</b>하고 영어 프롬프트를 그대로 붙여 넣어요. (참고 화면 파일: <code>art/ref/참고_바닥함정_용암.png</code> · <code>art/ref/참고_바닥함정_얼음.png</code>)</li>
<li><b>긴 웅덩이 2장</b>은 위아래 가장자리 가운데가 <b>곧은지</b> 봐 주세요. 구불구불하면 다시 뽑아요 — 가운데를 되풀이해 늘려 붙이거든요.</li>
<li>바닥을 <b>위에서 똑바로 내려다본</b> 그림(납작하지 않음)이면 <code>Much flatter, seen from a low side angle.</code> 를 붙여 다시 뽑아요.</li>
<li>바탕이 자홍색(#FF00FF)이고, 테두리 밖으로 빛 · 연기가 번지지 않았는지 봐 주세요.</li>
<li>다 모아 zip으로 보내 주세요. 저장 이름을 못 맞춰도 카드 순서대로면 제가 맞춰요.</li></ol>
<div class="box"><b>저작권:</b> 모두 우리 게임만의 그림이에요. 다른 게임의 그림 · 이름을 참고 이미지로 넣지 말아 주세요.</div>
<h2>지금 모습</h2><div class="ref"><img src="{f(REF['lava'])}"><br>용암 심연 — 빨간 선이 용암 자리 (지금은 주황 둥근 네모)</div>
<div class="ref"><img src="{f(REF['ice'])}"><br>얼음 동굴 — 빨간 선이 빙판 자리 (지금은 반투명 둥근 네모)</div>
<h2>목록</h2><table><tr><th>#</th><th>종류</th><th>내용</th><th>어디에 쓰나요</th><th>저장 이름</th></tr>''']
    for i, (kind, what, use, ref, save, p) in enumerate(cards, 1): H.append(f'<tr><td>{i}</td><td>{kind}</td><td>{E(what)}</td><td>{E(use)}</td><td>{save}</td></tr>')
    H.append('</table>')
    for i, (kind, what, use, ref, save, p) in enumerate(cards, 1):
        H.append(f'''<div class="card"><div class="ch"><span class="tag r1">{i}. {kind}</span><b>{E(what)}</b></div>
<div class="cb"><div class="ref"><img src="{f(REF[ref])}"><br>첨부: {os.path.basename(REF[ref])}</div><div class="meta">저장 이름 <code>{save}</code> · {E(use)}</div><pre>{E(p)}</pre></div></div>''')
    H.append('<h2>받은 다음</h2><p>받은 그림을 모아서 보내 주세요. 배경 지우기 · 자르기 · 크기 맞추기 · 붙이기는 제가 해요.</p></body></html>')
    hp = os.path.join(WORK, 'req.html'); open(hp, 'w').write('\n'.join(H))
    js = f"""const {{ chromium }} = require('playwright');
(async () => {{ const b = await chromium.launch(); const p = await b.newPage(); await p.goto('file://{hp}'); await p.waitForTimeout(500);
await p.pdf({{ path: {json.dumps(os.path.abspath(OUT))}, format: 'A4', printBackground: true, margin: {{ top: '14mm', bottom: '14mm', left: '13mm', right: '13mm' }} }}); await b.close(); }})();"""
    jp = os.path.join(WORK, 'pdf.js'); open(jp, 'w').write(js); subprocess.run(['node', jp], check=True); print('PDF', OUT, len(cards))
