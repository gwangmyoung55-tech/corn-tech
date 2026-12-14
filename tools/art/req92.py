# 9-2 용암 심연 그림 요청서: HTML을 만들고 Chromium으로 PDF를 뽑아요.
# 쓰는 법: python3 tools/art/req92.py <그림 폴더> <출력 pdf>
#   그림 폴더에 now_bg_s.png · lineup.png · now_<적>.png · ref_mob.png · ref_boss.png 가 있어야 해요.
import sys, html, subprocess, os, json
IMG, OUT = sys.argv[1], sys.argv[2]
E = html.escape

STYLE_END = ("Strict pixel art: hard square pixels, no anti-aliasing, no blur, no gradients, limited palette.\n"
             "Solid flat magenta background (#FF00FF). No text, no numbers, no labels, no grid lines, no ground shadow.")
HEAD = ("Pixel art sprite sheet of an enemy for an original 2D side-scrolling beat 'em up action RPG.\n"
        "The attached sheet is ONLY the reference for art style, pixel size, outline, shading and layout.\n"
        "Do not copy its character: draw this new enemy instead.\n")
HURT = 'exactly 6 frames: 1 flinch backward from a hit, 2 stagger, 3 knocked off the feet falling backward, 4 lying flat on the back on the ground, 5 pushing up to one knee, 6 standing again.'
NOFX = ("Draw the enemy and its weapon only: no thrown objects in flight, no fire or flames in the air, no magic, no lava splashes,\n"
        "no slash trails, no dust, no smoke, no motion blur, no effects (the game adds the effects).\n")

def enemy_prompt(desc, size, rows):
    lay = (f"Layout: {len(rows)} horizontal rows, read left to right, one animation per row,\n"
           "frames evenly spaced with clear empty gaps between frames and between rows,\n"
           "all frames at the same scale, always facing right, feet on the same ground line in each row.\n")
    rr = ''.join(f'Row {i+1} "{n}", exactly {c} frames: {t}\n' for i, (n, c, t) in enumerate(rows))
    return HEAD + f"Enemy: {desc}\nSize: {size}\n\n" + lay + rr + NOFX + STYLE_END

IDLE = ('idle', 4, 'a subtle breathing idle loop.')
WALK = ('walk', 6, 'a walk cycle loop toward the right.')
HURTR = ('hurt', 6, HURT.split(': ', 1)[1] if ': ' in HURT else HURT)
HURTR = ('hurt', 6, '1 flinch backward from a hit, 2 stagger, 3 knocked off the feet falling backward, 4 lying flat on the back on the ground, 5 pushing up to one knee, 6 standing again.')
SAME = 'the same height as the character in the attached sheet.'

BG_BASE = ("Pixel art background for an original 2D side-scrolling beat 'em up action RPG: a volcanic cavern deep under a mountain,\n"
           "walls of black and dark red volcanic rock with glowing orange cracks, rivers of lava far below, hanging chains,\n"
           "old scorched iron walkways, broken obsidian pillars and a few iron braziers with small fires.\n")
BG_END = ("Match the pixel art style of the attached reference.\n"
          "Strict pixel art: hard square pixels, no anti-aliasing, no gradients smoother than 6 steps, limited palette.\n"
          "No characters, no text.")
BGS = [
  ('먼 배경', '먼 화산 동굴 벽 · 저 아래 용암 강 (천천히 움직임)', 'bg_lava_far.png',
   BG_BASE + "Far background layer: the distant back wall of the cavern only, with a faint glow of a lava river far below, dark and low contrast, no floor. "
   "Aspect ratio 16:9. The left and right edges must connect seamlessly when the image is repeated side by side.\n" + BG_END),
  ('중간 배경', '흑요석 기둥 · 쇠사슬 · 화로 (조금 빠르게)', 'bg_lava_mid.png',
   BG_BASE + "Middle layer: a row of large props in front of the back wall (broken obsidian pillars, scorched iron beams, hanging chains, iron braziers with small fires, "
   "jagged volcanic rocks) standing on a common bottom line, medium contrast. Aspect ratio 3:1, seamlessly tileable left to right. "
   "Everything that is not a prop must be solid flat magenta (#FF00FF).\n" + BG_END),
  ('바닥', '캐릭터가 걷는 바닥', 'bg_lava_floor.png',
   BG_BASE + "Floor layer: a flat walkable floor of dark cooled basalt and cracked volcanic rock seen from a slight top-down 3/4 angle, filling the whole image, "
   "evenly lit, no big objects on it, only small cracks with a faint orange glow (no lava pools: the game draws those). Aspect ratio 4:1, seamlessly tileable left to right.\n" + BG_END),
]

