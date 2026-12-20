# 12-3 균열 1단계 그림 요청서: 숲 균열 몬스터 5장(보통 4 + 보스 1) + 균열 효과 3장
# 쓰는 법: python3 tools/art/req_rift.py <저장소> <출력 pdf>
#          python3 tools/art/req_rift.py --check <pdf>          (요청서 점검, 틀리면 exit 1)
# 저장 이름: e_r_gob.png · e_r_sling.png · e_r_boar.png · e_r_shield.png · e_r_boss.png · fx_rift_aura.png · fx_rift_gate.png · fx_rift_seed.png
#   → 받으면 ebuild9.py처럼 잘라 ESHEETS.r_<적>으로 붙여요. 그러면 지금의 ×1.12 · 보라 덧칠 대신 새 그림을 써요 (render.js drawEnemy).
#   원래 몬스터 그림 참고: art/ref/균열_원래_<적>.png (img/e_<적>.png에서 줄마다 첫 칸을 잘라 만들어요, 없으면 다시 만들어요)
#   지금 균열 숲 화면: art/ref/참고_균열숲_화면.png (없으면 /tmp/db-test/rift/battle.png를 써요 — node tools/test/rift.js shots)
import sys, os, re, json, html, subprocess

SAVES = ['e_r_gob.png', 'e_r_sling.png', 'e_r_boar.png', 'e_r_shield.png', 'e_r_boss.png', 'fx_rift_aura.png', 'fx_rift_gate.png', 'fx_rift_seed.png']
BAD = ['던전앤파이터', 'Dungeon Fighter', 'DNF', 'Dungeon & Fighter']

def check(pdf):
    bad = []
    if not os.path.exists(pdf): print('FAIL', ['PDF 없음: ' + pdf]); sys.exit(1)
    txt = subprocess.run(['pdftotext', '-layout', pdf, '-'], capture_output=True, text=True).stdout
    one = re.sub(r'\s+', ' ', txt)
    pages = int(re.search(r'Pages:\s+(\d+)', subprocess.run(['pdfinfo', pdf], capture_output=True, text=True).stdout).group(1))
    imgs = len([l for l in subprocess.run(['pdfimages', '-list', pdf], capture_output=True, text=True).stdout.splitlines()[2:] if l.strip()])
    for s in SAVES:
        if s not in one: bad.append('files: 저장 이름 없음 ' + s)
    if '#FF00FF' not in one: bad.append('bg: #FF00FF 없음')
    if one.count('facing right') < 5: bad.append('face: facing right ' + str(one.count('facing right')))
    if one.count('grown older') < 5: bad.append('grown: 자란 모습 설명 ' + str(one.count('grown older')))
    if pages < 5: bad.append(f'pages: {pages}쪽 (5쪽 이상)')
    if imgs < 5: bad.append(f'refs: 그림 {imgs}개 (5개 이상)')
    for b in BAD:
        if b in one: bad.append('names: 다른 게임 이름 ' + b)
    print('FAIL' if bad else 'OK', bad, f'({pages}쪽, 그림 {imgs}개)')
    sys.exit(1 if bad else 0)

if __name__ == '__main__' and sys.argv[1] == '--check': check(sys.argv[2])

# ───────── 만들기 ─────────
STYLE_END = ("Strict pixel art: hard square pixels, no anti-aliasing, no blur, no gradients, limited palette.\n"
             "Solid flat magenta background (#FF00FF). No text, no numbers, no labels, no grid lines, no ground shadow.")
HEAD = ("Pixel art sprite sheet of an enemy for an original 2D side-scrolling beat 'em up action RPG.\n"
        "The attached image shows the ORIGINAL version of this same enemy from our game: keep its species, silhouette idea, weapon type and pixel style,\n"
        "but draw it grown older, bigger and stronger, corrupted by a purple dimensional rift.\n"
        "Rift look: deep violet and black tones mixed into its old colors, thin glowing purple cracks on the skin and gear like broken glass,\n"
        "small floating black-purple shards near the body, eyes glowing bright violet. Keep it readable: the body must still be clearly visible.\n")
NOFX = ("Draw the enemy and its weapon only: no thrown objects in flight, no purple fire around the body, no aura, no magic circles, no slash trails,\n"
        "no dust, no smoke, no motion blur (the game adds the aura and effects).\n")

def enemy_prompt(desc, size, rows):
    lay = (f"Layout: {len(rows)} horizontal rows, read left to right, one animation per row,\n"
           "frames evenly spaced with clear empty gaps between frames and between rows,\n"
           "all frames at the same scale, always facing right, feet on the same ground line in each row.\n")
    rr = ''.join(f'Row {i+1} "{n}", exactly {c} frames: {t}\n' for i, (n, c, t) in enumerate(rows))
    return HEAD + f"Enemy: {desc}\nSize: {size}\n\n" + lay + rr + NOFX + STYLE_END

