# 기억의 균열 그림 요청서 — 하람 세 모습 · 하람 얼굴 · 옛사람 둘 · 문 · 어린 느티나무 · 종과 모닥불 = 9장
# 쓰는 법: python3 tools/art/req_memory.py <저장소> <출력 pdf>
#          python3 tools/art/req_memory.py --check <pdf>      (요청서 점검, 틀리면 exit 1)
# 받으면: 사람은 memory.js의 memFig · drawMemFace, 문은 memDoor, 나무는 memTree, 종 · 모닥불 · 빛 자리는 memBell · memFire · memScenery를 그림으로 바꿔요.
import sys, os, base64, html, subprocess, tempfile

BAD = ['던전앤파이터', 'Dungeon Fighter', 'DNF', 'Dungeon & Fighter']
PX = "Strict pixel art: hard square pixels, no anti-aliasing, no blur, limited palette. No text, no letters, no numbers, no watermark.\n"
MAG = "Everything that is not the subject must be solid flat magenta (#FF00FF). No ground shadow, no grid lines.\n"
MATCH = "Match the pixel size and outline thickness of the attached reference image.\n"
FADE = "Colours are soft and a little faded, like an old warm memory (not grey, not transparent, fully opaque pixels).\n"
HARAM = "Haram, a gentle person with messy light sand-brown hair, big calm amber eyes and a small sprig of green leaf tucked behind the left ear"
def people(who, size, rows):
    return ("Pixel art sprite sheet of ONE character for an original 2D side-scrolling action RPG.\n"
            f"Character: {who}.\nSize: {size} (the hero in the attached image stands 64 pixels tall in the game).\n\n"
            "Layout: horizontal rows, one animation per row, frames evenly spaced with clear empty gaps between frames and rows,\n"
            "all frames at the same scale, always facing right, feet on the same ground line in each row.\n" + rows +
            "The same face, hair and clothes in every frame.\n" + FADE + MATCH + PX + MAG)
