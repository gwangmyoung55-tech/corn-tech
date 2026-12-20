# 2장 ③ 가라앉은 신전 그림 요청서 — 배경 3 · 적 5 · 보스 1 · 효과 4 · 물 바닥 2 = 15장
# 쓰는 법: python3 tools/art/req_temple.py <저장소> <출력 pdf>
#          python3 tools/art/req_temple.py --check <pdf>      (요청서 점검, 틀리면 exit 1)
# 참고 그림(art/ref/): 신전_크기_<빌린 적>.png (지금 빌려 쓰는 우리 적 그림, 크기 · 도트 느낌만) · 참고_가라앉은신전_화면.png (node tools/test/temple.js shots 의 1_water)
# 받으면: 적은 ebuild9.py · build_rift2.py처럼 잘라 ESHEETS.<적>으로 붙이고 config.js의 skin(물들임)을 지워요.
#         배경 bg_temple_* 가 오면 config.js 신전의 bgFrom · bgTint를 지워요. 물 바닥은 floor_build.py에 'water' 종류를 더해요.
#         심해의 무녀 그림이 오면 shockRow를 'cast'로 바꿔요.
import sys, os, re, json, html, subprocess

BAD = ['던전앤파이터', 'Dungeon Fighter', 'DNF', 'Dungeon & Fighter']
STYLE_END = ("Strict pixel art: hard square pixels, no anti-aliasing, no blur, no gradients, limited palette.\n"
             "Solid flat magenta background (#FF00FF). No text, no numbers, no labels, no grid lines, no ground shadow.")
HEAD = ("Pixel art sprite sheet of a NEW enemy for an original 2D side-scrolling beat 'em up action RPG.\n"
        "Setting: a sunken temple under the sea, old sea-green stone, coral and shells, dim blue-green light.\n"
        "The attached image shows ANOTHER enemy from our game: use it only for the pixel size, outline thickness and shading style. Do NOT copy its design.\n")
NOFX = ("Draw the enemy and its weapon only: no thrown objects in flight, no magic circles, no water splashes, no bubbles around the body, no slash trails, no motion blur (the game adds effects).\n")

def enemy_prompt(desc, size, rows):
    lay = (f"Layout: {len(rows)} horizontal rows, read left to right, one animation per row,\n"
           "frames evenly spaced with clear empty gaps between frames and between rows,\n"
           "all frames at the same scale, always facing right, feet (or the lowest point) on the same ground line in each row.\n")
    rr = ''.join(f'Row {i+1} "{n}", exactly {c} frames: {t}\n' for i, (n, c, t) in enumerate(rows))
    return HEAD + f"Enemy: {desc}\nSize: {size}\n\n" + lay + rr + NOFX + STYLE_END

IDLE = ('idle', 4, 'a subtle breathing idle loop.')
WALK = ('walk', 6, 'a walk cycle loop toward the right.')
HURT = ('hurt', 6, '1 flinch backward from a hit, 2 stagger, 3 knocked off the feet falling backward, 4 lying flat on the back on the ground, 5 pushing up to one knee, 6 standing again.')