MOBS = [
  ('flamegob', '용암 심연 · 기본 적', '불꽃 고블린', '가장 많이 나와요. 숯불 몽둥이로 내리쳐요. 맞으면 화상을 입어요. 지금은 고블린 그림을 주황으로 칠해 써요.',
   'enemy_flamegob.png', 'mob',
   enemy_prompt('a small wiry goblin with dark red-orange skin and soot-blackened pointed ear tips, glowing ember-orange eyes, a scorched leather vest over a charcoal-grey tunic, '
                'bandaged forearms, heavy soot-stained boots, holding a club made of charred black wood with glowing orange cracks along it.', SAME,
                [IDLE, WALK, ('attack', 6, '1 raise the charred club, 2 club high over the head, 3 swing down hard, 4 club low in front after the hit, 5 pull back, 6 return to stance.'), HURTR])),
  ('hound', '용암 심연 · 돌진', '화염 사냥개', '땅을 긁다가 일직선으로 달려들어요. 달린 자리에 불길이 남아요(불길은 게임이 그려요). 지금은 멧돼지 그림을 칠해 써요.',
   'enemy_hound.png', 'mob',
   enemy_prompt('a lean hound with a charcoal-black hide, cracks of glowing orange magma along the back and legs, a short mane of jagged ember-orange fur drawn as solid pixel shapes, '
                'glowing yellow eyes, bared white fangs, a long thin tail with a glowing tip.',
                'the same height as the character in the attached sheet, but a four-legged animal: about 1.4 times wider than tall.',
                [IDLE, WALK, ('charge', 6, '1 crouch low with the head down and the tail stiff, 2 bare the fangs ready to pounce, 3 to 6 a full-speed gallop loop with the body stretched long.'), HURTR])),
  ('magmabomber', '용암 심연 · 원거리', '용암 폭탄병', '멀리서 용암 폭탄을 던져요. 터진 자리에 용암이 남아요. 날아가는 폭탄은 아래 효과 그림으로 따로 받아요.',
   'enemy_magmabomber.png', 'mob',
   enemy_prompt('a stocky goblin with red-brown skin, a round dented iron helmet with smoked round goggles, a heavy soot-covered leather apron and thick fire-proof gloves, '
                'a big leather satchel at the hip full of round black bombs with glowing orange cracks.', 'the same height as the character in the attached sheet, slightly wider.',
                [IDLE, WALK, ('attack', 6, '1 take a round magma bomb out of the satchel, 2 hold it up, 3 pull the arm far back, 4 throw overhand forward with the hand now empty, 5 follow-through, 6 return to stance.'), HURTR])),
  ('firemage', '용암 심연 · 마법', '화염 주술사', '적 발밑에 화염 마법진을 깔아요. 불기둥이 솟고 그 자리에 용암이 남아요.',
   'enemy_firemage.png', 'mob',
   enemy_prompt('a hunched old goblin shaman with dark red skin, a long crimson and black robe with glowing ember patterns along the hem and sleeves, a tall hood with two short horn-like points, '
                'a necklace of small black obsidian stones, holding a twisted black obsidian staff topped with a floating glowing orange-red crystal.', SAME,
                [IDLE, WALK, ('attack', 6, '1 raise the staff with both hands, 2 staff high, crystal held up, 3 chanting with the free hand stretched forward, 4 thrust the staff down to the ground, 5 hold the pose, 6 return to stance.'), HURTR])),
  ('magmagolem', '용암 심연 · 단단한 적', '용암 골렘', '크고 단단해서 잘 안 밀려요. 주먹으로 내리찍고, 쓰러진 자리에 큰 용암 웅덩이가 생겨요. 지금은 바위 골렘 그림을 칠해 써요.',
   'enemy_magmagolem.png', 'mob',
   enemy_prompt('a huge hulking golem made of thick plates of black volcanic rock, bright orange-yellow magma glowing in the cracks between the plates, a glowing molten core in the chest, '
                'small glowing eyes deep under a heavy rock brow, enormous rock fists, no weapon.', 'about 1.5 times taller and much bulkier than the character in the attached sheet.',
                [IDLE, WALK, ('attack', 6, '1 raise the right fist high, 2 lean back, 3 smash the fist down to the ground in front, 4 fist on the ground, body bent, 5 rising, 6 return to stance.'), HURTR])),
]
BOSS = ('flamelord', '용암 심연 · 보스', '화염 군주',
        '대검 베기 · 돌진 · 뛰어 내려찍기(그 자리에 용암) · 바닥 검기 · 포효(불기둥 행진 · 용암 해일 · 불꽃 고블린 부르기). 지금은 흑철 기사단장 그림을 칠해 써요.',
        'enemy_flamelord.png', 'boss',
        enemy_prompt('a towering warlord in heavy blackened iron armor with glowing orange magma cracks across the plates, a horned helmet whose narrow visor glows orange from inside, '
                     'a crown of short jagged obsidian spikes on the helmet, huge spiked shoulder plates, a long tattered dark red cape with a burnt ragged edge, '
                     'wielding a huge two-handed greatsword of black obsidian with a glowing orange edge.', 'the same size as the boss in the attached sheet.',
                     [IDLE, WALK,
                      ('attack', 6, '1 raise the greatsword over the right shoulder, 2 wind-up, 3 huge horizontal slash forward, 4 follow-through with the blade low, 5 pull back, 6 return to stance.'),
                      ('slam', 6, '1 crouch, 2 leap up with the sword raised overhead in both hands, 3 highest point, 4 falling, 5 landing with the sword driven into the ground, 6 pulling the sword out.'),
                      ('charge', 4, 'a 4-frame running loop leaning far forward, the greatsword held low behind the body.'),
                      ('wave', 6, '1 raise the sword high, 2 sword overhead, 3 slash straight down hard to the ground in front, 4 blade touching the ground, 5 lift the sword, 6 return to stance.'),
                      ('roar', 4, '1 lean back, 2 roar with the arms spread wide and the sword held out, 3 roar, 4 return to stance.'),
                      HURTR]))

