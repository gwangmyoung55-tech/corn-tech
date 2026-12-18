#!/usr/bin/env python3
"""듣기 페이지 묶기: python3 tools/snd/pack_listen.py <폴더>
tools/snd/listen.html(저장소 경로 ../../)을 <폴더>/index.html로 옮기고 쓰는 파일(소리 데이터 · 후보 · 컷인 · 글꼴)을 같이 복사해요 → 아티팩트로 올릴 때."""
import os, shutil, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
out = sys.argv[1]
for d in ('js', 'img', 'fonts'): os.makedirs(os.path.join(out, d), exist_ok=True)
html = open(os.path.join(ROOT, 'tools', 'snd', 'listen.html'), encoding='utf-8').read().replace('../../', '')
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(html)
for src, dst in [('js/snd_data.js', 'js/snd_data.js'), ('tools/snd/cand_data.js', 'cand_data.js'), ('fonts/Galmuri11.woff2', 'fonts/Galmuri11.woff2'), ('fonts/Galmuri11-Bold.woff2', 'fonts/Galmuri11-Bold.woff2')] + [(f'img/cut_{c}.png', f'img/cut_{c}.png') for c in ('aren', 'mujin', 'serin')]:
    shutil.copyfile(os.path.join(ROOT, src), os.path.join(out, dst))
print('묶음', out, sorted(os.listdir(out)))
