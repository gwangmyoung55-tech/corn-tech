# 2장 ④ 폭풍 첨탑 그림 요청서 — 배경 3 · 적 5 · 보스 1 · 효과 6 = 15장
# 쓰는 법: python3 tools/art/req_spire.py <저장소> <출력 pdf>
#          python3 tools/art/req_spire.py --check <pdf>      (요청서 점검, 틀리면 exit 1)
# 참고 그림(art/ref/): 첨탑_크기_<빌린 적>.png (지금 빌려 쓰는 우리 적 그림, 크기 · 도트 느낌만) · 참고_폭풍첨탑_화면.png (node tools/test/spire.js shots 의 1_gust)
# 받으면: 적은 build_rift2.py처럼 잘라 ESHEETS.<적>으로 붙이고 config.js의 skin(물들임)을 지워요.
#         배경 bg_spire_* 가 오면 config.js 첨탑의 bgFrom · bgTint를 지워요.
#         그리폰 soar 줄 · 거신 cast 줄은 render.js에서 솟기 · 패턴 때 쓰게 이어요.
import sys, os, re, json, html, subprocess

BAD = ['던전앤파이터', 'Dungeon Fighter', 'DNF', 'Dungeon & Fighter']
STYLE_END = ("Strict pixel art: hard square pixels, no anti-aliasing, no blur, no gradients, limited palette.\n"
             "Solid flat magenta background (#FF00FF). No text, no numbers, no labels, no grid lines, no ground shadow.")
HEAD = ("Pixel art sprite sheet of a NEW enemy for an original 2D side-scrolling beat 'em up action RPG.\n"
        "Setting: a storm spire high above the clouds, grey-blue stone, bronze wind vanes, endless lightning.\n"
        "The attached image shows ANOTHER enemy from our game: use it only for the pixel size, outline thickness and shading style. Do NOT copy its design.\n")
