/* The rules. The open world (map, days, towns, class paths) is in open.js, the nations in nations.js, the people of the land in folk.js, the telling of the plot in plot.js, the heroes’ past in past.js: load them in this order right after this file. Both phones run this with the same seed and the same list of choices, so they always agree. No Math.random in Game. */
const STATS=['str','agi','int','per','cha','luk'];
const SK={};[...C.skills,...C.wildSkills].forEach(s=>SK[s.id]=s);
const clamp=(v,a,b)=>v<a?a:v>b?b:v, R=Math.round, F=Math.floor;
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const A=(zh,en)=>[zh,en];
const hasKey=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);

/* ---------- things that come from people or from the AI host: trust nothing ---------- */
const Safe={
 /* plain one-line text: no control or direction characters, no broken halves of a character */
 str(x,n){if(typeof x!=='string')return'';return x.slice(0,4000).replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g,' ').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,'').replace(/ {2,}/g,' ').trim().slice(0,n).replace(/[\ud800-\udbff][\udc00-\udfff]|[\ud800-\udfff]|\ufffd/g,m=>m.length===2?m:'').trim()},
 /* host text: may name the players as {me} {ally} (rumours: {w}); every other brace goes */
 txt(x,n,ok){return Safe.str(x,n).replace(/\{[^{}]*$/,'').replace(/\{(\w+)\}|[{}]/g,(m,k)=>k&&ok.includes(k)?m:'').trim()},
 pair(x,n,ok){if(!Array.isArray(x)||x.length!==2)return null;const r=[Safe.txt(x[0],n,ok),Safe.txt(x[1],n,ok)];return r[0]&&r[1]?r:null},
 dc(x){return typeof x==='number'&&Number.isFinite(x)?clamp(R(x),6,18):null},
 B:{h:[-20,25],g:[-40,60],m:[-4,6],f:[0,2],p:[0,2],b:[0,2],w:[0,2],c:[0,2],r:[-3,3]},
 word(t){
  if(/^[lLFWQN]$/.test(t))return t;
  let m=t.match(/^S:([a-z]+)([+-]\d{1,3})$/);if(m)return STATS.includes(m[1])&&+m[2]?'S:'+m[1]+(+m[2]>0?'+1':'-1'):null;
  m=t.match(/^@([a-z]+)([+-]\d{1,3})$/);if(m){const v=clamp(+m[2],-2,2);return hasKey(C.factions,m[1])&&v?'@'+m[1]+(v>0?'+':'')+v:null}
  m=t.match(/^&([a-z]+)([+-])\d{1,3}$/);if(m)return hasKey(C.biomes,m[1])?'&'+m[1]+m[2]+'1':null;
  m=t.match(/^([2~]?)([TKI]):(\w+|\?)$/);if(m)return (m[2]==='T'?hasKey(C.conds,m[3]):m[2]==='I'?hasKey(C.relics,m[3]):m[3]==='?'||(hasKey(SK,m[3])&&!SK[m[3]].path))?t:null;
  m=t.match(/^([2~]?)([hgmfpbwcr])([+-]\d{1,4})$/);if(m){const b=Safe.B[m[2]],v=clamp(+m[3],b[0],b[1]);return v?(m[2]==='r'?'':m[1])+m[2]+(v>0?'+':'')+v:null}
  return null},
 fx(x){if(typeof x!=='string')return'';const o=[];for(const t of x.slice(0,400).split(/\s+/)){const w=t&&Safe.word(t);if(w&&!o.includes(w)&&o.length<5)o.push(w)}return o.join(' ')},
 /* the host's ruling on a player's own idea */
 judge(j){if(!j||typeof j!=='object'||Array.isArray(j)||!STATS.includes(j.s))return null;const dc=Safe.dc(j.dc),N=['me','ally'],ok=Safe.pair(j.ok,400,N),no=Safe.pair(j.no,400,N);
  if(dc===null||!ok||!no||(j.fx!==undefined&&typeof j.fx!=='string')||(j.nf!==undefined&&typeof j.nf!=='string'))return null;return{s:j.s,dc,ok,no,fx:Safe.fx(j.fx),nf:Safe.fx(j.nf)}},
 /* a whole scene from the host, in the shape of C.events */
 scene(e){if(!e||typeof e!=='object'||Array.isArray(e))return null;const N=['me','ally'],t=Safe.pair(e.t,60,[]),x=Safe.pair(e.x,400,N);if(!t||!x||!Array.isArray(e.o)||e.o.length!==3)return null;
  const o=[];for(const q of e.o){if(!Array.isArray(q)||q.length!==7||!STATS.includes(q[0]))return null;const dc=Safe.dc(q[1]),l=Safe.pair(q[2],80,N),ok=Safe.pair(q[3],400,N),no=Safe.pair(q[5],400,N);if(dc===null||!l||!ok||!no||typeof q[4]!=='string'||typeof q[6]!=='string')return null;o.push([q[0],dc,l,ok,Safe.fx(q[4]),no,Safe.fx(q[6])])}
  let r=null;if(e.r!==undefined&&e.r!==null){if(!Array.isArray(e.r)||e.r.length!==2)return null;r=e.r.map(p=>Safe.pair(p,120,['w']));if(!r[0]||!r[1]||r.some(p=>!p[0].includes('{w}')||!p[1].includes('{w}')))r=null}
  const arts=[...C.events,...C.chains,...Object.values(C.cast)].map(q=>q.a);
  return{id:'ai:'+hash(t[0]+x[0]),by:typeof e.by==='string'&&/^\w{2,40}$/.test(e.by)?e.by:null,why:Safe.pair(e.why,160,[]),a:arts.includes(e.a)?e.a:'path',c:hasKey(C.folk,e.c)?e.c:'folk',t,x,o,r,ai:1}},
 set(s){s=s&&typeof s==='object'?s:{};const n=(v,d)=>v===0||v===1||v===2?v:d;return{...s,seed:(Number(s.seed)>>>0)||1,mode:['coop','versus','shady'].includes(s.mode)?s.mode:'coop',len:s.len===3&&((C.mains||[]).length||(C.towns||[]).length)?3:n(s.len,1),diff:n(s.diff,1),chaos:n(s.chaos,1),main:(C.mains||[]).some(m=>m.id===s.main)?s.main:'vote',pro:s.pro===0?0:1}},
 hero(h,i){h=h&&typeof h==='object'?h:{};const key=(o,k)=>hasKey(o,k)?k:Object.keys(o)[0],pts={},src=h.pts&&typeof h.pts==='object'?h.pts:{};let left=4;
  STATS.forEach(s=>{const v=clamp(F(Number(src[s]))||0,0,left);if(v){pts[s]=v;left-=v}});
  return{...h,name:Safe.str(h.name,24)||['甲','乙'][i],bio:Safe.str(h.bio,80),race:key(C.races,h.race),cls:key(C.classes,h.cls),bg:key(C.bgs,h.bg),trait:key(C.traits,h.trait),flaw:key(C.flaws,h.flaw),goal:key(C.goals,h.goal),pts}}};

/* How strong anything of level L is, next to level 1: 1.6 at 18, 3 at 43, 7.8 at 99. What you learn and wear comes on top (grown), so the best blow at 99 is about sixty times that at 1.
   Every flat number (health, power, armour, shields, healing) is written for level 1 and multiplied by this. */
const scale=L=>1+.03*(L-1)+.0004*(L-1)*(L-1);
/* what a player of level L has usually gained from skills, perks and gear: foes of that level are made to match */
const curve=(t,L)=>{for(let i=1;i<t.length;i++)if(L<=t[i][0]){const[a,x]=t[i-1],[b,y]=t[i];return x+(y-x)*(L-a)/(b-a)}return t[t.length-1][1]};
/* the whole strength of a foe of level L, for telling danger and for experience */
const might=L=>scale(L)*curve(BAL.grownAtk,L);
const FLAT={hp:1,pow:1,arm:1,regen:1,sh0:1};
/* every number that decides how hard the game is */
const BAL={
 hp:[1.04,1,.97],atk:[1.58,2.06,2.51],     // by difficulty: harder means sharper blows, not longer fights
 len:[1.2,1.07,1.02,.7],lenHp:[1.08,1.02,.97,1.1],   // by length: attack, health
 act:[.89,1.02,1.05],actHp:[1,1,1],                // by act: attack, health
 epic:[.86,.85,1.16],                       // the same for the epic, where an act is several nations long
 fight:{hp:[3.9,2.45,1.75],atk:[1.15,.78,.6]},elite:{hp:3.1,atk:1.15},guard:{hp:4.2,atk:1.12},boss:{hp:9.8,atk:1.45},
 /* levels. xp: how much a point of experience is worth, by length; ten make a level. at: the level the wardens and the final foe wait for you at */
 xp:[1.12,1.5,1.98,2.45],at:[[7,13,19],[10,19,28],[15,29,43],[34,66,94]],
 grownHp:[[1,.95],[3,1],[9,1.35],[15,1.85],[21,2.4],[27,2.85],[33,3.3],[45,4],[57,4.8],[69,5.8],[81,7.4],[99,9]],grownAtk:[[1,.95],[3,1],[9,1.15],[15,1.3],[21,1.5],[33,1.8],[45,2.1],[69,2.8],[99,3.6]],
 heavy:2.3,all:.68,                        // a wound-up blow, a sweep
 breath:.2,rest:.9,wake:.6,toll:.35,         // what a won fight mends; health after waking up from a lost one, and the share of gold that is gone
                                 // share of missing health you get back after a win
 back:[.27,.4],                            // health after Death's table: one of you managed it, both did
 again:40,                                 // weight of a friend's road (a stranger's is 16) once somebody has a task for you
 chain:90,                                 // how likely an old debt is to turn up at the next story stop
 bond:[45,15,6],split:35,                 // chance that a small kindness (+1) sticks (distant, close, very close); that a split at the fork costs 1
 duel:.35,duelHeal:.85,duelDot:.5};