# (id, 빌린 적, 태그, 이름, 설명, 저장 이름, 프롬프트)
MOBS = [
  ('fishman', 'gob', '신전 · 기본 적', '어인 창병', '물고기 머리의 병사. 긴 창으로 멀리서 찔러요. 물속 생물이라 물에서 안 느려져요.', 'e_fishman.png',
   enemy_prompt('a fish-headed humanoid temple guard: blue-green scales, a big fish head with round eyes and fins on the cheeks, webbed hands and feet, a bronze chest plate with shell decorations, holding a long trident-spear about 1.5 times its height.',
                'about 1.1 times taller than the goblin in the attached image (the spear sticks out further).',
                [IDLE, WALK, ('attack', 6, '1 pull the spear back with both hands, 2 lean back, 3 a long straight thrust far to the right with the arms fully stretched, 4 hold the thrust, 5 pull the spear back, 6 return to stance.'), HURT])),
  ('jelly', 'mage', '신전 · 마법', '해파리 주술사', '떠다니는 해파리 주술사. 번개를 떨어뜨리고, 그게 물웅덩이에 닿으면 웅덩이 전체가 감전돼요.', 'e_jelly.png',
   enemy_prompt('a floating jellyfish shaman: a translucent pink-violet bell-shaped body (draw it with solid pixels, light pink with darker violet lines, no real transparency) with a small calm face, long trailing tentacles, a tiny shell crown, two thin tentacle-arms holding a short coral staff with a glowing yellow pearl.',
                'about the same height as the mage in the attached image, hovering a little above the ground line (the tentacle tips touch the ground line).',
                [('idle', 4, 'a floating idle loop, the bell gently pulsing and the tentacles swaying.'), ('walk', 6, 'floating forward to the right, the bell pulsing, the tentacles trailing behind.'),
                 ('attack', 6, '1 raise the staff, 2 the pearl glows bright yellow, 3 both tentacle-arms up calling lightning, 4 thrust the staff toward the right, 5 hold the pose, 6 return to stance.'), HURT])),
  ('crab', 'shield', '신전 · 방패', '게 방패병', '큰 집게를 방패처럼 앞에 세워 막아요. 등껍질 뒤쪽이 약점이에요.', 'e_crab.png',
   enemy_prompt('a big upright crab soldier standing on its back legs: an orange-red shell with barnacles, one huge claw held in front like a shield, one smaller claw for pinching, eyes on stalks, a dented bronze helmet on top of the shell.',
                'about 1.1 times wider than the shield goblin in the attached image, a little shorter.',
                [('idle', 4, 'a subtle idle loop, the big claw held up in front, the eye stalks twitching.'), ('walk', 6, 'a sideways scuttling walk cycle loop toward the right, the big claw still held in front.'),
                 ('attack', 6, '1 lower the big claw, 2 raise the small claw, 3 snap the small claw forward to the right, 4 claw closed after the hit, 5 pull back, 6 big claw back up in front.'), HURT])),
  ('shark', 'boar', '신전 · 돌진', '돌격 상어', '물속에 숨었다가(지느러미만 보여요) 튀어나와 들이받아요. 다리가 짧은 상어 짐승이에요.', 'e_shark.png',
   enemy_prompt('a land shark beast: a dark navy-blue shark with a white belly and scars, four short strong legs with webbed claws, a big tall back fin, rows of sharp teeth, small fierce eyes.',
                'about the same size as the boar in the attached image: a four-legged animal about 1.6 times wider than tall.',
                [('idle', 4, 'a breathing idle loop standing on four short legs, the tail swaying.'), ('walk', 6, 'a prowling walk cycle loop toward the right.'),
                 ('charge', 6, 'a full-speed lunging run loop toward the right, body stretched low, the jaws wide open.'),
                 ('dive', 4, '1 crouch low, 2 diving down into the ground as if it were water (half the body under the ground line), 3 only the back fin above the ground line, 4 bursting up out of the ground with the jaws open.'), HURT])),
  ('coralgolem', 'golem', '신전 · 단단한 적', '산호 골렘', '산호가 뭉쳐 생긴 골렘. 물 위에서 조금씩 아물고, 쓰러지면 산호 조각이 튀어요.', 'e_coralgolem.png',
   enemy_prompt('a hulking coral golem: a body made of pink and red branching coral and pale sea-stone, small shells and green seaweed stuck on it, a glowing cyan core in the chest, huge coral fists.',
                'about the same size as the golem in the attached image.',
                [IDLE, WALK, ('attack', 6, '1 raise the right fist high, 2 lean back, 3 smash the fist down in front, 4 fist on the ground after the hit, 5 rising, 6 return to stance.'), HURT])),
]
BOSSES = [
  ('priestess', 'flamelord', '신전 · 보스', '심해의 무녀', '물의 봉인을 지켜 온 무녀. 1단계 물기둥 · 2단계 밀물(방 아래쪽이 잠겨요) · 3단계 소용돌이. 해파리 주술사를 불러요.', 'e_priestess.png',
   enemy_prompt('a tall deep-sea priestess: long flowing sea-green hair like seaweed, pale blue-grey skin, a long dark-blue and white priestess robe with gold shell ornaments, a tall pearl-and-coral headdress, a fish-scale shawl, holding a tall staff topped with a big glowing cyan pearl. Calm, mysterious face.',
                'about the same height as the boss in the attached image.',
                [IDLE, ('walk', 6, 'a slow gliding walk cycle loop toward the right, the robe and hair flowing.'),
                 ('attack', 6, '1 raise the staff over the right shoulder, 2 wind-up, 3 a wide sweeping swing forward with the staff, 4 follow-through low, 5 pull back, 6 return to stance.'),
                 ('cast', 6, '1 raise the staff high with both hands, 2 the pearl glows, 3 both arms spread wide calling the sea, 4 point the staff down at the ground in front, 5 hold the pose, 6 return to stance.'),
                 ('roar', 4, '1 lean back, 2 arms spread wide with the hair rising as if under water, 3 hold, 4 return to stance.'), HURT])),
]
FX_END = ("Strict pixel art: hard square pixels, no anti-aliasing, no blur, limited palette of about 6 colors.\n"
          "Solid flat magenta background (#FF00FF). No text, no numbers, no frame borders.")
