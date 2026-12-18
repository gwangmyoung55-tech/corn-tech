#!/usr/bin/env python3
"""소리 받기: python3 tools/snd/gen.py sfx [키...] [--force]
ElevenLabs Sound Effects로 art/snd/raw/<키>.mp3를 받아요 (없는 것만, --force면 다시).
API 키는 프록시가 넣어 줘요 (클라우드 세션). 크레딧을 아끼려고 한 번에 하나씩, 실패하면 멈춰요."""
import json, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RAW = os.path.join(ROOT, 'art', 'snd', 'raw')
CFG = json.load(open(os.path.join(ROOT, 'tools', 'snd', 'sounds.json'), encoding='utf-8'))

def post(url, body, out):
    r = subprocess.run(['curl', '-s', '-m', '180', '-X', 'POST', url, '-H', 'Content-Type: application/json',
                        '--data-binary', '@-', '-o', out, '-w', '%{http_code} %{content_type}'],
                       input=json.dumps(body).encode(), capture_output=True)
    code, ctype = (r.stdout.decode().split(' ') + [''])[:2]
    if code != '200' or 'audio' not in ctype:
        msg = open(out, 'rb').read()[:300] if os.path.exists(out) else b''
        if os.path.exists(out): os.remove(out)
        raise SystemExit(f'실패 {code} {ctype} {msg!r}')

def sfx(keys, force):
    for k, s in CFG['sfx'].items():
        if keys and k not in keys: continue
        out = os.path.join(RAW, k + '.mp3')
        if os.path.exists(out) and not force: continue
        post('https://api.elevenlabs.io/v1/sound-generation', {'text': s['p'], 'duration_seconds': s['d'], 'prompt_influence': 0.6}, out)
        print('받음', k, os.path.getsize(out))

if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]; force = '--force' in sys.argv
    os.makedirs(RAW, exist_ok=True)
    if a and a[0] == 'sfx': sfx(a[1:], force)
    else: print(__doc__)