IDLE = ('idle', 4, 'a subtle breathing idle loop, the shards slowly floating.')
WALK = ('walk', 6, 'a walk cycle loop toward the right.')
HURT = ('hurt', 6, '1 flinch backward from a hit, 2 stagger, 3 knocked off the feet falling backward, 4 lying flat on the back on the ground, 5 pushing up to one knee, 6 standing again.')
BIG = 'about 1.12 times taller than the original enemy in the attached image.'

MOBS = [
  ('gob', '균열 숲 · 기본 적', '균열 고블린', '원래 고블린이 자란 모습. 두 마리가 양쪽에서 끼고(협공), 멀리서 짧게 뛰어들어 찔러요(돌진 찌르기).',
   'e_r_gob.png',
   enemy_prompt('a goblin warrior grown older and taller, wiry muscles, a torn dark leather vest, a heavy wooden club now cracked open with violet light inside, a ragged violet sash.', BIG,
                [IDLE, WALK, ('attack', 6, '1 raise the club, 2 club high over the shoulder, 3 lunge forward and swing down hard, 4 club low in front after the hit, 5 pull back, 6 return to stance.'), HURT])),
  ('sling', '균열 숲 · 원거리', '균열 투석병', '원래 투석 고블린이 자란 모습. 내가 달려가는 쪽을 미리 노려 던지고, 가까이 오면 뒤로 뛰어 물러나요.',
   'e_r_sling.png',
   enemy_prompt('a lean goblin slinger grown older, a hood of dark green cloth with violet cracks, a long leather sling, a pouch of glowing violet-cracked stones at the hip.', BIG,
                [IDLE, WALK, ('attack', 6, '1 take a stone from the pouch, 2 load the sling, 3 whirl the sling over the head, 4 release forward with the hand now empty, 5 follow-through, 6 return to stance.'), HURT])),
  ('boar', '균열 숲 · 돌진', '균열 멧돼지', '원래 멧돼지가 자란 모습. 돌진하다 지나치면 되돌아 한 번 더 달려요. 가까우면 앞발로 땅을 찍어요(새 줄 "attack").',
   'e_r_boar.png',
   enemy_prompt('a huge wild boar grown older, black-purple bristly hide, long cracked tusks glowing violet at the tips, jagged dark shards growing out of its back like a ridge.',
                'about 1.12 times bigger than the original boar in the attached image: a four-legged animal about 1.4 times wider than tall.',
                [IDLE, WALK, ('charge', 6, '1 crouch low with the head down, 2 scrape the ground with a front hoof, 3 to 6 a full-speed gallop loop with the body stretched long.'),
                 ('attack', 6, '1 rear up on the hind legs, 2 front hooves high, 3 slam both front hooves down to the ground, 4 hooves on the ground with the head low, 5 lift the head, 6 return to stance.'), HURT])),
  ('shield', '균열 숲 · 막는 적', '균열 방패병', '원래 방패병이 자란 모습. 앞에서 오는 공격을 막고, 다친 동료 앞을 막아 주고(엄호), 방패로 세게 밀쳐요.',
   'e_r_shield.png',
   enemy_prompt('a sturdy goblin shield-bearer grown older and broader, a big round wooden shield reinforced with dark iron and split by a glowing violet crack, a short spear, a dented iron cap.', BIG,
                [IDLE, WALK, ('attack', 6, '1 brace behind the shield, 2 pull the shield back, 3 bash the shield forward hard, 4 shield pushed far forward, 5 pull back, 6 return to stance.'), HURT])),
]
BOSS = ('boss', '균열 숲 · 보스', '균열 고블린 대장',
        '원래 고블린 대장이 자란 모습. 1단계 분신 돌진(진짜 하나 + 가짜 둘) · 2단계 연속 돌진 · 3단계 균열 폭주. 내려찍기 · 뛰어 내려찍기 · 포효(부하 부르기).',
        'e_r_boss.png',
        enemy_prompt('a towering goblin chieftain grown older and much bigger, heavy dark armor plates with violet cracks, a crown of black crystal shards, a tattered violet cape, '
                     'a huge two-handed cleaver whose blade is split by a glowing violet rift.', 'about 1.12 times bigger than the original boss in the attached image.',
                     [IDLE, WALK,
                      ('attack', 6, '1 raise the cleaver over the right shoulder, 2 wind-up, 3 huge slash forward, 4 follow-through with the blade low, 5 pull back, 6 return to stance.'),
                      ('slam', 6, '1 crouch, 2 leap up with the cleaver raised overhead in both hands, 3 highest point, 4 falling, 5 landing with the blade driven into the ground, 6 pulling it out.'),
                      ('charge', 4, 'a 4-frame running loop leaning far forward, the cleaver held low behind the body.'),
                      ('roar', 4, '1 lean back, 2 roar with the arms spread wide, 3 roar, 4 return to stance.'),
                      HURT]))

