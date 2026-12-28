/* Seven nations: how each one thinks of you, how they stand with each other, what is odd about living there. Loaded after open.js.
   A nation is a biome id. Standing (rep) runs from -5 to 5, a relation from -3 war to 3 union. */
const NATION={
 seed:{'-3':3,'-2':7,'-1':22,'0':34,'1':22,'2':9,'3':3}, // how two nations stand at the start (weights)
 turn:55,                                                // chance per journey that the world moves by itself
 price:{rep:-.03,war:.12,block:.07,trade:-.03,pact:-.045,union:-.06,min:.7,max:1.6},
 rule:45};                                               // chance per journey that the odd law of the place is felt

mix(Game.prototype,{
 nationsStart(){this.stance={};this.rel={};this.dear=0;this.feast=0;const l=Object.keys(C.biomes);l.forEach((a,i)=>{this.stance[a]=0;l.slice(i+1).forEach(b=>{this.rel[a+'-'+b]=+this.wpick(NATION.seed)})})},
 pairOf(a,b){return hasKey(this.rel,a+'-'+b)?a+'-'+b:hasKey(this.rel,b+'-'+a)?b+'-'+a:null},
 between(a,b){const k=this.pairOf(a,b);return k?this.rel[k]:0},
 /* where you are. away: only for the length of a scene that happens elsewhere */
 get here(){return this.away||this.biomes[this.act]},
 nation(b){return (C.nations&&C.nations[b||this.here])||{}},
 /* standing changes, and those who love or hate that nation notice */
 stand(b,n){if(!hasKey(this.stance,b))return;const o=this.stance[b];this.stance[b]=clamp(o+n,-5,5);if(this.stance[b]!==o)this.rep_('rep',{b,v:this.stance[b]-o,s:this.stance[b]})},
 relate(a,b,n){const k=this.pairOf(a,b);if(!k)return;const o=this.rel[k];this.rel[k]=clamp(o+n,-3,3);if(this.rel[k]!==o)this.rep_('rel',{a,b,v:this.rel[k]-o,s:this.rel[k]})},
 rep_(k,o){this.rep.lines.push(Object.assign({k},o))},
 atWar(b){return Object.keys(this.rel).some(k=>this.rel[k]===-3&&k.split('-').includes(b))},
 /* how a nation treats you: its own opinion, and the company you keep elsewhere */
 regard(b){let v=this.stance[b];for(const a in this.stance)if(a!==b&&this.stance[a]>=2){const r=this.between(a,b);if(r<=-2)v--;else if(r>=2)v++}return clamp(v,-5,5)},
 priceOf(b){const N=NATION.price;let v=1+N.rep*this.regard(b)+this.dear;for(const a in this.stance)if(a!==b){const r=this.between(a,b);v+=r===-3?N.war:r===-2?N.block:r===1?N.trade:r===2?N.pact:r===3?N.union:0}if(b===this.here){v-=Math.min(.12,.03*this.friendsHere());if(this.mateIs('price'))v-=.1}return clamp(v,N.min,N.max)},
 /* for the world map and the codex */
 get nations(){return Object.keys(C.biomes).map(b=>({b,rep:this.stance[b],regard:this.regard(b),here:b===this.here,been:this.visited.includes(b),price:R(100*this.priceOf(b)),rel:Object.keys(C.biomes).filter(a=>a!==b).reduce((o,a)=>{o[a]=this.between(a,b);return o},{})}))},

 /* ============ arriving and living there ============ */
 arriveNation(){const b=this.here,n=this.nation(b),r=this.regard(b);this.dear=0;this.feast=n.feast&&!this.spoken['t:'+n.feast.t[1]]?this.day+this.int(2,Math.max(3,this.days-1)):0;this.courted=false;
  if(this.RULES[b])this.say1(this.RULES[b][0],{},'law');
  /* the rest comes one at a time, on the road */
  if(this.act)this.later=[];if(n.way)this.later.push(()=>this.say1(n.way));if(n.taboo&&n.taboo.t&&!this.used['custom_'+b])this.later.push(()=>this.q.push(()=>{this.used['custom_'+b]=1;return this.phCustom()}));
  if(this.prev&&this.prev!==b){const v=this.between(this.prev,b),a={a:C.biomes[this.prev].n,b:C.biomes[b].n};
   if(v<=-2){this.say(A('{a}和{b}正闹得不可开交。你们是从那边来的，守关的人把你们的鞋底都翻了一遍。','{a} and {b} are at each other’s throats. You come from the wrong side, and the border guards search everything down to your soles.'),a,'no');this.fx(this.P[0],'2g-8')}
   else if(v>=1){this.say(A('{a}和{b}有来往。商队捎了你们一程，还分了些干粮。','{a} and {b} are on trading terms. A caravan gives you a lift and shares its food.'),a,'ok');this.fx(this.P[0],'2h+10')}}
  this.prev=b;if(!this.visited.includes(b))this.visited.push(b);
  if(r>=3)this.say(A('这里的人认得你们，而且是好的那种认得。','People here know you, in the good way.'),{},'ok');else if(r<=-3)this.say(A('这里的人认得你们。孩子被叫回了屋里。','People here know you. Children are called indoors.'),{},'no');},
 /* the custom of the place: keep it, bend it, or ask about it. Once per visit */
 phCustom(){const n=this.nation(),b=this.here,T=n.taboo,e=T.o?Object.assign({c:'folk',a:'house',t:A('这里的规矩','The Custom Here'),x:T.t,id:'custom_'+b},T):{id:'custom_'+b,a:'house',c:'folk',t:A('这里的规矩','The Custom Here'),x:T.t,
   o:[['per',9,A('入乡随俗，照着做','Do as they do'),this.once([A('做得不太熟，但是大家都看见了。','It’s clumsy, but everyone sees the effort.'),A('旁边的老人点了点头，什么也没说。在这里，这就算夸了。','An old man nods and says nothing. Around here that counts as praise.'),A('你们照做了，做到一半，有个小孩跑过来帮忙。','You do as they do. Halfway through a child runs up to help.')],1),'&'+b+'+1',A('想照做，做反了。有人笑着纠正了你们。','The intention is right and the execution backwards. Somebody laughs and puts it straight.'),'m-1'],
    ['luk',12,A('装作没听说过','Pretend you never heard of it'),A('没有人注意，省下不少事。','Nobody notices, and it saves a good deal of bother.'),'2g+10',A('整条街都注意到了。','The whole street notices.'),'&'+b+'-1'],
    ['int',11,A('问问为什么会有这个规矩','Ask where the custom comes from'),A('老人很久没被人问过了，讲了一个下午。','The old man hasn’t been asked in years, and talks all afternoon.'),'N &'+b+'+1',A('“为什么？”老人想了想，“我也想知道。”','“Why?” The old man considers it. “I’d like to know that too.”'),'']]};
  this.phStory(e,'story',{main:0})},
 /* the odd law of the land, felt on the road */
 RULES:{
  forest:[A('这里的法则：雾会给路打结，地图上的地方有时会换位置。','The law here: fog ties knots in the roads, and places on the map sometimes trade spots.')],
  desert:[A('这里的法则：沙子按心事称重。背着诅咒走路会往下陷。','The law here: the sand weighs what’s on your mind. Walk with a curse on you and you sink.')],
  frost:[A('这里的法则：答应的事会结冰。办成了更响亮，办砸了会着凉。','The law here: promises freeze solid. Keep one and it rings louder. Break one and you catch cold.')],
  swamp:[A('这里的法则：蘑菇共用一个念头，藏不住事，偶尔也会说漏嘴。','The law here: the mushrooms share one thought. Nothing stays hidden, and now and then they let something slip.')],
  lava:[A('这里的法则：火专烧虚名。穿得太体面会被烫到，朴素的人反而暖和。','The law here: fire burns false grandeur. Dress too well and you get singed. Plain people just get warm.')],
  coast:[A('这里的法则：黄昏退潮，没拴牢的东西会漂走。两个人绑得够紧就没事。','The law here: at dusk the tide takes whatever isn’t tied down. Two people tied closely enough are safe.')],
  ruin:[A('这里的法则：越值钱的东西越往天上掉。口袋太沉的人要小心。','The law here: the more a thing is worth, the faster it falls into the sky. Mind a heavy purse.')]},
 lawOfLand(){const b=this.here;if(!C.nations||!this.ch(NATION.rule))return;const both=this.P,me=p=>({me:{P:p.i}});
  if(b==='forest'){const l=this.map.nodes.filter(n=>!n.done&&n.k!=='town'&&!this.held(n));if(l.length<2)return;const[x,y]=this.shuffle(l);[x.x,x.y,y.x,y.y]=[y.x,y.y,x.x,x.y];this.log(A('雾散开一点，又合上。有两个地方换了位置。','The fog parts and closes again. Two places have traded spots.'),{},'warn')}
  if(b==='desert')both.filter(p=>p.curse>0).forEach(p=>{this.log(A('沙子没到了{me}的膝盖。心里有事的人走不快。','The sand is up to {me}’s knees. A heavy heart makes slow going.'),me(p),'bad');this.fx(p,'h-5')});
  if(b==='swamp'&&this.ch(60)){this.log(A('路边的蘑菇一起开口，说了半句，又一起闭上了。','The mushrooms by the road all speak at once, get halfway, and all stop.'),{},'good');this.learnLore(1)}
  if(b==='lava')both.forEach(p=>{const a=this.attire(p);if(a>=3){this.log(A('{me}的衣角冒烟了。这里的火不喜欢排场。','{me}’s fine hem is smoking. The fire here doesn’t care for display.'),me(p),'bad');this.fx(p,'h-5')}else if(a<=1&&p.hp<p.max){this.fx(p,'h+5')}});
  if(b==='coast'&&this.bond<8){const p=this.pick(both),n=Math.min(12,R(p.gold*.08));if(n){this.log(A('黄昏退潮，{me}没拴牢的东西漂走了一些。','At dusk the tide goes out, and some of {me}’s loose things go with it.'),me(p),'bad');this.fx(p,'g-'+n)}}
  if(b==='ruin'){const p=both[0].gold>=both[1].gold?both[0]:both[1],n=Math.min(15,R((p.gold-40)*.1));if(n>0){this.log(A('{me}的钱袋太沉，几枚金币掉上了天。','{me}’s purse is too heavy, and a few coins fall up into the sky.'),me(p),'bad');this.fx(p,'g-'+n)}}},
 /* a promise made in the frost */
 kept(ok,p){if(this.here!=='frost'||!C.nations)return;if(ok){this.log(A('那句答应过的话在空中响了一声，像冰杯碰在一起。','The promise rings once in the air, like two glasses of ice.'),{},'good');this.fx(p,'m+2')}else{this.log(A('没做到的那句话化了，冷气顺着袖口钻了进来。','The broken promise melts, and the cold runs up your sleeves.'),{},'bad');this.cond(p,'cold')}},

 /* ============ the world moves ============ */
 STATES:{'-3':A('战争','war'),'-2':A('封锁','blockade'),'-1':A('冷淡','cold'),'0':A('各过各的','minding their own business'),'1':A('通商','trade'),'2':A('结盟','a pact'),'3':A('联合','union')},
 /* one piece of world news for a journey, or none. Returns a function that tells it */
 worldTurn(){if(!C.nations||!this.ch(NATION.turn))return null;const key=x=>'wn:'+(x.id||x.t[1]),l=(C.worldNews||[]).filter(x=>(!this.used[key(x)]||x.again)&&this.hold(x.when)&&(!x.realms||x.realms.length<2||this.fxCan(x)));
  if(l.length&&this.ch(65)){const o={};l.forEach((x,i)=>{o[i]=(x.w||1)*(1+3*this.deedConds(x).length)});const x=l[+this.wpick(o)];return()=>{this.used[key(x)]=1;this.tagged(x,x.t,{v:this.vn,a:{P:0},b:{P:1},w:{P:2}},'npc');if(x.fx)this.fx(this.pick(this.P),x.fx);if(x.price)this.prices(x.price);if(x.place)this.placeNews(x.place)}}
  /* otherwise two nations drift: towards each other if you are liked in both, apart if you are liked in one and hated in the other */
  const o={};for(const k in this.rel){const[a,b]=k.split('-');o[k]=1+(a===this.here||b===this.here?2:0)+(this.stance[a]||this.stance[b]?1:0)}const k=this.wpick(o),[a,b]=k.split('-'),ra=this.stance[a],rb=this.stance[b];
  let n=ra>0&&rb>0?1:ra*rb<0?-1:this.ch(50)?1:-1;if(this.rel[k]+n>3||this.rel[k]+n<-3)n=-n;return()=>{const x=this.rel[k];this.relate(a,b,n);this.say(n>0?A('{a}和{b}走近了一步：以前是{x}，如今是{y}。','{a} and {b} have drawn closer. It was {x}; now it’s {y}.'):A('{a}和{b}又翻了脸：以前是{x}，如今是{y}。','{a} and {b} have fallen out. It was {x}; now it’s {y}.'),{a:C.biomes[a].n,b:C.biomes[b].n,x:this.STATES[x],y:this.STATES[this.rel[k]]},'npc')}},
 /* no news of a peace between friends or a war between enemies who already fight */
 fxCan(x){return (x.fx||'').split(' ').every(w=>{const m=w.match(/^%(\w+)-(\w+)([+-]\d+)$/);if(!m)return true;const r=this.between(m[1],m[2]);return +m[3]>0?r<3:r>-3})},
 prices(n){this.dear=clamp(this.dear+n/100,-.3,.5);this.log(n>0?A('这里的东西贵了一些。','Things here cost a little more.'):A('这里的东西便宜了一些。','Things here cost a little less.'),{},n>0?'bad':'good')},
 /* news that changes the map: {k:kind, t:name} opens a new place, {shut:kind} closes one */
 placeNews(x){if(!this.map||this.left<=0)return;if(x.shut){const n=this.map.nodes.find(y=>y.open&&!y.done&&y.k===x.shut&&!this.held(y));if(n){n.done=true;this.log(A('去{n}的路断了。','The way to {n} is cut.'),{n:n.t||C.cast[n.ref].q},'bad')}}
  if(x.k&&['shop','shrine','danger','camp'].includes(x.k)){const n=this.add(x.k,{t:x.t||this.placeName(x.k),open:true,isNew:true});this.log(A('地图上多了一个地方：{n}。','A new place on the map: {n}.'),{n:n.t},'good')}},
 feastToday(){const n=this.nation();if(!this.feast||this.day<this.feast)return null;this.feast=0;if(!n.feast)return null;return()=>{this.say(A('今天是{n}。','Today is {n}.'),{n:n.feast.n},'big');if(!this.once([n.feast.t]))this.say(A('上一回你们也在，就站在同一个地方。','You were here for it last time too, standing in the very same spot.'));else this.say(n.feast.t);this.fx(this.P[0],'2h+15 2w+1 r+1');this.prices(-15)}},

 /* ============ goods, ruler, the last battle ============ */
 /* two keepsakes each nation sells and no one else does */
 goodsHere(p){return (this.nation().goods||[]).filter(g=>hasKey(C.relics,g.id)&&!p.relics.some(r=>r.id===g.id))},
 at_court(p,who,me,both,next){this.courted=true;next.push(()=>this.phCourt(who))},
 phCourt(who){const n=this.nation(),b=this.here,foe=Object.keys(this.stance).filter(a=>a!==b).sort((x,y)=>this.between(x,b)-this.between(y,b))[0],bad=this.between(foe,b)<=-1;this.courtFoe=foe;
  this.set_('court',{title:n.ruler.n,art:'throne',big:1,need:[0,1].map(i=>who.includes(i)),text:[{t:n.ruler.line||n.want||n.way,c:'npc'},{t:A('你们在这里说得上话。可以开一次口。','Your word counts for something here. You may ask for one thing.')}],
   opts:this.P.map(p=>[{t:A('求一件好东西','Ask for something fine'),sub:A('用掉一点人情','Spends a little goodwill'),ic:'gift',tag:'gift'},{t:A('请他们到时候来帮忙','Ask them to stand with you at the end'),sub:A('最后一战时会记得','They will remember, at the last battle'),ic:'battle',tag:'march'},
    ...(bad?[{t:A('替{f}说几句好话','Put in a good word for {f}'),a:{f:C.biomes[foe].n},...this.opt(p,'cha',13+this.steep()),sub:A('也许能让两边坐下来','It might bring both sides to the table'),ic:'friend',tag:'peace'}]:[]),{t:A('什么也不求，只是问好','Ask for nothing, just pay your respects'),sub:A('有时候这样最好','Sometimes that’s best'),ic:'path',tag:'thanks'}])})},
 do_court(c,ph){const b=this.here,foe=this.courtFoe;this.open('court',ph.title,'throne');[0,1].forEach(i=>{if(!c[i])return;const p=this.P[i],o=ph.opts[i][c[i].i],me={me:{P:i},ally:{P:1-i},f:C.biomes[foe].n};
   if(o.tag==='gift'){this.say(A('东西是从柜子最里面拿出来的，还带着一点樟脑味。','It comes from the very back of the cupboard, and smells faintly of camphor.'),me,'ok');this.fx(p,'L');this.stand(b,-1)}
   else if(o.tag==='march'){this.flags['march_'+b]=this.count+1;this.say(A('“到时候看吧。”这是这里最重的一种答应。','“We shall see.” Around here that’s the heaviest kind of yes.'),me,'ok')}
   else if(o.tag==='peace'){const r=this.roll(p,'cha',o.dc);this.say(r.ok?A('沉默了很久。“叫他们派个会说话的人来。”','A long silence. “Tell them to send someone who can talk.”'):A('“你们见过他们的桥吗？”这场谈话就这么跑远了。','“Have you seen their bridges?” And off the conversation goes.'),me,r.ok?'ok':'no');if(r.ok){this.relate(foe,b,1);this.stand(foe,1);this.fx(p,'m+2')}}
   else{this.say(A('{me}什么也没要。这让人记住了。','{me} asks for nothing. That gets remembered.'),me,'ok');this.stand(b,1)}})},
 /* at the last battle each nation makes up its mind */
 march(H,hit,v){if(!C.nations)return;const l=Object.keys(this.stance).map(b=>({b,s:this.regard(b)+(this.flags['march_'+b]?2:0),n:C.biomes[b].n,m:this.nation(b).march||{}})),come=l.filter(x=>x.s>=2).sort((a,b)=>b.s-a.s).slice(0,4),away=new Set();
  come.forEach((x,i)=>come.slice(i+1).forEach(y=>{if(!away.has(x.b)&&!away.has(y.b)&&this.between(x.b,y.b)===-3){away.add(x.b);away.add(y.b);H(A('{a}和{b}的人都来了，然后先打了起来。两边都没能走到你们跟前。','{a} and {b} both come, and start fighting each other. Neither reaches you.'),{a:x.n,b:y.n},()=>{},{c:'no'})}}));
  come.filter(x=>!away.has(x.b)).forEach(x=>H(x.m.come||A('{n}的人来了，站满了半边山坡。','The people of {n} have come, and fill half the hillside.'),{n:x.n,v:this.vn},hit(3)));
  const no=l.filter(x=>x.s>=0&&x.s<2&&x.m.stay&&this.visited.includes(x.b));if(no.length){const x=this.pick(no);H(x.m.stay,{n:x.n,v:this.vn},()=>{},{c:'no'})}
  l.filter(x=>x.s<=-3).slice(0,2).forEach(x=>H(x.m.against||A('{n}的旗子出现在对面。他们没忘记你们做过什么。','The banner of {n} appears on the other side. They haven’t forgotten what you did.'),{n:x.n,v:this.vn},()=>{v.hp=Math.min(v.max,v.hp+R(v.max*.04));v.atk*=1.03},{c:'no'}))}
});
/* the goods become keepsakes like any other, but no ordinary shop has them */
for(const b in C.nations||{})for(const g of C.nations[b].goods||[])if(!hasKey(C.relics,g.id))C.relics[g.id]={n:g.n,d:g.d,m:g.m||{},k:g.k||'gem',story:1};