FX_HEAD = "Pixel art visual effect sprite strip for an original 2D side-scrolling beat 'em up action RPG (an underwater temple):\n"
FXS = [
  ('감전', 4, '해파리 번개가 닿은 물웅덩이 위 번개 (웅덩이 위에 겹쳐 그려요)', 'fx_enemy_shock.png',
   FX_HEAD + "jagged yellow-white electric sparks crackling low over a flat surface (about 3 times wider than tall): a 4-frame flickering loop with different spark shapes, "
   "exactly 4 frames in a single horizontal row, evenly spaced with clear gaps, the effect only.\n" + FX_END),
  ('물기둥', 5, '심해의 무녀가 발밑에서 솟게 하는 물기둥', 'fx_enemy_geyser.png',
   FX_HEAD + "a geyser of sea water bursting up from the ground (about 2.5 times taller than wide): 1 a small bubbling ring on the ground, 2 water starting to shoot up, "
   "3 a tall white-and-cyan water pillar at full height with spray at the top, 4 the pillar breaking into falling drops, 5 a small splash ring fading, "
   "exactly 5 frames in a single horizontal row, evenly spaced with clear gaps, all frames on the same ground line, the effect only.\n" + FX_END),
  ('파도', 4, '심해의 무녀의 물결 쏘기 · 밀물 끝 큰 파도 (바닥을 타고 지나가요)', 'fx_enemy_wave.png',
   FX_HEAD + "a crashing sea wave rolling to the right along the ground (about 1.5 times taller than wide), deep blue at the bottom with white foam curling at the top: "
   "a 4-frame rolling loop, exactly 4 frames in a single horizontal row, evenly spaced with clear gaps, all frames on the same ground line, the effect only.\n" + FX_END),
  ('소용돌이', 6, '보스 둘레에서 주인공을 끌어당기는 소용돌이 (바닥에 누운 모양)', 'fx_enemy_whirl.png',
   FX_HEAD + "a swirling whirlpool lying flat on the ground seen from a low side angle (a flat oval about 2.2 times wider than tall), spiral arms of dark blue water and white foam, "
   "a dark hole in the middle: a 6-frame spinning loop (counter-clockwise), exactly 6 frames in a single horizontal row, evenly spaced with clear gaps, the effect only.\n" + FX_END),
]
BG_BASE = ("Pixel art background for an original 2D side-scrolling beat 'em up action RPG: a sunken temple deep under the sea,\n"
           "old sea-green and grey stone columns and arches covered with coral, shells and swaying seaweed, dim blue-green light falling from above,\n"
           "a few glowing cyan pearls in stone lamps, small fish silhouettes far away.\n")