FX_END = ("Strict pixel art: hard square pixels, no anti-aliasing, no blur, limited palette of about 6 colors (violet, black, white highlights).\n"
          "Solid flat magenta background (#FF00FF). No text, no numbers, no grid lines, no shadow.")
FX_HEAD = "Pixel art visual effect sprite strip for an original 2D side-scrolling beat 'em up action RPG:\n"
FXS = [
  ('균열 아우라', 6, '균열 몬스터 몸 둘레에 겹쳐 그리는 보라 불꽃 테두리', 'fx_rift_aura.png',
   FX_HEAD + "a ring of flickering violet-black flames rising upward, shaped like a tall empty outline (about 2 times taller than wide) with a hollow middle so a character can stand inside, "
   "small black shards floating up, a 6-frame flickering loop, exactly 6 frames in a single horizontal row, evenly spaced with clear gaps, all frames on the same ground line, the effect only.\n" + FX_END),
  ('소환 틈', 5, '대장이 부하를 부를 때 · 정예가 순간이동할 때 열리는 틈', 'fx_rift_gate.png',
   FX_HEAD + "a vertical tear in the air opening and closing, tall and narrow (about 3 times taller than wide), jagged edges of white-violet light around a black void: "
   "1 a thin glowing line, 2 the tear opening, 3 fully open with shards spilling out, 4 closing, 5 a fading line, exactly 5 frames in a single horizontal row, evenly spaced with clear gaps, the effect only.\n" + FX_END),
  ('균열 씨앗 폭발', 5, '정예 특성 "균열 씨앗": 쓰러진 자리에 2초 뒤 터지는 보라 폭발', 'fx_rift_seed.png',
   FX_HEAD + "a flat cracked violet rune on the ground seen at a low angle (wide ellipse, about 3 times wider than tall) that bursts: 1 faint cracks, 2 brighter cracks, "
   "3 a burst of violet light and black shards shooting up, 4 the burst breaking apart, 5 a few fading shards, exactly 5 frames in a single horizontal row, evenly spaced with clear gaps, "
   "all frames on the same ground line, the effect only.\n" + FX_END),
]
KO = {'idle': '대기', 'walk': '걷기', 'attack': '공격', 'charge': '돌진', 'hurt': '피격·다운', 'slam': '점프 내려찍기', 'roar': '포효'}

