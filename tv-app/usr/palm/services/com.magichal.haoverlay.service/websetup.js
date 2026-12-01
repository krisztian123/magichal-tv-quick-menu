#!/usr/bin/env node
'use strict';
// Magichal HA Quick Menu v0.5.2 browser configurator, Node.js >= 8.12.
// Persistent authenticated setup server: never returns the saved token to the browser.
var http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), qs = require('querystring');
var host = process.env.HAQUICKMENU_BIND || '0.0.0.0';
var os = require('os');
var port = 8765;
var stateDir=process.env.HAQUICKMENU_STATE || path.join(os.homedir(),'.magichal-haoverlay');
try { fs.mkdirSync(stateDir,448); } catch(e) { if(e.code!=='EEXIST')throw e; }
var stat=fs.lstatSync(stateDir);
if(!stat.isDirectory() || stat.isSymbolicLink() || (process.getuid && stat.uid!==process.getuid()))throw Error('Invalid settings directory');
fs.chmodSync(stateDir,448);
var savedFile=path.join(stateDir,'config.js');
var passwordFile=path.join(stateDir,'password');
var authFile=path.join(stateDir,'auth.json');
var rounds=120000;
function derive(password,salt,iterations) { return crypto.pbkdf2Sync(password,Buffer.from(salt,'hex'),iterations,32,'sha256'); }
function savePassword(password, mustChange) {
  var salt=crypto.randomBytes(24).toString('hex');
  var record={version:1,salt:salt,iterations:rounds,hash:derive(password,salt,rounds).toString('hex'),mustChange:mustChange};
  var temp=authFile+'.'+crypto.randomBytes(8).toString('hex')+'.new';
  try { fs.writeFileSync(temp,JSON.stringify(record)+'\n',{mode:384,flag:'wx'}); fs.renameSync(temp,authFile); }
  catch(e) { try{fs.unlinkSync(temp);}catch(ignore){} throw e; }
  return record;
}
function readPassword() {
  var record;
  try { record=JSON.parse(fs.readFileSync(authFile,'utf8')); }
  catch(e) { if(e.code!=='ENOENT')throw e; }
  if(!record) {
    var old='';
    try { old=fs.readFileSync(passwordFile,'utf8').trim(); } catch(e) { if(e.code!=='ENOENT')throw e; }
    record=savePassword(old||'admin',!old||old==='admin');
  }
  if(record.version!==1||!/^([0-9a-f]{48})$/.test(record.salt)||!/^([0-9a-f]{64})$/.test(record.hash)||record.iterations!==rounds||typeof record.mustChange!=='boolean')throw Error('Érvénytelen auth.json.');
  // Migrate old plaintext only after the hash was written successfully.
  try{fs.unlinkSync(passwordFile);}catch(e){if(e.code!=='ENOENT')throw e;}
  return record;
}
var credentials=readPassword();
var csrf=crypto.randomBytes(24).toString('hex');
var failures=Object.create(null);