BG_END = ("Match the pixel art style of the attached reference.\n"
          "Strict pixel art: hard square pixels, no anti-aliasing, no gradients smoother than 6 steps, limited palette.\n"
          "No characters, no text.")
BGS = [
  ('먼 배경', '먼 신전 벽 · 위에서 내려오는 빛 (천천히 움직임)', 'bg_temple_far.png',
   BG_BASE + "Far background layer: the distant back wall of the flooded temple only, rays of pale light from far above, dark and low contrast, no floor. "
   "Aspect ratio 16:9 (the game uses 640 x 250 pixels). The left and right edges must connect seamlessly when the image is repeated side by side.\n" + BG_END),
  ('중간 배경', '산호 덮인 기둥 · 아치 · 진주 등 (조금 빠르게)', 'bg_temple_mid.png',
   BG_BASE + "Middle layer: a row of large props in front of the back wall (broken stone columns covered with coral, half-fallen arches, stone lamps with glowing pearls, tall seaweed) "
   "standing on a common bottom line, medium contrast. Aspect ratio 3:1 (the game uses about 350 x 150 pixels), seamlessly tileable left to right. "
   "Everything that is not a prop must be solid flat magenta (#FF00FF).\n" + BG_END),
  ('바닥', '캐릭터가 걷는 바닥', 'bg_temple_floor.png',
   BG_BASE + "Floor layer: a flat walkable floor of old sea-green stone tiles with sand and small shells in the cracks, seen from a slight top-down 3/4 angle, filling the whole image, "
   "evenly lit, no big objects on it (no water pools: the game draws those). Aspect ratio 4:1 (the game uses about 608 x 152 pixels), seamlessly tileable left to right.\n" + BG_END),
]
FL_HEAD = ("A single pixel art floor decal for an original 2D side-scrolling beat 'em up action RPG.\n"
           "The attached image is a screenshot of the game: the flat blue rectangles on the floor show where this decal lies. Match its pixel size and the style of the floor.\n"
           "The camera looks at the floor from a low side angle, so the floor plane is foreshortened: the decal lies flat on the ground and looks squashed vertically (NOT seen from straight above).\n")
FL_END = ("Hard pixel edge against the background: no glow outside the rim, no shadow, no splashes, no bubbles around it.\n"
          "Strict pixel art: hard square pixels, no anti-aliasing, no blur, limited palette.\n"
          "Solid flat magenta background (#FF00FF) around the decal. Only the decal: no character, no walls, no floor tiles around it, no text, no frame.")
FLOORS = [
  ('물 바닥', '방에 깔린 긴 물웅덩이', 'floor_water_long.png',
   FL_HEAD + "Subject: a long shallow pool of clear sea water sunk into the stone floor of the sunken temple.\n"
   "Shape: a wide rounded rectangle about 4 times wider than tall, filling most of the image width. The top and bottom edges must be straight and level along the middle half "
   "(only the four corners are rounded), so the middle can be repeated to make it longer.\n"
   "Rim: a border of wet sea-green stone with a few small shells, about one tenth of the pool height.\n"
   "Inside: blue-green water drawn with solid pixels (no transparency), a few lighter ripple lines and small white light reflections, a little sand visible at the bottom.\n" + FL_END),
  ('물 바닥', '잠깐 생기는 둥근 물웅덩이', 'floor_water_round.png',
   FL_HEAD + "Subject: a small round puddle of sea water on the stone floor.\nShape: a flat oval about 2.2 times wider than tall, centered, with a slightly irregular but closed outline.\n"
   "Rim: wet dark stone.\nInside: blue-green water with one or two ripple lines and a small white reflection.\n" + FL_END),
]
SAVES = [b[2] for b in BGS] + [m[5] for m in MOBS + BOSSES] + [f[3] for f in FXS] + [f[2] for f in FLOORS]
KO = {'idle': '대기', 'walk': '걷기', 'attack': '공격', 'charge': '돌진', 'hurt': '피격·다운', 'roar': '포효', 'cast': '부르기', 'dive': '숨기'}

