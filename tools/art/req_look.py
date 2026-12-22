# 모습 맞추기 그림 요청서 (13장): 스킬을 쓸 때 옷 · 머리가 달라지는 줄 + 옆 칸과 겹쳐 잘린 줄
# 쓰는 법: python3 tools/art/req_look.py <저장소> <출력 pdf>     동작 참고 줄은 art/ref/모습맞춤_줄/ 에 만들어요
import sys, os, re, json, html, subprocess, tempfile
from PIL import Image
REPO, OUT = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
E = html.escape; f = lambda p: 'file://' + os.path.abspath(p)
KO = {'aren': '아렌', 'mujin': '무진', 'serin': '세린'}
S = json.loads(re.search(r'const SHEETS = (\{.*?\});\n', open(f'{REPO}/js/sheets.js', encoding='utf-8').read(), re.S).group(1))
ATL = {c: Image.open(f'{REPO}/img/{c}.png').convert('RGBA') for c in S}
RD = f'{REPO}/art/ref/모습맞춤_줄'; os.makedirs(RD, exist_ok=True)
# (캐릭터, 갈래, 이름, 영어, 모습, 꼭 지킬 것, 왜, [(저장 줄, 참고 줄, 한글, 영어 동작, 공중)])
JOBS = [
 ('mujin', 'frenzy', '광도객', 'Frenzy Blade',
  'messy spiky black hair with a torn headband, a worn black robe with red-brown shading and frayed edges, a white sash belt, brown arm wraps, a katana with a CRIMSON RED blade; wild grinning expression',
  'IMPORTANT: his hair is SHORT and SPIKY exactly like image 2 - NOT a ponytail. His blade is CRIMSON RED - NOT white or silver. He holds only ONE katana.',
  '스킬을 쓰면 묶은 머리 · 흰 칼의 옛 모습으로 바뀌어요. 가장 눈에 띄는 곳이라 <b>먼저 뽑으면 좋아요.</b>',
  [('A', 'frenzy_A', 'A 스킬', 'wild rushing slashes', 0), ('S', 'frenzy_S', 'S 스킬', 'ferocious heavy slash', 0), ('D', 'frenzy_D', 'D 스킬', 'frenzied chain of slashes', 0)]),
 ('serin', 'xbow', '석궁사', 'Crossbow Ranger',
  'long blonde hair in a high ponytail with a green hair tie, a short green hooded tunic with a pleated skirt, bare legs above tall brown boots, brown leather bracers, a belt quiver of bolts at the hip, a wooden crossbow with a steel bow held in both hands',
  'IMPORTANT: her hair is GOLDEN BLONDE and her clothes are GREEN with a short PLEATED SKIRT exactly like image 2 - NOT brown trousers. She holds a CROSSBOW, never a longbow.',
  '찍기(↓ + Z)는 석궁사 그림이 없어서 전직 전 세린이 활을 들고 나와요. A 스킬과 공중 스킬은 갈색 바지로 바뀌어요.',
  [('stomp', 'stomp', '찍기 (↓ + Z)', 'she leaps up and stomps down on a fallen enemy below, holding the crossbow close to her body', 1), ('A', 'xbow_A', 'A 스킬', 'aiming and firing the crossbow', 0), ('as', 'xbow_as', '공중 스킬', 'firing crossbow bolts in mid-air', 1)]),
 ('serin', 'bow', '명궁', 'Master Archer',
  'long blonde hair in a high ponytail, pointed elf ears, a green hood and a green cloak over a green tunic with a short skirt, brown leather bracers, belts and tall boots, a quiver of arrows on the back, a curved wooden longbow',
  'IMPORTANT: her hair is GOLDEN BLONDE and she wears the GREEN HOOD AND GREEN CLOAK of image 2 in EVERY frame - never leave the cloak out.',
  '스킬을 쓰면 초록 두건과 망토가 사라졌다가 다시 생겨요.',
  [('A', 'bow_A', 'A 스킬', 'drawing the longbow and shooting', 0), ('S', 'bow_S', 'S 스킬', 'longbow skill shot', 0), ('D', 'bow_D', 'D 스킬', 'holding a long charged bow shot, then releasing it', 0), ('F', 'bow_F', 'F 스킬', 'longbow finisher shot aimed at the sky', 0)]),
 ('aren', 'wind', '풍검사', 'Wind Swordsman',
  'messy brown hair and a long red scarf, a sky-blue and white swordsman long coat with two long tails, a light brown leather chest guard, a teal cloth sash, brown boots, a slim straight longsword with a small teal charm on the hilt',
  'IMPORTANT: one figure and ONE sword per frame. The whole sword, scarf and coat tails must be visible in every frame.',
  '그림이 다닥다닥 붙어 와서 칼끝이 잘리고 옆 칸의 칼 · 옷자락이 끼어 있어요.',
  [('n_thrust', 'n_thrust', '연속 찌르기 (뽑기 스킬)', 'rapid sword thrusts', 0)]),
 ('aren', 'heavy', '광검사', 'Heavy Blade',
  'rugged face with a small scar on the cheek, short messy brown hair, a long red scarf, dark steel plate armor on both shoulders over a navy tunic, leather belts and big leather gauntlets, a huge wide two-handed greatsword',
  'IMPORTANT: one figure and ONE greatsword per frame. The whole huge blade, from hilt to tip, must be visible in every frame.',
  '큰 칼이 옆 칸에 닿아서 칼날이 짧게 잘려 있어요.',
  [('n_thrust', 'n_thrust', '연속 찌르기 (뽑기 스킬)', 'rapid heavy greatsword thrusts', 0), ('dashatk', 'dashatk', '달리며 공격', 'dashing greatsword slash', 0)]),
]
def strip(cid, row, name):
    fs = S[cid][row]; k = 3; gap = 60; top = max(q[5] for q in fs); bot = max(0, max(q[3] - q[5] for q in fs)); L = max(q[4] for q in fs); cw = L + max(q[2] - q[4] for q in fs)
    o = Image.new('RGB', ((cw * k + gap) * len(fs) + gap, (top + bot) * k + 48), (255, 0, 255))
    for i, (x, y, w, h, ax, ay) in enumerate(fs):
        im = ATL[cid].crop((x, y, x + w, y + h)).resize((w * k, h * k), 0); o.paste(im, (gap + i * (cw * k + gap) + (L - ax) * k, 24 + (top - ay) * k), im)
    p = f'{RD}/{name}.png'; o.save(p); return p, len(fs)