FX_END = ("Strict pixel art: hard square pixels, no anti-aliasing, no blur, limited palette of about 6 colors.\n"
          "Solid flat magenta background (#FF00FF). No text, no numbers, no grid lines, no shadow.")
FX_HEAD = "Pixel art visual effect sprite strip for a 2D side-scrolling beat 'em up action RPG:\n"
FXS = [
  ('용암 폭탄', 2, '용암 폭탄병이 던지는 것', 'fx_enemy_magma.png',
   FX_HEAD + "a round bomb with a black cooled-lava crust and glowing orange cracks, a tiny spark on top (frame 2 rotated a quarter turn), "
   "exactly 2 frames in a single horizontal row, evenly spaced with clear gaps, the effect only.\n" + FX_END),
  ('용암 분출', 5, '바닥에서 솟는 불기둥 · 화염 군주의 불기둥 행진', 'fx_enemy_erupt.png',
   FX_HEAD + "a lava eruption from the ground, tall and narrow (each frame about 3 times taller than wide): 1 a glowing crack in the ground with small bubbling lava, "
   "2 a short burst of lava, 3 a tall pillar of fire and lava shooting straight up, 4 the pillar breaking apart into embers, 5 small flames and a little smoke at the ground, "
   "exactly 5 frames in a single horizontal row, evenly spaced with clear gaps, all frames on the same ground line, the effect only.\n" + FX_END),
  ('화염 마법진', 4, '화염 주술사의 마법진', 'fx_enemy_firemagic.png',
   FX_HEAD + "a flat oval magic circle on the ground seen at a low angle (wide ellipse, about 3 times wider than tall), orange-red fire runes: 1 faint, 2 brighter, 3 brightest, "
   "4 bursting upward with tongues of flame, exactly 4 frames in a single horizontal row, evenly spaced with clear gaps, the effect only.\n" + FX_END),
  ('용암 파도', 4, '화염 군주의 용암 해일 · 바닥을 타고 오는 파도', 'fx_enemy_lavawave.png',
   FX_HEAD + "a low wave of molten lava rolling to the right along the ground, a curled glowing crest with a dark crust and a few flying droplets, "
   "about 2 times taller than wide, a 4-frame rolling loop, exactly 4 frames in a single horizontal row, evenly spaced with clear gaps, all frames on the same ground line, the effect only.\n" + FX_END),
]

