# 10단계 스킬 뽑기 새 스킬 18개 그림 요청서 (PDF)
# 쓰는 법: python3 tools/art/req103.py <저장소> <출력 pdf>
import sys, os, json, html, subprocess
REPO, OUT = sys.argv[1], sys.argv[2]
E = html.escape
WORK = '/tmp/req103'; os.makedirs(WORK, exist_ok=True)

STYLE_END = ("Strict pixel art: hard square pixels, no anti-aliasing, no blur, no gradients, limited palette.\n"
             "Solid flat magenta background (#FF00FF). No text, no numbers, no labels, no grid lines, no ground shadow.")
NOFX = ("Draw the character and the weapon only: no slash trails, no energy, no aura, no arrows in flight, no smoke clouds,\n"
        "no poison, no summoned creatures, no afterimages, no dust, no motion blur, no effects (the game adds the effects).")

def hero_prompt(title, n, frames, extra=''):
    return ("Use the attached sprite sheet as the exact character design\n"
            "(same face, hair, outfit, colors, proportions, weapon and pixel size).\n"
            "Do not change the outfit: keep exactly the same clothes, colors and accessories as the attached sheet.\n"
            f"Create ONE new animation row for this character: \"{title}\".\n"
            f"Exactly {n} frames in a single horizontal row, read left to right,\n"
            "evenly spaced with clear empty gaps between frames, all frames at the same scale as the attached sheet,\n"
            "always facing right, feet on the same ground line.\n"
            f"Frames: {frames}\n" + (extra + '\n' if extra else '') + NOFX + '\n' + STYLE_END)