NOFX = ("Draw the enemy and its weapon only: no projectiles in flight, no lightning bolts in the air, no wind lines, no magic circles, no slash trails, no motion blur (the game adds effects).\n")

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
  ('harpy', 'archer', '첨탑 · 원거리', '하피 궁수', '날개 달린 궁수. 멀리서 화살을 쏘고 물러나요. 돌풍을 안 받아요.', 'e_harpy.png',
   enemy_prompt('a harpy archer: a slim woman-bird with large brown-and-cream feathered wings instead of arms from the elbows (wing-tip feathers grip a short bow), bird legs with talons, wild violet hair with feathers, a light leather vest, a quiver on the hip.',
                'about the same height as the archer in the attached image (the wings make it wider).',
                [('idle', 4, 'hovering just above the ground line, the wings slowly beating.'), ('walk', 6, 'hopping and gliding forward to the right with half-open wings.'),
                 ('attack', 6, '1 raise the bow, 2 draw the string far back, 3 hold the aim, 4 release (the string snaps forward, no arrow drawn in flight), 5 lower the bow, 6 return to stance.'), HURT])),
  ('sprite', 'mage', '첨탑 · 마법', '번개 정령', '떠다니는 번개 덩어리 정령. 바닥에 낙뢰를 불러요 (낙뢰는 다른 적도 맞혀요).', 'e_sprite.png',
   enemy_prompt('a floating lightning spirit: a small round body of bright yellow-white electricity with a calm cat-like face, a crown of crackling spikes, two small cloud-puff hands, a wispy tail of storm cloud instead of legs.',
                'about 0.8 times the height of the mage in the attached image, hovering above the ground line (the cloud tail tip touches the ground line).',
                [('idle', 4, 'a floating idle loop, the spikes flickering.'), ('walk', 6, 'floating forward to the right, the cloud tail trailing behind.'),
                 ('attack', 6, '1 pull the cloud hands in, 2 the body glows brighter, 3 both hands up calling lightning, 4 the body flashes white, 5 hold, 6 return to stance.'), HURT])),
  ('windknight', 'knight', '첨탑 · 방패', '바람 기사', '바람을 두른 기사. 앞을 방패로 막고, 찌르기에 맞으면 멀리 밀려나요.', 'e_windknight.png',
   enemy_prompt('a wind knight: pale silver-blue plate armor with bronze trims shaped like swirling wind, a tall winged helmet with a T-shaped visor, a long sky-blue cape, a round shield with a spiral wind emblem, a long thin lance-sword.',
                'about the same size as the knight in the attached image.',
                [('idle', 4, 'a subtle idle loop, the shield in front, the cape moving.'), WALK,
                 ('attack', 6, '1 pull the sword back behind the shield, 2 lean forward, 3 a fast long thrust to the right with the arm fully stretched, 4 hold the thrust, 5 pull back, 6 shield back up in front.'), HURT])),
  ('turret', 'golem', '첨탑 · 고정', '돌 포탑', '첨탑 벽에 박힌 돌 포탑. 움직이지 않고 돌을 쏴요. 부서지면 돌 조각이 튀어요.', 'e_turret.png',
   enemy_prompt('a stone turret construct that never walks: a squat grey-blue stone tower base fixed on the ground, a rotating stone head with one big round cannon mouth facing right, a glowing yellow core eye above the mouth, bronze bands and rivets, small cracks.',
                'about the same height as the golem in the attached image, a little narrower.',
                [('idle', 4, 'the core eye slowly pulsing, the head turning very slightly.'), ('walk', 4, 'the head turning to aim (the base never moves).'),
                 ('attack', 6, '1 the head pulls back, 2 the core eye glows bright, 3 recoil as it fires (no rock drawn in flight), 4 smoke puff at the mouth, 5 the head returns, 6 return to idle.'),
                 ('hurt', 6, '1 shake from a hit, 2 chips flying off, 3 tilting, 4 cracked and tilted, 5 settling back, 6 upright again.')])),
  ('griffon', 'boar', '첨탑 · 돌진', '그리폰', '사자 몸에 독수리 머리 · 날개. 높이 솟았다가 내리꽂아 들이받고, 땅에서 한참 쉬어요.', 'e_griffon.png',
   enemy_prompt('a griffon: a golden-brown lion body and tail, a white eagle head with a sharp yellow beak, big feathered wings, eagle talons on the front legs.',
                'about the same size as the boar in the attached image: a four-legged animal about 1.6 times wider than tall (without the wings spread).',
                [('idle', 4, 'standing on four legs, wings folded, breathing.'), ('walk', 6, 'a prowling walk cycle loop toward the right.'),
                 ('charge', 6, 'a diving rush loop toward the right, wings swept back, beak forward, body low.'),
                 ('soar', 4, '1 crouch with wings raised, 2 jumping up with a big wing beat, 3 high in the air with wings spread wide (lowest point well above the ground line), 4 tucking the wings to dive down to the right.'), HURT])),
]
BOSSES = [
  ('titan', 'darkknight', '첨탑 · 보스', '폭풍 거신', '바람의 봉인을 지켜 온 거신. 1단계 번개 기둥 · 2단계 회오리 · 3단계 폭풍의 눈. 번개 정령을 불러요.', 'e_titan.png',
   enemy_prompt('a huge storm titan: a giant made of dark grey-blue storm stone with glowing white-blue cracks, a beard and hair of swirling storm cloud, bronze bracers and a bronze belt with wind spirals, bare stone chest with a lightning-shaped core, holding a massive stone hammer crackling with energy. Stern, ancient face.',
                'about 1.1 times the height of the boss in the attached image.',
                [IDLE, ('walk', 6, 'a slow heavy walk cycle loop toward the right.'),
                 ('attack', 6, '1 raise the hammer over the right shoulder, 2 wind-up, 3 a heavy swing down in front, 4 hammer on the ground after the hit, 5 lifting it, 6 return to stance.'),
                 ('cast', 6, '1 raise the free hand to the sky, 2 the cracks glow bright, 3 both arms up calling the storm, 4 point down at the ground in front, 5 hold, 6 return to stance.'),
                 ('roar', 4, '1 lean back, 2 arms spread wide with the cloud hair flaring, 3 hold, 4 return to stance.'), HURT])),
]
FX_END = ("Strict pixel art: hard square pixels, no anti-aliasing, no blur, limited palette of about 6 colors.\n"
          "Solid flat magenta background (#FF00FF). No text, no numbers, no frame borders.")