if __name__ == '__main__':
    from PIL import Image
    REPO, OUT = sys.argv[1], sys.argv[2]
    E = html.escape; WORK = '/tmp/req_rift'; os.makedirs(WORK, exist_ok=True)
    REF = os.path.join(REPO, 'art/ref')
    sheets = open(os.path.join(REPO, 'js/sheets.js')).read()
    ES = json.loads(re.search(r'ESHEETS\s*=\s*(\{.*?\});\s*(?:const|var|let|$)', sheets, re.S).group(1))
    # 원래 몬스터: 줄마다 첫 칸을 옆으로 이어 붙인 참고 그림
    for k, *_ in MOBS + [BOSS]:
        p = os.path.join(REF, f'균열_원래_{k}.png')
        if os.path.exists(p): continue
        src = Image.open(os.path.join(REPO, f'img/e_{k}.png')).convert('RGBA'); cells = []
        for row, fr in ES[k].items():
            x, y, w, h = fr[0][:4]; cells.append(src.crop((x, y, x + w, y + h)))
        H = max(c.height for c in cells); W = sum(c.width for c in cells) + 8 * (len(cells) + 1)
        im = Image.new('RGBA', (W, H + 16), (255, 0, 255, 255)); x = 8
        for c in cells: im.alpha_composite(c, (x, H + 8 - c.height)); x += c.width + 8
        im = im.resize((im.width * 4, im.height * 4), Image.NEAREST); im.convert('RGB').save(p)
    shot = os.path.join(REF, '참고_균열숲_화면.png')
    if not os.path.exists(shot):
        Image.open('/tmp/db-test/rift/battle.png').convert('RGB').save(shot)
    def img(p): return 'file://' + os.path.abspath(p)
    def rowsKo(pr):
        return ' · '.join(f'{KO.get(l.split(chr(34))[1], l.split(chr(34))[1])} {l.split("exactly ")[1].split(" ")[0]}' for l in pr.split('\n') if l.startswith('Row '))
    def card(tag, name, note, info, attach, save, pr, ref=None):
        side = f'<div class="now"><img src="{img(ref)}"><div>원래 모습</div></div>' if ref else ''
        return (f'<div class="card"><div class="ch"><span class="tag">{E(tag)}</span><b>{E(name)}</b> <span class="note">{E(note)}</span></div>'
                f'<div class="cb">{side}<div class="pw"><div class="meta"><b>{E(info)}</b> · 첨부: <code>{E(attach)}</code> · 저장 이름 <code>{E(save)}</code></div><pre>{E(pr)}</pre></div></div></div>')
    rows = [(nm, rowsKo(pr), f'균열_원래_{k}.png', save) for k, tag, nm, note, save, pr in MOBS + [BOSS]] + [(f'효과 · {nm}', f'{n}칸 — {use}', '없음', save) for nm, n, use, save, _ in FXS]
    H = ['''<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><style>
@page{size:A4;margin:14mm 13mm}
body{font-family:"Noto Sans CJK KR","Noto Sans KR",sans-serif;font-size:10.5pt;color:#1d232a;line-height:1.5;margin:0}
.hero{background:#1c0d2e;color:#f3e9ff;border-radius:10px;padding:16px 20px;margin-bottom:14px}
.hero small{color:#c7a8f0}.hero h1{margin:4px 0 6px;font-size:21pt}.hero p{margin:0 0 10px;color:#e0d0f6}
.pills{display:flex;gap:8px;flex-wrap:wrap}.pill{background:#3a1d5c;border-radius:6px;padding:6px 10px;font-size:9.5pt}.pill b{font-size:14pt;margin-right:4px;color:#d49bff}
h2{font-size:13pt;border-left:5px solid #8a3ae0;padding-left:8px;margin:16px 0 8px;break-after:avoid}
ol{margin:4px 0 8px;padding-left:20px}li{margin:2px 0}
.box{background:#f6efff;border:1px solid #d6bdf3;border-radius:6px;padding:8px 12px;margin:6px 0;font-size:9.5pt}
code{background:#efeaf4;border-radius:3px;padding:0 4px;font-size:8.8pt}
table{width:100%;border-collapse:collapse;font-size:9pt}th{background:#efe8f6;text-align:left}th,td{border-bottom:1px solid #ddd3e8;padding:5px 6px;vertical-align:top}
td:last-child{font-family:monospace;font-size:8.5pt;word-break:break-all;width:24%}
.fig{text-align:center;font-size:8.5pt;color:#5e5070;margin:6px 0}.fig img{max-width:100%;border-radius:6px;border:1px solid #d3c8e0}
.card{border:1px solid #ddd0ec;border-radius:8px;margin:10px 0;break-inside:avoid;overflow:hidden}
.ch{background:#f7f2fc;padding:6px 10px;font-size:10pt}.ch b{font-size:11.5pt}.tag{background:#6a2bc2;color:#fff;border-radius:4px;padding:1px 7px;font-size:8.5pt;margin-right:6px}
.note{color:#4e4060;font-size:9pt}.cb{display:flex;gap:10px;padding:8px 10px}
.now{width:150px;flex:none;text-align:center;font-size:8pt;color:#6a5a7a}.now img{width:150px;border-radius:5px;border:1px solid #d3c8e0;image-rendering:pixelated}
.pw{flex:1}.meta{font-size:9pt;margin-bottom:4px}
pre{white-space:pre-wrap;background:#f5f2f8;border:1px solid #e3dbec;border-radius:5px;padding:8px;font-size:7.9pt;line-height:1.42;margin:0}
.pb{break-before:page}
</style></head><body>''']
    H.append('''<div class="hero"><small>던전 브레이커 · 균열 1단계 그림 요청서 · 2026-12-20</small><h1>고블린 숲 · 균열</h1>
<p>지옥 위 4번째 난이도 '균열'이 생겼어요. 지금은 원래 몬스터 그림을 조금 크게(×1.12) 하고 보라로 물들인 다음 아우라를 덧그려서 쓰고 있어요.
이 그림들을 받으면 "자라면서 균열에 물든" 진짜 모습으로 바꿔요. 프롬프트는 영어 그대로 Gemini에 붙여 넣으면 돼요.</p>
<div class="pills"><span class="pill"><b>4</b>일반 적</span><span class="pill"><b>1</b>보스</span><span class="pill"><b>3</b>효과</span><span class="pill"><b>8</b>장 합계</span></div></div>
<h2>뽑는 방법</h2><ol>
<li><b>그림 하나에 새 채팅 하나.</b> 적 하나 = 시트 한 장이에요.</li>
<li><b>참고 그림 첨부:</b> 카드마다 적힌 <code>art/ref/균열_원래_&lt;적&gt;.png</code>(원래 몬스터 모습)를 첨부해요. 같은 몬스터가 자란 모습이라 원래 모습을 꼭 보여 줘요.</li>
<li>카드의 프롬프트를 통째로 붙여 넣고, 카드에 적힌 <b>저장 이름</b>으로 저장해 주세요.</li>
<li>한 줄만 이상하면 "Redraw only row N"처럼 그 줄만 다시 뽑아 달라고 하면 돼요.</li></ol>
<div class="box"><b>지켜 주면 좋은 것:</b> 줄 수와 칸 수가 맞을 것 · 칸끼리 겹치지 않을 것 · 모두 오른쪽을 볼 것 · 배경은 꼭 자홍색(#FF00FF) · 원래 몬스터와 같은 종류로 보일 것 (고블린은 고블린, 멧돼지는 멧돼지) · 몸 둘레의 보라 불꽃 아우라는 그리지 않아요 (게임이 따로 그려요).</div>
<div class="box"><b>저작권:</b> 모두 우리 게임만의 디자인이에요. 다른 게임의 캐릭터 · 이름 · 그림을 참고 이미지로 넣지 말아 주세요. 첨부하는 참고 그림은 모두 우리가 전에 뽑은 그림이에요.</div>''')
    H.append(f'<h2>지금 모습 (원래 그림을 크게 · 보라로 물들인 임시)</h2><div class="fig"><img src="{img(shot)}"><br>지금 균열 숲 (<code>art/ref/참고_균열숲_화면.png</code>)</div>')
    H.append('<h2>목록</h2><table><tr><th>그림</th><th>줄 · 칸</th><th>첨부</th><th>저장 이름</th></tr>' +
             ''.join(f'<tr><td><b>{E(a)}</b></td><td>{E(b)}</td><td>{E(c)}</td><td>{E(d)}</td></tr>' for a, b, c, d in rows) + '</table>')
    H.append('<div class="box">균열 멧돼지는 원래 줄(대기 · 걷기 · 돌진 · 피격) 말고 <b>"attack" 줄(앞발 내려찍기)</b>을 하나 더 받아요. 균열 멧돼지는 가까우면 땅을 찍거든요.</div>')
    H.append('<h2 class="pb">적 · 보스</h2>')
    for k, tag, nm, note, save, pr in MOBS + [BOSS]:
        n = sum(1 for l in pr.split('\n') if l.startswith('Row '))
        H.append(card(tag, nm, note, f'시트 1장 · {n}줄 ({rowsKo(pr)})', f'균열_원래_{k}.png', save, pr, os.path.join(REF, f'균열_원래_{k}.png')))
    H.append('<h2 class="pb">효과</h2><p>효과는 아무 채팅에서나 뽑아도 돼요. 첨부도 필요 없어요. 효과 3장은 같은 채팅에서 차례로 뽑으면 보라색이 잘 맞아요.</p>')
    for nm, n, use, save, pr in FXS:
        H.append(f'<div class="card"><div class="ch"><span class="tag">효과</span><b>{E(nm)} · {n}칸</b> <span class="note">{E(use)}</span></div><div class="cb"><div class="pw"><div class="meta">저장 이름 <code>{save}</code></div><pre>{E(pr)}</pre></div></div></div>')
    H.append('<h2>받은 다음</h2><p>그림 8장을 모아서 한 번에 보내 주세요. 칸 나누기 · 아틀라스 붙이기 · 칸 번호 맞추기는 제가 해요. 칸 수가 틀리거나 원래 몬스터와 다른 종류가 그려지면 알려 드릴게요.</p></body></html>')
    htmlp = os.path.join(WORK, 'req_rift.html'); open(htmlp, 'w').write('\n'.join(H))
    js = f"""const {{ chromium }} = require('playwright');
(async () => {{ const b = await chromium.launch(); const p = await b.newPage(); await p.goto('file://{htmlp}'); await p.waitForTimeout(600);
await p.pdf({{ path: {json.dumps(os.path.abspath(OUT))}, format: 'A4', printBackground: true, margin: {{ top: '14mm', bottom: '14mm', left: '13mm', right: '13mm' }} }}); await b.close(); }})();"""
    jsp = os.path.join(WORK, 'pdf.js'); open(jsp, 'w').write(js)
    subprocess.run(['node', jsp], check=True, cwd=REPO); print('PDF', OUT)
