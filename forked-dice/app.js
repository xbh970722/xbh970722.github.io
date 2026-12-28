/* Forked Dice / 歧路双骰: everything on screen.
   1 helpers  2 words  3 the table (session, picks, saving)  4 the room (two phones)  5 small screens  6 character maker
   7 play  8 ending  9 sheets  10 taps, keys, start
   The rules live in engine.js. This file never changes a Game except through game.submit. */
(()=>{
const VERSION=Net.VERSION||1;
/* a fingerprint of the rules and texts: two phones with different copies of the game must not play together */
const RULES=Game.print();

/* ================= 1 helpers ================= */
const $=q=>document.querySelector(q);
const app=$('#app'),sheetBox=$('#sheet'),toastBox=$('#toast');
const pic=a=>a[Math.floor(Math.random()*a.length)];
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem('fd.'+k));return v==null?d:v}catch(e){return d}},
 set(k,v){try{localStorage.setItem('fd.'+k,JSON.stringify(v))}catch(e){}},
 // what this tab is playing, so a reload lands in the same place
 here(v){try{if(v===undefined)return sessionStorage.getItem('fd.cur');v?sessionStorage.setItem('fd.cur',v):sessionStorage.removeItem('fd.cur')}catch(e){return null}}};
const prefs=Object.assign({lang:/^zh/i.test(navigator.language||'')?'zh':'en',host:'teller',speak:false},store.get('prefs',{}));
if(!C.hosts[prefs.host])prefs.host='teller';
const savePrefs=()=>store.set('prefs',prefs);

let L=prefs.lang==='en'?1:0;                       // 0 Chinese, 1 English: the language on screen now
const t=(zh,en)=>L?en:zh;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pair=p=>Array.isArray(p)?String(p[L]??p[0]??''):p==null?'':String(p);
const cut=(s,n)=>[...String(s==null?'':s).replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,' ')].slice(0,n).join('');
const CHECK=s=>`<svg width="${s}" height="${s}" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 8.5 6.5 12.5 13.5 4" fill="none" stroke="currentColor" stroke-width="3"/></svg>`;
const icon=(k,s=24)=>{if(k==='check')return CHECK(s);try{return Art.icon(k,s)||''}catch(e){return''}};

/* write html only when it changed, and keep the keyboard focus where it was */
function put(el,html){
 if(!el||el._h===html)return false;
 const f=document.activeElement,keep=f&&el.contains(f)&&f.dataset.a?`[data-a="${f.dataset.a}"]${f.dataset.v!=null?`[data-v="${CSS.escape(f.dataset.v)}"]`:''}`:null;
 el._h=html;el.innerHTML=html;
 if(keep){const n=el.querySelector(keep);if(n)n.focus({preventScroll:true})}
 return true}
/* one kind of button for the whole game */
const btn=(a,label,o={})=>`<button type="button" data-a="${a}"${o.v!=null?` data-v="${esc(o.v)}"`:''} class="${o.c||'btn'}"${o.on!=null?` aria-pressed="${!!o.on}"`:''}${o.dis?' disabled':''}${o.name?` aria-label="${esc(o.name)}"`:''}>${label}</button>`;
let toastT;function toast(s){clearTimeout(toastT);toastBox.textContent=s;toastBox.className='show';toastT=setTimeout(()=>toastBox.className='',3600)}

/* ================= 2 words ================= */
const nameOf=i=>S.heroes&&S.heroes[i]?S.heroes[i].name:t('那个人','someone');
const who=i=>`<b class="who p${i}">${esc(nameOf(i))}</b>`;
const list=C=>C.filter(Boolean).join(t('，',', '));
function gearName(g){const src={w:C.weapons,a:C.armors,t:C.trinkets}[g.sl],b=src&&src[g.b],r=C.rar[g.r]||C.rar[0];if(!b)return'';
 const fx=(g.fx||[]).map(i=>C.gearFx[i]&&C.gearFx[i].n[L]).filter(Boolean);return L?(r[1]+fx.map(x=>x+' ').join('')+b[1]):(r[0]+fx.join('')+b[0])}
const gearHTML=g=>`<b class="rar r${g.r|0}">${esc(gearName(g))}</b>`;
/* arguments of a text: strings, pairs, players, gear or nested texts. val gives plain text, valh gives safe html */
const val=v=>{if(v==null)return'';if(Array.isArray(v))return pair(v);
 if(typeof v==='object'){if('P'in v)return v.P===2?nameOf(0)+t('和',' and ')+nameOf(1):nameOf(v.P);if(v.gear)return gearName(v.gear);if(v.t)return tx(v.t,v.a);return''}return String(v)};
const valh=v=>{if(v&&typeof v==='object'&&!Array.isArray(v)){if('P'in v)return v.P===2?who(0)+t('和',' and ')+who(1):who(v.P);if(v.gear)return gearHTML(v.gear);if(v.t)return txh(v.t,v.a)}return esc(val(v))};
const has=(a,k)=>a&&Object.prototype.hasOwnProperty.call(a,k);
const tx=(p,a)=>pair(p).replace(/\{(\w+)\}/g,(m,k)=>has(a,k)?val(a[k]):m);
const txh=(p,a)=>pair(p).split(/(\{\w+\})/).map(x=>{const m=x.match(/^\{(\w+)\}$/);return m&&has(a,m[1])?valh(a[m[1]]):esc(x)}).join('');

const MODES=[['coop',['合作','Co-op'],['一条心，一起走到底。','One heart, one road, all the way.']],
 ['versus',['对战','Versus'],['同走一条路，最后决斗，只有一个赢家。','Share the road, then duel at the end. One winner.']],
 ['shady',['各怀鬼胎','Each with a secret'],['一起走，但各有一张不能给对方看的纸条。','Travel together, each with a note the other can’t see.']]];
const LENS=[[['短','Short'],['约 30 分钟','about 30 min']],[['中','Medium'],['约 40 分钟','about 40 min']],[['长','Long'],['约 50 分钟','about 50 min']]];
const DIFFS=[[['轻松','Easy'],['多半能赢','You’ll likely win']],[['普通','Normal'],['要动点脑子','Takes some thought']],[['艰难','Hard'],['死神会记住你们','Death will know your names']]];
const CHAOS=[[['平稳','Calm'],['怪事偶尔来','Odd things, now and then']],[['热闹','Lively'],['怪事常常来','Odd things, often']],[['乱套','Chaos'],['骰神喝多了','The Dice God is drunk']]];
const modeName=m=>pair(MODES.find(x=>x[0]===m)[1]);
const KIND={story:['故事','A story'],battle:['战斗','A fight'],elite:['强敌','A tough foe'],shop:['商队','A shop'],rest:['休息','Rest'],gamble:['赌桌','Dice game'],contest:['比试','A contest'],meld:['默契','A test of minds'],chest:['宝箱','A chest'],friend:['遇见人','A meeting'],unk:['看不清','Can’t tell']};
const STAT_HELP={str:['推、打、扛','Push, hit, carry'],agi:['先出手，也更会躲','Act first, dodge more'],int:['能量更多，会算会造','More energy, plans and tricks'],per:['看穿迷雾和谎话','See through fog and lies'],cha:['说服、唱歌、讲价','Persuade, sing, haggle'],luk:['更容易暴击','More critical hits']};
const oddsWord=p=>p>=75?['easy',['很稳','Easy']]:p>=50?['even',['过半','Even']]:p>=30?['risky',['有点悬','Risky']]:['slim',['希望不大','Slim']];
const statN=s=>C.stats[s]?pair(C.stats[s]):'';

/* a skill in plain words, made from its numbers. p: the hero in play, or null in the maker */
const skillWords=(id,rank,p)=>SK[id]?fxWords(SK[id].f,rank,p):'';
function fxWords(f,rank,p){
 const k=1+.25*((rank||1)-1),R=Math.round,pw=p&&S.g?S.g.pow(p):0,lv=p?p.lvl||S.g.lvl:1,o=[];
 const dmg=n=>pw?t(`约 ${R(pw*n/100*k)} 点伤害`,`about ${R(pw*n/100*k)} damage`):t(`${+(n*k/100).toFixed(2)} 倍伤害`,`${+(n*k/100).toFixed(2)}× damage`);
 const hp=n=>pw?t(`约 ${R(pw*n/100*k)} 点生命`,`about ${R(pw*n/100*k)} health`):n>=90?t('大量生命','a lot of health'):t('一些生命','some health');
 if(f.cr)o.push(f.d||f.da?t('必定暴击','Always a critical hit'):t('下一击必定暴击','Your next hit is critical'));
 if(f.rnd)o.push(pw?t(`全看命运：0 到 ${R(pw*f.rnd/100*k)} 点伤害`,`Up to fate: 0 to ${R(pw*f.rnd/100*k)} damage`):t(`全看命运：最多 ${+(f.rnd/100).toFixed(2)} 倍伤害`,`Up to fate: at most ${+(f.rnd/100).toFixed(2)}× damage`));
 if(f.d)o.push(f.x>1?t(`连打 ${f.x} 下，每下${dmg(f.d)}`,`${f.x} hits, ${dmg(f.d)} each`):t(`造成${dmg(f.d)}`,`Deals ${dmg(f.d)}`));
 if(f.da)o.push(t(`所有敌人各受${dmg(f.da)}`,`Every foe takes ${dmg(f.da)}`));
 if(f.ls)o.push(t(`伤害的 ${f.ls}% 变成自己的生命`,`${f.ls}% of it heals you`));
 if(f.h)o.push(t(`自己恢复${hp(f.h)}`,`You recover ${hp(f.h)}`));
 if(f.hb)o.push(t(`两人各恢复${hp(f.hb)}`,`You both recover ${hp(f.hb)}`));
 if(f.hbr)o.push(t('两人各恢复一些生命，多少看运气','You both recover health, how much is luck'));
 if(f.rv)o.push(t('能让倒下的同伴站起来','Raises a fallen friend'));
 if(f.hl)o.push(t(`同伴恢复${hp(f.hl)}`,`Your friend recovers ${hp(f.hl)}`));
 if(f.sh)o.push(t(`自己加 ${R((f.sh+lv*1.5)*k)} 点护盾`,`${R((f.sh+lv*1.5)*k)} shield for you`));
 if(f.sb)o.push(t(`两人各加 ${R((f.sb+lv)*k)} 点护盾`,`${R((f.sb+lv)*k)} shield for you both`));
 if(f.bu)o.push(t(`点燃 ${f.bu} 回合`,`burns for ${f.bu} rounds`));if(f.bua)o.push(t(`全都点燃 ${f.bua} 回合`,`burns them all for ${f.bua} rounds`));
 if(f.po)o.push(t(`中毒 ${f.po+(rank||1)-1} 层`,`${f.po+(rank||1)-1} venom`));if(f.poa)o.push(t(`全都中毒 ${f.poa+(rank||1)-1} 层`,`${f.poa+(rank||1)-1} venom on all`));
 if(f.wk)o.push(t(`对方虚弱 ${f.wk} 回合`,`weakens it for ${f.wk} rounds`));if(f.wka)o.push(t(`敌人全都虚弱 ${f.wka} 回合`,`weakens all foes for ${f.wka} rounds`));
 if(f.vu)o.push(t(`对方易伤 ${f.vu} 回合`,`it takes more damage for ${f.vu} rounds`));
 if(f.fz)o.push(f.fz>=100?t('让对方动不了','stops it moving'):t(`${f.fz}% 机会让对方动不了`,`${f.fz}% chance it can’t move`));
 if(f.up)o.push(t(`自己威力大增 ${f.up} 回合`,`you hit harder for ${f.up} rounds`));if(f.upb)o.push(t(`两人威力大增 ${f.upb} 回合`,`you both hit harder for ${f.upb} rounds`));
 if(f.en)o.push(t(`回 ${f.en} 点能量`,`regain ${f.en} energy`));if(f.eb)o.push(t(`两人各回 ${f.eb} 点能量`,`you both regain ${f.eb} energy`));
 if(f.cl)o.push(t('清掉两人身上的坏状态','clears what ails you both'));if(f.tn)o.push(t('把攻击引到自己身上','draws attacks to you'));
 if(f.th)o.push(t(`${f.th} 回合内反弹伤害`,`reflects damage for ${f.th} rounds`));if(f.gd)o.push(t(`顺手赚 ${f.gd} 金币`,`earns ${f.gd} gold`));
 if(f.sc)o.push(t(`代价：自己 ${f.sc}% 的生命`,`costs ${f.sc}% of your health`));
 const line=list(o.map(x=>L?x.charAt(0).toLowerCase()+x.slice(1):x));return line.charAt(0).toUpperCase()+line.slice(1)}
/* what a piece of gear or a perk changes */
const MOD={pow:['威力','power'],hp:['生命','health'],arm:['护甲','armour'],ls:['吸血','life steal',1],crit:['暴击','critical',1],thorn:['反弹伤害','reflected damage',1],dodge:['闪避','dodge',1],gold:['金币收入','gold found',1],main:['主属性','main stat'],chk:['所有检定','all checks']};
function modWords(m){return list(Object.keys(m||{}).map(k=>{const v=m[k],s=v>0?'+'+v:String(v);if(!v)return'';
 if(MOD[k])return L?`${s}${MOD[k][2]?'%':''} ${MOD[k][1]}`:`${MOD[k][0]} ${s}${MOD[k][2]?'%':''}`;
 if(C.stats[k])return L?`${s} ${C.stats[k][1]}`:`${C.stats[k][0]} ${s}`;
 if(k==='burn')return t('攻击会点燃敌人','sets foes alight');if(k==='regen')return t(`每回合回 ${v} 点生命`,`regrow ${v} health a round`);
 if(k==='en0')return t(`开战多 ${v} 点能量`,`start fights with ${v} more energy`);if(k==='sh0')return t(`开战有 ${v} 点护盾`,`start fights with ${v} shield`);return''}))}
const ST={bu:['燃烧','burning'],po:['中毒','venom'],wk:['虚弱','weakened'],vu:['易伤','exposed'],up:['威力大增','stronger'],th:['荆棘','thorns'],sh:['护盾','shield'],fz:['动不了','can’t move'],cr:['必定暴击','critical next']};
const stWords=st=>Object.keys(ST).filter(k=>st&&st[k]>0).map(k=>k==='fz'||k==='cr'?pair(ST[k]):`${pair(ST[k])} ${st[k]}`);
/* what a clue says: the villain's five secrets */
function clueText(id){const v=S.g.v,n=v.nm;
 if(id==='name')return tx(['它的真名是{t}。','Its true name is {t}.'],{t:v.t});
 if(id==='weak')return tx(['它怕【{e}】。','It can’t stand {e}.'],{e:C.elem[v.weak].slice(0,2)});
 const x=v[id];return x?tx(['{n}{x}。','{n} {x}.'],{n,x}):''}

/* ================= 3 the table ================= */
/* S is what this phone knows. S.g is rebuilt from set + heroes + picks at any time. */
const S={screen:'home'};
function clearTable(){clearTimeout(S.botT);clearTimeout(S.askT);stopReveal();hush();if(S.room){try{S.room.close()}catch(e){}}
 for(const k of Object.keys(S))delete S[k];
 Object.assign(S,{screen:'home',kind:null,g:null,gno:1,set:null,heroes:[null,null],picks:[[],[]],cur:[0,0],steps:0,seen:[0,0],shown:[null,null],hold:0,me:0,
  ready:false,peer:null,room:null,net:{online:true,peers:{}},chat:[],bubbles:[null,null],foesAt:{},stepAt:{},guess:null,known:{},ask:null,fate:false})}

const STATKEYS=STATS;
/* everything that comes from the other phone passes through these three */
function cleanSet(x){x=x&&typeof x==='object'?x:{};const n=(v,d)=>v===0||v===1||v===2?v:d;
 return{seed:(Number(x.seed)>>>0)||1,mode:['coop','versus','shady'].includes(x.mode)?x.mode:'coop',len:n(x.len,0),diff:n(x.diff,1),chaos:n(x.chaos,1)}}
