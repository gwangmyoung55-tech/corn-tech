# 10-7 각성기 그림 요청서: 갈래 각성 동작 6줄 + 풍검사 새 컷인 1장 + 갈래 큰 효과 6장
# 쓰는 법: python3 tools/art/req_awk.py <저장소> <출력 pdf>
# 저장 이름: <캐릭터>_<갈래>_awk.png → 줄 <갈래>_awk (build_jl.py) · cut_aren_wind.png → img/ (cuts10.py처럼 300px 높이) · fx_awk_<sty>.png → efx.png e_awk_<sty>
import sys, os, re, json, html, subprocess
from PIL import Image
REPO, OUT = sys.argv[1], sys.argv[2]
E = html.escape; WORK = '/tmp/req_awk'; os.makedirs(WORK, exist_ok=True)
KO = {'aren': '아렌', 'mujin': '무진', 'serin': '세린'}
src = open(os.path.join(REPO, 'tools/art/req_jn.py'), encoding='utf-8').read()
BR = eval(re.search(r'^BR = (\{.*?^\})', src, re.S | re.M).group(1))
GUARD = {'serin': "IMPORTANT: her hair is GOLDEN BLONDE (bright yellow) exactly like image 2 - NOT silver, NOT white, NOT grey. Her clothes are GREEN like image 2. Same young face and same height as image 2.\n"}
MAN = {'serin': ('woman', 'her')}
src103 = open(os.path.join(REPO, 'tools/art/req103.py'), encoding='utf-8').read()
css = re.search(r"H = \['''(.*?)'''\]", src103, re.S).group(1)
css = css.replace('.cb{padding:8px 10px}', '.cb{padding:8px 10px;display:flex;gap:10px}.pw{flex:1}.ref{width:200px;flex:none;text-align:center;font-size:8pt;color:#55607a}.ref img{max-width:200px;max-height:80px;border:1px solid #cdd5e3;border-radius:4px;margin-bottom:3px}')
SH = json.loads(re.search(r'const SHEETS = (\{.*?\});\n', open(os.path.join(REPO, 'js/sheets.js')).read(), re.S).group(1))
exec(re.search(r'^def strip\(.*?(?=^\S)', src, re.S | re.M).group(0))   # 아틀라스 줄 → 자홍 바탕 줄 그림 (req_jn.py와 같음)
STYLE_END = ("Strict pixel art: hard square pixels, no anti-aliasing, no blur, no gradients, limited palette.\n"
             "Solid flat magenta background (#FF00FF). No text, no numbers, no labels, no grid lines, no ground shadow.")
