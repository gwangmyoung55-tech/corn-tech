# 공허의 틈 그림 요청서 — 공허의 왕 동작 둘 · 왕 얼굴 · 한결 · 배경 셋 · 공허의 문 · 첫눈 그림 = 9장
# 쓰는 법: python3 tools/art/req_void.py <저장소> <출력 pdf>
#          python3 tools/art/req_void.py --check <pdf>      (요청서 점검, 틀리면 exit 1)
# 받으면: 왕은 SHEETS.e_king에 넣으면 저절로 그림으로 바뀌어요(동작 이름은 render.js drawEnemy에 이어요). 얼굴 · 한결은 memFig · drawMemFace, 배경은 DUNGEON.bg, 문은 voidDoor, 첫눈은 finSnow를 바꿔요.
import sys, os, base64, html, subprocess, tempfile

BAD = ['던전앤파이터', 'Dungeon Fighter', 'DNF', 'Dungeon & Fighter']
PX = "Strict pixel art: hard square pixels, no anti-aliasing, no blur, limited palette. No text, no letters, no numbers, no watermark.\n"
MAG = "Everything that is not the subject must be solid flat magenta (#FF00FF). No ground shadow, no grid lines.\n"
MATCH = "Match the pixel size and outline thickness of the attached reference image.\n"
KING = "the Nameless King, a tall figure in a heavy, torn, pure-black hooded robe with faint violet edge light; wide empty sleeves, no visible hands; inside the hood only darkness and two calm pale-violet glowing eyes. Lonely and solemn, not a skeleton, no crown, no weapon, no gore"
def sheet(who, size, rows):
    return ("Pixel art sprite sheet of ONE character for an original 2D side-scrolling action RPG.\n"
            f"Character: {who}.\nSize: {size} (the hero in the attached image stands 64 pixels tall in the game).\n\n"
            "Layout: horizontal rows, one animation per row, frames evenly spaced with clear empty gaps between frames and rows,\n"
            "all frames at the same scale, always facing right, feet on the same ground line in each row.\n" + rows +
            "The same face and clothes in every frame.\n" + MATCH + PX + MAG)