function cleanHero(h){h=h&&typeof h==='object'?h:{};const k=(o,v)=>has(o,v)?v:Object.keys(o)[0];
 const o={name:cut(h.name,12).trim()||'?',gender:cut(h.gender,12).trim(),race:k(C.races,h.race),cls:k(C.classes,h.cls),bg:k(C.bgs,h.bg),trait:k(C.traits,h.trait),flaw:k(C.flaws,h.flaw),goal:k(C.goals,h.goal),bio:cut(h.bio,80).trim(),pts:{},lang:h.lang==='en'?'en':'zh'};
 let left=4;for(const s of STATKEYS){const v=Math.max(0,Math.min(left,Math.floor(Number(h.pts&&h.pts[s])||0)));if(v)o.pts[s]=v;left-=v}
 o.look=Art.fixLook(h.look&&typeof h.look==='object'?h.look:{},o.race);return o}
function cleanPick(p){const n=v=>{v=Math.floor(Number(v));return v>=0&&v<=99?v:0};
 if(p===null||typeof p!=='object')return n(p);const o={i:n(p.i)};if(p.f)o.f=1;
 if(typeof p.x==='string')o.x=cut(p.x,60);
 for(const k of ['j','ev'])if(p[k]&&typeof p[k]==='object'&&!Array.isArray(p[k])){const s=JSON.stringify(p[k]);if(s.length<4000)o[k]=JSON.parse(s)}
 return o}

function deal(set,heroes,picks,seen){ // start, or start again from a save
 S.set=cleanSet(set);S.heroes=heroes.map(cleanHero);S.picks=(picks||[[],[]]).map(l=>(Array.isArray(l)?l:[]).map(cleanPick));
 S.cur=[0,0];S.steps=0;S.foesAt={};S.stepAt={};S.known={};S.shown=[null,null];S.bad=null;S.hold=0;S.guess=null;S.fate=false;S.viewKey=null;S.page=0;S.stamp=S.stamp||Date.now();
 S.g=new Game(S.set,S.heroes);S.heroes=S.g.P.map(p=>p.h);noteFoes(0);advance(true);
 S.seen=seen?seen.map(n=>Math.min(n|0,S.g.reports.length)):[0,0];S.screen='play'}
/* "Frenzied Moss wolf" is still a moss wolf */
const baseName=n=>{for(const k in C.biomes)for(const e of C.biomes[k].e)if(n[1].endsWith(e[1])&&n[0].endsWith(e[0]))return[e[0],e[1]];return n};
function noteFoes(from){const g=S.g;if(!g.b)return;for(let i=from;i<g.reports.length;i++){const r=g.reports[i];if(r.k==='battle'||r.same){const v=g.view();S.foesAt[i]=v;
  v.forEach(e=>{const n=baseName(e.n),k=n[1];S.known[k]={n,spr:e.spr,boss:e.boss,lab:e.lab,weak:e.weak||(S.known[k]&&S.known[k].weak)||null}})}}}
/* submit every step for which all needed picks are there */
function advance(quiet){
 const g=S.g;let moved=0;
 try{while(g.phase&&[0,1].every(i=>!g.phase.need[i]||S.picks[i].length>S.cur[i])){
   const ph=g.phase,c=[0,1].map(i=>ph.need[i]?S.picks[i][S.cur[i]++]:null),from=g.reports.length;
   for(const i of [0,1])if(S.shown[i]!=null){S.seen[i]=Math.max(S.seen[i],S.shown[i]+1);S.shown[i]=null}
   S.stepAt[from]={k:ph.k,t:c.map((x,i)=>x==null?null:pickText(ph,i,x)),same:c[0]!=null&&c[1]!=null&&idx(c[0])===idx(c[1])&&idx(c[0])!==99,need:ph.need.slice(),guess:quiet||!S.guess||c[1-S.me]==null?null:{hit:S.guess.j===idx(c[1-S.me])}};
   g.submit(c);S.steps++;moved++;noteFoes(from);S.guess=null;S.fate=false}}
 catch(e){console.error(e);S.bad='engine'}
 if(sharedRead())S.seen[0]=S.seen[1]=Math.max(...S.seen);
 return moved}
const idx=p=>typeof p==='number'?p:p.i;
const pickText=(ph,i,p)=>{const n=idx(p);if(n===99&&typeof p==='object')return{own:p.x||''};const o=ph.opts[i][n];return o?{t:o.t,a:o.a,ic:o.s||o.ic}:null};
const sharedRead=()=>S.kind==='same'&&S.heroes[0].lang===S.heroes[1].lang;
const viewer=()=>S.kind==='net'?S.me:S.kind==='same'?S.hold:0;
const picked=i=>!!(S.g&&S.g.phase&&S.g.phase.need[i]&&S.picks[i].length>S.cur[i]);
const waits=i=>!!(S.g&&S.g.phase&&S.g.phase.need[i]&&S.picks[i].length<=S.cur[i]);

function pick(i,p){ // the only way a choice is made on this phone
 if(!waits(i)||S.bad)return;p=cleanPick(p);
 const ev=hostScene(i);if(ev)p=cleanPick({...(typeof p==='number'?{i:p}:p),ev});
 S.picks[i].push(p);S.fate=false;closeSheet();
 advance();save();send();render();botTurn()}
function botTurn(){ // the stand-in partner thinks for a moment
 if(S.kind!=='solo'||S.botT||!waits(1)||waits(0))return;const step=S.steps;
 S.botT=setTimeout(()=>{S.botT=0;if(S.kind!=='solo'||S.steps!==step||!waits(1))return;S.picks[1].push(cleanPick(Bot.pick(S.g,1)));advance();save();render();botTurn()},S.quick?0:500+Math.random()*700)}

const saveId=()=>S.kind==='net'?'r-'+S.code:'l-'+S.stamp;
function save(){if(!S.g)return;const id=saveId(),g=S.g;
 try{Net.save(id,{v:VERSION,id,sig:g.sig(),steps:S.steps,kind:S.kind,code:S.code||null,seat:S.me+1,gno:S.gno,set:S.set,heroes:S.heroes,picks:S.picks,seen:S.seen,stamp:S.stamp,at:Date.now(),act:g.act,done:g.over?g.over.k:null})}catch(e){}
 store.here(id)}
function saves(){try{return(Net.list()||[]).filter(x=>x&&x.id&&x.v===VERSION&&Array.isArray(x.heroes))}catch(e){return[]}}
function dropSave(id){try{Net.drop(id)}catch(e){}}
function resume(id){let d=null;try{d=Net.load(id)}catch(e){}
 if(!d||d.v!==VERSION||!d.set){toast(t('这个存档打不开了','That save can’t be opened any more'));return false}
 clearTable();S.kind=['net','same','solo'].includes(d.kind)?d.kind:'solo';S.code=d.code;S.me=d.kind==='net'&&d.seat===2?1:0;S.gno=d.gno||1;S.stamp=d.stamp;S.ready=true;
 deal(d.set,d.heroes,d.picks,d.seen);
 if(S.bad||(d.steps===S.steps&&d.sig!==S.g.sig())){clearTable();store.here(null);toast(t('游戏更新过了，这一局接不上了','The game has been updated, so this adventure can’t go on'));return false}
 if(S.kind==='net')connect();render();botTurn();return true}

/* ================= 4 the room ================= */
async function connect(force){
 S.netErr=null;S.linking=true;render();
 const code=S.code,stay=()=>S.code===code&&S.kind==='net';
 try{
  const room=await Net.open({code,seat:S.me+1,force:!!force,token:Net.token(),state:seatState(),onPeer:(seat,st)=>{if(stay())onPeer(seat,st)},
   onStatus:x=>{if(!stay())return;S.net={online:x.online!==false,peers:x.peers||{}};render()},onError:k=>{if(!stay())return;if(k==='version')S.oldVersion=true;else S.netErr=k;render()}});
  if(!stay()){room.close();return}
  S.room=room;S.linking=false;adopt(room.previous);
  for(const s of [1,2,3])if(s!==S.me+1){const st=room.peer(s);if(st)onPeer(s,st)}
  send();render();
 }catch(e){if(!stay())return;S.linking=false;S.netErr=(e&&e.kind)||'offline';if(!e||!e.kind)console.warn(e);render()}}
/* our own earlier state, found on the server: another tab or a cleared phone */
function adopt(p){if(!p||typeof p!=='object')return;const no=Math.floor(p.g)||1;
 if(p.hero&&!S.heroes[S.me])S.heroes[S.me]=cleanHero(p.hero);if(p.set&&S.me===0&&!S.set)S.set=cleanSet(p.set);
 for(const [k,f] of [['chat','chatC'],['emo','emoC'],['ask','askC']])S[f]=Math.max(S[f]||0,(p[k]&&p[k].c)|0);
 if(no>S.gno&&S.g){S.g=null;S.screen='lobby'}
 if(no>S.gno||(no===S.gno&&!S.g)){S.gno=no;S.ready=!!p.ready;S.back=Array.isArray(p.picks)?p.picks.map(cleanPick):[]}
 else if(no===S.gno&&S.g&&Array.isArray(p.picks)&&p.picks.length>S.picks[S.me].length){S.picks[S.me]=p.picks.map(cleanPick);advance(true);S.seen[S.me]=S.g.reports.length-1}}
function seatState(){const o={v:VERSION,r:RULES,g:S.gno,hero:S.heroes[S.me],ready:!!S.ready,picks:S.g?S.picks[S.me]:S.back||[],sig:S.g?[S.steps,S.g.sig()]:null,chat:S.myChat||null,emo:S.myEmo||null,ask:S.ask?{c:S.ask.c,x:S.ask.x,step:S.steps}:null};
 if(S.me===0)o.set=S.set;return o}
function send(){if(S.room)try{S.room.set(seatState())}catch(e){console.warn(e)}}

function onPeer(seat,st){
 if(!st||typeof st!=='object')return;
 if(seat===3){S.ai=cleanHost(st);hostAnswer();render();return}
 if(seat!==2-S.me)return;const you=1-S.me;
 S.oldVersion=st.r!==RULES;if(S.oldVersion){render();return}
 const p={g:Math.max(1,Math.floor(st.g)||1),ready:!!st.ready,hero:st.hero?cleanHero(st.hero):null,set:st.set?cleanSet(st.set):null,picks:Array.isArray(st.picks)?st.picks.slice(0,2000).map(cleanPick):[],sig:Array.isArray(st.sig)?st.sig:null};
 const news=(k,n)=>{const c=(st[k]&&st[k].c)|0,first=S['got_'+k]==null;const fresh=!first&&c>S['got_'+k];S['got_'+k]=Math.max(c,S['got_'+k]||0);return fresh};
 S.peer=p;
 if(news('chat')&&typeof st.chat.t==='string'){const x=cut(st.chat.t,80).trim();if(x){S.chat.push([you,x]);bubble(you,x)}}
 if(news('emo'))react(you,st.emo.e|0);
 if(p.g===S.gno){
  if(!S.g){S.heroes[you]=p.hero;if(you===0)S.set=p.set;tryStart()}
  else{const mine=S.picks[you];
   if(p.picks.length>mine.length){for(let n=mine.length;n<p.picks.length;n++)mine.push(p.picks[n]);if(advance())save()}
   if(!S.steps&&!p.picks.length&&!S.picks[S.me].length&&(!p.ready||JSON.stringify(p.hero)!==JSON.stringify(S.heroes[you]))){S.g=null;S.heroes[you]=p.hero;S.screen='lobby';tryStart()}
   if(p.sig&&S.g&&p.sig[0]===S.steps&&S.steps&&p.sig[1]!==S.g.sig())S.bad='sig';}}
 else if(p.g>S.gno&&!S.g){S.gno=p.g;S.ready=false;S.heroes[you]=p.hero;if(you===0)S.set=p.set;send()}
 render()}
function tryStart(){ // both phones reach the same answer on their own
 if(S.g||!S.ready||!S.peer||!S.peer.ready||S.peer.g!==S.gno||!S.set||!S.heroes[0]||!S.heroes[1])return;
 const back=S.back||[],theirs=S.peer.picks,picks=S.me===0?[back,theirs]:[theirs,back];S.back=null;S.stamp=Date.now();
 deal(S.set,S.heroes,picks,back.length?[1e6,1e6]:null);if(back.length)S.seen=S.seen.map(n=>Math.max(0,n-1));
 closeSheet();save();send()}
const here=seat=>{const age=S.net.peers[seat];return typeof age==='number'&&age<25000};

/* the live host: an optional third seat */
function cleanHost(st){const str=(x,n)=>typeof x==='string'?cut(x,n):'',pr=(x,n)=>Array.isArray(x)&&x.length>=2?[str(x[0],n),str(x[1],n)]:null;
 return{name:str(st.name,20),g:st.g,say:(Array.isArray(st.say)?st.say:[]).slice(-20).map(s=>s&&{r:s.r|0,t:pr(s.t,400)}).filter(s=>s&&s.t),ans:st.ans&&typeof st.ans==='object'?st.ans:null,ev:(Array.isArray(st.ev)?st.ev:[]).slice(0,12).filter(e=>e&&typeof e==='object'&&e.id!=null)}}
const hostHere=()=>!!(S.kind==='net'&&S.ai&&here(3)&&S.ai.g===S.gno);
function hostScene(i){if(i!==0||S.me!==0||!hostHere()||S.g.phase.k!=='path')return null;const used=new Set(S.picks[0].map(p=>p&&p.ev&&String(p.ev.id)));return S.ai.ev.find(e=>!used.has(String(e.id)))||null}
function ownWords(i,x,f){ // own idea: ask the live host first, if there is one
 x=cut(x,60).trim();if(!x||!waits(i))return;
 if(!hostHere()){pick(i,{i:99,x,f:f?1:0});return}
 S.askC=(S.askC||0)+1;S.ask={c:S.askC,x,f:f?1:0,i};send();closeSheet();render();
 S.askT=setTimeout(()=>askDone(null),25000);hostAnswer()}
function hostAnswer(){const a=S.ask,r=S.ai&&S.ai.ans;if(a&&r&&r.p===a.i&&r.c===a.c)askDone(r.j)}
function askDone(j){clearTimeout(S.askT);const a=S.ask;if(!a)return;S.ask=null;const p={i:99,x:a.x};if(a.f)p.f=1;if(j&&typeof j==='object')p.j=j;pick(a.i,p)}

/* talk */
const REACT=[['哈哈哈','Ha ha!'],['漂亮！','Nice one!'],['天哪','Oh no'],['对不起','Sorry!'],['认真的？','Seriously?'],['抱一下','Hug'],['冲！','Let’s go!'],['我有个主意','I have an idea']];
const NUDGE=8;
function bubble(i,s,cls){S.bubbles[i]={s,cls:cls||'',at:Date.now()};clearTimeout(S['bubT'+i]);S['bubT'+i]=setTimeout(()=>{if(S.bubbles)S.bubbles[i]=null;if(S.screen==='play'||S.screen==='lobby')render()},7000);render()}
function react(i,e){if(e===NUDGE){bubble(i,t('快来选！','Your turn!'),'nudge');try{navigator.vibrate&&navigator.vibrate(120)}catch(x){}return}
 if(REACT[e])bubble(i,pair(REACT[e]),'react')}
function sayChat(s){s=cut(s,80).trim();if(!s)return;S.chatC=(S.chatC||0)+1;S.myChat={c:S.chatC,t:s};S.chat.push([S.me,s]);S.chat=S.chat.slice(-30);bubble(S.me,s);send()}
function sayEmo(e){S.emoC=(S.emoC||0)+1;S.myEmo={c:S.emoC,e};if(e!==NUDGE)bubble(S.me,pair(REACT[e]),'react');send()}

