# 장비 아이콘 2차 그림 요청서 — 용린 · 성좌 단계 14칸 + 장갑 5칸 + 허리띠 5칸 = 9장 24칸
# 쓰는 법: python3 tools/art/req_gear2.py <저장소> <출력 pdf>
#          python3 tools/art/req_gear2.py --check <pdf>      (요청서 점검, 틀리면 exit 1)
# 참고 그림 art/ref/참고_장비_<칸>.png 은 art/gear/의 1차 원본에서 만들어요 (없을 때만).
# 받으면: img/gear.png를 5칸 × 9줄(96px)로 늘리고(새 줄 glove · belt), render.js GEAR_ROW에 두 줄을 더하고 gearIcon의 Math.min(2, …)를 4로 바꿔요.
import sys, os, base64, html, subprocess, tempfile

BAD = ['던전앤파이터', 'Dungeon Fighter', 'DNF', 'Dungeon & Fighter']
DRAGON = "deep muted green dragon scales with dark bronze edges"
STAR = "deep indigo-blue metal with thin pale-gold inlaid lines joining small gold star studs, like a constellation map"
NUM = {2: 'two', 5: 'five'}
def icons(n, items, match, order):
    return (f"Pixel art item icons for an original 2D side-scrolling action RPG.\n"
            f"Draw exactly {n} ({NUM[n]}) separate item icons in a single horizontal row, read left to right.\n"
            "Each icon is a single object only (a pair counts as one object), centered in its own square area of the same size, with wide empty gaps between the icons.\n"
            "Show the objects at a slight 3/4 angle, large and readable, filling most of their square.\n"
            + match + order + "Icons: " + items + ".\n"
            "Real material colors only: no glow, no aura, no magic sparkles, no colored frames, no boxes, no card borders (the game adds a frame in the item rarity color).\n"
            "Strict pixel art: hard square pixels, 1-pixel dark outline around each object, no anti-aliasing, no blur, no gradients, limited palette.\n"
            "Solid flat magenta background (#FF00FF). No text, no numbers, no labels, no grid lines, no ground shadows, no hands, no characters.")
def two(a, b, what):
    return icons(2, f"1 {a}, 2 {b}",
                 f"The attached image shows the three lower tiers of the same {what}. Match its pixel size, outline thickness, drawing angle and object size. Do not redraw those three.\n",
                 "These are tiers 4 and 5: both must look clearly finer than the best one in the attached image, and icon 2 finer than icon 1.\n")
def five(items, what):
    return icons(5, items,
                 f"The attached image shows other equipment of the same game. Match only its pixel size, outline thickness, shading and materials. Do not draw boots, draw {what}.\n",
                 "Each icon must look a little stronger and finer than the one before it (1 = poor, 5 = legendary).\n")
