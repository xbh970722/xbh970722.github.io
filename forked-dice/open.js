/* The open world: a map of places, days that run out, stories that remember. Loaded right after engine.js, and it adds to Game.
   1 numbers  2 what you did and what it opens  3 scenes  4 main story  5 the map  6 towns and jobs  7 people  8 class stories */

/* ============ 1 numbers. Lists are by length: short, medium, long, epic ============ */
const OPEN={
 days:[3,5,8,9],                     // days in an act
 last:[2,3,4],                      // days on the map in act three beside a main story, before you go to meet the villain
 people:[4,6,9,20],                   // strangers who may turn up in one game
 sides:[2,3,3,3],folk:[1,2,3,3],curio:[1,2,2,2], // side stories, people and oddities on one map
 cls:[[1,2],[1,3],[2,4],[2,4]],            // after which move the class story of the first and second player comes
 clsActs:[1,2,2,2],                   // in how many acts: a short game has one class scene each, in act one, with the choice of a path right after it
 /* the epic: an act of the main story takes several nations. clock: the day by which each act's main scene happens anyway */
 clock:[25,50,75],
 ambush:60,                           // chance of a fight on an unsafe road
 consequence:14,special:4,plain:1,    // how much likelier a story is when it follows from your choices, or has any condition
 word:80};                            // chance each day that a due consequence sends word
/* eleven even steps round a circle, written out so that every phone agrees */
const RING=[[1,0],[.841,.541],[.415,.91],[-.142,.99],[-.655,.756],[-.959,.282],[-.959,-.282],[-.655,-.756],[-.142,-.99],[.415,-.91],[.841,-.541]];
const mix=(to,from)=>Object.defineProperties(to,Object.getOwnPropertyDescriptors(from));