/* reading aloud */
const canSpeak='speechSynthesis'in window;
function hush(){if(canSpeak)try{speechSynthesis.cancel()}catch(e){}}
function speak(s){if(!canSpeak||!prefs.speak||!s)return;hush();try{const u=new SpeechSynthesisUtterance(s);u.lang=L?'en-US':'zh-CN';const v=speechSynthesis.getVoices().find(v=>v.lang&&v.lang.replace('_','-').toLowerCase().startsWith(L?'en':'zh'));if(v)u.voice=v;speechSynthesis.speak(u)}catch(e){}}

/* ================= 5 small screens ================= */
const DRAW={};
function render(){
 if(S.screen!=='play'&&S.screen!=='maker'){L=prefs.lang==='en'?1:0}
 document.documentElement.lang=L?'en':'zh-CN';
 if(app.dataset.at!==S.screen){app.dataset.at=S.screen;app._h=null;app.innerHTML='';window.scrollTo(0,0);S.guard=Date.now()+300}
 DRAW[S.screen]();drawSheet()}
const langSwitch=()=>`<div class="lang" role="group" aria-label="语言 Language">${btn('lang','中文',{v:'zh',on:!L,c:'chip'})}${btn('lang','English',{v:'en',on:!!L,c:'chip'})}</div>`;
const backBar=(a,label)=>`<div class="topbar">${btn(a,label,{c:'link'})}${langSwitch()}</div>`;
const slip=(a,v,on,head,sub,extra)=>btn(a,`<span class="slip-t"><b>${head}</b>${sub?`<small>${sub}</small>`:''}</span>${extra||''}`,{v,on,c:'slip pickme'});

DRAW.home=()=>{
 const l=saves();
 put(app,`<div class="home"><div class="poster">${Art.poster()}</div>
 <div class="home-top">${langSwitch()}</div>
 <main class="home-in"><h1 class="logo"><span>${t('歧路双骰','Forked Dice')}</span></h1>
 <p class="lead">${t('两个人，两部手机，一条总在分岔的路。每件事都要掷了骰子才算数。','Two people, two phones, and a road that keeps forking. Nothing counts until it’s rolled.')}</p>
 <div class="stack">
 ${btn('new',t('开一个房间','Start a room'),{v:'net',c:'btn main'})}
 ${btn('go',t('输入房间号','Join with a code'),{v:'join'})}
 <div class="two">${btn('new',t('共用一部手机','Share one phone'),{v:'same',c:'btn ghost'})}${btn('new',t('先自己试玩','Try it alone'),{v:'solo',c:'btn ghost'})}</div></div>
 ${l.length?`<section class="saves"><h2>${t('继续上次的冒险','Pick up where you left off')}</h2>${l.map(saveRow).join('')}</section>`:''}
 <div class="two">${btn('open',t('怎么玩','How to play'),{v:'how',c:'link'})}${btn('open',t('设置','Settings'),{v:'menu',c:'link'})}</div></main></div>`)};
function saveRow(s){const hs=s.heroes.map(cleanHero),act=[t('第一幕','Act one'),t('第二幕','Act two'),t('第三幕','Act three')][s.act|0],kind={net:t('两部手机','two phones'),same:t('一部手机','one phone'),solo:t('试玩','solo')}[s.kind]||'';
 return`<div class="save">${btn('resume',`<span class="faces">${hs.map((h,i)=>`<i class="p${i}">${Art.figure(h,null,{crop:'head',pose:'idle',player:i})}</i>`).join('')}</span><span class="slip-t"><b>${esc(hs[0].name)}${t(' 和 ',' and ')}${esc(hs[1].name)}</b><small>${s.done?t('已经走完','finished'):act} · ${kind}${s.code?' · '+esc(s.code):''}</small></span>`,{v:s.id,c:'slip'})}${btn('drop',t('删除','Delete'),{v:s.id,c:'link small',name:t('删除这个存档','Delete this save')})}</div>`}

DRAW.rules=()=>{const s=S.set,row=(k,arr)=>`<div class="opts three">${arr.map((x,i)=>slip('set',k+':'+i,s[k]===i,pair(x[0]),pair(x[1]))).join('')}</div>`;
 put(app,`${backBar(S.back2lobby?'tolobby':'home',S.back2lobby?t('回到房间','Back to the room'):t('返回','Back'))}<main class="page"><h1>${t('这一局怎么玩','How do you want to play?')}</h1>
 <h2>${t('你们的关系','You two')}</h2><div class="opts">${MODES.map(m=>slip('set','mode:'+m[0],s.mode===m[0],pair(m[1]),pair(m[2]))).join('')}</div>
 <h2>${t('路有多长','Length')}</h2>${row('len',LENS)}
 <h2>${t('难度','Difficulty')}</h2>${row('diff',DIFFS)}
 <h2>${t('命运的脾气','Fate’s mood')}</h2>${row('chaos',CHAOS)}
 <div class="foot">${btn('rulesok',S.back2lobby?t('就这样','Done'):S.kind==='net'?t('开房间','Open the room'):t('去捏角色','Make your characters'),{c:'btn main'})}</div></main>`)};

DRAW.join=()=>{const e=S.netErr,why={missing:t('没有这个房间。看看房间号有没有打错？','No room with that code. Could there be a typo?'),full:t('这个房间已经有两个人了。','That room already has two players.'),offline:t('连不上网络。检查一下，再试一次。','Can’t reach the network. Check it and try again.'),version:t('你们两边的游戏版本不一样，刷新一下页面。','Your phones have different versions. Please refresh the page.'),denied:t('服务器没有答应，过一会儿再试。','The server said no. Try again in a little while.')}[e]||(e?t('没连上，再试一次。','That didn’t work. Try again.'):'');
 put(app,`${backBar('home',t('返回','Back'))}<main class="page narrow"><h1>${t('输入房间号','Enter the room code')}</h1>
 <p>${t('六个字母和数字，朋友那边能看到。也可以把整个链接粘贴进来。','Six letters and numbers from your friend’s screen. Pasting the whole link works too.')}</p>
 <label class="field"><span>${t('房间号','Room code')}</span><input data-in="code" value="${esc(S.typed||'')}" maxlength="120" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" class="code"></label>
 ${why&&!S.linking?`<p class="warn" role="alert">${why}</p>`:''}
 ${btn('join',S.linking?t('正在进门……','Opening the door…'):t('进房间','Join'),{c:'btn main',dis:S.linking})}</main>`)};

DRAW.lobby=()=>{
 const me=S.me,you=1-me,p=S.peer,set=S.set,on=here(you+1);
 const side=i=>{const h=S.heroes[i],mine=i===me,rd=mine?S.ready:p&&p.g===S.gno&&p.ready;
  return`<section class="guest p${i}">${bubbleHTML(i)}<div class="fig">${h?Art.figure(h,vis0(h),{crop:'full',pose:rd?'cheer':'idle',player:i,label:h.name}):`<div class="nobody" aria-hidden="true">?</div>`}</div>
  <h2>${h?esc(h.name):mine?t('你','You'):t('朋友','Your friend')}</h2><p>${h?`${pair(C.races[h.race].n)}${L?' ':''}${pair(C.classes[h.cls].n)}`:mine?t('还没有角色','No character yet'):on?t('正在捏角色','Making a character'):t('还没到','Not here yet')}</p>
  <p class="state ${rd?'yes':''}">${rd?t('准备好了','Ready'):mine?t('还没准备','Not ready yet'):on?t('在线','Here'):p?t('暂时离开了','Away for a moment'):t('等 TA 进来','Waiting to arrive')}</p></section>`};
 put(app,`${backBar('leave',t('离开','Leave'))}<main class="page lobby">
 <div class="ticket"><span>${t('房间号','Room code')}</span><strong class="code">${esc(S.code)}</strong>${btn('share',t('把链接发给朋友','Send the link'),{c:'btn '+(p?'ghost':'main')})}</div>
 ${netNote()}
 <div class="guests">${side(0)}${side(1)}</div>
 ${S.heroes[me]?`<div class="stack">${btn('ready',S.ready?t('等一下，我还没好','Wait, not yet'):t('准备好了','I’m ready'),{c:'btn '+(S.ready?'ghost':'main')})}${S.ready?`<p class="center">${S.peer&&S.peer.ready?'':t('等朋友也准备好，就出发。','You set off when your friend is ready too.')}</p>`:btn('make',t('改一改我的角色','Change my character'),{c:'btn ghost'})}</div>`
  :`<div class="stack">${btn('make',t('做我的角色','Make my character'),{c:'btn main'})}</div>`}
 ${set?`<div class="deal"><p>${modeName(set.mode)} · ${pair(LENS[set.len][1])} · ${pair(DIFFS[set.diff][0])} · ${pair(CHAOS[set.chaos][0])}${S.ai&&here(3)?` · <b>${t('现场主持人在座','A live host is at the table')}</b>`:''}</p>${me===0&&!S.ready?btn('rules',t('改规则','Change the rules'),{c:'link'}):''}</div>`:''}
 ${p?`<div class="words">${REACT.map((r,i)=>btn('emo',pair(r),{v:i,c:'chip'})).join('')}</div>`:''}</main>`)};
/* a hero before the first step, as the rules see it */
function vis0(h){try{const g=new Game({seed:1,mode:'coop',len:0,diff:1,chaos:0},[h,h]);return g.snap()[0]}catch(e){return null}}
function netNote(){
 if(S.oldVersion)return`<div class="note warn" role="alert">${t('两边的游戏版本不一样，刷新一下就好。','Your phones have different versions of the game. A refresh fixes it.')} ${btn('reload',t('刷新','Refresh'),{c:'chip'})}</div>`;
 if(S.bad)return`<div class="note warn" role="alert">${S.bad==='sig'?t('两边的故事对不上了，刷新一下就好，进度都在。','Your two stories have drifted apart. Please refresh, nothing is lost.'):t('这里卡住了，刷新一下就好，进度都在。','Something got stuck. Please refresh, nothing is lost.')} ${btn('reload',t('刷新','Refresh'),{c:'chip'})}</div>`;
 if(S.kind!=='net')return'';
 if(S.netErr==='taken'||S.netErr==='full')return`<div class="note warn" role="alert">${t('这个座位正在另一台设备上使用。','This seat is in use on another device.')} ${btn('relink',t('回到这里玩','Play here instead'),{c:'chip'})}</div>`;
 if(S.netErr)return`<div class="note" role="status">${t('没连上房间，可以先看着。','Not connected to the room. You can keep reading.')} ${btn('relink',t('重连','Reconnect'),{c:'chip'})}</div>`;
 if(!S.net.online)return`<div class="note" role="status">${t('网络断了，正在重连。可以继续看，选择会自动补发。','Connection lost, trying again. Keep reading, your choice will be sent by itself.')}</div>`;
 return''}

/* ================= 6 character maker ================= */
const NAMES=[['阿柒','小满','陆眠','南枝','老白','石头','半夏','云雀','铁蛋','温酒','十三','青团'],['Wren','Tobin','Mags','Juno','Pip','Hazel','Rook','Odd','Clementine','Bram','Sable','Fig']];
const GENDERS=[['女','Woman'],['男','Man'],['非二元','Non-binary'],['不说','Rather not say']];
const lookTabs=()=>Array.isArray(Art.LOOK)?Art.LOOK:Art.LOOK.tabs;
const anyKey=o=>pic(Object.keys(o));
function randomPts(cls){const o={};for(let n=0;n<4;n++){const s=n<2?C.classes[cls].main:pic(STATS);o[s]=(o[s]||0)+1}return o}
function randomHero(){const race=anyKey(C.races),cls=anyKey(C.classes),w=Math.random();
 return{name:pic(NAMES[L]),gender:pair(w<.45?GENDERS[0]:w<.9?GENDERS[1]:GENDERS[2]),race,cls,bg:anyKey(C.bgs),trait:anyKey(C.traits),flaw:anyKey(C.flaws),goal:anyKey(C.goals),bio:'',pts:randomPts(cls),look:Art.randomLook(race),lang:L?'en':'zh'}}
const heroKey=i=>S.kind==='same'&&i?'hero2':'hero';
function openMaker(i,h){L=(h?h.lang==='en':prefs.lang==='en')?1:0;S.m={i,h:h?JSON.parse(JSON.stringify(h)):randomHero(),tab:'who',sub:0,undo:[],fresh:!h,last:!h&&store.get(heroKey(i))};S.screen='maker';render()}
const M=()=>S.m;
function change(f){const m=S.m;m.undo.push(JSON.stringify(m.h));if(m.undo.length>60)m.undo.shift();f(m.h);m.h.look=Art.fixLook(m.h.look,m.h.race);render()}
const chips=(k,arr)=>`<div class="chips">${arr.map(([v,label,on])=>btn(k,label,{v,on,c:'chip'})).join('')}</div>`;
const statTotal=(h,s)=>1+(C.classes[h.cls].s[s]||0)+(C.races[h.race].s[s]||0)+(C.bgs[h.bg].s[s]||0)+(h.pts[s]||0);
const statBonus=o=>Object.keys(o.s).map(s=>`${statN(s)} +${o.s[s]}`).join(t('，',', '));
const startSkills=cls=>[1,2].map(n=>C.pool[cls]+n);

const TABS=[['who',['身份','Who']],['craft',['本领','Craft']],['heart',['性格','Heart']],['look',['模样','Looks']]];
const PANEL={
 who:h=>`<label class="field"><span>${t('名字','Name')}</span><input data-in="name" value="${esc(h.name)}" maxlength="12" autocomplete="off" spellcheck="false"></label>
  <h2>${t('性别','Gender')}</h2>${chips('gender',GENDERS.map(g=>[g[L],pair(g),GENDERS.some(x=>x===g)&&g.includes(h.gender)]))}
  <label class="field"><span>${t('或者自己写','Or in your own words')}</span><input data-in="gender" value="${GENDERS.some(g=>g.includes(h.gender))?'':esc(h.gender)}" maxlength="12" autocomplete="off"></label>
  <h2>${t('种族','People')}</h2><div class="opts two-up">${Object.keys(C.races).map(k=>slip('race',k,h.race===k,pair(C.races[k].n),`${pair(C.races[k].d)}${t('。','. ')}${statBonus(C.races[k])}`)).join('')}</div>`,
 craft:h=>`<h2>${t('职业','Class')}</h2><div class="opts two-up">${Object.keys(C.classes).map(k=>{const c=C.classes[k];return slip('cls',k,h.cls===k,pair(c.n),t(`靠${statN(c.main)}吃饭，${c.hp} 点生命`,`Lives by ${statN(c.main)}, ${c.hp} health`))}).join('')}</div>
  <div class="teach"><h3>${t(`${pair(C.classes[h.cls].n)}一开始会的`,`A ${pair(C.classes[h.cls].n)} starts with`)}</h3>${startSkills(h.cls).map(id=>`<p><b>${pair(SK[id].n)}</b> <em class="el ${SK[id].e}">${pair(C.elem[SK[id].e])}</em><br>${esc(skillWords(id,1,null))}</p>`).join('')}</div>
  <h2>${t('来历','Background')}</h2><div class="opts">${Object.keys(C.bgs).map(k=>{const b=C.bgs[k];return slip('bg',k,h.bg===k,pair(b.n),`${esc(pair(b.call))}${t('。','. ')}${statBonus(b)}${t('，',', ')}${t(`带 ${10+(b.g||0)} 金币`,`${10+(b.g||0)} gold`)}${b.p?t(`，多 ${b.p} 瓶药`,`, ${b.p} extra potion${b.p>1?'s':''}`):''}${b.b?t('，一颗炸弹',', a bomb'):''}`)}).join('')}</div>
  <h2>${t('分 4 点本事','Spend 4 points')}</h2><p class="points">${t(`还剩 <b>${4-ptsUsed(h)}</b> 点`,`<b>${4-ptsUsed(h)}</b> left`)}</p>
  <div class="stats">${STATS.map(s=>`<div class="stat"><span class="ic">${icon(s,28)}</span><span class="slip-t"><b>${statN(s)}${C.classes[h.cls].main===s?` <em class="mainstat">${t('主属性','main')}</em>`:''}</b><small>${pair(STAT_HELP[s])}</small></span>${btn('pt','−',{v:s+'-',c:'step',dis:!h.pts[s],name:t(`${statN(s)}减一`,`Less ${statN(s)}`)})}<output>${statTotal(h,s)}</output>${btn('pt','+',{v:s+'+',c:'step',dis:ptsUsed(h)>=4,name:t(`${statN(s)}加一`,`More ${statN(s)}`)})}</div>`).join('')}</div>`,
 heart:h=>`<h2>${t('性子','Temperament')}</h2>${chips('trait',Object.keys(C.traits).map(k=>[k,`${pair(C.traits[k].n)} <small>${statN(C.traits[k].s)} +2</small>`,h.trait===k]))}<p class="hint">${t('掷这一项的骰子时会多 2 点。','You add 2 when you roll for that stat.')}</p>
  <h2>${t('毛病','Flaw')}</h2>${chips('flaw',Object.keys(C.flaws).map(k=>[k,pair(C.flaws[k].n),h.flaw===k]))}<p class="hint">${t('路上会时不时发作，好坏都有。','It shows up along the way, for better and worse.')}</p>
  <h2>${t('心愿','Goal')}</h2>${chips('goal',Object.keys(C.goals).map(k=>[k,pair(C.goals[k].n),h.goal===k]))}<p class="hint">${t('走到最后，故事会告诉你有没有实现。','The ending tells you whether it came true.')}</p>
  <label class="field"><span>${t('关于这个人，再说一句（80 字以内）','One more thing about them (up to 80 characters)')}</span><textarea data-in="bio" maxlength="80" rows="2">${esc(h.bio)}</textarea></label>`,
 look:h=>{const T=lookTabs(),m=S.m,tab=T[m.sub]||T[0];
  return`<div class="chips tabs2">${T.map((x,i)=>btn('sub',pair(x.n),{v:i,on:i===m.sub,c:'chip'})).join('')}</div>${btn('dicetab',t(`只重掷“${pair(tab.n)}”`,`Reroll “${pair(tab.n)}” only`),{c:'btn ghost slim'})}${tab.parts.map(p=>lookPart(p,h)).join('')}`}};
