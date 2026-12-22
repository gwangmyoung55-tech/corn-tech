# 걷는 마을 그림 요청서 — 거리 2 · 건물 2 · 소품 2 · 방 5 · 주민 동작 6 · 주민 얼굴 6 · 기념품 1 · 갈라진 마을 1 = 25장
# 쓰는 법: python3 tools/art/req_village.py <저장소> <출력 pdf>
#          python3 tools/art/req_village.py --check <pdf>      (요청서 점검, 틀리면 exit 1)
# 받으면: 주민은 folk.js의 drawFolk · drawFolkFace, 방은 village.js의 drawRoom, 건물은 VBLD(im · tint)를 그림으로 바꿔요.
import sys, os, base64, html, subprocess, tempfile

BAD = ['던전앤파이터', 'Dungeon Fighter', 'DNF', 'Dungeon & Fighter']
PX = "Strict pixel art: hard square pixels, no anti-aliasing, no blur, limited palette. No text, no letters, no numbers, no watermark.\n"
MAG = "Everything that is not the subject must be solid flat magenta (#FF00FF). No ground shadow.\n"
WORLD = ("Pixel art for an original 2D side-scrolling action RPG: a small medieval mountain village at night,\n"
         "timber-framed houses, warm lamp light, deep blue and violet night sky.\n")
MATCH = "Match the pixel size, outline thickness and colours of the attached reference image.\n"

FOLK = [
  ('duchil', '두칠', '대장장이', "a sturdy middle-aged blacksmith, bald on top with a red headband, thick dark brown beard, rolled-up brown shirt, long dark leather apron, heavy boots, holding a hammer; gruff but kind", 'a little shorter than the hero, very broad'),
  ('bangul', '방울', '상인', "a cheerful young shopkeeper with copper-red hair in a bun, green dress, cream apron, a leather shoulder bag; playful smile", 'a little shorter than the hero'),
  ('hanseol', '한설', '교관', "a stern elderly martial arts instructor with silver hair tied in a long tail, navy blue training robe with a pale gold sash, holding a plain wooden staff; straight posture", 'as tall as the hero'),
  ('euncho', '은초', '촌장', "a very old wise village elder with white hair in a bun, long purple robe with a pale gold sash, leaning on a wooden cane with a round gold top; gentle eyes", 'about 80% of the hero height, slightly stooped'),
  ('bau', '바우', '문지기', "a big loyal gatekeeper with a brown beard, round grey iron helmet, grey padded armour, holding a long spear upright; worried but warm eyes", 'a little taller than the hero, broad'),
  ('kong', '콩이', '아이', "a curious small child about eight years old with short dark brown hair, a mustard yellow tunic and blue-grey trousers, hugging a small notebook and a pencil; big bright eyes, fully clothed, wholesome", 'about 60% of the hero height'),
]
def folk_prompt(d, size):
    return ("Pixel art sprite sheet of ONE friendly villager for an original 2D side-scrolling action RPG.\n"
            f"Villager: {d}.\nSize: {size} (the hero in the attached image stands 64 pixels tall in the game).\n\n"
            "Layout: 4 horizontal rows, one animation per row, frames evenly spaced with clear empty gaps between frames and rows,\n"
            "all frames at the same scale, always facing right, feet on the same ground line in each row.\n"
            'Row 1 "idle", exactly 4 frames: a calm breathing loop.\nRow 2 "walk", exactly 6 frames: a walk cycle loop toward the right.\n'
            'Row 3 "talk", exactly 4 frames: talking with one small hand gesture.\nRow 4 "surprised", exactly 2 frames: 1 startled, 2 hand to the head, confused.\n'
            "The same face, hair and clothes in every frame.\n" + MATCH + PX + "Solid flat magenta background (#FF00FF). No grid lines, no ground shadow.")