mix(Game.prototype,{
 /* ============ 2 what you did, and what it opens ============
    Every condition must hold. p: ask about this player only (for an option); otherwise either of you will do */
 hold(w,p){return !w||(Array.isArray(w)?w:[w]).every(c=>this.holds(c,p))},
 holds(c,p){
  if(c[0]==='!')return !this.holds(c.slice(1),p);const P=p?[p]:this.P,Q=this.P;
  let m=c.match(/^(\w+)(>=|<=)(-?\d+)$/);
  if(m){const l={attire:P.map(q=>this.attire(q)),gold:[Q[0].gold+Q[1].gold],fame:[Q[0].fame+Q[1].fame],bond:[this.bond],clues:[this.clueN()],act:[this.act+1],level:[this.lvl],day:[this.day]}[m[1]];return !!l&&l.some(v=>m[2]==='>='?v>=+m[3]:v<=+m[3])}
  m=c.match(/^(\w+):(.+)$/);if(!m)return false;const k=m[1],x=m[2];
  const n=x.match(/^([\w-]+)(>=|<=)(-?\d+)$/);if(n){const v=this.standing(k,n[1]);return v!==null&&(n[2]==='>='?v>=+n[3]:v<=+n[3])}
  const ca=hasKey(this.cast,x)?this.cast[x]:null;
  switch(k){
   case'flag':return !!this.flags[x];
   case'took':{const[id,o]=x.split('.');return hasKey(this.took,id)&&(!o||!!this.took[id][o])}
   case'won':return this.result[x]==='won';case'lost':return this.result[x]==='lost';case'missed':return !!this.missed[x];
   case'met':return !!ca&&ca.s>0;case'done':return !!ca&&(ca.s===3||!!ca.done);case'hostile':return !!this.flags['hostile_'+x]||!!ca&&ca.s===9;
   case'talked':return !!this.seen(x,'m');case'helped':return this.seen(x,'s')==='won';case'crossed':return ['lost','left'].includes(this.seen(x,'s'));case'knows':return !!this.seen(x,'k');case'heard':{const[id,n]=x.split('.');return n===undefined?!!this.seen(id,'m'):(this.seen(id,'h')||[]).includes('a'+n)}
   case'learned':return !!this.learnedIds[x];
   case'war':return this.atWar(x==='here'?this.here:x);
   case'realm':return this.here===x;case'law':return this.law.id===x;case'main':return this.main===x;case'mode':return this.mode===x;case'fork':return this.forks.includes(x);
   case'cls':case'bg':case'race':return P.some(q=>q.h[k]===x);case'path':return P.some(q=>q.path===x);
   case'relic':return P.some(q=>q.relics.some(r=>r.id===x));case'cond':return P.some(q=>this.has(q,x))}
  return false},
 standing(k,x){if(k==='fac')return hasKey(this.fac,x)?this.fac[x]:null;if(k==='rep')return hasKey(this.stance,x)?this.stance[x]:null;if(k==='rel'){const[a,b]=x.split('-');return this.pairOf(a,b)?this.between(a,b):null}if(k==='likes')return this.person(x)?this.seen(x,'l')||0:null;return null},
 /* conditions about your own earlier choices; need is the old way to write one flag */
 deedConds(e){const w=e.when?Array.isArray(e.when)?e.when:[e.when]:[];return (e.need?['flag:'+e.need]:[]).concat(w).filter(c=>/^(flag|took|won|lost|missed|met|done|hostile|fork|path|talked|helped|crossed|knows):/.test(c))},
 ready(e){return (!e.need||!!this.flags[e.need])&&this.hold(e.when)&&!(e.id==='mom'&&this.flags.dragonally)&&!this.elsewhere(e)},
 /* a scene that belongs to another nation waits for it, as long as another journey is still to come. In the last act it is told as a detour */
 elsewhere(e){return !!e.at&&this.world&&(this.epic||this.act<2)&&e.at!==this.here},
 evOf(id){return C.events.find(e=>e.id===id)||C.chains.find(e=>e.id===id)||(C.affairs||[]).find(e=>e.id===id)},
 titleOf(id){if(/^origin_/.test(id))return A('上路之前','Before the road');if(/^bond_/.test(id)){const b=(C.bonds||[]).find(b=>'bond_'+b.id===id);return b?b.t:null}const e=(this.anyEv&&(C.mains||[]).some(m=>(m.leads||[]).some(x=>x.id===id))?this.anyEv(id):null)||this.evOf(id)||(C.mains||[]).reduce((a,m)=>a||m.beats.find(b=>b.id===id),null);return e?e.t:hasKey(C.cast,id)?C.cast[id].n:this.person(id)?this.person(id).n:null},
 /* a condition in words, for "because of ..." and "needs ..." */
 why(w){
  const c=(Array.isArray(w)?w:[w]).find(x=>x[0]!=='!')||'',N=o=>({t:A('【{x}】','{x}'),a:{x:o.n}}),any={t:A('你们早先的选择','an earlier choice'),a:{}};
  let m=c.match(/^(\w+)(>=|<=)/);if(m){const up=m[2]==='>=',t={attire:up?A('一身体面的行头','looking well-to-do'):A('一身寒酸的行头','looking threadbare'),gold:up?A('鼓鼓的钱袋','heavy purses'):A('空空的钱袋','empty purses'),fame:up?A('响亮的名声','a loud reputation'):A('没人认得你们','being unknown'),bond:up?A('你们之间的交情','how close the two of you are'):A('你们之间的隔阂','the distance between you'),clues:A('对首领的了解','what you know of the villain'),act:A('走过的路','the road behind you'),day:A('走过的路','the road behind you'),level:A('你们的本事','your skill')}[m[1]];return t?{t,a:{}}:any}
  m=c.match(/^(\w+):([\w-]+)(>=|<=)?/);if(!m)return any;const k=m[1],x=m[2];
  if(k==='fac'&&hasKey(C.factions,x))return{t:m[3]==='<='?A('和{f}的过节','bad blood with {f}'):A('和{f}的交情','your standing with {f}'),a:{f:C.factions[x].n}};
  if((k==='rep'||k==='rel')&&m[3]){const n=k==='rep'?[x]:x.split('-');if(n.every(b=>hasKey(C.biomes,b)))return k==='rep'?{t:A('你们在{b}的名声','how you stand with {b}'),a:{b:C.biomes[x].n}}:{t:A('{a}和{b}的关系','how {a} and {b} get on'),a:{a:C.biomes[n[0]].n,b:C.biomes[n[1]].n}}}
  const T={cls:C.classes,bg:C.bgs,race:C.races,path:C.paths,relic:C.relics,cond:C.conds,realm:C.biomes,met:C.cast,done:C.cast,hostile:C.cast}[k];if(T&&hasKey(T,x))return N(T[x]);
  if(k==='law'){const l=C.laws.find(l=>l.id===x);return l?N(l):any}
  const e=this.titleOf(k==='flag'?this.setBy[x]:x);return e?{t:A('“{x}”那件事','what happened at “{x}”'),a:{x:e}}:any},
 /* stories that may come now. What follows from your own choices weighs most */
 stories(){return [...C.chains,...C.events,...(this.world?C.affairs||[]:[]).filter(e=>!e.realms||e.realms.includes(this.here))].filter(e=>!this.used[e.id]&&!(this.hurry&&hasKey(C.biomes,e.at)&&e.at!==this.here)&&this.ready(e)&&!(this.map&&this.map.nodes.some(n=>n.ref===e.id&&!n.done)))},
 pickStory(){let l=this.stories();if(!l.length){C.events.forEach(e=>{if(!e.when)delete this.used[e.id]});l=this.stories()}if(!l.length)l=C.events;
  const o={};l.forEach((e,i)=>{o[i]=this.deedConds(e).length?OPEN.consequence:e.when||e.realms?OPEN.special:OPEN.plain});return l[+this.wpick(o)]},
 /* remember what each of you did in a story, and how it went */
 mark(e,w,ok){const t=this.took[e.id]=this.took[e.id]||{};t[w]=1;if(ok!==undefined&&this.result[e.id]!=='won')this.result[e.id]=ok?'won':'lost'},
 /* the page of what you set in motion: open, waiting (something may still come of it), closed, lost */
 get threads(){const L=[],put=(k,id,s,t,a)=>L.push({k,id,s,t,a:a||{}});
  this.jobs.forEach(q=>put('job',q.id,q.done?'closed':q.lost?'lost':'open',C.board.find(j=>j.id===q.id).t,{n:q.n}));
  this.quests.forEach(q=>put('friend',q.npc,q.done?'closed':'open',A('{n}：{d}','{n}: {d}'),{n:C.cast[q.npc].n,d:C.quests[q.id].d}));
  const later=[];[...C.events,...C.chains,...(C.affairs||[])].forEach(e=>{if(!this.used[e.id]&&!this.missed[e.id])later.push(...this.deedConds(e).filter(c=>this.holds(c)))});
  for(const id in this.tale){const d=this.tale[id];put('story',id,later.some(c=>{const x=c.split(':')[1];return c.startsWith('flag:')?this.setBy[x]===id:x.split('.')[0]===id})?'waiting':'closed',d.t,d.a)}
  return L},
 afterwards(max){(C.after||[]).filter(x=>this.hold(x.when)&&(!this.main||this.deedConds(x).length)).map((x,i)=>({x,i,n:this.deedConds(x).length*3+(Array.isArray(x.when)?x.when.length:x.when?1:0)})).sort((a,b)=>b.n-a.n||a.i-b.i).slice(0,max).forEach(y=>this.tagged(y.x,y.x.t,{v:this.vn,a:{P:0},b:{P:1}},'after'))},

 /* ============ 3 scenes ============ */
 /* ex: need (who is there), cls (whose class story), main, late, first (a line before the scene), npc */
 /* one written option for one player, or null while its condition is not met and it is a secret */
 written(e,w,p,dcx,ow){const x=e.o[w],yes=!x[7]||this.hold(x[7],p);if(!yes&&!x[8])return null;const q=this.opt(p,x[0],x[1]+dcx,{t:x[2],a:ow,src:x,w});
  if(x[7]){q.a=Object.assign({why:this.why(x[7])},ow);q.sub=yes?A('因为：{why}','Because of {why}'):A('还差：{why}','Needs {why}');if(yes)q.tag='when';else q.dis=q.lock=true}return q},
 phStory(e,k,ex){
  ex=Object.assign({need:[true,true]},ex);
  const far=this.world&&hasKey(C.biomes,e.at)&&e.at!==this.here?e.at:null;this.away=far;
  const own=ex.cls,mine=own>=0,solo=!(ex.need[0]&&ex.need[1]),re=this.react(e.c),lead=mine?this.P[own]:solo?this.P[ex.need[0]?0:1]:this.pick(this.P),dcx=re.dc+[-2,0,2][this.set.diff]+this.steep()+(ex.late?1:0)-(ex.easier?1:0);
  const opts=[0,1].map(i=>{
   if(!ex.need[i])return[];if(mine&&i!==own)return this.besides(i);const p=this.P[i],ar={me:{P:i},ally:{P:1-i}},ow=mine?{me:{P:own},ally:{P:1-own}}:ar,o=[],more=[];
   e.o.forEach((x,w)=>{const q=this.written(e,w,p,dcx,ow);if(q)o.push(q)});
   if(!ex.main)this.extraWays(e,p,ar,dcx,solo,i===own,more,!this.world||!!(e.won&&e.lost)); // the main story keeps to what was written for it, and your own words
   /* seven at most: the written ones, room to walk away, then what the dice bring */
   const leave=(!ex.main&&k!=='friend')||!o.some(x=>!x.dis);o.push(...this.shuffle(more).slice(0,Math.max(0,7-o.length-(leave?1:0))));
   if(leave)o.push({t:A('绕开，不管这件事','Leave it be'),a:ar,sub:A('没有收获，也不会出事','Nothing gained, nothing lost'),tag:'leave',ic:'path'});
   return o});
  const la={me:{P:lead.i},ally:{P:1-lead.i},v:ex.main?this.v.nm:this.vn},text=[{t:e.x,a:la}],back=this.recall(e);
  if(ex.first)text.unshift({t:ex.first,a:la});
  if(far){text.unshift({t:this.pick(this.DETOUR),a:{realm:C.biomes[far].n},c:'detour'});ex.biome=far}
  if(ex.late)text.unshift({t:A('日子用完了。你们放下别的事，直接去了那里。','The days have run out. You drop everything else and go straight there.'),a:la});
  (e.echo||[]).filter(x=>x.when?this.hold(x.when):this.flags[x.flag]).slice(0,1).forEach(x=>text.push({t:x.t,a:la,c:'echo'}));
  if(back)text.unshift({...back,c:'recall'});
  this.set_(k,Object.assign({title:e.t,art:e.a,text,side:(!ex.res&&!ex.cls&&k==='story'&&this.bystander())||this.aside(re),opts,own:ex.need.slice(),fate:true,ev:e,dcx},ex));this.away=null;
  if(this.world&&k==='story'&&!ex.res&&!this.closing)this.withTalk(mine?[this.mate&&this.mate.id]:[...(ex.main?this.toAsk().map(p=>p.id):[]),this.phase.side&&this.phase.side.id||this.beside(e)])},
 /* in a scene that belongs to your friend: stand by them, think of something yourself, or keep out of it */
 besides(i){const a={me:{P:i},ally:{P:1-i}};return[{t:A('支持{ally}，让{ally}放手去做','Back {ally} up, and let them do it their way'),a,sub:A('{ally}可以掷两次，取好的','{ally} rolls twice and keeps the better'),tag:'back',ic:'friend'},{t:A('不说话，这是{ally}自己的事','Say nothing. This one is for {ally} to settle'),a,sub:A('在旁边等着','Wait nearby'),tag:'leave',ic:'path'}]},
 /* the way of your class, of your past, a keepsake, a trick on your friend */
 extraWays(e,p,ar,dcx,solo,owner,more,told){ // told: the scene can say in its own words how it came out. Otherwise nobody would know what a way of your own has led to
  /* a way that has been told once is not offered again */
  const nu=t=>!this.spoken['t:'+t[1]],c0=C.classes[p.h.cls],S0=C.classStory&&C.classStory[p.h.cls],ls=(S0&&S0.lines&&S0.lines.length?S0.lines:[]).concat(c0).filter(x=>x.ok&&nu(x.ok));
  if(told&&!owner&&ls.length&&this.ch(70)){const c=c0,l=this.pick(ls),s=typeof l.s==='string'?l.s:c.main;more.push({t:l.t,a:ar,...this.opt(p,s,12+dcx),tag:'cls',src:[s,12,l.t,l.ok,this.pick(['g+18','w+2','p+1 m+1','m+3','f+1','l']),l.no,this.pick(['h-6','h-3 m-2','m-2','g-8'])]})}
  const g=C.bgs[p.h.bg],b=g.opt;if(told&&b&&nu(b.ok)&&this.ch(65)){const s=b.s||Object.keys(g.s)[0]||'luk';more.push({t:b.t,a:ar,...this.opt(p,s,11+dcx),tag:'bg',src:[s,11,b.t,b.ok,this.pick(['g+15','m+2 r+1','p+1','w+1 h+8','b+1 m+1','N']),b.no,this.pick(['h-5','m-2','g-6','h-2 m-1'])]})}
  const kinds={noble:['badge','gem'],spirit:['bone','light','dark'],sage:['paper','time'],kid:['food','music','key'],merch:['gem','time'],rogue:['key','dark','food'],folk:['food','light','music'],beast:['food','music','gem']}[e.c]||[],r=p.relics.find(r=>kinds.includes(C.relics[r.id].k));
  if(told&&r&&this.ch(75)){const n=C.relics[r.id].n;r.age=9;more.push({t:A('拿出【{r}】试试','Bring out {r}'),a:{...ar,r:n},...this.opt(p,'luk',5),tag:'relic',src:['luk',5,null,this.once(this.BRING,1),this.pick(['l m+2','Q','L','f+2 w+1','N g+25']),A('{r}今天不太想帮忙。','{r} isn’t in a helpful mood today.'),'m-1'],xa:{r:n}})}
  if(this.mode!=='coop'&&!solo&&this.ch(70)){const s=this.pick(C.sab);more.push({t:s.t,a:ar,...this.opt(p,s.s,s.dc+this.steep()),tag:'sab',src:[s.s,s.dc,s.t,s.ok,s.f,s.no,s.n]})}},
 /* checks get harder as you grow, about as fast as you do */
 steep(){return Math.min(9,F(this.lvl/9))},
 throwFor(i,c,ph,adv){const p=this.P[i];if(c[i].f)this.spend(p);if(c[i].i===99){const w=this.ownDc(p,c[i],ph);return this.cast_(p,w.s,w.dc,c[i].f||adv)}const o=ph.opts[i][c[i].i];return this.cast_(p,o.s,o.dc,c[i].f||adv)},
 do_story(c,ph){
  const e=ph.ev;this.away=ph.biome||null;this.open('story',e.t,e.a);this.cur=e.id;this.curE=e;this.curMain=!!ph.main;this.calm=!!ph.main||ph.cls>=0;this.sure_=!!ph.main||ph.cls>=0||!!ph.res;this.toldOut=0;if(ph.main)this.rep.main=1;if(ph.past)this.rep.past=1;if(ph.biome)this.rep.detour=1;
  const at=i=>!c[i]?{}:c[i].i===99?{tag:'own'}:ph.opts[i][c[i].i];if(ph.cls>=0)this.sceneOf(c,ph,at);else this.sceneBoth(c,ph,at);if(ph.main)this.mainPlayed(ph,this.result[e.id]==='won');if(ph.res)this.afterScene(ph.res);this.passing(ph.side);this.cur=null;this.curMain=this.calm=this.sure_=false;this.away=null;this.exp(ph.main?6:4)},
 remember(e,who,ok,ws){const own=ok?e.won:e.lost;if(own&&who.length){this.tale[e.id]={t:own,a:{me:who.length>1?{P:2}:{P:who[0]}}};return}if(e.res){if(ok&&who.length)this.tale[e.id]={t:this.goodTurn(e.id),a:{w:who.length>1?{P:2}:{P:who[0]}}};return}const tx=this.rumour(e,ok,ws||[]);if(tx&&who.length)this.tale[e.id]={t:tx,a:{w:who.length>1?{P:2}:{P:who[0]}}}},
 sceneBoth(c,ph,at){
  const e=ph.ev,on=[0,1].filter(i=>c[i]),two=on.length>1,same=two&&at(0).w>=0&&at(0).w===at(1).w,away=i=>at(i).tag==='leave';
  if(two&&at(0).w>=0&&at(1).w>=0)this.dm(same?'same':'split');if(same){this.quest('meld');if(this.mode!=='versus')this.fx(this.P[0],'r+1')}
  if(on.every(away)){this.mark(e,'leave');this.note(e,on.length>1?2:on[0],'leave');this.say(this.once([A('你们绕了过去。身后的事自己慢慢了结了。','You walk around it. Behind you, the matter slowly settles itself.'),A('不是每件事都等着你们来管。脚步轻了一点。','Not everything is waiting for you to fix it. Your steps feel a little lighter.'),A('你们对看一眼，都没停。走出很远，才有人说：“其实……”没说完。','You look at each other, and neither of you stops. A long way on somebody says, “Actually...” and doesn’t finish.')],1));return}
  if(same&&this.mode!=='versus'){ // both try the same thing: help each other
   const rs=[0,1].map(i=>this.throwFor(i,c,ph));rs.forEach(r=>this.show(r));
   const ok=rs[0].ok||rs[1].ok,win=rs[0].ok&&(!rs[1].ok||rs[0].d>=rs[1].d)?0:rs[1].ok?1:rs[0].d>=rs[1].d?0:1;this.mark(e,at(0).w,ok);this.note(e,2,at(0).w,ok);this.remember(e,on,ok,[at(0).w]);
   this.res(e,this.P[win],at(0).src,ok,rs[win].nat,{P:2});if(rs[0].ok&&rs[1].ok){this.from(A('{me}也出了力，分到了一份：','{me} did just as well, and gets a share:'),{me:{P:1-win}});this.fx(this.P[1-win],this.pick(['g+10','m+2','w+1','h+8']))}}
  else{ // throw first, then tell it: what happens to one must not change the other's odds
   const rs=[0,1].map(i=>c[i]&&!away(i)?this.throwFor(i,c,ph):null),did=on.filter(i=>rs[i]),good=did.filter(i=>rs[i].ok);this.remember(e,good.length?good:did,good.length>0,(good.length?good:did).map(i=>at(i).w));
   on.filter(away).forEach(i=>{this.mark(e,'leave');this.note(e,i,'leave');this.say(this.once([A('{me}摆摆手，站到一边去了。','{me} waves it off and stands aside.'),A('{me}说这回不掺和，找了块石头坐下。','{me} would rather stay out of it this time, and finds a rock to sit on.'),A('{me}没吭声，在旁边看着。','{me} says nothing, and watches from the side.'),A('{me}替大家看包。','{me} minds the bags.')],1),{me:{P:i}})});
   const sab=did.filter(i=>at(i).tag==='sab'),work=did.filter(i=>at(i).tag!=='sab');sab.forEach(i=>this.tellAll(e,i,c,at(i),rs[i]));this.oneWay(e,c,at,rs,work)}
  this.maybeWild(this.P[two?this.int(0,1):on[0]])},
 /* one scene, one solution. Both ways work: the better throw is told, the other one helped. One works: first the try that failed, in short. Neither: one failure is enough */
 oneWay(e,c,at,rs,l,args,own){const full=i=>this.tellAll(e,i,c,at(i),rs[i],at(i).w>=0?args:null),m=i=>rs[i].line.d2===null||rs[i].line.d2===undefined?rs[i].line.d+rs[i].line.m-rs[i].line.dc:rs[i].d+rs[i].line.m-rs[i].line.dc;if(l.length<2)return l.forEach(full);
  let[a,b]=this.ch(50)||own>=0?l:[l[1],l[0]];const said=i=>c[i].i===99&&c[i].j?1:0; // what a live host wrote is always told
  if(rs[a].ok===rs[b].ok){if(!(own>=0)&&(said(a)!==said(b)?said(b):rs[a].ok&&m(b)>m(a)))[a,b]=[b,a];full(a);return this.tellShort(e,b,c,at(b),rs[b],rs[a].ok?1:2,args)}
  if(rs[a].ok)[a,b]=[b,a];this.tellShort(e,a,c,at(a),rs[a],0,args);full(b)},
 tellAll(e,i,c,o,r,args){const p=this.P[i];this.mark(e,o.w>=0?o.w:o.tag,r.ok);this.note(e,i,o.w>=0?o.w:o.tag,r.ok,c[i].x);if(o.tag==='own')return this.ownWay(p,c[i],r);this.show(r);this.res(e,p,o.src,r.ok,r.nat,null,o,args)},
 /* how: 0 tried first and failed, 1 helped, 2 failed as well */
 tellShort(e,i,c,o,r,how,args){const p=this.P[i],own=o.tag==='own',me=args||{me:{P:i},ally:{P:1-i}},x=own?{t:A('“{x}”','“{x}”'),a:{x:c[i].x}}:{t:o.t,a:Object.assign({},o.a,me)},end=L=>!own&&/[。！？.!?…”]$/.test(o.t[L])?'':L?'.':'。';this.mark(e,o.w>=0?o.w:o.tag,r.ok);this.note(e,i,o.w>=0?o.w:o.tag,r.ok,c[i].x);if(own){p.n.own++;this.quest('own2')}
  this.show(r);if(how!==1&&own&&c[i].j){this.say(r.ok?c[i].j.ok:c[i].j.no,me,'also');this.rep.lines[this.rep.lines.length-1].p=i;return this.ownFx(p,c[i],r)}
  const T=[['{p}先试了：{x}'+end(0)+'没成。','{p} tries first: {x}'+end(1)+' It doesn’t work.'],['{p}帮了忙：{x}'+end(0),'{p} helped: {x}'+end(1)],['{p}也试了：{x}'+end(0)+'也没成。','{p} tries too: {x}'+end(1)+' That fails as well.']][how],h=how===1&&this.curMain&&!own&&e.help&&e.help[o.w];if(h)this.say(h,Object.assign({v:this.v.nm},me),'also');else this.say(T,{p:{P:i},x},'also'); // a main scene says in its own words what the other one did
  this.rep.lines[this.rep.lines.length-1].p=i;
  if(own)this.ownFx(p,c[i],r);else this.fx(p,o.src[r.ok?4:6])},
 /* a scene that belongs to one of you: the owner's choice leads, the friend backs it, joins it, or pulls another way */
 sceneOf(c,ph,at){
  const e=ph.ev,w=ph.cls,a=1-w,args={me:{P:w},ally:{P:a}},go=i=>!['leave','back'].includes(at(i).tag),back=at(a).tag==='back';this.rep.cls=w;
  const rs=[0,1].map(i=>go(i)?this.throwFor(i,c,ph,i===w&&back):null);
  if(back){this.say(this.once([A('{ally}什么也没说，只是站到了{me}身边。','{ally} says nothing, and simply steps up beside {me}.'),A('{ally}往{me}旁边挪了一步：“你来，我看着。”','{ally} moves a step closer to {me}. “Go on. I’m right here.”'),A('{ally}把包放下，卷起袖子，等{me}开口。','{ally} puts the pack down, rolls up both sleeves, and waits for {me} to say the word.'),A('“我站你这边。”{ally}说完，才问是什么事。','“I’m with you,” says {ally}, and only then asks what this is about.')],1),args);this.fx(this.P[a],'r+1 m+1')}
  if(!go(w)){this.mark(e,'leave');this.note(e,w,'leave');this.say(this.once([A('{me}看了很久，最后转身走开了。有些门要等以后再开。','{me} looks for a long while, then turns away. Some doors are for later.'),A('{me}说现在不行。没说为什么，也没说什么时候行。','Not now, says {me}, without saying why, or when.')],1),args);if(go(a))this.tellAll(e,a,c,at(a),rs[a])}
  else this.oneWay(e,c,at,rs,go(a)?[w,a]:[w],args,w);
  this.maybeWild(this.P[w])},
 /* one vote each; if you differ, the dice decide. Works for one player alone too */
 vote(c,opts,short){if(!c[0]||!c[1])return(c[0]||c[1]).i;if(c[0].i===c[1].i){this.dm('same');this.fx(this.P[0],'r+1');return c[0].i}
  this.dm('split');let a,b;do{a=this.int(1,20);b=this.int(1,20)}while(a===b);this.rep.lines.push({k:'versus',a,b});const w=a>b?0:1;if(opts)this.decided(w,opts[w][c[w].i],opts[1-w][c[1-w].i],short?A('{me}说“{x}”，{ally}说“{y}”。骰子听{me}的。','{me} says “{x}.” {ally} says “{y}.” The dice side with {me}.'):null,short);else this.log(A('听{me}的。','{me}’s way it is.'),{me:{P:w}});return c[w].i},
 /* the two wanted different things and the dice chose w. x is what will be done, y what the other one had wanted. Nobody's choice disappears without a word */
 decided(w,x,y,first,short){const q=o=>({t:this.inq(o.t).map(s=>s.replace(/[。.]$/,'')),a:o.a}),me={me:{P:w},ally:{P:1-w}};
  this.say(first||A('你们想的不一样，骰子听{me}的：{x}','You want different things, and the dice side with {me}: {x}'),{...me,x:short?q(x):{t:x.t,a:x.a},y:q(y)},'q');if(short)return;
  this.say(this.once(this.YIELD,1),{me:{P:1-w},ally:{P:w},y:q(y)},'also');this.rep.lines[this.rep.lines.length-1].p=1-w},
 YIELD:[A('{me}本来想的是“{y}”，看了看骰子，点了点头。','{me} had “{y}” in mind, looks at the dice, and nods.'),A('{me}想的是“{y}”。没再争，这回先听{ally}的。','{me} would have gone for “{y}” but doesn’t argue, and lets {ally} go first.'),A('“{y}”，{me}把这主意收了起来，留着下回用。','{me} folds up “{y}” and keeps it for another time.'),A('{me}还惦记着“{y}”，可骰子说了算。','{me} is still thinking about “{y}” but the dice have spoken.')],

 /* ============ 4 main story ============ */
 phMain(){const l=this.shuffle(C.mains.filter(m=>this.hold(m.when))).slice(0,3);
  this.set_('main',{title:A('这一次，讲哪个故事？','Which story is it this time?'),art:'star',big:1,mains:l.map(m=>m.id),text:[{t:A('主持人把几本书推到桌子中间，封面朝上。你们各选一本；意见不合，由骰子裁定。','The host pushes a few books to the middle of the table, face up. Each of you picks one. If you differ, the dice decide.')}],
   opts:[0,1].map(()=>l.map(m=>({t:m.title,sub:m.hook,tagline:m.kind,main:m.id,ic:'star'})))})},
 do_main(c,ph){this.open('main',A('翻开书','The Book Opens'),'star');this.setMain(ph.mains[this.vote(c,ph.opts)])},
 setMain(id){const m=C.mains.find(x=>x.id===id),v=m.villain,o=this.v,e=m.ends||{};this.main=id;
  const at=this.mainAt(0);if(at&&this.biomes[0]!==at){const j=this.biomes.indexOf(at);if(j>0)this.biomes[j]=this.biomes[0];this.biomes[0]=at}
  o.n=o.nm=v.name;o.t=v.trueName||o.t;['why','from','lie'].forEach(k=>{if(v[k])o[k]=v[k]});if(hasKey(C.elem,v.weak))o.weak=v.weak;
  this.ENDS=Object.assign({},this.ENDS);for(const k in e)if(this.ENDS[k]&&e[k])this.ENDS[k]=[e[k].title||this.ENDS[k][0],e[k].text||this.ENDS[k][1]];
  this.say(m.title,{},'big');(m.open?typeof m.open[0]==='string'?[m.open]:m.open:[]).forEach(t=>this.say(t,{v:o.nm}));this.say(m.brief||m.hook,{v:o.nm},'recap');if(!m.brief)this.say(A('这件事背后的人：{v}。','Behind all this: {v}.'),{v:o.nm},'recap');if(this.goal())this.say(A('你们要做的：{g}','What you are after: {g}'),{g:this.goal()},'goal');this.stakes();this.herald()},
 mainOf(){return this.main&&C.mains.find(m=>m.id===this.main)},
 /* the nation where an act of the main story happens, or null */
 mainAt(a){const m=this.mainOf(),x=m&&(m.beats&&m.beats[a]&&m.beats[a].at||m.leads&&m.leads[a]&&m.leads[a].at);return hasKey(C.biomes,x)?x:null},
 beat(){const m=this.mainOf();return m&&m.beats&&m.beats[this.act]},
 /* friends of the main story and people whose task you finished come to the last fight */
 oldPeople(H,hit,v){const m=this.mainOf();
  (m&&m.allies||[]).filter(x=>x.when?this.hold(x.when):this.flags[x.flag]).slice(0,3).forEach(x=>{const h=x.help||'hit';
   H(x.text,{v:this.vn},h==='hit'?hit(6):h==='weak'?()=>{v.st.wk=3}:()=>this.P.forEach(p=>{if(h==='shield')p.st.sh=(p.st.sh||0)+this.z(8);if(h==='heal'&&p.hp>0)p.hp=Math.min(p.max,p.hp+R(p.max*.2));if(h==='up')p.st.up=3}),{from:this.fromOf(x.when?x:{when:'flag:'+x.flag})})});
  if(this.world)this.shuffle(Object.keys(this.cast).filter(k=>this.cast[k].s===3)).slice(0,3).forEach(k=>{const n=C.cast[k];H(n.stand||A('人群里有一张熟悉的脸：{n}也来了。','A face you know in the crowd: {n} has come too.'),{n:n.n,v:this.vn},()=>this.P.forEach(p=>{p.st.sh=(p.st.sh||0)+this.z(3)}),{from:n.n})})}
});