RAR = ['일반', '희귀', '영웅', '전설']
CH = {'aren': ('아렌', '검사'), 'mujin': ('무진', '도객'), 'serin': ('세린', '궁수')}
# (캐릭터, id, 이름, 등급, 설명, 핵심 칸 설명, 칸 수, 영어 제목, 칸 설명, 덧붙임)
SK = [
 ('aren', 'n_swords', '검 소환진', 3, '칼을 하늘로 들어 떠다니는 검들을 불러내요.', '4칸째 = 칼을 하늘로 높이 든 순간 (검이 소환됨)', 7, 'Sword Summoning',
  "1 ready stance with the sword held low, 2 bring the sword up in front of the face with both hands, 3 lift the sword higher with the blade pointing up, "
  "4 sword thrust straight up to the sky at full arm extension, chin raised (the summoning pose), 5 hold the raised pose, 6 lower the sword to the chest, 7 return to the ready stance."),
 ('aren', 'n_ward', '검의 결계', 2, '칼을 땅에 꽂아 몸 주위에 도는 칼날 결계를 펼쳐요.', '3칸째 = 칼을 땅에 꽂는 순간', 9, 'Blade Ward',
  "1 ready stance, 2 raise the sword high with the point down, 3 drive the sword point down into the ground in front of the feet (the planting pose), "
  "4 kneel on one knee with both hands on the hilt of the planted sword, 5 head bowed in focus, 6 same pose with a slight breathing change, "
  "7 rise up while pulling the sword out of the ground, 8 swing the sword back to the side, 9 return to the ready stance."),
 ('aren', 'n_guard', '반격 자세', 1, '칼을 가로로 막고 버티다가, 맞으면 되받아 베어요.', '1~5칸 = 막는 자세 (조금씩 숨 쉬듯) · 7칸째 = 되받아 베는 순간', 9, 'Counter Stance',
  "1 step into a firm guard with the sword held horizontally across the body, 2 hold the guard, 3 hold the guard with a slight breathing change, "
  "4 hold the guard leaning a little forward, 5 hold the guard, 6 push the blade forward as if knocking an attack aside, "
  "7 powerful diagonal counter slash with the sword fully extended forward (the hit pose), 8 follow-through with the blade down at the side, 9 return to the ready stance."),
 ('aren', 'n_lance', '파공 찌르기', 1, '칼을 창처럼 뒤로 당겨 힘을 모았다가, 앞으로 쭉 뛰어들며 찔러요.', '2~3칸 = 힘 모으기 (되풀이) · 4~6칸 = 앞으로 뛰어듦 · 6칸째 = 찌르는 순간', 8, 'Piercing Lunge',
  "1 ready stance, 2 pull the sword far back at hip height like a lance, point forward, knees bent, 3 same charging pose crouched a little lower (frames 2-3 loop while charging), "
  "4 explosive push off the back foot, 5 long lunge forward with the body low, 6 full-length straight thrust with the sword and arm fully extended forward (the hit pose), "
  "7 recover from the lunge, 8 return to the ready stance."),
 ('aren', 'n_dive', '낙하 찌르기', 0, '높이 뛰어올랐다가 칼끝을 아래로 꽂으며 내려와요.', '1~5칸 = 공중 (점프) · 6칸째 = 땅에 꽂는 순간', 8, 'Diving Stab',
  "1 crouch to jump, 2 jump upward with knees tucked, 3 at the top of the jump flip the sword to point straight down with both hands, "
  "4 start falling with the sword pointing down below the feet, 5 falling fast with the body straight above the downward sword, "
  "6 land in a deep crouch stabbing the sword point into the ground (the hit pose), 7 pull the sword out of the ground, 8 return to the ready stance.",
  "Frames 2-5 are in the air: draw them higher above the same ground line."),
 ('aren', 'n_thrust', '연속 찌르기', 0, '빠르게 여러 번 찌르고 마지막에 크게 찔러요.', '3~6칸 = 빠른 찌르기 (게임이 되풀이해요) · 7칸째 = 마지막 큰 찌르기', 8, 'Rapid Thrusts',
  "1 ready stance with the sword forward, 2 pull the sword back to the chest, 3 quick straight thrust at chest height, 4 pull back slightly, "
  "5 quick straight thrust at a slightly lower height, 6 pull back slightly, 7 final big thrust with the whole body leaning forward and the arm fully extended, 8 return to the ready stance."),
 ('mujin', 'n_clone', '그림자 분신', 3, '손으로 인을 맺어 나를 따라 하는 그림자 분신을 불러요.', '4칸째 = 기운이 터지는 순간 (팔을 활짝)', 6, 'Shadow Clone',
  "1 calm stance with the sword sheathed, 2 bring both hands together in front of the chest in a hand seal, 3 tighten the hand seal with the head bowed, "
  "4 throw both arms open wide to the sides (the release pose), 5 settle back with a hand on the hilt, 6 return to the calm stance."),
 ('mujin', 'n_gale', '질풍 연참', 2, '바람처럼 앞으로 달려 나가며 여러 번 베어요.', '2~5칸 = 달리며 베기 · 5칸째 = 가장 큰 베기', 8, 'Gale Slashes',
  "1 low iaido stance with the hand on the hilt, 2 dash forward drawing the sword in a low slash, 3 rising diagonal slash while still dashing, "
  "4 spinning horizontal slash, 5 big descending slash with the blade fully extended forward (the strongest hit), 6 follow-through low, "
  "7 bring the blade back toward the scabbard, 8 calm standing pose with the hand resting on the hilt."),
 ('mujin', 'n_smoke', '연막', 1, '발밑에 연막탄을 던지고 뒤로 훌쩍 물러나요.', '1칸째 = 발밑에 던짐 · 2~4칸 = 뒤로 물러남', 5, 'Smoke Escape',
  "1 throw a small round smoke ball down at the feet with one hand, 2 spring backward off the front foot, 3 backward hop in the air with the body still facing right, "
  "4 land low on the back foot, 5 stand up in the calm stance.",
  "The character still faces right while moving backward. After frame 1 the ball is gone (no ball, no smoke)."),
 ('mujin', 'n_btrap', '칼날 덫', 1, '앞쪽 땅에 칼날 덫을 놓아요. 밟은 적은 묶여요.', '3칸째 = 덫을 땅에 놓는 순간 (몸을 낮춤)', 5, 'Blade Trap',
  "1 calm stance, 2 crouch and reach forward with a small folded metal trap in the right hand, "
  "3 low crouch with the arm fully stretched forward placing the trap on the ground (the placing pose), 4 pull the empty hand back while rising, 5 return to the calm stance.",
  "The trap stays only in the hand in frames 2-3 and is gone from frame 4 (the game draws the trap on the ground)."),
 ('mujin', 'n_star', '표창 던지기', 0, '표창을 옆으로 날려 던져요.', '3칸째 = 표창을 놓는 순간', 5, 'Throwing Star',
  "1 calm stance, 2 pull the right hand back across the body holding a small four-pointed throwing star, "
  "3 snap the arm forward flat and level, hand open, the star just released (the throw pose), 4 follow-through with the arm across, 5 return to the calm stance.",
  "The star is only in the hand in frame 2; from frame 3 the hand is empty (the game draws the flying star)."),
 ('mujin', 'n_trip', '발 걸기', 0, '몸을 낮춰 적의 발목을 쓸어 넘어뜨려요.', '4칸째 = 발로 쓸어 차는 순간', 6, 'Leg Sweep',
  "1 calm stance, 2 drop low onto the back leg, 3 start a low spinning sweep with the front leg, "
  "4 front leg fully extended forward sweeping just above the ground, body very low with one hand on the ground (the hit pose), 5 come back up, 6 return to the calm stance."),
 ('serin', 'n_hawk', '매 정령', 3, '휘파람으로 매 정령을 불러 적에게 날려 보내요.', '5칸째 = 팔을 앞으로 뻗어 매를 날리는 순간', 7, 'Hawk Spirit',
  "1 ready stance with the bow in the left hand, 2 raise the right hand to the lips as if whistling, 3 lift the right arm high with a bent elbow like a perch, "
  "4 pull the raised arm back, 5 sweep the right arm forward and open the hand toward the front (the release pose), 6 lower the arm, 7 return to the ready stance.",
  "No bird: the game draws the hawk."),
 ('serin', 'n_whirl', '회오리 화살', 2, '활을 돌려 잡고 회오리를 두른 화살을 쏘아요.', '3칸째 = 화살이 나가는 순간', 5, 'Whirlwind Arrow',
  "1 ready stance, 2 draw the bow fully with the bow tilted forward at a slant, body twisted, 3 release with the string hand flung back and the bow arm straight (the release pose), "
  "4 follow-through, 5 return to the ready stance."),
 ('serin', 'n_rope', '밧줄 화살', 1, '밧줄 달린 화살을 쏘고, 맞으면 줄을 당겨 적을 끌어와요.', '3칸째 = 화살이 나가는 순간 · 4~5칸 = 두 손으로 줄을 당김', 5, 'Rope Arrow',
  "1 ready stance, 2 draw the bow fully, 3 release the arrow (the release pose), 4 grab an invisible rope with both hands and lean back pulling hard, "
  "5 pull with the arms close to the chest, leaning back further.",
  "Do not draw the rope (the game draws it)."),
 ('serin', 'n_bomb', '폭발 덫', 1, '발밑에 폭탄 덫을 놓고 뒤로 재주넘어 물러나요.', '1칸째 = 덫을 놓음 · 2~6칸 = 뒤로 재주넘기 · 6칸째 = 내려앉음', 8, 'Bomb Trap Flip',
  "1 kneel and place a small round bomb on the ground in front of the feet, 2 spring up and backward, 3 backflip in the air with the body upside down, "
  "4 finish the backflip with the legs coming under the body, 5 drop toward the ground, 6 land in a low crouch with one hand on the ground, 7 stand up, 8 return to the ready stance.",
  "The character still faces right while moving backward. The bomb appears only in frame 1, in the hand (the game draws the bomb on the ground)."),
 ('serin', 'n_venom', '독 화살', 0, '화살촉에 독을 바르고 쏘아요. 맞은 적은 독에 걸려요.', '2~3칸 = 독 바르기 · 5칸째 = 화살이 나가는 순간', 7, 'Venom Arrow',
  "1 ready stance, 2 hold an arrow and a tiny glass vial in front of the chest, 3 dip the arrowhead into the vial, 4 nock and draw the bow fully, "
  "5 release the arrow (the release pose), 6 follow-through, 7 return to the ready stance."),
 ('serin', 'n_pierce', '관통 화살', 0, '힘껏 당겨 적을 꿰뚫는 화살을 쏘아요.', '3칸째 = 화살이 나가는 순간', 5, 'Piercing Shot',
  "1 ready stance, 2 deep stance with the bow drawn to the maximum, string at the cheek, 3 release with a strong recoil, string hand flung far back (the release pose), "
  "4 follow-through, 5 return to the ready stance."),
]