class Game{
 constructor(set,heroes){
  set=Safe.set(set);heroes=[0,1].map(i=>Safe.hero(heroes&&heroes[i],i));
  this.set=set;this.s=set.seed;this.mode=set.mode;
  this.reports=[];this.phase=null;this.q=[];this.loot=[];this.fight=null;this.over=null;
  this.flags={};this.fac={};for(const k in C.factions)this.fac[k]=0;
  this.deeds=[];this.clue={};this.lore=[];this.seenW={};this.combo={};this.cast={};this.quests=[];this.used={};this.forks=[];this.kin={};this.scenes=[];this.sceneIds={};
  this.bond=2;this.act=0;this.node=0;this.count=0;this.lvl=1;this.xp=0;this.picks=0;this.trail=[];this.revived=false;
  this.per=[3,4,6,6][set.len];this.world=!!((C.mains&&C.mains.length)||(C.towns&&C.towns.length)); // with a world: a map and days instead of three paths
  this.pay=[];this.jobs=[];this.main=null;this.took={};this.result={};this.missed={};this.setBy={};this.tale={};this.day=0;this.left=0;
  const bio=this.shuffle(Object.keys(C.biomes));this.biomes=[bio[0],bio[1],bio[2]];
  this.v={n:this.pick(C.vName),t:this.pick(C.vTrue),why:this.pick(C.vWhy),from:this.pick(C.vFrom),lie:this.pick(C.vLie),weak:this.pick(['fire','ice','bolt','holy','dark','poison','sound','phys']),twist:this.shuffle(C.vTwist).slice(0,2)};
  this.v.nm=this.v.n.length>1?this.v.n:this.v.n[0];
  this.law=this.pick(C.laws);
  this.castPool=this.shuffle(Object.keys(C.cast).filter(k=>!C.cast[k].when)).slice(0,this.world?OPEN.people[set.len]:[2,3,4,4][set.len]);
  this.forkPool=this.shuffle(C.forks);
  this.P=heroes.map((h,i)=>this.mk(h,i));this.nationsStart();this.folkStart();this.plotStart();this.pastStart();this.clsFirst=this.int(0,1);
  this.prologue();
 }
 /* dice */
 rnd(){let t=this.s=(this.s+0x6D2B79F5)>>>0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
 int(a,b){return a+F(this.rnd()*(b-a+1))}
 pick(a){return a[F(this.rnd()*a.length)]}
 ch(p){return this.rnd()*100<p}
 shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=F(this.rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 wpick(o){let t=0;for(const k in o)t+=o[k];let r=this.rnd()*t;for(const k in o){r-=o[k];if(r<0)return k}return Object.keys(o)[0]}
 /* people */
 mk(h,i){
  const c=C.classes[h.cls],r=C.races[h.race],b=C.bgs[h.bg],p={i,isP:1,h,st:{},stats:{}};
  STATS.forEach(s=>p.stats[s]=1+(c.s[s]||0)+(r.s[s]||0)+(b.s[s]||0)+((h.pts&&h.pts[s])|0));
  p.gold=10+(b.g||0);p.fame=0;p.fate=1+(r.fate||0);p.pot=1+(b.p||0);p.bomb=b.b||0;p.curse=0;p.bless=0;
  const f=C.pool[h.cls];p.sk=[1,2].map(n=>f+n).filter(x=>SK[x]).map(id=>({id,r:1}));p.path=null;p.scene=0;p.cd={};p.perks=[];p.relics=[];p.conds=[];p.scars=0;
  p.nine=!!r.nine;p.odds=false;p.weird={};
  p.n={ones:0,twenties:0,dmg:0,heal:0,downs:0,own:0,kills:0,ok:0,max:0,big:0,good:0};
  const wi=c.wi>=0?c.wi:{fighter:0,mage:3,ranger:4,rogue:2,cleric:5,bard:6,necro:10,alch:7}[h.cls]||0,ai=c.ai>=0?c.ai:{fighter:0,mage:4,ranger:0,rogue:1,cleric:4,bard:0,necro:4,alch:0}[h.cls]||0;
  p.gear={w:this.gearOf('w',wi,0,[],1),a:this.gearOf('a',ai,0,[],1),t:null};p.legend=null;p.form=false;
  p.mission=null;p.max=this.maxhp(p);p.hp=p.max;p.en=0;p.men=c.en;return p}
 M(p,k){let v=0,g=0;const add=m=>{if(m&&m[k])v+=m[k]};
  add(C.races[p.h.race].m);for(const s of ['w','a','t'])if(p.gear[s]&&p.gear[s].m[k])g+=p.gear[s].m[k]; // gear carries the numbers of the level it was made for
  p.perks.forEach(id=>add(C.perks.find(x=>x.id===id).m));p.relics.forEach(r=>add(C.relics[r.id].m));p.conds.forEach(c=>add(C.conds[c.id].m));if(p.path)add(C.paths[p.path].m);if(p.legend)add(this.legendOf(p.legend).m);if(k==='chk'&&this.mateIs('check'))v++;if(k==='pow'&&this.mateIs('power'))v+=2;
  return FLAT[k]?R(v*scale(this.lvl)+g):v+g}
 stat(p,s){return Math.max(0,p.stats[s]+this.M(p,s)+(s===C.classes[p.h.cls].main?this.M(p,'main'):0))}
 maxhp(p){return Math.max(10,R((C.classes[p.h.cls].hp-2*(p.scars||0))*scale(this.lvl))+this.M(p,'hp'))}
 sync(p){const m=this.maxhp(p);if(m>p.max&&p.hp>0)p.hp+=m-p.max;p.max=m;if(p.hp>m)p.hp=m}
 pow(p){const c=C.classes[p.h.cls];let v=6.5+2*this.stat(p,c.main);if(p.relics.some(r=>C.relics[r.id].famepow))v+=Math.min(8,F(p.fame/3));return v*scale(this.lvl)+this.M(p,'pow')}
 attire(p){const g=p.gear,s=(g.a?g.a.r*2:0)+(g.w?g.w.r:0)+(g.t?g.t.r+(g.t?1:0):0);return s>=8?4:s>=5?3:s>=3?2:s>=1?1:0}
 al(p){return this.P[1-p.i]}
 has(p,c){return p.conds.some(x=>x.id===c)}
 L(id){return this.law.id===id}
 /* reports */
 open(k,title,art){if(this.rep&&!this.rep.snap)this.rep.snap=this.snap();this.rep={k,title,art:art||null,lines:[],act:this.act,biome:this.here};this.reports.push(this.rep);return this.rep}
 say(t,a,c){this.rep.lines.push({k:'say',t,a:a||{},c:c||''})}
 log(t,a,c){this.rep.lines.push({k:'log',t,a:a||{},c:c||''})}
 dm(s){this.rep.lines.push({k:'dm',s})}
 gain(p,key,val,x){const L=this.rep.lines,l=L[L.length-1];const it=[key,val,x];if(l&&l.k==='gain'&&l.p===p.i)l.it.push(it);else L.push({k:'gain',p:p.i,it:[it]})}
 snap(){return this.P.map(p=>({hp:Math.max(0,p.hp),max:p.max,en:p.en,men:p.men,gold:p.gold,fame:p.fame,fate:p.fate,pot:p.pot,bomb:p.bomb,sh:p.st.sh||0,lvl:this.lvl,sk:p.sk.map(s=>s.id),gear:{w:p.gear.w,a:p.gear.a,t:p.gear.t},conds:p.conds.map(c=>c.id),scars:p.scars,path:p.path,legend:p.legend,form:p.form}))}
 /* flow */
 prologue(){
  this.open('intro',C.worldName,'map');(this.world?C.lore.slice(0,2):C.lore).forEach(l=>this.say(l));
  this.P.forEach((p,i)=>{this.say(A('{me}，{race}{cls}。{call}。','{me}, {race} {cls}, {call}.'),{me:{P:i},race:C.races[p.h.race].n,cls:C.classes[p.h.cls].n,call:C.bgs[p.h.bg].call});if(p.h.bio)this.say(A('关于{me}，还有人说：“{q}”','They also say of {me}: “{q}”'),{me:{P:i},q:p.h.bio},'q')});
  if(!this.world||this.mode!=='coop')this.say(this.mode==='versus'?A('你们走同一条路，但终点只有一个位置。整片大地都在下注。','You walk the same road, but there’s one place at the end of it. The whole land is taking bets.'):
   this.mode==='shady'?A('你们结伴同行。各自的口袋里，都有一张没给对方看的纸条。','You travel together. Each of you has a note in a pocket that the other hasn’t seen.'):
   A('那天夜里，裂缝亮了一下。你们同时抬头，看见了对方。','That night the crack in the sky flickered. You both looked up, and then saw each other.'));
  this.secrets();
  this.beforeRoad();
  if(this.set.main!=='vote')this.q.push(()=>{this.open('main',A('翻开书','The Book Opens'),'star');this.setMain(this.set.main)});
  else if(C.mains&&C.mains.length)this.q.push(()=>this.phMain());else this.herald();
  this.q.push(()=>this.actCard());this.end()}
 herald(){if(this.main){this.later.push(()=>this.say(A('今天的天象是【{l}】：{d}。','The sky’s mood today is {l}: {d}.'),{l:this.law.n,d:this.law.d}));return}
  this.say(A('远方有一个名字正在醒来：{v}。没有人知道它想要什么。','Far away a name is waking: {v}. Nobody knows what it wants.'),{v:this.vn},'big');
  this.say(A('此刻的天象是【{l}】：{d}。','The sky’s present mood is {l}: {d}.'),{l:this.law.n,d:this.law.d});
}
 secrets(){if(this.mode!=='coop'){const m=this.shuffle(C.missions);this.P.forEach((p,i)=>{p.mission=m[i].id;this.rep.lines.push({k:'secret',p:i,id:m[i].id})})}}
 actCard(){const b=C.biomes[this.biomes[this.act]],T=[A('第一幕　启程','Act One: Setting Out'),A('第二幕　裂变','Act Two: The Breaking'),A('第三幕　终局','Act Three: The End of the Road')][this.act];
  const stay=this.world&&this.leg>0,tn=this.nextTown=this.world?this.newTown(this.biomes[this.act]):null,seen=!!tn&&this.towns.includes(tn.n[1]);if(this.world&&this.act&&!stay)this.recap(this.act-1);this.open('act',stay?b.n:T,'map');const back=this.world&&this.act>0&&this.prev===this.biomes[this.act];this.say(back?seen?A('你们还在【{b}】，又回到了先前落过脚的镇子。','You’re still in {b}, back in a town where you’ve stayed before.'):A('你们还在【{b}】，换了个镇子落脚。','You’re still in {b}, in another town.'):A('你们踏入【{b}】。','You enter {b}.'),{b:b.n},'big');if(this.world)this.say1(b.l);else this.say(b.l);const rl=C.realm&&C.realm[this.biomes[this.act]];if(rl&&rl.law&&!this.world)this.say(rl.law);if(stay&&this.goal())this.say(A('你们还在做的事：{g}','Still ahead of you: {g}'),{g:this.goal()},'goal');
  if(this.act===2&&!stay){const f=this.P[0].fame+this.P[1].fame;if(f>=16){const p=this.P[0].fame>=this.P[1].fame?this.P[0]:this.P[1];this.say(A('路口有人在唱一首新歌，副歌是你们的名字。歌手看见你们，差点从箱子上摔下来。','Someone at the crossroads is singing a new song. The chorus is your names. The singer sees you and nearly falls off the crate.'));this.fx(p,'I:song')}}
  if(this.world){this.makeMap();if(this.main&&!this.epic&&this.act)this.herald()}}
 end(){ // after a step: snapshot, then move on until a choice is needed
  this.rep.snap=this.snap();
  let guard=0;while(!this.phase&&!this.over&&guard++<90)this.next();
  this.reports.forEach(r=>{if(!r.snap)r.snap=this.snap()})}
 next(){
  if(this.fight){const f=this.fight;this.fight=null;return this.battleStart(f)}
  this.checkAll();
  if(this.pay.length)return this.payJob();if(this.xp>=10&&this.lvl<99)return this.levelUp();
  if(this.loot.length)return this.phLoot();
  if(this.q.length)return this.q.shift()();
  if(this.world)return this.phMap();
  this.phPath()}
 set_(k,o){const ph=Object.assign({k,opts:[[],[]],need:[true,true],text:[],title:null,art:null},o);
  for(const i of [0,1])if(!ph.need[i])ph.opts[i]=[];this.phase=ph}
 /* a choice is {i:index, f:use fate, x:own words} */
 submit(c){
  const ph=this.phase;if(!ph||this.over)return;this.phase=null;c=Array.isArray(c)?c:[];
  const nz=(x,i)=>{if(!ph.need[i])return null;const o=x&&typeof x==='object'?x:{i:x},op=ph.opts[i],f=!!o.f&&!!ph.fate&&this.P[i].fate>0;
   if(o.i===99&&ph.own&&ph.own[i]){const w=Safe.str(o.x,60);if(w)return{i:99,x:w,f,j:ph.k==='talk'?Safe.talk(o.j):Safe.judge(o.j)}}
   let n=Number.isInteger(o.i)&&o.i>=0&&o.i<op.length&&!op[o.i].dis?o.i:op.findIndex(q=>!q.dis);if(n<0)n=0;return{i:n,f}};
  if((ph.k==='path'||ph.k==='map')&&c[0]&&typeof c[0]==='object'&&c[0].ev)this.addScene(c[0].ev);
  if(ph.k==='map'&&c[0]&&typeof c[0]==='object'&&c[0].who)this.addWho(c[0].who);
  let cs=[nz(c[0],0),nz(c[1],1)];if(cs.some((x,i)=>x&&x.i!==99&&ph.opts[i][x.i].tag==='talk')){this.sideTalk(cs,ph);this.end();return}
  let q=ph;if(ph.full){cs=cs.map((x,i)=>x||ph.kept[i]);q=Object.assign({},ph,{opts:ph.full})}
  this['do_'+ph.k](cs,q);this.end()}
 spend(p){p.fate--;this.quest('fate2')}
 addScene(e){const v=Safe.scene(e);if(!v||this.scenes.length>=3||this.sceneIds[v.id])return;if(this.world&&!this.sceneNode(v))return;this.sceneIds[v.id]=1;if(!this.world)this.scenes.push(v)}
 /* checks */
 modOf(p,s){return this.stat(p,s)+(C.traits[p.h.trait].s===s?2:0)+this.M(p,'chk')+(p.bless>0?3:0)-Math.min(3,p.curse)+(this.L('kind')?2:0)}
 odds(p,s,dc,adv){let w=0;const m=this.modOf(p,s);for(let d=1;d<=20;d++){let v=d;if(this.L('poles')){if(d<=3)v=1;if(d>=18)v=20}if(v===20||(v!==1&&v+m>=dc))w++}const q=w/20;return R(100*(adv?1-(1-q)*(1-q):q))}
 roll(p,s,dc,adv){return this.show(this.cast_(p,s,dc,adv))}
 show(r){this.rep.lines.push(r.line);if(r.chalk)this.log(A('本来是 1。{me}用【{r}】添了几笔，它就成了 20。这东西也用完了。','It was a 1. {me} adds a few strokes with {r}, and now it’s a 20. That was the last of it.'),{me:{P:r.line.p},r:C.relics[r.chalk].n},'crit');if(r.nat){this.dm(r.nat===20?'n20':'n1');this.quest('extreme')}return r}
 cast_(p,s,dc,adv){
  const one=()=>{let d=this.int(1,20);if(this.L('poles')){if(d<=3)d=1;else if(d>=18)d=20}return d};
  let d=one(),d2=null;if(adv){d2=one();if(d2>d)[d,d2]=[d2,d]}
  const m=this.modOf(p,s);let was=0,chalk=null;if(d===1&&(chalk=p.relics.find(r=>C.relics[r.id].chalk))){was=1;d=20;p.relics.splice(p.relics.indexOf(chalk),1);this.sync(p)}
  const nat=d===20?20:d===1?1:0,ok=nat===20||(nat!==1&&d+m>=dc);
  if(p.bless>0)p.bless--;if(nat===20)p.n.twenties++;if(nat===1)p.n.ones++;if(ok)p.n.ok++;
  const line={k:'roll',p:p.i,s,d,d2,m,dc,ok,nat};if(was)line.was=1;return{ok,nat,d,line,chalk:chalk&&chalk.id}}
 opt(p,s,dc,o){return Object.assign({s,dc,pct:this.odds(p,s,dc),pctf:this.odds(p,s,dc,1)},o)}
 /* effects written as short words */
 fx(p,str){
  for(let t of (str||'').split(' ')){if(!t)continue;let ts=[p];if(t[0]==='2'){ts=this.P;t=t.slice(1)}else if(t[0]==='~'){ts=[this.al(p)];t=t.slice(1)}
   for(const q of ts)this.fx1(q,t)}}
 fx1(p,t){
  if(t==='F'){this.fight={from:this.cur&&this.titleOf(this.cur)||null,main:!!this.curMain};return}if(t==='W')return this.wild(p);if(t==='Q')return this.learnClue(p);if(t==='N')return this.learnLore();
  if(t==='l')return this.addLoot(p,0);if(t==='L')return this.addLoot(p,2);
  if(t==='Xg'){const[a,b]=this.P,d=b.gold-a.gold;[a.gold,b.gold]=[b.gold,a.gold];if(d){this.gain(a,'g',d);this.gain(b,'g',-d)}return}
  if(t==='Xh'){const[a,b]=this.P;const x=a.hp/a.max,y=b.hp/b.max,h=[a.hp,b.hp];a.hp=Math.max(1,R(y*a.max));b.hp=Math.max(1,R(x*b.max));this.P.forEach((q,i)=>{if(q.hp!==h[i])this.gain(q,'h',q.hp-h[i])});return}
  if(t[0]==='&'){const m=t.match(/^&(\w+)([+-]\d+)$/);if(m)this.stand(m[1],+m[2]);return}if(t[0]==='%'){const m=t.match(/^%(\w+)-(\w+)([+-]\d+)$/);if(m)this.relate(m[1],m[2],+m[3]);return}
  if(t[0]==='x'&&t[1]==='!'){delete this.flags[t.slice(2)];return}
  if(t[0]==='!'){const f=t.slice(1);if(this.cur){this.setBy[f]=this.cur;if(this.did&&this.did.id===this.cur)this.setHow[f]=this.did}if(!this.flags[f])this.flags[f]=this.count+1;if(f==='goose')delete this.flags.goosebad;if(f==='dragonally')delete this.flags.dragonmom;return}
  if(t[0]==='@'){const m=t.match(/@(\w+?)([+-]\d+)/);if(!m||!hasKey(this.fac,m[1]))return;this.fac[m[1]]+=+m[2];this.rep.lines.push({k:'fac',f:m[1],v:+m[2]});return}
  if(t[1]===':'){const v=t.slice(2);
   if(t[0]==='S'){const m=v.match(/(\w+)([+-]\d+)/);p.stats[m[1]]=Math.max(0,p.stats[m[1]]+ +m[2]);this.sync(p);return this.gain(p,'stat',+m[2],m[1])}
   if(t[0]==='K')return this.learn(p,v==='?'?this.pick(C.wildSkills.filter(x=>!x.path)).id:v);if(t[0]==='T')return this.cond(p,v);if(t[0]==='I')return this.relic(p,v)}
  const k=t[0],n=parseInt(t.slice(1),10);
  if(k==='h')return this.heal(p,R(n*scale(this.lvl)));
  if(k==='g'){let v=n;if(n>0){v=R(n*(1+this.M(p,'gold')/100)*(this.L('gold')?1.5:1))}v=Math.max(-p.gold,v);p.gold+=v;if(v)this.gain(p,'g',v);return}
  const f={m:'fame',f:'fate',p:'pot',b:'bomb',w:'bless',c:'curse'}[k];if(f){const v=Math.max(-p[f],n);p[f]+=v;if(v)this.gain(p,k,v);return}
  if(k==='r'){const o=this.bond;if(n===1&&!this.ch(BAL.bond[o<4?0:o<7?1:2]))return; // small kindnesses count less the closer you are
   this.bond=clamp(o+n,0,12);if(this.bond!==o)this.rep.lines.push({k:'bond',v:this.bond-o})}}
 heal(p,n){ // outside a fight nobody dies, but it costs
  if(n>0&&this.L('mend'))n=R(n*1.5);const o=p.hp;p.hp=clamp(p.hp+n,-99,p.max);
  if(p.hp<=0){p.hp=1;p.n.downs++;p.scars++;const g=R(p.gold*.2);p.gold-=g;if(o!==1)this.gain(p,'h',1-o);if(g)this.gain(p,'g',-g);this.log(A('{me}眼前一黑。醒来时多了一道疤，少了些金币。','{me} blacks out, and wakes with a new scar and a lighter purse.'),{me:{P:p.i}},'bad');this.sync(p);return}
  if(p.hp!==o)this.gain(p,'h',p.hp-o)}
 learn(p,id){const s=p.sk.find(x=>x.id===id);if(s){s.r++;this.gain(p,'up',s.r,id)}else if(p.sk.length<8){p.sk.push({id,r:1});this.gain(p,'sk',1,id)}else{const o=this.pick(p.sk);o.r++;this.gain(p,'up',o.r,o.id)}}
 cond(p,id){if(this.calm&&this.ODD.includes(id))return;const c=p.conds.find(x=>x.id===id),t=C.conds[id].t;if(c)c.left=t;else p.conds.push({id,left:t});p.weird[id]=1;this.gain(p,'cond',t,id);this.quest('cond2');this.sync(p)}
 relic(p,id){if(p.relics.some(r=>r.id===id)&&id!=='shard'){this.fx1(p,'g+20');return}p.relics.push({id,age:0});this.gain(p,'relic',1,id);this.sync(p)}
 /* a clue never tells what the main story has not told yet */
 /* what can be learned about the villain right now */
 clueOpen(){return Object.keys(C.clues).filter(k=>!this.clue[k]).filter(k=>!this.main||({weak:true,why:this.vKnown&&this.act>0,from:this.vKnown&&this.act>0,lie:this.beatOver,name:this.beatOver})[k])}
 learnClue(p){const l=this.clueOpen();if(!l.length){if(this.world&&p&&p.h)this.fx(p,'m+1');return this.learnLore()}
  const k=this.main&&l.includes('name')?'name':this.pick(l);this.clue[k]=1;this.facts.push({k:'clue',id:k});this.rep.lines.push({k:'clue',id:k})}
 /* here: at a fire, in a library, on the road. Anywhere else, and right after a clue, it would only get in the way, so it waits */
 learnLore(here){const L=this.rep.lines;if(this.world){if(!here||L.length&&L[L.length-1].k==='clue'){this.oweLore++;return}if(this.oweLore)this.oweLore--}const left=C.secrets.map((_,i)=>i).filter(i=>!this.lore.includes(i));if(left.length){const i=this.pick(left);this.lore.push(i);this.rep.lines.push({k:'lore',i})}this.quest('lore2')}
 clueN(){return Object.keys(this.clue).length}
 wild(p){if(this.calm)return;const w=this.amb?this.amb(C.wild):this.once(C.wild);if(!w)return;this.say(w[0],{me:{P:p.i},ally:{P:1-p.i}},'wild');this.fx(p,w[1])}
 maybeWild(p,extra){const b=[9,20,38][this.set.chaos]*(this.L('chaos')?1.8:1)+(extra||0);if(this.ch(b))this.wild(p)}
 /* gear */
 mkGear(bonus){const r=this.rnd()*100-(bonus||0)*18-Math.min(16,this.lvl*.8);const rar=bonus>=3?3:bonus>=2?(r<-30?3:2):r<4?3:r<24?2:r<60?1:0;
  const sl=this.pick(['w','a','t']),n=sl==='t'?Math.min(2,Math.max(1,rar)):Math.min(2,rar),fx=this.shuffle(C.gearFx.map((_,i)=>i)).slice(0,n);
  return this.gearOf(sl,F(this.rnd()*{w:C.weapons,a:C.armors,t:C.trinkets}[sl].length),rar,fx,this.lvl)}
 /* a piece of gear for a level: its flat numbers are fixed when it is made, so good finds age */
 gearOf(sl,b,r,fx,lv){const m={},k=[1,1,1.2,1.6][r],z=scale(lv),add=(o,x)=>{for(const q in o)m[q]=(m[q]||0)+o[q]*x*(FLAT[q]?z:1)};
  if(sl==='w')add({pow:2+2*r},1);if(sl==='a')add({hp:4+5*r,arm:.8*r},1);fx.forEach(i=>add(C.gearFx[i].m,k));for(const q in m)m[q]=R(m[q])||1;return{sl,b,r,fx,lv,m}}
 val(g){return 10+g.r*15}
 /* how good a piece is for you now, in one number */
 worth(g){return g?(1+g.r)*scale(g.lv):0}
 addLoot(p,b){const g=this.mkGear(b);this.loot.push([p.i,g]);this.gain(p,'loot',g.r,g)}
 phLoot(){const it=[null,null];for(const i of [0,1]){const j=this.loot.findIndex(l=>l[0]===i);if(j>=0)it[i]=this.loot.splice(j,1)[0][1]}
  const opts=[0,1].map(i=>it[i]?[{t:A('换上它','Put it on'),ic:'wear'},{t:A('送给{ally}','Give it to {ally}'),a:{ally:{P:1-i}},ic:'gift'},{t:A('卖掉，换 {n} 金币','Sell it for {n} gold'),a:{n:this.val(it[i])},ic:'coin'}]:[]);
  this.set_('loot',{title:A('战利品','Spoils'),items:it,opts,need:[!!it[0],!!it[1]],art:'loot'})}
 do_loot(c,ph){this.open('mini',A('收拾行囊','Packing Up'),'loot');
  for(const i of [0,1]){const g=ph.items[i];if(!g)continue;const p=this.P[i],me={me:{P:i},ally:{P:1-i},g:{gear:g}};
   if(c[i].i===0){p.gear[g.sl]=g;this.sync(p);this.log(A('{me}换上了{g}。','{me} puts on {g}.'),me,'good')}
   else if(c[i].i===1){const q=this.al(p),o=q.gear[g.sl];this.log(A('{me}把{g}递给了{ally}。','{me} hands {g} to {ally}.'),me,'good');this.fx(p,'r+1');
    if(this.worth(g)>=this.worth(o)){q.gear[g.sl]=g;this.sync(q);this.log(A('{ally}当场就换上了。','{ally} puts it on then and there.'),me)}else{q.gold+=this.val(g);this.gain(q,'g',this.val(g));this.log(A('{ally}很感动，然后悄悄卖掉了。','{ally} is touched, then quietly sells it.'),me)}}
   else{p.gold+=this.val(g);this.gain(p,'g',this.val(g))}}
  this.quest('gear')}
 /* the road */
 phPath(){
  if(this.node>=this.per)return this.actEnd();
  const o={story:46,battle:24,elite:this.act?9:4,shop:9,rest:10,gamble:6,contest:6,meld:7,chest:5,friend:16};
  if(!this.friendReady())delete o.friend;else if(this.castPool.some(k=>this.cast[k]&&this.cast[k].s===1))o.friend=BAL.again;const w=this.P.some(p=>p.hp<p.max*.5);if(w)o.rest+=14;
  const ks=[];while(ks.length<3){const k=this.wpick(o);ks.push(k);delete o[k]}
  if(!ks.includes('story')&&!ks.includes('friend')&&this.ch(65))ks[2]=this.friendReady()?'friend':'story';
  const due=this.due().length>0;if(due&&!ks.includes('story'))ks[ks.indexOf('friend')===0?1:0]='story';
  this.paths=ks.map(k=>({k,hid:this.ch(28)}));
  const opts=[0,1].map(i=>{const see=this.stat(this.P[i],'per')>=6;return this.paths.map(x=>({t:x.hid&&!see?this.UNK[hash(x.k+this.count)%this.UNK.length]:this.TEASE[x.k][(this.count+x.k.length)%this.TEASE[x.k].length],ic:x.hid&&!see?'unk':x.k,sub:x.k==='story'&&due?A('你们做过的一件事，好像在那边等着','Something you once did seems to be waiting there'):x.hid&&see?A('你的感知看穿了迷雾','Your Sense cuts through the fog'):null}))});
  this.set_('path',{title:A('岔路口','The Fork in the Road'),art:'path',opts,text:[{t:A('路在这里分成三条。你们各选一条；意见不合，就让骰子说话。','The road splits three ways. Each of you picks one. If you disagree, the dice decide.')}]})}
 do_path(c){
  this.node++;this.count++;this.open('mini',A('上路','Onward'),'path');let k=c[0].i;
  if(c[0].i===c[1].i){this.dm('same');this.fx(this.P[0],'r+1');this.quest('meld')}
  else{this.dm('split');if(this.ch(BAL.split))this.fx(this.P[0],'r-1');let a,b;do{a=this.int(1,20);b=this.int(1,20)}while(a===b);this.rep.lines.push({k:'versus',a,b});k=c[a>b?0:1].i;this.log(A('听{me}的。','{me}’s way it is.'),{me:{P:a>b?0:1}})}
  this.wear();
  const t=this.paths[k].k;this.trail.push([this.act,t]);this.quest('visit3',1,t);this.quest('gear');this.quest('fame');this.q.push(()=>this.told(),()=>this['n_'+t]());
  const d=t!=='story'&&this.due()[0];if(d&&this.count-(this.flags[d.need]||0)>=1&&this.count-(this.owed||0)>=2){this.owed=this.count;this.q.push(()=>this.n_owed())}
  this.exp(2)}
 wear(){this.P.forEach(p=>{p.conds=p.conds.filter(x=>--x.left>0||(this.log(A('{me}不再是【{c}】了。','{me} is no longer {c}.'),{me:{P:p.i},c:C.conds[x.id].n}),false));p.relics.forEach(r=>r.age++);this.sync(p);
   if(this.ch(12)){const f=C.flaws[p.h.flaw];if(!this.once([f.x]))this.log(A('{me}的老毛病又犯了：{f}。','{me} is at it again: {f}.'),{me:{P:p.i},f:f.n});else this.say(f.x,{me:{P:p.i}});this.fx(p,f.f)}})}
 friendReady(){return this.castPool.some(k=>{const c=this.cast[k];return !c||c.s===1||(c.s===2&&c.done)})}
 /* how the world looks at you */
 react(cls){
  const g=this.regard(this.here),out={cls,text:[],dc:g>=3?-1:g<=-3?1:0,price:0},w=this.nation().wear,f0=C.folk[cls],f=w==='low'?{lo:f0.hi,mid:f0.mid,hi:f0.lo}:f0,talk=cls!=='beast'; // some nations admire rags
  if(talk&&this.deeds.length&&this.ch(72)){
   const d=this.pick(this.deeds.slice(-7)),p=32+(this.P[0].fame+this.P[1].fame)*2+(d.b===this.act?18:0);
   const who=d.w.length>1?{P:2}:{P:d.w[0]},dr=this.inq?this.inq(d.r):d.r,ru={rumor:{t:dr,a:{w:who}}};
   let y;const gos=(l,a)=>{const t=this.unsaid?this.unsaid(l):this.pick(l);if(t)out.text.push({t,a,c:'npc'});return t}; // no pattern comes twice in a game
   if(d.q&&this.ch(60)&&this.ch(p+20)){gos([A('“等一下，当时想出‘{q}’这种办法的，就是你们？”对方看你们的眼神复杂起来。','“Wait. ‘{q}.’ That was you two?” They look at you quite differently now.')],{q:d.q});out.dc-=1}
   else if(d.s){if(this.ch(p)){gos(d.ok?[A('“{rumor}我亲眼看见的，当时你们就在那儿。”','“{rumor} I saw it myself. You were there.”'),A('“{rumor}”对方停了停，“大伙儿都说，得谢谢两个过路的。”','“{rumor}” A pause. “People say there are two travellers to thank for it.”'),A('“{rumor}你们要是还没听说，那我告诉你们。”对方想了想，“不对，就是你们办的。”','“{rumor} In case you hadn’t heard.” Then, after a moment: “Wait. It was you.”'),A('“{rumor}”对方朝你们抬了抬下巴，“就是他们俩去过以后的事。”','“{rumor}” They nod in your direction. “That was after those two came by.”'),A('“听说了没有？{rumor}”有人小声问，“是不是就是这两个？”','“Have you heard? {rumor}” Somebody lowers their voice. “Is that them?”'),A('“{rumor}”对方说完，多看了你们一眼，“有你们的功劳吧？”','“{rumor}” They give you a second look. “That was partly you, wasn’t it?”')]:[A('“{rumor}”对方叹了口气，“他们俩也去过，没帮上。”','“{rumor}” A sigh. “Those two went. It didn’t help.”'),A('“{rumor}”对方看看你们，“是你们去的那回吧？”没等你们回答，就走开了。','“{rumor}” They look at you. “That was the time you went, wasn’t it?” They walk off without waiting for an answer.'),A('“{rumor}没有怪你们的意思，就是顺嘴一说。”','“{rumor} I’m not blaming you. I’m only saying.”')],ru);out.dc+=d.ok?-2:1;out.price+=d.ok?-12:8}}
   else if(this.ch(p)){
    if(this.ch(22)){const k=this.ch(50)&&d.w.length<2,sw={P:k?1-d.w[0]:d.w.length>1?2:d.w[0]};gos([k?A('“{rumor}，对吧？全镇都这么说。”人记反了，但气势对了。','“{rumor}, right? The whole town says so.” They’ve got the two of you the wrong way round, but the spirit is right.'):A('“我听到的版本是，{rumor}，而且当时还有三条龙。”你们对视一眼，决定不纠正。','“The way I heard it, {rumor}, and there were three dragons.” You exchange a look and let it stand.')],{rumor:{t:dr,a:{w:sw}}});out.dc-=1}
    else if(d.ok){gos([A('“{rumor}。有这回事没有？”没等你们开口，对方自己点了头，“有。看得出来。”','“{rumor}. Is that right?” And before you can answer: “It is. I can tell.”'),A('“{rumor}。这事我跟三个人讲过了，第四个就是你们本人。”','“{rumor}. I’ve told three people that. You’re the fourth, and it’s you.”'),A('“上一个赶路的跟我说，{rumor}。讲完还收了我一碗面钱。”','“The last traveller through here told me {rumor}, and charged me a bowl of noodles for it.”'),A('“{rumor}。”说完，对方压低了声音，“能不能也教教我？”','“{rumor}.” Then, lower: “Could you show me how?”'),A('“原来是你们！{rumor}，我听了三遍了。”对方往旁边让了让。','“So it’s you! {rumor}. I’ve heard it three times.” They make room.'),A('“{rumor}？”对方上下打量你们，“我还当是两个大个子。”','“{rumor}?” They look you up and down. “I’d pictured somebody taller.”'),A('“{rumor}，说的就是你们吧？”对方的语气一下子客气了。','“So it’s true, {rumor}?” The tone turns polite at once.'),A('对方盯着你们看了一会儿：“磨坊的人说，{rumor}。我还当是他们闲得慌，编的。”','They stare a while. “They told me at the mill that {rumor}. I thought it was the flour talking.”')],ru);out.dc-=2;out.price-=12}
    else{gos([A('“{rumor}。”对方想笑，忍住了，“谁都有这种时候。”','“{rumor}.” They nearly laugh, and don’t. “It happens to everybody.”'),A('“我听说{rumor}。”对方把值钱的东西往身后挪了挪。','“I heard {rumor}.” They move the valuables behind them.'),A('“哦，是你们。{rumor}，这事传得很广。”有人在后面憋笑。','“Oh. You. {rumor}. Word gets around.” Someone behind them is trying not to laugh.')],ru);out.dc+=1;out.price+=8}}
   else out.text.push({t:this.pick([A('对方没听过你们的事。消息在这里走得比蜗牛还慢。','They’ve never heard of you. News here travels slower than snails.'),A('“你们是……？”对方努力想了想，放弃了。','“And you are…?” They try to place you, and give up.')]),c:'npc'})}
  const a=this.P.map(p=>this.attire(p)),av=(a[0]+a[1])/2;
  if(Math.abs(a[0]-a[1])>=2&&talk&&this.ch(60)){const hi=a[0]>a[1]?0:1;out.text.push({t:A('对方向穿着体面的{me}鞠了一躬，然后把行李交给了{ally}。','They bow to the well-dressed {me}, then hand the luggage to {ally}.'),a:{me:{P:hi},ally:{P:1-hi}},c:'npc'})}
  else{const r=av<1?f.lo:av>=2.5?f.hi:f.mid;if(r!==f.mid||this.ch(35))out.text.push({t:r[0],c:'npc',tag:av<1?C.attire[0]:av>=2.5?C.attire[av>=3.5?4:3]:null});out.dc+=r[1];out.price+=r[2]}
  if(talk&&this.ch(34)){const p=this.pick(this.P),c=p.conds.find(x=>['frog','giant','tiny','stone','bloom','noshade','glow','wanted','old'].includes(x.id));
   if(c)out.text.push({t:A('对方看着{me}，欲言又止：“你知道自己【{c}】吧？”','They look at {me}, hesitate, and say, “You do know about the… {c}?”'),a:{me:{P:p.i},c:C.conds[c.id].n},c:'npc'});
   else{const hi=a[0]>=a[1]?0:1,far=Math.abs(a[0]-a[1])>=2,look=far?'mismatch':a[p.i]<1?'low':a[p.i]>=3?'high':'',l=(C.clothes||[]).filter(x=>x.who===cls&&x.look===look),me=far?hi:p.i;
    if(l.length&&this.ch(50))out.text.push({t:this.pick(l).t,a:{me:{P:me},ally:{P:1-me}},c:'npc'});else {const t=C.raceTalk[p.h.race];out.text.push({t:/^“/.test(t[0])?t:['“'+t[0]+'”','“'+t[1]+'”'],c:'npc'})}}}
  return out}
 /* stories */
 due(){return C.chains.filter(e=>!this.used[e.id]&&(e.need||e.when)&&this.ready(e)).sort((a,b)=>(this.flags[a.need]||0)-(this.flags[b.need]||0))}
 n_owed(){const e=this.due()[0];if(e){this.used[e.id]=1;this.phStory(e,'story')}} // an old debt that will not wait
 n_story(){
  const ch=this.due();
  let e;if(this.scenes.length)return this.phStory(this.scenes.shift(),'story');if(ch.length&&this.ch(BAL.chain))e=ch[0];else{let l=C.events.filter(x=>!this.used[x.id]&&this.ready(x));if(!l.length){C.events.forEach(x=>{delete this.used[x.id]});l=C.events.filter(x=>!x.when)}e=this.pick(l)}
  this.used[e.id]=1;this.phStory(e,'story')}
 own(p,x){let s='luk',b=0;for(const k in C.keys){const m=(x.match(new RegExp(C.keys[k].source,'gi'))||[]).length;if(m>b){b=m;s=k}}return s}
 res(e,p,o,ok,nat,who,op,args){
  const t=ok?o[3]:o[5],a={me:who&&!/\{me\}([’']s|( \w+ly| never| still| only| also| just| almost| then| both)? \w+(s|sn’t)\b)|” ?\w+s \{me\}/.test(t[1])&&!t[0].includes('{ally}')&&!t[1].includes('{ally}')?who:{P:p.i},ally:{P:1-p.i},...(args||{}),...(op&&op.xa||{})};this.say(t,a,ok?'ok':'no');if(op&&['cls','bg'].includes(op.tag))this.spoken['t:'+(op.src[3])[1]]=++this.spokenN;if(op&&['cls','bg','relic'].includes(op.tag))this.outcome(e,p,ok);this.fx(p,ok?o[4]:o[6]);
  if(nat===20){this.from(A('掷出二十，骰神额外赏了一点：','A twenty. The Dice God throws in something extra:'));this.fx(p,this.pick(['f+1','l','m+4','S:luk+1']))}if(nat===1)this.fx(p,this.pick(['W','c+1','h-6']));
  if(!ok&&!nat&&!(op&&op.tag==='sab')&&this.ch(18)){const l=this.once(this.LUCKY);if(l){this.say(l[0],{me:{P:p.i}},'ok');this.fx(p,l[1])}}
  if(op&&op.tag==='sab'){this.fx(p,'r-1');return}const own=ok?e.won:e.lost,w=who?[0,1]:[p.i];if(own)this.deeds.push({w,ok,r:own.map(t=>t.replace(/\{me\}/g,'{w}')),s:1,b:this.act});else if(!(op&&op.tag&&op.tag!=='when')&&(ok||!this.sure_)){const r=this.rumour(e,ok,[e.o.findIndex(x=>x===o||x[2]&&o[2]&&x[2][1]===o[2][1])]);if(r&&!this.deeds.some(d=>d.r[1]===r[1]&&d.w.join()===w.join()))this.deeds.push(Object.assign({w,ok,r,b:this.act},e.r&&r===e.r[ok?0:1]?{}:{n:1}))}}
 ownDc(p,c,ph){return c.j||{s:this.own(p,c.x),dc:11+ph.dcx+(hash(c.x)%4)-(c.x.length>10?1:0)}}
 ownFx(p,c,r){const j=c.j,s=r.line.s;this.fx(p,j?r.ok?j.fx:j.nf:r.ok?this.pick(['l m+2','m+4 f+1','K:? m+1','T:hero g+15','g+35','Q m+1','S:'+s+'+1 m+1','2h+15 r+1']):this.pick(this.calm?['h-10','c+1 m+1','h-5 m-1','g-8']:['h-10','T:frog','T:tipsy h-4','c+1 m+1','W','T:stone']))}
 ownWay(p,c,r){
  const j=c.j;p.n.own++;this.quest('own2');
  this.dm('own');this.say(C.own.lead,{me:{P:p.i},q:c.x},'q');this.show(r);
  this.say(j?(r.ok?j.ok:j.no):this.once(r.ok?C.own.ok:C.own.no,1),{me:{P:p.i},ally:{P:1-p.i}},r.ok?'ok':'no');
  if(!j)this.outcome(this.curE,p,r.ok,'own');this.ownFx(p,c,r);
  if(r.nat===20)this.fx(p,'L');this.deeds.push({w:[p.i],ok:r.ok,q:c.x,b:this.act,r:r.ok?A('{w}用一个没人听过的办法解决了大麻烦','{w} fixed a big problem in a way nobody had heard of'):A('{w}用一个没人听过的办法制造了大麻烦','{w} caused a big problem in a way nobody had heard of')})}
 /* people of the road */
 meet(k,who){const n=C.cast[k],c=this.cast[k],need=[0,1].map(i=>who.includes(i));if(this.map)this.map.nodes.forEach(x=>{if(x.k==='friend'&&x.ref===k)x.done=true});
  if(!c){this.cast[k]={s:0};return this.phStory({id:k,a:n.a,c:n.c,t:n.q,x:n.x,o:n.o,r:[A('{w}和一个怪人聊得很投机','{w} got on famously with a stranger'),A('{w}把一个陌生人气得不轻','{w} managed to annoy a total stranger')]},'friend',{npc:k,need})}
  if(c.s===1){const q=C.quests[n.quest];return this.set_('quest',{npc:k,need,title:n.n,art:n.a,text:[{t:n.mid,a:{n:this.need(n)}},{t:A('委托：{d}。','The task: {d}.'),a:{d:q.d},c:'npc'}],opts:this.P.map(p=>[{t:A('接下','Take it on'),ic:'story'},{t:A('先谈谈报酬','Talk about pay first'),...this.opt(p,'cha',11),ic:'coin'},{t:A('婉拒','Politely decline'),ic:'unk'}])})}
  this.friendEnd(k)}
 /* whoever got what they asked for comes to find you, and tells you what they know */
 told(){for(const k of this.castPool)if(this.cast[k]&&this.cast[k].s===2&&this.cast[k].done)this.friendEnd(k)}
 friendEnd(k){const n=C.cast[k];this.exp(4);this.cast[k].s=3;this.open('friend',n.n,n.a);this.say(A('{n}在等你们，就是当初那位“{q}”。你们答应的事办成了。','{n} has been waiting for you. You first met as “{q},” and you did what you promised.'),{n:n.n,q:n.q},'recall');this.say(n.end,{},'big');if(n.bye)this.say(n.bye,{},'npc');
  this.learnClue();this.learnLore();this.from(A('{n}的谢礼：','A thank-you from {n}:'),{n:n.n});const p=this.pick(this.P);if(n.gift.startsWith('f')||n.gift.startsWith('b'))this.P.forEach(q=>this.fx(q,n.gift));else this.fx(p,n.gift);this.fx(p,'r+1');this.flags['friend_'+k]=1}
 do_friend(c,ph){this.do_story(c,ph);this.cast[ph.npc].at=this.world?this.spotName():null;const n=C.cast[ph.npc];this.cast[ph.npc].s=1;this.rep.lines.push({k:'met',id:ph.npc});if(this.world)this.q.unshift(()=>this.meet(ph.npc,[0,1].filter(i=>c[i])))}
 do_quest(c,ph){const n=C.cast[ph.npc],st=this.cast[ph.npc];this.open('friend',n.n,n.a);
  if(c.every(x=>!x||x.i===2)){st.s=9;this.say(A('{n}点点头：“也好。”转身时，背影比刚才小了一点。','{n} nods. “Fair enough.” Walking away, they look a little smaller.'),{n:n.n});return}
  st.s=2;this.quests.push({id:n.quest,npc:ph.npc,p:0,n:this.need(n)});this.say(this.once([A('{n}和你们握了手。','You shake hands with {n}.'),A('就这么说定了。{n}松了一口气。','So that’s settled. {n} looks relieved.'),A('{n}点点头，说会等你们的消息。','{n} nods, and will be waiting to hear from you.')],1),{n:n.n});this.rep.lines.push({k:'quest',id:n.quest,s:0});
  [0,1].forEach(i=>{if(c[i]&&c[i].i===1){const r=this.roll(this.P[i],'cha',11);this.fx(this.P[i],r.ok?'g+18':'m-1')}});this.quest('gear');this.quest('fame')}
 /* tasks from people and jobs from the board share one way of counting. x: the kind of stop, for visit3 */
 quest(id,n,x){if(id==='meld')this.quest('same2',n);for(const q of [...this.quests,...this.jobs]){if(q.done||q.lost||(q.m||q.id)!==id)continue;
   if(id==='visit3'){q.v=q.v||[];if(!q.v.includes(x))q.v.push(x);q.p=q.v.length}else if(hasKey(Game.HAVE,id))q.p=this.have(id);else q.p+=n||1;
   if(q.p<q.n)continue;q.p=q.n;q.done=1;if(q.m)this.pay.push(q);else{this.cast[q.npc].done=1;this.rep.lines.push({k:'quest',id,s:1})}}}
 /* other stops */
 n_battle(){this.battleStart({})}n_elite(){this.battleStart({elite:1})}
 n_shop(near,road){const re=this.react('merch'),mult=(1+re.price/100+this.act*.15)*this.priceOf(this.here)*(near&&!road&&near.length>1?.88:1);this.shopN=near&&!road?A('市集','The Market'):null; // near: who is there; road: a caravan
this.stock=[0,1].map(i=>{const g=[this.mkGear(0),this.mkGear(1)];const pr=(v)=>Math.max(3,R(v*mult));
   const ks=Object.keys(C.relics).filter(k=>!['shard','letter','song','scale'].includes(k)&&!C.relics[k].story&&!this.P[i].relics.some(r=>r.id===k));const rk=this.pick(ks);
   return[{k:'p',pr:pr(12)},{k:'b',pr:pr(14)},{k:'gear',g:g[0],pr:pr(18+g[0].r*20)},{k:'gear',g:g[1],pr:pr(20+g[1].r*21)},{k:'f',pr:pr(28)},{k:'box',pr:pr(16)},...(rk?[{k:'relic',id:rk,pr:pr(44)}]:[]),...this.goodsHere(this.P[i]).slice(0,2).map(q=>({k:'relic',id:q.id,here:1,pr:pr(38)})),{k:'info',pr:pr(36)}]});
  this.shut=[0,1].map(i=>!!near&&!near.includes(i));const side=this.aside(re);re.text=side?[side]:[];this.shopT=this.shopN?[{t:this.once([A('棚子一个挨着一个，价钱写在粉笔板上，擦了又写。“看看，别客气，客气要加钱。”','Stall leans on stall, and the prices are chalked, rubbed out and chalked again. “Have a look. Manners cost extra.”'),A('卖瓜的在夸瓜，卖刀的在夸刀，中间夹着一个卖耳塞的，生意最好。','The melon man is praising melons and the knife man is praising knives. Between them sits a man selling earplugs, doing very well.'),A('有人在讨价还价，已经两个时辰了。两边都很高兴。','Two people have been haggling for four hours. Both look happy.'),A('摊主把好货摆在后头，把更好的货说成是自家用的。','The good things are at the back. The better ones, says the owner, are not for sale, they’re family.'),A('收摊的钟响过了，谁也没收。','The closing bell has gone. Nobody has closed.')],1)},...re.text]:re.text;this.phShop(true)}
 phShop(first){const nm={p:A('一瓶药','A potion'),b:A('一颗炸弹','A bomb'),f:A('1 点命运','1 fate'),box:A('盲盒','Mystery box'),info:A('一条关于首领的消息','News about the villain')};
  const opts=[0,1].map(i=>this.shut[i]?[]:[...this.stock[i].map(s=>({...(s.k==='up'?{sub:this.changes(s.was,s.g)}:{}),t:s.k==='gear'?A('{g}','{g}'):s.k==='up'?A('把{w}改成{g}','Turn {w} into {g}'):s.k==='relic'?s.here?A('本地特产：【{r}】','{r}, made here and nowhere else'):A('来路不明的【{r}】','{r}, origin unknown'):nm[s.k],a:s.g?{g:{gear:s.g},...(s.was?{w:{gear:s.was}}:{})}:s.k==='relic'?{r:C.relics[s.id].n}:{},ic:s.k,pr:s.pr,g:s.g,dis:s.sold||this.P[i].gold<s.pr,sold:s.sold})),{t:A('不买了，走吧','That’s all, let’s go'),ic:'path'}]);
  this.set_('shop',{title:this.shopN||A('流浪商队','The Wandering Caravan'),art:'shop',text:first?this.shopN?this.shopT:[{t:this.once([A('骆驼背上架着整条街。老板从第三只骆驼上探出头，问你们要不要搭把手，或者搭点钱。','A whole street rides on camelback. The owner leans out from the third camel and asks if you’d like to help, or spend.'),A('还是那支商队，骆驼认得你们，先凑过来闻口袋。','It’s that caravan again. The camels know you, and come over to smell your pockets.')],1)},...this.shopT]:[],opts,need:[!this.shut[0],!this.shut[1]]})}
 do_shop(c){this.open('mini',this.shopN||A('流浪商队','The Wandering Caravan'),'shop');
  [0,1].forEach(i=>{if(!c[i])return;const p=this.P[i],s=this.stock[i][c[i].i];if(!s){this.shut[i]=true;return}if(s.sold||p.gold<s.pr)return;
   p.gold-=s.pr;s.sold=true;this.gain(p,'g',-s.pr);
   if(s.k==='p')this.fx(p,'p+1');if(s.k==='b')this.fx(p,'b+1');if(s.k==='f')this.fx(p,'f+1');if(s.k==='relic')this.relic(p,s.id);if(s.k==='info')this.learnClue(p);
   if(s.k==='gear'||s.k==='up'){p.gear[s.g.sl]=s.g;this.sync(p);this.log(A('{me}换上了{g}。','{me} puts on {g}.'),{me:{P:i},g:{gear:s.g}},'good')}
   if(s.k==='box')this.fx(p,this.pick(['L','g+45','W','p+2 b+1','I:key','T:bloom','K:?','g+1','T:tiny','l']))});
  this.quest('gear');if(!(this.shut[0]&&this.shut[1]))this.q.unshift(()=>this.phShop(false));else if(!this.shopN)this.log(A('商队收起整条街，叮叮当当地走远了。','The caravan folds up its street and jingles away.'))}
 n_rest(){const o=i=>{const l=[{t:A('睡一觉','Sleep'),sub:A('回复一半生命，清除诅咒','Recover half your health and lose curses'),ic:'rest'},{t:A('读书学习','Study by lamplight'),sub:A('也许能弄懂一些隐藏的事','You might work out something hidden'),...this.opt(this.P[i],'int',10+this.act),ic:'study'},{t:A('围着火聊聊往事','Trade stories by the fire'),sub:A('两人都选，羁绊大增','If you both do, your bond grows a lot'),ic:'friend'},{t:A('练功','Train'),sub:A('强化一个技能','Strengthen one skill'),ic:'battle'},{t:A('去附近找找吃的','Forage nearby'),sub:A('看运气','Depends on luck'),...this.opt(this.P[i],'luk',11),ic:'unk'}];
   if(this.mode!=='coop')l.push({t:A('趁{ally}睡着，翻一翻背包','Go through {ally}’s bag while they sleep'),a:{ally:{P:1-i}},ic:'sab'});return l};
  this.set_('rest',{title:A('营火','Campfire'),art:'fire',text:[{t:this.amb([A('雨停了，柴有点湿，冒了一阵烟才肯着。','The rain has stopped. The wood is damp, and smokes for a while before it agrees to burn.'),A('远处还有一堆火。你们谁也没说话，朝那边举了举杯子。','There’s another fire, far off. Neither of you says anything. You lift your cups to it.'),A('锅里的汤咕嘟了一声，像要插句话。','The soup gives one loud bubble, as if it had something to add.'),A('火升起来了。天上的裂缝像一道没合上的门，漏下一点别处的光。','The fire catches. The crack in the sky hangs like a door left ajar, letting in some other place’s light.'),A('今晚的风很轻，像是有人在远处踮着脚走路。','The wind is light tonight, as if someone far off were walking on tiptoe.')],1)}],opts:[o(0),o(1)]})}
 do_rest(c){this.open('rest',A('营火','Campfire'),'fire');const talk=c[0].i===2&&c[1].i===2;if(c[0].i===c[1].i)this.quest('meld');
  if(talk){this.say(this.pick([A('{a}讲了一件从没告诉过别人的事。{b}没有说话，只是往火里添了根柴，坐近了一点。','{a} tells something never told before. {b} says nothing, adds a log, and sits a little closer.'),A('你们约定：如果有一天走散了，就去第一次见面的那个岔路口等。','You agree: if you’re ever separated, wait at the fork where you first met.')]),{a:{P:0},b:{P:1}});this.fx(this.P[0],'r+3 2h+15 2w+1');this.learnLore(1)}
  [0,1].forEach(i=>{const p=this.P[i],k=c[i].i,me={me:{P:i},ally:{P:1-i}};
   if(k===0){this.say(this.once([A('{me}睡得很沉，梦里没有骰子的声音。','{me} sleeps deeply. No dice in the dream.'),A('{me}一躺下就没了动静，靴子都没脱。','{me} is gone the moment the pack hits the ground, boots and all.'),A('{me}睡着了还在走路，早上醒在火的另一边。','{me} goes on walking in the dream, and wakes up on the other side of the fire.')],1),me);this.heal(p,R(p.max*.5));if(p.curse){p.curse=0;this.gain(p,'c',0)}}
   else if(k===1){this.study(p,this.roll(p,'int',10+this.act).ok)}
   else if(k===2&&!talk){this.say(this.once([A('{me}对着火讲了很久。火很捧场。','{me} tells the fire a long story. The fire is a good audience.'),A('{me}讲到最要紧的地方，发现听的人都睡着了，就从头又讲了一遍。','{me} gets to the best part, finds that everyone has fallen asleep, and starts again from the beginning.')],1),me);this.fx(p,'h+10 r+1')}
   else if(k===3){const s=this.pick(p.sk);s.r++;this.gain(p,'up',s.r,s.id);this.heal(p,8)}
   else if(k===4){const r=this.roll(p,'luk',11);this.say(r.ok?A('{me}回来时抱着一堆东西，大部分能吃。','{me} returns with an armful of things, most of them edible.'):A('{me}找到了一窝睡着的东西。它们醒了。','{me} finds a nest of something asleep. Then awake.'),me);this.fx(p,r.ok?this.pick(['p+2','p+1 b+1','g+20 p+1','l']):'h-8')}
   else if(k===5){const r=this.roll(p,'agi',12+(c[1-i].i===0?0:4));this.say(r.ok?A('{me}翻到了几枚金币，还有一张自己的画像，画得很认真。','{me} finds some coins, and a careful drawing of {me}.'):A('{ally}睁着一只眼睛。','{ally} has one eye open.'),me);this.fx(p,r.ok?'~g-14 g+14 r-1':'m-2 r-1')}
   if(p.relics.some(r=>C.relics[r.id].cake))this.heal(p,15);if(p.relics.some(r=>C.relics[r.id].egg))this.fx(p,'p+1')})}
 teachCombo(){const l=C.combos.filter(x=>!this.combo[x.k]);if(!l.length)return this.learnLore(1);const x=this.pick(l);this.combo[x.k]=1;this.rep.lines.push({k:'combo',id:x.k})}
 n_gamble(){this.set_('gamble',{title:A('骰神的小赌桌','The Dice God’s Little Table'),art:'dice',text:[{t:A('一张赌桌摆在旷野里，庄家只有一只手。“三颗骰子，”他说，“猜猜看。押上你口袋里的三成。”','A gaming table stands in an empty field. The dealer has one hand. “Three dice,” he says. “Have a guess. Stake a third of your purse.”')}],
   opts:[0,1].map(()=>[{t:A('押大（11 到 18）','Bet high (11 to 18)'),sub:A('赢一倍','Pays double'),ic:'coin'},{t:A('押小（3 到 10）','Bet low (3 to 10)'),sub:A('赢一倍','Pays double'),ic:'coin'},{t:A('押豹子（三颗一样）','Bet on a triple'),sub:A('赢十倍','Pays ten to one'),ic:'elite'},{t:A('不赌，请庄家喝一杯','Don’t bet, buy the dealer a drink'),sub:A('花 5 金币，听他说点什么','Costs 5 gold, and he may talk'),ic:'friend'}])})}
 do_gamble(c){this.open('gamble',A('骰神的小赌桌','The Dice God’s Little Table'),'dice');const d=[1,2,3].map(()=>this.int(1,6)),s=d[0]+d[1]+d[2],tr=d[0]===d[1]&&d[1]===d[2];this.rep.lines.push({k:'d6',d});
  [0,1].forEach(i=>{const p=this.P[i],k=c[i].i,b=Math.max(5,R(p.gold*.33));if(k===3){this.fx(p,'g-5');if(this.ch(45)&&this.clueOpen().length)this.learnClue(p);else if(this.ch(50))this.learnLore(1);else this.fx(p,'f+1');return}
   const w=k===2?tr:!tr&&(k===0?s>=11:s<=10);this.fx(p,w?'g+'+(b*(k===2?10:1)):'g-'+b);if(w&&k===2)this.fx(p,'m+5 T:halo')});this.maybeWild(this.pick(this.P),8)}
 n_meld(){const m=this.pick(C.melds);this.meldQ=m;this.set_('meld',{title:A('心有灵犀','Of One Mind'),art:'eye',text:[{t:m.x},{t:A('不许商量。选到一样的才算。','No discussing. It only counts if you match.'),c:'npc'}],opts:[0,1].map(()=>m.o.map(t=>({t})))})}
 do_meld(c){const m=this.meldQ;this.open('meld',A('心有灵犀','Of One Mind'),'eye');this.log(A('{me}选了“{x}”。','{me} chose “{x}.”'),{me:{P:0},x:m.o[c[0].i]});this.log(A('{me}选了“{x}”。','{me} chose “{x}.”'),{me:{P:1},x:m.o[c[1].i]});
  if(c[0].i===c[1].i){this.dm('same');this.say(A('空气“叮”地响了一声。你们看着对方，谁也没先笑。','The air goes “ding.” You look at each other, and neither laughs first.'),{},'ok');this.fx(this.P[0],'r+3 2f+1');this.fx(this.pick(this.P),'L');this.quest('meld');this.learnClue()}
  else{this.say(A('空气“噗”地响了一声。没关系，不一样也挺有意思的。','The air goes “pfft.” Never mind. Being different is interesting too.'),{},'no');this.fx(this.P[0],'2m-1')}}
 n_contest(){const m=this.pick(C.contests);this.cq=m;this.set_('contest',{title:A('一对一','Head to Head'),art:'swords',text:[{t:m.x},{t:A('{x}克{z}，{y}克{x}，{z}克{y}。','{x} beats {z}, {y} beats {x}, {z} beats {y}.'),a:{x:m.o[0],y:m.o[1],z:m.o[2]},c:'npc'}],opts:[0,1].map(()=>m.o.map(t=>({t})))})}
 do_contest(c){const m=this.cq;this.open('contest',A('一对一','Head to Head'),'swords');[0,1].forEach(i=>this.log(A('{me}选了“{x}”。','{me} chose “{x}.”'),{me:{P:i},x:m.o[c[i].i]}));
  const d=(c[0].i-c[1].i+3)%3;let w;if(!d){this.quest('meld');let a,b;do{a=this.int(1,20);b=this.int(1,20)}while(a===b);this.rep.lines.push({k:'versus',a,b});w=a>b?0:1}else w=d===1?0:1;
  this.say(A('{me}赢了这一局，{ally}鼓了三下掌，每一下都很慢。','{me} takes it. {ally} claps three times, very slowly.'),{me:{P:w},ally:{P:1-w}});this.from(A('赢家的奖品：','The winner’s prize:'));this.fx(this.P[w],'m+4 '+this.pick(['g+25','f+1','l']));this.from(A('输的人也有安慰奖：','And something for the loser:'));this.fx(this.P[1-w],this.pick(['p+1','w+1','h+10']))}
 n_chest(){this.set_('chest',{title:C.chest.t,art:'box',text:[{t:C.chest.x}],opts:[0,1].map(()=>C.chest.o.map((t,i)=>({t,ic:i?'sab':'gift'})))})}
 do_chest(c){this.open('chest',C.chest.t,'box');const g=c.map(x=>x.i),me=i=>({me:{P:i},ally:{P:1-i}});
  if(!g[0]&&!g[1]){this.say(A('两把钥匙同时转动。箱子叹了口气：“真没意思。”然后打开了。','Two keys turn together. “How dull,” sighs the chest, and opens.'),{},'ok');this.fx(this.P[0],'2g+30 2p+1 r+2')}
  else if(g[0]&&g[1]){this.say(A('两只手撞在一起。箱子吞掉了自己，还打了个饱嗝。','Two hands collide. The chest swallows itself and burps.'),{},'no');this.fx(this.P[0],'2h-10 r-2')}
  else{const i=g[0]?0:1;this.say(A('{me}独吞了。{ally}看着{me}，什么也没说。这比说点什么更难受。','{me} takes it all. {ally} looks at {me} and says nothing, which is worse.'),me(i));this.fx(this.P[i],'g+60 l r-3');this.fx(this.P[1-i],'w+1')}}
 /* growing */
 /* experience: n points, more from foes above you */
 exp(n,lv){if(lv)n*=clamp(might(lv)/might(this.lvl),.25,2);this.xp+=n*BAL.xp[this.set.len]}
 levelUp(){const n=Math.min(F(this.xp/10),99-this.lvl),from=this.lvl;this.xp=this.lvl+n>=99?0:this.xp-10*F(this.xp/10);if(n<1)return;this.lvl+=n;this.open('mini',A('成长','Growing'),'level');this.rep.lines.push({k:'lvl',v:this.lvl,n});
  for(let l=from+1;l<=this.lvl;l++){if(l%3===0)this.picks++;if(l%5===0)this.P.forEach(p=>{const s=this.ch(45)?C.classes[p.h.cls].main:this.pick(STATS);p.stats[s]++;this.gain(p,'stat',1,s)})}
  this.P.forEach(p=>{this.sync(p);p.hp=Math.min(p.max,p.hp+R(p.max*Math.min(.4,.08*n)))});
  const next=[];if(this.lvl>=20&&this.P.some(p=>this.pathsOf(p).length))next.push(()=>this.phPromote([0,1]));if(this.lvl>=50&&from<50)next.push(()=>this.phLegend());if(this.lvl>=70&&from<70)next.push(()=>this.secondForm());
  while(this.picks>0){this.picks--;next.push(()=>this.phLevel())}this.q.unshift(...next)}
 phLevel(){
  const mk=p=>{const f=C.pool[p.h.cls],own=C.skills.filter(s=>s.id.replace(/\d+$/,'')===f&&!p.sk.some(x=>x.id===s.id)),gen=C.skills.filter(s=>s.id.replace(/\d+$/,'')==='g'&&!p.sk.some(x=>x.id===s.id)),o=[];
   if(own.length)o.push({ch:'sk',id:this.pick(own).id});if(this.ch(50)&&gen.length)o.push({ch:'sk',id:this.pick(gen).id});else o.push({ch:'up',id:this.pick(p.sk).id});
   const pk=this.shuffle(C.perks);o.push({ch:'pk',id:pk[0].id});if(o.length<3||this.ch(35))o.push({ch:'pk',id:pk[1].id});return o};
  const ls=this.P.map(mk);this.set_('level',{title:A('升到 {n} 级','Level {n}'),ta:{n:this.lvl},art:'level',text:[{t:this.once([A('又漏下一点星光。你们已经习惯伸手去接了。','A little more starlight. By now you hold out your hands for it.'),A('星光落在靴子上，得弯腰去捡。','This time the starlight lands on your boots, and you have to bend down for it.'),A('裂缝亮了一下，像在点头。选一样吧。','The crack gives a flicker, almost a nod. Take one.'),A('今晚的星光有点烫手。快挑。','Tonight’s starlight is rather hot. Choose quickly.'),A('你们俩站得近，星光落得也比较准。','You stand close together, which helps its aim.'),A('裂缝里漏下一点星光，落在你们肩上。选一样带走。','A little starlight falls through the crack onto your shoulders. Take one.')],1)}],
   opts:ls.map((l,i)=>l.map(x=>x.ch==='pk'?{ch:x,t:C.perks.find(q=>q.id===x.id).n,sub:C.perks.find(q=>q.id===x.id).d,ic:'level'}:{ch:x,t:x.ch==='up'?A('强化【{s}】','Strengthen {s}'):A('学会【{s}】','Learn {s}'),a:{s:SK[x.id].n},skill:x.id,rank:x.ch==='up'?this.P[i].sk.find(s=>s.id===x.id).r+1:1,ic:'study'}))})}
 do_level(c,ph){this.open('mini',A('成长','Growing'),'level');[0,1].forEach(i=>{const p=this.P[i],x=ph.opts[i][c[i].i].ch;if(x.ch==='pk'){p.perks.push(x.id);const k=C.perks.find(q=>q.id===x.id);if(k.fate)p.fate+=k.fate;this.sync(p);this.gain(p,'perk',1,x.id)}else this.learn(p,x.id)})}
 /* a rank is worth less the more of them you have */
 rank(r){return 1+.25*Math.min(r-1,4)+.06*Math.max(0,r-5)}
 /* act ends */
 actEnd(){if(this.main&&this.act===2){if(!this.lastGuard&&this.warden()){this.lastGuard=true;return this.battleStart({guard:1})}return this.afterWarden()}this.told();if(this.act<2){if(this.main&&!this.warden())return this.afterWarden();return this.battleStart({guard:1})}if(this.mode==='versus'){this.final=true;this.recap(2);return this.battleStart({duel:1})}this.phGate()}
 phFork(){const f=this.forkPool[this.act],n=this.act;this.set_('fork',{title:f.t,art:'star',big:1,text:[{t:f.x},{t:A('这个决定会改变世界。你们各投一票，意见不合，由骰子裁定。','This will change the world. You each have one vote. If you split, the dice rule.'),c:'npc'}],opts:[0,1].map(()=>f.o.map(o=>({t:o[0],ic:'star'}))),f})}
 do_fork(c,ph){const f=ph.f;this.open('fork',f.t,'star');let k=c[0].i;if(c[0].i===c[1].i){this.dm('same');this.fx(this.P[0],'r+2');this.quest('meld')}else{let a,b;do{a=this.int(1,20);b=this.int(1,20)}while(a===b);this.rep.lines.push({k:'versus',a,b});k=c[a>b?0:1].i}
  const o=f.o[k];this.say(A('你们的选择：{x}。','Your choice: {x}.'),{x:o[0]},'q');this.say(o[1],{},'big');this.fx(this.pick(this.P),o[2]);this.forks.push(o[4]);this.forkHow[o[4]]={e:f.t,o:o[0]};this.law=C.laws.find(l=>l.id===o[3])||this.law;
  this.say(A('天象变了。如今是【{l}】：{d}。','The sky shifts. It is now {l}: {d}.'),{l:this.law.n,d:this.law.d});this.act++;this.node=0;this.leg=0;if(this.epic)this.revived=false; // in the epic Death deals once in every act
  this.leadDone=!this.lead();this.mainDone=!this.beat();if(this.world)this.q.push(()=>this.phRealm());this.q.push(()=>this.phLevel(),()=>this.actCard())}
 phGate(){this.final=true;this.recap(2);const n=this.clueN(),dc=13;const best=s=>this.best(s);
  const mn=!!this.main,tx=[mn?{t:(this.mainOf()||{}).gate||A('路走到头了。{v}就在前面，也知道你们要来。','This is where the road ends. {v} is just ahead, and knows you’re coming.'),a:{v:this.vn}}:{t:A('路的尽头是{v}的城。没有守卫，没有门，只有一段很长的台阶，每一级都刻着一个放弃的人的名字。','At the end of the road stands the city of {v}. No guards, no gate, only a very long stair. Every step bears the name of someone who turned back.'),a:{v:this.vn}},{t:(mn?this.clue.name:n>=4)?A('你们已经知道了 {n} 个秘密。足够喊出那个真名了。','You hold {n} secrets now. Enough to say the true name aloud.'):A('关于{v}，你们只知道 {n} 个秘密。','You know only {n} of the secrets about {v}.'),a:{n,v:this.vn},c:'npc'}];
  const o=[{t:mn?A('从正面走过去','Walk up in plain sight'):A('从正面走上去','Walk up the front'),sub:A('坦坦荡荡，两人都备受鼓舞','Head held high. You both feel Inspired'),ic:'battle'},{t:mn?A('从侧面绕过去','Go round by the side'):A('趁夜从侧面潜入','Slip in from the side by night'),...this.opt(best('agi'),'agi',dc),sub:A('成功则首领先损失一截生命','Success costs the villain a chunk of health'),ic:'unk'},{t:mn?A('先不动手，隔着这段路再跟{v}说几句','Don’t fight yet. Call across and try talking to {v} once more'):A('在台阶上坐下，等它来谈','Sit on the steps and wait to talk'),a:{v:this.vn},...this.opt(best('cha'),'cha',dc),sub:!mn||this.clueOpen().length?A('成功则多知道一个秘密','Success reveals another secret'):A('成功则两人各得一点命运','Success gives you each a point of fate'),ic:'friend'}];
  this.set_('gate',{title:this.gateName(),art:'stairs',big:1,text:tx,opts:[o,o.map(x=>({...x}))]})}
 gateName(){return this.main?A('最后一段路','The Last Stretch'):A('最后的台阶','The Last Stair')}
 best(s){return this.modOf(this.P[0],s)>=this.modOf(this.P[1],s)?this.P[0]:this.P[1]}
 do_gate(c,ph){const mn=!!this.main,V={v:this.vn};this.open('fork',this.gateName(),'stairs');let k=c[0].i;if(c[0].i!==c[1].i){let a,b;do{a=this.int(1,20);b=this.int(1,20)}while(a===b);this.rep.lines.push({k:'versus',a,b});const w=a>b?0:1;k=c[w].i;if(this.world)this.decided(w,ph.opts[w][k],ph.opts[1-w][c[1-w].i])}else{this.dm('same');if(this.world)this.say(A('你们选了：{x}','You chose: {x}'),{x:{t:ph.opts[0][k].t,a:ph.opts[0][k].a}},'q')}
  const best=s=>this.best(s);let pre=0;
  if(k===0){this.say(mn?A('你们并排走过去，没有躲，也没有跑。{v}看着你们走完最后一步。','You walk up side by side. You don’t hide and you don’t run. {v} watches you take the last step.'):A('你们一级一级走上去，念出每一个名字。念到最后一级时，那些名字也在念你们的。','You climb, reading each name aloud. By the last step, the names are reading yours.'),V);this.fx(this.P[0],'2T:hero 2w+1')}
  else if(k===1){const r=this.roll(best('agi'),'agi',13);if(r.ok){pre=16;this.say(A('等{v}发现时，你们已经站在身后了。','By the time {v} notices, you’re already close behind.'),V,'ok')}else{this.say(mn?A('绕了半圈，又绕回了原地。{v}一直在看着。','You go half way round and come out where you started. {v} has been watching the whole time.'):A('侧门是画上去的。{v}靠在旁边看了很久。','The side door is painted on. {v} has been leaning next to it for some time.'),V,'no');this.fx(this.P[0],'2h-10')}}
  else if(mn){const r=this.roll(best('cha'),'cha',13),more=this.clueOpen().length;this.say(!r.ok?A('{v}不答话。过了一小会儿，风把你们自己的话吹了回来。','{v} doesn’t answer. After a minute the wind brings your own words back.'):more?A('{v}没有过来，也没有赶你们走。隔着这段路，忽然漏出了一句平时不会说的话。','{v} doesn’t come over, and doesn’t send you away. Then, across that last stretch, out slips something that isn’t usually said.'):A('{v}没有过来，可把话听完了。你们看得出来，那几句话听进去了。','{v} stays put, but hears you out. You can see that it went in.'),V,r.ok?'ok':'no');if(r.ok){if(more)this.learnClue();else this.fx(this.P[0],'2f+1')}}
  else{const r=this.roll(best('cha'),'cha',13);if(r.ok){this.say(A('{v}真的来了，隔着三步坐下。你们聊到了天快亮。','{v} really does come, and sits down three steps away. You talk until nearly dawn.'),V,'ok');this.learnClue()}else this.say(A('没有人来。地上很凉。','Nobody comes. The ground is cold.'),{},'no')}
  this.fight={boss:1,pre}}
 /* ---------- fights ---------- */
 battleStart(o){
  const bio=C.biomes[this.biomes[this.act]];const want=BAL.at[this.set.len][this.act],b=this.b={o,lv:o.lv||(o.guard||o.boss?R((want+3*this.lvl)/4):this.lvl),round:0,en:[],taunt:-1,twist:0,ownUsed:[false,false],wildUsed:[false,false]};
  this.P.forEach(p=>{p.st={sh:this.M(p,'sh0')};p.cd={};p.men=C.classes[p.h.cls].en+F(this.stat(p,'int')/3);p.en=Math.min(p.men,3+this.M(p,'en0'));if(p.hp<=0)p.hp=1});
  if(o.duel){this.P.forEach(p=>{p.hp=p.max});const ld=this.P[0].fame===this.P[1].fame?null:this.P[0].fame>this.P[1].fame?0:1;
   this.open('battle',A('最后的决斗','The Final Duel'),'swords');this.say(A('路走到了尽头，只剩一块平地和两道影子。{v}坐在看台上，买了票。','The road runs out. There’s only level ground and two shadows. {v} is in the stands, with a ticket.'),{v:this.vn},'big');
   if(ld!==null){this.say(A('观众更喜欢{me}：带着 {n} 点护盾上场。','The crowd favours {me}, who starts with {n} shield.'),{me:{P:ld},n:this.z(12)});this.P[ld].st.sh=(this.P[ld].st.sh||0)+this.z(12)}return this.phBattle()}
  const mk=(...a)=>this.mkFoe(...a);
  const aff=n=>this.shuffle(C.affix).slice(0,n);
  if(o.boss){const v=mk([this.v.nm[0],this.v.nm[1],'boss'],BAL.boss.hp,BAL.boss.atk,[],'boss');if(v.res===this.v.weak)v.res=v.weak;v.weak=this.v.weak;v.boss=1;if(this.clue.weak)this.seenW[v.key]=1;let cut=this.clueN()*4+(o.pre||0);b.en=[v];
   this.open('battle',this.v.nm,'boss');this.say(this.main?A('{v}转过身来，天上的裂缝跟着动了一下。','{v} turns round, and the crack in the sky moves too.'):A('{v}从王座上站起来，天空的裂缝跟着动了一下。','{v} rises from the throne, and the crack in the sky moves with it.'),{v:this.vn},'big');this.vSay('first');this.whyFight(o,b);this.oldFriends(v);this.helper();if(cut){v.hp=R(v.hp*(1-cut/100));this.log(A('你们知道的秘密让对方动摇，少了 {n}% 的生命。','The secrets you carry hit home: {n}% less health.'),{n:cut},'good')}}
  else if(o.guard){const w=mk(this.warden()?Object.assign([...this.warden().n,this.warden().k||'guard'],{own:1}):['守星者','Star-Warden','guard'],BAL.guard.hp,BAL.guard.atk,aff(1),'elite');b.en=[w];this.open('battle',this.warden()?this.warden().n:A('守星者','The Star-Warden'),'guard');if(!this.warden())this.say(A('{b}的尽头，一颗坠落的星插在大地里。守着它的东西慢慢转过身，它已经九百年没有访客了。','At the far edge of {b} a fallen star stands in the ground. What guards it turns slowly. It hasn’t had a visitor in nine hundred years.'),{b:bio.n},'big')}
  else if(o.elite){b.en=[mk(this.pick(bio.e),BAL.elite.hp,BAL.elite.atk,aff(2),'elite')];this.open('battle',A('强敌','A Dangerous Foe'),'foe');}
  else{const n=this.int(1,3),hm=BAL.fight.hp[n-1],am=BAL.fight.atk[n-1],hench=this.henchmen(o),who=hench||this.shuffle(bio.e);b.hench=hench;for(let i=0;i<n;i++)b.en.push(mk(who[i%who.length],hm,am,this.ch(45+this.act*15)?aff(1):[],''));this.open('battle',A('遭遇战','Ambush'),'foe');
   const op=this.once([A('草丛动了动，然后整片草丛站了起来。','The bushes rustle. Then all the bushes stand up.'),A('有人挡住了去路，看起来不打算收过路费，打算收别的。','Something blocks the road. It isn’t after a toll.'),A('你们闻到了麻烦的味道。麻烦也闻到了你们。','You smell trouble. Trouble has smelled you too.')]);if(op)this.say(op)}
  if(!o.boss)this.whyFight(o,b,b.hench);const el=b.en.find(e=>e.line);if(el&&!b.hench)this.say(el.line,{e:el.n},'npc');b.en.forEach(e=>{if(this.seenW[e.key])e.kw=1});this.intents();
  const tr=this.P.map(p=>p.relics.find(r=>C.relics[r.id].trip)).find(x=>x);if(tr){const e=b.en[0];e.st.fz=1;this.log(A('{e}踩到了【{r}】，摔得很完整。','{e} steps on {r} and goes down, thoroughly.'),{e:e.n,r:C.relics[tr.id].n},'good')}
  this.phBattle()}
 /* a kind of foe keeps the same weak spot and the same hide for the whole game */
 kinOf(key){if(!hasKey(this.kin,key)){const e=this.shuffle(Object.keys(C.elem));this.kin[key]=[e[0],e[1]]}return this.kin[key]}
 z(n){return R(n*scale(this.lvl))} // a level 1 number at your level
 mkFoe(t,hm,am,aff,lab){
  const lv=this.b.lv,d=this.set.diff,n=this.set.len,a=this.act,m={},z=scale(lv);let hp=44*z*curve(BAL.grownHp,lv)*hm*BAL.hp[d]*BAL.lenHp[n]*BAL.actHp[a],atk=12.8*z*curve(BAL.grownAtk,lv)*am*BAL.atk[d]*BAL.len[n]*(n===3?BAL.epic:BAL.act)[a],zh='',e='';
  aff.forEach(x=>{zh+=x.n[0];e+=x.n[1]+' ';for(const k in x.m){if(k==='hp')hp*=x.m[k];else if(k==='atk')atk*=x.m[k];else m[k]=(m[k]||0)+x.m[k]}});
  const k=this.kinOf(t[1]);return{n:t.own?A(t[0],t[1]):A(zh+t[0],e+t[1]),key:t[1],spr:t[2],line:t[3]||null,lv,hp:R(hp),max:R(hp),atk,arm:((m.arm||0)+.6)*z,m,weak:k[0],res:k[1],st:{},lab}}
 /* those who come to the last fight: first the people of the main story, then the rest. One arrives with every round */
 oldFriends(v){const L=[],f=this.flags,H=(t,a,fn,o)=>L.push(Object.assign({t,a:a||{},fn,c:'helper'},o)),hit=n=>()=>{v.hp=Math.max(1,R(v.hp*(1-n/100)))},all=fn=>()=>this.P.forEach(fn);
  this.oldPeople(H,hit,v);this.folkStand(H);
  if(f.dragonally)H(A('天边传来一个熟悉的火嗝。小龙来了，这次它很大。','A familiar hiccup of fire from the horizon. The dragonet is here, and no longer small.'),0,hit(12));
  if(f.giant)H(A('地面震了一下。那位巨人醒了，他记得是谁拔了那根刺。','The ground jumps. The giant is awake, and remembers who pulled the thorn.'),0,hit(9));
  if(f.goose)H(A('一群鹅降落在四周，宣布开庭。{v}被判虚弱三回合。','Geese land all around and declare the court in session. {v} is sentenced to three rounds of weakness.'),{v:this.vn},()=>{v.st.wk=3});
  if(f.bandit)H(A('强盗们推着一车蛋糕和炸弹赶到，说是还上次的礼。','The bandits arrive with a cart of cake and bombs, returning the favour.'),0,all(p=>{p.bomb++}));
  if(f.knight)H(A('无头骑士站到你们身前。他这次戴了头盔，画着一张笑脸。','The headless knight steps in front of you, wearing a helmet with a smile painted on.'),0,all(p=>{p.st.sh=(p.st.sh||0)+this.z(12)}));
  if(f.godally)H(A('那位小神从抽屉里探出头，把你们丢失的勇气还了回来。','The small god leans out of a drawer and returns the courage you’d lost.'),0,all(p=>{p.st.up=3}));
  if(f.city)H(A('你们救过的人举着灯站满了山坡。没有人说话，但所有的灯都亮着。','The people you saved fill the hillside with lamps. Nobody speaks. Every lamp is lit.'),0,all(p=>{if(p.hp>0)p.hp=Math.min(p.max,p.hp+R(p.max*.3))}));
  const top=Object.keys(this.fac).sort((a,b)=>this.fac[b]-this.fac[a])[0];if(this.fac[top]>=3)H(A('{f}的旗帜出现在你们身后。','The banner of {f} rises behind you.'),{f:C.factions[top].n},all(p=>{p.en=Math.min(p.men,p.en+3)}));
  this.march(H,hit,v);
  if(f.dragonmom)H(A('一双比山还大的眼睛也睁开了，但不是来帮你们的。','A pair of eyes bigger than hills also opens. It isn’t here to help you.'),0,all(p=>{if(p.hp>0)p.hp=Math.max(1,p.hp-this.z(14))}),{c:'no'});
  this.b.help=L}
 helper(){const l=this.b.help;if(!l||!l.length||!this.foes().length)return;const x=l.shift();this.say(x.t,x.a,x.c);const q=this.rep.lines[this.rep.lines.length-1];if(x.from)q.from=x.from;if(x.id)q.id=x.id;x.fn()}
 foes(){return this.b.en.filter(e=>e.hp>0)}
 up_(){return this.P.filter(p=>p.hp>0)}
 intents(){for(const e of this.foes()){const al=this.up_();let k=this.wpick(e.boss?{hit:34,heavy:20,all:26,curse:12,heal:e.hp<e.max*.6?6:0,guard:6}:{hit:52,heavy:18,all:e.lab?14:5,curse:11,guard:9});if(e.next){k=e.next;e.next=null}if(k==='heavy'&&!e.charged){e.charged=1;k='charge'}else if(e.charged){k='heavy';e.charged=0}
   e.in={k,t:this.pick(al).i,d:R(e.atk*this.mult(k))};
   const fl=C.foeLines;if(fl){const big=k==='heavy'||k==='charge',l=(big?fl.heavy:fl[k])||fl.idle;if(l&&l.length&&(big||this.ch(33)))e.in.say={t:this.pick(l),a:{t:{P:e.in.t},e:e.n}}}}}
 vSay(k){const m=this.mainOf&&this.mainOf(),l=m?m.talk&&m.talk[k]&&m.talk[k].length?m.talk[k]:this.VTALK[k]:C.vTalk&&C.vTalk[k];if(l&&l.length){const t=this.once(l,1);this.say(m&&/^“/.test(t[0])?['{v}：'+t[0],'{v}: '+t[1]]:t,{v:this.vn,a:{P:0},b:{P:1}},'npc')}}
 mult(k){return k==='hit'?1:k==='heavy'?BAL.heavy:k==='all'?BAL.all:0}
 phBattle(){
  const b=this.b,du=b.o.duel;b.round++;
  const mk=p=>{const o=[{a_:'atk',t:A('普通攻击','Attack'),sub:A('回 1 点能量','Regain 1 energy'),ic:'battle'},{a_:'def',t:A('防御','Guard'),sub:A('伤害减半，回 2 点能量','Halve damage, regain 2 energy'),ic:'shield'}];
   p.sk.forEach(s=>{const k=SK[s.id];o.push({a_:'sk',id:s.id,skill:s.id,rank:s.r,t:k.n,cost:k.c,cdn:p.cd[s.id]||0,dis:p.en<k.c||(p.cd[s.id]||0)>0})});
   if(!du)o.push({a_:'look',t:A('观察','Study the foe'),sub:A('看出弱点和下一步','Learn its weakness and next move'),ic:'eye'});
   o.push({a_:'pot',t:A('喝药（{n}）','Potion ({n})'),a:{n:p.pot},sub:A('回复 45% 生命','Recover 45% health'),ic:'p',dis:p.pot<1});if(p.bomb)o.push({a_:'bomb',t:A('扔炸弹（{n}）','Bomb ({n})'),a:{n:p.bomb},sub:A('炸所有敌人','Hits every foe'),ic:'b'});
   if(!du&&this.al(p).hp<=0)o.push({a_:'res',t:A('扶起{ally}','Pick {ally} up'),a:{ally:{P:1-p.i}},sub:A('以三成生命站起来','Back on their feet at 30% health'),ic:'friend'});
   if(this.canFlee())o.push({a_:'flee',t:A('撤退','Run for it'),sub:this.up_().length>1?A('两个人都选才跑得掉','Works only if you both pick it'):A('跑得掉就跑','Get out if you can'),ic:'path'});
   o.push({a_:'wild',t:A('乱来一手','Do something reckless'),sub:A('每场一次，后果随机','Once per fight, anything may happen'),ic:'unk',dis:b.wildUsed[p.i]});return o};
  this.set_('battle',{title:null,art:'battle',opts:[mk(this.P[0]),mk(this.P[1])],need:du?[true,true]:[this.P[0].hp>0,this.P[1].hp>0],own:[!b.ownUsed[0],!b.ownUsed[1]],stuck:this.P.map(p=>p.st.fz>0),duel:du,en:b.en,round:b.round})}
 canFlee(){const o=this.b.o;return !o.duel&&!o.boss&&!o.guard}
 /* true when the fight is over */
 flee(c,ph){const up=[0,1].filter(i=>this.P[i].hp>0),run=up.filter(i=>c[i]&&c[i].i!==99&&ph.opts[i][c[i].i].a_==='flee');if(!run.length)return false;
  if(run.length<up.length){this.say(A('{me}喊了一声“撤！”，可是{ally}没有动。','{me} shouts “Run!” {ally} doesn’t move.'),{me:{P:run[0]},ally:{P:1-run[0]}},'no');return false}
  if(!this.ch(clamp(70+3*(this.stat(this.P[up[0]],'agi'))-12*(might(this.b.lv)/might(this.lvl)-1),35,92))){this.say(A('退路被堵住了。','The way out is blocked.'),{},'no');return false}
  this.say(A('你们跑了很远才停下来，谁也没提刚才的事。','You run a long way before stopping. Neither of you brings it up.'),{},'ok');this.P.forEach(p=>{p.st={};if(p.hp<=0){p.hp=R(p.max*.2);p.scars++;this.sync(p)}});this.fx(this.P[run[0]],'m-1');if(this.b.o.node)this.reopen(this.b.o.node);return true}
 view(){return this.b.en.map(e=>({n:e.n,lv:e.lv,spr:e.spr,hp:Math.max(0,e.hp),max:e.max,weak:e.kw?e.weak:null,kn:!!e.kn,in:this.L('fog')&&!e.kn&&e.hp>0?{k:'fog',t:-1,d:0}:e.in,st:{...e.st},boss:e.boss,lab:e.lab}))}
 nm(u){return u.isP?{P:u.i}:u.n}
 hit(src,t,amt,el,o={}){ // one blow
  if(t.hp<=0)return 0;const du=src.isP&&t.isP,me={a:this.nm(src),t:this.nm(t)};
  let dg=t.isP?this.M(t,'dodge')+this.stat(t,'agi')*.8+(this.L('fog')?8:0):(t.m.dodge||0);if(!o.sure&&this.ch(dg)){this.log(A('{t}闪开了。','{t} dodges.'),me);return 0}
  let v=amt*(.9+this.rnd()*.2),cr=false;
  if(src.isP){const c=(5+this.stat(src,'luk')*1.3+this.M(src,'crit'))*(this.L('crit')?2:1);if(src.st.cr||this.ch(c)){cr=true;v*=1.75;src.st.cr=0}if(C.races[src.h.race].rage&&src.hp<src.max/2)v*=1.3}else if(this.L('crit')&&this.ch(16)){cr=true;v*=1.6}
  if(src.st.up>0)v*=1.3;if(src.st.wk>0)v*=.68;if(t.st.vu>0)v*=1.33;if(this.L('glass'))v*=1.35;
  let wk=0;if(!t.isP&&el){if(el===t.weak){v*=1.45;wk=1;if(!t.kw){t.kw=1;this.seenW[t.key]=1;this.log(A('弱点！{t}怕【{e}】。','Weak spot! {t} can’t stand {e}.'),{...me,e:C.elem[el].slice(0,2)},'crit')}}else if(el===t.res)v*=.72}
  if(t.isP){v-=this.M(t,'arm');if(t.st.gd)v*=.5}else v-=t.arm;if(du)v*=BAL.duel;v=Math.max(1,R(v));
  let left=v;if(t.st.sh>0){const s=Math.min(t.st.sh,left);t.st.sh-=s;left-=s}
  if(t.isP&&!du&&this.L('link')&&!o.link){const q=this.al(t);const h=F(left/2);if(q.hp>0&&h>0){left-=h;this.log(A('红线分走了 {n} 点，落在{t}身上。','The red thread carries {n} of it to {t}.'),{n:h,t:this.nm(q)},'bad');this.lose(q,h)}}
  this.lose(t,left,src);
  if(src.isP){src.n.dmg+=v;src.n.max=Math.max(src.n.max,v);src.n.big=Math.max(src.n.big,v/scale(this.lvl))}
  this.log(cr?A('暴击！{a}对{t}造成 {n} 点伤害。','Critical! {a} hits {t} for {n}.'):A('{a}对{t}造成 {n} 点伤害。','{a} hits {t} for {n}.'),{...me,n:v},(cr?'crit ':'')+(t.isP&&!du?'bad':'hit'));
  const ls=src.isP?this.M(src,'ls'):(src.m.ls||0);if(ls&&src.hp>0)src.hp=Math.min(src.max,src.hp+R(v*ls/100));
  const th=t.isP?this.M(t,'thorn')+(t.st.th>0?25:0):(t.m.thorn||0);if(th&&src.hp>0&&!o.multi){const n=Math.max(1,R(v*th/100));this.log(A('尖刺扎了{a}，{n} 点伤害。','Thorns prick {a} for {n}.'),{...me,n},src.isP?'bad':'hit');this.lose(src,n,t)}
  if(src.isP&&this.M(src,'burn')&&t.hp>0&&!o.multi)t.st.bu=Math.max(t.st.bu||0,this.M(src,'burn'));
  return v}
 lose(u,n,src){if(n<=0||u.hp<=0)return;u.hp-=n;if(u.hp>0)return;u.hp=0;
  if(u.isP){if(u.nine){u.nine=false;u.hp=1;this.log(A('{me}用掉了一条命，还剩八条。','{me} spends one life. Eight to go.'),{me:{P:u.i}},'crit');return}
   if(!this.b.o.duel&&u.relics.some(r=>C.relics[r.id].back)&&this.ch(30)){u.hp=R(u.max*.25);this.log(A('船票的返程生效了，{me}又站了起来。','The return half of the ticket is honoured. {me} is back.'),{me:{P:u.i}},'crit');return}
   u.n.downs++;this.b.fell=1;if(!this.b.o.duel)u.st={};this.log(A('{me}倒下了！','{me} is down!'),{me:{P:u.i}},'bad')}
  else{if(src&&src.isP){src.n.kills++}this.log(A('{t}倒下了。','{t} falls.'),{t:u.n},'good');this.quest('kill')}}
 mend(p,n){if(p.hp<=0)return;if(this.L('mend'))n*=1.5;if(this.b.o.duel)n*=BAL.duelHeal;n=R(n);const o=p.hp;p.hp=Math.min(p.max,p.hp+n);if(p.hp>o){this.gain(p,'h',p.hp-o)}return p.hp-o}
 shield(p,n){if(p.hp<=0)return;n=R(n);p.st.sh=(p.st.sh||0)+n;this.gain(p,'sh',n)}
 dot(t,k,n){if(t.hp<=0)return;if(k==='po'&&t.isP&&C.races[t.h.race].nopo)return;t.st[k]=k==='po'?(t.st[k]||0)+n:Math.max(t.st[k]||0,n)}
 stun(t,pc){if(t.hp<=0)return;if(t.boss)pc*=.55;if(t.isP)pc*=.5;if(this.ch(pc)){t.st.fz=1;this.log(A('{t}动弹不得。','{t} can’t move.'),{t:this.nm(t)},t.isP?'bad':'good')}}
 use(p,f,el,rank,half){ // apply a bundle of effects
  const du=this.b.o.duel,foes=()=>du?[this.al(p)].filter(x=>x.hp>0):this.foes(),al=du?null:this.al(p),k=this.rank(rank)*(half||1),pw=this.pow(p),both=du?[p]:this.P;let dealt=0;
  if(f.cr)p.st.cr=1;const fr=foes()[0];
  if(f.rnd&&fr){const m=this.int(0,f.rnd);this.log(A('命运给了 {n}% 的力量。','Fate grants {n}% power.'),{n:m},m>f.rnd*.7?'crit':m<f.rnd*.2?'bad':'');dealt+=m?this.hit(p,fr,pw*m/100*k,el):0}
  if(f.d){const x=f.x||1;for(let i=0;i<x;i++){const t=foes()[0];if(!t)break;dealt+=this.hit(p,t,pw*f.d/100*k,el,{multi:i>0})}}
  if(f.da)foes().forEach((t,i)=>dealt+=this.hit(p,t,pw*f.da/100*k,el,{multi:i>0}));
  if(f.ls&&dealt)this.mend(p,dealt*f.ls/100);
  if(f.h)this.mend(p,pw*f.h/100*k);if(f.hb)both.forEach(q=>{const h=this.mend(q,pw*f.hb/100*k)||0;p.n.heal+=h;p.n.good+=h/scale(this.lvl)});if(f.hbr)both.forEach(q=>p.n.heal+=this.mend(q,pw*this.int(20,f.hbr)/100*k)||0);
  if(f.rv&&al&&al.hp<=0){al.hp=R(al.max*.4);this.log(A('{ally}重新睁开了眼睛。','{ally} opens their eyes again.'),{ally:{P:al.i}},'crit')}
  if(f.hl){const q=al&&al.hp>0?al:p;p.n.heal+=this.mend(q,pw*f.hl/100*k)||0}
  if(f.sh)this.shield(p,this.z(f.sh+3)*k);if(f.sb)both.forEach(q=>{this.shield(q,this.z(f.sb+2)*k);p.n.heal+=this.z(f.sb);p.n.good+=f.sb});
  const t=foes()[0];if(t){if(f.bu)this.dot(t,'bu',f.bu);if(f.po)this.dot(t,'po',f.po+rank-1);if(f.wk)t.st.wk=Math.max(t.st.wk||0,f.wk);if(f.vu)t.st.vu=Math.max(t.st.vu||0,f.vu+1);if(f.fz)this.stun(t,f.fz)}
  foes().forEach(q=>{if(f.bua)this.dot(q,'bu',f.bua);if(f.poa)this.dot(q,'po',f.poa+rank-1);if(f.wka)q.st.wk=Math.max(q.st.wk||0,f.wka)});
  if(f.up)p.st.up=Math.max(p.st.up||0,f.up+1);if(f.upb)both.forEach(q=>q.st.up=Math.max(q.st.up||0,f.upb+1));if(f.en)p.en=Math.min(p.men,p.en+f.en);if(f.eb)both.forEach(q=>q.en=Math.min(q.men,q.en+f.eb));
  if(f.cl)both.forEach(q=>{q.st.bu=q.st.po=q.st.wk=q.st.vu=0});if(f.tn)this.b.taunt=p.i;if(f.th)p.st.th=f.th+1;if(f.gd)this.fx(p,'g+'+f.gd);if(f.sc)this.lose(p,R(p.max*f.sc/100));
  return dealt}
 do_battle(c,ph){
  const b=this.b,du=b.o.duel;this.open('round',du?A('第 {n} 回合','Round {n}'):A('第 {n} 回合','Round {n}'),'battle');this.rep.ta={n:b.round};this.rep.same=1;b.taunt=-1;
  this.P.forEach(p=>p.st.gd=0);b.en.forEach(e=>{e.acted=0});const el=[null,null];
  const ord=[0,1].filter(i=>c[i]).sort((x,y)=>(this.stat(this.P[y],'agi')+y*.01)-(this.stat(this.P[x],'agi')+x*.01));if(ord.length>1&&this.ch(30))ord.reverse();
  if(!du&&this.flee(c,ph))return;
  // guards go up first
  ord.forEach(i=>{const o=c[i].i===99?null:ph.opts[i][c[i].i];if(o&&o.a_==='def'){this.P[i].st.gd=1}});
  if(!du)this.foesAct(1);
  for(const i of ord){const p=this.P[i],me={me:{P:i},ally:{P:1-i}};if(p.hp<=0)continue;if(du?this.al(p).hp<=0:!this.foes().length)break;
   if(p.st.fz){p.st.fz=0;this.log(A('{me}还动不了。','{me} still can’t move.'),me,'bad');continue}
   if(c[i].i===99){b.ownUsed[i]=true;p.n.own++;const j=c[i].j,s=j?j.s:this.own(p,c[i].x);this.say(C.own.lead,{me:{P:i},q:c[i].x},'q');const r=this.roll(p,s,j?j.dc:13+this.act);
    this.quest('own2');if(r.ok){this.say(j?j.ok:this.pick(C.own.ok),me,'ok');this.use(p,this.pick([{d:240},{da:150},{d:120,fz:100},{hb:90,upb:2},{d:150,vu:3}]),'phys',1);this.deeds.push({w:[i],ok:true,q:c[i].x,b:this.act,r:A('{w}用一招谁也没见过的功夫打赢了','{w} won a fight with a move nobody had seen before')})}else{this.say(j?j.no:this.pick(C.own.no),me,'no');this.lose(p,R(p.max*.08))}continue}
   const o=ph.opts[i][c[i].i];
   if(o.a_==='atk'){const e=p.gear.w&&p.gear.w.m.burn?'fire':'phys';const t=du?this.al(p):this.foes()[0];if(this.hit(p,t,this.pow(p)*.85,e))el[i]=e;p.en=Math.min(p.men,p.en+1)}
   else if(o.a_==='def'){this.log(A('{me}稳住了架势。','{me} braces.'),me);p.en=Math.min(p.men,p.en+2)}
   else if(o.a_==='sk'){const s=SK[o.id];p.en-=s.c;if(s.cd)p.cd[o.id]=s.cd+1;this.log(A('{me}使出【{s}】。','{me} uses {s}.'),{...me,s:s.n},'cast '+s.e);const d=this.use(p,s.f,s.e,o.rank);if(d)el[i]=s.e;if(this.L('echo')&&this.ch(20)&&(du?this.al(p).hp>0:this.foes().length)){this.log(A('山谷把它又念了一遍。','The valley says it again.'),{},'crit');this.use(p,s.f,s.e,o.rank,.5)}}
   else if(o.a_==='pot'){p.pot--;this.log(A('{me}喝了一瓶药。','{me} drinks a potion.'),me);this.mend(p,p.max*.45)}
   else if(o.a_==='bomb'){p.bomb--;this.log(A('{me}扔出一颗炸弹。','{me} throws a bomb.'),me);(du?[this.al(p)]:this.foes()).forEach(t=>this.hit(p,t,this.z(30),'fire',{sure:1}));el[i]='fire'}
   else if(o.a_==='look'){this.log(A('{me}眯起眼睛，看出了门道。','{me} narrows their eyes and sees how it works.'),me,'good');this.foes().forEach(e=>{e.kn=1;e.kw=1;this.seenW[e.key]=1});p.st.cr=1;p.en=Math.min(p.men,p.en+1)}
   else if(o.a_==='res'){const q=this.al(p);if(q.hp<=0){q.hp=R(q.max*.3);this.log(A('{me}把{ally}拉了起来。','{me} pulls {ally} up.'),me,'good');this.fx(p,'r+1')}}
   else if(o.a_==='wild'){b.wildUsed[i]=true;this.reckless(p)}}
  // two elements meeting
  if(!du&&el[0]&&el[1]&&this.foes().length&&this.up_().length){const k=[el[0],el[1]].sort().join('+');const x=C.combos.find(q=>q.k===k)||(el[0]===el[1]?C.combos.find(q=>q.k==='='):null)||(el.includes('sound')?C.combos.find(q=>q.k==='sound+*'):null);
   if(x){this.quest('combo2');const nw=!this.combo[x.k];this.combo[x.k]=1;this.rep.lines.push({k:'combo',id:x.k,go:1,nw});const up=this.up_(),p=up.length>1&&this.pow(up[1])>this.pow(up[0])?up[1]:up[0];this.use(p,x.f,el[0],1,.95+this.bond*.04)}}
  if(du)this.duelTick();else this.foesAct();
  // slow effects
  const sl=du?BAL.duelDot:1,tick=u=>{if(u.hp<=0)return;if(u.st.bu>0){const d=R(this.z(4.5)*sl);this.log(A('{t}在燃烧，{n} 点伤害。','{t} burns for {n}.'),{t:this.nm(u),n:d});this.lose(u,d);u.st.bu--}if(u.hp>0&&u.st.po>0){const d=Math.max(1,R(this.z(u.st.po*1.6)*sl));this.log(A('{t}中毒，{n} 点伤害。','{t} takes {n} from venom.'),{t:this.nm(u),n:d});this.lose(u,d);u.st.po=Math.max(0,u.st.po-2)}
   for(const k of ['wk','vu','up','th'])if(u.st[k]>0)u.st[k]--};
  [...this.P,...b.en].forEach(tick);
  this.P.forEach(p=>{for(const k in p.cd)if(p.cd[k]>0)p.cd[k]--;if(p.hp>0){const r=this.M(p,'regen');if(r)p.hp=Math.min(p.max,p.hp+r);p.en=Math.min(p.men,p.en+1+(this.L('surge')?1:0))}});
  if(!(this.main&&(b.o.boss||b.o.guard))&&this.ch([2,5,11][this.set.chaos]*(this.L('chaos')?1.8:1))){const p=this.pick(this.up_().length?this.up_():this.P);this.say(this.amb([A('一只鸡从战场中间走过去，走得很慢，谁也不好意思动手。','A hen walks across the battlefield, taking her time. Nobody likes to strike.'),A('不知谁家的饭好了，香味飘过来，两边都咽了一下口水。','Somebody’s dinner is ready. The smell drifts over, and both sides swallow.'),A('云散开一点，太阳正好照在你们这边。','The clouds part a little, and the sun falls exactly on your side.'),A('主持人打翻了茶。战场上下起了热茶。','The host spills their tea. It rains on the battlefield, warm.'),A('一扇门在战场中间打开，有人探头说“走错了”，又关上了。','A door opens mid-battle. Someone looks in, says “wrong room,” and shuts it.'),A('所有人突然同时忘了自己在干什么。','For a moment everyone forgets what they were doing.')],1),{},'wild');this.P.forEach(q=>this.mend(q,this.z(6)));}
  if(du){if(this.P.some(p=>p.hp<=0))return this.duelEnd();return this.phBattle()}
  if(b.o.boss&&b.en[0].hp<=0)this.foes().forEach(e=>{e.hp=0;this.log(A('没有了主人，{e}散成一阵风。','With its master gone, {e} scatters like dust.'),{e:e.n},'good')});
  this.quest('fame');if(!this.foes().length)return this.won();if(!this.up_().length)return this.wiped();
  const v=b.en[0];if(v.boss&&v.hp>0&&b.twist<2&&v.hp<v.max*(b.twist?.3:.62)){this.twist(v,this.v.twist[b.twist]);b.twist++;if(!this.up_().length)return this.wiped()}
  if(v.boss&&v.hp>0&&v.hp<v.max*.25&&!b.last){b.last=1;this.vSay('last')}
  this.helper();this.intents();this.phBattle()}
 reckless(p){const d=this.int(1,8),me={me:{P:p.i},ally:{P:1-p.i}},T=(t,c)=>this.say(t,me,c||'wild'),t=this.b.o.duel?this.al(p):this.foes()[0];
  if(d===1){T(A('{me}讲了一个很长的笑话。敌人在等笑点，等到睡着。','{me} tells a very long joke. The enemy waits for the punchline until it nods off.'));this.stun(t,200)}
  if(d===2){T(A('{me}把鞋扔了出去。鞋回来了，带着战利品。','{me} throws a boot. The boot returns with loot.'));this.fx(p,'g+20 m+1')}
  if(d===3){T(A('{me}闭着眼转圈挥舞武器，场面一度失控。','{me} spins with eyes shut, weapon out. Things get out of hand.'));this.use(p,{da:190},'phys',1);if(!this.b.o.duel&&this.al(p).hp>0)this.lose(this.al(p),this.z(5))}
  if(d===4){T(A('{me}向敌人求婚。敌人需要考虑一下。','{me} proposes to the enemy. The enemy needs a moment.'));t.st.wk=4;t.st.vu=3}
  if(d===5){T(A('{me}试图驯服敌人，被咬了，但咬得很有礼貌。','{me} tries to tame it and gets bitten, politely.'));this.lose(p,R(p.max*.12));p.en=p.men}
  if(d===6){T(A('{me}大喊一个不存在的招式名字。它存在了。','{me} shouts the name of a move that doesn’t exist. Now it does.'));this.fx(p,'K:?');this.use(p,{d:150},'bolt',1)}
  if(d===7){T(A('{me}装死，装得太像，连自己都信了。','{me} plays dead so well that even {me} believes it.'));this.shield(p,this.z(20))}
  if(d===8){T(A('{me}和敌人聊起了童年。两边都哭了，继续打。','{me} and the enemy get talking about childhood. Both cry. The fight goes on.'));this.P.forEach(q=>this.mend(q,this.z(14)))}}
 foesAct(quick){for(const e of this.foes()){if(!this.up_().length)break;if(e.hp<=0||e.acted||!e.in||(quick&&!e.m.fast))continue;e.acted=1;const me={e:e.n};
   if(quick)this.log(A('{e}早就读到了这一页，抢先动手。','{e} has read ahead, and moves first.'),me,'warn');
   if(e.boss&&this.b.round===1&&this.P.some(p=>p.relics.some(r=>r.id==='letter'||C.relics[r.id].first))){this.log(A('那封信里早就写了这一刻。{e}慢了一拍。','The letter had described this very moment. {e} is a beat too late.'),me,'good');continue}
   if(e.st.fz){e.st.fz=0;if(e.in.k==='charge'){e.charged=0;this.log(A('{e}蓄的力散掉了。','{e} loses the blow it was gathering.'),me,'good')}else{this.log(A('{e}错过了这一回合。','{e} misses its turn.'),me);if(e.in.k==='heavy')e.charged=1}continue}
   if(this.L('yawn')&&this.ch(20)){this.log(A('{e}打了个哈欠，忘了自己要干什么。','{e} yawns and forgets what it was about to do.'),me);continue}
   if(e.m.late&&this.b.round===1){this.log(A('{e}还没完全醒。','{e} isn’t quite awake yet.'),me);continue}
   if(e.m.flee&&e.hp<e.max*.35&&this.ch(50)){this.log(A('{e}丢下钱袋跑了。','{e} drops its purse and runs.'),me,'good');e.hp=0;this.fx(this.pick(this.up_()),'g+15');this.quest('kill');continue}
   if(e.m.miss&&this.ch(e.m.miss)){this.log(A('{e}打中了空气，空气没有还手。','{e} hits the air. The air doesn’t hit back.'),me);continue}
   const i=e.in;let t=this.b.taunt>=0&&this.P[this.b.taunt].hp>0?this.P[this.b.taunt]:this.P[i.t];if(t.hp<=0)t=this.up_()[0];const at=q=>{if(e.hp<=0)return;const v=this.hit(e,q,e.atk*this.mult(i.k),null);if(v){if(e.m.po)this.dot(q,'po',e.m.po);if(e.m.bu)this.dot(q,'bu',e.m.bu);if(e.m.fz)this.stun(q,e.m.fz*2);if(e.m.steal&&q.gold>0){const g=Math.min(q.gold,e.m.steal);q.gold-=g;this.gain(q,'g',-g)}}};
   if(i.k==='hit')at(t);else if(i.k==='heavy'){this.log(A('{e}放出了蓄好的一击！','{e} lets the big one go!'),me,'bad');at(t)}else if(i.k==='all'){this.log(A('{e}横扫全场。','{e} sweeps the field.'),me,'bad');this.up_().forEach(at)}
   else if(i.k==='charge')this.log(A('{e}深吸一口气，正在蓄力。下一击会很重。','{e} draws a deep breath. The next blow will be heavy.'),me,'warn');
   else if(i.k==='curse'&&this.act&&this.ch(45)){t.st.vu=3;this.log(A('{e}看穿了{t}的架势，接下来的伤会更重。','{e} sees through {t}’s guard. The next wounds will be deeper.'),{...me,t:{P:t.i}},'bad')}
   else if(i.k==='curse'){t.st.wk=3;this.log(A('{e}说了句很伤人的话，{t}变虚弱了。','{e} says something hurtful. {t} is weakened.'),{...me,t:{P:t.i}},'bad')}
   else if(i.k==='guard'){e.st.sh=(e.st.sh||0)+R(e.max*.12);this.log(A('{e}缩进了防御里。','{e} pulls into its guard.'),me)}
   else if(i.k==='heal'){e.hp=Math.min(e.max,e.hp+R(e.max*.07));this.log(A('{e}身上的裂口合上了一些。','Some of {e}’s wounds close.'),me)}}}
 twist(v,t){const own=this.main?this.MOVES[t.id]:null,help=t.id==='call'?this.mkFoe((this.main&&this.mainOf().foes||[]).length?(f=>Object.assign([f.n[0],f.n[1],f.k],{own:1}))(this.pick(this.mainOf().foes)):this.pick(C.biomes[this.biomes[this.act]].e),.5,.6,[],''):null;this.say(own||t.n,{v:this.vn,e:help?help.n:''},'big');if(t.id==='heal')v.hp=Math.min(v.max,v.hp+R(v.max*.12));if(t.id==='swap')this.fx1(this.P[0],'Xh');if(t.id==='rage'){v.atk*=1.2;v.st.up=3}
  if(t.id==='mirror')this.P.forEach(p=>{if(p.hp>0)p.st.wk=3});if(t.id==='dice'){this.law=this.pick(C.laws.filter(l=>l.id!==this.law.id));this.say(A('如今是【{l}】：{d}。','It is now {l}: {d}.'),{l:this.law.n,d:this.law.d})}
  if(help){const e=help;if(this.seenW[e.key])e.kw=1;this.b.en.push(e)}if(!this.b.twist)this.vSay('half')}
 won(){const b=this.b,o=b.o;this.dm('win');this.P.forEach(p=>{if(p.hp<=0){p.hp=R(p.max*.25);p.scars++;this.sync(p);this.log(A('{me}被扶了起来，身上多了一道疤。','{me} is helped up, with a new scar.'),{me:{P:p.i}})}p.st={};const rest=R((p.max-p.hp)*BAL.breath)+(this.M(p,'regen')?this.z(5):0),h=Math.min(p.max-p.hp,rest);if(h>0){p.hp+=h;this.gain(p,'h',h)}});
  if(o.elite||o.guard||o.boss)this.quest('elite');if(!b.fell)this.quest('noharm');if(o.boss){if(this.main)this.q.unshift(()=>this.phLast());else this.q.unshift(()=>this.told(),()=>this.phLast());return}
  this.exp(o.guard?8:o.elite?6:o.boss?0:3,b.lv);const w=this.warden();if(o.guard&&w&&w.end)this.say(w.end,{v:this.vn},'fact');this.from(o.guard?A('守关的留下了这些：','Left behind by the one who stood guard:'):A('从{e}身上搜出来的：','Found on what is left of the enemy ({e}):'),{e:b.en[0].n});const g=R((12+1.2*Math.min(this.lvl,60))*(o.guard?2.4:o.elite?2:1)*Math.max(1,b.en.length*.7)*(b.en.some(e=>e.m.gold)?2:1));this.P.forEach(p=>{this.fx(p,'g+'+g);this.fx(p,'m+'+(o.guard?3:o.elite?2:1))});
  if(o.guard||o.elite){const best=o.mad?3:1;this.addLoot(this.P[0],best);this.addLoot(this.P[1],best);if((this.lastGuard||this.ch(40))&&this.clueOpen().length){this.from(A('还有一张折好的纸，上面写着和{v}有关的事。','And a folded paper, with something about {v} on it.'),{v:this.vn});this.learnClue(this.P[0])}}else if(this.ch(48))this.addLoot(this.pick(this.P),0);if(this.ch(25))this.fx(this.pick(this.P),'p+1');
  if(o.guard)this.afterWarden()}
 /* a lost fight costs you, but it doesn't end the story: only the last fight can do that, and on hard any fight after act one */
 get sheltered(){const o=this.b.o;return !o.boss&&!o.duel&&(this.act<1||this.set.diff<2)}
 wiped(){if(this.sheltered)return this.beaten();if(this.revived)return this.lost();this.revived=true;
  this.set_('death',{title:A('死神的桌子','Death’s Table'),art:'death',big:1,text:[{t:A('你们俩都倒下了。打倒你们的是{e}。','You’re both down. It was {e} that did it.'),a:{e:(this.b.en.find(x=>x.hp>0)||this.b.en[0]).n}},{t:A('世界安静下来。桌子对面坐着死神，正在洗牌。“难得一起来，”它说，“给你们一次机会，各想各的办法。”','Everything goes quiet. Death sits across the table, shuffling. “You came together. How rare,” it says. “One chance. Each of you, do it your way.”')}],
   opts:[0,1].map(i=>[{t:A('和它掷骰子','Roll dice with it'),...this.opt(this.P[i],'luk',11),ic:'dice'},{t:A('讲个关于它的笑话','Tell a joke about it'),...this.opt(this.P[i],'cha',12),ic:'friend'},{t:A('把自己的二十年给{ally}','Give {ally} twenty of your years'),a:{ally:{P:1-i}},sub:A('一定有效，代价是你会变老','Always works. You will be older'),ic:'gift'}])})}
 do_death(c,ph){this.open('death',A('死神的桌子','Death’s Table'),'death');let ok=0;
  [0,1].forEach(i=>{const p=this.P[i],me={me:{P:i},ally:{P:1-i}};if(c[i].i===2){this.say(A('{me}没有犹豫。死神停下洗牌的手，看了{me}很久。','{me} doesn’t hesitate. Death stops shuffling and looks at {me} for a long time.'),me,'big');if(this.aged&&!this.aged.includes(i))this.aged.push(i);this.cond(p,'old');this.fx(p,'r+2');ok++}
   else{const o=ph.opts[i][c[i].i],r=this.roll(p,o.s,o.dc);this.say(r.ok?(c[i].i?A('死神没有笑，但肩膀抖了一下。这就够了。','Death doesn’t laugh, but its shoulders shake. That’s enough.'):A('骰子停在{me}这一边。死神数了两遍。','The dice stop on {me}’s side. Death counts twice.')):c[i].i?A('“听过了。”死神说。','“Heard it,” says Death.'):A('骰子停在死神那一边。死神叹了口气，好像也不太想赢。','The dice stop on Death’s side. Death sighs, as if it would rather have lost.'),me,r.ok?'ok':'no');if(r.ok)ok++}});
  if(!ok)return this.lost();this.P.forEach(p=>{p.hp=R(p.max*BAL.back[ok-1]);p.st={};p.en=Math.min(p.men,5)});this.say(A('“下次记得带点心。”你们回到了战场上，衣服还在冒烟。','“Bring snacks next time.” You are back on the battlefield, clothes still smoking.'));this.b.fell=1;this.intents();this.phBattle()}
 duelTick(){const n=this.b.round;if(n>=9){const d=this.z(3*(n-8));this.log(A('天空开始塌了，两人各受 {n} 点伤害。快一点！','The sky is coming down: {n} damage to both. Hurry!'),{n:d},'bad');const[a,b]=this.P;if(a.hp<=d&&b.hp<=d){if(a.hp>=b.hp){b.hp=0;a.hp=1}else{a.hp=0;b.hp=1}}else this.P.forEach(p=>this.lose(p,d))}}
 duelEnd(){let w=this.P[0].hp>0?0:1;if(this.P[0].hp<=0&&this.P[1].hp<=0)w=this.ch(50)?0:1;this.P.forEach(p=>{p.st={};if(p.hp<=0)p.hp=1});this.P[w].fame+=10;this.log(A('{me}站到了最后。','{me} is the last one standing.'),{me:{P:w}},'crit');this.finish('duel',w)}
 beaten(){const b=this.b,o=b.o,e=b.en.find(x=>x.hp>0)||b.en[0],w=o.guard&&this.warden&&this.warden(),id=this.world&&this.passer?this.passer():null,p=id&&this.person(id);this.beats=(this.beats||0)+1;
  const soon=this.lastGuard&&o.guard; // no time for a night's sleep right before the end
  this.open('rest',soon?A('没躺多久','Not Out for Long'):A('在火边醒来','Waking by a Fire'),'fire');this.rep.beaten=1;
  this.say(o.guard?A('你们输了。{e}看着你们爬起来，又倒下，再爬起来，叹了口气，让开了路。“输成这样还要往前走。过去吧。”','You lose. You get up, fall over, and get up again, under the eyes of {e}. Then there’s a sigh, and the way is clear. “Beaten like that, and still you want to go on. Go on, then.”'):A('你们输了，{e}赢得很没意思，走了。','You lose. {e} finds it a dull sort of win, and leaves.'),{e:e.n},'big');
  if(p){this.fk(id).heard=1;this.spare=this.spare.filter(x=>x!==id);this.say(soon?A('等你们睁开眼，才过了没多一会儿。有人把你们拖到墙根底下，正往你们嘴里灌热水：{n}，{j}。','When you open your eyes only a few minutes have gone by. Somebody has dragged you out of the way and is pouring something hot into you: {n}, {j}.'):A('等你们睁开眼，天已经黑过一回。有人把你们拖到了火边：{n}，{j}。','By the time you open your eyes, a night has come and gone. Somebody has dragged you to a fire: {n}, {j}.'),{n:p.n,j:p.job});this.warm(id,1);this.sore={id,e:e.n}}
  else{this.say(soon?A('等你们睁开眼，才过了没多一会儿。身上多了一件不知道是谁的外套。','When you open your eyes only a few minutes have gone by. Somebody’s coat has been put over you.'):A('等你们睁开眼，天已经黑过一回。火是谁生的，没有人知道。','By the time you open your eyes, a night has come and gone. Nobody knows who lit the fire.'));this.sore={e:e.n}}
  this.P.forEach(q=>{q.st={};q.scars++;q.hp=Math.max(1,R(q.max*BAL.wake));this.sync(q);const g=R(q.gold*BAL.toll);if(g>=5){this.say(A('{me}的钱袋轻了不少。','{me}’s purse is a good deal lighter.'),{me:{P:q.i}});this.fx(q,'g-'+g)}else if(q.pot>0){this.say(A('{me}的药瓶摔碎了一个。','One of {me}’s potion bottles is broken.'),{me:{P:q.i}});this.fx(q,'p-1')}});
  this.deeds.push({w:[0,1],ok:false,b:this.act,r:A('{w}在路上被打趴下过，是别人抬走的，醒来第一句话是“我们赢了吗”','{w} once got flattened on the road and had to be carried off, and woke up asking, “Did we win?”')});
  if(this.map&&this.left>0){this.day++;this.left--}if(o.guard)this.afterWarden()}
 lost(){if(this.canRetry())return this.phAgain();this.finish('lost')}
 phLast(){const n=this.clueN(),o=[{t:A('结束它','End it'),sub:A('让天空记住这一剑','Let the sky remember the blow'),ic:'battle'},{t:this.main?A('放过{v}','Let {v} go'):A('放它走','Let it go'),a:{v:this.vn},sub:A('有些债不必收完','Some debts needn’t be collected'),ic:'path'},{t:this.main?A('喊出那个真名','Say the true name'):A('叫出它的真名','Call it by its true name'),sub:this.main?this.clue.name?A('你们知道那个名字了：{t}','You know the name: {t}'):A('你们还不知道那个真名','You don’t know the true name'):n>=4?A('你们知道得够多了','You know enough'):A('需要 4 个秘密，你们有 {n} 个','Needs 4 secrets. You have {n}'),a:{n,t:this.v.t},ic:'star',dis:this.main?!this.clue.name:n<4},{t:this.main?A('接过{v}的位子，自己来管','Take over from {v}, and run things yourselves'):A('坐上那张空椅子','Sit in the empty chair'),a:{v:this.vn,n},sub:n>=3?this.main?A('总得有人来管','Somebody has to'):A('总得有人来掷骰子','Somebody has to roll the dice'):this.main?A('需要 3 个秘密，你们有 {n} 个','Needs 3 secrets. You have {n}'):A('你们还看不见那张椅子','You can’t see that chair yet'),ic:'dice',dis:n<3}];
  {const m=this.mainOf&&this.mainOf(),e=m&&m.ends||{};['strike','spare','name','throne'].forEach((k,j)=>{if(e[k]&&e[k].opt){o[j].t=e[k].opt;o[j].a=Object.assign({v:this.v.nm},o[j].a)}})}
  if(this.lastMod){const m=[].concat(this.lastMod);m.forEach(q=>{const j=['strike','spare','name','throne'].indexOf(q.k);if(j>=0){if(q.t)o[j].t=q.t;if(q.sub){o[j].sub=q.sub;o[j].a=Object.assign({v:this.vn},o[j].a)}if(q.free)o[j].dis=false}})}
  this.set_('last',{title:A('最后的选择','The Last Choice'),art:'stairs',big:1,text:[...(this.main&&this.mainOf().fall?[{t:this.mainOf().fall,a:{v:this.v.nm,me:{P:0},ally:{P:1}},c:'fall'},{t:A('{v}抬起头，第一次看清了你们，问：“然后呢？”','{v} looks up, sees you properly for the first time, and asks, “And now?”'),a:{v:this.v.nm}}]:[{t:A('{v}跪在碎裂的星光里，第一次抬头看清了你们，问：“然后呢？”','{v} kneels in broken starlight and, for the first time, really looks at you. The question is, “And now?”'),a:{v:this.vn}}]),...this.unmask().slice(0,2),...this.P.filter(p=>p.want).map(p=>({t:A('当初上路，是为了这个：{w}','This is what it was all for: {w}'),a:{w:p.want},c:'want',p:p.i}))],opts:[o,o.map(x=>({...x}))]})}
 do_last(c,ph){const split=c[0].i!==c[1].i;this.open('fork',A('最后的选择','The Last Choice'),'stairs');let k=c[0].i;if(c[0].i===c[1].i){this.dm('same');this.fx(this.P[0],'r+2')}else{let a,b;do{a=this.int(1,20);b=this.int(1,20)}while(a===b);this.rep.lines.push({k:'versus',a,b});k=c[a>b?0:1].i}
  this.endK=['strike','spare','name','throne'][k];if(this.main){const q=['strike','spare','name','throne'][k],x=(ph||{}).opts?ph.opts[0][k]:null;const o=j=>({t:ph.opts[0][j].t,a:ph.opts[0][j].a});if(split){const w=c[0].i===k?0:1;this.say(A('你们想的不一样，只好掷骰子。骰子站在{me}这边：{x}','You want different things, so the dice decide. They side with {me}: {x}'),{me:{P:w},x:o(k)},'q');this.say(this.once([A('{me}本来想选“{y}”。看了看骰子，点了点头。','{me} wanted something else: “{y}.” A look at the dice, and a nod.'),A('{me}想的是“{y}”。没再争，只是把手搭在了{ally}肩上。','{me} would have chosen “{y},” but doesn’t argue, and puts a hand on {ally}’s shoulder.')],1),{me:{P:1-w},ally:{P:w},y:o(c[1-w].i)},'also');this.rep.lines[this.rep.lines.length-1].p=1-w}else this.say(A('你们选了：{x}','You chose: {x}'),{x:o(k)},'q')}else this.say(this.ENDS[this.endK][1],{v:this.vn,t:this.v.t},'big');
  if(this.mode==='shady')this.q.push(()=>this.set_('split',{title:A('最后的宝箱','The Last Chest'),art:'box',big:1,text:[{t:this.main?A('收拾东西的时候，你们翻出一口没人认领的箱子，沉得很。两把钥匙，没有别人看见。','Packing up, you come across a chest that nobody has claimed. It’s very heavy. There are two keys, and no witnesses.'):A('大厅尽头放着九百年的积蓄。两把钥匙，一口箱子，没有别人看见。','At the end of the hall lie nine hundred years of savings. Two keys, one chest, no witnesses.')}],opts:[0,1].map(()=>[{t:A('平分','Share'),ic:'gift'},{t:A('独吞','Grab it all'),ic:'sab'},{t:A('全部让给对方','Let the other have it'),ic:'friend'}])}));else this.finish(this.endK)}
 do_split(c){this.open('chest',A('最后的宝箱','The Last Chest'),'box');const a=c[0].i,b=c[1].i,me=i=>({me:{P:i},ally:{P:1-i}});let s=[0,0];
  if(a===1&&b===1){this.say(A('两把钥匙同时折断。箱子里传来一声冷笑。','Both keys snap. A dry laugh comes from inside the chest.'),{},'no')}
  else if(a===1||b===1){const i=a===1?0:1;s[i]=30;this.say(A('{me}转身时，{ally}还伸着手。','{ally}’s hand is still held out as {me} turns away.'),me(i),'no');if(c[1-i].i===2){s[1-i]=22;this.say(A('可{ally}本来就打算全给{me}。箱底刻着一行字：“让出来的人，另有一份。”','But {ally} had meant to give it all to {me} anyway. Carved in the base: “For the one who let go, a share apart.”'),me(i),'ok')}}
  else if(a===2&&b===2){s=[26,26];this.say(A('你们互相推让了一个时辰，箱子受不了，把自己打开了，里面还有第二口箱子。','You each insist the other take it for an hour. The chest can’t bear it and opens itself. There’s a second chest inside.'),{},'ok')}
  else{s=[20,20];this.say(A('一人一半，数得清清楚楚，最后一枚扔给了天空。','Half each, counted fair. The last coin goes to the sky.'),{},'ok')}
  this.P.forEach((p,i)=>{p.bonus=s[i]});this.finish(this.endK)}
 finish(k,w){
  this.rep.snap=this.snap();const P=this.P;this.open('end',A('尾声','Epilogue'),'map');const e={k,w,main:this.main};
  if(k==='lost'&&!this.main){this.vSay('win');this.say(this.ENDS.lost[1],{v:this.vn},'big')}
  else if(k==='duel'){this.say(A('{me}赢了。{ally}伸出手，两个人都站了一会儿，谁也没说“再来一局”，但都想到了。','{me} wins. {ally} holds out a hand. You stand there a while. Nobody says “again,” but you’re both thinking it.'),{me:{P:w},ally:{P:1-w}},'big')}
  if(this.main)return this.finishMain(k,w,e);
  this.forks.forEach(t=>this.say(C.forkEnd[t]));this.afterwards(5);this.folkAfter();
  if(this.clueN()>=5&&k!=='duel')this.say(A('你们知道全部真相。很多年里，你们是世上唯一两个知道的人。','You know the whole truth. For many years you are the only two who do.'));
  const okd=P.map(p=>this.goalMet(p)&&k!=='lost'),one=P[0].h.goal===P[1].h.goal&&okd[0]===okd[1];
  this.pastEnd(1);P.forEach(p=>{if(one&&p.i)return;const ok=okd[p.i];this.say(this.goalEnd(p,ok,one),{me:{P:one?2:p.i}},ok?'ok':'')});
  if(this.aged)this.agedLine('');this.pastEnd(2);this.bondLine('');this.close(k,e,w)}
 goalMet(p){const P=this.P,G=n=>R(n*[1,1.2,1.5,4][this.set.len]);return({rich:p.gold>=G(110),fame:p.fame>=G(14),truth:this.clueN()>=4,revenge:p.n.kills>=G(8),home:this.bond>=8,power:p.n.big>=60,protect:p.n.good>=G(90)||P[0].n.downs+P[1].n.downs===0,fun:Object.keys(p.weird).length>=3})[p.h.goal]===true}
 bondLine(c){const be=(C.bondEnds||[]).filter(x=>x.bond===(this.bond>=9?'high':this.bond>=5?'mid':'low'));
  if(be.length&&this.ch(80))this.say(this.pick(be).t,{me:{P:0},ally:{P:1},a:{P:0},b:{P:1}},c);else this.say(this.bond>=9?A('有人说后来又见过你们，两个人，一条路，谁也不肯先走。','People say you were seen again, two figures on one road, neither willing to go first.'):this.bond>=5?A('你们在岔路口告别，说好明年再来。两个人都来了。','You part at the fork and promise to return next year. Both of you do.'):A('你们在岔路口分开，谁也没回头。但都放慢了脚步。','You part at the fork and neither looks back. But you both slow down.'),{},c)}
 /* the sums at the end */
 close(k,e,w){const P=this.P;e.won=k!=='lost';
  const mi={gold:p=>p.gold>=90,ones:p=>p.n.ones>=this.al(p).n.ones,hoard:p=>p.pot>=2,kills:p=>p.n.kills>this.al(p).n.kills,fame:p=>p.fame>this.al(p).fame,weird:p=>Object.keys(p.weird).length>=4,own:p=>p.n.own>=2,clean:p=>p.n.downs===0};
  e.mis=P.map(p=>p.mission?{id:p.mission,ok:!!mi[p.mission]&&mi[p.mission](p)}:null);
  e.score=P.map((p,i)=>p.fame*2+F(p.gold/4)+(e.mis[i]&&e.mis[i].ok?15:0)+(p.bonus||0)+this.clueN()*2+this.jobs.filter(q=>q.done).length*3+(k==='lost'?0:20)+(k==='duel'&&w===i?15:0));
  const m={ones:p=>p.n.ones,twenties:p=>p.n.twenties,dmg:p=>p.n.dmg,heal:p=>p.n.heal,downs:p=>p.n.downs,own:p=>p.n.own,conds:p=>Object.keys(p.weird).length,gold:p=>p.gold};
  e.titles=[[],[]];C.titles.forEach(t=>{if(!m[t.id])return;const a=m[t.id](P[0]),b=m[t.id](P[1]);if(a!==b){const i=a>b?0:1;e.titles[i].push([t.id,R(Math.max(a,b))])}});
  if(this.mode==='shady'&&k!=='lost')e.w=e.score[0]===e.score[1]?-1:e.score[0]>e.score[1]?0:1;
  this.over=e;this.rep.snap=this.snap()}
 sig(){let h=this.s;const add=n=>{h=(Math.imul(h,31)+n)>>>0};add(this.reports.length);add(this.act*64+this.node);add(this.phase?hash(this.phase.k):0);
  this.P.forEach(p=>[p.hp,p.max,p.gold,p.fame,p.fate,p.pot,p.bomb,p.sk.length,p.relics.length,p.conds.length].forEach(add));return h%46656}
}
/* quests that count something: how many it takes (C.quests[id].count can say otherwise). gear and fame look at what you have */
Game.COUNT={kill:4,meld:1,noharm:1,same2:2,lore2:2,extreme:1,fate2:2,elite:1,own2:2,cond2:2,combo2:2,visit3:3};
/* everybody who asks for this says four */
if(C.quests&&C.quests.kill&&C.quests.kill.count===3){C.quests.kill.count=4;C.quests.kill.d=C.quests.kill.d.map(t=>t.replace('3','4'))}
Game.HAVE={gear:3,fame:22,gold:130}; // these look at what the two of you have between you
Game.prototype.LUCKY=[[A('不过{me}摔倒的地方，正好有人落下了一样东西。','Then again, somebody had dropped something right where {me} landed.'),'p+1'],[A('有人笑得太开心，扔来几枚硬币。','Somebody laughs so hard they throw coins.'),'g+14'],
 [A('{me}拍拍灰站起来，莫名觉得运气要变好了。','{me} gets up, dusts off, and feels oddly sure that luck is about to turn.'),'w+1'],[A('这件糗事很快传开了，而且越传越好听。','Word of the mishap gets around, and improves with every telling.'),'m+2']];
Game.prototype.UNK=[A('一条看不清尽头的路','A road with no visible end'),A('有人把路牌涂掉了','Someone has painted over the sign'),A('雾里传来不知是什么的声音','A sound in the fog, hard to place'),A('路口放着一只手套，指着这边','A glove at the fork points this way')];
Game.prototype.TEASE={
 story:[A('那边的光不太对劲','The light over there looks wrong'),A('有人在远处喊你们的名字','Someone far off is calling your names'),A('地图上写着“此处有故事”','The map reads “here be stories”')],
 battle:[A('有打斗的声音','Sounds of a fight'),A('路上有新鲜的爪印','Fresh claw marks on the road')],elite:[A('连乌鸦都绕着飞的路','A road even the crows avoid'),A('大地上有一只很大的脚印','One very large footprint')],
 shop:[A('叮叮当当的驼铃','The jingle of camel bells'),A('有人在大声报价','Somebody is shouting prices')],rest:[A('一缕炊烟','A thread of campfire smoke'),A('背风的山谷，适合过夜','A sheltered hollow, good for the night')],
 gamble:[A('骰子滚动的声音','The rattle of dice'),A('一只手在向你们招呼，只有一只','A hand is waving. Just the one')],contest:[A('两把椅子，不，一把','Two chairs. No, one'),A('铜喇叭在吹开场曲','A brass horn plays an overture')],
 meld:[A('四扇门立在空地上','Four doors standing in a field'),A('风里有人问了一个问题','The wind is asking a question')],chest:[A('一口有两把锁的箱子','A chest with two locks'),A('箱子在自言自语','A chest is talking to itself')],
 friend:[A('路边坐着一个人，像在等谁','Someone sits by the road, as if waiting'),A('有人在哼一首你们听过的歌','Someone is humming a tune you know')]};
/* odd conditions that would get in the way of a serious scene */
Game.prototype.ODD=['frog','giant','tiny','stone','bloom','noshade','glow','back','shroomed','young','old','haunted','love','tipsy'];
/* what the last foe of a main story does, in plain words */
Game.prototype.MOVES={heal:A('{v}缓过一口气，又站直了。','{v} gets some breath back, and stands up straight again.'),swap:A('一阵混战。伤得重的那个缓了过来，没怎么伤的那个连挨了几下。','A scuffle. Whoever was badly hurt gets a moment’s rest, and the other one takes the blows.'),
 call:A('{v}喊了一声。冲上来帮忙的是：{e}。','{v} shouts, and help comes running: {e}.'),mirror:A('{v}看懂了你们的打法，专挑空当下手。你们一时使不上劲。','{v} has worked out how you fight, and goes for the gaps. For a while your blows don’t land properly.'),
 rage:A('{v}不再留手了。','{v} stops holding back.'),dice:A('打着打着，天上的风向变了。','In the middle of the fight the weather in the sky turns.')};
/* what the villain of a main story says when the story brings no words of its own: nothing about any plan */
Game.prototype.VTALK={first:[A('{v}看了看你们俩，把袖子卷了起来。“还是来了。那就来吧。”','{v} looks at the two of you and rolls up both sleeves. “So you came after all. Come on, then.”')],half:[A('{v}喘了口气。“你们俩，比看上去难缠。”','{v} stops for breath. “You two are more trouble than you look.”')],
 last:[A('“行了，行了。”{v}坐到了地上，“我起不来了。”','“All right, all right.” {v} sits down on the ground. “I can’t get up.”')],win:[A('{v}低头看着你们，看了很久，没有笑。','{v} looks down at you for a long time, and doesn’t smile.')]};
Game.prototype.ENDS={
 strike:[A('破晓','Daybreak'),A('最后一击落下时，裂缝合上了一半。阳光从剩下的那一半照进来，照在{v}空了的外套上。九个国度同时响起了钟声，没有人知道是谁敲的。','As the last blow lands, half the crack closes. Sunlight pours through the rest, onto the empty coat of {v}. Bells ring across nine realms at once, and nobody knows who is ringing them.')],
 spare:[A('放行','Safe Passage'),A('你们让开了路。{v}走过你们身边时停了一下，留下一颗温热的星，说：“我以为故事不是这样写的。”后来裂缝慢慢长成了一条银河。','You step aside. {v} pauses as it passes and leaves a warm star behind. “I didn’t think the story went like this,” it says. In time the crack grows into a river of stars.')],
 name:[A('真名','The True Name'),A('你们说出了那个名字：{t}。大厅里九百年的灰尘同时落地。{t}捂住脸，肩膀抖了很久，然后问：“现在几点了？我是不是睡过头了？”天空的裂缝像一只终于闭上的眼睛。','You say the name: {t}. Nine hundred years of dust settles at once. {t} covers their face, shoulders shaking, then asks, “What time is it? Did I oversleep?” Overhead the crack closes, like an eye that finally gets to rest.')],
 throne:[A('新的主持人','The New Host'),A('椅子很旧，坐上去刚刚好。桌上有一本翻开的规则书，一杯还热的茶，和一颗缺了一半的骰子。你们各自摸了摸口袋，另一半就在那里。远处，有两个陌生人正走向岔路口。你们清了清嗓子。','The chair is old, and fits exactly. On the table: an open rulebook, a cup of tea still hot, and half a die. You each check your pockets. The other half was there all along. Far away, two strangers are walking toward a fork in the road. You clear your throats.')],
 lost:[A('熄灯','Lights Out'),A('{v}合上了那本书。最后一页是空的，角落里有人用很小的字写着：“下次再来。”笔迹是你们两个人的。','{v} closes the book. The last page is blank, except for tiny writing in a corner: “Try again.” It’s in both your hands.')],
 duel:[A('唯一的位置','The One Place'),A('','')]};

/* a fingerprint of every rule, number and text: phones with different copies must not play together */
Game.print=()=>hash(JSON.stringify(C)+Object.keys(C.keys).map(k=>C.keys[k].source)+JSON.stringify(BAL)+scale+curve+might+JSON.stringify(FLAT)+JSON.stringify([Game.COUNT,Game.HAVE,OPEN,NATION,FOLK,PLOT,PAST])+Game+Object.getOwnPropertyNames(Game.prototype).map(k=>{const d=Object.getOwnPropertyDescriptor(Game.prototype,k);return k+(d.get||(typeof d.value==='function'?d.value:JSON.stringify(d.value)))})+Object.keys(Safe).map(k=>typeof Safe[k]==='function'?String(Safe[k]):JSON.stringify(Safe[k])))%1e6;

/* a stand-in partner for practice games (also used to test the balance) */
const Bot={pick(g,i,rand){const ph=g.phase,p=g.P[i],o=ph.opts[i],r=rand||Math.random,ok=o.map((x,j)=>j).filter(j=>!o[j].dis);const any=()=>ok[Math.floor(r()*ok.length)];
 if(ph.k==='battle'){const run=o.findIndex(x=>x.a_==='flee');if(run>=0&&g.up_().every(q=>q.hp<q.max*.3)&&g.foes().reduce((a,e)=>a+e.hp/e.max,0)>.6&&r()<.7)return run;const fi=a=>o.findIndex(x=>x.a_===a&&!x.dis);if(fi('res')>=0&&r()<.85)return fi('res');if(p.hp<p.max*.35&&fi('pot')>=0)return fi('pot');
  const heavy=!ph.duel&&g.foes().some(e=>e.in.k==='heavy'&&e.in.t===i);if(heavy&&r()<.6)return 1;
  const low=g.P.some(q=>q.hp>0&&q.hp<q.max*.55),sk=o.map((x,j)=>j).filter(j=>o[j].a_==='sk'&&!o[j].dis);const heal=sk.filter(j=>{const f=SK[o[j].id].f;return f.hb||f.hl||f.hbr||f.h});if(low&&heal.length&&r()<.75)return heal[Math.floor(r()*heal.length)];
  const at=sk.filter(j=>{const f=SK[o[j].id].f;return f.d||f.da||f.rnd});if(at.length&&r()<.88)return at.sort((a,b)=>{const v=j=>{const f=SK[o[j].id].f;return(f.d||0)*(f.x||1)+(f.da||0)*(ph.duel?1:g.foes().length)+(f.rnd||0)*.45};return v(b)-v(a)})[r()<.75?0:Math.floor(r()*at.length)];
  if(r()<.12&&fi('bomb')>=0)return fi('bomb');if(r()<.1&&fi('look')>=0)return fi('look');return 0}
 if(ph.k==='shop'){const j=ok.filter(j=>j<o.length-1);return j.length&&r()<.5?j[Math.floor(r()*j.length)]:o.length-1}
 if(ph.k==='loot'){const it=ph.items[i];return g.worth(it)>=g.worth(p.gear[it.sl])?0:r()<.4?1:2}
 if(ph.k==='realm'){const j=o.findIndex(x=>x.mark==='main');return j>=0&&r()<.55?j:any()}
 if(ph.k==='map'){if(ph.apart)return any();const at=f=>o.findIndex(x=>!x.dis&&f(x)),m=at(x=>x.mark==='main'&&!x.tag);if(m>=0&&(g.left<=2||r()<.2))return m;if(g.P.some(q=>q.hp<q.max*.45)){const j=at(x=>x.ic==='rest');if(j>=0&&r()<.75)return j}
  const j=ok.filter(j=>o[j].tag!=='end'&&(o[j].ic!=='elite'||p.hp>p.max*.7)&&(o[j].tag!=='split'||r()<.4));return j.length?j[Math.floor(r()*j.length)]:any()}
 if(ph.k==='town'){const at=a=>o.findIndex(x=>x.at===a&&!x.dis);if(p.hp<p.max*.6&&at('temple')>=0)return at('temple');if(p.gold<20&&r()<.6){const j=ok.filter(j=>!['shop','tailor'].includes(o[j].at));return j[Math.floor(r()*j.length)]}return any()}
 {const t=o.map((x,j)=>j).filter(j=>o[j].tag==='talk');if(t.length){if(r()<(Bot.talk===undefined?.2:Bot.talk))return t[Math.floor(r()*t.length)];const j=ok.filter(j=>o[j].tag!=='talk');ok.length=0;ok.push(...j)}}
 if(ph.k==='folk')return r()<.35?o.length-1:any();
 if(ph.k==='talk'){const j=o.findIndex(x=>x.tag==='scene'||x.tag==='join');return j>=0&&r()<.45?j:r()<.12?o.length-1:any()}
 if(ph.k==='board')return r()<.92?Math.floor(r()*(o.length-1)):o.length-1;
 if(ph.k==='chest'||ph.k==='split')return r()<.75?0:1;
 if(ph.k==='rest')return p.hp<p.max*.6?0:any();
 if(ph.k==='path'){const w=g.P.some(q=>q.hp<q.max*.4);if(w){const j=g.paths.findIndex(x=>x.k==='rest');if(j>=0)return j}return any()}
 if(o.some(x=>x.pct)){const v=j=>o[j].tag==='leave'?p.hp<p.max*.3?60:20:o[j].pct||50;return ok.slice().sort((a,b)=>v(b)-v(a))[r()<.6?0:Math.floor(r()*ok.length)]}
 return any()}};
if(typeof module!=='undefined')module.exports={Game,Bot,SK};