def img(n): return 'file://' + os.path.join(IMG, n)
def card(tag, name, note, rows_info, attach, save, prompt, now=None):
    side = f'<div class="now"><img src="{img(now)}"><div>지금 임시 모양</div></div>' if now else ''
    return f'''<div class="card"><div class="ch"><span class="tag">{E(tag)}</span><b>{E(name)}</b> <span class="note">{E(note)}</span></div>
<div class="cb">{side}<div class="pw"><div class="meta"><b>{E(rows_info)}</b> · 첨부: <code>{E(attach)}</code> · 저장 이름 <code>{E(save)}</code></div><pre>{E(prompt)}</pre></div></div></div>'''

rowtxt = lambda p: ' · '.join(f'{l.split(chr(34))[1]}' for l in p.split('\n') if l.startswith('Row '))
KO = {'idle': '대기', 'walk': '걷기', 'attack': '공격', 'charge': '돌진', 'hurt': '피격·다운', 'slam': '점프 내려찍기', 'wave': '바닥 검기', 'roar': '포효'}
def rowsKo(p):
    out = []
    for l in p.split('\n'):
        if l.startswith('Row '):
            n = l.split('"')[1]; c = l.split('exactly ')[1].split(' ')[0]; out.append(f'{KO.get(n, n)} {c}')
    return ' · '.join(out)

listrows = [(f'배경 · {a}', b, '용암 심연 화면', c) for a, b, _, c in [(x[0], x[1], None, x[2]) for x in BGS]]
for k, tag, nm, note, save, kind, pr in MOBS + [BOSS]:
    listrows.append((nm, rowsKo(pr), '보스 시트' if kind == 'boss' else '일반 적 시트', save))
for nm, n, use, save, _ in FXS: listrows.append((f'효과 · {nm}', f'{n}칸 — {use}', '없음', save))