FX_HEAD = "Pixel art visual effect sprite strip for a 2D side-scrolling beat 'em up action RPG:\n"
FX_END = ("Strict pixel art: hard square pixels, no anti-aliasing, no blur, no gradients, about 6 colors.\n"
          "Solid flat magenta background (#FF00FF). No text, no numbers, no labels, no grid lines.")
def fx(desc, n): return (FX_HEAD + desc + f"\nExactly {n} frames in a single horizontal row, evenly spaced with clear gaps, the effect only, no character.\n" + FX_END)
FXS = [
 ('떠다니는 검', 4, '검 소환진 — 내 옆에 떠 있다가 적에게 날아가는 검', 'fx_sk_sword.png',
  fx("a glowing spectral sword floating in the air pointing right, pale cyan blade with a light outline, gently bobbing up and down, a 4-frame hover loop.", 4)),
 ('칼날 결계', 4, '검의 결계 — 내 몸 주위를 도는 작은 칼날들 (위에서 비스듬히 본 고리)', 'fx_sk_blades.png',
  fx("a flat ring of six small silver blades orbiting around an empty center, seen from a low side angle as a wide ellipse (about 3 times wider than tall), "
     "the blades rotate a little each frame, a 4-frame loop.", 4)),
 ('그림자 분신 연기', 3, '그림자 분신 — 분신이 나타나고 사라질 때 피어오르는 보랏빛 연기', 'fx_sk_shadow.png',
  fx("a burst of purple shadow smoke puffing up from the ground and fading, about as tall as a person, frame 1 small, frame 2 big, frame 3 thin wisps.", 3)),
 ('연막', 4, '연막 — 바닥에 깔리는 회색 연기 구름', 'fx_sk_smoke.png',
  fx("a wide low cloud of thick grey smoke sitting on the ground, about 3 times wider than tall, soft rounded puffs that churn slightly each frame, a 4-frame loop.", 4)),
 ('독 거품', 4, '독 화살 — 독에 걸린 적 머리 위의 초록 거품', 'fx_sk_poison.png',
  fx("small toxic green bubbles rising and popping with a tiny dark purple drip, a compact effect about the size of a head, a 4-frame loop.", 4)),
 ('표창', 2, '표창 던지기 — 빙글빙글 날아가는 표창', 'fx_sk_star.png',
  fx("a small four-pointed steel throwing star spinning, seen flat, frame 1 points straight, frame 2 rotated 45 degrees.", 2)),
 ('칼날 덫 · 폭탄 덫', 4, '칼날 덫 · 폭발 덫 — 땅에 놓인 덫 (1~2칸 칼날 덫: 열림 · 닫힘 / 3~4칸 폭탄: 보통 · 깜빡임)', 'fx_sk_traps.png',
  fx("small ground traps seen from the side, sitting on the ground: frame 1 an open steel jaw trap with jagged blades, frame 2 the same trap snapped shut, "
     "frame 3 a small round black bomb with a short fuse, frame 4 the same bomb with the fuse spark glowing red.", 4)),
 ('매 정령', 4, '매 정령 — 내 위를 날다가 적을 쪼는 빛나는 매', 'fx_sk_hawk.png',
  fx("a glowing golden spirit hawk flying to the right, wings flapping, warm yellow with a light outline, a 4-frame wing flap loop.", 4)),
]