# 갈래 각성 동작 (8칸) — 이름 · 연출 · 칸 설명
AW = {
 'wind':   ('천공검풍', 'a whirlwind of sword waves', "1 ready stance, 2 raise the sword high overhead, 3 spin the body with a wide horizontal sword sweep, 4 keep spinning, sword behind, 5 spin again with a low sweep, 6 spin with a high sweep, 7 thrust the sword straight up to the sky, 8 heroic finishing pose with the coat tails flying"),
 'heavy':  ('굉천일격', 'leaping greatsword slams', "1 crouch gripping the greatsword low, 2 leap upward with the greatsword raised over the head, 3 top of the jump, greatsword held high with both hands, 4 falling down, swinging the greatsword downward, 5 slam the greatsword into the ground in a low crouch, 6 pull the greatsword out and stand up, 7 raise the greatsword high with both hands, 8 finishing stance with the greatsword on the shoulder"),
 'shade':  ('영겁분신참', 'shadow dashes and one final cut', "1 low iaido stance with the hand on the hilt, 2 low forward dash pose drawing the katana, 3 wide horizontal slash, 4 crouched after the slash, katana extended, 5 another dash slash upward, 6 standing with the back half turned, sheathing slowly, 7 katana fully sheathed with a click, eyes closed, 8 calm standing pose"),
 'frenzy': ('광혈난무', 'a wild flurry of slashes', "1 wild crouch with a grin, 2 frantic high slash, 3 frantic low slash, 4 spinning backhand slash, 5 overhead chop, 6 rising slash, 7 huge overhead swing with both hands, 8 laughing finishing pose with the crimson katana pointed forward"),
 'bow':    ('천궁관통', 'an arrow shot to the sky that falls as a giant arrow', "1 ready stance with the bow, 2 aim straight up at the sky with a full draw, 3 release upward, 4 reach back to the quiver for a new arrow, 5 nock and draw aiming forward and down, 6 hold the full draw, 7 release with a strong recoil, 8 finishing pose with the bow lowered"),
 'xbow':   ('연노난사', 'a crossbow barrage', "1 ready stance holding the crossbow, 2 aim the crossbow forward, 3 fire with a small recoil, 4 fire again aiming slightly up, 5 fire again aiming slightly down, 6 fire again, 7 brace the crossbow at the hip and fire, 8 finishing pose with the crossbow resting on the shoulder"),
}
FX = [  # sty, 갈래, 설명(영어), 칸 수
 ('storm', 'wind', "a huge cyan and white whirlwind tornado full of small sword-blade shapes, growing from small to huge and then bursting outward", 5),
 ('slam', 'heavy', "a huge orange ground impact explosion with cracked earth and rocks flying up, from small to big, then fading smoke", 5),
 ('clones', 'shade', "a giant violet diagonal sword slash line splitting the air with purple shadow shards, growing then fading", 5),
 ('frenzy', 'frenzy', "a giant crimson crescent slash with red energy streaks, growing then fading", 5),
 ('meteor', 'bow', "a giant glowing green and white arrow of light hitting the ground and exploding in a ring of light", 5),
 ('barrage', 'xbow', "a row of small yellow and orange explosions with sparks, from first spark to full blasts to fading", 5),
]
def jname(bid): return next((b[1], c) for c, L in BR.items() for b in L if b[0] == bid)
cards = []
for cid, L in BR.items():
    old = strip(cid, 'awk', os.path.join(REPO, 'art/ref', f'{KO[cid]}_줄', 'awk.png'))
    for bid, bko, ben, desc in L:
        nm, what, frames = AW[bid]; man, his = MAN.get(cid, ('man', 'his'))
        idle = os.path.join(REPO, 'art/ref', f'참고_{KO[cid]}_{bko}_대기.png')
        p = (f"Image 1 is an animation row of our character's ultimate skill in {his} OLD outfit. Image 2 is the same character in {his} NEW look ({ben}): {desc}.\n"
             f"Draw a NEW 8-frame animation of {his} ultimate skill \"{nm}\" ({what}) as the character of image 2.\n"
             f"Frames: {frames}.\n" + GUARD.get(cid, '') +
             f"Copy the face, hair, outfit, colors, weapon and pixel size exactly from image 2 (the {man} must look exactly like image 2, not like image 1). Use image 1 only for the size and pixel style.\n"
             "Exactly 8 frames in a single horizontal row, read left to right, evenly spaced with clear empty gaps between frames, all facing right, feet on the same ground line except airborne poses.\n"
             "Draw the character and the weapon only: no slash trails, no energy, no aura, no afterimages, no effects.\n" + STYLE_END)
        cards.append(('동작', f'{KO[cid]} {bko}', f'각성 「{nm}」 · 8칸', [(old, f'① {KO[cid]}_줄/awk.png'), (idle, f'② 참고_{KO[cid]}_{bko}_대기.png')], f'{cid}_{bid}_awk.png', p))
cut_old = os.path.join(REPO, 'art/ref/참고_아렌_광검사_컷인.png'); idle_w = os.path.join(REPO, 'art/ref/참고_아렌_풍검사_대기.png')
d_w = BR['aren'][0][3]
cards.append(('컷인', '아렌 풍검사', '각성 컷인 · 1장', [(cut_old, '① 참고_아렌_광검사_컷인.png (그림체)'), (idle_w, '② 참고_아렌_풍검사_대기.png (새 모습)')], 'cut_aren_wind.png',
    "Image 1 is a cut-in portrait from our game (use it ONLY for the art style, framing, size and pose energy). Image 2 is our character Aren in his NEW look (Wind Swordsman): " + d_w + ".\n"
    "Draw a new cut-in portrait of Aren in the NEW look of image 2: upper body, three-quarter view facing right, holding the slim longsword ready, the red scarf and the sky-blue coat tails flowing in the wind, confident expression.\n"
    "Same face and hair as image 2. NOT the dark armor of image 1.\n"
    "Pixel art in the same style and size as image 1. Solid flat magenta background (#FF00FF). No text, no frame, no effects."))