def face_prompt(d):
    return ("Pixel art dialogue portrait, head and shoulders, for an original 2D action RPG.\n"
            f"Villager: {d}.\nThree portraits of the SAME person in one horizontal row with clear gaps, all the same size, each about 128 x 128 pixels, facing slightly right:\n"
            "1 normal friendly look, 2 worried, 3 blank and confused as if they have forgotten something.\n"
            "Exactly the same face, hair and clothes as the attached villager sprite sheet.\n" + PX + "Solid flat magenta background (#FF00FF).")
def room_prompt(d):
    return (WORLD + f"Interior of {d}\nOne full room seen straight from the side, 16:9 (the game uses 640 x 360 pixels).\n"
            "Keep this exact layout: the wall fills the top 59% of the image, the wooden floor fills the bottom 41% and stays empty for characters to walk on.\n"
            "A closed wooden door is on the far left of the wall. The wall area from 28% to 42% of the width stays simple, because a villager stands there.\n"
            "Use the attached screenshot only for the layout: paint it far richer and more detailed. No people.\n" + PX)
# (묶음, 이름, 쓰는 곳, 저장 이름, 참고 그림, 프롬프트)
R = 'art/ref/참고_걷는마을_%s.png'
ITEMS = [
  ('거리', '먼 배경', '달밤 하늘과 산, 천천히 움직여요', 'vil_far.png', R % '거리', WORLD + "Far background layer: night sky with a crescent moon and stars, soft violet clouds, dark mountains and pine forest along the bottom. No houses, no road.\nAspect ratio 16:9 (the game uses 640 x 220 pixels). The left and right edges must connect seamlessly when repeated side by side.\n" + MATCH + PX),
  ('거리', '바닥 길', '주인공이 걷는 돌길', 'vil_floor.png', R % '거리', WORLD + "Floor layer: a flat cobblestone village road seen from a slight top-down angle, filling the whole image, a thin strip of grass only along the very top edge, evenly lit, no big objects.\nAspect ratio 4:1 (the game uses 640 x 160 pixels), seamlessly tileable left to right.\n" + MATCH + PX),
  ('건물', '촌장 집', '거리 맨 왼쪽', 'vil_chief.png', 'art/ref/참고_마을_건물.png', WORLD + "One building, front view: the village elder's old house, dark timber, a mossy deep-violet tiled roof, a round window with warm light, small potted herbs, a wooden door in the exact centre, an EMPTY wooden sign board above the door.\nAbout 236 x 146 pixels, the bottom edge flat on the ground line.\n" + MATCH + PX + MAG),
  ('건물', '여관', '광장 오른쪽', 'vil_inn.png', 'art/ref/참고_마을_건물.png', WORLD + "One building, front view: a cosy two-storey inn, timber frame, warm orange-brown roof, glowing windows, a hanging lantern, flower boxes, a wooden door a little to the right of the centre, an EMPTY wooden sign board above the door.\nAbout 236 x 150 pixels, the bottom edge flat on the ground line.\n" + MATCH + PX + MAG),
  ('소품', '느티나무', '광장 한가운데. 이야기에서 아주 중요한 나무', 'vil_tree.png', R % '거리', WORLD + "One huge old zelkova tree in full leaf, wide round crown, thick trunk. On the trunk at child height there are four short rows of small carved scratches like old names (NOT readable letters), and one of the rows is worn almost smooth.\nAbout 130 x 170 pixels, the roots flat on the ground line.\nShow TWO versions side by side with a clear gap, same tree, same size: 1 green leaves at night, 2 the same tree covered with small white blossoms in soft morning light.\n" + PX + MAG),
  ('소품', '의뢰판과 거리 소품', '광장 · 길가', 'vil_props.png', R % '거리', WORLD + "Six separate props in ONE horizontal row with clear gaps, all standing on the same ground line: 1 a roofed wooden notice board with pinned blank papers (about 64 x 72 pixels), 2 a street lamp post lit, 3 the same lamp post unlit, 4 a wooden fence piece (tileable), 5 a stone well, 6 a wooden bench with a flower pot.\n" + MATCH + PX + MAG),
  ('방', '대장간', '두칠이 있는 곳', 'vil_room_forge.png', R % 'forge', room_prompt("the blacksmith's forge: a big stone hearth with glowing fire in the middle, an anvil to its right, swords on a wall rack, barrels, coal, hanging tools, orange firelight.")),
  ('방', '잡화점', '방울이 있는 곳', 'vil_room_shop.png', R % 'shop', room_prompt("a general store: long shelves full of red, blue and green potion bottles, boxes and scrolls on the right, a wooden counter with coins, fruit crates, hanging herbs, cosy lamp light.")),
  ('방', '수련장', '한설이 있는 곳', 'vil_room_dojo.png', R % 'dojo', room_prompt("a martial arts training hall: paper sliding screens, two straw training dummies, a rack of wooden staffs near the door, an EMPTY hanging board, a large straw mat on the floor, calm light.")),
  ('방', '촌장 집', '은초가 있는 곳. 옛 전설이 있는 책장', 'vil_room_chief.png', R % 'chief', room_prompt("the village elder's study: one tall old bookshelf in the middle, a framed painting of a covered fire on the right, a low table with a steaming teapot, a violet round rug, dried herbs, quiet violet light.")),
  ('방', '여관 (내 방)', '옷장 · 책상 · 침대', 'vil_room_inn.png', R % 'inn', room_prompt("the hero's small inn room: a wooden wardrobe near the door, an EMPTY wall shelf, a desk with an open book and a candle below the shelf, a bed with a red blanket on the right, a green round rug, a window with moonlight.")),
]
HERO = 'art/ref/참고_아렌_풍검사_대기.png'
for i, n, j, d, s in FOLK: ITEMS.append(('주민 동작', f'{n} ({j})', '거리와 방에 서 있는 모습', f'folk_{i}.png', 'HERO', folk_prompt(d, s)))
for i, n, j, d, s in FOLK: ITEMS.append(('주민 얼굴', f'{n} ({j})', '대화창의 얼굴 세 가지', f'face_{i}.png', '', face_prompt(d)))
ITEMS += [
  ('기념품 · 이야기', '기념품 일곱 개', '여관 선반. 보스를 처음 쓰러뜨리면 하나씩', 'vil_souvenirs.png', '', "Pixel art item icons for an original 2D action RPG.\nExactly 7 small keepsakes in ONE horizontal row with clear gaps, each about 32 x 32 pixels, all standing on the same bottom line:\n1 a curved goblin war horn, 2 a round grey stone glowing warm orange inside, 3 a cracked black iron helmet with a red plume, 4 a clear blue ice crystal, 5 a small dead ember in a stone dish, 6 a cracked white pearl on a teal stand, 7 a broken bronze pinwheel.\n" + PX + MAG),
  ('기념품 · 이야기', '갈라진 마을', '3장: 봉인이 풀린 뒤 거리 위에 덧그려요', 'vil_cracks.png', R % '거리', WORLD + "Overlay pieces for the ruined version of the village road. Five separate pieces in ONE horizontal row with clear gaps:\n1 a long jagged crack in the ground glowing dark violet, seen from the same low angle as the road (about 200 x 40 pixels), 2 a shorter crack, 3 a floating broken cobblestone chunk, 4 a fallen street lamp, 5 a broken fence piece.\n" + MATCH + PX + MAG),
]