mix(Game.prototype,{
 /* ============ 5 the map of a realm, and the days ============
    place: {id, k kind, ref what is there, t name, x, y, open on the map, fog unclear what it is, done, isNew, risk unsafe road, mark, due last day} */
 /* the first free spot with room around it, so that places stay easy to tap */
 spot(){const m=this.map.nodes,j=m.length-1,used=m.filter(n=>!n.done||this.held(n));let best=null,far=-1;for(let t=0;t<66;t++){const[a,b]=RING[(j*4+44+t*3)%11],r=[.62,1,.8,.5,.92,.72][(j+3+F(t/11))%6],x=clamp(R(50+37*r*a)+this.int(-1,1),12,88),y=clamp(R(50+41*r*b)+this.int(-1,1),8,92),d=used.reduce((z,n)=>Math.min(z,this.gap(n,{x,y})),1e9);if(d>=1.25)return{x,y};if(d>far){far=d;best={x,y}}}
  if(far<1.05)for(let x=12;x<=88;x+=4)for(let y=8;y<=92;y+=4){const d=used.reduce((z,n)=>Math.min(z,this.gap(n,{x,y})),1e9);if(d>far){far=d;best={x,y}}} // crowded: look everywhere
  return best},
 /* 1 or more: far enough apart to tap (15 across or 10 down, of 100) */
 gap(a,b){const x=(a.x-b.x)/15,y=(a.y-b.y)/10;return x*x+y*y},
 add(k,o){const m=this.map.nodes,n=Object.assign({id:m.length,k,ref:null,t:null,lv:this.placeLevel(k),open:false,fog:false,done:false,isNew:false,risk:false,mark:null,due:0},o&&o.x!==undefined?{}:this.spot(),o);m.push(n);if(this.spare.length&&this.map.set)this.peopleAt(n);return n},
 /* a town of this nation: one you have not seen, or else the one you left longest ago */
 newTown(b){const all=C.towns||[],h=all.filter(t=>t.realm===b),l=h.length?h:all.filter(t=>t.realm==='any'),z=l.filter(t=>!this.towns.includes(t.n[1]));return z.length?this.pick(z):l.slice().sort((x,y)=>this.towns.lastIndexOf(x.n[1])-this.towns.lastIndexOf(y.n[1]))[0]||null},
 makeMap(){
  const L=this.set.len,b=this.biomes[this.act],all=C.towns||[],here=all.filter(t=>t.realm===b),any=all.filter(t=>t.realm==='any');
  this.town=this.nextTown||(here.length||any.length?this.newTown(b):null)||{n:A('路边的镇子','A Roadside Town'),line:A('一条街，两排屋子，三只互相不认识的狗。','One street, two rows of houses, and three dogs who have never been introduced.')};
  this.nextTown=null;this.towns.push(this.town.n[1]);this.map={nodes:[],at:0};this.left=this.days=this.main&&!this.epic&&this.act===2?OPEN.last[L]+Math.min(0,this.bonus||0):OPEN.days[L]+(this.bonus||0);this.bonus=0;this.moves=0;if(!this.leg)this.clsDone=0;this.endNow=false;this.townNew=true;this.asides={};this.fresh=0;
  this.add('town',{t:this.town.n,x:50,y:50,open:true});
  const beat=this.beat(),lead=beat&&this.lead();if(!this.leg){this.mainDone=!beat;this.leadDone=!lead;this.leadWon=false}this.openBeat();
  const due=()=>this.day+this.int(3,Math.max(4,this.days)),risk=()=>this.ch(this.atWar(b)?62:45);
  for(let i=0;i<OPEN.sides[L];i++)this.story(this.pickStory(),{open:i<2,fog:i>=2,due:due(),risk:risk()});
  this.shuffle(this.waits()).slice(0,OPEN.folk[L]).forEach((k,i)=>this.add('friend',{ref:k,open:i<1||(L===2&&i<2),mark:'friend',due:due(),risk:risk()}));
  for(const[k,o]of[['danger',{open:true}],['camp',{open:true}],['shrine',{risk:risk()}],['shop',{risk:risk()}]])this.add(k,{t:this.placeName(k),...o});
  this.add('danger',{t:this.placeName('danger'),mad:true,lv:this.placeLevel('mad'),open:this.ch(50)});
  this.shuffle(['gamble','contest','meld','chest']).slice(0,OPEN.curio[L]).forEach(c=>this.add('curio',{ref:c,t:this.placeName(c),fog:true,risk:risk()}));
  this.jobs.forEach(q=>this.lair(q));this.placeFolk();this.map.set=true;this.arriveNation();this.leadFirst();this.q.push(()=>this.phTown([0,1]))},
 /* places have levels of their own. If you come back later you may have outgrown them */
 placeLevel(k){const L=this.lvl;return clamp(k==='danger'?L+2+this.int(R(L*.12),R(L*.3)):k==='mad'?L+6+R(L*.7):L+this.int(-1,1),1,120)},
 /* 0 far below you, 1 about even, 2 dangerous, 3 madness */
 danger(lv){const q=might(lv)/might(this.lvl);return q<.62?0:q<1.13?1:q<1.5?2:3},
 story(e,o){return this.add('story',Object.assign({ref:e.id,t:e.t,mark:this.deedConds(e).length?'rumour':'side'},o))},
 sceneNode(v){if(!this.map||this.left<=0||this.map.nodes.filter(n=>n.scene&&!n.done).length>1)return false;const by=v.by&&this.person(v.by)?this.person(v.by).n:null;this.story(v,{scene:v,open:true,isNew:true,mark:'side',asked:1,due:this.day+3});
  this.later.unshift(()=>this.say(by?A('{n}托人捎话来，请你们过去看看。地图上多了一处：{e}。','{n} sends word, and would like you to come and see. New on the map: {e}.'):A('有人捎话来，请你们过去看看。地图上多了一处：{e}。','Somebody sends word, and would like you to come and see. New on the map: {e}.'),{n:by,e:v.t},'q'));return true},
 /* a name for a place: the nation's own first, then anybody's, never twice in one act */
 placeName(k){const own=(this.nation().places||[]).filter(p=>p.k===k||(k==='lair'&&p.k==='ruin')||(k==='shop'&&p.k==='market')),used=this.map?this.map.nodes.map(n=>n.t&&n.t[1]):[],a=own.filter(p=>!used.includes(p.n[1]));if(a.length)return this.pick(a).n;const l=C.places&&C.places[k]||this.PLACES[k],z=l.filter(p=>!used.includes(p[1]));return this.pick(z.length?z:l)},
 /* what the nation says of a place of its own */
 placeLine(n){const p=n.t&&(this.nation().places||[]).find(p=>p.n[1]===n.t[1]);return p&&p.line},
 /* a job that needs a fight points at a place */
 lair(q){if(!q.done&&!q.lost&&['kill','elite'].includes(q.m))this.add('lair',{ref:q.m,job:q.id,t:this.placeName('lair'),open:true,mark:'side'})},
 far(n){const a=this.map.nodes[this.map.at],x=a.x-n.x,y=a.y-n.y;return x*x+y*y>2000?2:1},
 fights(n){return n.k==='danger'||n.k==='lair'||n.risk},
 /* a place you ran away from is still there, unless something else has taken the spot */
 reopen(n){n.done=false;if(this.map&&this.map.nodes.some(q=>q!==n&&!q.done&&this.gap(q,n)<1)){n.done=true;Object.assign(n,this.spot());n.done=false}},
 stays(n){return n.k==='town'||n.k==='camp'},
 alone(n){return['story','friend','shop','shrine','town'].includes(n.k)},
 /* what one player can tell about a place */
 look(n,i){const clear=!n.fog||this.stat(this.P[i],'per')>=6,c=n.k==='friend'&&this.cast[n.ref];
  return{clear,t:!clear?this.UNK[(n.id+this.act)%this.UNK.length]:n.k==='friend'?C.cast[n.ref][c&&c.s?'n':'q']:n.t,ic:!clear?'unk':n.k==='curio'?n.ref:n.k==='lair'?n.ref==='elite'?'elite':'battle':{camp:'rest',shrine:'temple',danger:'elite',main:'star'}[n.k]||n.k}},
 mapView(i){const m=this.map;return m&&{at:m.at,day:this.days-this.left+1,days:this.days,left:this.left,nodes:m.nodes.filter(n=>n.open).map(n=>{const v=this.look(n,i||0);return{id:n.id,x:n.x,y:n.y,t:v.t,ic:v.ic,mark:v.clear?n.mark:null,done:n.done,new:n.isNew,risk:n.risk,lv:v.clear&&this.fights(n)?n.lv:0,danger:v.clear&&this.fights(n)?this.danger(n.lv):null,days:n.id===m.at?1:this.far(n)}})}},
 phMap(){
  if(this.left<=0||this.endNow||this.closing)return this.wrapUp();this.keep();
  const m=this.map,rank=n=>n.asked?.5:this.stays(n)?1:n.mark?{main:0,rumour:1,friend:2,side:3}[n.mark]:4;
  const l=m.nodes.filter(n=>n.open&&!n.done&&(n.id!==m.at||this.stays(n))).sort((a,b)=>rank(a)-rank(b)||a.id-b.id).slice(0,this.epic||this.mainDone?5:6),solo=l.filter(n=>this.alone(n)&&n.id!==m.at&&this.far(n)===1);
  const opts=[0,1].map(i=>{const o=l.map(n=>this.placeOpt(n,i));
   if(solo.length>1)o.push({t:A('分头行动一天','Go separate ways for a day'),sub:A('你们俩都选这个才算数。各去一处，晚上再碰头','Only if you both pick it. One place each, and meet again at night'),ic:'path',tag:'split',days:1});
   if(this.epic)o.push({t:A('收拾行李，去下一个国家','Pack up and move on to another nation'),sub:this.act<2&&this.endAct()?A('先过{w}这一关，再往前走','First you will have to get past {w}'):A('剩下的日子（{n} 天）省下来','Save the days left here ({n})'),a:{n:this.left,w:this.warden()?this.warden().n:A('守星者','the Star-Warden')},ic:'path',tag:'end',days:this.left});
   else if(this.mainDone)o.push({t:this.act<2?this.warden()?A('不等了，去见{w}','Enough waiting. Go and face {w}'):A('不等了，去见守星者','Enough waiting. Go and face the Star-Warden'):this.mode==='versus'?A('不等了，去决斗的地方','Enough waiting. Go to the duelling ground'):A('不等了，去见{v}','Enough waiting. Go and face {v}'),sub:A('剩下的日子（{n} 天）用来养精蓄锐','Spend the days left ({n}) resting up'),a:{n:this.left,v:this.vn,w:this.warden()?this.warden().n:''},ic:'star',tag:'end',days:this.left,mark:'main'});
   return o});
  this.set_('map',{title:A('第 {d} 天，一共 {n} 天','Day {d} of {n}'),ta:{d:this.days-this.left+1,n:this.days},art:'map',map:this.mapView(0),solo:solo.map(n=>n.id),opts,
   clock:this.epic?{day:this.day,until:OPEN.clock[this.act],main:!!this.map.nodes.some(n=>n.k==='main'&&!n.done)}:null,
   text:[{t:this.left<=2&&!this.mainDone&&!this.epic?this.once([A('日子不多了。“{m}”那件事，拖不过明天。','Not many days left. “{m}” won’t wait past tomorrow.'),A('能拖的都拖过了。“{m}”那件事，这两天就得去。','You’ve put off everything that can be put off. “{m}” has to be seen to, today or tomorrow.'),A('路上的人都在问：“那件事怎么样了？”该去了。','“How’s it going with that business of yours?” people on the road keep asking. It’s time.')],1):this.once([A('地图摊开，风压着一角。你们各指一处；意见不合，由骰子裁定。','The map lies open, one corner held down by the wind. Each of you points at a place. If you differ, the dice decide.')])||this.amb(this.MAPS,1),a:{m:(this.mainOf()||{}).title||A('那件事','that business')}}]});l.forEach(n=>{n.told_=1});this.withTalk([this.mate&&this.mate.id,...this.toAsk().map(p=>p.id)])},
 placeOpt(n,i){
  const v=this.look(n,i),d=n.id===this.map.at?1:n.k==='main'?Math.min(this.left,this.far(n)):this.far(n),due=v.clear&&n.due?n.due-this.day:99;
  const e=n.k==='story'?n.scene||this.evOf(n.ref):null,who=n.k==='friend'?C.cast[n.ref]:null,g=n.k==='main'?(n.ref==='beat'&&this.lead()&&this.lead().learned)||this.goal():null,fight=v.clear&&this.fights(n);
  const s=!v.clear?A('去了才知道。','You’ll know when you get there.'):n.id===this.map.at?A('在这里再待一天。','Stay here another day.'):g?g:e?this.firstLine(e.x):who?this.firstLine(who.x):this.placeLine(n)?this.firstLine(this.placeLine(n)):this.ABOUT[n.k],more=[];
  if(n.scene){if(n.scene.why)more.push([n.scene.why,{}]);else more.push(n.scene.by&&this.person(n.scene.by)?[A('{n}托你们来的。','{n} asked for you.'),{n:this.person(n.scene.by).n}]:[A('有人点名请你们去。','Somebody asked for you by name.'),{}])}
  if(v.clear&&n.k==='story'&&n.mark==='rumour'){const f=this.fromOf(e);more.push(f?[A('和“{f}”有关。','It has to do with “{f}.”'),{f}]:[A('和你们做过的一件事有关。','It has to do with something you once did.'),{}])}
  if(fight&&(!n.risk||this.danger(n.lv)!==1))more.push([A('对手：{d}。','The foes there: {d}.'),{d:this.DANGER[this.danger(n.lv)]}]);
  if(n.risk)more.push([A('路上不太平。','The road there isn’t safe.'),{}]);if(due<=3)more.push([A('还剩 {n} 天。','Days left: {n}.'),{n:Math.max(1,due)}]);
  /* the first time with a description, later only what is new or what counts */
  if(n.k==='main'&&this.act===2)more.unshift([A('去了就没有回头路，故事会一口气走到头。','There’s no way back from here. The story runs straight on to its end.'),{}]);else if(n.told_&&n.k==='main')more.unshift([A('主线就在这里。','The main story waits here.'),{}]);const sa=n.told_?{}:{s:{t:s,a:{me:{P:0},ally:{P:1},v:g?this.v.nm:this.vn}}};let sub=n.told_?A('',''):A('{s}','{s}');more.forEach(([t,a],k)=>{sa['x'+k]={t,a};sub=[sub[0]+'{x'+k+'}',sub[1]+(sub[1]?' ':'')+'{x'+k+'}']});if(!sub[0])sub=null;
  const o={t:v.t,lv:fight?n.lv:0,danger:fight?this.danger(n.lv):null,sub,a:sa,ic:v.ic,days:d,mark:v.clear?n.mark:null,new:n.isNew,risk:n.risk,to:n.id,dis:d>this.left};if(due<=3)o.due=Math.max(1,due);
  if(fight&&o.danger>=2&&!n.risk)o.sure={t:this.set.diff===2&&this.act>0?A('那里的对手{d}。输了，故事可能就在那里结束。真的要去吗？','The foes there are {d}. If you lose, the story may end there. Go anyway?'):A('那里的对手{d}。输了会丢掉一天和一些金币。真的要去吗？','The foes there are {d}. If you lose, it costs you a day and some of your gold. Go anyway?'),a:{d:this.DANGER[o.danger]}};return o},
 phApart(ids){this.set_('map',{title:A('各去各的','Separate Ways'),art:'map',apart:1,map:this.mapView(0),text:[{t:A('你们各挑一个地方，只去一天。','Each of you picks a place, for one day only.')}],opts:[0,1].map(i=>ids.map(id=>{const n=this.map.nodes[id],v=this.look(n,i);return{t:v.t,ic:v.ic,days:1,mark:v.clear?n.mark:null,to:id}}))})},
 do_map(c,ph){
  this.open('mini',A('上路','Onward'),'path');const at=i=>ph.opts[i][c[i].i];
  if(ph.apart){const a=at(0).to,b=at(1).to;this.travel(1,[a,b]);
   if(a===b){this.dm('same');this.log(A('说好分头走，结果在同一个地方撞见了。','You set off separately and run into each other at the same place.'));this.arrive(a,[0,1])}
   else{this.dm('split');this.arrive(a,[0]);this.arrive(b,[1]);this.q.push(()=>{this.map.at=0;this.open('mini',A('碰头','Together Again'),'fire');this.say(A('天黑时你们在说好的地方碰头，抢着讲自己这一天。','At nightfall you meet where you said you would, both talking at once.'));this.fx(this.P[0],'r+1')})}
   return this.rhythm()}
  if(at(0).tag==='split'&&at(1).tag==='split'){this.dm('same');this.log(A('你们约好晚上碰头，各走各的。','You agree to meet at night, and go your own ways.'));this.q.unshift(()=>this.phApart(ph.solo));return}
  let o;if(at(0).tag==='split'||at(1).tag==='split'){const i=at(0).tag==='split'?1:0;this.log(A('{me}不想分开走。那就一起。','{me} would rather not split up. Together, then.'),{me:{P:i}});o=at(i)}else o=ph.opts[0][this.vote(c,ph.opts,1)];
  if(o.tag==='end'&&this.epic){this.left=0;this.endNow=true;return}
  if(o.tag==='end'){const n=this.left;this.left=0;this.endNow=true;this.say(A('你们把剩下的日子（{n} 天）用来休息，把每件东西都磨亮了一遍。','You spend the days left ({n}) resting, and polish everything you own.'),{n});this.P.forEach(p=>this.heal(p,R(p.max*Math.min(.5,.12*n))));return}
  this.travel(o.days,[o.to]);this.arrive(o.to,[0,1]);this.rhythm()},
 LONG:[A('路远，走了整整两天。','It’s a long way, and takes two whole days.'),A('这一趟走了两天。头天夜里，你们睡在路边。','Two days go on this one. You spend the night between them at the side of the road.'),A('地图上看着不远，走起来是两天。','It didn’t look far on the map. It takes two days.')],
 travel(n,to){this.going=to;this.node++;this.count++;this.moves++;this.fresh=0;this.map.nodes.forEach(x=>{x.isNew=false});if(n>1)this.say(this.amb(this.LONG,1));if(this.later.length)this.later.shift()();this.pastLine();this.day+=n;this.left-=n;this.wear();this.lawOfLand();this.mateRoad();this.news();this.oldTale();
  const shut=this.map.nodes.filter(x=>!x.open&&!x.done&&(x.k!=='story'||this.fresh<PLOT.fresh));if(shut.length&&this.ch(70)){const x=this.pick(shut);x.open=x.isNew=true;if(x.k==='story')this.fresh++}this.going=[]},
 /* where you stand, or are walking to right now: news must not take it away */
 held(n){return n.id===this.map.at||(this.going||[]).includes(n.id)},
 arrive(id,who){const n=this.map.nodes[id];this.map.at=id;n.fog=false;this.trail.push([this.act,n.k]);this.quest('visit3',1,n.k);this.q.push(()=>this.told());
  if(who.length>1&&n.risk&&this.ch(OPEN.ambush-(this.mateIs('road')?35:0))){n.risk=false;this.q.push(()=>this.battleStart({lv:n.lv}))}else if(who.length>1&&this.ch(FOLK.meet[this.set.len]))this.q.push(()=>{const id=this.passer();if(id){this.spare=this.spare.filter(x=>x!==id);return this.phFolk([[id],[id]],1)}});this.q.push(()=>this.visit(n,who));if(n.folk&&n.folk.length)this.q.push(()=>this.phFolk([0,1].map(i=>who.includes(i)?n.folk:[])))},
 /* what comes along with the days themselves: class stories, a new level */
 rhythm(){const L=this.set.len;if(this.act<OPEN.clsActs[L]&&!this.leg)OPEN.cls[L].forEach((at,j)=>{if(at===this.moves)this.q.push(()=>this.clsNext(j))});const x=this.pastDue();if(x)this.q.push(()=>this.n_past(x));const m=this.meetDue();if(m)this.q.push(()=>this.mets[this.act]?undefined:this.n_meet(m));this.exp(2)},
 clsNext(j){if(this.clsDone>j)return;this.clsDone=j+1;return this.n_class(j?1-this.clsFirst:this.clsFirst)},
 visit(n,who){
  if(n.done)return;const pl=n.k==='town'?null:this.placeLine(n);if(pl&&!n.told){n.told=1;if(this.once([pl])){this.open('mini',n.t,'path');this.say(pl)}}const need=[0,1].map(i=>who.includes(i));if(!this.stays(n))n.done=true;
  switch(n.k){
   case'town':return this.phTown(who);case'camp':this.q.unshift(()=>{this.n_rest();this.withTalk([this.mate&&this.mate.id,...(n.folk||[]).slice(0,2)])});return this.phFire();case'main':this.mainDone=true;return this.act===2?this.lastRoad(0):this.n_beat(0,n.ref);
   case'story':{const e=n.scene||this.evOf(n.ref);this.used[e.id]=1;return this.phStory(e,'story',{need})}
   case'friend':{const s=this.cast[n.ref];return s&&s.s>1?undefined:this.meet(n.ref,who)}
   case'shop':return this.n_shop(who,1);case'danger':return this.battleStart({elite:1,lv:n.lv,node:n,mad:n.mad});case'lair':return this.battleStart(n.ref==='elite'?{elite:1,lv:n.lv,node:n}:{lv:n.lv,node:n});case'curio':return this['n_'+n.ref]()}
  this.open('mini',n.t,'star');this.say(A('{me}在石头前面站了一会儿，说了几句话。风停了一下，像是听见了。','{me} stood a while before the old stone and said a few words. The wind stopped for a moment, as if it had heard.'),{me:who.length>1?{P:2}:{P:who[0]}});
  who.forEach(i=>{const p=this.P[i];this.heal(p,R(p.max*.3));this.fx(p,p.curse?'w+1 c-1':'w+1')});this.from(A('石头前面放着别人留下的一样东西：','Somebody has left a thing in front of the stone:'));this.fx(this.P[this.pick(who)],this.pick(['f+1','Q','N','S:luk+1']))},
 n_beat(late,ref){const lead=ref==='lead',e=lead?this.lead():this.beat();if(e)this.phStory(e,'story',{main:1,lead:lead?1:0,late:late?1:0,easier:!lead&&this.leadWon?1:0})},
 /* the days are gone: what was left undone happens anyway, then the act ends */
 wrapUp(){
  if(this.closing){this.map=null;return this.actEnd()}
  if(this.epic&&!this.endAct())return this.nextLeg();
  if(!this.mainDone){if(!this.leadDone)return this.n_beat(0,'lead');this.mainDone=true;this.map.nodes.forEach(x=>{if(x.k==='main')x.done=true});return this.act===2?this.lastRoad(1):this.n_beat(1)}
  if(this.act<OPEN.clsActs[this.set.len]&&this.clsDone<2)return this.clsNext(this.clsDone);
  {const x=this.pastDue(true);if(x)return this.n_past(x);const m=this.act===1&&this.meetDue(true);if(m)return this.n_meet(m)}
  const l=this.map.nodes.filter(n=>n.k==='story'&&!n.done);if(l.length){if(l.some(n=>n.told_))this.open('news',A('路上的消息','News From the Road'),'path');let told=0;l.forEach(n=>this.lapse(n,n.told_&&told++<2))}
  this.map=null;return this.actEnd()},
 /* ---------- the epic: wander from nation to nation, the main story waits where it waits ---------- */
 get epic(){return this.set.len===3},
 /* does the act of the story end with this stay? When its main scene is over and you have seen two nations in it, or its time is up. The last act ends when you choose, or when the villain is ready */
 endAct(){const due=this.day>=OPEN.clock[this.act];return this.act<2?this.mainDone&&this.leg>0||due:due||this.goFinal},
 nextLeg(){const l=this.map.nodes.filter(n=>n.k==='story'&&!n.done&&n.told_);if(l.length){this.open('news',A('路上的消息','News From the Road'),'path');let told=0;l.forEach(n=>this.lapse(n,told++<2))}
  this.map.nodes.forEach(n=>{if(n.k==='story'&&!n.done)this.lapse(n,false)});this.map=null;this.leg++;this.q.push(()=>this.phRealm());return},
 /* things you leave alone do not wait for ever */
 lapse(n,tell){n.done=true;
  if(n.k==='friend'){if(this.cast[n.ref]&&this.cast[n.ref].s)return;if(tell&&n.told_)this.say(A('{n}等了一阵，后来自己上路了。','{n} waited a while, then took to the road alone.'),{n:C.cast[n.ref].q});return}
  const e=n.scene||this.evOf(n.ref);this.used[e.id]=1;if(!n.told_){if(this.deedConds(e).length)delete this.used[e.id];return}this.missed[e.id]=1;if(!tell)return;
  if(e.late)return this.say(e.late,{v:this.vn});
  this.say(A('“{e}”那边的事，没有等你们。','What was happening at “{e}” did not wait for you.'),{e:this.inq(e.t)})},
 /* once for every journey: what ran out, what the world says, what your own choices send after you */
 news(){
  const m=this.map.nodes,l=m.filter(n=>n.open&&!n.done&&n.due&&n.due<this.day&&!this.held(n)),j=this.jobs.filter(q=>!q.done&&!q.lost&&q.due<this.day),key=x=>'news:'+(x.id||x.t[1]);
  const w=(C.news||[]).filter(x=>!this.used[key(x)]&&this.hold(x.when)).sort((a,b)=>this.deedConds(b).length-this.deedConds(a).length),wf=w.filter(x=>this.away_(x.t)||this.suits(x.t)),tell=wf.length&&this.ch(55)?wf[0]:null;
  const c=m.filter(n=>n.mark==='rumour'&&n.k==='story'&&!n.done).length<2&&this.left>0?this.stories().filter(e=>this.deedConds(e).length):[],e=c.length&&this.fresh<PLOT.fresh&&this.ch(OPEN.word)?this.pick(c):null,far=this.worldTurn(),feast=this.feastToday(),sore=this.sore;this.sore=null;
  if(!l.some(n=>n.told_)&&!j.length&&!tell&&!e&&!far&&!feast&&!sore){l.forEach(n=>this.lapse(n,false));return}this.open('news',A('路上的消息','News From the Road'),'path');
  if(sore)this.say(...(sore.id?[A('{n}逢人就说：“那两个跟{e}打架的，是我捡回来的。还活着，还想再去。”','{n} is telling everyone, “Those two who took on {e}? I’m the one who picked them up. They’re alive. They want another go.”'),{n:this.person(sore.id).n,e:sore.e},'npc']:[A('有人认出了你们：“你们不是输给{e}的那两个吗？”对方请你们喝了碗汤。','Somebody recognises you. “Aren’t you the two who lost to {e}?” They buy you each a bowl of soup.'),{e:sore.e},'npc']));if(feast)feast();if(far)far();l.forEach(n=>this.lapse(n,true));
  j.forEach(q=>{q.lost=1;const b=C.board.find(x=>x.id===q.id);this.rep.lines.push({k:'job',id:q.id,s:2});m.forEach(n=>{if(n.job===q.id)n.done=true});this.say(b.late||A('“{j}”这份活等不到你们，被别人接走了，做得马马虎虎。','Nobody came for “{j},” so someone else took the job, and did it so-so.'),{j:b.t});this.fx(this.P[q.by],'m-1');this.kept(false,this.P[q.by])});
  if(tell){this.used[key(tell)]=1;this.tagged(tell,tell.t,{v:this.vn,a:{P:0},b:{P:1},w:{P:2}},'npc');if(tell.fx)this.fx(this.pick(this.P),tell.fx)}
  if(e){this.fresh++;this.story(e,{open:true,isNew:true,due:this.day+4,risk:this.ch(30)});this.say(A('有人捎来口信，和你们以前做过的事有关。地图上多了一处：{e}。','Somebody brings word. It has to do with something you once did. New on the map: {e}.'),{e:e.t},'q')}},

 /* ============ 6 towns and jobs ============ */
 phTown(who){
  const st=this.townSt=this.steep(),T=this.town,text=[{t:this.townNew&&(!this.main||this.once([T.line]))?T.line:A('{t}还是老样子，只是多了几个认识你们的人。','{t} is much as you left it, except that more people know your faces.'),a:{t:T.n}}];const side=this.townNew?this.aside(this.react('folk')):null;this.townNew=false;
  const opts=this.P.map(p=>[{ic:'tavern',t:A('酒馆','The tavern'),sub:A('听听传闻，认识些人','Hear the talk, meet somebody')},{ic:'shop',t:A('市集','The market'),sub:A('药、装备和来路不明的东西','Potions, gear and things of unknown origin')},
   ...(C.board&&C.board.length?[{ic:'board',t:A('委托板','The notice board'),sub:A('接一份活，两个人一起做','Take a job for the two of you')}]:[]),
   {ic:'temple',t:A('神殿','The temple'),sub:A('治伤，去掉诅咒和怪状态','Mend wounds, lose curses and bad conditions')},{ic:'study',t:A('图书馆','The library'),sub:A('翻一翻没人翻过的书','Open a book nobody opens'),...this.opt(p,'int',10+st)},
   {ic:'arena',t:A('竞技场','The arena'),sub:A('打一场，赢名声和金币','One bout, for fame and gold'),...this.opt(p,C.classes[p.h.cls].main,12+st)},{ic:'tailor',t:A('裁缝铺','The tailor'),sub:A('花钱把一件装备升一级','Pay to raise one piece of gear a step')},{ic:'gate',t:A('城墙','The town wall'),sub:A('看看附近还有什么地方','See what else lies around here')},
   ...(this.nation().ruler&&this.regard(this.here)>=2&&!this.courted?[{ic:'court',t:A('求见{r}','Ask to see {r}'),a:{r:this.nation().ruler.n},sub:A('你们在这里说得上话','Your word counts for something here')}]:[])].map(o=>({...o,at:o.ic})));
  this.set_('town',{title:T.n,art:'town',town:T,text,side,opts,need:[0,1].map(i=>who.includes(i))});this.withTalk([this.mate&&this.mate.id,...this.toAsk().slice(0,1).map(p=>p.id)])},
 talk(k,a){const l=(C.townTalk&&C.townTalk[k]||[]).filter(t=>this.deeds.some(x=>!x.s&&!x.n)||!(t[0]+t[1]).includes('{rumor}')),t0=this.amb(l);if(!t0)return;const ds=this.deeds.filter(x=>!x.s&&!x.n).slice(-8),d=ds.length?this.pick(ds):null;
  this.say(t0,{...a,rumor:d?{t:/“[^”]*\{rumor\}/.test(t0[0])?this.inq(d.r):d.r,a:{w:d.w.length>1?{P:2}:{P:d.w[0]}}}:'',town:this.town.n,v:this.vn},'npc')},
 reveal(n,mark){const l=this.shuffle(this.map.nodes.filter(x=>!x.done&&(!x.open||x.fog))).filter(x=>x.open||x.k!=='story'||++this.fresh<=PLOT.fresh).slice(0,n);l.forEach(x=>{if(!x.open)x.isNew=true;x.open=true;x.fog=false;if(mark&&!x.mark)x.mark=mark});return l.length},
 do_town(c,ph){
  this.open('town',ph.title,'town');const on=[0,1].filter(i=>c[i]),at=i=>ph.opts[i][c[i].i].at,both=on.length>1&&at(0)===at(1),next=[];
  if(both){this.dm('same');this.fx(this.P[0],'r+1');this.quest('meld')}else if(on.length>1)this.dm('split');
  for(const i of both?[0]:on)this['at_'+at(i)](this.P[i],both?[0,1]:[i],{me:both?{P:2}:{P:i},ally:{P:1-i}},both,next);
  this.passing(ph.side);const f=[[],[]];on.forEach(i=>{f[i]=this.townFolk[at(i)]||[]});next.push(()=>this.phFolk(f));this.q.unshift(...next)},
 at_tavern(p,who,me,both,next){this.say(both?A('你们一起挤进酒馆，占了靠墙的那张桌子。','You squeeze into the tavern together and claim the table by the wall.'):this.once([A('{me}推开酒馆的门。','{me} pushes open the tavern door.'),A('{me}在酒馆角落找了张椅子，椅子有三条腿。','{me} finds a chair in the corner of the tavern. It has three legs.'),A('{me}一进酒馆，说话声停了一下，又响起来。','When {me} walks into the tavern the talk stops, and then starts again.')],1),me);this.talk('tavern',me);if(both)this.fx(p,'2h+8');
  if(this.reveal(1,'rumour'))this.log(A('有人在你们的地图上点了一个地方：“别说是我说的。”','Somebody puts a finger on your map. “There. You didn’t hear it from me.”'),{},'good');
  const old=Object.keys(this.cast).filter(k=>[2,3].includes(this.cast[k].s)&&C.cast[k].again);
  if(old.length&&this.ch(35)){const k=this.pick(old);this.say(this.pick(C.cast[k].again),{...me,n:C.cast[k].n},'npc');this.fx(p,this.pick(['h+10','m+1','w+1','g+10']))}
  else if(this.waits().length&&this.ch(75))next.push(()=>this.n_friend(who));else if(this.ch(55)&&this.clueOpen().length){this.from(A('邻桌有人喝多了，说漏了一件和{v}有关的事：','Somebody at the next table has had a few, and lets slip a thing about {v}:'),{v:this.vn});this.learnClue(p)}else{const x=this.pick([['h+12',A('老板娘端来一碗热汤，说不收钱：','The landlady brings hot soup, on the house:')],['g+12',A('掰手腕赢了一桌人：','Arm-wrestling the whole table pays off:')],['N',A('角落里的老人讲了一件旧事：','An old man in the corner tells an old story:')]]);this.from(x[1]);if(x[0]==='N')this.learnLore(1);else this.fx(p,x[0])}},
 at_shop(p,who,me,both,next){next.push(()=>this.n_shop(who))},
 at_board(p,who,me,both,next){next.push(()=>this.phBoard(who))},
 at_temple(p,who,me,both){this.say(both?A('钟声很慢。你们并排坐了一会儿。','The bell is slow. You sit side by side for a while.'):this.once([A('{me}在神殿里坐了一会儿。','{me} sits in the temple for a while.'),A('{me}点了一炷香，看着它烧完。','{me} lights a stick of incense and watches it burn all the way down.'),A('神殿里很凉快。{me}差点睡着，也算休息。','It’s cool in the temple. {me} very nearly falls asleep, which also counts as rest.')],1),me);this.talk('temple',me);
  who.map(i=>this.P[i]).forEach(q=>{this.heal(q,R(q.max*.5));if(q.curse)this.fx(q,'c-'+q.curse);const gone=q.conds.filter(y=>this.ill(y.id));
   if(gone.length){q.conds=q.conds.filter(y=>!gone.includes(y));this.sync(q);gone.forEach(y=>this.log(A('{me}不再是【{c}】了。','{me} is no longer {c}.'),{me:{P:q.i},c:C.conds[y.id].n},'good'))}this.fx(q,both?'w+2':'w+1')})},
 at_study(p,who,me,both){this.talk('library',me);who.map(i=>this.P[i]).forEach(q=>this.study(q,this.roll(q,'int',10+this.townSt,both).ok))},
 at_arena(p,who,me,both,next){this.talk('arena',me);if(both){next.push(()=>this.n_contest());return}const r=this.roll(p,C.classes[p.h.cls].main,12+this.townSt);
  this.say(r.ok?this.once([A('{me}三招之内赢下了本地冠军。看台上有人站了起来。','{me} beats the local champion in three moves. Somebody in the stands gets to their feet.'),A('打了半个时辰。{me}赢在比对方晚一步喘气。','It goes on for half an hour. {me} wins by running out of breath one moment later.'),A('冠军认输的时候在笑，还要{me}教那一手。','The champion is laughing while giving up, and wants {me} to teach that last move.')],1):A('{me}飞出了场外，姿势得到了全场最高分。','{me} leaves the ring by air. The judges award the landing top marks.'),me,r.ok?'ok':'no');if(r.ok)this.from(A('竞技场的老板数出了奖金：','The arena owner counts out the prize:'));this.fx(p,r.ok?'m+3 g+'+(16+6*this.act):this.pick(['h-6 m+1','h-8','m-1 h-3']))},
 at_tailor(p,who,me,both,next){this.talk('tailor',me);next.push(()=>this.n_tailor(who))},
 at_gate(p,who,me,both){const n=this.reveal(both?4:2);this.say(!n?A('城墙上风很大。附近的地方，地图上都有了。','It’s windy on the wall. Everything around here is on the map already.'):both?A('你们爬上城墙，把附近的路一段一段认清楚，在地图上添了好几笔。','You climb the wall, learn the country stretch by stretch, and add a good deal to the map.'):this.once([A('{me}爬上城墙，把附近看了个清楚，在地图上添了几笔。','{me} climbs the wall, takes a good look around, and adds a few lines to the map.'),A('城墙上的老兵给{me}指了几条路，都是自己年轻时走过的。','An old soldier on the wall shows {me} some roads, all of which he walked when he was young.'),A('{me}数着烟囱，把哪儿有人家、哪儿没有，一处处记到了图上。','{me} counts chimneys, and marks on the map where people live and where they don’t.')],1),me,'ok');this.fx(p,both?'2w+1':'w+1')},
 /* a condition the temple would call bad takes at least as much as it gives */
 ill(id){const c=C.conds[id],w={hp:.34,dodge:.25,crit:.25,arm:.5};if(c.bad!==undefined)return !!c.bad;let v=0;for(const k in c.m||{})v+=c.m[k]*(w[k]||1);return v<=0},
 study(p,ok){if(!ok){this.say(this.once([A('{me}看了三页，三页都盖在了脸上。','{me} gets through three pages. All three end up as a blanket.'),A('{me}借错了书，从头到尾讲的是怎么腌黄瓜。学会了。','{me} has taken out the wrong book. It’s about pickling cucumbers, from beginning to end. At least that’s learned.'),A('{me}把同一行读了九遍。第九遍还是不认识。','{me} reads the same line nine times. It’s no friendlier the ninth time.')],1),{me:{P:p.i}});this.fx(p,'h+10');return}
  if(!p.odds){p.odds=true;this.rep.lines.push({k:'odds',p:p.i})}else if(this.wants('lore2')||this.oweLore&&this.ch(60))this.learnLore(1);else if(this.ch(40)&&this.clueOpen().length){this.from(A('书页之间夹着一张纸条，写的是{v}：','Between the pages is a slip of paper about {v}:'),{v:this.vn});this.learnClue(p)}else if(this.ch(50))this.learnLore(1);else this.teachCombo()},
 phBoard(who){const l=this.shuffle(C.board.filter(j=>!this.jobs.some(x=>x.id===j.id)&&this.hold(j.when)&&!this.isMet(j))).slice(0,3);if(!l.length){this.say(A('委托板上只剩下图钉。','Nothing left on the board but pins.'));return}
  this.set_('board',{title:A('委托板','The Notice Board'),art:'board',jobs:l.map(j=>j.id),need:[0,1].map(i=>who.includes(i)),text:[{t:this.once(who.length>1?[A('木板上钉满了纸条。你们可以各接一份，接下的活算两个人的。','The board is covered in slips. You may take one each. Any job taken belongs to you both.'),A('新纸条压着旧纸条。还是老规矩：各接一份，活算两个人的。','New slips over old ones. Same rule as ever: one each, and any job belongs to you both.')]:[A('木板上钉满了纸条。接下的活算你们两个人的。','The board is covered in slips. Whatever you take belongs to you both.'),A('有人正往板上钉新的，钉得很慢，好让你们先看。','Somebody is pinning up new slips, slowly, so that you can read them first.'),A('最上头那张写着：别接底下那张。','The top slip says: Do not take the one underneath.')],1)}],
   opts:[0,1].map(()=>[...l.map(j=>({t:j.t,sub:A('{x} 要做的：{d}。','{x} What to do: {d}.'),a:{n:this.need(j),x:{t:j.x,a:{n:this.need(j)}},d:C.quests[this.kindOf(j)].d},ic:'board',job:j.id})),{t:A('一份也不接','Take none'),ic:'path',tag:'leave'}])})},
 do_board(c,ph){this.open('board',ph.title,'board');const got=[];
  [0,1].forEach(i=>{const id=c[i]&&ph.jobs[c[i].i];if(!id||got.includes(id))return;got.push(id);const j=C.board.find(x=>x.id===id),q={id,m:this.kindOf(j),n:this.need(j),p:0,by:i,due:this.day+OPEN.days[this.set.len]+2};this.jobs.push(q);if(this.map)this.lair(q);
   this.log(A('{me}撕下了一张：{j}。','{me} tears one down: {j}.'),{me:{P:i},j:j.t},'good');this.rep.lines.push({k:'job',id,s:0})});
  if(!got.length)this.say(A('纸条在风里响了一阵。你们没有拿。','The slips flutter in the wind. You leave them there.'));else if(c[0]&&c[1]&&c[0].i===c[1].i){this.dm('same');this.fx(this.P[0],'2g+8')}},
 kindOf(j){const m=j.m||j.measure||j.quest;return Array.isArray(m)?m[0]:m&&typeof m==='object'?m.k:m},
 need(j){const m=j.m||j.measure,k=this.kindOf(j);return j.count||(typeof j.n==='number'&&j.n)||(Array.isArray(m)?m[1]:m&&m.n)||(C.quests[k]&&C.quests[k].count)||Game.COUNT[k]||Game.HAVE[k]||1},
 have(k){const P=this.P;return k==='gear'?P.reduce((a,p)=>a+['w','a','t'].filter(s=>p.gear[s]&&p.gear[s].r>0).length,0):k==='fame'?P[0].fame+P[1].fame:P[0].gold+P[1].gold},
 isMet(j){const k=this.kindOf(j);return hasKey(Game.HAVE,k)&&this.have(k)>=this.need(j)},
 wants(k){return [...this.quests,...this.jobs].some(q=>!q.done&&!q.lost&&(q.m||q.id)===k)},
 checkAll(){for(const k in Game.HAVE)this.quest(k)},
 payJob(){const q=this.pay.shift(),j=C.board.find(x=>x.id===q.id);if(this.map)this.map.nodes.forEach(n=>{if(n.job===q.id)n.done=true});this.open('board',j.t,'board');this.rep.lines.push({k:'job',id:q.id,s:1});if(j.done)this.say(j.done,{me:{P:q.by},ally:{P:1-q.by},a:{P:0},b:{P:1}},'ok');this.fx(this.P[q.by],j.fx||'2g+20 2m+1');this.kept(true,this.P[q.by]);this.exp(5)},
 n_tailor(who){const mult=(1+this.act*.15)*this.priceOf(this.here)*(who.length>1?.8:1),a=who.reduce((x,i)=>x+this.attire(this.P[i]),0)/who.length;this.shut=[0,1].map(i=>!who.includes(i));this.shopN=A('裁缝铺','The Tailor');
  this.stock=this.P.map(p=>['w','a','t'].filter(s=>p.gear[s]&&(p.gear[s].r<3||scale(p.gear[s].lv)<.8*scale(this.lvl))).map(s=>({k:'up',was:p.gear[s],g:this.better(p.gear[s]),pr:R((18+p.gear[s].r*22)*mult)})));
  this.shopT=[{t:this.once([A('裁缝绕着你们转了一圈，手里的针已经穿好了线。“坐下，别动。衣服替你们说的第一句话，由我来改。”','The tailor circles you with a needle already threaded. “Sit. Hold still. Your clothes speak first, so let me fix what they say.”'),A('“又是这件？”裁缝叹了口气，把袖口翻出来看，“行，还有得救。”','“This one again?” The tailor sighs and turns out a cuff. “All right. It can be saved.”'),A('裁缝嘴里咬着三根针，用手指了指凳子，又指了指你们的扣子，摇了摇头。','With three pins between the teeth, the tailor points at the stool, points at your buttons, and shakes a sad head.')],1)},...(a<1?[{t:A('“这件衣服经历了很多事。它想休息了。”','“This coat has been through a great deal. It would like to rest.”'),c:'npc'}]:[])];this.phShop(true)},
 /* one rarity better, and remade for your present level */
 better(g){const r=Math.min(3,g.r+1),fx=g.fx.slice();
  if(fx.length<Math.min(2,r))fx.push(this.pick(C.gearFx.map((_,i)=>i).filter(i=>!fx.includes(i))));return this.gearOf(g.sl,g.b,r,fx,this.lvl)},
 phRealm(){this.here0=this.prev||this.biomes[this.act-1];const all=Object.keys(C.biomes),l=this.epic?all.filter(b=>b!==this.prev):this.shuffle(all.filter(b=>!this.biomes.slice(0,this.act).includes(b))).slice(0,3),bt=this.epic&&this.leg?this.mainDone?null:this.leadDone?this.beat():this.lead()||this.beat():this.lead()||this.beat(),lead=bt&&hasKey(C.biomes,bt.at)?bt.at:null;
  if(lead&&!l.includes(lead)){if(this.epic)l.push(lead);else l[this.int(0,2)]=lead}const others=l.filter(b=>b!==lead),unseen=others.filter(b=>!this.visited.includes(b)),dark=unseen.length?l.indexOf(this.pick(unseen)):-1,old=new Set([...C.chains,...C.events].filter(e=>e.at&&!this.used[e.id]&&this.deedConds(e).length&&this.hold(e.when)&&(!e.need||this.flags[e.need])).map(e=>e.at));
  this.set_('realm',{title:A('往哪里去？','Where to Next?'),art:'map',big:1,realms:l,text:[this.epic?{t:A('世界地图铺满了整张桌子。第 {d} 天。你们各指一处；意见不合，由骰子裁定。','The map of the world covers the whole table. Day {d}. Each of you points at a nation. If you differ, the dice decide.'),a:{d:this.day}}:{t:A('地图摊在桌上，烛光只够照亮三个地方。你们各指一处；意见不合，由骰子裁定。','The map lies open, and the candle lights only three places. Each of you points at one. If you differ, the dice decide.')}],day:this.day,clock:this.epic?OPEN.clock[this.act]:null,
   opts:[0,1].map(()=>l.map((b,i)=>({t:C.biomes[b].n,mark:b===lead?'main':old.has(b)?'rumour':null,a:{s:(C.realm&&C.realm[b]&&C.realm[b].law)||C.biomes[b].l},sub:b===lead?A('主线的踪迹指向这里。{s}','The trail of the main story leads here. {s}'):i===dark?A('还没有人回来告诉我们，那里的法则是什么','Nobody has come back to tell what the law is there'):(C.realm&&C.realm[b]&&C.realm[b].law)||C.biomes[b].l,realm:b,hid:i===dark,ic:'path',rep:this.regard(b),been:this.visited.includes(b),rel:this.between(this.here0,b),price:R(100*this.priceOf(b))})).concat(this.epic&&this.leg&&this.act===2&&this.mainDone?[{t:A('不再绕路，去见{v}','No more roads. Go and face {v}'),a:{v:this.vn},sub:A('整个故事在那里收尾','The whole story ends there'),ic:'star',tag:'end',mark:'main'}]:[]))})},
 do_realm(c,ph){this.open('realm',ph.title,'map');const b=ph.realms[this.vote(c,ph.opts,1)];if(!b){this.goFinal=true;this.say(A('你们把地图卷起来，绑好。接下来的路不用看地图了。','You roll the map up and tie it. The rest of the way needs no map.'),{},'big');this.q.unshift(()=>this.actEnd());return}
  if(this.epic){this.day++;if(this.leg)this.q.push(()=>this.actCard())}this.biomes[this.act]=b;this.say(A('你们把地图折好，朝【{b}】走去。','You fold the map and set out for {b}.'),{b:C.biomes[b].n},'ok')},

 /* ============ 7 people ============ */
 waits(){return this.castPool.concat(Object.keys(C.cast).filter(k=>C.cast[k].when&&this.hold(C.cast[k].when))).filter(k=>{const c=this.cast[k];return !c||c.s===1||(c.s===2&&c.done)})},
 n_friend(who){who=who||[0,1];const l=this.waits();if(!l.length)return who.length>1&&!this.world?this.n_story():undefined;
  const go=l.filter(k=>this.cast[k]),nu=l.filter(k=>!this.cast[k]);
  if(!this.world){const k=go.length&&(!nu.length||this.ch(75))?this.pick(go):this.pick(nu);return this.meet(k,who)}if(l.length<2)return this.meet(l[0],who);
  const x=[...this.shuffle(go).slice(0,2),...this.shuffle(nu)].slice(0,3);
  this.set_('whom',{title:A('想和谁说话？','Whom to Talk To?'),art:'tavern',folk:x,need:[0,1].map(i=>who.includes(i)),text:[{t:this.once([A('这里不止一个有意思的人。先找谁？','There’s more than one interesting person here. Who comes first?'),A('好几个人都抬头看你们。先过去跟谁坐？','Several people look up at you. Whose table first?')],1)}],
   opts:[0,1].map(()=>x.map(k=>({t:this.cast[k]?C.cast[k].n:C.cast[k].q,sub:this.cast[k]?A('认识的人，好像有事相求','Someone you know, with a favour to ask'):A('没见过的人','Nobody you’ve met'),npc:k,ic:'friend'})))})},
 do_whom(c,ph){this.open('mini',ph.title,'tavern');const k=ph.folk[this.vote(c,ph.opts,1)],who=[0,1].filter(i=>c[i]),n=C.cast[k];this.log(A('先找的是：{n}。','First to talk to: {n}.'),{n:this.cast[k]?n.n:n.q});this.q.unshift(()=>this.meet(k,who))},
 get known(){return Object.keys(this.cast).filter(k=>this.cast[k].s).map(k=>({id:k,s:this.cast[k].s,done:!!this.cast[k].done,heard:this.cast[k].s===3}))},

 /* ============ 8 class stories and paths ============ */
 n_class(i){const p=this.P[i],S=C.classStory&&C.classStory[p.h.cls],e=S&&S.scenes&&S.scenes[p.scene];p.scene++;if(!e)return p.scene>=OPEN.clsActs[this.set.len]?this.phPromote([i]):undefined;
  if(p.scene>=OPEN.clsActs[this.set.len])this.q.unshift(()=>this.phPromote([i]));return this.phStory(e,'story',{cls:i,first:p.scene===1?S.call:null})},
 pathsOf(p){if(!C.paths||p.path)return[];const S=C.classStory&&C.classStory[p.h.cls];return (S&&S.paths||Object.keys(C.paths).filter(k=>C.paths[k].cls===p.h.cls)).filter(k=>hasKey(C.paths,k))},
 phPromote(who){const l=this.P.map((p,i)=>who.includes(i)?this.pathsOf(p):[]),on=[0,1].filter(i=>l[i].length);if(!on.length)return;
  this.set_('promote',{title:A('两条路','Two Paths'),art:'level',big:1,need:l.map(x=>x.length>0),text:[{t:this.once([A('走到这一步，{me}有两种活法可以挑。挑了哪种，以后别人就那么叫。','There are two ways for {me} to go on from here. Whichever it is, that’s what people will call it.'),A('{me}面前有一个岔口，这一次的岔口在自己身上。选一条，就是选以后被人怎样记住。','A fork lies before {me}, and this one runs inside. To choose is to choose how to be remembered.')],1),a:{me:on.length>1?{P:2}:{P:on[0]}}}],
   opts:l.map(x=>x.map(k=>{const q=C.paths[k];return{t:q.n,sub:q.d,line:q.line,path:k,skill:hasKey(SK,q.sk)?q.sk:undefined,rank:1,ic:'level'}}))})},
 do_promote(c,ph){this.open('promote',A('选定的路','The Chosen Path'),'level');[0,1].forEach(i=>{if(!c[i])return;const p=this.P[i],k=ph.opts[i][c[i].i].path,q=C.paths[k];p.path=k;this.sync(p);
   this.say(/^The /.test(q.n[1])?A('从今天起，{me}走上了【{n}】这条路。','From today, {me} is {n}.'):A('从今天起，{me}走上了【{n}】这条路。','From today, {me} walks the path of the {n}.'),{me:{P:i},n:q.n},'big');if(q.line)this.say(q.line,{me:{P:i},ally:{P:1-i}},'q');this.gain(p,'path',1,k);
   if(hasKey(SK,q.sk)){const o=p.sk.find(x=>x.id===q.sk);if(o)o.r++;else p.sk.push({id:q.sk,r:1});this.gain(p,'sk',1,q.sk)}})},

 DANGER:[A('远不如你们','far below you'),A('和你们旗鼓相当','about your match'),A('很危险','dangerous'),A('现在去就是疯了','far beyond you, madness to go now')],
 /* level 50: a title out of what you did. Level 70: your own move in a second form */
 legendOf(id){return (C.legends||[]).find(l=>l.id===id)||{m:{}}},
 phLegend(){const l=this.P.map(p=>{const a=(C.legends||[]).filter(x=>this.hold(x.when,p)),own=a.filter(x=>x.when);return this.shuffle(own).slice(0,2).concat(this.shuffle(a.filter(x=>!own.slice(0,2).includes(x)))).filter((x,i,q)=>q.indexOf(x)===i).slice(0,3)});if(!l[0].length)return;
  this.set_('legend',{title:A('人们开始这样叫你们','What They Have Begun to Call You'),art:'level',big:1,need:l.map(x=>x.length>0),text:[{t:A('五十级。酒馆里的人不再问你们是谁，只争论该用哪个名号。','Level fifty. Nobody in the taverns asks who you are any more. They only argue about which name fits.')}],opts:l.map(x=>x.map(q=>({t:q.n,sub:q.d,legend:q.id,ic:'star'})))})},
 do_legend(c,ph){this.open('legend',ph.title,'level');[0,1].forEach(i=>{if(!c[i])return;const p=this.P[i],id=ph.opts[i][c[i].i].legend;p.legend=id;this.sync(p);this.say(A('从此，歌里的{me}叫作【{n}】。','In the songs, {me} is now {n}.'),{me:{P:i},n:this.legendOf(id).n},'big');this.gain(p,'legend',1,id)})},
 secondForm(){const l=this.P.filter(p=>p.path&&hasKey(SK,C.paths[p.path].sk));if(!l.length)return;this.open('promote',A('第二形态','The Second Form'),'level');
  l.forEach(p=>{p.form=true;const id=C.paths[p.path].sk,s=p.sk.find(x=>x.id===id);if(s)s.r+=2;this.say(A('{me}的【{s}】变了，像是它一直在等{me}长大。','{s} changes in the hands of {me}, as if it had only been waiting.'),{me:{P:p.i},s:SK[id].n},'big');this.gain(p,'form',1,id)})},

 BRING:[A('{me}拿出{r}。对方愣住，态度全变了。','{me} brings out {r}. Everything about the room changes.'),A('{me}把{r}放在桌上。没人说话，过了一会儿，事情自己顺了。','{me} puts {r} down where everyone can see it. Nobody speaks. After a while things sort themselves out.'),A('一看见{r}，对方就笑了：“早说呀。”','One look at {r} and they laugh. “You might have said so.”'),A('{me}让他们摸了摸{r}。这一摸，什么都好商量了。','{me} lets them hold {r} for a moment. After that, anything can be arranged.'),A('{r}一拿出来，旁边的人全围上来看，正事倒没人拦了。','Out comes {r}, and everyone crowds round to look, so nobody is left to stand in the way.')],
 DETOUR:[A('一条踪迹把你们引到了别处。你们绕道去了一趟{realm}。','A trail leads you off the road. You take the long way round, by way of {realm}.'),A('有人托你们送一封信，地址在{realm}。你们绕了过去。','Somebody asks you to carry a letter, and the address is in {realm}. You go round that way.'),A('走错了一个路口，等发现时，已经到了{realm}。','One wrong turn, and by the time you notice, you’re in {realm}.'),A('一位赶车人顺路捎了你们一段。他的顺路，是{realm}。','A carter offers a lift, since it’s on his way. His way turns out to go through {realm}.')],
 MAPS:[A('还是那张地图，又多了几道折痕。今天去哪儿？','The same map, with a few more creases in it. Where to today?'),A('早饭吃完了。地图上有块油渍，正好盖住你们想去的地方。','Breakfast is over. There’s a grease spot on the map, right on the place you had in mind.'),A('你们把地图转了半圈，又转了回来。','You turn the map halfway round, and then turn it back.'),A('鞋带系好了，就差决定往哪儿走。','Boots are laced. All that’s missing is a direction.'),A('天气不错，也可能只是看着不错。往哪儿走？','Fine weather, or it looks that way. Where to?'),A('昨晚谁拿地图垫了锅。还能看，就是有点香。','Somebody stood the pot on the map last night. It can still be read. It smells rather good.'),A('两根手指在地图上碰到了一起，又各自挪开。','Two fingers bump into each other on the map, and move apart again.'),A('路口的狗替你们看了看地图，没有意见。','The dog at the crossroads has a look at your map. No objections.')],
 ABOUT:{town:A('床、热汤和闲话。','A bed, hot soup and gossip.'),camp:A('歇脚，养伤，练功。','Rest, heal, train.'),shrine:A('有人说那里很灵。','They say prayers get answered there.'),shop:A('驼铃声，商队就在附近。','Camel bells. A caravan is near.'),danger:A('据说很危险，也据说有好东西。','Said to be dangerous. Also said to be worth it.'),lair:A('委托板上说的地方。','The place from the notice board.'),
  main:A('主线。这件事躲不过去。','The main story. There’s no getting around this one.'),friend:A('有人在那里。','Somebody is there.'),story:A('那边好像出了什么事。','Something seems to be going on over there.'),curio:A('一个说不清是什么的地方。','A place that’s hard to describe.')},
 PLACES:{danger:[A('连乌鸦都绕着飞的谷口','A Pass Even the Crows Avoid'),A('一只很大的脚印的尽头','Where the One Large Footprint Ends'),A('没有人回来过的地窖','The Cellar Nobody Came Back From')],camp:[A('背风的山坳','A Sheltered Hollow'),A('老猎人留下的营地','The Old Hunter’s Camp'),A('三块石头围成的火塘','A Hearth of Three Stones')],
  shrine:[A('路边的小石龛','A Little Stone Shrine'),A('没有名字的神龛','A Shrine With No Name'),A('长满青苔的祭坛','A Mossy Altar')],shop:[A('骆驼背上的街','The Street on Camelback'),A('会走路的市集','The Market That Walks')],lair:[A('委托上画的那个洞','The Cave Drawn on the Slip'),A('有新鲜爪印的林子','The Wood With Fresh Claw Marks')],
  gamble:[A('旷野里的一张赌桌','A Gaming Table in an Empty Field')],contest:[A('路中央的一把椅子','One Chair in the Middle of the Road')],meld:[A('立在空地上的四扇门','Four Doors in a Clearing')],chest:[A('一口自言自语的箱子','A Chest Talking to Itself')]}
});
/* a description for every kind of task, for people whose task the content doesn't describe */
{const D={elite:[A('打倒一个狠角色','Bring Down Something Nasty'),A('打倒一个强敌','Defeat a dangerous foe')],own2:[A('用自己的办法','Do It Your Own Way'),A('用自己编的办法试两次','Try something in your own words, twice')],cond2:[A('带点怪事回来','Bring Back Something Odd'),A('让自己染上两种怪状态','Come down with two odd conditions')],combo2:[A('两种力量碰一碰','Let Two Forces Meet'),A('在战斗里打出两次元素连携','Set off two element combos in battle')],visit3:[A('多走几个地方','See a Few Places'),A('去三种不同的地方看看','Visit three different kinds of places')],gold:[A('钱袋要沉','Heavy Purses'),A('两人合计攒到 130 枚金币','Have 130 gold between the two of you')],
 same2:[A('两次想到一块儿','Think Alike Twice'),A('在同一个场景里选得一样，要两次','Make the same choice in the same scene, twice')],lore2:[A('打听旧事','Ask After Old Things'),A('弄清两件没人提起的旧事','Learn two old things nobody mentions')],extreme:[A('等一个极端的点数','Wait for an Extreme Roll'),A('掷出一次 20，或者一次 1','Roll a natural 20, or a natural 1')],fate2:[A('动用命运','Lean on Fate'),A('花掉两点命运','Spend two points of fate')]};
 for(const k in D)if(!hasKey(C.quests,k)){const n=Game.COUNT[k]||Game.HAVE[k];C.quests[k]={n:D[k][0],d:D[k][1],count:n}}}