IT = 'Row 1 "idle", exactly 4 frames: a calm breathing loop.\nRow 2 "talk", exactly 4 frames: talking with one small hand gesture.\n'
R = 'art/ref/참고_기억의균열_%s.png'
HERO = 'art/ref/참고_아렌_풍검사_대기.png'
# (묶음, 이름, 쓰는 곳, 저장 이름, 참고 그림, 프롬프트)
ITEMS = [
  ('하람', '하람 — 아이', '숲의 기억. 느티나무에 이름을 새겨요', 'mem_child.png', 'HERO', people(HARAM + ", here a child about nine years old in a simple cream tunic, brown shorts and bare feet, holding a small stick; bright curious smile, fully clothed, wholesome", 'about 60% of the hero height', IT)),
  ('하람', '하람 — 젊은이', '광산의 기억. 문 앞에 서겠다고 약속해요', 'mem_youth.png', '먼저 뽑은 mem_child.png', people(HARAM + ", here about nineteen years old, a cream shirt, a moss-green travelling cloak, brown trousers and light boots, a small lantern at the belt; brave but shy smile. The same person as the attached child, grown up", 'as tall as the hero', IT)),
  ('하람', '하람 — 빛 모습', '성채 · 얼음 · 용암의 기억. 문을 지키다 조금씩 빛이 되어 가요', 'mem_light.png', '먼저 뽑은 mem_youth.png', people(HARAM + ", the same young person as attached, but the body now glows pale lavender-white, the ends of the green cloak dissolve into small violet light squares, tired kind eyes, still smiling", 'as tall as the hero', IT + 'Row 3 "call", exactly 3 frames: hopefully raising one hand and calling to someone, then slowly lowering the hand.\n')),
  ('하람', '하람 얼굴 셋', '대화창의 얼굴', 'mem_haram_face.png', '먼저 뽑은 하람 그림 세 장', "Pixel art dialogue portraits, head and shoulders, for an original 2D action RPG.\n" + HARAM + ".\nThree portraits of the SAME person in one horizontal row with clear gaps, all the same size, each about 128 x 128 pixels, facing slightly right:\n1 as a child of nine with a bright smile, 2 at nineteen with a brave shy smile and a moss-green cloak, 3 glowing pale lavender-white with tired kind eyes.\nExactly the same people as the attached sprite sheets.\n" + PX + MAG),
  ('옛사람', '옛 마을 사람들', '광산 · 성채의 기억. 문 앞에 모였다가 점점 줄어들어요', 'mem_folk.png', 'HERO', "Pixel art sprite sheet of background villagers from long ago for an original 2D side-scrolling action RPG.\nLayout: exactly 6 different people in ONE horizontal row with clear gaps, standing still, facing right, feet on the same ground line:\n1 a farmer with a straw hat, 2 a woman with a headscarf and a basket, 3 a tall man with a wooden staff, 4 a mother with an apron, 5 a stout baker, 6 an old gatekeeper with a long white moustache, a round iron cap and a spear.\nSimple medieval mountain-village clothes. Each about 60 pixels tall (the hero in the attached image stands 64 pixels tall in the game).\n" + FADE + MATCH + PX + MAG),
  ('옛사람', '늙은 여인', '용암의 기억. 이름을 불러 주러 온 마지막 사람', 'mem_granny.png', 'HERO', people("a very old small woman with thin white hair in a low bun, a brown shawl over a dark plum dress, leaning on a crooked wooden cane; searching, unsure eyes", 'about 80% of the hero height, stooped', IT + 'Row 3 "leave", exactly 6 frames: slowly walking away to the right with the cane, a walk cycle loop.\n')),
  ('장면', '봉인의 문', '기억마다 끝에 서 있는 큰 문', 'mem_door.png', R % '고요한기억', "One huge ancient sealed double door for an original 2D side-scrolling action RPG, front view: tall dark violet-grey stone frame, two heavy doors with simple carved leaf patterns (no readable letters), a thin line of pale violet light between the doors.\nEach about 90 x 140 pixels, the bottom edge flat on the ground line.\nShow THREE versions side by side with clear gaps, same door, same size:\n1 fully closed, 2 slightly open with one adult hand gripping the edge from the inside and a dark sword sheath with a small lavender cloth knot visible in the gap, 3 fully closed and half covered with snow and icicles.\n" + MATCH + PX + MAG),
  ('장면', '어린 느티나무', '숲의 기억. 마을 광장 나무의 어릴 적', 'mem_tree.png', R % '고요한기억', "One young zelkova tree for an original 2D side-scrolling action RPG: a slim trunk, a small round crown of fresh light green leaves. On the trunk at child height there are four short rows of small freshly carved scratches like names (NOT readable letters).\nAbout 80 x 110 pixels, the roots flat on the ground line.\n" + FADE + MATCH + PX + MAG),
  ('장면', '종 · 모닥불 · 빛 자리', '싸움 규칙과 걷는 길에 쓰는 작은 그림', 'mem_props.png', R % '약속의종', "Pixel art props for an original 2D side-scrolling action RPG.\nExactly 9 pictures in ONE horizontal row with clear gaps, all the same scale:\n1-3 an old golden bronze bell with a leaf pattern hanging from a short ring: hanging still, swung to the left, swung to the right (each about 32 x 40 pixels),\n4-7 a small campfire of crossed logs, a 4-frame flame loop (each about 36 x 40 pixels),\n8-9 a flat round pool of warm pale-gold light on the ground seen from a low angle, soft then bright (each about 48 x 18 pixels, square pixels, no blur).\n" + MATCH + PX + MAG),
]
def b64(p): return 'data:image/png;base64,' + base64.b64encode(open(p, 'rb').read()).decode()
def main(repo, out):
    global HERO
    if not os.path.exists(os.path.join(repo, HERO)):
        c = sorted(f for f in os.listdir(os.path.join(repo, 'art/ref')) if f.startswith('참고_aren') or ('아렌' in f and '대기' in f)); assert c, '아렌 참고 그림 없음'; HERO = 'art/ref/' + c[0]
    H = ["""<meta charset=utf8><style>@page{size:A4;margin:13mm}body{font:12.5px/1.6 'Noto Sans CJK KR','NanumGothic',sans-serif;color:#222}h1{font-size:23px;margin:0 0 6px}h2{font-size:17px;border-bottom:2px solid #c96a2a;margin:18px 0 8px;break-after:avoid}
.it{border:1px solid #ddd;border-radius:8px;padding:9px 12px;margin:0 0 11px;break-inside:avoid}.it b{font-size:14px}.s{color:#b04a10;font-weight:700}.ref{color:#555;font-size:11.5px}pre{white-space:pre-wrap;word-break:break-word;background:#f5f3ef;border-radius:6px;padding:8px;font:10.5px/1.5 'DejaVu Sans Mono',monospace;margin:6px 0 0}img{max-width:100%;border-radius:6px;image-rendering:pixelated}li{margin:3px 0}</style>"""]
    H.append(f"<h1>던전 브레이커 · 기억의 균열 그림 요청서 ({len(ITEMS)}장)</h1><p>지금은 빛나는 그림자와 간단한 그림으로 움직이고 있어서 놀이는 다 돼요. 아래 그림이 오면 하나씩 바꿔 넣어요. <b>하람 세 장을 먼저</b>, 아이 → 젊은이 → 빛 모습 순서로 뽑아 주세요.</p>")
    H.append(f"<img src='{b64(os.path.join(repo, R % '고요한기억'))}'><h2>뽑는 방법</h2><ol><li>항목마다 적힌 <b>참고 그림</b>을 첨부하고, 회색 상자의 영어 글을 그대로 붙여 넣어요.</li><li>받은 그림은 <b class=s>저장 이름</b>으로 저장해요.</li><li>하람은 <b>먼저 뽑은 하람 그림</b>을 첨부해야 같은 사람으로 나와요.</li><li>배경이 자홍색(#FF00FF)이 아니거나 칸 수가 다르면 다시 뽑아 주세요.</li><li>나무와 문의 무늬에 읽을 수 있는 글자가 없어야 해요.</li></ol>")
    g = ''
    for n, (grp, nm, use, sv, ref, pr) in enumerate(ITEMS, 1):
        if grp != g: g = grp; H.append(f'<h2>{grp}</h2>')
        rf = HERO if ref == 'HERO' else ref
        if rf.startswith('art/'): assert os.path.exists(os.path.join(repo, rf)), rf
        rt = f'첨부: <b>{rf}</b>'
        H.append(f"<div class=it><b>{n}. {nm}</b> — {use}<br><span class=s>{sv}</span> · <span class=ref>{rt}</span><pre>{html.escape(pr)}</pre></div>")
    refs = sorted({HERO if i[4] == 'HERO' else i[4] for i in ITEMS if i[4] == 'HERO' or i[4].startswith('art/')})
    H.append('<h2>첨부할 참고 그림</h2>' + ''.join(f"<div class=it><b>{r}</b><br><img style='max-height:190px' src='{b64(os.path.join(repo, r))}'></div>" for r in refs))
    d = tempfile.mkdtemp(); p = os.path.join(d, 'r.html'); open(p, 'w', encoding='utf8').write(''.join(H))
    js = "const{chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage();await p.goto('file://'+process.argv[1]);await p.pdf({path:process.argv[2],preferCSSPageSize:true,printBackground:true});await b.close()})()"
    subprocess.run(['node', '-e', js, p, os.path.abspath(out)], check=True)
def check(pdf):
    t = subprocess.run(['pdftotext', '-layout', pdf, '-'], capture_output=True, text=True).stdout; bad = [w for w in BAD if w in t]
    miss = [i[3] for i in ITEMS if i[3] not in t]; ok = not bad and not miss and len(ITEMS) == 9 and len({i[3] for i in ITEMS}) == 9
    print('OK' if ok else 'BAD', len(ITEMS), '장', bad, miss); sys.exit(0 if ok else 1)
if __name__ == '__main__': check(sys.argv[2]) if sys.argv[1] == '--check' else main(sys.argv[1], sys.argv[2])
