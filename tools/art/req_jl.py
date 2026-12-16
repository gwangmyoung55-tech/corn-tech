# 전직 모습 그림 요청서: 갈래마다 새 모습(대기 먼저) → 기본 동작 줄을 새 모습으로 다시 그리기
# 쓰는 법: python3 tools/art/req_jl.py <저장소> <캐릭터> <출력 pdf>     예: python3 tools/art/req_jl.py . mujin docs/....pdf
# 동작 참고 줄 그림(옛 모습)은 art/ref/<이름>_줄/<줄>.png 로 만들어요
import sys, os, re, json, html, subprocess
from PIL import Image
REPO, CID, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
E = html.escape; WORK = '/tmp/req_jl'; os.makedirs(WORK, exist_ok=True)
KO = {'aren': '아렌', 'mujin': '무진', 'serin': '세린'}[CID]
BR = {
 'mujin': [
  ('shade', '영검객', 'Shadow Blade',
   "long black hair tied high, a dark navy and black wrapped robe with a large black scarf around the neck, a white sash belt, dark arm guards, a katana with a dark scabbard and gold guard; calm and cold expression"),
  ('frenzy', '광도객', 'Frenzy Blade',
   "messy spiky black hair with a torn red headband, a worn black robe with red-brown shading and frayed edges, a white sash belt, brown arm wraps, a katana with a crimson glowing blade; wild grinning expression"),
 ],
 'serin': [
  ('bow', '명궁', 'Master Archer',
   "long blonde hair in a high ponytail, pointed elf ears, a green hood and green cloak over a green tunic with a short skirt, brown leather bracers, belts and tall boots, a quiver of arrows on the back, a curved wooden longbow; calm focused expression"),
 ],
 'aren': [
  ('wind', '풍검사', 'Wind Swordsman',
   "the same face, messy brown hair and long red scarf as before, but a NEW light outfit: a sky-blue and white swordsman long coat with two long tails that flutter, a light brown leather chest guard instead of the big metal shoulder plate, a teal cloth sash, light boots, a slim straight longsword with a small teal wind charm on the hilt; calm confident expression"),
  ('heavy', '굉검사', 'Heavy Blade',
   "rugged face with a small scar on the cheek, short messy brown hair, a long red scarf, dark steel plate armor on both shoulders and the chest over a navy tunic, heavy leather belts and big leather gauntlets, a huge wide two-handed greatsword; fierce determined expression"),
 ]}[CID]
FACE_ONLY = {'wind'}   # 컷인이 옛 모습과 거의 같은 갈래: 컷인은 얼굴 · 머리 · 목도리만, 옷은 설명대로
SKR = {'aren': {b: [(f'{b}_{k}', ko, en) for k, ko, en in rows] for b, rows in {
    'wind': [('A', '질풍참 (A 스킬)', 'dashing gale slash'), ('S', '연속 검풍 (S 스킬)', 'rapid sword-wind slashes'),
             ('D', '회오리 검기 (D 스킬)', 'spinning whirlwind slash'), ('F', '검기 폭풍 (F 스킬)', 'sword storm finisher')],
    'heavy': [('A', '대지 가르기 (A 스킬)', 'ground-splitting overhead smash'), ('S', '굉파 (S 스킬)', 'heavy shockwave swing'),
              ('D', '들어치기 (D 스킬)', 'upward launching heavy swing'), ('F', '차지 회전 (F 스킬)', 'charged spinning greatsword attack')]}.items()}}.get(CID, {})
MAN, HIS = ('woman', 'her') if CID == 'serin' else ('man', 'his')
NUM = {'mujin': 1, 'serin': 2, 'aren': 3}[CID]
NOW = {'mujin': '지금은 스킬 쓸 때만 검은 옷이라 다른 사람처럼 바뀌어 보여요.', 'serin': '지금은 명궁 스킬을 쓸 때만 금발 엘프 모습이라 다른 사람처럼 바뀌어 보여요.',
       'aren': '지금은 컷인만 달라서 전직한 느낌이 거의 없어요.'}[CID]
SKIP = {'serin': {'s4'}, 'aren': {'s4'}}.get(CID, set())   # 갈래 스킬 그림이 이미 있는 줄은 빼요 (세린 명궁 F = bow_F)
EN = {'serin': {'atk1': 'quick bow shot 1', 'atk2': 'quick bow shot 2', 'atk3': 'strong bow shot (finisher)', 'dashatk': 'shooting the bow while dashing',
                'jumpatk': 'shooting the bow in the air', 'as': 'rapid arrows fired in the air', 'stomp': 'downward attack on a fallen enemy below',
                'grab': 'grab and kick away'}}.get(CID, {})