def check(pdf):
    bad = []
    if not os.path.exists(pdf): print('FAIL', ['PDF 없음']); sys.exit(1)
    one = re.sub(r'\s+', ' ', subprocess.run(['pdftotext', '-layout', pdf, '-'], capture_output=True, text=True).stdout)
    pages = int(re.search(r'Pages:\s+(\d+)', subprocess.run(['pdfinfo', pdf], capture_output=True, text=True).stdout).group(1))
    imgs = len([l for l in subprocess.run(['pdfimages', '-list', pdf], capture_output=True, text=True).stdout.splitlines()[2:] if l.strip()])
    for s in SAVES:
        if s not in one: bad.append('저장 이름 없음 ' + s)
    if len(SAVES) != 15: bad.append(f'그림 수 {len(SAVES)}')
    if '#FF00FF' not in one: bad.append('#FF00FF 없음')
    if one.count('facing right') < len(MOBS) + len(BOSSES): bad.append('facing right ' + str(one.count('facing right')))
    for b in BAD:
        if b in one: bad.append('다른 게임 이름 ' + b)
    if pages < 5: bad.append(f'{pages}쪽')
    if imgs < 6: bad.append(f'그림 {imgs}개')
    print('FAIL' if bad else 'OK', bad, f'({pages}쪽, 그림 {imgs}개, 요청 {len(SAVES)}장)'); sys.exit(1 if bad else 0)

if __name__ == '__main__' and sys.argv[1] == '--check': check(sys.argv[2])

