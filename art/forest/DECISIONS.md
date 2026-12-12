# 고블린 숲 배경 — frame spec
Deliverable: still (parallax layers exported for the user's canvas game)
Anchor: none

FRAME      1000×360: one room of the game at its dot scale (1500 logical px × 2/3); the game shows 640×360 of it at 2/3 scale, whole-px. Smallest thing that must read: a torch flame, 9×20 px. Camera side view, locked; the game scrolls it.
OPENING VIEW  the left 640 px, as the game opens a room.
INPUT      the user's own game: its layout (sky to y 181, broken stone wall 181–208, floor 208–313, HUD below), torch spacing (153 + 227 i), moonlit teal night, warm torches. Authority for everything visible. Dropped: its gradient-drawn glow.
PLANES     sky (unlit, 24–100 incl. moon) · far pines (haze heavy, 30–46) · mid pines (24–40) · play: wall + floor (26–89). Lightest: moon; darkest: mid pine trunks.
SHAPES     sky; moon; ~23 far pines; ~10 mid pines; wall with a broken top; floor; 5 torch posts; 5 flames. Pines are one recipe per plane, varied per instance.
FORMS      pines relief; wall relief with courses; floor plane pitch 62 to a horizon; posts cylinders; flames flat lights.
MATERIALS  pines: needle clumps from the scalloped edge; wall courses cell .04; floor tiles cell .06; posts wood.
LIGHT      key moonlight from the upper right (azimuth 60, elevation 40), cool, .7; fill .34 / .48; haze teal #2c5c54; 5 warm torch lamps, radius .32, on the wall and floor.
MOTION     none: still (the game animates the flame and its flicker).
PALETTE    planned ramps (8, 40 colours) + lamp mixes from the page; accent: the torches.
FORMAT     PNG layers: far (sky+far pines), mid (mid pines, sky keyed out), play (wall+floor+torches, sky keyed out). BANNED: copying any existing game's art. No near (fore) plane: the play area must stay clear for the fight, the HUD frames the bottom.
QA         wall, floor, midtrees; torch pools without rings.