# 줄: (칸 수, 한국어, 영어 설명, 공중 동작인가)
ROWS = [
 ('idle', 6, '대기', 'idle breathing loop', 0), ('walk', 8, '걷기', 'walk cycle', 0), ('run', 8, '달리기', 'run cycle', 0),
 ('jump', 6, '점프', 'jump (rise, top, fall)', 1), ('backstep', 5, '뒤로 빠지기', 'quick back step', 0),
 ('atk1', 5, '평타 1', 'basic attack 1', 0), ('atk2', 5, '평타 2', 'basic attack 2', 0), ('atk3', 7, '평타 3', 'basic attack 3 (finisher)', 0),
 ('hit', 2, '맞음', 'getting hit', 0), ('down', 5, '쓰러짐', 'knocked down to the ground', 0), ('getup', 4, '일어나기', 'getting up from the ground', 0),
 ('victory', 4, '승리', 'victory pose', 0), ('dashatk', 6, '대시 공격', 'dash attack', 0), ('jumpatk', 4, '점프 공격', 'jump attack in the air', 1),
 ('grab', 7, '잡기', 'grab and throw', 0), ('as', 7, '공중 스킬', 'air skill', 1), ('stomp', 6, '찍기', 'downward stab on a fallen enemy', 1),
 ('s4', 10, '난무 (F 스킬)', 'flurry of slashes (F skill)', 0),
]
src = open(os.path.join(REPO, 'js/sheets.js')).read()
S = json.loads(re.search(r'const SHEETS = (\{.*?\});\n', src, re.S).group(1))[CID]
ROWS = [(r, len(S[r]), ko, EN.get(r, en), air) for r, n, ko, en, air in ROWS if r in S and r not in SKIP]   # 칸 수는 지금 아틀라스대로
atl = Image.open(os.path.join(REPO, f'img/{CID}.png')).convert('RGBA')
RDIR = os.path.join(REPO, 'art/ref', f'{KO}_줄'); os.makedirs(RDIR, exist_ok=True)
def strip(row):   # 옛 모습 동작 줄: 자홍 바탕에 3배로, 발밑을 맞춰 늘어놓기
    fs = S[row]; k = 3; gap = 24
    top = max(ay for *_, ay in fs); bot = max(h - ay for _, _, _, h, _, ay in fs)
    lefts = [ax for *_, ax, ay in fs]; rights = [w - ax for _, _, w, _, ax, _ in fs]; cw = max(lefts) + max(rights)
    W = (cw * k + gap) * len(fs) + gap; H = (top + bot) * k + 2 * gap
    o = Image.new('RGB', (W, H), (255, 0, 255))
    for i, (x, y, w, h, ax, ay) in enumerate(fs):
        im = atl.crop((x, y, x + w, y + h)).resize((w * k, h * k), Image.NEAREST)
        o.paste(im, (gap + i * (cw * k + gap) + (max(lefts) - ax) * k, gap + (top - ay) * k), im)
    p = os.path.join(RDIR, f'{row}.png'); o.save(p); return p
paths = {r[0]: strip(r[0]) for r in ROWS}
for lst in SKR.values():
    for r, ko, en in lst: paths[r] = strip(r)
cuts = {}
for bid, bko, ben, desc in BR:
    dst = os.path.join(REPO, 'art/ref', f'참고_{KO}_{bko}_컷인.png'); Image.open(os.path.join(REPO, f'img/cut_{CID}_{bid}.png')).save(dst); cuts[bid] = dst

STYLE_END = ("Strict pixel art: hard square pixels, no anti-aliasing, no blur, no gradients, limited palette.\n"
             "Solid flat magenta background (#FF00FF). No text, no numbers, no labels, no grid lines, no ground shadow.")