def b64(p): return 'data:image/png;base64,' + base64.b64encode(open(p, 'rb').read()).decode()
def main(repo, out):
    global HERO
    if not os.path.exists(os.path.join(repo, HERO)):
        c = sorted(f for f in os.listdir(os.path.join(repo, 'art/ref')) if f.startswith('참고_aren') or ('아렌' in f and '대기' in f)); assert c, '아렌 참고 그림 없음'; HERO = 'art/ref/' + c[0]
    H = ["""<meta charset=utf8><style>@page{size:A4;margin:13mm}body{font:12.5px/1.6 'Noto Sans CJK KR','NanumGothic',sans-serif;color:#222}h1{font-size:23px;margin:0 0 6px}h2{font-size:17px;border-bottom:2px solid #c96a2a;margin:18px 0 8px;break-after:avoid}
.it{border:1px solid #ddd;border-radius:8px;padding:9px 12px;margin:0 0 11px;break-inside:avoid}.it b{font-size:14px}.s{color:#b04a10;font-weight:700}.ref{color:#555;font-size:11.5px}pre{white-space:pre-wrap;word-break:break-word;background:#f5f3ef;border-radius:6px;padding:8px;font:10.5px/1.5 'DejaVu Sans Mono',monospace;margin:6px 0 0}img{max-width:100%;border-radius:6px;image-rendering:pixelated}li{margin:3px 0}</style>"""]
    H.append(f"<h1>던전 브레이커 · 걷는 마을 그림 요청서 ({len(ITEMS)}장)</h1><p>지금 마을은 임시 그림으로 움직이고 있어요. 아래 그림이 오면 하나씩 바꿔 넣어요. <b>순서대로 다 하지 않아도 돼요.</b> 주민 동작 → 방 → 나머지 순서로 받으면 가장 빨리 예뻐져요.</p>")
    H.append(f"<img src='{b64(os.path.join(repo, R % '거리'))}'><h2>뽑는 방법</h2><ol><li>항목마다 적힌 <b>참고 그림</b>을 첨부하고, 회색 상자의 영어 글을 그대로 붙여 넣어요.</li><li>받은 그림은 <b class=s>저장 이름</b>으로 저장해요.</li><li>주민 얼굴은 <b>방금 뽑은 그 주민의 동작 그림</b>을 첨부해야 같은 사람으로 나와요.</li><li>배경이 자홍색(#FF00FF)이 아니거나 칸 수가 다르면 다시 뽑아 주세요.</li><li>간판과 종이에는 글자가 없어야 해요. 글자는 게임이 써요.</li></ol>")
    g = ''
    for n, (grp, nm, use, sv, ref, pr) in enumerate(ITEMS, 1):
        if grp != g: g = grp; H.append(f'<h2>{grp}</h2>')
        rf = HERO if ref == 'HERO' else ref
        if rf: assert os.path.exists(os.path.join(repo, rf)), rf
        rt = f'첨부: <b>{rf}</b>' if rf else ('첨부: <b>먼저 뽑은 ' + sv.replace('face_', 'folk_') + '</b>' if sv.startswith('face_') else '첨부 없음')
        H.append(f"<div class=it><b>{n}. {nm}</b> — {use}<br><span class=s>{sv}</span> · <span class=ref>{rt}</span><pre>{html.escape(pr)}</pre></div>")
    refs = sorted({HERO if i[4] == 'HERO' else i[4] for i in ITEMS if i[4]})
    H.append('<h2>첨부할 참고 그림</h2>' + ''.join(f"<div class=it><b>{r}</b><br><img style='max-height:190px' src='{b64(os.path.join(repo, r))}'></div>" for r in refs))
    d = tempfile.mkdtemp(); p = os.path.join(d, 'r.html'); open(p, 'w', encoding='utf8').write(''.join(H))
    js = "const{chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage();await p.goto('file://'+process.argv[1]);await p.pdf({path:process.argv[2],preferCSSPageSize:true,printBackground:true});await b.close()})()"
    subprocess.run(['node', '-e', js, p, os.path.abspath(out)], check=True)
def check(pdf):
    t = subprocess.run(['pdftotext', '-layout', pdf, '-'], capture_output=True, text=True).stdout; bad = [w for w in BAD if w in t]
    miss = [i[3] for i in ITEMS if i[3] not in t]; ok = not bad and not miss and len(ITEMS) == 25 and len({i[3] for i in ITEMS}) == 25
    print('OK' if ok else 'BAD', len(ITEMS), '장', bad, miss); sys.exit(0 if ok else 1)
if __name__ == '__main__': check(sys.argv[2]) if sys.argv[1] == '--check' else main(sys.argv[1], sys.argv[2])