H = ['''<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><style>
@page{size:A4;margin:14mm 13mm}
body{font-family:"Noto Sans CJK KR","Noto Sans KR",sans-serif;font-size:10.5pt;color:#1d232a;line-height:1.5;margin:0}
.hero{background:#2a0f0a;color:#fff3e6;border-radius:10px;padding:16px 20px;margin-bottom:14px}
.hero small{color:#e8b49a}.hero h1{margin:4px 0 6px;font-size:21pt}.hero p{margin:0 0 10px;color:#f4d6c4}
.pills{display:flex;gap:8px;flex-wrap:wrap}.pill{background:#4a1c12;border-radius:6px;padding:6px 10px;font-size:9.5pt}.pill b{font-size:14pt;margin-right:4px;color:#ffb070}
h2{font-size:13pt;border-left:5px solid #e0582a;padding-left:8px;margin:16px 0 8px;break-after:avoid}
ol{margin:4px 0 8px;padding-left:20px}li{margin:2px 0}
.box{background:#fff4e6;border:1px solid #f0c896;border-radius:6px;padding:8px 12px;margin:6px 0;font-size:9.5pt}
code{background:#f1ece8;border-radius:3px;padding:0 4px;font-size:8.8pt}
table{width:100%;border-collapse:collapse;font-size:9pt}th{background:#f3ede8;text-align:left}th,td{border-bottom:1px solid #e3dad3;padding:5px 6px;vertical-align:top}
td:last-child{font-family:monospace;font-size:8.5pt;word-break:break-all;width:28%}
.fig{text-align:center;font-size:8.5pt;color:#6b5a50;margin:6px 0}.fig img{max-width:100%;border-radius:6px;border:1px solid #d8ccc4}
.card{border:1px solid #e3d6cc;border-radius:8px;margin:10px 0;break-inside:avoid;overflow:hidden}
.ch{background:#faf4ef;padding:6px 10px;font-size:10pt}.ch b{font-size:11.5pt}.tag{background:#c2421b;color:#fff;border-radius:4px;padding:1px 7px;font-size:8.5pt;margin-right:6px}
.note{color:#5e4a40;font-size:9pt}.cb{display:flex;gap:10px;padding:8px 10px}
.now{width:110px;flex:none;text-align:center;font-size:8pt;color:#7a6a60}.now img{width:110px;border-radius:5px;border:1px solid #d8ccc4;image-rendering:pixelated}
.pw{flex:1}.meta{font-size:9pt;margin-bottom:4px}
pre{white-space:pre-wrap;background:#f6f3f1;border:1px solid #e6dfda;border-radius:5px;padding:8px;font-size:7.9pt;line-height:1.42;margin:0}
.refs{display:flex;gap:10px}.refs .fig{flex:1}.pb{break-before:page}
</style></head><body>''']
H.append('''<div class="hero"><small>던전 브레이커 · 9-2 그림 요청서 · 2026-12-14</small><h1>용암 심연</h1>
<p>9-1에서 만든 용암 심연은 아직 광산 배경과 다른 적 그림을 붉게 칠해서 쓰고 있어요. 이 그림들을 받으면 용암 심연만의 모습으로 바꿔요. 프롬프트는 영어 그대로 Gemini에 붙여 넣으면 돼요.</p>
<div class="pills"><span class="pill"><b>3</b>배경 층</span><span class="pill"><b>5</b>일반 적</span><span class="pill"><b>1</b>보스</span><span class="pill"><b>4</b>효과</span><span class="pill"><b>13</b>장 합계</span></div></div>
<h2>뽑는 방법</h2><ol>
<li><b>그림 하나에 새 채팅 하나.</b> 적은 적 하나 = 시트 한 장이에요. 지난번처럼요.</li>
<li><b>참고 그림 첨부:</b> 일반 적은 <code>art/ref/참고_일반적_시트.png</code>, 보스는 <code>art/ref/참고_보스_시트.png</code>를 첨부해요. 배경은 <code>art/ref/참고_용암심연_화면.png</code>(아래 그림)를 첨부해요.</li>
<li>카드의 프롬프트를 통째로 붙여 넣고, 카드에 적힌 <b>저장 이름</b>으로 저장해 주세요.</li>
<li>한 줄만 이상하면 "Redraw only row N"처럼 그 줄만 다시 뽑아 달라고 하면 돼요.</li></ol>
<div class="box"><b>지켜 주면 좋은 것:</b> 줄 수와 칸 수가 맞을 것 · 칸끼리 겹치지 않을 것 · 모두 오른쪽을 볼 것 · 배경은 꼭 자홍색(#FF00FF). 배경 그림의 중간 층도 빈 곳은 자홍색이에요. 불꽃 · 용암 튀김 같은 효과는 적 그림에 넣지 않아요 (게임이 따로 그려요).</div>
<div class="box"><b>저작권:</b> 모두 우리 게임만의 디자인이에요. 다른 게임의 캐릭터 · 이름 · 그림을 참고 이미지로 넣지 말아 주세요. 첨부하는 참고 그림은 모두 우리가 전에 뽑은 그림이에요.</div>
<h2>지금 모습 (다른 그림을 붉게 칠한 임시)</h2>''')
H.append(f'<div class="fig"><img src="{img("lineup.png")}"><br>불꽃 고블린 · 화염 사냥개 · 용암 폭탄병 · 화염 주술사 · 용암 골렘 · 화염 군주</div>')
H.append('<h2>목록</h2><table><tr><th>그림</th><th>내용</th><th>첨부</th><th>저장 이름</th></tr>' +
         ''.join(f'<tr><td><b>{E(a)}</b></td><td>{E(b)}</td><td>{E(c)}</td><td>{E(d)}</td></tr>' for a, b, c, d in listrows) + '</table>')
