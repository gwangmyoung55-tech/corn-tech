# 2단계 그림 요청서: 뽑기 새 스킬 18개를 갈래마다 새 모습으로 (갈래 대기 + 옛 스킬 줄을 첨부)
# 쓰는 법: python3 tools/art/req_jn.py <저장소> <출력 pdf>
# 저장 이름 <캐릭터>_<갈래>_n_<id>.png → 아틀라스 줄 <갈래>_n_<id> (jobRowFor가 알아서 바꿔 그려요)
import sys, os, re, json, html, ast, subprocess
from PIL import Image
REPO, OUT = sys.argv[1], sys.argv[2]
E = html.escape; WORK = '/tmp/req_jn'; os.makedirs(WORK, exist_ok=True)
KO = {'aren': '아렌', 'mujin': '무진', 'serin': '세린'}
BR = {
 'aren': [('wind', '풍검사', 'Wind Swordsman', "messy brown hair, a long red scarf, a sky-blue and white long coat with two fluttering tails, white sleeves, a brown leather chest guard, a teal cloth sash, brown boots, a slim straight longsword with a small teal wind charm"),
          ('heavy', '광검사', 'Heavy Blade', "rugged face with a small cheek scar, short messy brown hair, a long red scarf, dark steel plate armor on the shoulders and chest over a navy tunic, heavy leather belts, big leather gauntlets, a huge wide two-handed greatsword")],
 'mujin': [('shade', '영검객', 'Shadow Blade', "long black hair tied high, a dark navy and black wrapped robe with a large black scarf around the neck, a white sash belt, dark arm guards, a katana with a dark scabbard and gold guard; calm and cold"),
           ('frenzy', '광도객', 'Frenzy Blade', "messy spiky black hair with a torn red headband, a worn black robe with frayed edges, a white sash belt, brown arm wraps, a katana with a crimson blade; wild grin")],
 'serin': [('bow', '명궁', 'Master Archer', "long blonde hair in a high ponytail, pointed elf ears, a green hood and green cloak over a green tunic with a short skirt, brown leather bracers, belts and tall boots, a quiver on the back, a curved wooden longbow"),
           ('xbow', '석궁사', 'Crossbow Ranger', "long blonde hair in a high ponytail with a green hair tie, a short green hooded tunic with a pleated skirt, brown leather bracers and tall boots, a belt quiver of bolts at the hip, a wooden crossbow with a steel bow held in both hands. She uses the crossbow, not a longbow: wherever image 1 pulls a bowstring, she aims and fires the crossbow instead")],
}
GUARD = {'serin': "IMPORTANT: her hair is GOLDEN BLONDE (bright yellow) exactly like image 2 - NOT silver, NOT white, NOT grey. Her clothes are GREEN like image 2 (green hood and cloak or green tunic) - NOT beige, NOT olive armor. Same young face and same height as image 2.\n"}
ONLY = os.environ.get('ONLY', '')   # ONLY=serin 이면 그 캐릭터 카드만
HAVE = {('serin', 'xbow', 'n_venom'), ('serin', 'xbow', 'n_whirl')}   # 이미 있는 그림
MAN = {'serin': ('woman', 'her')}
src103 = open(os.path.join(REPO, 'tools/art/req103.py'), encoding='utf-8').read()
SK = ast.literal_eval(re.search(r'^SK = (\[.*?^\])', src103, re.S | re.M).group(1))   # (캐릭터, id, 이름, 등급, 설명, 핵심 칸, 칸 수, 영어 이름, 칸 설명)
css = re.search(r"H = \['''(.*?)'''\]", src103, re.S).group(1)
css = css.replace('.cb{padding:8px 10px}', '.cb{padding:8px 10px;display:flex;gap:10px}.pw{flex:1}.ref{width:200px;flex:none;text-align:center;font-size:8pt;color:#55607a}.ref img{max-width:200px;max-height:70px;border:1px solid #cdd5e3;border-radius:4px;margin-bottom:3px}')
SH = json.loads(re.search(r'const SHEETS = (\{.*?\});\n', open(os.path.join(REPO, 'js/sheets.js')).read(), re.S).group(1))

