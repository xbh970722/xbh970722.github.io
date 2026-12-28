/* Rooms and saves. Two phones (seats 1, 2) and an optional AI host (seat 3) share one small encrypted record each.
   Runs in phone browsers and in Node 22+. No dependencies. See SPEC.md, "Room protocol". */
const Net=(()=>{
 const VERSION=1,ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789',SITE='https://xbh970722.github.io/forked-dice/';
 const ROOT='https://forked-dice-default-rtdb.firebaseio.com/rooms/';
 const MAX=110000,BEAT=10000,STALE=25000,POLL=2500,DEBOUNCE=80,FIRST=8000,QUIET=45000;
 const G=globalThis,sub=G.crypto&&G.crypto.subtle,te=new TextEncoder,td=new TextDecoder;
 const now=()=>Date.now(),sleep=ms=>new Promise(r=>setTimeout(r,ms)),copy=o=>o===undefined?undefined:JSON.parse(JSON.stringify(o));
 const err=(kind,why)=>Object.assign(new Error(why||kind),{kind});
 const rnd=n=>G.crypto.getRandomValues(new Uint8Array(n));

 /* ---------- codes ---------- */
 function newCode(){let s='';while(s.length<6)for(const b of rnd(12))if(b<248&&s.length<6)s+=ABC[b%31];return s}
 const OK=/^[A-HJKMNP-Z2-9]{6}$/;
 function cleanCode(text){
  let s=String(text==null?'':text);try{s=s.normalize('NFKC')}catch(e){}
  const m=s.match(/[?&#]r(?:=|%3D)([A-Za-z0-9]{6})(?![A-Za-z0-9])/i);if(m){const c=m[1].toUpperCase();return OK.test(c)?c:''}
  const all=s.toUpperCase().replace(/[^A-HJKMNP-Z2-9]/g,'');if(OK.test(all)&&!/[^\x00-\x7f]/.test(s))return all;
  const w=(s.match(/[A-Za-z0-9]+/g)||[]).filter(x=>/^[A-HJKMNP-Z2-9]{6}$/.test(x));if(w.length===1)return w[0]; // a code inside a chat message
  return OK.test(all)?all:''}
 const link=code=>SITE+'?r='+code;
 const newToken=()=>Array.from(rnd(12),b=>b.toString(16).padStart(2,'0')).join('');

 /* ---------- secrets ---------- */
 async function roomId(code){const h=new Uint8Array(await sub.digest('SHA-256',te.encode('forked-dice:'+code)));return Array.from(h.slice(0,12),b=>b.toString(16).padStart(2,'0')).join('')}
 async function roomKey(code){const k=await sub.importKey('raw',te.encode(code),'PBKDF2',false,['deriveKey']);
  return sub.deriveKey({name:'PBKDF2',salt:te.encode('forked-dice'),iterations:60000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
 function b64(u){let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)}
 function unb64(t){const s=atob(t),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}
 async function seal(key,obj){const iv=rnd(12),d=new Uint8Array(await sub.encrypt({name:'AES-GCM',iv},key,te.encode(JSON.stringify(obj)))),u=new Uint8Array(12+d.length);u.set(iv);u.set(d,12);return b64(u)}
 async function unseal(key,text){ // null for anything that was not written with this key
  try{if(typeof text!=='string')return null;const u=unb64(text),d=await sub.decrypt({name:'AES-GCM',iv:u.subarray(0,12)},key,u.subarray(12)),o=JSON.parse(td.decode(d));return o&&typeof o==='object'&&!Array.isArray(o)?o:null}catch(e){return null}}
 const sealedSize=o=>Math.ceil((te.encode(JSON.stringify(o)).length+28)/3)*4;

 /* ---------- requests ---------- */
 async function req(url,method,body,ms,keep){
  const c=new AbortController,t=setTimeout(()=>c.abort(),ms||12000);
  try{const r=await fetch(url,{method:method||'GET',body,signal:c.signal,cache:'no-store',keepalive:!!keep&&body.length<60000,headers:body?{'Content-Type':'application/json'}:undefined});
   const x=r.status===204?null:await r.text();if(!r.ok)throw Object.assign(new Error('http '+r.status),{status:r.status});return x===null?null:JSON.parse(x)}
  finally{clearTimeout(t)}}
 async function tries(f,n){for(let i=0;;i++)try{return await f()}catch(e){if(i>=n-1||(e.status&&e.status<500))throw e;await sleep(400*(i+1))}}
 const STAMP='{".sv":"timestamp"}';

 /* one server-sent-events connection; on(event, dataText) and end() once */
 function listen(url,on,end){
  let done=false;const fin=()=>{if(!done){done=true;stop();end()}};let stop=()=>{};
  if(typeof G.EventSource==='function'&&!api.forceFetchStream){
   const es=new G.EventSource(url);stop=()=>es.close();
   for(const k of ['put','patch','keep-alive','cancel','auth_revoked'])es.addEventListener(k,e=>{if(!done)on(k,e.data)});
   es.onerror=fin; // our own reconnect, with backoff, instead of the browser's
  }else{
   const c=new AbortController;stop=()=>c.abort();
   (async()=>{const r=await fetch(url,{headers:{Accept:'text/event-stream'},signal:c.signal,cache:'no-store'});if(!r.ok||!r.body)throw new Error('stream');
    const rd=r.body.getReader(),dec=new TextDecoder;let buf='',ev='',data=[];
    for(;;){const x=await rd.read();if(x.done)break;buf+=dec.decode(x.value,{stream:true});let i;
     while((i=buf.indexOf('\n'))>=0){const l=buf.slice(0,i).replace(/\r$/,'');buf=buf.slice(i+1);
      if(!l){if(ev&&!done)on(ev,data.join('\n'));ev='';data=[]}else if(l.startsWith('event:'))ev=l.slice(6).trim();else if(l.startsWith('data:'))data.push(l.slice(5).replace(/^ /,''))}}
   })().then(fin,fin)}
  return()=>{done=true;stop()}}

 /* how far a state has got: a later game beats an earlier one, then more picks, then having a hero at all */
 const reach=s=>s?[s.g|0,Array.isArray(s.picks)?s.picks.length:0,s.hero?1:0]:[-1,0,0];
 const further=(a,b)=>{const x=reach(a),y=reach(b);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]>y[i];return false};

 /* drop what is only decoration when a state grows too large */
 function slim(s){
  const cut=[o=>{if(Array.isArray(o.say))o.say=o.say.slice(-8)},o=>{delete o.chat;delete o.emo},o=>{if(Array.isArray(o.say))o.say=o.say.slice(-2)},o=>{delete o.say},o=>{if(Array.isArray(o.ev))o.ev=o.ev.slice(-2)}];
  if(sealedSize(s)<=MAX)return s;const o=copy(s);for(const f of cut){f(o);if(sealedSize(o)<=MAX)return o}return null}

 /* ---------- a room ---------- */
 async function open(o){
  const code=cleanCode(o.code),seat=o.seat|0;if(!code||seat<1||seat>3)throw err('missing');if(!sub)throw err('offline','no WebCrypto here');
  const tok=o.token||token(),[id,key]=await Promise.all([roomId(code),roomKey(code)]),base=(o.base||api.base)+id;
  const U=(k,q)=>base+'/'+k+'.json'+(q||''),mine='s'+seat,beat='h'+seat;
  let snap;try{snap=await tries(()=>req(base+'.json'),3)||{}}catch(e){throw err('offline',e.message)}
  if(seat!==1){if(!snap.s1)throw err('missing');const h=await unseal(key,snap.s1);if(h&&h.v>VERSION)throw err('version')}
  const before=await unseal(key,snap[mine]),stranger=!!(before&&before.tok!==tok);
  if(before&&before.v>VERSION)throw err('version');
  let t0=now(),off=0,st;try{st=await tries(()=>req(U(beat),'PUT',STAMP),3)}catch(e){throw err('offline',e.message)}
  off=st-(t0+now())/2;
  if(stranger&&typeof snap[beat]==='number'&&st-snap[beat]<STALE&&!o.force){ // somebody is sitting here; put their heartbeat back
   try{await req(U(beat),'PUT',String(snap[beat]))}catch(e){}throw err('full')}

  const given=o.state?copy(o.state):null,resumed=!!before&&(!given||further(before,given));
  let state=Object.assign({},resumed?before:given||{});
  state.v=VERSION;state.tok=tok;state.n=Math.max(before&&before.n|0||0,given&&given.n|0||0)+1;

  const last={},peers={},beats={},gone={};         // newest accepted state, public copy, heartbeats, tokens that left a seat
  let closed=false,online=true,dirty=true,busy=false,timer=0,fails=0,sentText='',acks=0,sent=[],fights=[],toldVersion=false,told={};
  let stopStream=null,opened=false,streamFails=0,wait=500,lastData=now(),since=0,lookT=0,pollT=0,streamT=0,firstT=0,waiters=[],chain=Promise.resolve(),sig='';
  const cb=(f,...a)=>{if(f&&!closed)try{f(...a)}catch(e){setTimeout(()=>{throw e})}};
  const visible=()=>typeof document==='undefined'||document.visibilityState!=='hidden';
  const status=force=>{const p={},t=now()+off;for(const k of [1,2,3])if(k!==seat&&beats[k])p[k]=Math.max(0,Math.round(t-beats[k]));
   const s=JSON.stringify([online,Object.keys(p).map(k=>[k,Math.floor(p[k]/5000)])]);if(force||s!==sig){sig=s;cb(o.onStatus,{online,peers:p})}};
  const setOnline=v=>{if(v!==online){online=v;status(true)}};

  /* writing: one at a time, newest wins, never gives up while the page lives */
  function plan(ms){if(closed)return;clearTimeout(timer);timer=setTimeout(()=>{timer=0;write()},ms)}
  async function write(){
   if(closed||busy)return;if(!dirty){done();return}
   busy=true;dirty=false;const out=slim(state);
   if(!out){busy=false;cb(o.onError,'toobig');done(err('toobig'));return}
   let again=-1;
   try{const text=await seal(key,out);sent.push(text);if(sent.length>40)sent.shift();
    await req(U(mine,'?print=silent'),'PUT',JSON.stringify(text),0,!visible());sentText=text;acks++;fails=0;told.denied=0;setOnline(true);if(dirty)again=0}
   catch(e){dirty=true;fails++;if(e.status===401||e.status===403||e.status===400){if(!told.denied){told.denied=1;cb(o.onError,'denied')}again=15000}
    else{setOnline(false);again=Math.min(8000,400*2**Math.min(fails,5))*(.7+Math.random()*.6)}}
   busy=false;if(again>=0)plan(again);else done()}
  function done(e){const w=waiters;waiters=[];w.forEach(f=>f(e))}
  const flush=ms=>{if(closed||(!dirty&&!busy))return Promise.resolve(true);if(!busy)plan(0);
   return new Promise(r=>{const t=setTimeout(()=>r(false),ms||15000);waiters.push(e=>{clearTimeout(t);r(!e)})})};
  function set(patch){if(closed)return state;Object.assign(state,copy(patch));state.v=VERSION;state.tok=tok;state.n++;dirty=true;if(!busy&&!timer)plan(DEBOUNCE);return state}

  /* reading */
  function lost(){const f=o.onError;close();if(f)try{f('taken')}catch(e){}}
  function clash(){ // my own record is not what I last wrote (deleted, damaged, or another tab): write it again, but don't fight for ever
   fights=fights.filter(t=>now()-t<30000);fights.push(now());if(fights.length>4)return lost();dirty=true;state.n++;if(!busy)plan(200)}
  function look(){clearTimeout(lookT);lookT=setTimeout(read,600)} // odd news about my own record: read it once more before acting
  async function own(text,sure){
   if(text===sentText||(!sure&&sent.includes(text)))return;
   if(text==null){if(!sure)look();else if(!busy&&!dirty)clash();return}
   const s=await unseal(key,text);if(closed)return;
   if(s&&(s.tok!==tok||(o.single&&!sent.includes(text))))return lost(); // single: a newer process of the same device takes over
   if(!sure)return look();if(s&&s.n>state.n)state.n=s.n;if(!busy&&!dirty)clash()}
  async function peer(k,text){
   const l=last[k]||(last[k]={text:null,n:-1,tok:null});if(text==null||text===l.text)return;l.text=text;
   const s=await unseal(key,text);if(closed||!s)return;                                  // not ours: ignore
   if(s.v!==VERSION){if(!toldVersion){toldVersion=true;cb(o.onError,'version')}return}
   const n=s.n|0,g=s.g|0;
   if(l.tok===s.tok){if(n<=l.n&&g<=l.g)return}else if(l.tok!==null){if(gone[s.tok]!==undefined&&n<=gone[s.tok])return;gone[l.tok]=l.n}
   l.n=n;l.g=g;l.tok=s.tok;peers[k]=s;cb(o.onPeer,k,s)}
  function child(k,v,sure){
   if(k[0]==='h'){const i=+k[1];if(i!==seat&&typeof v==='number'){beats[i]=v;status()}return}
   if(k[0]!=='s')return;const i=+k[1];chain=chain.then(()=>closed?0:i===seat?own(v,sure):peer(i,v)).catch(()=>{})}
  function all(d,ack){d=d||{};const sure=ack===acks&&!busy&&!dirty;for(const k of ['h1','h2','h3','s1','s2','s3'])if(k in d||k===mine)child(k,d[k],sure)}

  function hear(ev,text,ack){lastData=now();
   if(ev==='keep-alive')return;if(ev==='cancel'||ev==='auth_revoked')return drop();
   let m;try{m=JSON.parse(text)}catch(e){return}if(!m||typeof m.path!=='string')return;
   if(!opened){opened=true;clearTimeout(firstT);streamFails=0;clearTimeout(pollT);pollT=0}
   setOnline(true);
   const p=m.path.split('/').filter(Boolean);
   if(!p.length){if(ev==='put')all(m.data,ack);else for(const k in m.data||{})child(k,m.data[k])}
   else if(p.length===1)child(p[0],m.data)}
  function drop(){if(stopStream){stopStream();stopStream=null}clearTimeout(firstT);clearTimeout(streamT);if(closed)return;
   if(!opened)streamFails++;else if(now()-since>10000)wait=500;opened=false;
   if(streamFails>=2){if(!pollT)poll();streamT=setTimeout(connect,Math.min(120000,15000*(streamFails-1)));return}
   status();streamT=setTimeout(connect,wait*(.7+Math.random()*.6));wait=Math.min(15000,wait*2)}
  function connect(){if(closed)return;clearTimeout(streamT);if(stopStream)stopStream();opened=false;lastData=since=now();const ack=acks;
   if(api.noStream){streamFails=2;if(!pollT)poll();return}
   firstT=setTimeout(drop,FIRST);const me=stopStream=listen(base+'.json',(e,d)=>{if(stopStream===me)hear(e,d,ack)},()=>{if(stopStream===me)drop()})}
  async function read(){const ack=acks,q=busy||dirty;try{const d=await req(base+'.json');if(closed)return;setOnline(true);all(d,q?-1:ack)}catch(e){if(!closed)setOnline(false)}}
  function poll(){clearTimeout(pollT);if(closed)return;pollT=setTimeout(async()=>{if(visible())await read();if(!closed&&!opened)poll();else pollT=0},POLL)}
  async function pulse(){if(closed||!visible())return;const a=now();try{const t=await req(U(beat),'PUT',STAMP);off=t-(a+now())/2;setOnline(true);if(dirty&&!busy)plan(0)}catch(e){if(!closed)setOnline(false)}}
  /* phones freeze pages and their sockets: on return, start fresh at once */
  let woke=0;async function wake(){if(closed||!visible()||now()-woke<700)return;woke=now();streamFails=Math.min(streamFails,1);wait=500;clearTimeout(timer);timer=0;connect();await read();if(closed)return;pulse();if(dirty&&!busy)plan(0)}
  const onVis=()=>{if(visible())wake();else if(dirty&&!busy){clearTimeout(timer);timer=0;write()}},onOff=()=>{setOnline(false)};
  const W=typeof window!=='undefined'?window:null;
  if(W){document.addEventListener('visibilitychange',onVis);W.addEventListener('pageshow',wake);W.addEventListener('online',wake);W.addEventListener('offline',onOff);W.addEventListener('pagehide',onVis)}
  const beatT=setInterval(pulse,BEAT),watchT=setInterval(()=>{if(closed)return;status();if(opened&&now()-lastData>QUIET)drop()},2000);

  function close(){if(closed)return;closed=true;for(const t of [timer,lookT,pollT,streamT,firstT])clearTimeout(t);clearInterval(beatT);clearInterval(watchT);if(stopStream)stopStream();stopStream=null;
   if(W){document.removeEventListener('visibilitychange',onVis);W.removeEventListener('pageshow',wake);W.removeEventListener('online',wake);W.removeEventListener('offline',onOff);W.removeEventListener('pagehide',onVis)}
   done(err('closed'))}

  const room={code,seat,token:tok,link:link(code),previous:before||null,resumed,takeover:stranger,set,flush,close,
   get state(){return state},peer:k=>peers[k]||null,get online(){return online},get streaming(){return opened},
   get serverTime(){return now()+off},
   /* say I'm still here for ms more, then close: for a host that works in short runs. 0 = gone */
   async lease(ms){clearInterval(beatT);const v=ms>0?Math.round(now()+off+ms):0;close();try{await req(U(beat),'PUT',String(v))}catch(e){}},
   /* remove this whole room from the server, for tests and for "delete this game" */
   async destroy(){close();await Promise.all(['s1','s2','s3','h1','h2','h3'].map(k=>req(U(k),'DELETE').catch(()=>{})))}};

  /* take the seat before saying so, then read the others from the first snapshot */
  const first=slim(state);if(!first)throw err('offline','state too large');
  try{const text=await seal(key,first);sent.push(text);await tries(()=>req(U(mine,'?print=silent'),'PUT',JSON.stringify(text)),3);sentText=text;acks++;dirty=false}
  catch(e){close();throw err('offline',e.message)}
  for(const k of [1,2,3])if(k!==seat){if(typeof snap['h'+k]==='number')beats[k]=snap['h'+k];
   const s=await unseal(key,snap['s'+k]);if(s&&s.v===VERSION){last[k]={text:snap['s'+k],n:s.n|0,g:s.g|0,tok:s.tok};peers[k]=s}}
  setTimeout(()=>{if(closed)return;for(const k of [1,2,3])if(peers[k])cb(o.onPeer,k,peers[k]);status(true);connect()},0);
  return room}

 /* ---------- saves ---------- */
 const PRE='fd:save:',mem={};let store=null,lastU=0;try{store=G.localStorage;store.setItem('fd:t','1');store.removeItem('fd:t')}catch(e){store=null}
 const get=k=>{if(k in mem)return mem[k];try{return store?store.getItem(k):null}catch(e){return null}};
 const put=(k,v)=>{try{if(store){store.setItem(k,v);delete mem[k];return true}}catch(e){}mem[k]=v;return false};
 const del=k=>{delete mem[k];try{if(store)store.removeItem(k)}catch(e){}};
 function keys(){const a=new Set(Object.keys(mem));try{if(store)for(let i=0;i<store.length;i++)a.add(store.key(i))}catch(e){}return[...a].filter(k=>k&&k.startsWith(PRE))}
 function load(slot){try{const o=JSON.parse(get(PRE+slot));return o&&typeof o==='object'?o:null}catch(e){return null}}
 function list(){return keys().map(k=>{const s=k.slice(PRE.length),o=load(s);return o&&Object.assign({},o,{slot:s})}).filter(Boolean).sort((a,b)=>(b.updated||0)-(a.updated||0))}
 function drop(slot){del(PRE+slot)}
 function save(slot,obj){
  const o=Object.assign({},obj,{updated:lastU=Math.max(now(),lastU+1)}),text=JSON.stringify(o);let ok=put(PRE+slot,text);
  let l=list();while(l.length>8)drop(l.pop().slot);
  while(!ok&&store&&(l=l.filter(x=>x.slot!==String(slot))).length){drop(l.pop().slot);ok=put(PRE+slot,text)} // storage full: make room
  return ok}
 function token(){let t=get('fd:token');if(!/^[0-9a-f]{24}$/.test(t||'')){t=newToken();put('fd:token',t)}return t}

 /* Play a game again from both lists of picks. A list holds only what that player was asked for. */
 function replay(Game,set,heroes,picks,upTo){
  const g=new Game(set,heroes),at=[0,0];let steps=0;
  while(g.phase&&!g.over&&(upTo===undefined||steps<upTo)){const nd=g.phase.need,c=[null,null];
   if([0,1].some(i=>nd[i]&&at[i]>=(picks[i]||[]).length))break;
   for(const i of [0,1])if(nd[i])c[i]=picks[i][at[i]++];g.submit(c);steps++}
  return{game:g,steps,at}}

 const api={VERSION,ABC,SITE,MAX,STALE,base:ROOT,noStream:false,forceFetchStream:false,newCode,cleanCode,link,open,token,newToken,save,load,list,drop,replay,_:{roomId,roomKey,seal,unseal,req,sealedSize}};
 return api})();
if(typeof module!=='undefined')module.exports=Net;