# (묶음, 이름, 아이콘(왼쪽부터), 저장 이름, 참고 칸, 칸 수, 프롬프트)
ITEMS = [
  ('무기', '아렌 무기 · 장검', '장검 Ⅳ(용린) · 장검 Ⅴ(성좌)', 'gear2_wpn_aren.png', 'wpn_aren', 2, two(
    f"a heavy knight's longsword with a bright steel blade, a dark bronze crossguard shaped like two curved dragon horns and a grip wrapped in {DRAGON}",
    f"a majestic longsword with a silver blade, a fuller inlaid with tiny gold stars, and a crossguard and pommel of {STAR}", 'longsword')),
  ('무기', '무진 무기 · 태도', '태도 Ⅳ(용린) · 태도 Ⅴ(성좌)', 'gear2_wpn_mujin.png', 'wpn_mujin', 2, two(
    f"a long single-edged curved sword with a bright blade, a round dark bronze guard carved like a coiled dragon and a handle covered in {DRAGON}",
    f"a majestic long single-edged curved sword with a mirror-bright blade, a star-shaped gold guard and a handle of {STAR}, with a short pale-gold cord", 'curved sword')),
  ('무기', '세린 무기 · 장궁', '장궁 Ⅳ(용린) · 장궁 Ⅴ(성좌)', 'gear2_wpn_serin.png', 'wpn_serin', 2, two(
    f"a strong recurve longbow of dark wood, its limbs plated with {DRAGON} and its tips shaped like small bronze horns, strung, no arrow",
    f"a majestic recurve longbow with limbs of {STAR} and a small gold star at each tip, strung, no arrow", 'longbow')),
  ('방어구 · 장신구', '투구 (머리)', '용린 투구 · 성좌 왕관', 'gear2_head.png', 'head', 2, two(
    f"a closed helmet covered in {DRAGON}, with two short swept-back bronze horns",
    f"an open royal crown of {STAR}, with five slim points each ending in a small gold star", 'headgear')),
  ('방어구 · 장신구', '갑옷 (몸)', '용린 갑옷 · 성좌 갑주', 'gear2_body.png', 'body', 2, two(
    f"a chest armor of overlapping {DRAGON}, with bronze shoulder plates and a leather belt",
    f"a noble full chest armor of {STAR}, with layered shoulder plates and one large gold star on the chest", 'body armor')),
  ('방어구 · 장신구', '신발 (발)', '용린 장화 · 성좌 장화', 'gear2_feet.png', 'feet', 2, two(
    f"a pair of tall boots covered in {DRAGON}, with bronze toe caps shaped like claws",
    f"a pair of noble tall armored boots of {STAR}, with a small gold star on each knee plate", 'footwear')),
  ('방어구 · 장신구', '장신구', '용린 부적 · 성좌 목걸이', 'gear2_acc.png', 'acc', 2, two(
    "a talisman made of one large deep green dragon scale in a dark bronze rim, hanging on a red cord with a tassel",
    "a fine gold necklace whose pendant is a round deep indigo gem inlaid with small gold stars joined by thin lines", 'accessories')),
  ('장갑 · 허리띠 (새 칸)', '장갑', '천 장갑 · 가죽 장갑 · 강철 장갑 · 용린 장갑 · 성좌 장갑', 'gear2_glove.png', 'feet', 5, five(
    "1 a pair of simple beige cloth gloves with a few stitches, 2 a pair of brown leather gloves with a wrist strap, 3 a pair of steel plate gauntlets, "
    f"4 a pair of gauntlets covered in {DRAGON} with short bronze claws, 5 a pair of noble gauntlets of {STAR}", 'gloves only, always as an empty pair, with no arms inside')),
  ('장갑 · 허리띠 (새 칸)', '허리띠', '끈 허리띠 · 가죽 허리띠 · 쇠 허리띠 · 용린 허리띠 · 성좌 허리띠', 'gear2_belt.png', 'feet', 5, five(
    "1 a simple belt of twisted beige rope tied in a knot, 2 a brown leather belt with a plain brass buckle, 3 a wide belt of linked iron plates with a square iron buckle, "
    f"4 a wide belt covered in {DRAGON} with a bronze buckle shaped like a dragon eye, 5 a noble wide belt of {STAR} with a large gold star buckle", 'belts only, each one closed in a loop and seen slightly from above')),
]
REF = 'art/ref/참고_장비_%s.png'
def b64(p): return 'data:image/png;base64,' + base64.b64encode(open(p, 'rb').read()).decode()
def main(repo, out):
    for k in {i[4] for i in ITEMS}:
        p = os.path.join(repo, REF % k)
        if not os.path.exists(p):
            from PIL import Image
            Image.open(os.path.join(repo, f'art/gear/gear_{k}.webp')).convert('RGB').save(p)
    H = ["""<meta charset=utf8><style>@page{size:A4;margin:13mm}body{font:12.5px/1.6 'Noto Sans CJK KR','NanumGothic',sans-serif;color:#222}h1{font-size:23px;margin:0 0 6px}h2{font-size:17px;border-bottom:2px solid #c96a2a;margin:18px 0 8px;break-after:avoid}
.it{border:1px solid #ddd;border-radius:8px;padding:9px 12px;margin:0 0 11px;break-inside:avoid}.it b{font-size:14px}.s{color:#b04a10;font-weight:700}.ref{color:#555;font-size:11.5px}pre{white-space:pre-wrap;word-break:break-word;background:#f5f3ef;border-radius:6px;padding:8px;font:10.5px/1.5 'DejaVu Sans Mono',monospace;margin:6px 0 0}img{border-radius:6px}.it img{height:88px;display:block;margin-top:5px}li{margin:3px 0}.now{display:flex;gap:18px;align-items:center}.now img{height:300px;background:#26303e;padding:6px}</style>"""]
    H.append(f"<h1>던전 브레이커 · 장비 아이콘 2차 그림 요청서 ({len(ITEMS)}장 · {sum(i[5] for i in ITEMS)}칸)</h1>")
    H.append(f"<div class=now><img src='{b64(os.path.join(repo, 'img/gear.png'))}'><div><p>왼쪽이 지금 있는 아이콘이에요. 장비는 5단계인데 그림은 3단계까지만 있어서, <b>용린(Ⅳ)</b>과 <b>성좌(Ⅴ)</b> 장비가 Ⅲ단계 그림을 같이 쓰고 있어요. <b>장갑 · 허리띠</b>는 그림이 하나도 없어요.</p><ul><li><b>용린</b> (장비 레벨 16~30): 짙은 초록 용 비늘 + 어두운 청동</li><li><b>성좌</b> (장비 레벨 31~40): 남색 금속 + 금색 별자리 무늬</li></ul><p>아홉 장이 모두 이 두 가지 색을 따라야 한 세트처럼 보여요.</p></div></div>")
    H.append("<h2>뽑는 방법</h2><ol><li>그림 한 장에 <b>새 채팅 하나</b>를 써요.</li><li>항목에 적힌 <b>참고 그림</b>을 첨부하고, 회색 상자의 영어 글을 그대로 붙여 넣어요. 참고 그림은 저장소의 <b>art/ref</b> 폴더에 있어요.</li><li>받은 그림은 <b class=s>저장 이름</b>으로 저장해요.</li></ol>"
             "<h2>이럴 땐 다시 뽑아요</h2><ul><li>아이콘 수가 다를 때 (1~7번은 2개, 8 · 9번은 5개) → 글 끝에 <b>Exactly 2 icons, no more, no less.</b> (8 · 9번은 5)를 붙여요.</li><li>테두리 · 빛 · 반짝이가 생겼을 때 → <b>No frame, no glow, plain magenta background.</b>를 붙여요. 등급 색은 게임이 입혀요.</li><li>뒤가 자홍색(#FF00FF)이 아니거나, 아이콘끼리 붙었거나, 글자 · 손 · 사람이 들어갔을 때.</li></ul><p>다른 게임의 아이템 그림은 첨부하지 말아 주세요. 모두 우리 게임만의 장비예요.</p>")
    g = ''
    for n, (grp, nm, ic, sv, ref, cnt, pr) in enumerate(ITEMS, 1):
        if grp != g: g = grp; H.append(f'<h2>{grp}</h2>')
        rf = REF % ref
        H.append(f"<div class=it><b>{n}. {nm}</b> — 아이콘 {cnt}개<br>왼쪽부터: {ic}<br><span class=s>{sv}</span> · <span class=ref>첨부: <b>{rf}</b></span><img src='{b64(os.path.join(repo, rf))}'><pre>{html.escape(pr)}</pre></div>")
    d = tempfile.mkdtemp(); p = os.path.join(d, 'r.html'); open(p, 'w', encoding='utf8').write(''.join(H))
    js = "const{chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage();await p.goto('file://'+process.argv[1]);await p.pdf({path:process.argv[2],preferCSSPageSize:true,printBackground:true});await b.close()})()"
    subprocess.run(['node', '-e', js, p, os.path.abspath(out)], check=True)
def check(pdf):
    t = subprocess.run(['pdftotext', '-layout', pdf, '-'], capture_output=True, text=True).stdout; bad = [w for w in BAD if w in t]
    miss = [i[3] for i in ITEMS if i[3] not in t]; n = sum(i[5] for i in ITEMS)
    ok = not bad and not miss and n == 24 and len({i[3] for i in ITEMS}) == 9
    print('OK' if ok else 'BAD', len(ITEMS), '장', n, '칸', bad, miss); sys.exit(0 if ok else 1)
if __name__ == '__main__': check(sys.argv[2]) if sys.argv[1] == '--check' else main(sys.argv[1], sys.argv[2])