H.append(f'<h2 class="pb">배경 3층</h2><div class="fig"><img src="{img("now_bg_s.png")}"><br>지금 용암 심연 (광산 배경을 붉게 칠함) · 배경 프롬프트에 첨부해요 (<code>art/ref/참고_용암심연_화면.png</code>)</div>')
H.append('<div class="box">세 층을 <b>한 채팅에서 차례로</b> 뽑으면 색이 잘 맞아요. 먼 배경을 먼저 뽑고, 중간 · 바닥은 "same style and colors as the previous image"를 붙여요. 바닥에는 용암 웅덩이를 그리지 않아요 — 웅덩이는 게임이 그 위에 그려요.</div>')
for a, b, save, pr in BGS:
    H.append(f'<div class="card"><div class="ch"><span class="tag">용암 심연 · {E(a)}</span><b>{E(b)}</b></div><div class="cb"><div class="pw"><div class="meta">첨부: <code>참고_용암심연_화면.png</code> · 저장 이름 <code>{save}</code></div><pre>{E(pr)}</pre></div></div></div>')
H.append(f'<h2 class="pb">적 · 보스</h2><div class="refs"><div class="fig"><img src="{img("ref_mob.png")}"><br>일반 적 참고 시트</div><div class="fig"><img src="{img("ref_boss.png")}"><br>보스 참고 시트</div></div>')
for k, tag, nm, note, save, kind, pr in MOBS + [BOSS]:
    n = sum(1 for l in pr.split('\n') if l.startswith('Row '))
    H.append(card(tag, nm, note, f'시트 1장 · {n}줄', '참고_보스_시트.png' if kind == 'boss' else '참고_일반적_시트.png', save, pr, f'now_{k}.png'))
H.append('<h2 class="pb">효과</h2><p>효과는 아무 채팅에서나 뽑아도 돼요. 첨부도 필요 없어요.</p>')
for nm, n, use, save, pr in FXS:
    H.append(f'<div class="card"><div class="ch"><span class="tag">효과</span><b>{E(nm)} · {n}칸</b> <span class="note">{E(use)}</span></div><div class="cb"><div class="pw"><div class="meta">저장 이름 <code>{save}</code></div><pre>{E(pr)}</pre></div></div></div>')
H.append('<h2>받은 다음</h2><p>그림 13장을 모아서 한 번에 보내 주세요. 칸 나누기 · 아틀라스 붙이기 · 칸 번호 맞추기는 제가 해요. 칸 수가 틀리거나 다른 캐릭터가 그려지면 알려 드릴게요.</p></body></html>')
htmlp = os.path.join(IMG, 'req92.html'); open(htmlp, 'w').write('\n'.join(H))
js = f"""const {{ chromium }} = require('playwright');
(async () => {{ const b = await chromium.launch(); const p = await b.newPage(); await p.goto('file://{htmlp}'); await p.waitForTimeout(500);
await p.pdf({{ path: {json.dumps(OUT)}, format: 'A4', printBackground: true, margin: {{ top: '14mm', bottom: '14mm', left: '13mm', right: '13mm' }} }}); await b.close(); }})();"""
jsp = os.path.join(IMG, 'pdf.js'); open(jsp, 'w').write(js)
subprocess.run(['node', jsp], check=True); print('PDF', OUT)
