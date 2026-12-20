# 균열 그림 요청서 — 1단계: 숲 균열 몬스터 5장(보통 4 + 보스 1) + 균열 효과 3장 / 2단계: 광산 · 성채 균열 몬스터 8장(보통 6 + 보스 2) + 효과 1장
# 쓰는 법: python3 tools/art/req_rift.py <저장소> <출력 pdf> [단계=1]
#          python3 tools/art/req_rift.py --check <pdf> [단계=1]          (요청서 점검, 틀리면 exit 1)
# 저장 이름은 SAVES_BY[단계] (예: 1단계 e_r_gob.png … fx_rift_seed.png, 2단계 e_r_miner.png … fx_rift_fissure.png)
#   → 받으면 ebuild9.py처럼 잘라 ESHEETS.r_<적>으로 붙여요. 그러면 지금의 ×1.12 · 보라 덧칠 대신 새 그림을 써요 (render.js drawEnemy).
#   원래 몬스터 그림 참고: art/ref/균열_원래_<적>.png (img/e_<적>.png에서 줄마다 첫 칸을 잘라 만들어요, 없으면 다시 만들어요)
#   지금 균열 숲 화면: art/ref/참고_균열숲_화면.png (없으면 /tmp/db-test/rift/battle.png를 써요 — node tools/test/rift.js shots)
import sys, os, re, json, html, subprocess

