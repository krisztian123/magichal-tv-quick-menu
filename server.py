import json, os, re, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError

BASE=os.environ.get('HA_API_BASE','http://supervisor/core/api').rstrip('/')
TOKEN=os.environ.get('SUPERVISOR_TOKEN','')
FILE=Path(os.environ.get('MENU_CONFIG','/data/menu.json'))
ENTITY='sensor.magichal_tv_menu'
DOMAINS=set('light switch fan sensor binary_sensor climate scene script cover input_boolean button input_button camera'.split())
LOCK=threading.RLock()
PAGE=Path(__file__).with_name('index.html').read_bytes()

def api(path, payload=None):
    body=None if payload is None else json.dumps(payload).encode()
    req=Request(BASE+path,data=body,headers={'Authorization':'Bearer '+TOKEN,'Content-Type':'application/json'})
    with urlopen(req,timeout=10) as r: return json.load(r)

def clean(rows):
    if not isinstance(rows,list) or len(rows)>120: raise ValueError('Legfeljebb 120 csempe adható meg.')
    result=[]; seen=set()
    for row in rows:
        if not isinstance(row,dict): raise ValueError('Hibás csempe.')
        eid=row.get('id'); name=row.get('name','')
        if not isinstance(eid,str) or len(eid)>255 or not re.fullmatch(r'[a-z0-9_]+\.[a-z0-9_]+',eid) or eid.split('.')[0] not in DOMAINS or eid==ENTITY or eid in seen: raise ValueError('Hibás vagy ismételt entitás.')
        if not isinstance(name,str) or len(name)>80: raise ValueError('Hibás név (max. 80 karakter).')
        span=row.get('span',2 if eid.startswith('camera.') else 1)
        color=row.get('color','')
        if type(span) is not int or span not in (1,2): raise ValueError('Hibás csempeméret.')
        if not isinstance(color,str) or (color and not re.fullmatch(r'#[0-9a-fA-F]{6}',color)): raise ValueError('Hibás csempeszín.')
        seen.add(eid); result.append({'id':eid,'name':name.strip(),'span':span,'color':color})
    return result

def settings(raw):
    if not isinstance(raw,dict): raise ValueError('Hibás panelbeállítás.')
    width=raw.get('width',25); opacity=raw.get('opacity',92); background=raw.get('background','#172630')
    if type(width) is not int or not 15<=width<=40: raise ValueError('Panel szélesség: 15–40%.')
    if type(opacity) is not int or not 50<=opacity<=100: raise ValueError('Átlátszatlanság: 50–100%.')
    if not isinstance(background,str) or not re.fullmatch(r'#[0-9a-fA-F]{6}',background): raise ValueError('Hibás háttérszín.')
    return {'width':width,'opacity':opacity,'background':background}

def load():
    if not FILE.exists(): return None
    d=json.loads(FILE.read_text()); return {'tiles':clean(d['tiles']),'panel':settings(d.get('panel',{}))}

def store(config):
    FILE.parent.mkdir(parents=True,exist_ok=True)
    tmp=FILE.with_suffix('.tmp'); tmp.write_text(json.dumps(config,ensure_ascii=False)); os.replace(tmp,FILE)

def publish(config):
    attrs={'friendly_name':'Magichal TV Menu','icon':'mdi:television-dashboard','tiles':config['tiles'],'panel':config['panel'],'schema_version':2}
    return api('/states/'+ENTITY,{'state':str(len(config['tiles'])),'attributes':attrs})

def sync():
    while True:
        try:
            with LOCK:
                rows=load()
                if rows is not None:
                    try: current=api('/states/'+ENTITY)
                    except HTTPError as e:
                        if e.code!=404: raise
                        current={}
                    if any(current.get('attributes',{}).get(k)!=rows[k] for k in ('tiles','panel')): publish(rows)
        except Exception as e: print('HA szinkron:',type(e).__name__,str(e),flush=True)
        time.sleep(20)

class Handler(BaseHTTPRequestHandler):
    def respond(self,code,body,ctype='application/json; charset=utf-8'):
        data=body if isinstance(body,bytes) else json.dumps(body,ensure_ascii=False).encode()
        self.send_response(code); self.send_header('Content-Type',ctype); self.send_header('Content-Length',str(len(data))); self.send_header('Cache-Control','no-store'); self.send_header('X-Content-Type-Options','nosniff'); self.end_headers(); self.wfile.write(data)
    def allowed(self):
        # Ingress proxy source; local test mode deliberately requires an explicit env flag.
        if self.client_address[0]=='172.30.32.2' or (os.getenv('MENU_TEST')=='1' and self.client_address[0]=='127.0.0.1'): return True
        self.respond(403,{'error':'Csak Home Assistant Ingress felől érhető el.'}); return False
    def do_GET(self):
        if not self.allowed(): return
        path=self.path.split('?')[0]
        if path in ('/','/index.html'): self.respond(200,PAGE,'text/html; charset=utf-8'); return
        if path!='/api/menu': self.respond(404,{'error':'Nem található.'}); return
        try:
            with LOCK: rows=load()
            states=api('/states'); items=[]
            for s in states:
                eid=s['entity_id']; attrs=s.get('attributes',{})
                if eid!=ENTITY and eid.split('.')[0] in DOMAINS: items.append({'id':eid,'name':attrs.get('friendly_name') or eid,'state':s.get('state','')})
            labels=[]
            try:
                # /template returns plain text on some Core versions; JSON array is valid JSON.
                labels=api('/template',{'template':"{{ label_entities('TV Quick Menu') | to_json }}"})
                if not isinstance(labels,list): labels=[]
            except Exception: pass
            self.respond(200,{'tiles':rows['tiles'] if rows is not None else [],'panel':rows['panel'] if rows is not None else settings({}),'configured':rows is not None,'entities':sorted(items,key=lambda s:s['name'].casefold()),'label_ids':labels})
        except Exception as e: self.respond(502,{'error':'HA lekérdezési hiba: '+str(e)})
    def do_POST(self):
        if not self.allowed(): return
        if self.path!='/api/menu': self.respond(404,{'error':'Nem található.'}); return
        if self.headers.get('X-Magichal-Editor')!='1' or self.headers.get('Content-Type','').split(';')[0]!='application/json': self.respond(403,{'error':'Érvénytelen kérés.'}); return
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<=100000: raise ValueError('Hibás méret.')
            raw=json.loads(self.rfile.read(n)); rows={'tiles':clean(raw['tiles']),'panel':settings(raw.get('panel',{}))}
        except (ValueError,KeyError,TypeError) as e: self.respond(400,{'error':str(e)}); return
        try:
            with LOCK:
                store(rows)
                try: publish(rows)
                except Exception as e:
                    self.respond(200,{'saved':True,'synced':False,'warning':'Mentve, a HA szinkron később újrapróbálkozik: '+str(e)}); return
            self.respond(200,{'saved':True,'synced':True})
        except Exception as e: self.respond(500,{'error':str(e)})

if __name__=='__main__':
    if not TOKEN: raise SystemExit('SUPERVISOR_TOKEN hiányzik.')
    threading.Thread(target=sync,daemon=True).start()
    print('Magichal TV Menu – Ingress 8099',flush=True)
    ThreadingHTTPServer(('0.0.0.0',8099),Handler).serve_forever()
