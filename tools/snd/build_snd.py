#!/usr/bin/env python3
"""소리 다듬기 · 싣기: python3 tools/snd/build_snd.py
art/snd/raw/*.mp3 → ffmpeg(앞뒤 무음 −45dB 자르기, 끝 30ms 페이드, 평균 −18dB · 봉우리 −1dB 이하로 맞추기, 모노 44.1kHz 64kbps)
→ js/snd_data.js (const SND_DATA = {키: base64}; const SND_VOL = {키: 크기};)  file://에서도 돌게 base64로 담아요."""
import base64, json, os, re, subprocess, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RAW = os.path.join(ROOT, 'art', 'snd', 'raw')
CFG = json.load(open(os.path.join(ROOT, 'tools', 'snd', 'sounds.json'), encoding='utf-8'))
TARGET = -18.0   # 평균 크기 (dB)
TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.005,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,afade=t=in:d=0.03,areverse'

def level(path):   # (봉우리, 평균) dB
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True)
    g = lambda k: float(re.search(k + r': (-?[\d.]+) dB', r.stderr).group(1))
    return g('max_volume'), g('mean_volume')

def proc(src):
    with tempfile.TemporaryDirectory() as td:
        a = os.path.join(td, 'a.wav'); b = os.path.join(td, 'b.mp3')
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', src, '-af', TRIM, '-ac', '1', '-ar', '44100', a], check=True)
        mx, mean = level(a)
        g = min(-1.0 - mx, TARGET - mean)   # 평균을 TARGET에 맞추되 봉우리는 −1dB를 넘지 않게
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', a, '-af', f'volume={g:.2f}dB', '-ac', '1', '-ar', '44100', '-b:a', '64k', b], check=True)
        return open(b, 'rb').read()

def vols():
    v = {k: s['vol'] for k, s in CFG['sfx'].items() if 'vol' in s}
    for ch, c in CFG.get('voice', {}).items():
        if 'vol' in c: v['v_' + ch] = c['vol']
    return v

if __name__ == '__main__':
    data = {}
    for f in sorted(os.listdir(RAW)):
        if f.endswith('.mp3'): data[f[:-4]] = base64.b64encode(proc(os.path.join(RAW, f))).decode()
    out = os.path.join(ROOT, 'js', 'snd_data.js')
    with open(out, 'w', encoding='utf-8') as fp:
        fp.write('// 효과음 · 기합 표본 (만든 곳: tools/snd/build_snd.py, 소리: ElevenLabs · Typecast 무료 플랜 — 비상업용)\n')
        fp.write('const SND_DATA = ' + json.dumps(data, separators=(',', ':')) + ';\n')
        fp.write('const SND_VOL = ' + json.dumps(vols(), separators=(',', ':')) + ';\n')
    print('키', len(data), '크기', os.path.getsize(out))
