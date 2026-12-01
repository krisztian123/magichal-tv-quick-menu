"use strict";
var Service=require('webos-service'), os=require('os');
var service=new Service('com.magichal.haoverlay.service');
var setup=null,keepAlive=null,starting=false,wait=[];
function addresses(){var n=os.networkInterfaces(),out=[];Object.keys(n).forEach(function(k){n[k].forEach(function(x){if(x.family==='IPv4'&&!x.internal)out.push('http://'+x.address+':8765');});});return out;}
function done(err){starting=false;var queue=wait;wait=[];queue.forEach(function(m){m.respond(err?{returnValue:false,errorText:err.message}:{returnValue:true,config:setup.config(),firstLogin:setup.firstLogin(),addresses:addresses()});});}
service.register('start',function(m){
  if(m.sender!=='com.magichal.haoverlay'){m.respond({returnValue:false,errorText:'Unauthorized caller'});return;}
  wait.push(m);if(starting)return;starting=true;
  try{
    if(!setup)setup=require('./websetup');
    setup.start(function(err){
      if(err)return done(err);
      if(keepAlive)return done(null);
      try{service.activityManager.create('magichalWebSetup',function(a){keepAlive=a;done(null);});}
      catch(e){done(e);}
    });
  }catch(e){done(e);}
});
