import hashlib, json, pathlib
p=next(pathlib.Path('dist').glob('*.ipk'))
base='https://github.com/krisztian123/magichal-tv-quick-menu'
manifest={'id':'com.magichal.haoverlay','version':p.name.split('_')[1],'type':'web','title':'Magichal TV Quick Menu','appDescription':'Home Assistant quick controls for rooted LG TVs','description':'Compact Home Assistant overlay with browser-based configuration. First working hardware-tested configuration; rebuilt package pending clean-install check.','iconUri':'https://raw.githubusercontent.com/krisztian123/magichal-tv-quick-menu/main/tv-app/usr/palm/applications/com.magichal.haoverlay/icon.png','sourceUrl':base,'rootRequired':True,'ipkUrl':base+'/releases/download/v'+p.name.split('_')[1]+'/'+p.name,'ipkHash':{'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}}
(p.parent/'com.magichal.haoverlay.manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