def img(p): return 'file://' + p
def thumb(cname):
    from PIL import Image
    src = os.path.join(REPO, 'art/ref', f'참고_{cname}_시트.png'); dst = os.path.join(WORK, f'ref_{cname}.png')
    im = Image.open(src).convert('RGB'); im.thumbnail((900, 360)); im.save(dst); return dst

H = ['''<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><style>
@page{size:A4;margin:14mm 13mm}
body{font-family:"Noto Sans CJK KR","Noto Sans KR",sans-serif;font-size:10.5pt;color:#1d232a;line-height:1.5;margin:0}
.hero{background:#14203a;color:#eef3ff;border-radius:10px;padding:16px 20px;margin-bottom:14px}
.hero small{color:#a9bde8}.hero h1{margin:4px 0 6px;font-size:21pt}.hero p{margin:0 0 10px;color:#d4def4}
.pills{display:flex;gap:8px;flex-wrap:wrap}.pill{background:#24345a;border-radius:6px;padding:6px 10px;font-size:9.5pt}.pill b{font-size:14pt;margin-right:4px;color:#ffd27a}
h2{font-size:13pt;border-left:5px solid #3a6ee0;padding-left:8px;margin:16px 0 8px;break-after:avoid}
ol{margin:4px 0 8px;padding-left:20px}li{margin:2px 0}
.box{background:#eef4ff;border:1px solid #b9cdf3;border-radius:6px;padding:8px 12px;margin:6px 0;font-size:9.5pt}
code{background:#eceff4;border-radius:3px;padding:0 4px;font-size:8.8pt}
table{width:100%;border-collapse:collapse;font-size:9pt}th{background:#eef1f6;text-align:left}th,td{border-bottom:1px solid #dde3ec;padding:4px 6px;vertical-align:top}
td:last-child{font-family:monospace;font-size:8.5pt;word-break:break-all}
.fig{text-align:center;font-size:8.5pt;color:#55607a;margin:6px 0}.fig img{max-width:100%;max-height:190px;border-radius:6px;border:1px solid #cdd5e3}
.card{border:1px solid #d6deea;border-radius:8px;margin:10px 0;break-inside:avoid;overflow:hidden}
.ch{background:#f3f6fb;padding:6px 10px;font-size:10pt}.ch b{font-size:11.5pt}
.tag{color:#fff;border-radius:4px;padding:1px 7px;font-size:8.5pt;margin-right:6px}
.r0{background:#7d8796}.r1{background:#2f7fd0}.r2{background:#8a3fd0}.r3{background:#d08a1a}
.note{color:#4a5468;font-size:9pt}.cb{padding:8px 10px}.meta{font-size:9pt;margin-bottom:4px}.key{font-size:9pt;color:#b4361b;margin-bottom:4px}
pre{white-space:pre-wrap;background:#f5f7fa;border:1px solid #e0e5ee;border-radius:5px;padding:8px;font-size:7.9pt;line-height:1.42;margin:0}
.pb{break-before:page}
</style></head><body>''']
cnt = {c: sum(1 for s in SK if s[0] == c) for c in CH}
H.append(f'''<div class="hero"><small>던전 브레이커 · 10단계 스킬 뽑기 그림 요청서 · 2026-12-16</small><h1>새 스킬 18개 동작 · 효과</h1>
<p>스킬 뽑기로 얻는 새 스킬 18개는 지금 비슷한 기존 동작 그림을 빌려 쓰고 있어요. 이 그림들을 받으면 스킬마다 제 모습으로 바꿔요. 프롬프트는 영어 그대로 Gemini에 붙여 넣으면 돼요.</p>
<div class="pills"><span class="pill"><b>{cnt["aren"]}</b>아렌 동작</span><span class="pill"><b>{cnt["mujin"]}</b>무진 동작</span><span class="pill"><b>{cnt["serin"]}</b>세린 동작</span><span class="pill"><b>{len(FXS)}</b>효과</span><span class="pill"><b>{len(SK)+len(FXS)}</b>장 합계</span></div></div>
<h2>뽑는 방법</h2><ol>
<li><b>동작 한 줄 = 그림 한 장.</b> 캐릭터 하나에 새 채팅 하나를 열고, 그 캐릭터의 참고 시트를 첨부해요: <code>art/ref/참고_아렌_시트.png</code> · <code>참고_무진_시트.png</code> · <code>참고_세린_시트.png</code>.</li>
<li>카드의 프롬프트를 통째로 붙여 넣고, 카드에 적힌 <b>저장 이름</b>으로 저장해 주세요. 같은 채팅에서 다음 카드를 이어서 뽑아도 돼요.</li>
<li>칸 수가 틀리면 끝에 <code>Exactly N frames, no more, no less.</code> 를 붙여서 다시 뽑아요. 옷이 달라지면 <code>Keep the exact same outfit as the attached sheet.</code> 를 붙여요.</li>
<li><b>한꺼번에 다 안 해도 돼요.</b> 카드는 등급 높은 순(전설 → 일반)이에요. 위에서부터 마음에 드는 것만 뽑아도, 받은 것부터 바꿔 넣어요. 안 받은 스킬은 지금처럼 빌린 그림을 계속 써요.</li></ol>
<div class="box"><b>지켜 주면 좋은 것:</b> 동작 줄은 한 줄로 · 칸끼리 겹치지 않게 · 오른쪽을 볼 것 (뒤로 물러나는 동작도 얼굴은 오른쪽) · 배경은 꼭 자홍색(#FF00FF) · 검기, 연기, 독, 날아가는 화살 · 표창, 매, 밧줄, 덫은 동작 그림에 그리지 않아요. 그건 뒤쪽 <b>효과</b> 그림으로 따로 받아요.</div>
<div class="box"><b>저작권:</b> 모두 우리 게임만의 캐릭터예요. 다른 게임의 캐릭터 · 이름 · 그림을 참고 이미지로 넣지 말아 주세요. 첨부하는 참고 시트는 모두 우리가 전에 뽑은 그림이에요.</div>
<h2>목록</h2><table><tr><th>캐릭터</th><th>등급</th><th>스킬</th><th>칸수</th><th>저장 이름</th></tr>''')
for c, sid, nm, r, *_ in SK:
    n = [s for s in SK if s[1] == sid][0][6]
    H.append(f'<tr><td>{CH[c][0]} {CH[c][1]}</td><td>{RAR[r]}</td><td><b>{E(nm)}</b></td><td>{n}칸</td><td>hero_{c}_{sid}.png</td></tr>')