NOFX = ("Draw the character and the weapon only: no slash trails, no energy, no aura, no afterimages, no dust, no motion blur, no effects.")
def idle_prompt(ben, desc, face=False):
    return ("Image 1 is our pixel art sprite sheet of this character: use it ONLY for the pixel art style, pixel size, body proportions and the idle pose (first row).\n"
            f"Image 2 is an illustration of the same {MAN} after {HIS} class change, \"{ben}\". " + (f"Use image 2 ONLY for {HIS} face, hair and red scarf. {HIS.capitalize()} outfit and weapon are NEW: {desc}.\n" if face else f"Use image 2 for {HIS} new look: {desc}.\n")
            + f"Draw the {MAN} of image 2 as a pixel art sprite in exactly the style and scale of image 1.\n"
            "Create ONE animation row: idle stance, the same breathing idle loop as the first row of image 1.\n"
            "Exactly 6 frames in a single horizontal row, read left to right, evenly spaced with clear empty gaps between frames,\n"
            "full body from head to feet, always facing right, feet on the same ground line, the same height as the character in image 1.\n"
            + NOFX + '\n' + STYLE_END)
def row_prompt(ben, desc, n, en, air):
    return (f"Image 1 is an animation row of our character in {HIS} OLD outfit. Image 2 is the same character in {HIS} NEW look.\n"
            f"Redraw the animation of image 1 frame by frame as the character of image 2 ({ben}: {desc}).\n"
            f"Keep exactly the same {n} poses in the same order, the same timing, the same weapon positions and the same facing (right) as image 1: {en}.\n"
            "Copy the face, hair, outfit, colors, weapon and pixel size exactly from image 2.\n"
            f"Exactly {n} frames in a single horizontal row, read left to right, evenly spaced with clear empty gaps between frames,\n"
            + ("feet on the same ground line except the airborne frames, which stay as high as in image 1.\n" if air else "feet on the same ground line.\n")
            + NOFX + '\n' + STYLE_END)

css = re.search(r"H = \['''(.*?)'''\]", open(os.path.join(REPO, 'tools/art/req103.py'), encoding='utf-8').read(), re.S).group(1)
css = css.replace('.cb{padding:8px 10px}', '.cb{padding:8px 10px;display:flex;gap:10px}.pw{flex:1}.ref{width:200px;flex:none;text-align:center;font-size:8pt;color:#55607a}.ref img{max-width:200px;max-height:90px;border:1px solid #cdd5e3;border-radius:4px}')
H = [css]
f = lambda p: 'file://' + os.path.abspath(p)
n_all = len(BR) * len(ROWS) + sum(len(v) for v in SKR.values())
H.append(f'''<div class="hero"><small>던전 브레이커 · 전직 모습 {NUM} · 2026-12-16</small><h1>{KO} 전직 새 모습</h1>
<p>전직하면 평소 동작까지 갈래의 새 모습으로 바뀌게 해요. {NOW} 갈래마다 <b>① 대기 그림을 먼저 뽑고</b>, <b>② 그 그림을 첨부해서 나머지 동작</b>을 뽑아요.</p>
<div class="pills">{''.join(f'<span class="pill"><b>{len(ROWS) + len(SKR.get(bid, []))}</b>{bko}</span>' for bid, bko, _, _ in BR)}<span class="pill"><b>{n_all}</b>장 합계</span></div></div>
<h2>뽑는 방법</h2><ol>
<li><b>갈래 하나에 채팅 하나.</b> 먼저 <b>대기</b> 카드를 뽑아요. 첨부: <code>art/ref/참고_{KO}_시트.png</code> + 그 갈래의 컷인 (<code>art/ref/참고_{KO}_갈래_컷인.png</code>).</li>
<li>대기 그림이 마음에 들면 저장하고, <b>나머지 카드마다 두 장을 첨부</b>해요: ① 카드에 적힌 옛 동작 줄 (<code>art/ref/{KO}_줄/…png</code>) ② 방금 뽑은 그 갈래의 대기 그림.</li>
<li>카드의 프롬프트를 붙여 넣고 카드의 <b>저장 이름</b>으로 저장해요. 같은 채팅에서 이어서 뽑으면 모습이 잘 맞아요.</li>
<li>칸 수가 틀리면 끝에 <code>Exactly N frames, no more, no less.</code> 를, 모습이 달라지면 <code>Keep the exact same look as image 2.</code> 를 붙여서 다시 뽑아요.</li>
<li><b>한 갈래만 먼저 해도 돼요.</b> 한 갈래의 줄이 다 오면 그 갈래부터 바로 바꿔 넣어요.</li></ol>
<div class="box"><b>중요:</b> 대기 그림이 그 갈래의 "얼굴"이 돼요. 대기 그림이 마음에 들 때까지 여러 번 뽑아도 괜찮아요. 키는 옛 {KO}와 같게, 오른쪽을 보게.</div>
<div class="box"><b>저작권:</b> 모두 우리 게임만의 캐릭터예요. 다른 게임의 캐릭터 · 이름 · 그림을 참고 이미지로 넣지 말아 주세요. 첨부하는 그림은 모두 우리가 전에 뽑은 그림이에요.</div>
<h2>목록 (갈래마다 같은 {len(ROWS)}줄)</h2><table><tr><th>줄</th><th>칸수</th><th>옛 동작 줄 (첨부 ①)</th><th>저장 이름</th></tr>''')
for r, n, ko, en, air in ROWS:
    H.append(f'<tr><td><b>{ko}</b></td><td>{n}칸</td><td>{KO}_줄/{r}.png</td><td>{CID}_&lt;갈래&gt;_{r}.png</td></tr>')
