# 펫 그림 요청서 — 12마리, 두 묶음 (한 마리 1장: 앉기 4 · 걷기 6 · 기뻐하기 4 · 잠자기 2)
# 쓰는 법: python3 tools/art/req_pet.py <저장소> <출력 pdf> <묶음 1|2>
#          python3 tools/art/req_pet.py --check <pdf> <묶음>      (점검, 틀리면 exit 1)
# 참고 그림 art/ref/참고_펫_그림체.png 은 주인공 대기 그림으로 만들어요 (없을 때만).
# 받으면 art/pet_src/pet_<id>.png 로 저장해요.
import sys, os, base64, html, subprocess, tempfile
BAD = ['던전앤파이터', 'Dungeon Fighter', 'DNF', 'Dungeon & Fighter', '포켓몬', 'Pokemon', 'Pokémon']
REF = 'art/ref/참고_펫_그림체.png'
def prompt(desc, main, sit='sits down on the ground', sleep='curled up asleep on the ground, eyes closed', happy='a joyful little hop: crouch, jump up, highest point with a big smile, landing', walk='a complete trotting cycle'):
    return ("Pixel art sprite sheet of one small companion animal for an original 2D side-scrolling action RPG.\n"
        f"The animal: {desc}. An original design, cute and round, with a big head, short legs and large friendly eyes.\n"
        "The attached image shows people from the same game. Match only its pixel size, dark outline, shading and limited palette. Do not draw any people.\n"
        "Always the same animal, same size, same colors, seen from the side and facing RIGHT in every frame.\n"
        "Exactly 4 rows, with wide empty gaps between all frames and between rows:\n"
        f"Row 1: exactly 4 frames, the animal {sit} and breathes calmly, blinking in frame 3.\n"
        f"Row 2: exactly 6 frames, {walk}.\n"
        f"Row 3: exactly 4 frames, {happy}.\n"
        f"Row 4: exactly 2 frames, {sleep}, breathing in and breathing out.\n"
        f"Colors: the main coat is {main}, in only 3 or 4 shades of that one color, so the game can recolor it. Eyes, nose, belly and special features keep clearly different colors.\n"
        "No pink, purple or magenta anywhere on the animal.\n"
        "Strict pixel art: hard square pixels, 1-pixel dark outline, no anti-aliasing, no blur, no gradients, no glow.\n"
        "Solid flat magenta background (#FF00FF). No text, no numbers, no grid lines, no ground, no shadows, no hearts, no extra objects.")