for sty, bid, desc, n in FX:
    bko, cid = jname(bid)
    cards.append(('효과', f'{KO[cid]} {bko}', f'각성 효과 · {n}칸', [], f'fx_awk_{sty}.png',
        f"A pixel art special effect animation for a 2D side-scrolling action game: {desc}.\n"
        f"Exactly {n} frames in a single horizontal row, read left to right, evenly spaced with clear empty gaps, the effect centered in each frame and touching the same ground line.\n"
        "Effect only: no characters, no weapons, no ground, no background scenery.\n" + STYLE_END))
H = [css, f'''<div class="hero"><small>던전 브레이커 · 각성기 새 연출 · 2026-12-17</small><h1>각성기 그림 요청서</h1>
<p>각성기 연출을 코드로 먼저 바꿨어요. 이 그림들이 오면 더 멋지게 바뀌어요. 지금은 전직해도 각성 때 <b>옛 옷</b>이 나와서, 갈래마다 새 모습 각성 동작이 꼭 필요해요.</p>
<div class="pills"><span class="pill"><b>6</b>각성 동작</span><span class="pill"><b>1</b>컷인</span><span class="pill"><b>6</b>큰 효과</span><span class="pill"><b>{len(cards)}</b>장 합계</span></div></div>
<h2>뽑는 방법</h2><ol>
<li><b>각성 동작(6장)이 가장 중요해요.</b> 카드마다 ① 옛 각성 줄 ② 갈래 대기 그림을 같이 붙여요.</li>
<li>컷인은 ① 광검사 컷인(그림체 참고) ② 풍검사 대기 그림을 붙여요.</li>
<li>효과(6장)는 첨부 없이 프롬프트만 넣어요. 칸 수가 틀리면 <code>Exactly N frames, no more, no less.</code> 를 붙여 다시 뽑아요.</li>
<li>세린은 꼭 금발 · 초록 옷인지 확인해 주세요.</li>
<li>순서 상관없이 zip으로 보내 주세요. 저장 이름을 못 맞춰도, 카드 순서대로면 제가 맞춰요.</li></ol>
<div class="box"><b>저작권:</b> 모두 우리 게임만의 캐릭터예요. 다른 게임의 캐릭터 · 이름 · 그림을 참고 이미지로 넣지 말아 주세요.</div>
<h2>목록</h2><table><tr><th>#</th><th>종류</th><th>누구</th><th>내용</th><th>저장 이름</th></tr>''']
f = lambda p: 'file://' + os.path.abspath(p)
for i, (kind, who, what, refs, save, p) in enumerate(cards, 1): H.append(f'<tr><td>{i}</td><td>{kind}</td><td>{who}</td><td>{E(what)}</td><td>{save}</td></tr>')
H.append('</table>')
for i, (kind, who, what, refs, save, p) in enumerate(cards, 1):
    ref = ''.join(f'<img src="{f(r)}"><br>{E(t)}<br>' for r, t in refs) or '첨부 없음'
    H.append(f'''<div class="card"><div class="ch"><span class="tag r1">{i}. {kind}</span><b>{E(who)} · {E(what)}</b></div>
<div class="cb"><div class="ref">{ref}</div><div class="pw"><div class="meta">저장 이름 <code>{save}</code></div><pre>{E(p)}</pre></div></div></div>''')
H.append('<h2>받은 다음</h2><p>받은 그림을 모아서 보내 주세요. 칸 나누기 · 크기 맞추기 · 붙이기는 제가 해요.</p></body></html>')
hp = os.path.join(WORK, 'req.html'); open(hp, 'w').write('\n'.join(H))
js = f"""const {{ chromium }} = require('playwright');
(async () => {{ const b = await chromium.launch(); const p = await b.newPage(); await p.goto('file://{hp}'); await p.waitForTimeout(500);
await p.pdf({{ path: {json.dumps(os.path.abspath(OUT))}, format: 'A4', printBackground: true, margin: {{ top: '14mm', bottom: '14mm', left: '13mm', right: '13mm' }} }}); await b.close(); }})();"""
jp = os.path.join(WORK, 'pdf.js'); open(jp, 'w').write(js); subprocess.run(['node', jp], check=True); print('PDF', OUT, len(cards))