R = 'art/ref/참고_공허의틈_%s.png'
HERO = 'art/ref/참고_아렌_풍검사_대기.png'
BG = "Everything is almost colourless: cold grey, dark violet and black, as if the colours were taken away. No characters, no monsters.\n"
# (묶음, 이름, 쓰는 곳, 저장 이름, 참고 그림, 프롬프트)
ITEMS = [
  ('공허의 왕', '공허의 왕 — 서기 · 걷기 · 맞기 · 무릎 꿇기', '싸움 · 엔딩', 'king_1.png', R % '화면', sheet(KING, 'about 125 pixels tall, twice as tall as the hero', 'Row 1 "idle", exactly 6 frames: standing, the torn hem drifting slowly.\nRow 2 "walk", exactly 6 frames: gliding forward without visible feet.\nRow 3 "hit", exactly 2 frames: leaning back.\nRow 4 "kneel", exactly 4 frames: sinking down to one knee, the last frame is a held pose.\n')),
  ('공허의 왕', '공허의 왕 — 휩쓸기 · 구슬 · 사라지기 · 포효', '싸움', 'king_2.png', '먼저 뽑은 king_1.png', sheet(KING + '. Exactly the same king as attached', 'exactly the same scale as the attached sheet', 'Row 1 "sweep", exactly 7 frames: pulling one long sleeve back, then a wide horizontal sleeve sweep to the right, recovery.\nRow 2 "orbs", exactly 6 frames: raising both sleeves, three small black orbs with violet rims appear.\nRow 3 "vanish", exactly 6 frames: the robe collapses into black square dust until almost nothing is left.\nRow 4 "roar", exactly 6 frames: spreading both sleeves wide, the robe flares, the eyes glow brighter.\n')),
  ('공허의 왕', '공허의 왕 얼굴', '대화창의 얼굴', 'king_face.png', '먼저 뽑은 king_1.png', "Pixel art dialogue portrait, head and shoulders, for an original 2D action RPG.\nCharacter: " + KING + ". The same king as attached.\nOne portrait, about 128 x 128 pixels, facing slightly right.\n" + PX + MAG),
  ('한결', '한결 — 문을 잡은 모습 · 선 모습 · 얼굴', '왕을 만날 때 · 엔딩', 'hangyeol.png', 'HERO', sheet("Hangyeol, an old sword master about sixty years old, long grey hair tied in a high topknot, short grey beard, warm tired eyes, a worn faded-indigo robe with a small lavender cloth knot at the belt, an empty dark sword sheath", 'as tall as the hero', 'Row 1 "hold", exactly 4 frames: straining to hold a heavy stone door shut with both hands and one shoulder (do NOT draw the door).\nRow 2 "idle", exactly 4 frames: standing calmly, a breathing loop.\nRow 3: exactly 1 head-and-shoulders portrait of the same man, about 128 x 128 pixels, a gentle smile.\n')),
  ('배경', '공허 — 먼 곳', '모든 방의 맨 뒤', 'void_far.png', R % '방', "Pixel art far background layer for an original 2D side-scrolling action RPG, wide 3:1 image, the left and right edges tile seamlessly.\nAn endless dark empty sky. Far away float broken pieces of a village, a forest, a mine and a castle, slowly crumbling into small square pixels.\n" + BG + PX),
  ('배경', '공허 — 가까운 곳', '바닥 바로 뒤', 'void_mid.png', R % '방', "Pixel art middle background layer for an original 2D side-scrolling action RPG, wide 3:1 image, the left and right edges tile seamlessly.\nBroken stone arches, half-erased house fronts and bare tree trunks standing on the bottom edge; parts of them are missing in clean square bites.\nThe empty area above and between them must be solid flat magenta (#FF00FF).\n" + BG + PX),
  ('배경', '공허 — 바닥', '걸어 다니는 바닥', 'void_floor.png', R % '방', "Pixel art walkable floor strip for an original 2D side-scrolling action RPG, wide 5:1 image, seen slightly from above, the left and right edges tile seamlessly.\nWorn grey stone slabs with thin cracks; very low contrast so that characters and warning marks stay readable. No holes, no objects.\n" + BG + PX),
  ('장면', '공허의 문 (세 모습)', '보스방 · 엔딩', 'void_door.png', R % '화면', "One huge ancient double door for an original 2D side-scrolling action RPG, front view: tall dark violet-grey stone frame, two heavy doors with simple carved leaf patterns (no readable letters), three round emblems in a row on top: a flame, a water drop and a wind swirl.\nEach about 140 x 170 pixels, the bottom edge flat on the ground line.\nShow THREE versions side by side with clear gaps, same door, same size:\n1 half open with pale violet light inside and the emblems dark, 2 fully closed with the emblems dark, 3 fully closed with the emblems glowing orange, blue and pale green.\n" + MATCH + PX + MAG),
  ('장면', '첫눈 오는 날', '진짜 끝 화면의 넘김 그림', 'end_snow.png', '참고_아렌_시트.png · 참고_무진_시트.png · 참고_세린_시트.png (art/ref 폴더, 셋 다 첨부)', "One full pixel art illustration, 16:9, for the ending of an original 2D side-scrolling action RPG.\nThe first snow of winter in quiet mountains at dusk. Three friends (exactly the three heroes in the attached images: a swordsman with a red scarf, a swordsman with long dark hair in white clothes, a green-clothed archer) stand side by side, seen from behind at three-quarter view, looking up at a huge closed stone door covered with snow. Three round emblems on the door glow softly: orange, blue, pale green. Small fresh flowers lie in the snow before the door.\nWarm, calm, a little sad but hopeful. Leave the lower fifth simple (snow only).\n" + PX),
]
def b64(p): return 'data:image/png;base64,' + base64.b64encode(open(p, 'rb').read()).decode()
def main(repo, out):
    global HERO
    if not os.path.exists(os.path.join(repo, HERO)):
        c = sorted(f for f in os.listdir(os.path.join(repo, 'art/ref')) if f.startswith('참고_aren') or ('아렌' in f and '대기' in f)); assert c, '아렌 참고 그림 없음'; HERO = 'art/ref/' + c[0]
    H = ["""<meta charset=utf8><style>@page{size:A4;margin:13mm}body{font:12.5px/1.6 'Noto Sans CJK KR','NanumGothic',sans-serif;color:#222}h1{font-size:23px;margin:0 0 6px}h2{font-size:17px;border-bottom:2px solid #c96a2a;margin:18px 0 8px;break-after:avoid}
.it{border:1px solid #ddd;border-radius:8px;padding:9px 12px;margin:0 0 11px;break-inside:avoid}.it b{font-size:14px}.s{color:#b04a10;font-weight:700}.ref{color:#555;font-size:11.5px}pre{white-space:pre-wrap;word-break:break-word;background:#f5f3ef;border-radius:6px;padding:8px;font:10.5px/1.5 'DejaVu Sans Mono',monospace;margin:6px 0 0}img{max-width:100%;border-radius:6px;image-rendering:pixelated}li{margin:3px 0}</style>"""]
    H.append(f"<h1>던전 브레이커 · 공허의 틈 그림 요청서 ({len(ITEMS)}장)</h1><p>지금은 간단한 그림자와 색을 뺀 첨탑 배경으로 움직이고 있어서 끝까지 놀 수 있어요. 아래 그림이 오면 하나씩 바꿔 넣어요. <b>공허의 왕 첫 장을 먼저</b> 뽑고, 그 그림을 첨부해서 둘째 장과 얼굴을 뽑아 주세요.</p>")
    H.append(f"<img src='{b64(os.path.join(repo, R % '화면'))}'><h2>뽑는 방법</h2><ol><li>항목마다 적힌 <b>참고 그림</b>을 첨부하고, 회색 상자의 영어 글을 그대로 붙여 넣어요.</li><li>받은 그림은 <b class=s>저장 이름</b>으로 저장해요.</li><li>공허의 왕은 <b>먼저 뽑은 왕 그림</b>을 첨부해야 같은 모습으로 나와요.</li><li>동작 그림 · 얼굴 · 한결 · 문은 뒤가 자홍색(#FF00FF)이 아니거나 칸 수가 다르면 다시 뽑아 주세요. 공허 먼 곳 · 바닥 · 첫눈 그림은 꽉 찬 그림이에요.</li><li>문의 무늬에 읽을 수 있는 글자가 없어야 해요.</li></ol>")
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