# (id, 이름, 한 줄 설명, 프롬프트)
P1 = [
  ('cat', '고양이', '주황 줄무늬 · 흰 배 · 빨간 목끈', prompt('a round tabby kitten with a white belly and paws, a red cloth neckband and a long curling tail', 'warm orange')),
  ('squirrel', '다람쥐', '갈색 · 아주 큰 꼬리 · 도토리 모자', prompt('a small squirrel with a huge fluffy curled tail as tall as its body, a cream belly and an acorn cap worn as a hat', 'chestnut brown')),
  ('mole', '두더지', '회갈색 · 큰 앞발 · 작은 광부 등', prompt('a chubby mole with big pale digging claws, a pointed nose, tiny bright eyes and a small brass miner lamp strapped to its forehead', 'grey-brown', walk='a complete waddling walk cycle')),
  ('hedgehog', '고슴도치', '남회색 가시 · 크림색 얼굴', prompt('a hedgehog with a coat of short thick spines over its back and a cream-colored face, belly and paws', 'slate blue-grey (the spines)', sleep='rolled up into a round spiny ball, only the nose showing')),
  ('rabbit', '눈토끼', '눈빛 털 · 하늘색 귀 끝 · 파란 목도리', prompt('a fluffy snow rabbit with long ears that have ice-blue tips, a round tail and a small blue scarf', 'pale snowy grey-white with cool light-grey shading', walk='a complete hopping cycle')),
  ('newt', '불도마뱀', '붉은 몸 · 노란 배 · 꼬리 끝 작은 불꽃', prompt('a stubby baby fire salamander with a yellow belly, small rounded crest and a small orange-yellow flame at the tip of its tail', 'brick red', walk='a complete crawling walk cycle on four short legs', sleep='lying flat asleep with its tail curled around it, the tail flame tiny, eyes closed')),
]
P2 = [
  ('turtle', '아기 거북', '청록 등딱지 · 연두 몸', prompt('a baby sea turtle that walks on land, with a big round shell that has a few pale hexagon marks, and light yellow-green skin', 'teal (the shell)', walk='a complete slow walking cycle on four flippers', sleep='head and flippers tucked halfway into its shell, eyes closed')),
  ('gryphon', '아기 그리폰', '크림 금색 · 둥글고 통통 · 짧은 날개', prompt('a very young, round and fluffy griffin chick: a chubby bird head with a small orange beak, two tiny white wings, a soft lion-cub body and a tufted tail; bright and gentle, not fierce', 'light creamy gold', happy='a joyful flutter: crouch, flap its tiny wings, hover just above the ground with a big smile, landing')),
  ('owl', '부엉이', '갈색 깃 · 큰 노란 눈 · 작은 책 가방', prompt('a round little owl with big yellow eyes, small ear tufts, a cream spotted chest and a tiny brown leather satchel', 'dusty brown', walk='a complete walking cycle with small steps, wings folded', sit='stands still on the ground with folded wings', sleep='standing asleep, fluffed up into a ball with its eyes closed')),
  ('wolf', '새끼 늑대', '회색 털 · 크림 배 · 초록 목끈', prompt('a wolf puppy with big paws, upright ears, a cream muzzle and belly and a green cloth neckband', 'cool medium grey')),
  ('fox', '그림자 여우', '숯빛 털 · 귀와 꼬리 끝 청록', prompt('a small shadow fox with large ears, a big bushy tail, bright teal tips on its ears, paws and tail, and pale teal eyes', 'charcoal grey, light enough that its shading is clearly visible')),
  ('deer', '별사슴', '남색 털 · 금빛 작은 뿔 · 별무늬', prompt('a fawn with short golden antlers, a cream belly and small gold star-shaped spots on its back, and a gold star on its forehead', 'deep blue', walk='a complete prancing walk cycle', sleep='lying down asleep with folded legs and its head resting on its side, eyes closed')),
]
def b64(p): return 'data:image/png;base64,' + base64.b64encode(open(p, 'rb').read()).decode()
def ref(repo):
    p = os.path.join(repo, REF)
    if os.path.exists(p): return p
    from PIL import Image; import json
    s = open(os.path.join(repo, 'js/sheets.js')).read(); i = s.index('{', s.index('const SHEETS')); D = json.JSONDecoder().raw_decode(s[i:])[0]
    W = Image.new('RGB', (900, 330), (255, 0, 255)); x = 40
    for ch in ('aren', 'mujin', 'serin'):
        c = D[ch]['idle'][0]; q = Image.open(os.path.join(repo, f'img/{ch}.png')).convert('RGBA').crop((c[0], c[1], c[0]+c[2], c[1]+c[3])); q = q.resize((q.width*4, q.height*4), 0); W.paste(q, (x, 300 - q.height), q); x += 290
    W.save(p); return p