const ptsUsed=h=>STATS.reduce((a,s)=>a+(h.pts[s]||0),0);
function lookPart(p,h){const now=h.look[p.key],at=p.opts.findIndex(o=>o.v===now),name=o=>o?pair(o.n):'';
 if(p.type==='step')return`<div class="part"><h2>${pair(p.n)}</h2><div class="stepper">${btn('look','−',{v:p.key+':'+(at-1),c:'step',dis:at<=0,name:t(pair(p.n)+'小一点','Less '+pair(p.n))})}<output>${name(p.opts[at])}</output>${btn('look','+',{v:p.key+':'+(at+1),c:'step',dis:at>=p.opts.length-1,name:t(pair(p.n)+'大一点','More '+pair(p.n))})}</div></div>`;
 if(p.type==='color')return`<div class="part"><h2>${pair(p.n)}<small>${name(p.opts[at])}</small></h2><div class="swatches">${p.opts.map((o,i)=>`<button type="button" data-a="look" data-v="${esc(p.key+':'+i)}" class="swatch" aria-pressed="${i===at}" aria-label="${esc(pair(p.n)+t('：',': ')+name(o))}" style="${o.c?`--c:${o.c};--c2:${o.c2||o.c}`:''}">${o.c?'':t('无','None')}</button>`).join('')}</div></div>`;
 return`<div class="part"><h2>${pair(p.n)}</h2>${chips('look',p.opts.map((o,i)=>[p.key+':'+i,name(o),i===at]))}</div>`}

DRAW.maker=()=>{const m=S.m,h=m.h,c=C.classes[h.cls];
 if(!app.querySelector('.maker'))app.innerHTML=`<div class="maker"><div class="mk-left"><div class="mk-bar"></div><div class="mk-fig"></div><div class="mk-tools"></div></div><div class="mk-right"><div class="mk-tabs"></div><main class="mk-panel"></main></div><div class="mk-foot"></div></div>`;
 const q=x=>app.querySelector(x);
 put(q('.mk-bar'),`${btn('makerback',t('返回','Back'),{c:'link'})}${langSwitch()}`);
 drawMakerFigure();
 put(q('.mk-tools'),`${btn('diceall',t('全部重掷','Reroll all'),{c:'chip'})}${btn('undo',t('撤销','Undo'),{c:'chip',dis:!m.undo.length})}${m.last?btn('lasthero',t(`用上次的 ${esc(cleanHero(m.last).name)}`,`Use ${esc(cleanHero(m.last).name)} again`),{c:'chip hot'}):''}`);
 put(q('.mk-tabs'),TABS.map(x=>btn('tab',pair(x[1]),{v:x[0],on:m.tab===x[0],c:'tab'})).join(''));
 if(put(q('.mk-panel'),PANEL[m.tab](h))&&m.scroll){m.scroll=false;const y=q('.mk-right').getBoundingClientRect().top+scrollY-q('.mk-left').offsetHeight;if(innerWidth<760&&scrollY>y)scrollTo(0,Math.max(0,y))}
 put(q('.mk-foot'),btn('makerok',S.kind==='same'?(m.i?t('第二位好了，出发','Player two is done, let’s go'):t('第一位好了','Player one is done')):t('就是 TA 了','That’s the one'),{c:'btn main'}))};
function drawMakerFigure(){const m=S.m,h=m.h,box=app.querySelector('.mk-fig');if(!box)return;let ch;try{ch=cleanHero(h)}catch(e){return}
 put(box,`<div class="fig p${m.i}">${Art.figure(ch,vis0(ch),{crop:closeUp()?'bust':'full',pose:'idle',player:m.i,label:ch.name})}</div>
 <div class="mk-say">${S.kind==='same'?`<p class="turn p${m.i}">${m.i?t('第二位玩家','Player two'):t('第一位玩家','Player one')}</p>`:''}<b>${esc(ch.name)}</b><span>${pair(C.races[ch.race].n)}${L?' ':''}${pair(C.classes[ch.cls].n)}</span><small>${esc(tx(['{b}，{t}，{f}','{b}. {t}, {f}'],{b:C.bgs[ch.bg].n,t:C.traits[ch.trait].n,f:C.flaws[ch.flaw].n}))}</small></div>`)}
/* face and hair are shown closer, except tails and wings */
const closeUp=()=>{const m=S.m,x=lookTabs()[m.sub];return m.tab==='look'&&x&&['face','hair','details'].includes(x.id)&&!/^(tail|wings):/.test(m.touched||'')};
function makerDone(){const m=S.m,h=cleanHero({...m.h,name:cut(m.h.name,12).trim()||pic(NAMES[L]),lang:L?'en':'zh'});store.set(heroKey(m.i),h);S.heroes[m.i]=h;S.m=null;
 if(S.kind==='net'){S.screen='lobby';S.ready=false;send();tryStart();render();return}
 if(S.kind==='same'&&m.i===0){S.screen='handoff';render();return}
 if(S.kind==='solo'){const o=randomHero();while(o.name===h.name)o.name=pic(NAMES[L]);S.heroes[1]=cleanHero(o)}
 S.set.seed=newSeed();S.stamp=Date.now();deal(S.set,S.heroes);save();render()}
const newSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0]||7;
DRAW.handoff=()=>put(app,`<main class="cover p1"><div class="cover-in"><h1>${t('换人','Swap')}</h1><p>${t(`${esc(S.heroes[0].name)} 好了。把手机交给第二位玩家。`,`${esc(S.heroes[0].name)} is ready. Hand the phone to player two.`)}</p>${btn('second',t('我是第二位','I’m player two'),{c:'btn main'})}</div></main>`);

/* ================= 7 play ================= */
/* What this phone shows right now: a report to read, a question, a "pass the phone" cover, or the end.
   A short report shares the screen with the question that follows it, so fights and small steps flow. */
const says=r=>r.lines.filter(l=>l.k==='say');
function joins(r,ph){
 if(r.same||r.k==='battle')return ph.k==='battle'&&(r.same||says(r).length<=2);
 return r.k==='mini'&&says(r).length<2&&!r.lines.some(l=>l.k==='versus'||l.k==='roll'||l.c==='wild')}
function view(){const g=S.g,w=viewer(),n=g.reports.length,ph=g.phase,s=S.seen[w];
 const join=ph&&s===n-1&&joins(g.reports[n-1],ph);
 if(s<n&&!join)return{k:'report',i:s,r:g.reports[s],w};
 if(!ph)return{k:'end',w};
 if(S.kind==='same'){const first=[0,1].find(waits);
  if(first!=null&&first!==w){if(sharedRead()&&!ph.duel&&['battle','loot','level','shop'].includes(ph.k)){S.hold=first;/* nothing secret here, so no cover */return view()}return{k:'cover',to:first,w}}}
 return{k:'ask',i:join?n-1:null,r:join?g.reports[n-1]:null,ph,w}}