FX_HEAD = "Pixel art visual effect sprite strip for an original 2D side-scrolling beat 'em up action RPG (a storm spire above the clouds):\n"
FXS = [
  ('낙뢰', 5, '바닥 표시 뒤 하늘에서 떨어지는 벼락 (번개 정령 · 거신 · 방 낙뢰)', 'fx_enemy_bolt.png',
   FX_HEAD + "a lightning bolt striking down to the ground (about 4 times taller than wide): 1 a thin crackle at the top, 2 the jagged bolt reaching the ground, 3 the full bright white-yellow bolt with a burst on the ground, "
   "4 the bolt breaking up, 5 small sparks fading on the ground, exactly 5 frames in a single horizontal row, evenly spaced with clear gaps, all frames on the same ground line, the effect only.\n" + FX_END),
  ('돌풍', 4, '방을 가로지르는 바람 줄 (돌풍이 부는 동안 화면에 겹쳐요)', 'fx_enemy_gust.png',
   FX_HEAD + "a horizontal gust of wind blowing to the right: several pale white-blue curved wind streaks with small leaves and dust (about 3 times wider than tall), "
   "a 4-frame flowing loop, exactly 4 frames in a single horizontal row, evenly spaced with clear gaps, the effect only.\n" + FX_END),
  ('회오리', 6, '거신 2단계: 방을 가로질러 가며 주인공을 끄는 회오리', 'fx_enemy_tornado.png',
   FX_HEAD + "a tornado standing on the ground (about 1.6 times taller than wide), grey-white spinning wind funnel with dust and small debris at the base, "
   "a 6-frame spinning loop, exactly 6 frames in a single horizontal row, evenly spaced with clear gaps, all frames on the same ground line, the effect only.\n" + FX_END),
  ('폭풍의 눈', 4, '거신 3단계: 거신 둘레 안전한 원의 테두리 (바닥에 누운 모양)', 'fx_enemy_eye.png',
   FX_HEAD + "a ring of swirling wind and small sparks lying flat on the ground seen from a low side angle (a flat oval ring about 2.2 times wider than tall, empty in the middle), "
   "a 4-frame slow spinning loop, exactly 4 frames in a single horizontal row, evenly spaced with clear gaps, the effect only.\n" + FX_END),
  ('감전 불꽃', 4, '낙뢰를 맞았을 때 몸에 튀는 불꽃', 'fx_enemy_spark.png',
   FX_HEAD + "small jagged yellow-white electric sparks bursting outward (about as wide as tall), a 4-frame flickering burst, "
   "exactly 4 frames in a single horizontal row, evenly spaced with clear gaps, the effect only.\n" + FX_END),
  ('깃털 화살', 2, '하피 궁수의 화살 (날아가는 모양)', 'fx_enemy_feather.png',
   FX_HEAD + "a feathered arrow flying to the right with a violet feather fletching and a small pale wind trail behind (about 6 times wider than tall), "
   "a 2-frame loop, exactly 2 frames in a single horizontal row, evenly spaced with clear gaps, the effect only.\n" + FX_END),
]
BG_BASE = ("Pixel art background for an original 2D side-scrolling beat 'em up action RPG: the top of a storm spire high above the clouds,\n"
           "grey-blue stone walls and arches, bronze wind vanes and chains, torn banners flapping, dark storm clouds with flashes of lightning.\n")