def prompt(cid, ben, desc, guard, n, en, air):
    his = 'her' if cid == 'serin' else 'his'
    return (f'Image 1 is an animation row that shows ONLY the poses. Image 2 is our character in {his} correct look, the "{ben}".\n'
            f'Redraw the animation of image 1 frame by frame as the character of image 2: {desc}.\n{guard}\n'
            f'Keep the same {n} poses in the same order, facing right: {en}.\n'
            'Copy the face, hair, outfit, colors, weapon, body size and pixel size exactly from image 2, the same in every frame.\n'
            f'Exactly {n} frames in a single horizontal row, read left to right.\n'
            'Leave a VERY WIDE empty magenta gap between frames, wider than the weapon is long: no weapon, scarf, hair or cloth may touch or enter the space of the next frame, and nothing may be cut off.\n'
            + ('Feet on the same ground line except the airborne frames, which stay as high as in image 1.\n' if air else 'Feet on the same ground line.\n')
            + 'Draw the character and the weapon only: no slash trails, no energy, no aura, no arrows or bolts in flight, no dust, no motion blur, no effects.\n'
            'Strict pixel art: hard square pixels, no anti-aliasing, no blur, no gradients, limited palette.\n'
            'Solid flat magenta background (#FF00FF). No text, no numbers, no labels, no grid lines, no ground shadow.')