DRAW.play=()=>{
 const v=view();L=S.kind==='same'?(S.heroes[v.k==='cover'?v.to:v.w].lang==='en'?1:0):prefs.lang==='en'?1:0;document.documentElement.lang=L?'en':'zh-CN';
 if(v.k==='end'){S.screen='end';return render()}
 if(!app.querySelector('.play'))app.innerHTML=`<div class="play"><header class="hud">${[0,1].map(i=>`<button type="button" class="seat p${i}" data-a="open" data-v="hero:${i}"><span class="head"></span><span class="who-line"></span><span class="hp"><i></i><em></em></span><span class="strip"></span></button><div class="bub b${i}" aria-live="polite"></div>`).join('')}</header>
  <div class="table"><div class="left"><div class="notes"></div><section class="stage"></section><section class="foes"></section></div>
  <main class="tale"><div class="lines"></div><div class="live"></div><div class="ask"></div><div class="foot"></div></main></div><div class="coverbox"></div></div>`;
 const q=x=>app.querySelector(x),key=[v.k,v.k==='report'?v.i:S.steps,v.k==='cover'?v.to:v.w,S.page||0].join(':'),fresh=key!==S.viewKey;
 if(fresh){S.viewKey=key;S.guard=Date.now()+300;stopReveal();S.fate=false;hush();if(S.sheet&&S.sheet.k==='own')S.sheet=null}
 put(q('.coverbox'),v.k==='cover'?`<div class="cover p${v.to}"><div class="cover-in">${Art.figure(S.heroes[v.to],S.g.snap()[v.to],{crop:'bust',pose:'idle',player:v.to})}<h1>${t(`把手机交给 ${esc(nameOf(v.to))}`,`Pass the phone to ${esc(nameOf(v.to))}`)}</h1><p>${t('另一位先别偷看。','No peeking, the other one.')}</p>${btn('mine',t(`我是 ${esc(nameOf(v.to))}`,`I’m ${esc(nameOf(v.to))}`),{v:v.to,c:'btn main'})}</div></div>`:'');
 q('.play').classList.toggle('covered',v.k==='cover');
 if(v.k==='cover'){if(fresh)focusOn('.cover .btn');return}
 const g=S.g,ph=v.ph,fight=v.k==='ask'?ph.k==='battle':!!(v.r.same||v.r.k==='battle'),r=v.r;
 if(v.k==='ask'&&v.i!=null)S.shown[v.w]=v.i;
 q('.play').classList.toggle('fight',fight);q('.play').classList.toggle('big',v.k==='ask'&&!!ph.big);
 drawHud(v,fight);put(q('.notes'),netNote());drawStage(v,fight,fresh);
 const lines=v.k==='report'?reportHTML(r,v.i,v.w):r?recapHTML(r,v.i,v.w,ph):'';
 const box=q('.lines');if(put(box,lines)){if(fresh)startReveal(box,v.k==='ask');else showAll(box)}
 put(q('.live'),r&&S.ai?S.ai.say.filter(s=>s.r===v.i).map(s=>`<p class="host live-host"><small>${esc(S.ai.name||t('现场主持人','Live host'))}${t(' 说',' says')}</small>${esc(pair(s.t))}</p>`).join(''):'');
 put(q('.ask'),v.k==='ask'?askHTML(v,ph):'');drawFoot();
 if(fresh){scrollTo(0,0);const h=q('.tale h1')||q('.tale h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}
  if(prefs.speak)speak(v.k==='report'?[tx(r.title,r.ta),...pages(r)[S.page||0].filter(l=>l.k==='say').map(l=>tx(l.t,l.a))].join(L?' ':'。'):[ph.title&&tx(ph.title,ph.ta),...ph.text.map(l=>tx(l.t,l.a))].filter(Boolean).join(L?' ':'。'))}};
const focusOn=x=>{const n=app.querySelector(x);if(n)n.focus({preventScroll:true})};
function drawFoot(){const b=app.querySelector('.foot');if(!b||!S.viewKey)return;const rep=S.viewKey.startsWith('report');
 put(b,rep?btn('next',S.rv&&!S.rv.done?t('跳过','Skip'):t('继续','Continue'),{c:'btn main go'}):'')}

/* ---- the two heroes on top ---- */
const snapOf=v=>v.k==='report'?v.r.snap:S.g.snap();
const num=(k,n,label)=>`<span class="n-${k}">${icon(k,16)}<b>${n}</b><span class="sr">${label}</span></span>`;
function drawHud(v,fight){const sn=snapOf(v),g=S.g,live=v.k==='ask';
 [0,1].forEach(i=>{const s=sn[i],el=app.querySelector(`.seat.p${i}`),q=x=>el.querySelector(x),h=S.heroes[i];
  put(q('.head'),Art.figure(h,s,{crop:'head',pose:s.hp<=0?'down':'idle',player:i}));
  const you=S.kind!=='same'&&i===v.w;
  put(q('.who-line'),`<b>${esc(h.name)}</b>${live&&picked(i)?`<em class="ok">${icon('check',16)}<span class="sr">${t('选好了','has chosen')}</span></em>`:live&&waits(i)&&S.kind!=='same'&&!you?`<em class="think"><span class="sr">${t('在想','is thinking')}</span><i></i><i></i><i></i></em>`:S.kind==='same'&&live&&i===v.w?`<em class="ok">${t('轮到你','Your turn')}</em>`:you?`<em>${t('你','You')}</em>`:''}`);
  const pc=Math.max(0,Math.min(100,100*s.hp/s.max));q('.hp i').style.width=pc+'%';q('.hp').classList.toggle('low',pc<35);
  put(q('.hp em'),`<span class="sr">${t('生命','Health')} </span>${s.hp}/${s.max}`);
  const st=live&&fight?stWords(g.P[i].st):s.sh?[`${pair(ST.sh)} ${s.sh}`]:[];
  put(q('.strip'),fight?`<span class="en" title="">${icon('en',16)}<b>${s.en}/${s.men}</b><span class="sr">${t('能量','energy')}</span></span>${num('pot',s.pot,t('瓶药','potions'))}${s.bomb?num('bomb',s.bomb,t('颗炸弹','bombs')):''}${st.length?`<small>${st.join(' · ')}</small>`:''}`
   :num('gold',s.gold,t('金币','gold'))+num('fame',s.fame,t('名声','fame'))+num('fate',s.fate,t('命运','fate'))+num('pot',s.pot,t('瓶药','potions')));
  const b=S.bubbles[i];put(app.querySelector('.b'+i),b?`<div class="bubble p${i} ${b.cls}">${esc(b.s)}</div>`:'')})}
const bubbleHTML=i=>{const b=S.bubbles&&S.bubbles[i];return b?`<div class="bubble p${i} ${b.cls}">${esc(b.s)}</div>`:''};

/* ---- the picture ---- */
const sceneCache=new Map();
function scene(b,k,act){const id=[b,k,act,S.set.seed%97].join();if(!sceneCache.has(id)){if(sceneCache.size>24)sceneCache.clear();sceneCache.set(id,Art.scene(b,k,{seed:S.set.seed%97+act,act,people:false}))}return sceneCache.get(id)}
function drawStage(v,fight,fresh){
 const g=S.g,r=v.r,ask=v.k==='ask',art=fight?'battle':ask?v.ph.art:r.art,act=ask?g.act:r.act,bio=ask?g.biomes[g.act]:r.biome;
 const sn=snapOf(v),i=v.i,before=i>0?g.reports[i-1].snap:null,won=r&&r.lines.some(l=>l.k==='dm'&&l.s==='win');
 const duel=fight&&S.set.mode==='versus'&&g.b&&g.b.o.duel;
 const pose=k=>sn[k].hp<=0?'down':won?'cheer':before&&r&&r.snap[k].hp<before[k].hp?'hurt':r&&r.lines.some(l=>l.k==='roll'&&l.p===k&&l.nat===20)?'cheer':'idle';
 const foes=fight&&!duel?(ask?g.view():S.foesAt[i]||[]):[];
 const fig=k=>`<div class="fig p${k} ${pose(k)}">${Art.figure(S.heroes[k],sn[k],{crop:'full',pose:pose(k),player:k,label:nameOf(k)})}</div>`;
 const foe=e=>`<div class="foe ${e.hp<=0?'gone':''} ${e.boss?'boss':e.lab}">${Art.foe(e.spr,e)}</div>`;
 const secret=g.P[v.w].mission,tools=[btn('open',`${icon('codex',20)}<span>${t('见闻录','Codex')}</span>`,{v:'codex',c:'tool'}),secret&&(S.kind!=='same'||ask)?btn('open',`${icon('secret',20)}<span>${t('纸条','Note')}</span>`,{v:'secret',c:'tool'}):'',S.kind==='net'?btn('open',`${icon('talk',20)}<span>${t('说话','Talk')}</span>`,{v:'talk',c:'tool'}):'',btn('open',`${icon('menu',20)}<span>${t('菜单','Menu')}</span>`,{v:'menu',c:'tool'})].join('');
 const law=g.law,bt=C.biomes[bio],step=ask&&act===g.act?` ${Math.min(g.node+1,g.per)}/${g.per}`:'';
 put(app.querySelector('.stage'),`<div class="look"><div class="scene">${scene(bio,art,act)}</div><div class="cast ${fight?(duel?'duel':'fighting'):''}"><div class="heroes">${fig(0)}${fig(1)}</div>${foes.length?`<div class="mob n${foes.length}">${foes.map(foe).join('')}</div>`:''}</div></div><div class="bar">${btn('open',fight?`<b>${duel?t('决斗，','Duel, '):''}${t(`第 ${ask?v.ph.round:r.ta?r.ta.n:1} 回合`,`${duel?'round':'Round'} ${ask?v.ph.round:r.ta?r.ta.n:1}`)}</b><small>${pair(bt.n)} · ${pair(law.n)}</small>`:`<b>${pair(bt.n)}</b><small>${t(`第${'一二三'[act]}幕${step}`,`Act ${act+1}${step}`)} · ${pair(law.n)}</small>`,{v:'codex:laws',c:'where'})}<nav class="tools" aria-label="${t('工具','Tools')}">${tools}</nav></div>`);
 put(app.querySelector('.foes'),foes.map((e,n)=>{const was=before&&S.foesAt[i-1]?S.foesAt[i-1][n]:null;return e.hp<=0&&was&&was.hp<=0?'':foePlate(e,ask,was)}).join(''))}
function foePlate(e,ask,was){const pc=100*e.hp/e.max,a=was&&was.max===e.max?100*was.hp/was.max:pc,st=stWords(e.st);
 return`<div class="plate ${e.hp<=0?'gone':''}"><div class="p1l"><b>${esc(pair(e.n))}</b>${e.lab==='elite'?`<em>${t('强敌','tough')}</em>`:''}<span class="hp"><i style="width:${pc}%;--a:${a}%"></i><em>${e.hp<=0?t('倒下了','down'):`${e.hp}/${e.max}`}</em></span></div>
 ${e.hp>0?`<div class="p2l"><span>${t('怕','Weak to')} ${e.weak?`<em class="el ${e.weak}">${pair(C.elem[e.weak])}</em>`:'<em>???</em>'}</span>${ask&&e.in?`<span class="intent">${intent(e)}</span>`:''}${st.length?`<span class="st">${st.join(' · ')}</span>`:''}</div>${ask&&e.in&&e.in.say?`<p class="foesay">${txh(e.in.say.t,e.in.say.a)}</p>`:''}`:''}</div>`}
/* what a foe is about to do; the exact number only after studying it, and nothing in the great fog */
function intent(e){const x=e.in,k=x.k,to=who(x.t);if(k==='fog')return t('雾太大，看不清它要做什么','Too much fog to read it');
 const n=e.kn&&x.d?t(`，约 ${x.d} 点`,`, about ${x.d}`):'';
 return{hit:t(`要打 ${to}${n}`,`Will hit ${to}${n}`),heavy:t(`要重击 ${to}${n}！`,`Heavy blow at ${to}${n}!`),all:t(`要横扫你们俩${n}`,`Will sweep you both${n}`),charge:t('正在蓄力','Is gathering strength'),curse:t(`要骂 ${to}，让人虚弱`,`Will curse ${to}`),guard:t('要缩起来防守','Will guard'),heal:t('要给自己疗伤','Will heal itself')}[k]||'???'}

/* ---- reading a report ---- */
const HOSTLINE=(s,n)=>{const q=(C.hosts[prefs.host].q||{})[s];return q&&q.length?q[hash('h'+n)%q.length]:null};
const dieHTML=(n,color,nat)=>`<span class="die" data-n="${n}" data-c="${color}" data-t="${nat||0}">${Art.die(n,{color,nat})}</span>`;
const PCOL=['#ff7d5c','#5fe0cf'],LEMON='#ffe25a';
const ln=(d,cls,html)=>`<div class="ln wait ${cls}" data-d="${d}">${html}</div>`;
const signed=n=>n>0?'+'+n:String(n);
function chip([k,v,x]){ // one consequence
 const c=(cls,ic,s)=>`<span class="gain ${cls}">${ic?icon(ic,18):''}${s}</span>`,num=(ic,zh,en)=>c(v<0?'down':'up',ic,`${t(zh,en)} ${signed(v)}`);
 switch(k){
  case'h':return num('hp','生命','Health');case'g':return num('gold','金币','Gold');case'm':return num('fame','名声','Fame');case'f':return num('fate','命运','Fate');case'p':return num('pot','药','Potions');case'b':return num('bomb','炸弹','Bombs');case'sh':return num('sh','护盾','Shield');
  case'w':return c('up','bless',t(`祝福 ${signed(v)}，下次掷骰更稳`,`Blessing ${signed(v)}: better next roll`));case'c':return c('down','curse',t(`诅咒 ${signed(v)}，掷骰变难`,`Curse ${signed(v)}: harder rolls`));
  case'stat':return c(v<0?'down':'up',x,`${statN(x)} ${signed(v)}`);
  case'sk':return SK[x]?c('new','study',t(`学会【${pair(SK[x].n)}】`,`Learned ${pair(SK[x].n)}`)):'';case'up':return SK[x]?c('new','study',t(`【${pair(SK[x].n)}】升到 ${v} 级`,`${pair(SK[x].n)} is now rank ${v}`)):'';
  case'cond':return C.conds[x]?c('odd','cond',`${pair(C.conds[x].n)}<small>${pair(C.conds[x].d)}</small>`):'';case'relic':return C.relics[x]?c('new','relic',t(`得到信物【${pair(C.relics[x].n)}】`,`Keepsake: ${pair(C.relics[x].n)}`)):'';
  case'loot':return x&&x.sl?c('new','loot',`${t('捡到','Found')} ${gearHTML(x)}`):'';case'perk':{const p=C.perks.find(p=>p.id===x);return p?c('new','level',`${pair(p.n)}<small>${pair(p.d)}</small>`):''}}return''}
function lineHTML(r,l,n,w){
 switch(l.k){
  case'say':return ln(Math.min(1500,300+tx(l.t,l.a).length*(L?9:26)),'say '+(l.c||''),`<p>${txh(l.t,l.a)}</p>`);
  case'log':return ln(260,'log '+(l.c||''),`<p>${txh(l.t,l.a)}</p>`);
  case'dm':{const q=HOSTLINE(l.s,n);return q?ln(500,'host',`<p><small>${pair(C.hosts[prefs.host].n)}</small>${esc(pair(q))}</p>`):''}
  case'roll':{const big=l.nat===20?t('大成功！','Perfect!'):l.nat===1?t('大失败','Disaster'):l.ok?t('成了','It works'):t('没成','It doesn’t');
   return ln(1250,`roll ${l.ok?'ok':'no'} nat${l.nat||0}`,`${l.d2!=null?`<span class="die spare">${Art.die(l.d2,{color:'#b98a92'})}</span>`:''}${dieHTML(l.d,LEMON,l.nat)}<p>${who(l.p)} <span>${statN(l.s)}</span><strong class="after">${big}</strong><small class="after">${l.d} ${l.m<0?'−':'+'} ${Math.abs(l.m)} = ${l.d+l.m}${t('，需要 ',', needed ')}${l.dc}</small></p>`)}
  case'versus':return ln(1500,'versus',`<div class="vs"><span class="${l.a>l.b?'win':''}">${dieHTML(l.a,PCOL[0])}<b class="p0">${esc(nameOf(0))}</b></span><em>${t('对','vs')}</em><span class="${l.b>l.a?'win':''}">${dieHTML(l.b,PCOL[1])}<b class="p1">${esc(nameOf(1))}</b></span></div>`);
  case'd6':return ln(1200,'d6s',`${l.d.map(x=>`<span class="die6">${Art.d6(x)}</span>`).join('')}<b class="after">${l.d.reduce((a,b)=>a+b,0)}</b>`);
  case'gain':{const c=l.it.map(chip).join('');return c?ln(420,'gains',`${who(l.p)}${c}`):''}
  case'clue':return ln(900,'card clue',`${icon('clue',28)}<p><small>${t('你们知道了首领的一个秘密','You learn one of the villain’s secrets')}：${pair(C.clues[l.id]||'')}</small>${esc(clueText(l.id))}</p>`);
  case'lore':return C.secrets[l.i]?ln(900,'card lore',`${icon('lore',28)}<p><small>${t('世界的一个秘密','A secret of the world')}</small>${esc(pair(C.secrets[l.i]))}</p>`):'';
  case'combo':{const c=C.combos.find(c=>c.k===l.id);return c?ln(520,'combo',`<strong>${pair(c.n)}${t('！','!')}</strong><span>${l.nw?t('新发现的连携','A combo you just discovered'):t('你们的招式撞到了一起','Your moves meet')}</span>`):''}
  case'quest':{const q=C.quests[l.id];return q?ln(600,'card quest',`${icon('quest',28)}<p><small>${l.s?t('委托完成','Task done'):t('接下委托','New task')}</small>${pair(q.n)}${l.s?'':`<br><span>${pair(q.d)}</span>`}</p>`):''}
  case'met':{const m=C.cast[l.id];return m?ln(500,'card',`${icon('friend',28)}<p><small>${t('认识了一个人','Someone you know now')}</small>${pair(m.n)}</p>`):''}
  case'fac':{const f=C.factions[l.f];return f?ln(300,'mini',`<span class="gain ${l.v<0?'down':'up'}">${pair(f.n)}${t('对你们的看法 ',' think of you: ')}${signed(l.v)}</span>`):''}
  case'bond':return ln(300,'mini',`<span class="gain ${l.v<0?'down':'up'}">${icon('bond',18)}${t('羁绊','Bond')} ${signed(l.v)}</span>`);
  case'odds':return ln(500,'mini',`<span class="gain new">${who(l.p)} ${t('从此看得清胜算了','can now read the exact odds')}</span>`);
  case'secret':return l.p===w&&S.kind!=='same'?ln(700,'card secret',`${icon('secret',28)}<p><small>${t('只有你看得到的纸条','A note only you can see')}</small>${pair((C.missions.find(m=>m.id===l.id)||{n:''}).n)}</p>`):''}
 return''}

/* both choices, turned over together */
const REVEAL=new Set(['path','story','friend','meld','contest','chest','fork','gate','last','split','death','gamble','rest','main','realm','map','town']);
function revealHTML(i,small){const s=S.stepAt[i];if(!s||!REVEAL.has(s.k)||!s.t[0]||!s.t[1])return'';
 const say=p=>p.own!=null?`“${esc(p.own)}”`:txh(p.t,p.a);
 const verdict=s.same?t('想到一块儿了！','Great minds!'):s.k==='path'||s.k==='fork'||s.k==='gate'||s.k==='last'?t('意见不合，掷骰子','You disagree. Roll for it'):s.k==='meld'?t('没对上','No match'):t('各有各的主意','Each to their own');
 const gs=s.guess,hit=gs==null?'':gs.hit?`<small>${t('而且你猜中了！','And you guessed it!')}</small>`:`<small>${t('你没猜到','You didn’t see that coming')}</small>`;
 const up=S.g.reports[i].lines.find(l=>l.k==='bond');
 if(small&&s.same)return ln(700,'reveal same small one',`<span class="face p0">${Art.figure(S.heroes[0],null,{crop:'head',pose:'cheer',player:0})}</span><span class="face p1">${Art.figure(S.heroes[1],null,{crop:'head',pose:'cheer',player:1})}</span><p><strong>${verdict}</strong>${say(s.t[0])}${hit}${up?` <b class="upb">${t('羁绊','Bond')} ${signed(up.v)}</b>`:''}</p>`);
 return ln(small?500:1100,`reveal ${s.same?'same':'split'} ${small?'small':''}`,`<div class="picks">${[0,1].map(k=>`<div class="pk p${k}"><span class="face">${Art.figure(S.heroes[k],null,{crop:'head',pose:s.same?'cheer':'idle',player:k})}</span><span><small>${esc(nameOf(k))}</small>${say(s.t[k])}</span></div>`).join('')}</div><strong class="verdict">${verdict}${hit}</strong>`)}
/* a long chapter is read a few lines at a time, so that nobody drowns in text */
function pages(r){const n=says(r).length;if(r.same||n<5)return[r.lines];const out=[[]];let c=0;
 for(const l of r.lines){if(l.k==='say'&&++c>3){out.push([]);c=1}out[out.length-1].push(l)}return out}
function reportHTML(r,i,w){const pg=pages(r),at=Math.min(S.page||0,pg.length-1),from=pg.slice(0,at).reduce((a,p)=>a+p.length,0);r={...r,lines:pg[at]};
 const show=S.stepAt[i]&&REVEAL.has(S.stepAt[i].k)&&S.stepAt[i].t.every(Boolean);
 const L0=r.lines.filter(l=>!(show&&l.k==='log'&&l.a&&l.a.x&&l.a.me&&(r.k==='meld'||r.k==='contest')));
 return`<h1 class="${r.k==='act'||r.k==='intro'||r.k==='fork'||r.k==='end'?'grand':''}">${txh(r.title,r.ta)}</h1>${at?'':revealHTML(i)}${r.same?battleRows({...r,lines:L0},i,w):L0.map((l,n)=>lineHTML(r,l,i*31+from+n,w)).join('')}`}
function recapHTML(r,i,w,ph){const rev=revealHTML(i,true);
 const body=r.same?battleRows(r,i,w):r.lines.filter(l=>!(rev&&(l.k==='dm'||l.k==='bond'))).map((l,n)=>lineHTML(r,l,i*31+n,w)).join('');
 return rev||body?`<div class="recap ${r.same?'round':''}">${rev}${body}</div>`:''}
/* a round of blows, one row per move: who, what, whom, how much */
function battleRows(r,i,w){const rows=[];let cur=null,fell=null;
 r.lines.forEach((l,n)=>{const a=l.a||{},c=l.c||'';
  if(l.k==='log'&&c.startsWith('cast')&&a.s){cur={who:JSON.stringify(a.me),el:c.split(' ')[1],head:`${valh(a.me)} <span class="el ${esc(c.split(' ')[1]||'')}">${esc(val(a.s))}</span>`,hits:[]};rows.push(cur)}
  else if(l.k==='log'&&a.a&&a.t&&typeof a.n==='number'){const id=JSON.stringify(a.a),to=JSON.stringify(a.t);
   if(!cur||cur.who!==id){cur={who:id,head:valh(a.a),hits:[],bad:c.includes('bad')};fell===to?rows.splice(-1,0,cur):rows.push(cur)}fell=null; // the engine says "falls" just before the blow that did it
   const h=cur.hits[cur.hits.length-1];const x=`<b class="n ${c.includes('crit')?'crit':''}">${a.n}${c.includes('crit')?'!':''}</b>`;h&&h.to===to?h.n.push(x):cur.hits.push({to,name:valh(a.t),n:[x]})}
  else{if(l.k==='combo'||l.k==='roll')cur=null;fell=l.k==='log'&&a.t&&!a.a?JSON.stringify(a.t):null;rows.push(lineHTML(r,l,i*31+n,w))}});
 return rows.map(x=>typeof x==='string'?x:ln(230,`row ${x.bad?'bad':''}`,`<p>${x.head}${x.hits.length?` <i aria-hidden="true">→</i><span class="sr">${t('打中','hits')}</span> `+x.hits.map(h=>`${h.name} ${h.n.join(' ')}`).join(t('，',', ')):''}</p>`)).join('')}

/* staged reveal: one line after another, any tap shows the rest */
let dice=[];
function stopReveal(){if(S.rv){clearTimeout(S.rv.t);S.rv=null}dice.forEach(d=>clearInterval(d.t));dice=[]}
function startReveal(box,fast){stopReveal();const nodes=[...box.querySelectorAll('.ln')];if(!nodes.length)return;if(calm()||S.quick)return showAll(box);
 const rv=S.rv={box,n:0,done:false};
 const step=()=>{if(S.rv!==rv)return;const el=nodes[rv.n++];if(!el){rv.done=true;drawFoot();return}
  el.classList.remove('wait');el.querySelectorAll('.die[data-n]').forEach(tumble);
  if(!fast&&rv.n>1){const b=el.getBoundingClientRect(),low=innerHeight-90;if(b.bottom>low&&b.height<low)scrollBy({top:b.bottom-low,behavior:'smooth'})}
  rv.t=setTimeout(step,(+el.dataset.d||300)*(fast&&!el.querySelector('.die')?.45:1))};step()}
function showAll(box){stopReveal();box.querySelectorAll('.ln.wait').forEach(e=>e.classList.remove('wait'));box.querySelectorAll('.die[data-n]').forEach(land);if(box.querySelector('.ln'))S.rv={box,done:true};drawFoot()}
const land=el=>{const d=el.dataset;el.innerHTML=Art.die(+d.n,{color:d.c,nat:+d.t});el.classList.remove('rolling');el.closest('.ln').classList.add('landed')};
function tumble(el){let n=0;el.classList.add('rolling');const d={t:setInterval(()=>{if(++n>9){clearInterval(d.t);land(el);return}el.innerHTML=Art.die(1+Math.floor(Math.random()*20),{color:el.dataset.c})},80)};dice.push(d)}

/* ---- the question ---- */
function askHTML(v,ph){const w=v.w,g=S.g,fight=ph.k==='battle';
 const head=fight?`<h2 class="sr">${t(`第 ${ph.round} 回合，你要怎么做？`,`Round ${ph.round}. What do you do?`)}</h2>`:ph.title?`<h1 class="${ph.big?'grand':''}">${txh(ph.title,ph.ta)}</h1>`:'';
 const text=ph.text.map(x=>`<p class="${x.c==='npc'?'npc':''}">${x.tag?`<em class="tag">${pair(x.tag)}</em> `:''}${txh(x.t,x.a)}</p>`).join('');
 return`${head}${text}${waits(w)&&!S.ask?choicesHTML(ph,w):waitingHTML(ph,w)}`}
const ICON_OF={battle:'atk',shield:'def',eye:'look',p:'pot',b:'bomb',f:'fate',coin:'gold'};
const optIcon=(x,sk,ph)=>x.s||(sk?sk.e:ph.k==='path'?x.ic:ICON_OF[x.ic]||x.ic||(ph.k==='contest'||ph.k==='meld'?'dot':'dice'));
function choicesHTML(ph,w){const g=S.g,p=g.P[w],o=ph.opts[w],fight=ph.k==='battle',you=1-w;let n=0;
 const it=ph.items&&ph.items[w];
 const fate=ph.fate&&p.fate>0&&o.some(x=>x.s)?fateButton(p.fate):'';
 const rows=o.map((x,j)=>optHTML(x,j,ph,p,w,x.dis?0:++n)).join('');
 const own=ph.own&&ph.own[w]?`<button type="button" data-a="open" data-v="own" class="slip opt own" data-k="${++n}"><span class="ic">${icon('own',28)}</span><span class="slip-t"><b>${pair(C.own.ask)}</b><small>${fight?t('每场战斗一次','Once per fight'):t('写下来，骰子会听','Write it down. The dice are listening')}</small></span></button>`:'';
 return`${it?lootCard(it,p):''}${S.kind!=='same'&&picked(you)?`<p class="nudged">${t(`${who(you)} 已经选好了，在等你。`,`${who(you)} has chosen and is waiting for you.`)}</p>`:''}${ph.stuck&&ph.stuck[w]?`<p class="nudged">${t('你这回合动不了，随便选一个，等它过去。','You can’t move this round. Pick anything and ride it out.')}</p>`:''}${fate}<div class="choices ${fight?'grid':''}" role="group" aria-label="${t('选一个','Choose one')}">${rows}${own}</div>`}
function whyNot(x,ph,p){if(!x.dis)return'';if(x.sold)return t('卖完了','Sold out');if(x.pr>p.gold)return t(`还差 ${x.pr-p.gold} 金币`,`${x.pr-p.gold} gold short`);
 if(x.a_==='sk')return x.cdn>0?t(`再等 ${x.cdn} 回合`,`Ready in ${x.cdn} round${x.cdn>1?'s':''}`):t(`能量不够，要 ${x.cost} 点`,`Needs ${x.cost} energy`);
 if(x.a_==='pot')return t('没有药了','No potions left');if(x.a_==='wild')return t('这场已经用过了','Already used in this fight');return''}
function optHTML(x,j,ph,p,w,n){
 const sk=x.skill&&SK[x.skill],ic=optIcon(x,sk,ph),why=whyNot(x,ph,p);
 let sub=x.sub?tx(x.sub,x.a):'';if(sk)sub=skillWords(x.skill,x.rank,p);if(x.g)sub=[modWords(x.g.m),nowWearing(x.g,p)].filter(Boolean).join(t('。','. '));
 if(ph.k==='path')sub=[pair(KIND[x.ic]||KIND.unk),sub].filter(Boolean).join(' · ');
 if(ph.k==='shop'&&x.ic==='relic')sub=t('有什么用？带一阵子才知道','What does it do? Carry it a while and see');
 /* extras that an expanded engine may add to an option: a tagline, days on the road, a mark, a reason */
 if(x.tagline)sub=[pair(x.tagline),sub].filter(Boolean).join(' · ');if(x.because)sub=[pair(x.because),sub].filter(Boolean).join(t('。','. '));
 const mark={main:['主线','Main story'],side:['支线','Side story'],friend:['有人在等','Someone waits'],rumour:['传闻','Rumour']}[x.mark];
 const tag=mark?`<em class="tag">${pair(mark)}</em>`:x.tag==='cls'?`<em class="tag cls">${t('职业','Class')}</em>`:x.tag==='relic'?`<em class="tag relic">${t('信物','Keepsake')}</em>`:x.tag==='sab'?`<em class="tag sab">${t('使坏','Sabotage')}</em>`:'';
 let side='';if(x.pct!=null){const pc=S.fate&&ph.fate&&x.pctf!=null?x.pctf:x.pct,[k,wd]=oddsWord(pc);side=`<span class="odds ${k}">${p.odds?pc+'%':pair(wd)}</span>`}
 else if(x.days)side=`<span class="price">${t(`${x.days} 天`,`${x.days} day${x.days>1?'s':''}`)}</span>`;else if(x.pr!=null&&!x.sold)side=`<span class="price">${icon('gold',18)}${x.pr}</span>`;else if(x.cost!=null&&x.a_==='sk')side=`<span class="cost">${icon('en',16)}${x.cost}</span>`;
 const label=ph.k==='story'||ph.k==='friend'?txh(x.t,x.a).replace(/^(【[^】]+】|\[[^\]]+\] )/,''):txh(x.t,x.a);
 return`<button type="button" data-a="pick" data-v="${j}" class="slip opt ${x.tag||''} ${sk?'el-'+sk.e:''}"${x.dis?' disabled':''}${n?` data-k="${n}"`:''}><span class="ic">${icon(ic,28)}${x.s?`<small>${statN(x.s)}</small>`:''}</span><span class="slip-t"><b>${label}${x.rank>1&&x.a_?` <i class="rank">+${x.rank-1}</i>`:''}</b>${tag}${sub?`<small>${esc(sub)}</small>`:''}${why?`<small class="why">${why}</small>`:''}</span>${side}</button>`}