def main(repo, out, n):
    L = P1 if n == 1 else P2; R = b64(ref(repo))
    H = ["""<meta charset=utf8><style>@page{size:A4;margin:13mm}body{font:12.5px/1.6 'Noto Sans CJK KR','NanumGothic',sans-serif;color:#222}h1{font-size:23px;margin:0 0 6px}h2{font-size:17px;border-bottom:2px solid #c96a2a;margin:16px 0 8px;break-after:avoid}
.it{border:1px solid #ddd;border-radius:8px;padding:9px 12px;margin:0 0 11px;break-inside:avoid}.it b{font-size:14px}.s{color:#b04a10;font-weight:700}pre{white-space:pre-wrap;word-break:break-word;background:#f5f3ef;border-radius:6px;padding:8px;font:10px/1.45 'DejaVu Sans Mono',monospace;margin:6px 0 0}img{border-radius:6px;height:130px}li{margin:3px 0}table{border-collapse:collapse;margin:6px 0}td,th{border:1px solid #ccc;padding:3px 10px;text-align:left}</style>"""]
    H.append(f"<h1>던전 브레이커 · 펫 그림 요청서 {n} ({len(L)}장)</h1><p>한 마리에 <b>그림 1장</b>이에요. 이번 묶음은 <b>{' · '.join(q[1] for q in L)}</b>예요. 다 모이지 않아도 받은 펫부터 게임에 넣을 수 있어요.</p>")
    H.append(f"<h2>그림 한 장의 모양</h2><table><tr><th>줄</th><th>동작</th><th>칸</th></tr><tr><td>1</td><td>앉아서 쉬기</td><td>4</td></tr><tr><td>2</td><td>걷기</td><td>6</td></tr><tr><td>3</td><td>기뻐서 폴짝</td><td>4</td></tr><tr><td>4</td><td>잠자기</td><td>2</td></tr></table>")
    H.append(f"<h2>뽑는 방법</h2><ol><li>그림 한 장에 <b>새 채팅 하나</b>를 써요.</li><li>참고 그림 <b>{REF}</b>을 첨부하고, 회색 상자의 영어 글을 그대로 붙여 넣어요. 참고 그림은 그림체만 맞추려는 거예요.</li><li>받은 그림은 <b class=s>저장 이름</b>으로 저장해요. 이름을 못 바꿔도 괜찮아요. 보고 알아볼 수 있어요.</li></ol><img src='{R}'>")
    H.append("<h2>이럴 땐 다시 뽑아요</h2><ul><li>사람이 그려졌거나, 칸마다 다른 동물처럼 보일 때</li><li>왼쪽을 보거나 앞을 보는 칸이 많을 때 → 글 끝에 <b>Every frame faces RIGHT, side view.</b>를 붙여요.</li><li>칸끼리 붙었거나 줄이 4줄이 아닐 때 → <b>Exactly 4 rows: 4, 6, 4 and 2 frames, wide gaps.</b>를 붙여요.</li><li>뒤가 자홍색(#FF00FF)이 아니거나 글자가 들어갔을 때</li></ul><p>칸이 한두 개 모자라거나 남는 건 괜찮아요. 넣을 때 맞출게요. 다른 게임이나 만화의 동물 그림은 첨부하지 말아 주세요. 모두 우리 게임만의 친구예요.</p><h2>그림 목록</h2>")
    for i, (id, nm, d, pr) in enumerate(L, 1): H.append(f"<div class=it><b>{i}. {nm}</b> — {d}<br><span class=s>pet_{id}.png</span> · 첨부: {REF}<pre>{html.escape(pr)}</pre></div>")
    p = os.path.join(tempfile.mkdtemp(), 'r.html'); open(p, 'w', encoding='utf8').write(''.join(H))
    js = "const{chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage();await p.goto('file://'+process.argv[1]);await p.pdf({path:process.argv[2],preferCSSPageSize:true,printBackground:true});await b.close()})()"
    subprocess.run(['node', '-e', js, p, out], check=True); check(out, n)
def check(pdf, n):
    t = subprocess.run(['pdftotext', '-layout', pdf, '-'], capture_output=True, text=True, check=True).stdout; L = P1 if n == 1 else P2
    e = [f'없음 pet_{q[0]}.png' for q in L if f'pet_{q[0]}.png' not in t] + [f'쓰면 안 되는 이름 {b}' for b in BAD if b.lower() in t.lower()] + ([] if t.count('#FF00FF') >= len(L) else ['배경 색 안내'])
    print('ERR', e); sys.exit(1 if e else 0) if e else None
if sys.argv[1] == '--check': check(sys.argv[2], int(sys.argv[3]))
else: main(sys.argv[1], sys.argv[2], int(sys.argv[3]))