css = re.search(r"H = \['''(.*?)'''\]", open(f'{REPO}/tools/art/req103.py', encoding='utf-8').read(), re.S).group(1)
css = css.replace('.cb{padding:8px 10px}', '.cb{padding:8px 10px;display:flex;gap:10px}.pw{flex:1;min-width:0}.ref{width:190px;flex:none;font-size:8.5pt}.ref img{max-width:100%;max-height:120px}')
tot = sum(len(j[7]) for j in JOBS); H = [css]
H.append(f'''<div class="hero"><small>던전 브레이커 · 모습 맞추기 · 2026-12-22</small><h1>전직 스킬 모습 맞추기</h1>
<p>스킬을 쓸 때 머리나 옷이 다른 사람처럼 바뀌는 줄과, 그림이 붙어 와서 칼이 잘린 줄을 다시 그려요.</p>
<div class="pills">{''.join(f'<span class="pill"><b>{len(j[7])}</b>{j[2]}</span>' for j in JOBS)}<span class="pill"><b>{tot}</b>장 합계</span></div></div>
<h2>뽑는 방법</h2><ol><li><b>갈래 하나에 채팅 하나.</b> 위에서부터 차례로 하면 눈에 많이 띄는 것부터 고쳐져요. 한 갈래만 먼저 해도 돼요.</li>
<li>카드마다 <b>두 장을 순서대로 첨부</b>해요: ① 동작 줄 (<code>art/ref/모습맞춤_줄/</code>) ② 갈래 대기 그림 (<code>art/ref/</code>).</li>
<li>프롬프트를 붙여 넣고, 카드의 <b>저장 이름</b>으로 저장해요.</li>
<li>칸 수가 틀리면 끝에 <code>Exactly N frames, no more, no less.</code> 를, 칼이 옆 칸에 닿으면 <code>Make the gaps between frames much wider.</code> 를 붙여 다시 뽑아요.</li></ol>
<div class="box"><b>받은 그림에서 볼 것:</b> 모든 칸이 ② 그림과 같은 머리 · 옷 · 무기인가요? 무기가 옆 칸에 닿지 않고 끝까지 보이나요?</div>
<div class="box"><b>저작권:</b> 첨부하는 그림은 모두 우리 게임 그림이에요. 다른 게임의 캐릭터 · 이름 · 그림은 넣지 말아 주세요.</div>
<h2>목록</h2><table><tr><th>갈래</th><th>동작</th><th>칸수</th><th>저장 이름</th></tr>''')
cards = []
for cid, bid, bko, ben, desc, guard, why, rows in JOBS:
    idle = f'{REPO}/art/ref/참고_{KO[cid]}_{bko}_대기.png'; assert os.path.exists(idle), idle
    cards.append(f'<h2 class="pb">{KO[cid]} · {bko}</h2><p>{why}</p>')
    for r, ref, ko, en, air in rows:
        name = f'{cid}_{bid}_{r}'; p, n = strip(cid, ref, name)
        H.append(f'<tr><td>{bko}</td><td><b>{ko}</b></td><td>{n}칸</td><td>{name}.png</td></tr>')
        cards.append(f'''<div class="card"><div class="ch"><span class="tag r1">{bko}</span><b>{ko} · {n}칸</b></div><div class="cb"><div class="ref"><img src="{f(p)}"><br>① 모습맞춤_줄/{name}.png<br><br><img src="{f(idle)}"><br>② {os.path.basename(idle)}</div>
<div class="pw"><div class="meta">저장 이름 <code>{name}.png</code></div><pre>{E(prompt(cid, ben, desc, guard, n, en, air))}</pre></div></div></div>''')
H.append('</table>'); H += cards
H.append('<h2>받은 다음</h2><p>받은 그림을 모아서 보내 주세요. 칸 나누기 · 붙이기 · 칸 번호 맞추기는 제가 해요.</p></body></html>')
with tempfile.TemporaryDirectory() as W:
    open(f'{W}/r.html', 'w', encoding='utf-8').write('\n'.join(H))
    open(f'{W}/p.js', 'w').write(f"""const {{ chromium }} = require('playwright');(async () => {{ const b = await chromium.launch(); const p = await b.newPage(); await p.goto('file://{W}/r.html'); await p.waitForTimeout(500);
await p.pdf({{ path: {json.dumps(OUT)}, format: 'A4', printBackground: true, margin: {{ top: '14mm', bottom: '14mm', left: '13mm', right: '13mm' }} }}); await b.close(); }})();""")
    subprocess.run(['node', f'{W}/p.js'], check=True)
print('PDF', OUT, tot, '장')