STAGE = int(sys.argv[3]) if len(sys.argv) > 3 else 1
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
    ne = len(MOBS) + len(BOSSES)
    if one.count('facing right') < ne: bad.append('face: facing right ' + str(one.count('facing right')))
    if one.count('grown older') < ne: bad.append('grown: 자란 모습 설명 ' + str(one.count('grown older')))
    if pages < 5: bad.append(f'pages: {pages}쪽 (5쪽 이상)')
    if imgs < 5: bad.append(f'refs: 그림 {imgs}개 (5개 이상)')
    for b in BAD:
        if b in one: bad.append('names: 다른 게임 이름 ' + b)
    print('FAIL' if bad else 'OK', bad, f'({pages}쪽, 그림 {imgs}개)')
    sys.exit(1 if bad else 0)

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
BOSS1 = ('boss', '균열 숲 · 보스', '균열 고블린 대장',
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
FXS1 = [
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
MOBS1 = MOBS
# ───────── 2단계: 광산 · 성채 (두 던전에 같이 나오는 고블린 · 투석병 · 멧돼지 · 방패병은 1단계 그림을 같이 써요) ─────────
MOBS2 = [
  ('miner', '균열 광산 · 기본 적', '균열 광부', '원래 광부 고블린이 자란 모습. 땅속으로 파고들었다가 발밑에서 솟구쳐요(새 줄 "burrow").',
   'e_r_miner.png',
   enemy_prompt('a goblin miner grown older and stockier, a dented iron mining helmet whose cracked lamp glows violet, a heavy pickaxe whose head is split by a glowing violet crack, '
                'dusty work clothes and a leather vest with thin violet cracks.', BIG,
                [IDLE, WALK, ('attack', 6, '1 raise the pickaxe, 2 pickaxe high over the shoulder, 3 swing down hard, 4 pickaxe low in front after the hit, 5 pull back, 6 return to stance.'),
                 ('burrow', 6, '1 swing the pickaxe down into the ground, 2 sinking into the ground up to the waist, 3 only the helmet still above the ground, '
                  '4 bursting up out of the ground with the pickaxe swung upward, 5 high in the air with the pickaxe raised, 6 landing back in stance.'), HURT])),
  ('bomber', '균열 광산 · 원거리', '균열 폭탄병', '원래 폭탄 고블린이 자란 모습. 폭탄 세 개를 한꺼번에 흩뿌려요.',
   'e_r_bomber.png',
   enemy_prompt('a goblin bomber grown older, a miner helmet with smoked round goggles, a heavy soot-covered leather apron, thick gloves, '
                'a big satchel full of round black bombs with glowing violet cracks.', BIG,
                [IDLE, WALK, ('attack', 6, '1 take three bombs out of the satchel at once, 2 hold them up, 3 pull the arm far back, 4 throw them forward with the fingers spread, hand now empty, 5 follow-through, 6 return to stance.'), HURT])),
  ('golem', '균열 광산 · 단단한 적', '균열 골렘', '원래 바위 골렘이 자란 모습. 몸을 둥글게 말아 굴러와요(새 줄 "charge").',
   'e_r_golem.png',
   enemy_prompt('a hulking rock golem grown bigger, plates of dark grey stone veined with glowing violet cracks (instead of blue), a glowing violet core in the chest, huge stone fists, no weapon.',
                'about 1.12 times bigger than the original golem in the attached image.',
                [IDLE, WALK, ('attack', 6, '1 raise the right fist high, 2 lean back, 3 smash the fist down in front, 4 fist low after the hit, 5 rising, 6 return to stance.'),
                 ('charge', 4, 'curled up into a round boulder rolling to the right, a 4-frame rolling loop (the stone plates and the violet cracks turn with the roll).'), HURT])),
  ('knight', '균열 성채 · 막는 적', '균열 기사', '원래 성채 기사가 자란 모습. 앞을 막고, 칼을 두 번 연달아 휘둘러요.',
   'e_r_knight.png',
   enemy_prompt('a goblin castle knight grown older and taller, dark steel plate armor cracked with glowing violet light, a kite shield split by a violet rift crack, a long straight sword, a steel helmet with a narrow visor.', BIG,
                [IDLE, WALK, ('attack', 6, '1 raise the sword behind the shield, 2 slash forward, 3 follow-through low, 4 quickly raise the sword again, 5 second slash forward, 6 return to stance behind the shield.'), HURT])),
  ('archer', '균열 성채 · 원거리', '균열 궁수', '원래 성채 궁수가 자란 모습. 화살 세 대를 한꺼번에 세 줄로 쏴요.',
   'e_r_archer.png',
   enemy_prompt('a lean goblin archer grown older, a dark green hood and cloak torn with glowing violet cracks, a longbow of black wood with a glowing violet string, a quiver of violet-tipped arrows.', BIG,
                [IDLE, WALK, ('attack', 6, '1 draw three arrows from the quiver, 2 nock them together, 3 pull the string back fully, 4 release with the string snapping forward, 5 follow-through, 6 return to stance.'), HURT])),
  ('mage', '균열 성채 · 마법', '균열 주술사', '원래 주술사가 자란 모습. 다친 동료에게 치유의 빛을 보내요(새 줄 "heal").',
   'e_r_mage.png',
   enemy_prompt('a hunched old goblin shaman grown older, a long purple robe torn with glowing violet cracks, a tall pointed wizard hat, a crooked wooden staff topped with a floating pale violet crystal.', BIG,
                [IDLE, WALK, ('attack', 6, '1 raise the staff with both hands, 2 staff high, 3 chanting with the free hand stretched forward, 4 thrust the staff toward the right, 5 hold the pose, 6 return to stance.'),
                 ('heal', 4, 'the staff raised high in one hand, the other hand open and reaching gently toward the right, a calm 4-frame loop.'), HURT])),
]
BOSSES2 = [
  ('rockking', '균열 광산 · 보스', '균열 골렘 왕', '원래 골렘 왕이 자란 모습. 1단계 땅 가르기(줄지어 터지는 균열) · 2단계 낙석 비 · 3단계 폭주 연속 찍기.',
   'e_r_rockking.png',
   enemy_prompt('a colossal rock golem king grown bigger, black and dark grey stone plates split by bright glowing violet cracks, a crown of jagged violet crystals on the head, a glowing violet core, enormous stone fists.',
                'about 1.12 times bigger than the original boss in the attached image.',
                [IDLE, WALK,
                 ('attack', 6, '1 raise the right fist, 2 wind-up, 3 huge punch forward, 4 follow-through, 5 pull back, 6 return to stance.'),
                 ('slam', 6, '1 crouch, 2 leap up with both fists raised overhead, 3 highest point, 4 falling, 5 landing with both fists smashed into the ground, 6 rising.'),
                 ('pound', 6, '1 raise both fists, 2 fists high, 3 pound the ground hard with both fists, 4 fists on the ground, 5 rise, 6 return to stance.'),
                 ('roar', 4, '1 lean back, 2 roar with the arms spread wide, 3 roar, 4 return to stance.'), HURT])),
  ('darkknight', '균열 성채 · 보스', '균열 흑철 기사단장', '원래 흑철 기사단장이 자란 모습. 1단계 받아치기 자세(새 줄 "parry") · 2단계 삼연 검기 · 3단계 폭주 그림자 베기.',
   'e_r_darkknight.png',
   enemy_prompt('a towering knight commander grown bigger, heavy black iron armor split by glowing violet cracks, a horned helmet whose visor glows violet, huge spiked shoulder plates, '
                'a long tattered violet cape, a huge two-handed greatsword with a glowing violet rift along the blade.', 'about 1.12 times bigger than the original boss in the attached image.',
                [IDLE, WALK,
                 ('attack', 6, '1 raise the greatsword over the right shoulder, 2 wind-up, 3 huge horizontal slash forward, 4 follow-through with the blade low, 5 pull back, 6 return to stance.'),
                 ('slam', 6, '1 crouch, 2 leap up with the sword raised overhead in both hands, 3 highest point, 4 falling, 5 landing with the sword driven into the ground, 6 pulling the sword out.'),
                 ('charge', 4, 'a 4-frame running loop leaning far forward, the greatsword held low behind the body.'),
                 ('wave', 6, '1 raise the sword high, 2 sword overhead, 3 slash straight down to the ground in front, 4 blade touching the ground, 5 lift the sword, 6 return to stance.'),
                 ('roar', 4, '1 lean back, 2 roar with the arms spread wide and the sword held out, 3 roar, 4 return to stance.'),
                 ('parry', 4, 'a guarding stance: the greatsword held upright in front of the body with both hands, the knees bent, waiting to counter, a subtle 4-frame loop.'), HURT])),
]
FXS2 = [
  ('땅 가르기', 5, '균열 골렘 왕이 바닥에 긋는 균열 줄 · 줄지어 터지는 칸 하나', 'fx_rift_fissure.png',
   FX_HEAD + "a short section of a crack in the ground seen at a low angle (about 2 times wider than tall) splitting open: 1 a thin dark crack with a faint violet glow, 2 the crack widening, "
   "3 violet light and black rock shards bursting up out of the crack, 4 the burst breaking apart, 5 a few fading shards over a dark crack, "
   "exactly 5 frames in a single horizontal row, evenly spaced with clear gaps, all frames on the same ground line, the effect only.\n" + FX_END),
]
# ───────── 3단계: 얼음 동굴 · 용암 심연 (원래 얼음 · 용암 색은 그대로 두고 보라 균열을 더해요) ─────────
MOBS3 = [
  ('frostgob', '균열 얼음 · 기본 적', '균열 서리 고블린', '원래 서리 고블린이 자란 모습. 얼음 위를 미끄러져 달려들어요(새 줄 "charge").',
   'e_r_frostgob.png',
   enemy_prompt('a frost goblin grown older and taller, pale icy-blue skin, a fur-trimmed dark blue vest crusted with frost, an ice-crusted club split by a glowing violet crack, icicles on the shoulders.', BIG,
                [IDLE, WALK, ('attack', 6, '1 raise the club, 2 club high over the shoulder, 3 swing down hard, 4 club low in front after the hit, 5 pull back, 6 return to stance.'),
                 ('charge', 4, 'a low sliding tackle to the right on one knee, the club held forward, a 4-frame sliding loop with ice chips at the feet.'), HURT])),
  ('icethrower', '균열 얼음 · 원거리', '균열 얼음 투척병', '원래 얼음 투척병이 자란 모습. 내 둘레에 고드름을 떨어뜨려요.',
   'e_r_icethrower.png',
   enemy_prompt('a goblin ice thrower grown older, pale icy-blue skin, a hooded fur cloak with thin violet cracks, a sack of jagged ice chunks glowing violet inside.', BIG,
                [IDLE, WALK, ('attack', 6, '1 take an ice chunk from the sack, 2 raise it high over the head, 3 pull the arm far back, 4 throw it upward to the right, hand now empty, 5 follow-through, 6 return to stance.'), HURT])),
  ('wolf', '균열 얼음 · 돌진', '균열 서리 늑대', '원래 서리 늑대가 자란 모습. 울부짖어 무리를 함께 달려들게 해요(새 줄 "roar").',
   'e_r_wolf.png',
   enemy_prompt('a large frost wolf grown bigger, thick white-and-pale-blue fur with jagged violet crystal shards growing along the spine, glowing violet eyes, icy breath.',
                'about 1.12 times bigger than the original wolf in the attached image: a four-legged animal about 1.5 times wider than tall.',
                [('idle', 4, 'a subtle breathing idle loop standing on four legs.'), ('walk', 6, 'a trotting walk cycle loop toward the right.'),
                 ('charge', 6, 'a full-speed running loop toward the right, body stretched low.'),
                 ('roar', 4, '1 lower the head, 2 raise the head high howling at the sky, 3 howling, 4 return to stance.'), HURT])),
  ('yeti', '균열 얼음 · 단단한 적', '균열 설인', '원래 설인이 자란 모습. 발을 굴러 둘레를 꽁꽁 얼려요.',
   'e_r_yeti.png',
   enemy_prompt('a hulking yeti grown bigger, shaggy white fur, pale blue skin on the face and hands, jagged violet ice crystals growing out of the shoulders and back, huge fists.',
                'about 1.12 times bigger than the original yeti in the attached image.',
                [IDLE, WALK, ('attack', 6, '1 raise both fists, 2 lean back, 3 stomp one foot down hard with the fists smashed toward the ground, 4 low after the hit, 5 rising, 6 return to stance.'), HURT])),
  ('icemage', '균열 얼음 · 마법', '균열 빙결 주술사', '원래 빙결 주술사가 자란 모습. 동료에게 얼음 갑옷을 입혀요.',
   'e_r_icemage.png',
   enemy_prompt('a hunched old goblin frost shaman grown older, pale icy-blue skin, a long dark blue robe torn with glowing violet cracks, a pointed hat crusted with frost, a staff topped with a floating violet-blue ice crystal.', BIG,
                [IDLE, WALK, ('attack', 6, '1 raise the staff with both hands, 2 staff high, 3 chanting with the free hand stretched forward, 4 thrust the staff toward the right, 5 hold the pose, 6 return to stance.'), HURT])),
  ('flamegob', '균열 용암 · 기본 적', '균열 불꽃 고블린', '원래 불꽃 고블린이 자란 모습. 다 죽어 가면 몸이 부풀어 달려와 터져요(새 줄 "blast").',
   'e_r_flamegob.png',
   enemy_prompt('a fire goblin grown older and taller, orange-red skin, a scorched leather vest, a burning club split by a glowing violet crack, small flames on the shoulders.', BIG,
                [IDLE, WALK, ('attack', 6, '1 raise the club, 2 club high over the shoulder, 3 swing down hard, 4 club low in front after the hit, 5 pull back, 6 return to stance.'),
                 ('blast', 4, 'running toward the right with the arms flailing, the body swollen and glowing bright orange and violet from inside, cracks of light all over the skin, a 4-frame running loop.'), HURT])),
  ('magmabomber', '균열 용암 · 원거리', '균열 용암 폭탄병', '원래 용암 폭탄병이 자란 모습. 커다란 용암 폭탄을 던져 바닥을 용암으로 덮어요.',
   'e_r_magmabomber.png',
   enemy_prompt('a goblin magma bomber grown older, orange-red skin, a scorched miner helmet, a thick fireproof apron, one big round magma bomb glowing orange with violet cracks.', BIG,
                [IDLE, WALK, ('attack', 6, '1 lift the big bomb with both hands, 2 raise it over the head, 3 lean far back, 4 heave it forward to the right, hands now empty, 5 follow-through, 6 return to stance.'), HURT])),
  ('hound', '균열 용암 · 돌진', '균열 화염 사냥개', '원래 화염 사냥개가 자란 모습. 높이 뛰어올라 덮쳐요(새 줄 "pounce").',
   'e_r_hound.png',
   enemy_prompt('a large fire hound grown bigger, black scorched hide with glowing orange cracks and violet crystal shards along the spine, a flaming mane, glowing violet eyes.',
                'about 1.12 times bigger than the original hound in the attached image: a four-legged animal about 1.5 times wider than tall.',
                [('idle', 4, 'a subtle breathing idle loop standing on four legs.'), ('walk', 6, 'a trotting walk cycle loop toward the right.'),
                 ('charge', 6, 'a full-speed running loop toward the right, body stretched low.'),
                 ('pounce', 4, '1 crouch low ready to jump, 2 leaping up and forward with the front paws reaching right, 3 diving down with the jaws open, 4 landing with the front paws slammed on the ground.'), HURT])),
  ('firemage', '균열 용암 · 마법', '균열 화염 주술사', '원래 화염 주술사가 자란 모습. 하늘에서 큰 불덩이를 떨어뜨려요.',
   'e_r_firemage.png',
   enemy_prompt('a hunched old goblin fire shaman grown older, orange-red skin, a long crimson robe torn with glowing violet cracks, a pointed hat with a smoldering tip, a staff topped with a floating violet-orange flame crystal.', BIG,
                [IDLE, WALK, ('attack', 6, '1 raise the staff with both hands, 2 staff high pointing at the sky, 3 both arms raised calling down fire, 4 thrust the staff toward the right, 5 hold the pose, 6 return to stance.'), HURT])),
  ('magmagolem', '균열 용암 · 단단한 적', '균열 용암 골렘', '원래 용암 골렘이 자란 모습. 주먹으로 땅을 쳐 내 쪽으로 용암을 줄지어 솟게 해요.',
   'e_r_magmagolem.png',
   enemy_prompt('a hulking magma golem grown bigger, black cooled-lava rock plates with glowing orange magma between them and bright violet cracks, a glowing core in the chest, huge rock fists.',
                'about 1.12 times bigger than the original golem in the attached image.',
                [IDLE, WALK, ('attack', 6, '1 raise the right fist high, 2 lean back, 3 punch the fist down into the ground in front, 4 fist on the ground after the hit, 5 rising, 6 return to stance.'), HURT])),
]
BOSSES3 = [
  ('icelord', '균열 얼음 · 보스', '균열 서리 거인 왕', '원래 서리 거인 왕이 자란 모습. 1단계 얼음 거울(화살 · 공격을 막는 얼음 벽) · 2단계 고드름 비 · 3단계 폭주 얼음 감옥.',
   'e_r_icelord.png',
   enemy_prompt('a colossal frost giant king grown bigger, pale blue skin, a long white beard of icicles, heavy armor of blue ice split by glowing violet cracks, a crown of jagged violet ice crystals, a huge ice club.',
                'about 1.12 times bigger than the original boss in the attached image.',
                [IDLE, WALK,
                 ('attack', 6, '1 raise the ice club over the right shoulder, 2 wind-up, 3 huge swing forward, 4 follow-through low, 5 pull back, 6 return to stance.'),
                 ('slam', 6, '1 crouch, 2 leap up with the club raised overhead, 3 highest point, 4 falling, 5 landing with the club smashed into the ground, 6 rising.'),
                 ('pound', 6, '1 raise the free hand high, 2 the palm open toward the sky calling ice down, 3 slam the palm forward, 4 hold, 5 lower the hand, 6 return to stance.'),
                 ('roar', 4, '1 lean back, 2 roar with the arms spread wide, 3 roar, 4 return to stance.'), HURT])),
  ('flamelord', '균열 용암 · 보스', '균열 화염 군주', '원래 화염 군주가 자란 모습. 1단계 균열 화산(발밑부터 용암이 점점 넓어짐) · 2단계 용암 해일 · 3단계 폭주 불기둥 행진.',
   'e_r_flamelord.png',
   enemy_prompt('a towering fire lord grown bigger, a body of black volcanic rock with bright orange magma veins and glowing violet rift cracks, a crown of violet-and-orange flames, a huge flaming greatsword split by a violet crack.',
                'about 1.12 times bigger than the original boss in the attached image.',
                [IDLE, WALK,
                 ('attack', 6, '1 raise the greatsword over the right shoulder, 2 wind-up, 3 huge horizontal slash forward, 4 follow-through with the blade low, 5 pull back, 6 return to stance.'),
                 ('slam', 6, '1 crouch, 2 leap up with the sword raised overhead, 3 highest point, 4 falling, 5 landing with the sword driven into the ground, 6 pulling the sword out.'),
                 ('charge', 4, 'a 4-frame running loop leaning far forward, the greatsword held low behind the body.'),
                 ('wave', 6, '1 raise the sword high, 2 sword overhead, 3 slash straight down to the ground in front, 4 blade touching the ground, 5 lift the sword, 6 return to stance.'),
                 ('roar', 4, '1 lean back, 2 roar with the arms spread wide and the sword held out, 3 roar, 4 return to stance.'), HURT])),
]
FXS3 = [
  ('얼음 거울', 4, '균열 서리 거인 왕이 세우는 얼음 벽 · 화살과 공격을 막아요', 'fx_rift_mirror.png',
   FX_HEAD + "a tall thin wall of clear pale-blue ice standing upright (about 4 times taller than wide), smooth and shiny like a mirror with violet cracks along the edges, "
   "white glints sliding across the surface: a 4-frame shimmering loop, exactly 4 frames in a single horizontal row, evenly spaced with clear gaps, all frames on the same ground line, the effect only.\n" + FX_END),
]
ST = {
  1: dict(mobs=MOBS1, bosses=[BOSS1], fxs=FXS1, title='고블린 숲 · 균열', tag='균열 1단계', date='2026-12-20', shots=[('참고_균열숲_화면.png', '/tmp/db-test/rift/battle.png', '지금 균열 숲')],
          lead="지옥 위 4번째 난이도 '균열'이 생겼어요. 지금은 원래 몬스터 그림을 조금 크게(×1.12) 하고 보라로 물들인 다음 아우라를 덧그려서 쓰고 있어요.",
          extra='균열 멧돼지는 원래 줄(대기 · 걷기 · 돌진 · 피격) 말고 <b>"attack" 줄(앞발 내려찍기)</b>을 하나 더 받아요. 균열 멧돼지는 가까우면 땅을 찍거든요.'),
  2: dict(mobs=MOBS2, bosses=BOSSES2, fxs=FXS2, title='버려진 광산 · 흑철 성채 균열', tag='균열 2단계', date='2026-12-20',
          shots=[('참고_균열광산_화면.png', '/tmp/db-test/rift2/mine.png', '지금 광산 균열'), ('참고_균열성채_화면.png', '/tmp/db-test/rift2/fort.png', '지금 성채 균열')],
          lead="광산 · 성채에도 균열이 열렸어요. 고블린 · 투석병 · 멧돼지 · 방패병은 1단계 그림(숲 균열)을 같이 쓰니까 이번에는 광산 · 성채에만 나오는 몬스터와 보스만 받아요.",
          extra='새 행동 때문에 원래 없던 줄을 몇 개 더 받아요: 균열 광부 <b>"burrow"</b>(땅파기) · 균열 골렘 <b>"charge"</b>(굴러오기) · 균열 주술사 <b>"heal"</b>(치유) · 균열 흑철 기사단장 <b>"parry"</b>(받아치기 자세).'),
  3: dict(mobs=MOBS3, bosses=BOSSES3, fxs=FXS3, title='얼음 동굴 · 용암 심연 균열', tag='균열 3단계', date='2026-12-20',
          shots=[('참고_균열얼음_화면.png', '/tmp/db-test/rift3/ice.png', '지금 얼음 균열'), ('참고_균열용암_화면.png', '/tmp/db-test/rift3/lava.png', '지금 용암 균열')],
          lead="얼음 동굴 · 용암 심연에도 균열이 열렸어요. 원래 얼음(파랑) · 용암(주황) 색은 그대로 두고, 그 위에 보라 균열이 스민 모습으로 그려 주세요.",
          extra='새 행동 때문에 원래 없던 줄을 몇 개 더 받아요: 균열 서리 고블린 <b>"charge"</b>(미끄러지기) · 균열 서리 늑대 <b>"roar"</b>(울부짖기) · 균열 불꽃 고블린 <b>"blast"</b>(부풀어 달려오기) · 균열 화염 사냥개 <b>"pounce"</b>(덮치기).')
}
MOBS, BOSSES, FXS = ST[STAGE]['mobs'], ST[STAGE]['bosses'], ST[STAGE]['fxs']
SAVES = [m[4] for m in MOBS + BOSSES] + [f[3] for f in FXS]
KO = {'idle': '대기', 'walk': '걷기', 'attack': '공격', 'charge': '돌진', 'hurt': '피격·다운', 'slam': '점프 내려찍기', 'roar': '포효', 'pound': '두 주먹 찍기', 'wave': '바닥 검기',
      'burrow': '땅파기', 'heal': '치유', 'parry': '받아치기 자세', 'blast': '부풀어 달려오기', 'pounce': '덮치기'}
if __name__ == '__main__' and sys.argv[1] == '--check': check(sys.argv[2])

if __name__ == '__main__':
    from PIL import Image
    REPO, OUT = sys.argv[1], sys.argv[2]
    E = html.escape; WORK = '/tmp/req_rift'; os.makedirs(WORK, exist_ok=True)
    REF = os.path.join(REPO, 'art/ref')
    sheets = open(os.path.join(REPO, 'js/sheets.js')).read()
    ES = json.loads(re.search(r'ESHEETS\s*=\s*(\{.*?\});\s*(?:const|var|let|$)', sheets, re.S).group(1))
    # 원래 몬스터: 줄마다 첫 칸을 옆으로 이어 붙인 참고 그림
    for k, *_ in MOBS + BOSSES:
        p = os.path.join(REF, f'균열_원래_{k}.png')
        if os.path.exists(p): continue
        src = Image.open(os.path.join(REPO, f'img/e_{k}.png')).convert('RGBA'); cells = []
        for row, fr in ES[k].items():
            x, y, w, h = fr[0][:4]; cells.append(src.crop((x, y, x + w, y + h)))
        H = max(c.height for c in cells); W = sum(c.width for c in cells) + 8 * (len(cells) + 1)
        im = Image.new('RGBA', (W, H + 16), (255, 0, 255, 255)); x = 8
        for c in cells: im.alpha_composite(c, (x, H + 8 - c.height)); x += c.width + 8
        im = im.resize((im.width * 4, im.height * 4), Image.NEAREST); im.convert('RGB').save(p)
    S = ST[STAGE]; shots = []
    for nm, src, cap in S['shots']:
        sp = os.path.join(REF, nm)
        if not os.path.exists(sp): Image.open(src).convert('RGB').save(sp)
        shots.append((sp, nm, cap))
    def img(p): return 'file://' + os.path.abspath(p)
    def rowsKo(pr):
        return ' · '.join(f'{KO.get(l.split(chr(34))[1], l.split(chr(34))[1])} {l.split("exactly ")[1].split(" ")[0]}' for l in pr.split('\n') if l.startswith('Row '))
    def card(tag, name, note, info, attach, save, pr, ref=None):
        side = f'<div class="now"><img src="{img(ref)}"><div>원래 모습</div></div>' if ref else ''
        return (f'<div class="card"><div class="ch"><span class="tag">{E(tag)}</span><b>{E(name)}</b> <span class="note">{E(note)}</span></div>'
                f'<div class="cb">{side}<div class="pw"><div class="meta"><b>{E(info)}</b> · 첨부: <code>{E(attach)}</code> · 저장 이름 <code>{E(save)}</code></div><pre>{E(pr)}</pre></div></div></div>')
    rows = [(nm, rowsKo(pr), f'균열_원래_{k}.png', save) for k, tag, nm, note, save, pr in MOBS + BOSSES] + [(f'효과 · {nm}', f'{n}칸 — {use}', '없음', save) for nm, n, use, save, _ in FXS]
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
    H.append(f'''<div class="hero"><small>던전 브레이커 · {S['tag']} 그림 요청서 · {S['date']}</small><h1>{E(S['title'])}</h1>
<p>{S['lead']}
이 그림들을 받으면 "자라면서 균열에 물든" 진짜 모습으로 바꿔요. 프롬프트는 영어 그대로 Gemini에 붙여 넣으면 돼요.</p>
<div class="pills"><span class="pill"><b>{len(MOBS)}</b>일반 적</span><span class="pill"><b>{len(BOSSES)}</b>보스</span><span class="pill"><b>{len(FXS)}</b>효과</span><span class="pill"><b>{len(SAVES)}</b>장 합계</span></div></div>''')
    H.append('''
<h2>뽑는 방법</h2><ol>
<li><b>그림 하나에 새 채팅 하나.</b> 적 하나 = 시트 한 장이에요.</li>
<li><b>참고 그림 첨부:</b> 카드마다 적힌 <code>art/ref/균열_원래_&lt;적&gt;.png</code>(원래 몬스터 모습)를 첨부해요. 같은 몬스터가 자란 모습이라 원래 모습을 꼭 보여 줘요.</li>
<li>카드의 프롬프트를 통째로 붙여 넣고, 카드에 적힌 <b>저장 이름</b>으로 저장해 주세요.</li>
<li>한 줄만 이상하면 "Redraw only row N"처럼 그 줄만 다시 뽑아 달라고 하면 돼요.</li></ol>
<div class="box"><b>지켜 주면 좋은 것:</b> 줄 수와 칸 수가 맞을 것 · 칸끼리 겹치지 않을 것 · 모두 오른쪽을 볼 것 · 배경은 꼭 자홍색(#FF00FF) · 원래 몬스터와 같은 종류로 보일 것 (고블린은 고블린, 멧돼지는 멧돼지) · 몸 둘레의 보라 불꽃 아우라는 그리지 않아요 (게임이 따로 그려요).</div>
<div class="box"><b>저작권:</b> 모두 우리 게임만의 디자인이에요. 다른 게임의 캐릭터 · 이름 · 그림을 참고 이미지로 넣지 말아 주세요. 첨부하는 참고 그림은 모두 우리가 전에 뽑은 그림이에요.</div>''')
    H.append('<h2>지금 모습 (원래 그림을 크게 · 보라로 물들인 임시)</h2>' + ''.join(f'<div class="fig"><img src="{img(sp)}"><br>{E(cap)} (<code>art/ref/{E(nm)}</code>)</div>' for sp, nm, cap in shots))
    H.append('<h2>목록</h2><table><tr><th>그림</th><th>줄 · 칸</th><th>첨부</th><th>저장 이름</th></tr>' +
             ''.join(f'<tr><td><b>{E(a)}</b></td><td>{E(b)}</td><td>{E(c)}</td><td>{E(d)}</td></tr>' for a, b, c, d in rows) + '</table>')
    H.append(f'<div class="box">{S["extra"]}</div>')
    H.append('<h2 class="pb">적 · 보스</h2>')
    for k, tag, nm, note, save, pr in MOBS + BOSSES:
        n = sum(1 for l in pr.split('\n') if l.startswith('Row '))
        H.append(card(tag, nm, note, f'시트 1장 · {n}줄 ({rowsKo(pr)})', f'균열_원래_{k}.png', save, pr, os.path.join(REF, f'균열_원래_{k}.png')))
    H.append('<h2 class="pb">효과</h2><p>효과는 아무 채팅에서나 뽑아도 돼요. 첨부도 필요 없어요. 효과가 여러 장이면 같은 채팅에서 차례로 뽑으면 보라색이 잘 맞아요.</p>')
    for nm, n, use, save, pr in FXS:
        H.append(f'<div class="card"><div class="ch"><span class="tag">효과</span><b>{E(nm)} · {n}칸</b> <span class="note">{E(use)}</span></div><div class="cb"><div class="pw"><div class="meta">저장 이름 <code>{save}</code></div><pre>{E(pr)}</pre></div></div></div>')
    H.append(f'<h2>받은 다음</h2><p>그림 {len(SAVES)}장을 모아서 한 번에 보내 주세요. 칸 나누기 · 아틀라스 붙이기 · 칸 번호 맞추기는 제가 해요. 칸 수가 틀리거나 원래 몬스터와 다른 종류가 그려지면 알려 드릴게요.</p></body></html>')
    htmlp = os.path.join(WORK, 'req_rift.html'); open(htmlp, 'w').write('\n'.join(H))
    js = f"""const {{ chromium }} = require('playwright');
(async () => {{ const b = await chromium.launch(); const p = await b.newPage(); await p.goto('file://{htmlp}'); await p.waitForTimeout(600);
await p.pdf({{ path: {json.dumps(os.path.abspath(OUT))}, format: 'A4', printBackground: true, margin: {{ top: '14mm', bottom: '14mm', left: '13mm', right: '13mm' }} }}); await b.close(); }})();"""
    jsp = os.path.join(WORK, 'pdf.js'); open(jsp, 'w').write(js)
    subprocess.run(['node', jsp], check=True, cwd=REPO); print('PDF', OUT)