for nm, n, use, save, _ in FXS:
    H.append(f'<tr><td>효과</td><td></td><td><b>{E(nm)}</b></td><td>{n}칸</td><td>{save}</td></tr>')
H.append('</table>')
for c in CH:
    cn, cj = CH[c]
    H.append(f'<h2 class="pb">{cn} · {cj}</h2><div class="fig"><img src="{img(thumb(cn))}"><br>첨부할 참고 시트: <code>참고_{cn}_시트.png</code></div>')
    for cc, sid, nm, r, desc, key, n, title, frames, *ex in SK:
        if cc != c: continue
        pr = hero_prompt(title, n, frames, ex[0] if ex else '')
        H.append(f'''<div class="card"><div class="ch"><span class="tag r{r}">{RAR[r]}</span><b>{E(nm)} · {n}칸</b> <span class="note">{E(desc)}</span></div>
<div class="cb"><div class="meta">첨부: <code>참고_{cn}_시트.png</code> · 저장 이름 <code>hero_{c}_{sid}.png</code></div><div class="key">{E(key)}</div><pre>{E(pr)}</pre></div></div>''')
H.append('<h2 class="pb">효과</h2><p>효과는 아무 채팅에서나 뽑아도 돼요. 첨부도 필요 없어요. 지금은 게임이 단순한 도형으로 그리고 있어서, 받으면 바로 바꿔 넣어요.</p>')
for nm, n, use, save, pr in FXS:
    H.append(f'<div class="card"><div class="ch"><span class="tag r1">효과</span><b>{E(nm)} · {n}칸</b> <span class="note">{E(use)}</span></div><div class="cb"><div class="meta">저장 이름 <code>{save}</code></div><pre>{E(pr)}</pre></div></div>')
H.append(f'<h2>받은 다음</h2><p>받은 그림을 모아서 보내 주세요 (몇 장이든 괜찮아요). 칸 나누기 · 아틀라스 붙이기 · 칸 번호 맞추기는 제가 해요. 칸 수가 틀리거나 다른 캐릭터가 그려지면 알려 드릴게요.</p></body></html>')
htmlp = os.path.join(WORK, 'req103.html'); open(htmlp, 'w').write('\n'.join(H))
js = f"""const {{ chromium }} = require('playwright');
(async () => {{ const b = await chromium.launch(); const p = await b.newPage(); await p.goto('file://{htmlp}'); await p.waitForTimeout(500);
await p.pdf({{ path: {json.dumps(OUT)}, format: 'A4', printBackground: true, margin: {{ top: '14mm', bottom: '14mm', left: '13mm', right: '13mm' }} }}); await b.close(); }})();"""
jsp = os.path.join(WORK, 'pdf.js'); open(jsp, 'w').write(js)
subprocess.run(['node', jsp], check=True); print('PDF', OUT)