function nowWearing(g,p){const c=p.gear[g.sl];return c?t('现在：','Now: ')+gearName(c)+(modWords(c.m)?` (${modWords(c.m)})`:''):t('现在：空着','Now: nothing')}
const lootCard=(g,p)=>`<div class="lootcard r${g.r}">${icon({w:'atk',a:'sh',t:'relic'}[g.sl],34)}<p>${gearHTML(g)}<small>${esc(modWords(g.m))}</small><small>${esc(nowWearing(g,p))}</small></p></div>`;

function waitingHTML(ph,w){const you=1-w,g=S.g,mine=S.picks[w][S.cur[w]],pt=picked(w)?pickText(ph,w,mine):null;
 if(S.ask)return`<div class="waiting"><p class="mine">“${esc(S.ask.x)}”</p><p class="dots">${t('主持人放下茶杯，正在认真想你的主意','The host puts down their tea and thinks it over')}</p>${btn('noask',t('不等了，直接掷骰子','Don’t wait, just roll'),{c:'btn ghost'})}</div>`;
 const why=pt?'':ph.k==='battle'?t('你倒下了。撑住，同伴还站着。','You’re down. Hold on, your friend is still up.'):ph.k==='shop'?t('你逛完了。','You’re done shopping.'):t('这次没有你的事。','Nothing for you to do this time.');
 const common=ph.opts[you].map((o,j)=>[o,j]).filter(([o])=>!o.tag&&!o.dis);
 const guess=S.kind==='net'&&pt&&REVEAL.has(ph.k)&&common.length?`<div class="guess"><p>${S.guess?t('猜好了，等着揭晓。','Locked in. Let’s see.'):t(`你猜 ${who(you)} 会选什么？`,`What will ${who(you)} choose?`)}</p><div class="chips">${common.map(([o,j])=>btn('guess',txh(o.t,o.a),{v:j,on:!!S.guess&&S.guess.j===j,c:'chip'})).join('')}</div></div>`:'';
 return`<div class="waiting">${pt?`<p class="mine"><small>${t('你选了','You chose')}</small>${pt.own!=null?`“${esc(pt.own)}”`:txh(pt.t,pt.a)}</p>`:`<p class="mine">${why}</p>`}
 <div class="dots"><span class="face p${you}">${Art.figure(S.heroes[you],null,{crop:'head',pose:'idle',player:you})}</span><span>${t(`等 ${who(you)} `,`Waiting for ${who(you)}`)}<i></i><i></i><i></i></span></div>${guess}
 ${S.kind==='net'?`<div class="chips">${btn('nudge',t('催一下','Nudge'),{c:'chip hot',dis:Date.now()-(S.nudged||0)<4000})}${REACT.slice(0,4).map((r,i)=>btn('emo',pair(r),{v:i,c:'chip'})).join('')}</div>`:''}</div>`}

/* ================= 8 ending ================= */
const endText=()=>{const g=S.g,k=g.over.k,e=g.ENDS[k][1],r=g.reports[g.reports.length-1];return pair(e)?tx(e,{v:g.v.nm,t:g.v.t}):r.lines[0]&&r.lines[0].t?tx(r.lines[0].t,r.lines[0].a):''};
const STATROWS=[['dmg',['造成的伤害','Damage dealt']],['heal',['治疗和护盾','Healing and shields']],['kills',['打倒的敌人','Foes defeated']],['twenties',['掷出 20','Natural 20s']],['ones',['掷出 1','Natural 1s']],['own',['自己编的办法','Ideas of your own']],['downs',['倒下','Times felled']]];
const missionName=id=>pair((C.missions.find(m=>m.id===id)||{n:''}).n);
DRAW.end=()=>{if(S.kind==='same')L=S.heroes[S.hold].lang==='en'?1:0;
 const g=S.g,o=g.over,sn=g.snap(),win=o.w===0||o.w===1?o.w:null,wantsMore=S.peer&&S.peer.g>S.gno,last=g.reports[g.reports.length-1];
 const award=([id,n])=>{const x=C.titles.find(x=>x.id===id);return x?`<p class="award"><b>${pair(x.n)}</b><small>${pair(x.d)}${t('：',': ')}${n}</small></p>`:''};
 const col=i=>{const h=S.heroes[i],m=o.mis[i];return`<section class="guest p${i} ${win===i?'winner':''}"><h2>${esc(h.name)}</h2><p class="score"><b>${o.score[i]}</b> ${t('分','points')}</p>
  ${o.titles[i].map(award).join('')}${m?`<p class="award note-line"><small>${t('纸条上写着','The note said')}</small>${missionName(m.id)}<b class="${m.ok?'yes':'nope'}">${m.ok?t('做到了','Done'):t('没做到','Not done')}</b></p>`:''}</section>`};
 put(app,`<div class="end"><div class="look"><div class="scene">${scene(last.biome,last.art||'map',last.act)}</div><div class="cast"><div class="heroes">${[0,1].map(i=>`<div class="fig p${i}">${bubbleHTML(i)}${Art.figure(S.heroes[i],sn[i],{crop:'full',pose:o.k==='lost'||win===1-i?'idle':'cheer',player:i,label:nameOf(i)})}</div>`).join('')}</div></div></div><main class="page"><p class="kicker">${o.k==='lost'?t('故事停在这里','The story stops here'):t('你们的结局','Your ending')}</p><h1 class="grand">${pair(g.ENDS[o.k][0])}</h1><p class="big">${esc(endText())}</p>
 ${win!=null?`<p class="crown">${t(`这一局，${who(win)} 赢了。`,`${who(win)} wins this one.`)}</p>`:o.w===-1?`<p class="crown">${t('平手。谁也别说谁。','A draw. Nobody gets to gloat.')}</p>`:''}
 ${netNote()}<div class="guests">${col(0)}${col(1)}</div>
 <h2>${t('一路上的数字','The road in numbers')}</h2><table class="nums"><thead><tr><td></td><th scope="col">${who(0)}</th><th scope="col">${who(1)}</th></tr></thead><tbody>${STATROWS.map(([k,n])=>`<tr><th scope="row">${pair(n)}</th><td>${g.P[0].n[k]|0}</td><td>${g.P[1].n[k]|0}</td></tr>`).join('')}</tbody></table>
 <p class="hint">${t(`一共做了 ${S.steps} 次决定，知道首领的 ${g.clueN()} 个秘密，羁绊 ${g.bond}。`,`${S.steps} decisions, ${g.clueN()} of the villain’s secrets, bond ${g.bond}.`)}</p>
 <div class="stack">${wantsMore?`<p class="center">${t(`${who(1-S.me)} 想再来一局。`,`${who(1-S.me)} wants another go.`)}</p>`:''}${btn('again',t('同样两个人，再来一局','Same two, new adventure'),{v:'same',c:'btn main'})}${btn('again',t('换个角色再来','New characters'),{v:'new',c:'btn ghost'})}
 ${btn('copy',t('复制我们的故事','Copy our story'),{c:'btn ghost'})}<div class="two">${btn('open',t('翻翻见闻录','Look through the codex'),{v:'codex',c:'link'})}${S.kind==='same'&&!sharedRead()?btn('flip',L?'中文':'English',{c:'link'}):''}${btn('home',t('回到首页','Home'),{c:'link'})}</div></div></main></div>`)};