BG_END = ("Match the pixel art style of the attached reference.\n"
          "Strict pixel art: hard square pixels, no anti-aliasing, no gradients smoother than 6 steps, limited palette.\n"
          "No characters, no text.")
BGS = [
  ('먼 배경', '먼 구름바다 · 번개 치는 하늘 (천천히 움직임)', 'bg_spire_far.png',
   BG_BASE + "Far background layer: the distant stormy sky only, a sea of clouds far below, other thin stone spires far away, dark and low contrast, no floor. "
   "Aspect ratio 16:9 (the game uses 640 x 250 pixels). The left and right edges must connect seamlessly when the image is repeated side by side.\n" + BG_END),
  ('중간 배경', '돌 아치 · 바람개비 · 찢어진 깃발 (조금 빠르게)', 'bg_spire_mid.png',
   BG_BASE + "Middle layer: a row of large props (broken stone arches open to the sky, bronze wind vanes on poles, torn banners, chains) "
   "standing on a common bottom line, medium contrast. Aspect ratio 3:1 (the game uses about 350 x 150 pixels), seamlessly tileable left to right. "
   "Everything that is not a prop must be solid flat magenta (#FF00FF).\n" + BG_END),
  ('바닥', '캐릭터가 걷는 바닥', 'bg_spire_floor.png',
   BG_BASE + "Floor layer: a flat walkable floor of worn grey-blue stone slabs with bronze wind-spiral inlays and small cracks, seen from a slight top-down 3/4 angle, filling the whole image, "
   "evenly lit, no big objects on it. Aspect ratio 4:1 (the game uses about 608 x 152 pixels), seamlessly tileable left to right.\n" + BG_END),
]
FLOORS = []
SAVES = [b[2] for b in BGS] + [m[5] for m in MOBS + BOSSES] + [f[3] for f in FXS]
KO = {'idle': '대기', 'walk': '걷기', 'attack': '공격', 'charge': '돌진', 'hurt': '피격·다운', 'roar': '포효', 'cast': '부르기', 'soar': '솟기'}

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
    E = html.escape; WORK = '/tmp/req_spire'; os.makedirs(WORK, exist_ok=True)
    REF = os.path.join(REPO, 'art/ref'); os.makedirs(REF, exist_ok=True)
    ES = json.loads(re.search(r'ESHEETS\s*=\s*(\{.*?\});\s*(?:const|var|let|$)', open(os.path.join(REPO, 'js/sheets.js')).read(), re.S).group(1))
    # 크기 · 도트 느낌 참고: 지금 빌려 쓰는 적 그림의 줄마다 첫 칸
    for k, base, *_ in MOBS + BOSSES:
        p = os.path.join(REF, f'첨탑_크기_{base}.png')
        if os.path.exists(p): continue
        src = Image.open(os.path.join(REPO, f'img/e_{base}.png')).convert('RGBA'); cells = []
        for row, fr in ES[base].items():
            x, y, w, h = fr[0][:4]; cells.append(src.crop((x, y, x + w, y + h)))
        H = max(c.height for c in cells); W = sum(c.width for c in cells) + 8 * (len(cells) + 1)
        im = Image.new('RGBA', (W, H + 16), (255, 0, 255, 255)); x = 8
        for c in cells: im.alpha_composite(c, (x, H + 8 - c.height)); x += c.width + 8
        im.resize((im.width * 4, im.height * 4), Image.NEAREST).convert('RGB').save(p)
    shot = os.path.join(REF, '참고_폭풍첨탑_화면.png')
    if not os.path.exists(shot): Image.open('/tmp/db-test/spire/1_gust.png').convert('RGB').save(shot)
    def img(p): return 'file://' + os.path.abspath(p)
    def rowsKo(pr):
        return ' · '.join(f'{KO.get(l.split(chr(34))[1], l.split(chr(34))[1])} {l.split("exactly ")[1].split(" ")[0]}' for l in pr.split('\n') if l.startswith('Row '))
    def card(tag, name, note, info, attach, save, pr, ref=None, cap='크기 참고'):
        side = f'<div class="now"><img src="{img(ref)}"><div>{E(cap)}</div></div>' if ref else ''
        return (f'<div class="card"><div class="ch"><span class="tag">{E(tag)}</span><b>{E(name)}</b> <span class="note">{E(note)}</span></div>'
                f'<div class="cb">{side}<div class="pw"><div class="meta"><b>{E(info)}</b> · 첨부: <code>{E(attach)}</code> · 저장 이름 <code>{E(save)}</code></div><pre>{E(pr)}</pre></div></div></div>')
    rows = ([(f'배경 · {nm}', use, '참고_폭풍첨탑_화면.png', save) for nm, use, save, _ in BGS] +
            [(nm, rowsKo(pr), f'첨탑_크기_{base}.png', save) for k, base, tag, nm, note, save, pr in MOBS + BOSSES] +
            [(f'효과 · {nm}', f'{n}칸 — {use}', '없음', save) for nm, n, use, save, _ in FXS] +
            [])
    src_css = open(os.path.join(REPO, 'tools/art/req_rift.py'), encoding='utf-8').read()
    css = re.search(r"H = \['''(.*?)'''\]", src_css, re.S).group(1)
    css = css.replace('#1c0d2e', '#141c33').replace('#c7a8f0', '#b6c8f2').replace('#e0d0f6', '#dbe4fa').replace('#3a1d5c', '#243663').replace('#d49bff', '#9cc0ff') \
             .replace('#8a3ae0', '#3a68c8').replace('#f6efff', '#f0f4fd').replace('#d6bdf3', '#bccbef').replace('#6a2bc2', '#2c55a8')
    H = [css]
    H.append(f'''<div class="hero"><small>던전 브레이커 · 2장 ④ 그림 요청서 · 2026-12-20</small><h1>폭풍 첨탑 (바람의 봉인)</h1>
<p>가라앉은 신전 다음에 열리는 새 던전이에요. 지금은 다른 적 그림을 빌려 색만 바꿔 쓰고, 배경도 흑철 성채를 폭풍빛으로 물들여 쓰고 있어요.
이 그림들이 오면 진짜 첨탑 모습으로 바꿔요. 프롬프트는 영어 그대로 Gemini에 붙여 넣으면 돼요.</p>
<div class="pills"><span class="pill"><b>{len(BGS)}</b>배경</span><span class="pill"><b>{len(MOBS)}</b>일반 적</span><span class="pill"><b>{len(BOSSES)}</b>보스</span><span class="pill"><b>{len(FXS)}</b>효과</span><span class="pill"><b>{len(SAVES)}</b>장 합계</span></div></div>''')
    H.append('''
<h2>뽑는 방법</h2><ol>
<li><b>그림 하나에 새 채팅 하나.</b> 적 하나 = 시트 한 장이에요.</li>
<li><b>참고 그림 첨부:</b> 카드마다 적힌 <code>art/ref/</code> 그림을 첨부해요. 적 카드의 참고 그림은 <b>크기와 도트 느낌만</b> 맞추려는 거예요. 모양은 따라 하지 않아요 (새 몬스터예요).</li>
<li>카드의 프롬프트를 통째로 붙여 넣고, 카드에 적힌 <b>저장 이름</b>으로 저장해 주세요.</li>
<li>한 줄만 이상하면 "Redraw only row N"처럼 그 줄만 다시 뽑아 달라고 하면 돼요.</li></ol>
<div class="box"><b>지켜 주면 좋은 것:</b> 줄 수와 칸 수가 맞을 것 · 칸끼리 겹치지 않을 것 · 모두 오른쪽을 볼 것 · 배경은 꼭 자홍색(#FF00FF) · 번개 · 바람 줄 같은 효과는 몸 둘레에 그리지 않아요 (게임이 따로 그려요).</div>
<div class="box"><b>저작권:</b> 모두 우리 게임만의 디자인이에요. 다른 게임의 캐릭터 · 이름 · 그림을 참고 이미지로 넣지 말아 주세요. 첨부하는 참고 그림은 모두 우리가 전에 뽑은 그림이에요.</div>''')
    H.append(f'<h2>지금 모습 (빌린 그림 · 임시)</h2><div class="fig"><img src="{img(shot)}"><br>지금 첨탑 방 (<code>art/ref/참고_폭풍첨탑_화면.png</code>) — 흰 줄이 돌풍, 위로 솟은 짐승이 그리폰이에요</div>')
    H.append('<h2>목록</h2><table><tr><th>그림</th><th>줄 · 칸 · 쓰임</th><th>첨부</th><th>저장 이름</th></tr>' +
             ''.join(f'<tr><td><b>{E(a)}</b></td><td>{E(b)}</td><td>{E(c)}</td><td>{E(d)}</td></tr>' for a, b, c, d in rows) + '</table>')
    H.append('<div class="box">그리폰은 <b>"soar"</b>(하늘로 솟기) 줄, 폭풍 거신은 <b>"cast"</b>(폭풍 부르기) 줄을 하나 더 받아요. 돌 포탑은 걷지 않아서 "walk" 줄이 겨누기 4칸이에요.</div>')
    H.append('<h2 class="pb">배경</h2><p>배경 3장은 같은 채팅에서 차례로 뽑으면 색이 잘 맞아요. 첨부는 지금 첨탑 화면이에요.</p>')
    for nm, use, save, pr in BGS:
        H.append(card('배경', nm, use, '배경 1장', '참고_폭풍첨탑_화면.png', save, pr, shot, '지금 화면'))
    H.append('<h2 class="pb">적 · 보스</h2>')
    for k, base, tag, nm, note, save, pr in MOBS + BOSSES:
        n = sum(1 for l in pr.split('\n') if l.startswith('Row '))
        rp = os.path.join(REF, f'첨탑_크기_{base}.png')
        H.append(card(tag, nm, note, f'시트 1장 · {n}줄 ({rowsKo(pr)})', f'첨탑_크기_{base}.png', save, pr, rp))
    H.append('<h2 class="pb">효과</h2><p>효과는 아무 채팅에서나 뽑아도 돼요. 첨부도 필요 없어요.</p>')
    for nm, n, use, save, pr in FXS:
        H.append(f'<div class="card"><div class="ch"><span class="tag">효과</span><b>{E(nm)} · {n}칸</b> <span class="note">{E(use)}</span></div><div class="cb"><div class="pw"><div class="meta">저장 이름 <code>{save}</code></div><pre>{E(pr)}</pre></div></div></div>')
    H.append(f'<h2>받은 다음</h2><p>그림 {len(SAVES)}장을 모아서 한 번에 보내 주세요. 칸 나누기 · 아틀라스 붙이기 · 칸 번호 맞추기는 제가 해요. 칸 수가 틀리거나 다른 몬스터가 그려지면 알려 드릴게요.</p></body></html>')
    htmlp = os.path.join(WORK, 'req_spire.html'); open(htmlp, 'w').write('\n'.join(H))
    js = f"""const {{ chromium }} = require('playwright');
(async () => {{ const b = await chromium.launch(); const p = await b.newPage(); await p.goto('file://{htmlp}'); await p.waitForTimeout(600);
await p.pdf({{ path: {json.dumps(os.path.abspath(OUT))}, format: 'A4', printBackground: true, margin: {{ top: '14mm', bottom: '14mm', left: '13mm', right: '13mm' }} }}); await b.close(); }})();"""
    jsp = os.path.join(WORK, 'pdf.js'); open(jsp, 'w').write(js)
    subprocess.run(['node', jsp], check=True, cwd=REPO); print('PDF', OUT)