def strip(cid, row, dst):   # 아틀라스 줄을 자홍 바탕에 3배로, 발밑을 맞춰 늘어놓기
    S = SH[cid]; atl = Image.open(os.path.join(REPO, f'img/{cid}.png')).convert('RGBA'); fs = S[row]; k = 3; gap = 24
    top = max(ay for *_, ay in fs); bot = max(h - ay for _, _, _, h, _, ay in fs)
    lefts = [ax for *_, ax, ay in fs]; rights = [w - ax for _, _, w, _, ax, _ in fs]; cw = max(lefts) + max(rights)
    o = Image.new('RGB', ((cw * k + gap) * len(fs) + gap, (top + bot) * k + 2 * gap), (255, 0, 255))
    for i, (x, y, w, h, ax, ay) in enumerate(fs):
        im = atl.crop((x, y, x + w, y + h)).resize((w * k, h * k), Image.NEAREST)
        o.paste(im, (gap + i * (cw * k + gap) + (max(lefts) - ax) * k, gap + (top - ay) * k), im)
    os.makedirs(os.path.dirname(dst), exist_ok=True); o.save(dst); return dst

STYLE_END = ("Strict pixel art: hard square pixels, no anti-aliasing, no blur, no gradients, limited palette.\n"
             "Solid flat magenta background (#FF00FF). No text, no numbers, no labels, no grid lines, no ground shadow.")
NOFX = "Draw the character and the weapon only: no slash trails, no energy, no aura, no afterimages, no dust, no motion blur, no effects, no summoned objects."
def prompt(cid, ben, desc, n, title, frames):
    man, his = MAN.get(cid, ('man', 'his'))
    return (f"Image 1 is an animation row of our character doing the skill \"{title}\" in {his} OLD outfit. Image 2 is the same character in {his} NEW look ({ben}): {desc}.\n"
            f"Redraw the animation of image 1 frame by frame as the character of image 2.\n"
            f"Keep exactly the same {n} poses in the same order, the same timing, the same weapon positions and the same facing (right) as image 1.\n"
            + (f"Pose notes: {frames}\n" if frames else '')
            + GUARD.get(cid, '')
            + f"Copy the face, hair, outfit, colors, weapon and pixel size exactly from image 2 (the {man} must look exactly like image 2, not like image 1).\n"
            f"Exactly {n} frames in a single horizontal row, read left to right, evenly spaced with clear empty gaps between frames, feet on the same ground line except airborne poses.\n"
            + NOFX + '\n' + STYLE_END)

f = lambda p: 'file://' + os.path.abspath(p)
jobs = []   # (캐릭터, 갈래, 갈래 이름, 영어, 설명, [(줄, 이름, 칸, 영어 제목, 칸 설명, 옛 줄 그림)])
for cid, brs in BR.items():
    if ONLY and cid != ONLY: continue
    for bid, bko, ben, desc in brs:
        idle = strip(cid, f'{bid}_idle', os.path.join(REPO, 'art/ref', f'참고_{KO[cid]}_{bko}_대기.png'))
        rows = []
        for c, sid, nm, rar, sdesc, key, n0, en, frames, *extra in SK:
            frames = ' '.join([frames, *extra])
            if c != cid or (cid, bid, sid) in HAVE: continue
            n = len(SH[cid][sid]); ref = strip(cid, sid, os.path.join(REPO, 'art/ref', f'{KO[cid]}_줄', f'{sid}.png'))
            rows.append((sid, nm, n, en, frames if n == n0 else '', ref, key))
        jobs.append((cid, bid, bko, ben, desc, idle, rows))
total = sum(len(j[6]) for j in jobs)