function again(v){
 const kind=S.kind;
 if(kind==='net'){const p=S.peer;S.gno=p&&p.g>S.gno?p.g:S.gno+1;Object.assign(S,{g:null,ready:false,back:null,picks:[[],[]],cur:[0,0],steps:0,bad:null,ask:null});
  const level=p&&p.g===S.gno;S.set=S.me===0?{...S.set,seed:newSeed()}:level?p.set:null;if(level)S.heroes[1-S.me]=p.hero;
  S.screen='lobby';send();if(v==='new')openMaker(S.me,S.heroes[S.me]);else render();return}
 const set={...S.set,seed:newSeed()},hs=S.heroes;clearTable();S.kind=kind;S.set=set;
 if(v==='new')return openMaker(0);
 S.stamp=Date.now();deal(set,hs);save();render();botTurn()}
/* the whole adventure as a short text to paste into a chat */
function storyText(){const g=S.g,o=g.over,h=S.heroes,person=i=>`${h[i].name}${t('（','(').replace('(',' (')}${pair(C.races[h[i].race].n)}${L?' ':''}${pair(C.classes[h[i].cls].n)}${t('）',')')}`;
 const out=[`${t('歧路双骰','Forked Dice')} · ${pair(g.ENDS[o.k][0])}`,`${person(0)} ${t('和','and')} ${person(1)}`];let act=-1;
 for(const r of g.reports){if(r.act!==act&&r.k!=='intro'){act=r.act;out.push('',`— ${pair(C.biomes[r.biome].n)} —`)}
  if(['story','friend','fork','death','chest'].includes(r.k)){const l=says(r).find(l=>['ok','no','big'].includes(l.c));if(l)out.push(`${tx(r.title,r.ta)}${t('：',': ')}${tx(l.t,l.a)}`)}
  else if(r.k==='battle'&&(r.art==='guard'||r.art==='boss')&&r.lines[0]&&r.lines[0].t)out.push(tx(r.lines[0].t,r.lines[0].a))}
 out.push('',endText(),'',[0,1].map(i=>`${h[i].name} ${o.score[i]}${o.titles[i].length?` (${o.titles[i].map(([id])=>pair(C.titles.find(x=>x.id===id).n)).join(t('、',', '))})`:''}`).join(' · '));return out.join('\n')}
async function copyText(s,done){try{await navigator.clipboard.writeText(s);toast(done);return}catch(e){}
 const a=document.createElement('textarea');a.value=s;a.style.cssText='position:fixed;top:0;opacity:0';document.body.append(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}a.remove();
 if(ok)toast(done);else openSheet({k:'text',s})}

/* ================= 9 sheets ================= */
let backTo=null;
function openSheet(x){backTo=document.activeElement;S.sheet=x;drawSheet();const d=sheetBox.querySelector('.card-sheet');if(d)d.focus({preventScroll:true})}
function closeSheet(){if(!S.sheet)return;S.sheet=null;drawSheet();if(backTo&&backTo.isConnected)backTo.focus({preventScroll:true});backTo=null}
function drawSheet(){const x=S.sheet;document.body.classList.toggle('locked',!!x);if(!x){put(sheetBox,'');delete sheetBox.dataset.k;return}
 const[title,body]=SHEET[x.k](x);
 if(sheetBox.dataset.k!==x.k){sheetBox.dataset.k=x.k;sheetBox._h=null;sheetBox.innerHTML=`<div class="veil" data-a="close"></div><div class="card-sheet s-${x.k}" role="dialog" aria-modal="true" tabindex="-1"><header></header><div class="sheet-in"></div></div>`}
 const d=sheetBox.querySelector('.card-sheet'),y=d.querySelector('.sheet-in');d.setAttribute('aria-label',title);
 put(d.querySelector('header'),`<h2>${esc(title)}</h2>${btn('close',t('关上','Close'),{c:'chip'})}`);if(put(y,body)&&x.top){y.scrollTop=0;x.top=false}}
const kv=(a,b)=>`<div class="kv"><dt>${a}</dt><dd>${b}</dd></div>`;
const thing=(ic,html)=>`<div class="thing">${icon(ic,26)}<p>${html}</p></div>`;
const SLOT_ICON={w:'atk',a:'sh',t:'relic'};
function heroSheet(i){const g=S.g,p=g.P[i],h=S.heroes[i],s=g.snap()[i];
 const luck=[p.bless>0&&t(`祝福 ${p.bless}：接下来几次掷骰更稳`,`Blessing ${p.bless}: your next rolls are better`),p.curse>0&&t(`诅咒 ${p.curse}：掷骰更难，睡一觉就好`,`Curse ${p.curse}: rolls are harder until you sleep`)].filter(Boolean);
 return`<div class="hero-top"><div class="fig p${i}">${Art.figure(h,s,{crop:'full',pose:s.hp<=0?'down':'idle',player:i,label:h.name})}</div>
  <div><p><b>${[h.gender&&esc(h.gender),pair(C.races[h.race].n),pair(C.classes[h.cls].n),t(`${s.lvl} 级`,`level ${s.lvl}`)].filter(Boolean).join(' · ')}</b></p><p class="hint">${pair(C.bgs[h.bg].call)}${t('。','.')}</p>${h.bio?`<p class="quote">“${esc(h.bio)}”</p>`:''}
  <dl>${kv(t('生命','Health'),`${s.hp} / ${s.max}`)}${kv(t('威力','Power'),Math.round(g.pow(p)))}${kv(t('能量上限','Energy'),s.men)}${kv(t('金币','Gold'),s.gold)}${kv(t('名声','Fame'),s.fame)}${kv(t('命运','Fate'),s.fate)}${kv(t('疤','Scars'),s.scars)}${kv(t('羁绊','Bond'),g.bond)}</dl></div></div>
  <h3>${t('本事','Stats')}</h3><div class="statline">${STATS.map(k=>`<span>${icon(k,22)}<b>${g.stat(p,k)}</b><small>${statN(k)}</small></span>`).join('')}</div>${luck.length?`<p>${luck.join('<br>')}</p>`:''}
  <h3>${t('技能','Skills')}</h3>${p.sk.map(k=>{const q=SK[k.id];return thing(q.e,`<b>${pair(q.n)}</b> <em class="el ${q.e}">${pair(C.elem[q.e])}</em><small>${t(`${k.r} 级 · ${q.c} 能量`,`Rank ${k.r} · ${q.c} energy`)}${q.cd?t(` · 用完歇 ${q.cd} 回合`,` · rests ${q.cd} round${q.cd>1?'s':''}`):''}</small>${esc(skillWords(k.id,k.r,p))}`)}).join('')}
  <h3>${t('穿戴','Gear')}</h3>${['w','a','t'].map(k=>{const q=p.gear[k];return thing(SLOT_ICON[k],q?`${gearHTML(q)}<small>${esc(modWords(q.m))}</small>`:`<span class="hint">${t('还没有饰品','No trinket yet')}</span>`)}).join('')}
  ${p.relics.length?`<h3>${t('信物','Keepsakes')}</h3>${p.relics.map(r=>{const q=C.relics[r.id];return thing('relic',`<b>${pair(q.n)}</b><small>${r.age>=2?pair(q.d):t('？？？ 再带一阵子就明白了','??? Carry it a while longer')}</small>`)}).join('')}`:''}
  ${p.conds.length?`<h3>${t('身上的怪事','Odd conditions')}</h3>${p.conds.map(c=>{const q=C.conds[c.id];return thing('cond',`<b>${pair(q.n)}</b><small>${pair(q.d)}${t(`，还有 ${c.left} 站`,`, ${c.left} more stop${c.left>1?'s':''}`)}</small>`)}).join('')}`:''}
  ${p.perks.length?`<h3>${t('天赋','Perks')}</h3>${p.perks.map(k=>{const q=C.perks.find(q=>q.id===k);return q?thing('level',`<b>${pair(q.n)}</b><small>${pair(q.d)}</small>`):''}).join('')}`:''}
  <h3>${t('为人','Character')}</h3><dl>${kv(t('性子','Temperament'),pair(C.traits[h.trait].n))}${kv(t('毛病','Flaw'),pair(C.flaws[h.flaw].n))}${kv(t('心愿','Goal'),pair(C.goals[h.goal].n))}</dl>`}
const RULES_OF_PLAY=[['一个人开房间，把链接发给另一个人。也可以两人共用一部手机。','One of you starts a room and sends the link. Or share one phone.'],
 ['各捏一个角色。懒得想就点“全部重掷”。','Each make a character. In a hurry? Tap “Reroll all”.'],
 ['每到一处，两人各选各的，选完一起揭晓。掷出的数加上你的本事，够高就成功。','At every stop you each choose, then both choices are turned over. Your roll plus your stat has to reach the mark.'],
 ['选得一样会涨羁绊。选得不一样，常常要靠骰子决定听谁的。','Choosing the same grows your bond. When you differ, the dice often decide whose way it is.'],
 ['打架时，两人同一回合用不同的元素，可能撞出连携。','In fights, two elements in the same round may set off a combo.'],
 ['看到“？？？”，就是还没弄明白的事。多认识人，多打听，见闻录会慢慢填满。','Every “???” is something you don’t know yet. Meet people, ask around, and the codex fills up.'],
 ['随时可以走开。进度会自动保存。','Leave whenever you like. Your progress saves itself.']];
const fateButton=n=>btn('fate',`${icon('fate',22)}<span>${t(`花 1 点命运，掷两次取高的（有 ${n}）`,`Spend 1 fate to roll twice (have ${n})`)}</span>`,{on:S.fate,c:'fate'});
const SHEET={
 hero:x=>[S.heroes[x.i].name,heroSheet(x.i)],
 secret:()=>[t('只有你看得到','For your eyes only'),`<div class="note-paper"><p>${missionName(S.g.P[viewer()].mission)}</p></div><p class="hint">${t('做到了，最后会多 15 分。别让对方猜到。','Manage it and you gain 15 points at the end. Don’t let on.')}</p>`],
 own:x=>{const p=S.g.P[viewer()],ph=S.g.phase;return[pair(C.own.ask),`<label class="field"><span>${t('你想怎么做？（60 字以内）','What do you do? (up to 60 characters)')}</span><textarea data-in="own" maxlength="60" rows="2" enterkeyhint="done">${esc(x.text||'')}</textarea></label>
  <p class="hint">${t('没有灵感？点一个试试：','Stuck? Tap one:')}</p><div class="chips">${x.ex.map((e,i)=>btn('ex',pair(e),{v:i,c:'chip'})).join('')}</div>
  ${p.fate>0&&ph&&ph.fate?fateButton(p.fate):''}${btn('ownok',t('就这么办','Do it'),{c:'btn main'})}`]},
 talk:()=>[t('说话','Talk'),`<div class="chips">${REACT.map((r,i)=>btn('emo',pair(r),{v:i,c:'chip'})).join('')}${btn('nudge',t('催一下','Nudge'),{c:'chip hot'})}</div>
  <div class="log-chat">${S.chat.slice(-12).map(([i,s])=>`<p>${who(i)} ${esc(s)}</p>`).join('')||`<p class="hint">${t('还没人说话。','Nobody has said anything yet.')}</p>`}</div>
  <label class="field"><span>${t('说一句','Say something')}</span><input data-in="chat" maxlength="80" enterkeyhint="send" autocomplete="off"></label>${btn('chat',t('发出去','Send'),{c:'btn main'})}`],
 menu:()=>[t('设置','Settings'),`${S.kind==='same'&&S.g?'':`<h3>${t('语言','Language')}</h3>${langSwitch()}`}
  <h3>${t('谁来主持','Who’s hosting?')}</h3><div class="opts">${Object.keys(C.hosts).map(k=>{const h=C.hosts[k];return slip('host',k,prefs.host===k,pair(h.n),`“${pair(h.q.n20[0])}”`)}).join('')}</div>
  ${canSpeak?`<h3>${t('朗读','Read aloud')}</h3>${btn('speak',prefs.speak?t('正在朗读，点一下关掉','On. Tap to turn it off'):t('把故事念给我听','Read the story to me'),{on:prefs.speak,c:'btn ghost'})}`:''}
  ${S.kind==='net'&&S.code?`<h3>${t('房间号','Room code')} ${esc(S.code)}</h3>${btn('share',t('再发一次链接','Send the link again'),{c:'btn ghost'})}`:''}
  <h3>${t('其他','More')}</h3><div class="stack">${btn('open',t('怎么玩','How to play'),{v:'how',c:'btn ghost'})}${S.g?btn('open',t('离开这一局','Leave this adventure'),{v:'leave',c:'btn ghost'}):''}</div>`],
 how:()=>[t('怎么玩','How to play'),`<ol class="how">${RULES_OF_PLAY.map(r=>`<li>${pair(r)}</li>`).join('')}</ol><p class="hint">${t('键盘也能玩：数字键选，回车继续。','A keyboard works too: number keys choose, Enter continues.')}</p>`],
 leave:()=>[t('要离开吗？','Leave now?'),`<p>${t('进度已经存好，首页的“继续”里能找到。','Your progress is saved. You’ll find it on the home screen.')}</p><div class="stack">${btn('home',t('离开','Leave'),{c:'btn main'})}${btn('close',t('接着玩','Keep playing'),{c:'btn ghost'})}</div>`],
 drop:x=>[t('删掉这个存档？','Delete this save?'),`<p>${t('删掉就找不回来了。','It can’t be brought back.')}</p><div class="stack">${btn('dropok',t('删掉','Delete it'),{v:x.id,c:'btn main'})}${btn('close',t('留着','Keep it'),{c:'btn ghost'})}</div>`],
 text:x=>[t('全选，然后复制','Select all, then copy'),`<textarea class="copybox" readonly rows="10">${esc(x.s)}</textarea>`],
 codex:x=>[t('见闻录','Codex'),`<div class="chips tabs2">${CODEX.map(([k,n])=>btn('page',pair(n),{v:k,on:x.p===k,c:'chip'})).join('')}</div>${PAGE[x.p]()}`]};
const IDEAS=[['给它唱首歌','Sing it a song'],['假装是来修水管的','Pretend to be the plumber'],['把午饭分它一半','Offer it half my lunch'],['躲到同伴身后','Hide behind my friend'],['认真地道歉','Apologise, sincerely'],['用鞋子当诱饵','Use a boot as bait'],['和它比谁先眨眼','Challenge it to a staring contest'],['翻个跟头过去','Somersault past it'],['挠它痒痒','Tickle it'],['写一张欠条','Write an IOU'],['闭上眼睛仔细听','Close my eyes and listen'],['把它举起来转圈','Pick it up and spin around']];

