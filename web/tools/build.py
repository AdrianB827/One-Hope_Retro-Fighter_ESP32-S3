import base64,sys
F1="/tmp/fonts2/fontsource-philosopher-5.3.0/package/files/philosopher-latin-%s-normal.woff2"
F2="/tmp/fonts2/fontsource-playfair-display-5.3.0/package/files/playfair-display-latin-%s.woff2"
fonts=[("Philosopher",400,"normal",F1%"400"),("Philosopher",700,"normal",F1%"700"),
("Playfair Display",700,"normal",F2%"700-normal"),("Playfair Display",700,"italic",F2%"700-italic"),("Playfair Display",900,"italic",F2%"900-italic"),
("Press Start 2P",400,"normal","/tmp/fonts/fontsource-press-start-2p-5.3.0/package/files/press-start-2p-latin-400-normal.woff2")]
css="/* Embedded fonts (SIL Open Font License): Playfair Display, Philosopher, Press Start 2P — offline-safe */\n"
for fam,w,st,p in fonts:
    css+='@font-face{font-family:"%s";font-weight:%d;font-style:%s;font-display:block;src:url(data:font/woff2;base64,%s) format("woff2")}\n'%(fam,w,st,base64.b64encode(open(p,'rb').read()).decode())
art="data:image/webp;base64,"+base64.b64encode(open('/home/claude/work/menu_bg.webp','rb').read()).decode()
battle="data:image/webp;base64,"+base64.b64encode(open('/home/claude/work/battle_bg.webp','rb').read()).decode()
px={k:"data:image/png;base64,"+base64.b64encode(open('/home/claude/work/pixel/%s.png'%f,'rb').read()).decode() for k,f in [('__FRAME_N__','frame-n'),('__FRAME_S__','frame-s'),('__FRAME_RS__','frame-rs'),('__FRAME_R__','frame-r'),('__FRAME_D__','frame-d'),('__GEM_SM__','gem-sm'),('__GEM_LG__','gem-lg')]}
s=open('template.html').read().replace('/*__FONTS__*/',css).replace('__MENU_ART__',art).replace('__BATTLE_ART__',battle)
for k,v in px.items(): s=s.replace(k,v)
import re
rules=open('/home/claude/one-hope_retro-fighter_esp32-s3/party/party-rules.js').read()
rules=re.sub(r'^export\s+', '', rules, flags=re.M)
assert '/*__PARTY_RULES__*/' in s
s=s.replace('/*__PARTY_RULES__*/', rules)
s=s.replace('/*__COMBAT__*/', open('/home/claude/one-hope_retro-fighter_esp32-s3/shared/combat.cjs').read())
for k,f in [('__JUNGLE_ART__','jungle'),('__NEON_ART__','neon')]: s=s.replace(k,"data:image/webp;base64,"+base64.b64encode(open('/home/claude/work/art/%s.webp'%f,'rb').read()).decode())
s=s.replace('__WESTERN_ART__',"data:image/webp;base64,"+base64.b64encode(open('/home/claude/work/art/western.webp','rb').read()).decode())
for k,f in [('__FRAME_BAMBOOHOT__','frame-bamboo-hot'),('__FRAME_BAMBOO__','frame-bamboo'),('__FRAME_WOODHOT__','frame-wood-hot'),('__FRAME_WOOD__','frame-wood'),('__FRAME_PAPER__','frame-paper')]: s=s.replace(k,"data:image/png;base64,"+base64.b64encode(open('/home/claude/work/art/%s.png'%f,'rb').read()).decode())
open(sys.argv[1],'w').write(s); print(len(s))