for bid, bko, *_ in BR:
    for r, ko, en in SKR.get(bid, []): H.append(f'<tr><td><b>{bko} {ko}</b></td><td>{len(S[r])}칸</td><td>{KO}_줄/{r}.png</td><td>{CID}_{r}.png</td></tr>')
H.append('</table>')
for bid, bko, ben, desc in BR:
    H.append(f'<h2 class="pb">{bko} ({bid})</h2><div class="fig"><img src="{f(cuts[bid])}" style="max-height:200px"><br>컷인 = 새 모습 기준 · <code>art/ref/참고_{KO}_{bko}_컷인.png</code></div>')
    H.append(f'''<div class="card"><div class="ch"><span class="tag r3">① 먼저</span><b>대기 · 6칸</b> <span class="note">이 갈래의 새 얼굴이 되는 그림</span></div>
<div class="cb"><div class="pw"><div class="meta">첨부: <code>참고_{KO}_시트.png</code> + <code>참고_{KO}_{bko}_컷인.png</code> · 저장 이름 <code>{CID}_{bid}_idle.png</code></div><pre>{E(idle_prompt(ben, desc, bid in FACE_ONLY))}</pre></div></div></div>''')
    for r, n, ko, en, air in ROWS[1:]:
        H.append(f'''<div class="card"><div class="ch"><span class="tag r1">②</span><b>{ko} · {n}칸</b></div>
<div class="cb"><div class="ref"><img src="{f(paths[r])}"><br>첨부 ① {KO}_줄/{r}.png</div><div class="pw"><div class="meta">첨부: ① <code>{KO}_줄/{r}.png</code> ② <code>{CID}_{bid}_idle.png</code> · 저장 이름 <code>{CID}_{bid}_{r}.png</code></div><pre>{E(row_prompt(ben, desc, n, en, air))}</pre></div></div></div>''')
    for r, ko, en in SKR.get(bid, []):
        n = len(S[r])
        H.append(f'''<div class="card"><div class="ch"><span class="tag r2">③ 스킬</span><b>{ko} · {n}칸</b> <span class="note">지금 스킬 그림을 새 모습으로</span></div>
<div class="cb"><div class="ref"><img src="{f(paths[r])}"><br>첨부 ① {KO}_줄/{r}.png</div><div class="pw"><div class="meta">첨부: ① <code>{KO}_줄/{r}.png</code> ② <code>{CID}_{bid}_idle.png</code> · 저장 이름 <code>{CID}_{r}.png</code></div><pre>{E(row_prompt(ben, desc, n, en, 0))}</pre></div></div></div>''')
H.append('<h2>받은 다음</h2><p>받은 그림을 모아서 보내 주세요. 한 갈래씩 보내도 돼요. 칸 나누기 · 붙이기 · 칸 번호 맞추기는 제가 해요.</p></body></html>')
hp = os.path.join(WORK, 'req.html'); open(hp, 'w').write('\n'.join(H))
js = f"""const {{ chromium }} = require('playwright');
(async () => {{ const b = await chromium.launch(); const p = await b.newPage(); await p.goto('file://{hp}'); await p.waitForTimeout(500);
await p.pdf({{ path: {json.dumps(os.path.abspath(OUT))}, format: 'A4', printBackground: true, margin: {{ top: '14mm', bottom: '14mm', left: '13mm', right: '13mm' }} }}); await b.close(); }})();"""
jp = os.path.join(WORK, 'pdf.js'); open(jp, 'w').write(js); subprocess.run(['node', jp], check=True); print('PDF', OUT)