H = [css, f'''<div class="hero"><small>던전 브레이커 · 전직 2단계 · 2026-12-17</small><h1>뽑기 새 스킬 × 갈래 모습</h1>
<p>뽑기로 얻는 새 스킬을 쓸 때도 갈래의 새 모습이 나오게 해요. 지금은 갈래의 평타 같은 기본 동작을 빌려 쓰고 있어요. 스킬마다 <b>옛 스킬 줄</b>과 <b>그 갈래의 대기 그림</b>을 첨부해서, 같은 동작을 새 모습으로 다시 그려요.</p>
<div class="pills">{''.join(f'<span class="pill"><b>{len(j[6])}</b>{j[2]}</span>' for j in jobs)}<span class="pill"><b>{total}</b>장 합계</span></div></div>
<h2>뽑는 방법</h2><ol>
<li><b>갈래 하나에 채팅 하나.</b> 같은 채팅에서 이어서 뽑으면 모습이 잘 맞아요.</li>
<li>카드마다 <b>두 장을 첨부</b>해요: ① 옛 스킬 줄 (<code>art/ref/&lt;캐릭터&gt;_줄/n_….png</code>) ② 그 갈래의 대기 그림 (<code>art/ref/참고_&lt;캐릭터&gt;_&lt;갈래&gt;_대기.png</code>).</li>
<li>프롬프트를 붙여 넣고 카드의 <b>저장 이름</b>으로 저장해요.</li>
<li>칸 수가 틀리면 끝에 <code>Exactly N frames, no more, no less.</code> 를, 모습이 옛 옷으로 돌아가면 <code>Keep the exact same look as image 2.</code> 를 붙여서 다시 뽑아요.</li>
<li><b>한 갈래씩 보내도 돼요.</b> 갈래 하나의 그림이 오면 그 갈래부터 바로 넣어요.</li></ol>
''' + ('''<div class="box"><b>다시 뽑기 (세린):</b> 지난번 그림은 <b>은발 · 베이지 옷</b>으로 나와서 못 넣었어요. <b>새 채팅</b>에서 시작하고, 매번 ② 대기 그림을 꼭 붙여 주세요. 머리가 금발이 아니거나 옷이 초록이 아니면 <code>Her hair must be golden blonde and her clothes green, exactly like image 2.</code> 를 붙여 다시 뽑아요.</div>''' if ONLY == 'serin' else '') + f'''<div class="box"><b>효과는 그리지 않아요.</b> 칼날 소환, 연막, 독, 매 같은 효과는 게임이 따로 그려요. 캐릭터와 무기만 그려 주세요.</div>
<div class="box"><b>저작권:</b> 모두 우리 게임만의 캐릭터예요. 다른 게임의 캐릭터 · 이름 · 그림을 참고 이미지로 넣지 말아 주세요.</div>
<h2>목록</h2><table><tr><th>갈래</th><th>스킬</th><th>칸수</th><th>저장 이름</th></tr>''']
for cid, bid, bko, ben, desc, idle, rows in jobs:
    for sid, nm, n, *_ in rows: H.append(f'<tr><td>{KO[cid]} {bko}</td><td>{nm}</td><td>{n}칸</td><td>{cid}_{bid}_{sid}.png</td></tr>')
H.append('</table>')
for cid, bid, bko, ben, desc, idle, rows in jobs:
    H.append(f'<h2 class="pb">{KO[cid]} · {bko} ({bid})</h2><div class="fig"><img src="{f(idle)}" style="max-height:110px"><br>첨부 ② <code>art/ref/참고_{KO[cid]}_{bko}_대기.png</code> (모든 카드 공통)</div>')
    for sid, nm, n, en, frames, ref, key in rows:
        H.append(f'''<div class="card"><div class="ch"><span class="tag r1">{bko}</span><b>{nm} · {n}칸</b> <span class="note">{E(key)}</span></div>
<div class="cb"><div class="ref"><img src="{f(ref)}"><br>① {KO[cid]}_줄/{sid}.png<br><img src="{f(idle)}"><br>② 참고_{KO[cid]}_{bko}_대기.png</div><div class="pw"><div class="meta">저장 이름 <code>{cid}_{bid}_{sid}.png</code></div><pre>{E(prompt(cid, ben, desc, n, en, frames))}</pre></div></div></div>''')
H.append('<h2>받은 다음</h2><p>받은 그림을 모아서 보내 주세요. 칸 나누기 · 크기 맞추기 · 붙이기는 제가 해요.</p></body></html>')
hp = os.path.join(WORK, 'req.html'); open(hp, 'w').write('\n'.join(H))
js = f"""const {{ chromium }} = require('playwright');
(async () => {{ const b = await chromium.launch(); const p = await b.newPage(); await p.goto('file://{hp}'); await p.waitForTimeout(500);
await p.pdf({{ path: {json.dumps(os.path.abspath(OUT))}, format: 'A4', printBackground: true, margin: {{ top: '14mm', bottom: '14mm', left: '13mm', right: '13mm' }} }}); await b.close(); }})();"""
jp = os.path.join(WORK, 'pdf.js'); open(jp, 'w').write(js); subprocess.run(['node', jp], check=True); print('PDF', OUT, total)