function esc(s) { return String(s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function oldConfig() {
  try { var m = /^window\.HA_CONFIG\s*=\s*(\{[\s\S]*\})\s*;?\s*$/.exec(fs.readFileSync(savedFile, 'utf8').trim()); if(m) return JSON.parse(m[1]); } catch(e) {}
  return {};
}
function reply(res, code, body, extra) {
  var headers = {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'", 'Connection':'close'};
  Object.keys(extra || {}).forEach(function(k){ headers[k] = extra[k]; });
  res.writeHead(code, headers); res.end(body);
}
function page(content) { return '<!doctype html><html lang="hu"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Magichal HA Quick Menu</title><style>body{margin:0;background:#111720;color:#eef3f8;font:16px Arial,sans-serif}main{max-width:480px;margin:6vh auto;padding:28px;background:#1d2734;border-radius:16px}h1{font-size:24px;margin-top:0}p{line-height:1.55;color:#b8c5d3}label{display:block;margin:20px 0 7px}input,select{box-sizing:border-box;width:100%;padding:12px;border:1px solid #53677d;border-radius:8px;background:#111720;color:white;font:inherit}button{margin-top:24px;width:100%;padding:13px;border:0;border-radius:8px;background:#30b7ee;color:#082338;font:bold 16px Arial;cursor:pointer}small{color:#aab8c7;line-height:1.5;display:block;margin-top:16px}a{color:#6ed1ff}@media(max-width:550px){main{margin:12px;padding:20px}}</style><main><h1>Magichal HA Quick Menu</h1>'+content+'</main></html>'; }
function auth(req) {
  var m=/^Basic (\S+)$/i.exec(req.headers.authorization||'');
  if(!m||m[1].length>2048)return false;
  var actual=Buffer.from(m[1],'base64').toString('utf8');
  if(actual.slice(0,6)!=='admin:'||actual.length>262)return false;
  return crypto.timingSafeEqual(derive(actual.slice(6),credentials.salt,credentials.iterations),Buffer.from(credentials.hash,'hex'));
}
function passwordForm(message) {
  return '<hr><h2>Webes jelszó módosítása</h2>'+ (message?'<p>'+esc(message)+'</p>':'')+'<form method="post" action="/password"><input type="hidden" name="csrf" value="'+csrf+'"><label for="current">Jelenlegi jelszó</label><input id="current" name="current" type="password" required maxlength="256" autocomplete="current-password"><label for="newpw">Új jelszó (legalább 10 karakter)</label><input id="newpw" name="newpw" type="password" required minlength="10" maxlength="128" autocomplete="new-password"><label for="confirm">Új jelszó ismét</label><input id="confirm" name="confirm" type="password" required minlength="10" maxlength="128" autocomplete="new-password"><button type="submit">Jelszó módosítása</button></form><small>Csak a webes konfigurátor jelszava változik. A HA token és az SSH jelszó nem.</small>';
}
function form(message) {
  if(credentials.mustChange)return page(passwordForm('Első belépés: változtasd meg az alapértelmezett jelszót.'));
  var cfg = oldConfig(), source=cfg.source==='label'?'label':'addon';
  return page((message?'<p><strong>'+esc(message)+'</strong></p>':'')+'<p>TV kapcsolat • v0.5.2</p><form method="post" action="/"><input type="hidden" name="csrf" value="'+csrf+'"><label for="url">Home Assistant URL</label><input id="url" name="url" type="url" required value="'+esc(cfg.url || 'http://homeassistant.local:8123')+'"><label for="source">Csempék forrása</label><select id="source" name="source"><option value="addon"'+(source==='addon'?' selected':'')+'>HA add-on – saját csempék és sorrend</option><option value="label"'+(source==='label'?' selected':'')+'>HA címke – automatikus lista</option></select><label for="label">Címke (csak címke módban)</label><input id="label" name="label" maxlength="120" required value="'+esc(cfg.label || 'TV Quick Menu')+'"><label for="token">Hosszú élettartamú HA-token</label><input id="token" name="token" type="password" '+(cfg.token?'':'required')+' maxlength="4096" autocomplete="off" placeholder="'+(cfg.token?'Mentett token – üresen hagyva megmarad':'Illeszd be a HA tokent')+'"><button type="submit">Mentés a tévére</button></form><p><a href="'+esc(cfg.url || 'http://homeassistant.local:8123')+'/hassio/store" target="_blank" rel="noopener noreferrer">HA add-on: csempék és sorrend szerkesztése</a></p><small>A mentett tokent nem küldjük vissza. A webfelület a háttérszolgáltatás futása alatt érhető el. A TV gyorsmenüje automatikusan átveszi az új beállításokat. HTTP: csak megbízható belső hálózaton használd.</small>'+passwordForm());
}
function store(data) {
  var u = String(data.url || '').trim().replace(/\/+$/, '');
  var label = String(data.label || '').trim();
  var prior=oldConfig();
  var token = String(data.token || '').trim();
  if(!token && u===prior.url) token=String(prior.token||'');
  var source=data.source==='label'?'label':'addon';
  if (typeof data.url !== 'string' || typeof data.label !== 'string' || typeof data.token !== 'string' || !/^https?:\/\/[^\s/?#@]+(?::\d+)?$/i.test(u) || u.length>512 || !label || label.length>120 || !token || token.length>4096 || /\s/.test(token)) throw Error('Érvénytelen szervercím, címke vagy token.');
  var content = 'window.HA_CONFIG = '+JSON.stringify({url:u,label:label,token:token,source:source}).replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')+';\n';
  function atomic(target, mode) {
    var temp=target+'.'+crypto.randomBytes(8).toString('hex')+'.new';
    try { fs.writeFileSync(temp,content,{encoding:'utf8',mode:mode,flag:'wx'}); fs.chmodSync(temp,mode); fs.renameSync(temp,target); }
    catch(e){try{fs.unlinkSync(temp);}catch(ignore){} throw Error('A konfiguráció írása sikertelen: '+e.code);}
  }
  atomic(savedFile,384);
}
function validHost(h){
  if(h==='localhost:'+port || h==='127.0.0.1:'+port)return true;
  var interfaces=os.networkInterfaces();
  return Object.keys(interfaces).some(function(k){return interfaces[k].some(function(a){return a.family==='IPv4'&&h===a.address+':'+port;});});
}
var server = http.createServer(function(req,res){
  if (!validHost(req.headers.host)) return reply(res,400,'Hibás Host fejléc.');
  var ip=req.socket.remoteAddress, now=Date.now(), f=failures[ip];
  if(f&&f.until>now&&f.count>=8)return reply(res,429,'Túl sok hibás belépés. Próbáld újra egy perc múlva.',{'Retry-After':'60'});
  if(!auth(req)) {
    if(req.headers.authorization){ if(!f||f.until<=now)f=failures[ip]={count:0,until:now+60000}; f.count++; }
    return reply(res,401,'Bejelentkezés szükséges.',{'WWW-Authenticate':'Basic realm="Magichal HA Setup"'});
  }
  delete failures[ip];
  if (req.url !== '/' && req.url!=='/password') return reply(res,404,'Nincs ilyen oldal.');
  if (req.method==='GET' && req.url==='/') return reply(res,200,form());
  if (req.method!=='POST') return reply(res,405,'Nem támogatott művelet.');
  if (!/^application\/x-www-form-urlencoded(?:;|$)/i.test(req.headers['content-type'] || '')) return reply(res,415,'Hibás űrlap.');
  var origin = req.headers.origin;
  if (origin && origin !== 'http://'+req.headers.host) return reply(res,403,'Hibás eredet.');
  var body='', size=0, tooLarge=false;
  req.setEncoding('utf8'); req.on('data',function(chunk){ size+=Buffer.byteLength(chunk,'utf8'); if(size>24000){tooLarge=true;req.destroy();return;} body+=chunk; });
  req.on('end',function(){
    if(tooLarge)return;
    var data=qs.parse(body);
    if(data.csrf!==csrf)return reply(res,403,'Hibás űrlapazonosító.');
    if(req.url==='/password') {
      var current=data.current, next=data.newpw;
      if(typeof current!=='string'||current.length>256||!crypto.timingSafeEqual(derive(current,credentials.salt,credentials.iterations),Buffer.from(credentials.hash,'hex')))return reply(res,400,page(passwordForm('Hibás jelenlegi jelszó.')));
      if(typeof next!=='string'||next.length<10||next.length>128||next!==data.confirm||next==='admin'||next===current||/[\u0000-\u001f\u007f]/.test(next))return reply(res,400,page(passwordForm('Eltérő vagy túl rövid új jelszó.')));
      try{credentials=savePassword(next,false); csrf=crypto.randomBytes(24).toString('hex');}catch(e){return reply(res,500,page('A jelszó mentése sikertelen.'));}
      return reply(res,200,page('<p>A jelszó módosítva. A következő megnyitáskor az új jelszóval lépj be.</p><p><a href="/">Új bejelentkezés</a></p>'));
    }
    if(credentials.mustChange)return reply(res,403,form());
    try { store(data); } catch(e) { return reply(res,400,page('<p>'+esc(e.message)+'</p><p><a href="/">Vissza</a></p>')); }
    reply(res,200,form('Konfiguráció elmentve. Nyisd meg újra a TV gyorsmenüt.'));
  });
});
server.timeout=10000;
function start(callback){
  if(server.listening)return callback(null);
  function fail(e){server.removeListener('listening',ready);callback(e);}
  function ready(){server.removeListener('error',fail);callback(null);}
  server.once('error',fail);server.once('listening',ready);server.listen(port,host);
}
module.exports={start:start,config:oldConfig,firstLogin:function(){return credentials.mustChange;},server:server};
if(require.main===module)start(function(e){if(e){console.error(e.message);process.exitCode=1;}});
