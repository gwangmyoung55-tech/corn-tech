#!/usr/bin/env python3
"""소리 받기: python3 tools/snd/gen.py sfx|voice|cand [키 · 캐릭터...] [--force]
  sfx   ElevenLabs Sound Effects → art/snd/raw/<키>.mp3
  voice ElevenLabs 기합(eleven_v3, 한국어) → art/snd/raw/v_<캐릭터>_<줄>.mp3 (sounds.json voice.<캐릭터>.id 목소리)
  cand  후보 목소리(ElevenLabs 기본 목소리) 듣기용 → tools/snd/cand/<캐릭터>_<이름>_<줄>.mp3 (sk1 · awk1) + tools/snd/cand_data.js
없는 것만 받아요 (--force면 다시).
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

CAND = os.path.join(ROOT, 'tools', 'snd', 'cand')

def tts(vid, line, out):   # line = [글, v3 감정 태그] — Typecast는 무료 계정이 '이상 사용'으로 막혀서(12-18) ElevenLabs로 받아요
    post(f'https://api.elevenlabs.io/v1/text-to-speech/{vid}?output_format=mp3_44100_128',
         {'text': f'[{line[1]}] {line[0]}', 'model_id': 'eleven_v3', 'language_code': 'ko', 'voice_settings': {'stability': 0.5}}, out)

def voice(chars, force):
    for ch, c in CFG['voice'].items():
        if chars and ch not in chars: continue
        for k, line in c['lines'].items():
            out = os.path.join(RAW, f'v_{ch}_{k}.mp3')
            if os.path.exists(out) and not force: continue
            tts(c['id'], line, out); print('받음', ch, k, os.path.getsize(out))

def cand(chars, force):
    import base64
    os.makedirs(CAND, exist_ok=True)
    for ch, c in CFG['voice'].items():
        if chars and ch not in chars: continue
        for name, vid in c['cand']:
            for k in ('sk1', 'awk1'):
                out = os.path.join(CAND, f'{ch}_{name.replace(" ", "")}_{k}.mp3')
                if os.path.exists(out) and not force: continue
                tts(vid, c['lines'][k], out); print('받음', ch, name, k, os.path.getsize(out))
    data = {f[:-4]: base64.b64encode(open(os.path.join(CAND, f), 'rb').read()).decode() for f in sorted(os.listdir(CAND)) if f.endswith('.mp3')}
    with open(os.path.join(ROOT, 'tools', 'snd', 'cand_data.js'), 'w', encoding='utf-8') as fp:
        fp.write('// 목소리 후보 듣기용 (게임엔 안 넣어요) — 소리: ElevenLabs 무료 플랜, 비상업용\n')
        fp.write('const CAND_DATA = ' + json.dumps(data, separators=(',', ':')) + ';\n')
        info = {ch: {'name': c['name'], 'cand': [n for n, _ in c['cand']], 'lines': {k: v[0] for k, v in c['lines'].items()}} for ch, c in CFG['voice'].items()}
        fp.write('const CAND_INFO = ' + json.dumps(info, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('후보', len(data))

if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]; force = '--force' in sys.argv
    os.makedirs(RAW, exist_ok=True)
    if a and a[0] == 'sfx': sfx(a[1:], force)
    elif a and a[0] == 'voice': voice(a[1:], force)
    elif a and a[0] == 'cand': cand(a[1:], force)
    else: print(__doc__)