if __name__ == '__main__':
    from PIL import Image
    REPO, OUT = sys.argv[1], sys.argv[2]
    E = html.escape; WORK = '/tmp/req_temple'; os.makedirs(WORK, exist_ok=True)
    REF = os.path.join(REPO, 'art/ref'); os.makedirs(REF, exist_ok=True)
    ES = json.loads(re.search(r'ESHEETS\s*=\s*(\{.*?\});\s*(?:const|var|let|$)', open(os.path.join(REPO, 'js/sheets.js')).read(), re.S).group(1))
    # 크기 · 도트 느낌 참고: 지금 빌려 쓰는 적 그림의 줄마다 첫 칸
    for k, base, *_ in MOBS + BOSSES:
        p = os.path.join(REF, f'신전_크기_{base}.png')
        if os.path.exists(p): continue
        src = Image.open(os.path.join(REPO, f'img/e_{base}.png')).convert('RGBA'); cells = []
        for row, fr in ES[base].items():
            x, y, w, h = fr[0][:4]; cells.append(src.crop((x, y, x + w, y + h)))
        H = max(c.height for c in cells); W = sum(c.width for c in cells) + 8 * (len(cells) + 1)
        im = Image.new('RGBA', (W, H + 16), (255, 0, 255, 255)); x = 8
        for c in cells: im.alpha_composite(c, (x, H + 8 - c.height)); x += c.width + 8
        im.resize((im.width * 4, im.height * 4), Image.NEAREST).convert('RGB').save(p)
    shot = os.path.join(REF, '참고_가라앉은신전_화면.png')
    if not os.path.exists(shot): Image.open('/tmp/db-test/temple/1_water.png').convert('RGB').save(shot)
    def img(p): return 'file://' + os.path.abspath(p)
    def rowsKo(pr):
        return ' · '.join(f'{KO.get(l.split(chr(34))[1], l.split(chr(34))[1])} {l.split("exactly ")[1].split(" ")[0]}' for l in pr.split('\n') if l.startswith('Row '))
    def card(tag, name, note, info, attach, save, pr, ref=None, cap='크기 참고'):
        side = f'<div class="now"><img src="{img(ref)}"><div>{E(cap)}</div></div>' if ref else ''
        return (f'<div class="card"><div class="ch"><span class="tag">{E(tag)}</span><b>{E(name)}</b> <span class="note">{E(note)}</span></div>'
                f'<div class="cb">{side}<div class="pw"><div class="meta"><b>{E(info)}</b> · 첨부: <code>{E(attach)}</code> · 저장 이름 <code>{E(save)}</code></div><pre>{E(pr)}</pre></div></div></div>')
    rows = ([(f'배경 · {nm}', use, '참고_가라앉은신전_화면.png', save) for nm, use, save, _ in BGS] +
            [(nm, rowsKo(pr), f'신전_크기_{base}.png', save) for k, base, tag, nm, note, save, pr in MOBS + BOSSES] +
            [(f'효과 · {nm}', f'{n}칸 — {use}', '없음', save) for nm, n, use, save, _ in FXS] +
            [(f'{nm}', use, '참고_가라앉은신전_화면.png', save) for nm, use, save, _ in FLOORS])
    src_css = open(os.path.join(REPO, 'tools/art/req_rift.py'), encoding='utf-8').read()
    css = re.search(r"H = \['''(.*?)'''\]", src_css, re.S).group(1)
    css = css.replace('#1c0d2e', '#0b2a33').replace('#c7a8f0', '#9fe3e8').replace('#e0d0f6', '#cfeff2').replace('#3a1d5c', '#174a55').replace('#d49bff', '#7fe8ef') \
             .replace('#8a3ae0', '#1a9aa8').replace('#f6efff', '#eefafb').replace('#d6bdf3', '#b5e3e8').replace('#6a2bc2', '#127c88')
    H = [css]
    H.append(f'''<div class="hero"><small>던전 브레이커 · 2장 ③ 그림 요청서 · 2026-12-20</small><h1>가라앉은 신전 (물의 봉인)</h1>
<p>용암 심연 다음에 열리는 새 던전이에요. 지금은 다른 적 그림을 빌려 색만 바꿔 쓰고, 배경도 얼음 동굴을 청록으로 물들여 쓰고 있어요.
이 그림들이 오면 진짜 신전 모습으로 바꿔요. 프롬프트는 영어 그대로 Gemini에 붙여 넣으면 돼요.</p>
<div class="pills"><span class="pill"><b>{len(BGS)}</b>배경</span><span class="pill"><b>{len(MOBS)}</b>일반 적</span><span class="pill"><b>{len(BOSSES)}</b>보스</span><span class="pill"><b>{len(FXS)}</b>효과</span><span class="pill"><b>{len(FLOORS)}</b>물 바닥</span><span class="pill"><b>{len(SAVES)}</b>장 합계</span></div></div>''')
    H.append('''
<h2>뽑는 방법</h2><ol>
<li><b>그림 하나에 새 채팅 하나.</b> 적 하나 = 시트 한 장이에요.</li>
<li><b>참고 그림 첨부:</b> 카드마다 적힌 <code>art/ref/</code> 그림을 첨부해요. 적 카드의 참고 그림은 <b>크기와 도트 느낌만</b> 맞추려는 거예요. 모양은 따라 하지 않아요 (새 몬스터예요).</li>
<li>카드의 프롬프트를 통째로 붙여 넣고, 카드에 적힌 <b>저장 이름</b>으로 저장해 주세요.</li>
<li>한 줄만 이상하면 "Redraw only row N"처럼 그 줄만 다시 뽑아 달라고 하면 돼요.</li></ol>
<div class="box"><b>지켜 주면 좋은 것:</b> 줄 수와 칸 수가 맞을 것 · 칸끼리 겹치지 않을 것 · 모두 오른쪽을 볼 것 · 배경은 꼭 자홍색(#FF00FF) · 물보라 · 거품 같은 효과는 몸 둘레에 그리지 않아요 (게임이 따로 그려요).</div>
<div class="box"><b>저작권:</b> 모두 우리 게임만의 디자인이에요. 다른 게임의 캐릭터 · 이름 · 그림을 참고 이미지로 넣지 말아 주세요. 첨부하는 참고 그림은 모두 우리가 전에 뽑은 그림이에요.</div>''')
    H.append(f'<h2>지금 모습 (빌린 그림 · 임시)</h2><div class="fig"><img src="{img(shot)}"><br>지금 신전 방 (<code>art/ref/참고_가라앉은신전_화면.png</code>) — 바닥의 파란 네모가 물웅덩이예요</div>')
    H.append('<h2>목록</h2><table><tr><th>그림</th><th>줄 · 칸 · 쓰임</th><th>첨부</th><th>저장 이름</th></tr>' +
             ''.join(f'<tr><td><b>{E(a)}</b></td><td>{E(b)}</td><td>{E(c)}</td><td>{E(d)}</td></tr>' for a, b, c, d in rows) + '</table>')
    H.append('<div class="box">돌격 상어는 <b>"dive"</b>(땅속에 숨기) 줄, 심해의 무녀는 <b>"cast"</b>(바다 부르기) 줄을 하나 더 받아요.</div>')
    H.append('<h2 class="pb">배경</h2><p>배경 3장은 같은 채팅에서 차례로 뽑으면 색이 잘 맞아요. 첨부는 지금 신전 화면이에요.</p>')
    for nm, use, save, pr in BGS:
        H.append(card('배경', nm, use, '배경 1장', '참고_가라앉은신전_화면.png', save, pr, shot, '지금 화면'))
    H.append('<h2 class="pb">적 · 보스</h2>')
    for k, base, tag, nm, note, save, pr in MOBS + BOSSES:
        n = sum(1 for l in pr.split('\n') if l.startswith('Row '))
        rp = os.path.join(REF, f'신전_크기_{base}.png')
        H.append(card(tag, nm, note, f'시트 1장 · {n}줄 ({rowsKo(pr)})', f'신전_크기_{base}.png', save, pr, rp))
    H.append('<h2 class="pb">효과</h2><p>효과는 아무 채팅에서나 뽑아도 돼요. 첨부도 필요 없어요.</p>')
    for nm, n, use, save, pr in FXS:
        H.append(f'<div class="card"><div class="ch"><span class="tag">효과</span><b>{E(nm)} · {n}칸</b> <span class="note">{E(use)}</span></div><div class="cb"><div class="pw"><div class="meta">저장 이름 <code>{save}</code></div><pre>{E(pr)}</pre></div></div></div>')
    H.append('<h2 class="pb">물 바닥</h2><p>바닥에 까는 물웅덩이 그림이에요. 용암 · 빙판 바닥 그림과 같은 방식으로 잘라 늘려 써요.</p>')
    for nm, use, save, pr in FLOORS:
        H.append(card('물 바닥', nm, use, '그림 1장', '참고_가라앉은신전_화면.png', save, pr, shot, '지금 화면'))
    H.append(f'<h2>받은 다음</h2><p>그림 {len(SAVES)}장을 모아서 한 번에 보내 주세요. 칸 나누기 · 아틀라스 붙이기 · 칸 번호 맞추기는 제가 해요. 칸 수가 틀리거나 다른 몬스터가 그려지면 알려 드릴게요.</p></body></html>')
    htmlp = os.path.join(WORK, 'req_temple.html'); open(htmlp, 'w').write('\n'.join(H))
    js = f"""const {{ chromium }} = require('playwright');
(async () => {{ const b = await chromium.launch(); const p = await b.newPage(); await p.goto('file://{htmlp}'); await p.waitForTimeout(600);
await p.pdf({{ path: {json.dumps(os.path.abspath(OUT))}, format: 'A4', printBackground: true, margin: {{ top: '14mm', bottom: '14mm', left: '13mm', right: '13mm' }} }}); await b.close(); }})();"""
    jsp = os.path.join(WORK, 'pdf.js'); open(jsp, 'w').write(js)
    subprocess.run(['node', jsp], check=True, cwd=REPO); print('PDF', OUT)