/* the codex: what you know, and a hint for what you don't */
const CODEX=[['villain',['首领','Villain']],['people',['人物','People']],['deeds',['传闻','Rumours']],['lore',['秘闻','Lore']],['combos',['连携','Combos']],['foes',['敌人','Foes']],['sides',['势力','Factions']],['laws',['世界','World']],['map',['地图','Map']]];
const QQQ=()=>t('？？？','???');
const fact=(head,body)=>`<div class="fact"><small>${head}</small><p>${body}</p></div>`,locked=(head,hint)=>`<div class="fact locked"><small>${head}</small><p><b>${QQQ()}</b> ${hint}</p></div>`;
const elName=k=>k==='*'?t('任意','Anything'):C.elem[k]?`<em class="el ${k}">${pair(C.elem[k])}</em>`:'';
const HINTS={name:['路上认识的人，陪他们走到最后，会告诉你们。','See someone on the road through to the end, and they may tell you.'],weak:['打赢强敌，或者去赌桌边请庄家喝一杯。','Beat a tough foe, or buy the dealer at the dice table a drink.'],why:['商队老板卖消息，不便宜。','The caravan sells news, at a price.'],from:['有些故事里藏着它的过去。选那些会打听的办法。','Its past hides in the stories you meet. Choose the ways that ask questions.'],lie:['两个人想到一块儿的时候，有些事会自己浮出来。','When the two of you think alike, some things come to light.']};
const LIKING=v=>v>=3?t('当你们是自己人','They count you as their own'):v>0?t('对你们有好感','They like you'):v<=-2?t('记着你们的仇','They hold a grudge'):v<0?t('不太高兴','They are not pleased'):t('还没注意到你们','They haven’t noticed you');
const PAGE={
 villain(){const g=S.g;return`<h3>${pair(g.v.nm)}</h3><p class="hint">${t(`知道了 ${g.clueN()} / 5 个秘密。知道得越多，它越弱，结局也越多。`,`${g.clueN()} of 5 secrets known. The more you know, the weaker it gets, and the more endings open.`)}</p>${Object.keys(C.clues).map(k=>g.clue[k]?fact(pair(C.clues[k]),esc(clueText(k))):locked(pair(C.clues[k]),pair(HINTS[k]))).join('')}`},
 people(){const g=S.g,l=Object.keys(g.cast).filter(k=>C.cast[k]),left=g.castPool.length-l.length;
  const stage=c=>!c.s?t('刚打了个照面','You’ve only just met'):c.s===1?t('认识了，似乎有事想拜托你们','You know each other. They seem to want a favour'):c.s===9?t('你们婉拒了委托','You turned down the task'):c.s===3?t('委托完成，成了朋友','Task done, and a friend made'):c.done?t('委托做到了，再遇见时告诉他们','Done. Tell them when you next meet'):t('正在办的委托','Task in hand');
  return l.map(k=>{const c=g.cast[k],n=C.cast[k],q=C.quests[n.quest],qs=g.quests.find(q=>q.npc===k),n4=qs&&n.quest==='kill'&&!c.done?` (${Math.min(4,qs.p)}/4)`:'';return fact(stage(c),`<b>${pair(c.s?n.n:n.q)}</b>${c.s===2&&q?`<br>${pair(q.d)}${n4}`:''}`)}).join('')
   +(left>0?locked(t(`还有 ${left} 个人`,`${left} more to meet`),t('路口出现“遇见人”时，去看看。','When a fork offers a meeting, go and see.')):'')},
 deeds(){const g=S.g;return g.deeds.length?g.deeds.slice(-30).reverse().map(d=>fact(d.ok?t('好名声','Good word'):t('坏名声','Bad word'),txh(d.r,{w:d.w.length>1?{P:2}:{P:d.w[0]}})+(d.q?`<br>“${esc(d.q)}”`:''))).join(''):locked(t('传闻','Rumours'),t('等你们做出点事情，人们就会开始议论。','Do something worth talking about, and people will.'))},
 lore(){const g=S.g,n=g.lore.length,ep=Array.isArray(C.epoch)?C.epoch:[];
  return C.lore.map(l=>fact(t('人人都知道','Everybody knows'),pair(l))).join('')+g.lore.map(i=>fact(t('没几个人知道','Hardly anyone knows'),pair(C.secrets[i]))).join('')
   +(n<C.secrets.length?locked(t(`还有 ${C.secrets.length-n} 件`,`${C.secrets.length-n} more`),t('休息时读读书，多向奇怪的东西打听。','Study when you rest, and ask strange things strange questions.')):'')
   +(ep.length?`<h3>${t('编年','The ages')}</h3>`+ep.slice(0,n+1).map((e,i)=>fact(t(`第 ${i+1} 页`,`Page ${i+1}`),pair(e))).join('')+(ep.length>n+1?locked(t('后面的几页','The later pages'),t('粘在一起了。每多知道一件秘闻，就能多翻开一页。','Stuck together. Each piece of lore opens one more.')):''):'')},
 combos(){const g=S.g;return`<p class="hint">${t('同一回合里，两人的招式碰到一起，就会撞出连携。','When your moves meet in the same round, they set each other off.')}</p>`+C.combos.map(c=>{const[a,b]=c.k==='='?[]:c.k.split('+');
   return g.combo[c.k]?fact(a?`${elName(a)} + ${elName(b)}`:t('同样的元素','The same element twice'),`<b>${pair(c.n)}</b><br>${esc(fxWords(c.f,1,null))}`):locked(a?`${elName(a)} + ${QQQ()}`:t('同样的……','The same…'),t('一起试试看。','Try it together.'))}).join('')},
 foes(){const l=Object.values(S.known);return l.length?l.map(f=>`<div class="fact foe-row"><span class="foe-pic">${Art.foe(f.spr,f)}</span><p><b>${pair(f.n)}</b><br>${t('怕','Weak to')} ${f.weak?elName(f.weak):t('？？？ 用“观察”，或者碰巧打中','??? Study it, or get lucky')}</p></div>`).join(''):locked(t('敌人','Foes'),t('还没打过架。快了。','No fights yet. Soon.'))},
 sides(){return Object.keys(C.factions).map(k=>{const v=S.g.fac[k]||0;return fact(LIKING(v)+(v?` (${signed(v)})`:''),`<b>${pair(C.factions[k].n)}</b><br>${pair(C.factions[k].d)}`)}).join('')},
 laws(){const g=S.g,actN=i=>t(`第${'一二三'[i]}幕`,`Act ${i+1}`);return fact(t('此刻的天象，对所有人都有效','The sky’s mood, for everyone'),`<b>${pair(g.law.n)}</b><br>${pair(g.law.d)}`)+g.biomes.map((b,i)=>{const r=C.realm&&C.realm[b];
   return i<=g.act?fact(actN(i),[`<b>${pair(C.biomes[b].n)}</b>`,pair(C.biomes[b].l),...(r?['law','wound','saying'].map(k=>Array.isArray(r[k])?pair(r[k]):''):[])].filter(Boolean).join('<br>')):locked(actN(i),t('还没走到。','Not there yet.'))}).join('')},
 map(){return`<div class="map">${Art.map(S.g)}</div>`}};

/* ================= 10 taps, keys, start ================= */
const SLOW=new Set(['pick','next','mine','second','again','ownok','guess']); // ignored for a moment after the screen changes
const setUrl=code=>{try{history.replaceState(null,'',location.pathname+(code?'?r='+code:''))}catch(e){}};
const rooms=()=>store.get('rooms',{}); // which seat this device has in which room
function noteRoom(){const r=rooms();delete r[S.code];r[S.code]=S.me+1;const k=Object.keys(r);while(k.length>12)delete r[k.shift()];store.set('rooms',r);setUrl(S.code)}
async function joinRoom(code){clearTable();S.kind='net';S.code=S.typed=code;S.me=rooms()[code]===1?0:1;S.screen='join';
 await connect();if(!S.room||S.code!==code||S.screen!=='join')return;
 noteRoom();if(S.me===0&&!S.set)S.set=cleanSet({seed:newSeed()});if(S.heroes[S.me]){S.screen='lobby';tryStart();render()}else openMaker(S.me)}
function goHome(){clearTable();store.here(null);setUrl('');render()}
const look=(k,i)=>change(h=>{const p=lookTabs().flatMap(x=>x.parts).find(p=>p.key===k),o=p&&p.opts[i];S.m.touched=k+':';if(o)h.look[k]=o.v});
const setHero=k=>v=>change(h=>h[k]=v);
const ACT={
 lang(v){L=v==='en'?1:0;if(S.screen==='maker')S.m.h.lang=v;if(!(S.kind==='same'&&S.screen==='maker')){prefs.lang=v;savePrefs()}hush();
  if(S.kind==='net'&&S.heroes[S.me]&&!S.g){S.heroes[S.me].lang=v;send()}render()},
 flip(){S.hold=1-S.hold;render()},home:goHome,leave:goHome,reload:()=>location.reload(),
 relink(){const force=S.netErr==='taken'||S.netErr==='full';if(S.room)try{S.room.close()}catch(e){}S.room=null;connect(force)},
 go(v){S.screen=v;S.netErr=null;render()},
 new(v){clearTable();S.kind=v;S.set=cleanSet({...store.get('set',{len:0,diff:1,chaos:1}),seed:newSeed()});S.screen='rules';render()},
 rules(){S.back2lobby=true;S.screen='rules';render()},tolobby(){S.back2lobby=false;S.screen='lobby';send();render()},
 set(v){const[k,x]=v.split(':');S.set=cleanSet({...S.set,[k]:k==='mode'?x:+x});store.set('set',S.set);render()},
 rulesok(){if(S.back2lobby)return ACT.tolobby();if(S.kind!=='net')return openMaker(0);S.code=Net.newCode();S.me=0;S.screen='lobby';noteRoom();connect()},
 join(){const c=Net.cleanCode(S.typed||'');if(c)joinRoom(c);else toast(t('房间号是六个字母和数字','A code has six letters and numbers'))},
 async share(){const url=Net.link(S.code),text=t(`来玩《歧路双骰》，房间号 ${S.code}`,`Come play Forked Dice with me. Room ${S.code}`);
  if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({title:t('歧路双骰','Forked Dice'),text,url});return}catch(e){if(e&&e.name==='AbortError')return}}copyText(url,t('链接复制好了，发给朋友吧','Link copied. Send it to your friend'))},
 make(){S.ready=false;send();openMaker(S.me,S.heroes[S.me])},
 ready(){S.ready=!S.ready;send();tryStart();render()},
 makerback(){const i=S.m.i;S.m=null;if(S.kind==='net'){S.screen='lobby';render()}else if(i===1)openMaker(0,S.heroes[0]);else{S.screen='rules';render()}},
 second:()=>openMaker(1),makerok:makerDone,
 tab(v){S.m.tab=v;S.m.scroll=true;render()},sub(v){S.m.sub=+v;S.m.touched='';S.m.scroll=true;render()},
 diceall(){change(h=>{const n=randomHero();if(S.m.named)n.name=h.name;n.lang=h.lang;n.bio=h.bio;Object.assign(h,n)})},
 dicetab(){change(h=>{const n=Art.randomLook(h.race);lookTabs()[S.m.sub].parts.forEach(p=>h.look[p.key]=n[p.key])})},
 undo(){const m=S.m,u=m.undo.pop();if(u){m.h=JSON.parse(u);render()}},
 lasthero(){const l=cleanHero(S.m.last);S.m.last=null;S.m.named=true;change(h=>Object.assign(h,l,{lang:h.lang}))},
 gender:setHero('gender'),race:setHero('race'),cls:setHero('cls'),bg:setHero('bg'),trait:setHero('trait'),flaw:setHero('flaw'),goal:setHero('goal'),
 pt(v){const s=v.slice(0,3),d=v[3]==='+'?1:-1;change(h=>{const n=(h.pts[s]||0)+d;if(n>=0&&(d<0||ptsUsed(h)<4))h.pts[s]=n})},
 look(v){const n=v.lastIndexOf(':');look(v.slice(0,n),+v.slice(n+1))},
 resume(v){if(resume(v)){if(S.kind==='net')noteRoom()}else render()},
 drop:v=>openSheet({k:'drop',id:v}),dropok(v){dropSave(v);if(store.here()===v)store.here(null);closeSheet();render()},
 pick(v){const w=viewer(),ph=S.g.phase,o=ph&&ph.opts[w][+v];if(o&&!o.dis&&waits(w))pick(w,S.fate&&ph.fate&&o.s?{i:+v,f:1}:+v)},
 fate(){S.fate=!S.fate;render()},
 next(){if(S.rv&&!S.rv.done)return showAll(S.rv.box);const v=view();if(v.k!=='report')return;if((S.page||0)<pages(v.r).length-1){S.page=(S.page||0)+1;render();return}S.page=0;S.seen[v.w]=v.i+1;if(sharedRead())S.seen=[v.i+1,v.i+1];save();render()},
 mine(v){S.hold=+v;render()},guess(v){if(!S.guess){S.guess={j:+v};render()}},noask:()=>askDone(null),
 nudge(){if(Date.now()-(S.nudged||0)<4000)return;S.nudged=Date.now();sayEmo(NUDGE);toast(t('催过了','Nudged'));closeSheet();render();setTimeout(()=>{if(S.kind)render()},4100)},
 emo(v){sayEmo(+v);closeSheet()},
 chat(){const i=sheetBox.querySelector('[data-in=chat]');if(i&&i.value.trim()){sayChat(i.value);closeSheet()}},
 open(v){const[k,x]=v.split(':');if(k!=='own')return openSheet(k==='hero'?{k,i:+x}:k==='codex'?{k,p:x||'villain'}:{k});
  openSheet({k,ex:IDEAS.slice().sort(()=>Math.random()-.5).slice(0,3)});if(matchMedia('(pointer:fine)').matches)sheetBox.querySelector('textarea').focus()},
 page(v){S.sheet.p=v;S.sheet.top=true;drawSheet()},ex(v){const f=sheetBox.querySelector('textarea');f.value=S.sheet.text=pair(S.sheet.ex[+v])},
 ownok(){const f=sheetBox.querySelector('textarea'),x=f&&f.value.trim();if(x)ownWords(viewer(),x,S.fate);else toast(t('先写一句吧','Write something first'))},
 close:closeSheet,host(v){prefs.host=v;savePrefs();render()},
 speak(){prefs.speak=!prefs.speak;savePrefs();if(prefs.speak)speak(t('好，我来念。','All right, I’ll read.'));else hush();render()},
 again,copy:()=>copyText(storyText(),t('故事复制好了','Your story is copied'))};

document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-a]');
 if(!el){if(S.rv&&!S.rv.done&&e.target.closest('.table'))showAll(S.rv.box);return}
 const a=el.dataset.a;if(el.disabled||!ACT[a]||(SLOW.has(a)&&Date.now()<(S.guard||0)))return;ACT[a](el.dataset.v)});
document.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.in,v=e.target.value;
 if(k==='code')S.typed=v;else if(k==='own'&&S.sheet)S.sheet.text=v;
 else if(S.m&&(k==='name'||k==='gender'||k==='bio')){S.m.h[k]=v;if(k==='name')S.m.named=true;drawMakerFigure()}});
document.addEventListener('keydown',e=>{const f=e.target,typing=/^(INPUT|TEXTAREA)$/.test(f.tagName);
 if(e.key==='Escape'&&S.sheet)return closeSheet();
 if(e.key==='Enter'&&typing&&!e.isComposing&&!e.shiftKey){const go={code:'join',chat:'chat',own:'ownok'}[f.dataset.in];if(go){e.preventDefault();ACT[go]()}else if(f.tagName==='INPUT')f.blur();return}
 if(e.key==='Tab'&&S.sheet){const l=[...sheetBox.querySelectorAll('button:not([disabled]),input,textarea')],a=l[0],b=l[l.length-1],out=!l.includes(f);
  if(e.shiftKey?(f===a||out):(f===b||(out&&!sheetBox.contains(f)))){e.preventDefault();(e.shiftKey?b:a).focus()}return}
 if(typing||S.sheet||e.metaKey||e.ctrlKey||e.altKey)return;
 if(/^[1-9]$/.test(e.key)){const b=app.querySelector(`.choices [data-k="${e.key}"]`);if(b){e.preventDefault();b.click()}}
 else if(e.key==='Enter'&&f.tagName!=='BUTTON'){const b=app.querySelector('.foot .btn, .cover .btn');if(b){e.preventDefault();b.click()}}});
addEventListener('pagehide',hush);

/* start: a link with a room code, or whatever this tab was playing, or home */
clearTable();
{const code=Net.cleanCode(new URLSearchParams(location.search).get('r')||''),kept=code?'r-'+code:store.here(),s=kept&&saves().find(x=>x.id===kept);
 if(s&&resume(s.id)){if(S.kind==='net')noteRoom()}else if(code)joinRoom(code);else render()}
window.App={S,Net,render,storyText,skillWords,view};
})();
