/* Telling the plot clearly: what the story is about, what you are after, what you found out, why something happens now. Loaded after folk.js.
   Say colours used here: recap (the story so far), goal, fact (something learned about the main story), recall (what this has to do with), why (the reason for a fight), side (a passing remark), out (how it ended, in plain words), from (where a gift comes from) */
const PLOT={foes:50,       // chance that a fight on the road is with the villain's people
 fresh:2,                  // most new side stories that may open on one day
 clue:50};                 // chance that a lead that went well also gives a clue

/* what is not put aside for another try: what has been told, the dice, the list of things already said */
const SPINE=new Set(['reports','rep','phase','q','later','saved','kept_','retried','s','set','over','spoken','spokenN','ENDS','guests','sceneIds','meeting']);
const copyOf=(x,m)=>{if(!x||typeof x!=='object')return x;if(m.has(x))return m.get(x);const o=Array.isArray(x)?[]:{};m.set(x,o);for(const k of Object.keys(x))o[k]=copyOf(x[k],m);return o};

mix(Game.prototype,{
 plotStart(){this.oweLore=0;this.towns=[];this.nextTown=null;this.aged=[];this.closing=false;this.lastGuard=false;this.spoken={};this.spokenN=0;this.retried={};this.saved=null;this.kept_=-1;this.bonus=0;this.leg=0;this.visited=[];this.goFinal=false;this.facts=[];this.past={};this.setHow={};this.forkHow={};this.asides={};this.later=[];this.fresh=0;this.final=false;this.leadDone=true;this.leadWon=false},
 /* ============ the main story in a few plain lines ============ */
 lead(){const m=this.mainOf();return m&&m.leads&&m.leads[this.act]||null},
 warden(){const m=this.mainOf();return m&&m.wardens&&m.wardens[this.act]||null},
 /* the scene the main story goes on with */
 nextMain(){return this.leadDone?this.beat():this.lead()},
 goal(){const m=this.mainOf();if(!m||!m.goals)return null;return this.final&&m.goalEnd||m.goals[this.act]||null},
 /* do the heroes know yet who is behind it? Until then the engine's own lines don't name anybody */
 get vKnown(){if(!this.main||this.act>1||this.final||this.over||this.clue.name||Object.keys(this.mets).length)return true;const n=this.v.nm[0].slice(-2);return this.facts.some(f=>f.t&&(f.t[0].includes(n)||f.t[0].includes('{v}')))},
 get vn(){return this.vKnown?this.v.nm:A('幕后那个人','whoever is behind this')},
 clueText(id){const v=this.v,vn=this.vKnown?v.nm:A('幕后那个人','Whoever is behind this'),x={name:v.t,weak:C.elem[v.weak].slice(0,2),why:v.why,from:v.from,lie:v.lie}[id];return{t:id==='name'?A('{v}的真名是{x}','The true name of {v} is {x}'):id==='weak'?A('{v}怕的是{x}','{v} can’t stand {x}'):A('{v}{x}','{v} {x}'),a:{v:vn,x}}},
 get plot(){const m=this.mainOf(),B=C.biomes,known=this.facts.map(f=>f.k==='clue'?Object.assign({k:'clue',id:f.id},this.clueText(f.id)):{k:'learned',t:f.t,a:{v:this.v.nm},act:f.act});if(!m)return null;
  const n=this.map&&!this.mainDone?this.map.nodes.find(x=>x.k==='main'&&!x.done):null,b=this.nextMain(),where=n&&b&&hasKey(B,b.at)?b.at:this.here,w=this.warden();
  return{id:m.id,title:m.title,brief:m.brief||m.hook,goal:this.goal(),act:this.act,known,sofar:(m.sofar||[]).slice(0,this.final?3:this.act),who:(m.who||[]).concat(this.mainFolk().filter(p=>this.seen(p.id,'m')).map(p=>({id:p.id,n:p.n,d:p.about||p.job}))),truth:this.over&&m.truth||null,
   next:this.over?null:!n&&this.epic&&b&&!this.mainDone?{t:b.t,where:B[hasKey(B,b.at)?b.at:this.here].n,realm:hasKey(B,b.at)?b.at:this.here}:n?{t:n.t,where:B[where].n,realm:where,node:n.id}:{t:this.act<2&&!this.final?w?w.n:A('守星者','The Star-Warden'):A('最后一段路','The last stretch'),where:B[this.here].n,realm:this.here}}},
 recap(i){const m=this.mainOf();if(!m)return;const s=m.sofar&&m.sofar[i],g=this.goal();if(!s&&!g)return;this.open('sofar',A('到目前为止','The Story So Far'),'star');if(s)this.say(s,{v:this.v.nm},'recap');if(g)this.say(A('接下来：{g}','Next: {g}'),{g},'goal')},
 fact(t){if(!t||this.facts.some(f=>f.t===t))return;this.facts.push({k:'learned',t,act:this.act});this.say(t,{v:this.v.nm},'fact')},
 /* a main scene has been played: what it means, in one line, and where that leads */
 mainPlayed(ph,ok){const e=ph.ev;this.learnedIds[e.id]=1;this.fact(e.learned);if(ph.lead){this.leadDone=true;this.leadWon=ok;if(ok&&this.ch(PLOT.clue))this.learnClue();this.openBeat()}else if(this.act===2){const m=this.mainOf();if(m&&m.villain.nameAfter)this.v.nm=m.villain.nameAfter; // the twist takes the borrowed name away
  if(m&&m.twist){this.facts.push({k:'learned',t:m.twist,act:2});this.q.unshift(()=>{this.open('twist',A('原来是这样','So That Is How It Was'),'star');this.say(m.twist,{v:this.v.nm},'big');if(ok)this.learnClue()})}else if(ok)this.learnClue()}
  /* people of the story who were in the scene are no strangers any more */
  this.mainFolk().forEach(p=>{if(e.x[0].includes(p.n[0])||e.learned&&e.learned[0].includes(p.n[0])){const f=this.fk(p.id);f.heard=1;f.at=f.at||this.spotName()}})},
 openBeat(){if(!this.map||this.mainDone||!this.leadDone)return;const ref='beat',b=this.beat();if(!b||this.map.nodes.some(n=>n.k==='main'&&n.ref===ref))return;
  /* in the epic the main story waits in its own nation; you have to go there */
  if(this.epic&&hasKey(C.biomes,b.at)&&b.at!==this.here)return;this.add('main',{ref,t:b.t,mark:'main',open:true,isNew:ref==='beat'})},
 /* who the villain was, as far as you found out */
 unmask(){return ['name','from','why','lie'].filter(k=>this.clue[k]).slice(0,3).map(k=>({t:A('{x}。','{x}.'),a:{x:this.clueText(k)},c:'fact'}))},

 /* ============ why this story comes to you ============ */
 anyEv(id){const e=this.evOf(id);if(e)return e;if(/^(origin|bond)_/.test(id)){const o=/^origin_/.test(id)?(C.origins||{})[id.slice(7)]:(C.bonds||[]).find(b=>'bond_'+b.id===id);return o?{id,t:this.titleOf(id),o:o.o.map(x=>[0,0,x.t])}:null}for(const k in C.past||{})if(C.past[k].id===id)return C.past[k];for(const m of C.mains||[]){const b=(m.leads||[]).concat(m.beats||[]).find(b=>b.id===id);if(b)return b}for(const k in C.classStory||{}){const b=(C.classStory[k].scenes||[]).find(b=>b.id===id);if(b)return b}if(hasKey(C.cast,id))return Object.assign({},C.cast[id],{t:C.cast[id].n});const p=this.person(id);return p&&p.scene?{id,t:p.scene.t,o:p.scene.o}:null},
 /* what somebody did in a story: {id, p player or 2 for both, w option or 'own' 'leave' 'cls' ..., ok, x own words} */
 note(e,p,w,ok,x){this.did={id:e.id,p,w,ok,x:x||null};(this.past[e.id]=this.past[e.id]||[]).push(this.did)},
 reminder(d){const e=this.anyEv(d.id);if(!e)return null;const me=d.p===2?{P:2}:{P:d.p},ally={P:d.p===2?1:1-d.p},v=this.vn;
  if(!d.plain&&(d.w==='leave'||d.ok===undefined))return{t:A('还记得“{e}”吗？当时你们绕开了。','Remember “{e}”? You left it be.'),a:{e:this.inq(e.t)}};
  const r=d.ok?A('成了。','It worked.'):A('没成。','It didn’t work.'),o=d.w==='own'?{t:A('“{x}”','“{x}”'),a:{x:d.x}}:e.o&&e.o[d.w]?{t:e.o[d.w][2],a:{me,ally,v}}:null,stop=L=>o&&/[。！？.!?…”]$/.test(o.t[L])?'':L?'.':'。';
  if(d.plain&&o)return{t:A('还记得“{e}”吗？当时{me}选了：{o}'+stop(0),'Remember “{e}”? {me} chose: {o}'+stop(1)),a:{e:this.inq(e.t),me,o}};
  return o?{t:A('还记得“{e}”吗？当时{me}选了：{o}'+stop(0)+r[0],'Remember “{e}”? {me} chose: {o}'+stop(1)+' '+r[1]),a:{e:this.inq(e.t),me,o}}:{t:A('还记得“{e}”吗？当时{me}用了自己的老办法。'+r[0],'Remember “{e}”? {me} handled it in the old familiar way. '+r[1]),a:{e:this.inq(e.t),me}}},
 recall(e){for(const c of this.deedConds(e)){const m=c.match(/^(\w+):([\w-]+)(?:\.(\w+))?/);if(!m||!this.holds(c))continue;const[,k,x,n]=m;
   if(k==='flag'&&this.setHow[x]){const r=this.reminder(this.setHow[x]);if(r)return r}
   if(['took','won','lost'].includes(k)&&this.past[x]){const l=this.past[x],d=l.find(q=>k==='took'?n===undefined||String(q.w)===n:q.ok===(k==='won'))||l[0],r=this.reminder(d);if(r)return r}
   if(k==='missed'){const q=this.anyEv(x);if(q)return{t:A('“{e}”那件事，你们当时没去。现在它有下文了。','You never went to see about “{e}.” This is what came of it.'),a:{e:this.inq(q.t)}}}
   if(['met','done','hostile'].includes(k)&&hasKey(C.cast,x))return{t:k==='hostile'?A('还记得{n}吗？你们当时没有答应帮忙。','Remember {n}? You said no when you were asked for help.'):k==='done'?A('还记得{n}吗？你们帮过这个忙。','Remember {n}? You did what you were asked.'):A('还记得{n}吗？你们在路上认识的。','Remember {n}? You met on the road.'),a:{n:C.cast[x].n}};
   const p=this.person(x);if(p&&['talked','helped','crossed','knows'].includes(k))return{t:{talked:A('还记得{n}（{j}）吗？你们聊过天。','Remember {n}, {j}? You had a talk.'),helped:A('还记得{n}（{j}）吗？你们帮过忙。','Remember {n}, {j}? You helped.'),crossed:A('还记得{n}（{j}）吗？那次没有帮上。','Remember {n}, {j}? You were no help that time.'),knows:A('还记得{n}（{j}）吗？你们知道那个秘密。','Remember {n}, {j}? You know the secret.')}[k],a:{n:p.n,j:p.job}};
   if(k==='fork'&&this.forkHow[x])return{t:A('还记得“{e}”吗？当时你们选了：{o}。','Remember “{e}”? Your choice was: {o}.'),a:this.forkHow[x]};
   if(k==='path'){const q=this.P.find(p=>p.path===x);if(q)return{t:A('这和{me}选的路有关：{n}。','This has to do with the path {me} took: {n}.'),a:{me:{P:q.i},n:C.paths[x].n}}}}return null},
 /* the name of the story, person or choice a line comes from, for a small tag: line.from */
 fromOf(x){for(const c of this.deedConds(x)){const m=c.match(/^(\w+):([\w-]+)/);if(!m||!this.holds(c))continue;const[,k,id]=m;if(k==='flag'){const t=this.setBy[id]&&this.titleOf(this.setBy[id]);if(t)return t;continue}if(k==='fork'){if(this.forkHow[id])return this.forkHow[id].e;continue}if(k==='path'){if(C.paths&&C.paths[id])return C.paths[id].n;continue}const t=this.titleOf(id);if(t)return t}return null},
 tagged(x,t,a,c){this.say(t,a,c);const f=this.fromOf(x);if(f)this.rep.lines[this.rep.lines.length-1].from=f},

 /* ============ how it ended, and where things come from ============ */
 /* after a line that could belong to any scene: what came of this one */
 outcome(e,p,ok,way){if(!e||this.toldOut)return;const own=ok?e.won:e.lost,me={me:{P:p.i},ally:{P:1-p.i},v:this.vn};if(own){this.toldOut=1;this.say(own,me,'out')}else if(this.world){if(way!=='own'||this.curMain)return;this.toldOut=1;this.say(ok?this.once([A('事情就这么解决了。','And that settles it.'),A('就这样，成了。','And just like that, it’s done.')],1):this.once([A('事情还是老样子。','Nothing has changed.'),A('该怎么样，还是怎么样。','Things are just as they were.')],1),{},'out')}else if(e.r){this.toldOut=1;this.say(A('后来大家都说：{r}。','What people say later: {r}.'),{r:{t:e.r[ok?0:1],a:{w:{P:p.i}}}},'out')}},
 from(t,a){this.log(t,a,'from')},

 /* ============ remarks in passing: one a screen, none twice in an act ============ */
 aside(re){const x=re.text.find(l=>!this.asides[l.t[1]]);if(!x||this.spoken['t:'+x.t[1]])return null;this.asides[x.t[1]]=1;this.spoken['t:'+x.t[1]]=++this.spokenN;const q=/^“/.test(x.t[0]);return Object.assign({},x,{t:q?['{by}：'+x.t[0],'{by}: '+x.t[1]]:['{by}。'+x.t[0],'{by}. '+x.t[1]],a:Object.assign({by:this.BY[re.cls]||this.BY.folk},x.a)})},
 BY:{noble:A('旁边一位贵族','A noble nearby'),folk:A('旁边一个本地人','One of the locals'),rogue:A('靠着墙的一个人','Somebody leaning on a wall'),merch:A('一个摆摊的','A stallkeeper'),sage:A('一个抱着书的人','Somebody with an armful of books'),kid:A('一个小孩','A child'),spirit:A('半空里的一个声音','A voice in mid-air'),beast:A('一只路过的动物','A passing animal')},
 passing(x){if(x)this.say(x.t,x.a,'side')},

 /* ============ who attacks, and why ============ */
 CAUSE:{beast:A('饿了，闻到了你们包里的干粮','hungry, and your packs smell of supper'),plant:A('你们踩到了它的根','you are standing on its roots'),ghost:A('太久没人作伴，不想放你们走','lonely for a very long time, and not willing to let you go'),bird:A('看上了你们身上发亮的东西','it has seen something shiny on you'),imp:A('无聊了一整天，你们正好路过','bored all day, and then you came along'),
  golem:A('很久以前有人叫它守住这条路，没人叫它停','told long ago to guard this road, and never told to stop'),bug:A('你们走进了它的窝','you have walked into its nest'),bone:A('还在执行一道几百年前的命令：不许任何人过去','still following an order hundreds of years old: let nobody pass'),worm:A('听见了你们的脚步声','it heard your footsteps from below'),blob:A('把你们当成了晚饭','it takes you for supper')},
 /* the villain's people for this fight, or nothing */
 henchmen(o){const m=this.mainOf(),l=m&&m.foes;if(!l||!l.length||o.elite||o.guard||o.boss||o.duel||o.job||!(o.main||this.ch(PLOT.foes)))return null;const nm=this.v.nm[0].slice(-2),k=l.filter(f=>this.vKnown||!f.why||!(f.why[0].includes(nm)||f.why[0].includes('{v}')));if(!k.length)return null;return this.shuffle(k).map(f=>Object.assign([f.n[0],f.n[1],f.k],{why:f.why,own:1}))},
 whyFight(o,b,hench){const e=b.en[0],n=b.en.length,w=this.warden(),a={e:e.n,n:n-1,c:this.CAUSE[e.spr]||A('不想让任何人从这里过去','it wants nobody to pass this way'),v:this.vn},j=o.job&&C.board.find(x=>x.id===o.job);
  if(o.from)this.say(A('“{s}”这件事动起手来了。对面是：{e}。','“{s}” has come to blows. Against you: {e}.'),{...a,s:o.from},'why');
  if(j)return this.say(A('委托“{j}”说的就是这里。挡在你们面前的是：{e}。','This is the place from the job “{j}.” In your way: {e}.'),{...a,j:j.t},'why');
  if(o.elite)return this.say(A('你们闯进了{e}的地盘。它守着一堆好东西，不打算分给谁。','You have walked into the ground of a dangerous foe: {e}. It guards a hoard, and it isn’t sharing.'),a,'why');
  if(o.guard)return w&&w.why?this.say(w.why,{v:this.vn},'why'):this.say(A('守星者看着这片土地的星骸。不过它这一关，就去不了下一个地方。','The Star-Warden watches over this land’s fallen star. Nobody travels on without getting past it.'),a,'why');
  if(o.boss&&this.meetLine)this.say(this.meetLine,{v:this.vn,a:{P:0},b:{P:1}},'big');
  if(o.boss)return this.clue.why?this.say(A('{v}{y}。你们是来拦住这件事的。','{v} {y}. You are here to stop it.'),{...a,y:this.v.why},'why'):this.say(A('你们还没弄清{v}到底想要什么，只知道必须在这里拦住。','You never found out what {v} really wants, only that it has to be stopped here.'),a,'why');
  if(hench&&hench[0].why)return this.say(hench[0].why,a,'why');if(o.from)return;
  this.say(n>1?A('路上有东西拦住了你们：{e}，还带着 {n} 个帮手。原因：{c}。','Something blocks the road: {e}, and {n} more behind. The reason: {c}.'):A('路上有东西拦住了你们：{e}。原因：{c}。','Something blocks the road: {e}. The reason: {c}.'),a,'why')},

 /* ============ the spine: lead, town, main scene, warden, road ============ */
 /* the lead is played on arrival, before anything else; in the epic when you reach its nation */
 leadFirst(){const e=!this.leadDone&&this.lead();if(e&&(!this.epic||!hasKey(C.biomes,e.at)||e.at===this.here))this.q.push(()=>this.leadDone?undefined:this.n_beat(0,'lead'))},
 /* the third main scene has been played, so the clues that explain everything may come */
 get beatOver(){const b=this.act===2&&this.beat();return !!b&&!!this.learnedIds[b.id]},
 /* the end of act three in one go: what is still owed to the two heroes, the talk, the scene, the twist, the warden, a breath, the last fight */
 lastRoad(late){this.closing=true;const l=this.pastPlan.filter(x=>x.act===2&&!x.done&&C.past&&C.past[this.P[x.i].h.bg]).map(x=>()=>this.n_past(x)),m=this.meetDue(true);if(m)l.push(()=>this.n_meet(m));this.q.unshift(...l,()=>this.n_beat(late))},
 breath(){this.open('rest',A('喘口气','A Short Breath'),'fire');this.say(A('你们背靠背坐下，包好伤口，把剩下的一块饼掰成两半。谁也没说话。','You sit down back to back, see to your wounds, and break the last piece of bread in half. Nobody says anything.'));this.P.forEach(p=>{this.heal(p,R((p.max-p.hp)*BAL.rest));if(p.curse)this.fx(p,'c-'+p.curse)});this.told()},
 lastStep(){if(this.mode==='versus'){this.final=true;this.recap(2);return this.battleStart({duel:1})}this.phGate()},
 afterWarden(){if(this.main&&this.act===2){this.q.push(()=>this.breath(),()=>this.lastStep());return}if(this.main&&!this.epic)this.q.push(()=>this.nextAct());else this.q.push(()=>this.phFork())},
 nextAct(){this.act++;this.node=0;this.leg=0;this.law=this.pick(C.laws.filter(l=>l.id!==this.law.id));this.leadDone=!this.lead();this.mainDone=!this.beat();const to=this.mainAt(this.act);if(to)this.biomes[this.act]=to;this.q.push(()=>this.phRoute(),()=>this.phLevel(),()=>this.actCard())},
 /* straight there, or by way of another nation */
 /* a story that cannot wait: act three has no way round and no side trips to other nations */
 get hurry(){return this.act===2&&!!this.main&&!this.epic&&!!(this.mainOf()||{}).hurry},
 goStraight(){const to=this.biomes[this.act];this.open('route',A('没工夫绕路','No Time to Lose'),'map');if(this.goal())this.say(A('接下来：{g}','Next: {g}'),{g:this.goal()},'goal');this.bonus=1;
  this.say(to===this.prev?A('这件事等不了。你们只歇了口气，就接着往前赶。','This can’t wait. You stop just long enough to catch your breath, and press on.'):A('这件事等不了。你们没有绕路，直接赶往{b}，路上轮流打了个盹。','This can’t wait. You go straight to {b}, and take turns to doze on the way.'),{b:C.biomes[to].n},'ok');this.P.forEach(p=>this.heal(p,R(p.max*.25)))},
 phRoute(){if(this.hurry)return this.goStraight();const to=this.biomes[this.act],B=C.biomes,law=b=>(C.realm&&C.realm[b]&&C.realm[b].law)||B[b].l,all=Object.keys(B).filter(b=>b!==to&&b!==this.prev),nu=all.filter(b=>!this.visited.includes(b)),l=this.shuffle(nu.length>1?nu:all).slice(0,2);
  const o=[{t:to===this.prev?A('留在{b}，接着往下查','Stay in {b} and follow the trail'):A('直接去{b}','Go straight to {b}'),a:{b:B[to].n},sub:A('主线就在那里。早到一天，先歇口气','The main story is there. You arrive a day early, and rested'),tag:'straight',mark:'main',realm:to,days:1,ic:'path'},...l.map(b=>({t:A('绕道{b}','Go by way of {b}'),a:{b:B[b].n,s:law(b)},sub:A('停一站：镇上的人，和当地的一件事。之后少一天。{s}','One stop: its town, its people, and something that is going on there. Costs a day. {s}'),tag:'via',realm:b,days:-1,ic:'path',rep:this.regard(b),price:R(100*this.priceOf(b))}))];
  this.set_('route',{title:A('走哪条路？','Which Way?'),art:'map',big:1,text:[...(this.goal()?[{t:A('接下来：{g}','Next: {g}'),a:{g:this.goal()},c:'goal'}]:[]),{t:A('下一站是{b}。你们各选一条路；意见不合，由骰子裁定。','The next stop is {b}. Each of you picks a road. If you differ, the dice decide.'),a:{b:B[to].n}}],opts:[o,o.map(x=>({...x}))]})},
 do_route(c,ph){this.open('route',ph.title,'map');const o=ph.opts[0][this.vote(c,ph.opts)],to=this.biomes[this.act],a={b:C.biomes[o.realm].n};
  if(o.tag==='straight'){this.bonus=1;this.say(this.once([A('你们没有绕路。到的时候天还早，先睡了个好觉。','You take the short road, get there early, and sleep well.'),A('近路就是近。你们早到了一天，把靴子晾干，把刀磨好。','The short road really is short. You’re a day early, with time to dry your boots and sharpen things.')],1),a,'ok');this.P.forEach(p=>this.heal(p,R(p.max*.25)));return}
  this.bonus=-1;this.say(A('你们绕了一点路，先去{b}看看。','You take the long way round, to have a look at {b} first.'),a,'ok');this.q.unshift(()=>this.stopIn(o.realm,to))},
 /* one stop on the way: the town, its people, one story of the place */
 stopIn(b,to){this.biomes[this.act]=b;const T=(C.towns||[]).filter(t=>t.realm===b),n=T.length?T:(C.towns||[]).filter(t=>t.realm==='any');if(n.length)this.town=this.newTown(b);this.towns.push(this.town.n[1]);this.map={nodes:[],at:0};this.left=this.days=1;this.moves=0;this.day++;this.townNew=true;this.asides={};this.fresh=0;
  this.open('act',C.biomes[b].n,'map');this.say(A('你们踏入【{b}】，只停一天。','You enter {b}, for one day only.'),{b:C.biomes[b].n},'big');this.say1(C.biomes[b].l);this.add('town',{t:this.town.n,x:50,y:50,open:true});this.placeFolk();this.map.set=true;this.arriveNation();
  this.q.unshift(()=>this.phTown([0,1]),()=>{const l=this.stories(),own=l.filter(e=>e.at===b),z=own.length?own:l.filter(e=>e.realms&&e.realms.includes(b)),e=z.length?this.pick(z):this.pickStory();this.used[e.id]=1;this.phStory(e,'story')},()=>{this.map=null;this.biomes[this.act]=to})},

 /* ============ said once ============ */
 /* something from a list that has not been used in this game yet. must: when everything is used up, the one used longest ago */
 once(l,must){if(!l||!l.length)return null;const key=x=>'t:'+(typeof x[0]==='string'?x[1]:(x[0]||x.t)[1]),z=l.filter(x=>!this.spoken[key(x)]);if(!z.length&&!must)return null;const x=z.length?this.pick(z):l.slice().sort((a,b)=>this.spoken[key(a)]-this.spoken[key(b)])[0];this.spoken[key(x)]=++this.spokenN;return x},

 /* words quoted inside a quotation */
 /* how a hero's own aim turned out. When both had the same aim and the same luck, one line tells it for the two of them, with an English verb to match */
 goalEnd(p,ok,both){const k=ok?'ok':'no',g=C.goals[p.h.goal],e=both&&hasKey(this.BOTH,p.h.goal)&&this.BOTH[p.h.goal][ok?0:1];return e?[g[k][0],e]:g[k]},
 BOTH:{rich:['{me} buy a mountain and learn it’s alive. All three of them get along.','{me} never get rich, but learn to see other people’s purses as scenery.'],
  fame:['Three hundred years on, children still skip rope to the names of {me}.','The histories misspell the names of {me}, who have written forty letters about it.'],
  truth:['{me} write the answer down, seal it in stone, and add one line: worth it.','{me} are one star short of the answer. That star sometimes winks.'],
  revenge:['The enemy is right there. {me} look a long while, then share the bench.','The enemy hears {me} are coming, changes names and opens a bakery. The bread is good.'],
  home:['When the road ends, one window is always lit for {me}.','{me} are still on the road, with a key to some door or other.'],
  power:['{me} lift a hand and the wind stops. They think about it, and let it go on.','{me} aren’t the strongest, but nobody cuts in line any more.'],
  protect:['Everyone who might have fallen is standing. {me} count twice before sitting down.','{me} add a few names to a list, and read it aloud once a year.'],
  fun:['{me} have a wonderful time. Epics rarely cover that, and the bards are stumped.','{me} say next time will be better. Everyone is already packing.']},
 inq(t){return t.map(x=>x.replace(/“/g,'‘').replace(/”/g,'’'))},
 /* a line that is only told the first time */
 /* what cannot be where you are: weather and ground. Only for small talk, omens and news, never for the words of a story */
 NOT:{desert:/雨(?!伞)|雪(?!橇)|冰|雾|湿|泥|\brain|\bsnow|\bic(e|y|icle)|\bdamp|\bwet\b|\bmud|\bfog|\bditch|puddle/i,lava:/雨(?!伞)|雪(?!橇)|冰|\brain|\bsnow|\bic(e|y|icle)|\bfrost\b/i,frost:/雨(?!伞)|泥|蚊|沙丘|\brain|\bmud|mosquito|\bdune/i,swamp:/雪(?!橇)|结冰|冰溜|沙丘|\bsnow|icicle|\bdune/i,coast:/雪(?!橇)|沙丘|\bsnow|\bdune/i,ruin:/潮水|泥|沙丘|\btide|\bmud|\bdune/i,forest:/潮水|沙丘|\btide|\bdune/i},
 /* and what does not go with the sky of the day */
 SKY:{fog:/太阳|阳光|月亮|星光|\bsun(ny|light|shine)?\b|moonlight/i,crit:/太阳|阳光|\bsun(ny|light|shine)?\b/i},
 suits(x){const t=typeof x[0]==='string'?x:x[0]||x.t,s=t[0]+' '+t[1],b=this.biomes&&this.here,l=this.law&&this.law.id;return !(hasKey(this.NOT,b)&&this.NOT[b].test(s))&&!(hasKey(this.SKY,l)&&this.SKY[l].test(s))},
 /* news about another nation may have that nation's weather in it */
 away_(t){return Object.keys(C.biomes).some(b=>b!==this.here&&(t[0].includes(C.biomes[b].n[0])||t[0].includes(C.biomes[b].n[0].slice(-2))))},
 /* once(), but only with what can be true here today */
 amb(l,must){const q=(l||[]).filter(x=>this.suits(x));return q.length?this.once(q,must):must?this.once(l,must):null},
 /* The written rumours that belong to one way of doing it: [when it went well, when it didn't], the numbers of the options they are true of, null for all of them.
    Anybody who did it another way gets a plain sentence that is always true. A scene with won and lost needs none of this */
 FITS:{bridge:[[0],[1]],backward:[[1],[1]],years:[[0,1],[0,1]],wells:[[0],[]],pawn:[null,[1]],poster:[[1],null],giant:[[2],[2]],chess:[[0],[1]],fish:[[1],[0]],mirror:[[0],[1]],dragonet:[[0],[2]],funeral:[[0],[1]],helmet:[[1],[2]],party:[[0,2],[1]],goose:[[0,1],[2]],market:[[1],[2]],moon:[[1],[1]],box:[[1],[0]],ring:[[0],[0]],shrine:[[1],[0,1]],letter:[[2],[0]],library:[[1,2],[1,2]],cats:[[0],[2]],headless:[[0],[2]],alchemy:[[0,1],[1]],inn:[[0,1],[0]],twins:[[0],[1]],tear:[[0],[0]],
  frostplank:[null,[0]],frosthall:[[1],[2]],frostdinner:[[0],[0]],frostspeech:[null,[0,1]],frostglove:[null,[2]],swamppots:[null,[0,1]],swampgasp:[null,[1,2]],swampmenu:[null,[2]],swampbandits:[null,[0]],swampseek:[null,[2]],swampface:[[1,2],[2]],dragon2:[null,[1]],mom:[[0],[1]],goose2:[[0,2],null],write:[[0,1],[]],socks:[[0],[2]],
  kitchenline:[null,[2]],icetypo:[[1,2],[2]],tubenvoy:[null,[2]],leadsmuggle:[null,[0,2]],unwed:[null,[1]],brothfamine:[null,[2]],muddyspy:[null,[2]],cutcable:[null,[2]],sinkrefuge:[null,[0]],seadebt:[null,[0,2]],driftbell:[[0],[0]],skycrown:[null,[2]],cloudraft:[[1,2],[2]],truthtoad:[[2],[0]],
  frostgate:[[1]],fadingstone:[[0]],youngguard:[[0]],lastsoup:[[0,1]],granaryaunt:[[0,1]],skystairs:[[0]],shroompomp:[[0,1]],teavault:[[0]],fighter1:[[2]],fighter2:[[1]],mage1:[[0,2]],mage2:[[0]],ranger2:[[0,2]],necro1:[[0]],
  past_orphan:[[0,2]],past_noble:[[0,1]],past_vet:[[0,1]],past_cook:[[0]],past_gambler:[[0,1]],past_prophet:[[2]],past_circus:[[0,2]]},
 rumour(e,ok,ws){if(e.res)return ok?this.goodTurn(e.id):null;if(!e.r)return null;const f=this.world&&hasKey(this.FITS,e.id)?this.FITS[e.id][ok?0:1]:null;if(!f||ws.length&&ws.every(w=>f.includes(w)))return e.r[ok?0:1];
  if(this.calm&&!this.curMain)return null;const n=C.biomes[this.here].n,en=n[1].replace(/^The /,'the ');return ok?['{w}在'+n[0]+'帮人办成过一件事','{w} helped somebody out of a fix in '+en]:['{w}在'+n[0]+'想帮人的忙，没帮上','{w} tried to help somebody in '+en+', and it didn’t work out']},
 /* one of the list that has not been used in this game, without using it up: it counts as said when somebody says it */
 unsaid(l){const z=l.filter(x=>!this.spoken['t:'+x[1]]);return z.length?this.pick(z):null},
 /* an old story that came up in the middle of something else is told later, on the road */
 oldTale(){if(!this.oweLore||this.closing)return;const l=this.amb(this.TALES);if(l)this.say(l,{},'npc');this.learnLore(1)},
 TALES:[A('路上歇脚，赶车的老头讲起一件老事：','At a stop on the road, an old carter tells you something from long ago:'),A('你们边走边把听来的几句话拼在一起，拼出一件旧事：','Walking along, you piece together things you’ve overheard, and they make a bit of old history:'),A('路边的石碑上刻着一行小字：','A milestone has a line of small writing on it:'),A('同路的货郎嘴闲不住：','A pedlar going your way can’t keep quiet:'),A('在茶棚里等雨停，隔壁桌说起了从前：','You wait out the rain at a tea stall. The next table is talking about the old days:')],
 /* twenty years given away at Death's table */
 agedLine(c){const l=this.aged;if(!l.length)return;if(l.length>1)this.say(A('给出去的二十年，谁也没要回来。两个人上楼都慢了，正好一起歇。','Neither of you got those twenty years back. You’re both slow on the stairs now, and rest on the same step.'),{},c);else this.say(A('给出去的二十年没有还回来。{me}上楼慢了，{ally}就也走得慢，还说是自己鞋带松了。','The twenty years never came back. {me} is slower on the stairs now, so {ally} goes slowly too, and blames a loose bootlace.'),{me:{P:l[0]},ally:{P:1-l[0]}},c)},
 say1(t,a,c){if(this.once([t]))this.say(t,a,c)},

 /* ============ once more ============ */
 /* at the first look at the map in every act the whole state is put aside. If the story ends badly, you may go back to that day, once in an act */
 keep(){if(!this.main||this.kept_===this.act||this.leg)return;this.kept_=this.act;const m=new Map(),o={};for(const k of Object.keys(this))if(!SPINE.has(k))o[k]=copyOf(this[k],m);this.saved={act:this.act,o,later:this.later.slice()}},
 canRetry(){return !!this.main&&!!this.saved&&this.saved.act===this.act&&!this.retried[this.act]},
 phAgain(){this.retried[this.act]=1;this.open('end',A('这一次，你们输了','This Time You Lost'),'map');this.loseLines();this.set_('again',{title:A('故事还没完','The Story Isn’t Over'),art:'fire',big:1,text:[{t:A('要不要回到这一幕的头一天，再来一次？你们到那天为止的一切都还在。','Do you want to go back to the first day of this act and try again? Everything you had on that day is still yours.')}],opts:[0,1].map(()=>[{t:A('再来一次','Try again'),sub:A('这一幕只能回去一次','Only once in this act'),tag:'retry',ic:'dice'},{t:A('就到这里吧','Leave it there'),sub:A('听完结局','Hear how it ends'),tag:'end',ic:'path'}])})},
 do_again(c,ph){this.open('again',ph.title,'fire');const o=ph.opts[0][this.vote(c,ph.opts)];if(o.tag==='end'){this.finish('lost');return}
  const s=this.saved,m=new Map();for(const k of Object.keys(this))if(!(k in s.o)&&!SPINE.has(k))delete this[k];for(const k in s.o)this[k]=copyOf(s.o[k],m);this.later=s.later.slice();this.q=[];this.fight=null;this.loot=[];this.pay=[];this.conv=[null,null];this.loseTold=false;this.say(A('天亮了。还是那张地图，还是那一天。只有你们俩记得后来的事。','Morning. The same map, the same day. Only the two of you remember what came after.'),{},'big')},
 loseLines(){const m=this.mainOf();this.loseTold=true;this.say(A('这一次你们输了。{v}得手了。','This time you lost, and {v} got away with it.'),{v:this.vn},'result');this.vSay('win');this.say(m.lose||this.ENDS.lost[1],{v:this.v.nm},'big')},

 /* ============ the ending of a main story ============
    result, the ending, what was really going on, the two heroes, the two of them together, people, a last line */
 finishMain(k,w,e){const m=this.mainOf(),lost=k==='lost',P=this.P;if(lost){if(!this.loseTold)this.loseLines()}else if(k!=='duel'){this.say(A('你们赢了。这个结局叫“{t}”。','You made it. This ending is called “{t}.”'),{t:this.ENDS[k][0]},'result');this.say(this.ENDS[k][1],{v:this.v.nm,t:this.v.t},'big')}
  if(m.truth&&!lost)this.say(m.truth,{v:this.v.nm,t:this.v.t},'fact');
  const S=C.stakesEnd&&C.stakesEnd[this.main],same=P[0].h.bg===P[1].h.bg;if(S&&!lost&&[0,1].some(i=>S[P[i].h.bg]))this.say(A('还有一件事，是快到头的时候才弄明白的。','One more thing had come clear, close to the end of the road.'),{},'hero');if(S&&!lost)[0,1].forEach(i=>{const t=S[P[i].h.bg];if(t&&!(i&&same))this.own1(i,t,{v:this.v.nm},'hero')});this.pastEnd(1,'hero');
  if(!lost){const ok=P.map(p=>this.goalMet(p)),one=P[0].h.goal===P[1].h.goal&&ok[0]===ok[1];P.forEach(p=>{const t=this.goalEnd(p,ok[p.i],one);if(!one)this.own1(p.i,t,{},'hero');else if(!p.i)this.say(t,{me:{P:2}},'hero')});this.agedLine('hero');this.afterwards(2)}else this.agedLine('hero')
  if(this.epic&&!lost){const t=this.forks[this.forks.length-1],q=t&&[].concat(...C.forks.map(f=>f.o)).find(o=>o[4]===t);if(q)this.say(A('那次投票你们选了“{o}”，于是：{x}','When it came to a vote you chose “{o},” and so: {x}'),{o:q[0],x:C.forkEnd[t]},'after')}
  this.pastEnd(2,'friends');this.bondLine('friends');if(!lost)this.folkAfter(5,'person');
  const l=!lost&&m.talk&&m.talk.epilogue?m.talk.epilogue.filter(x=>typeof x[0]==='string'||this.hold(x.when)):[],x=l.length?this.pick(l):null;this.say(x?typeof x[0]==='string'?x:x.t:A('那天晚上你们又生了一堆火。没有人催你们睡。','That night you lit one more fire. Nobody told you to go to sleep.'),{v:this.v.nm,a:{P:0},b:{P:1},me:{P:0},ally:{P:1}},'last');this.close(k,e,w)},

 /* ============ small words ============ */
 firstLine(t){const z=t[0].match(/^[\s\S]*?[。！？]”?/),e=t[1].match(/^[\s\S]*?[.!?]”?(?=\s|$)/);return[z?z[0]:t[0],e?e[0]:t[1]]},
 /* what a tailor's work changes, in words */
 changes(a,b){const N={pow:A('威力','Power'),hp:A('生命','Health'),arm:A('护甲','Armour'),crit:A('暴击','Critical'),ls:A('吸血','Life steal'),regen:A('每回合回血','Health each round'),thorn:A('反伤','Thorns'),burn:A('点燃','Burn'),gold:A('金币','Gold'),en0:A('起始能量','Starting energy'),dodge:A('闪避','Dodge')},P={crit:1,ls:1,thorn:1,gold:1,dodge:1},z=[],e=[];
  for(const k in b.m){const d=b.m[k]-(a.m[k]||0),n=N[k]||C.stats[k];if(d&&n){const v=(d>0?'+':'')+d+(P[k]?'%':'');z.push(n[0]+' '+v);e.push(n[1]+' '+v)}}return z.length?[z.join('，'),e.join(', ')]:A('重新做过，更合身','Remade to fit')},
 /* where you are, by name: for "you met at ..." */
 spotName(){const n=this.map&&this.map.nodes[this.map.at];return !n?C.biomes[this.here].n:n.k==='town'?this.town.n:n.t&&['camp','shrine','shop'].includes(n.k)?n.t:C.biomes[this.here].n}
});

/* A side story whose text names one nation, and only one, happens there, even if the writer forgot to say so (at) */
{const W={forest:['迷雾古林','Mistwood'],desert:['赤砂海','Red Sand'],frost:['霜誓','Frostoath'],swamp:['万菇沼泽','Myriad Mire'],lava:['熔心裂谷','Moltenheart'],coast:['千帆残港','Wreckhaven'],ruin:['悬空废都','Hanging Capital']};
 for(const e of [...C.events,...C.chains]){if(e.at||[].concat(e.when||[]).some(c=>/^realm:/.test(c)))continue;const l=[0,1].map(L=>Object.keys(W).filter(b=>hasKey(C.biomes,b)&&e.x[L].includes(W[b][L])));if(l[0].length===1&&l[1].length===1&&l[0][0]===l[1][0])e.at=l[0][0]}}
