import sys, json, os
import ebuild as eb
G = '/tmp/claude-0/s/181791531106/scratchpad/gem9/'
NORM = eb.NORM
eb.EN.update({
 'frostgob': (G + 'frostgob.png', NORM, 50), 'icethrower': (G + 'icethrower.png', NORM, 50),
 'icemage': (G + 'icemage.png', NORM, 62), 'yeti': (G + 'yeti.png', NORM, 84),
 'wolf': (G + 'wolf.png', (['idle', 'walk', 'charge', 'hurt'], [4, 6, 6, 6]), 44),
 'icelord': (G + 'icelord.png', (['idle', 'walk', 'attack', 'slam', 'pound', 'roar', 'hurt'], [4, 6, 6, 6, 6, 4, 6]), 120),
 'dummy': (G + 'dummy.png', (['idle', 'hurt'], [4, 6]), 66),
})
_pack = eb.pack
def pack(name, anims):
    if name == 'icelord': eb_name = name
    return _pack(name, anims)
allm = json.load(open(eb.OUT + 'esheets.json'))
for name in sys.argv[1:]:
    if name == 'icelord':
        # 보스 크기 아틀라스
        orig = eb.pack.__code__
    an = eb.process(name); atl, meta = eb.pack(name, an); eb.lineup(name, atl, meta); allm[name] = meta
    print(name, {k: len(v) for k, v in meta.items()}, atl.shape)
json.dump(allm, open(eb.OUT + 'esheets.json', 'w'), separators=(',', ':'))
