/* The people of the land: where they are, what they say, what they remember, who they are to each other. Loaded after nations.js.
   C.people = {id: person}, C.knots = [{realm,n,who}]. A person's id starts with the nation. People the host invents get ids x1, x2 ...
   What the game remembers of a person (this.folks[id]):
   m met, heard heard of, h topics heard ('a0' an answer, 't1' a tie), k secret known, about somebody told you about them, l liking -3..3, s scene 'won' 'lost' 'left', went kept you company, say a rumour they will bring up */
const FOLK={
 turns:3,shared:4,live:3,           // exchanges in one visit: alone, both of you with one person; how many more once a live host answers
 here:3,road:100,meet:[35,55,65,65],bystander:40, // most people at one spot in town; chances: somebody lives at a place on the map, somebody comes towards you on the road, a local has a word to say at the edge of a scene
 stay:4,comment:45,                 // days somebody keeps you company; chance of a remark per journey
 close:.6,secrets:2,                // a knot is seen through when you have met this share of its people (or been told about them by the others) and know this many of their secrets
 guests:40,                         // people the host may invent in one game
 town:{tavern:'tavern',market:'shop',temple:'temple',study:'study',arena:'arena',tailor:'tailor',gate:'gate',board:'board'},
 help:{market:'price',tailor:'price',board:'price',temple:'heal',home:'heal',tavern:'heal',study:'check',court:'check',arena:'power',gate:'power',work:'power',road:'road',harbour:'road',camp:'road'}};

/* ---------- cleaning what the host sends ---------- */
/* an answer in a conversation: {say:pair, like:-1|0|1, tells:0|1, fx:'one small word', end:0|1} */
Safe.talk=j=>{if(!j||typeof j!=='object'||Array.isArray(j)||!Array.isArray(j.say)||j.say.length!==2)return null;const N=['me','ally'],say=[Safe.txt(j.say[0],140,N),Safe.txt(j.say[1],460,N)];if(!say[0]||!say[1])return null;
 let fx='';if(typeof j.fx==='string'){const w=Safe.word(j.fx.trim().split(/\s+/)[0]||''),m=w&&w.match(/^([hgmwpr])([+-]\d+)$/),B={h:8,g:15,m:2,w:1,p:1,r:1};if(w==='N')fx=w;else if(m){const v=clamp(+m[2],-B[m[1]],B[m[1]]);if(v)fx=m[1]+(v>0?'+':'')+v}}
 return{say,like:j.like===1||j.like===-1?j.like:0,tells:j.tells===1||j.tells===true?1:0,fx,end:j.end===1||j.end===true?1:0}};
/* a new person: {n,job,see,temper,hi,want,secret,ask:[{q,a}] 1 to 4,at,sex,race,look,tie:[{to,k,t}]} */
Safe.who=w=>{if(!w||typeof w!=='object'||Array.isArray(w))return null;const o={},P=(k,n)=>{o[k]=Safe.pair(w[k],n,[]);return !!o[k]};
 if(!P('n',24)||!P('job',48)||!P('see',220)||!P('temper',60)||!P('want',220)||!P('secret',320))return null;
 const hi=(Array.isArray(w.hi)&&typeof w.hi[0]==='string'?[w.hi]:Array.isArray(w.hi)?w.hi:[]).map(x=>Safe.pair(x&&x.t||x,320,[])).filter(x=>x).slice(0,3);if(!hi.length)return null;o.hi=hi.map(t=>({t}));
 if(!Array.isArray(w.ask))return null;o.ask=w.ask.slice(0,4).map(x=>{const q=x&&Safe.pair(x.q,90,[]),a=x&&Safe.pair(x.a,320,[]);return q&&a?{q,a}:null}).filter(x=>x);if(!o.ask.length)return null;
 o.at=hasKey(FOLK.help,w.at)?w.at:'road';o.sex=['f','m','n'].includes(w.sex)?w.sex:'n';o.race=hasKey(C.races,w.race)?w.race:'human';
 o.look={};if(w.look&&typeof w.look==='object'&&!Array.isArray(w.look))Object.keys(w.look).slice(0,16).forEach(k=>{const v=w.look[k];if(/^[a-zA-Z]{2,12}$/.test(k)&&(Number.isInteger(v)&&v>=0&&v<=9||typeof v==='string'&&/^[a-z0-9]{1,14}$/.test(v)))o.look[k]=v});
 o.tie=(Array.isArray(w.tie)?w.tie:[]).slice(0,3).map(t=>{const p=t&&Safe.pair(t.t,320,[]);return p&&typeof t.to==='string'&&['kin','love','ex','feud','debt','rival','friend','fear','pity','suspects'].includes(t.k)?{to:t.to,k:t.k,t:p}:null}).filter(t=>t);return o};

mix(Game.prototype,{
 folkStart(){this.folks={};this.guests={};this.knots={};this.mate=null;this.conv=[null,null];this.townFolk={};this.spare=[]},
 person(id){if(typeof id!=='string')return null;if(C.people&&hasKey(C.people,id))return C.people[id];if(hasKey(this.guests,id))return this.guests[id];return this.main&&id===this.villainId()?this.villainSheet():this.mainFolk().find(p=>p.id===id)||null},
 realmOf(id){const b=hasKey(this.guests,id)?this.guests[id].realm:id.split('_')[0];return hasKey(C.biomes,b)?b:this.here}, // people of the main story are at home wherever it takes you
 fk(id){return hasKey(this.folks,id)?this.folks[id]:this.folks[id]={m:0,heard:0,h:[],k:0,l:0,s:null,went:0,say:null}},
 seen(id,k){return hasKey(this.folks,id)?this.folks[id][k]:0},
 /* for the codex: everybody met or heard of */
 get folk(){const o={};for(const id in this.folks){const f=this.folks[id];if(f.m||f.heard)o[id]={met:!!f.m,like:f.l,heard:f.h.filter(x=>x[0]==='a').map(x=>+x.slice(1)),ties:f.h.filter(x=>x[0]==='t').map(x=>+x.slice(1)),told:!!f.k,scene:f.s,took:Object.keys(this.took[id]||{}).filter(x=>/^\d+$/.test(x)).map(x=>+x),realm:this.realmOf(id)}}return o},
 get knotsKnown(){return Object.keys(this.knots).map(i=>({i:+i,s:this.knots[i]}))},

 /* ============ where everybody is: stable for the whole act ============ */
 placeFolk(){
  this.townFolk={};this.spare=[];const b=this.here,all=C.people||{},ids=Object.keys(all).filter(id=>this.realmOf(id)===b).concat(Object.keys(this.guests).filter(id=>this.guests[id].realm===b));
  /* a friend from another nation who has somebody here may be visiting */
  const away=Object.keys(this.folks).filter(id=>this.folks[id].m&&this.realmOf(id)!==b&&this.folks[id].l>=1&&this.person(id).tie.some(t=>this.person(t.to)&&this.realmOf(t.to)===b));if(away.length&&this.ch(60))ids.push(this.pick(away));
  /* one knot of people is in front this time: the one you are deepest in, small ones first */
  const ks=(C.knots||[]).map((k,i)=>({k,i,n:k.who.filter(x=>this.person(x)).length,m:k.who.filter(x=>this.seen(x,'m')).length})).filter(x=>x.k.realm===b&&this.knots[x.i]!==2).sort((x,y)=>y.m/y.n-x.m/x.n||x.n-y.n),front=ks.length?(ks[0].m?ks[0]:this.pick(ks.slice(0,3))).k.who:[];
  const near=id=>front.includes(id)?this.seen(id,'m')?2.6:3.2:this.seen(id,'m')?2.4:this.person(id).tie.some(t=>this.seen(t.to,'m'))||this.seen(id,'heard')||(C.knots||[]).some((k,i)=>this.knots[i]===1&&k.who.includes(id))?2:0,w={};ids.forEach(id=>{w[id]=near(id)*30+this.int(0,30)});
  const out=[];ids.sort((x,y)=>w[y]-w[x]||(x<y?-1:1)).forEach(id=>{const at=this.realmOf(id)===b?FOLK.town[this.person(id).at]:null;if(at){const l=this.townFolk[at]=this.townFolk[at]||[];if(l.length<FOLK.here)l.push(id)}else out.push(id)});
  this.spare=out;this.map.nodes.forEach(n=>this.peopleAt(n))},
 quiet(n){return['town','main','danger','lair','curio'].includes(n.k)},
 peopleAt(n){n.folk=[];if(this.spare.length&&!this.quiet(n)&&this.ch(FOLK.road))n.folk=this.spare.splice(0,this.ch(50)?2:1)},
 /* who you may run into on the way: somebody not placed anywhere, those you have a thread to first */
 passer(){const l=this.spare.length?this.spare:[].concat(...Object.values(this.townFolk));return l.find(id=>!this.seen(id,'m')&&this.person(id).tie.some(t=>this.seen(t.to,'m')))||l.find(id=>!this.seen(id,'m'))||null},
 /* a local at the edge of a scene, with one line */
 /* somebody to talk to at the edge of a scene that has no onlooker with a line of their own */
 beside(e){return e.c==='beast'||this.away?null:this.passer()||this.pick(Object.keys(this.folk).filter(x=>this.seen(x,'m')&&this.realmOf(x)===this.here&&!(this.mate&&this.mate.id===x)&&this.moreToSay(x)).concat(null))},
 bystander(){if(!this.world||this.away||!this.ch(FOLK.bystander))return null;const id=this.passer();if(!id)return null;const p=this.person(id),f=this.fk(id);f.hi=f.hi||{};if(f.hi[0])return null;f.heard=1;f.hi[0]=1;f.at=f.at||this.spotName();return{t:p.n[0].includes(p.job[0].slice(-2))||p.n[1].includes(p.job[1])?A('站在旁边看的是{n}：{h}','Looking on is {n}: {h}'):A('站在旁边看的是{n}（{j}）：{h}','Looking on is {n} ({j}): {h}'),a:{n:p.n,j:p.job,h:p.hi[0].t},id}},
 /* somebody new, from the host. They live here from now on */
 addWho(x){const w=Safe.who(x),k=Object.keys(this.guests);if(!w||!this.map||k.length>=FOLK.guests||k.some(id=>this.guests[id].n[0]===w.n[0]))return;const id='x'+(k.length+1);w.id=id;w.tier=1;w.realm=this.here;w.tie=w.tie.filter(t=>this.person(t.to));this.guests[id]=w;
  const at=FOLK.town[w.at],l=this.map.nodes.filter(n=>n.open&&!n.done&&n.folk&&!this.quiet(n)&&n.id!==this.map.at);if(at||!l.length){const q=this.townFolk[at||'tavern']=this.townFolk[at||'tavern']||[];q.unshift(id)}else this.pick(l).folk.unshift(id)},

 /* ============ whom to talk to ============ */
 PASS:Object.assign({court:A('官署','the halls of office'),work:A('一间作坊','a workshop'),home:A('一户人家','somebody’s house')},{}),
 phFolk(lists,road){const l=lists.map(x=>(x||[]).filter(id=>this.person(id)&&(!this.seen(id,'m')||this.moreToSay(id))).slice(0,FOLK.here));if(!l[0].length&&!l[1].length)return;
  const o0=road&&this.person(l[0][0]||l[1][0]),way=!o0||['road','gate','camp','harbour'].includes(o0.at)?null:this.PASS[o0.at]||this.SPOTS[FOLK.town[o0.at]];
  this.set_('folk',{title:way?A('路过{p}','Passing {p}'):road?A('迎面来了一个人','Somebody on the Road'):A('这里有人','People Here'),ta:{p:way},art:'folk',need:l.map(x=>x.length>0),text:[{a:{p:way},t:way?this.once([A('你们路过{p}。里头有个人抬起头来，看了看你们。','You pass {p}. Somebody inside looks up at you.'),A('{p}的门开着，有人在里头忙。','The door is open as you pass {p}, and somebody is busy inside.'),A('你们在{p}门口躲了一会儿风。里头的人招了招手。','You stop by {p} to get out of the wind. The person inside waves.')],1):road?this.once([A('路上迎面来了一个人，走近时放慢了脚步。','Somebody is coming the other way, and slows down as you draw near.'),A('前头路边有个人，看见你们，挪了挪包袱，让出半块石头。','There’s somebody by the road up ahead, who moves a bundle over and makes room on the rock.'),A('有个人跟你们走了同一段路，走着走着就并了排。','Somebody has been going your way for a while, and by now you’re walking side by side.')],1):this.once([A('有几个人在这里过自己的日子。想和谁说说话？','A few people are here, getting on with their lives. Anybody you’d like to talk to?'),A('不赶时间的话，这儿有人。','If you’re in no hurry, there are people here.'),A('有人在忙，有人在假装忙。','Some are busy. Some are pretending to be.'),A('你们坐下歇脚，旁边的人也在歇。','You sit down for a rest. So have some others.'),A('这儿的人看了你们一眼，又看了一眼。','The people here look at you, and then look again.')],1)}],
   opts:l.map(x=>[...x.map(id=>{const p=this.person(id),f=this.fk(id);return f.m?{t:A('{n}（{j}）','{n} ({j})'),sub:f.l>=2?A('见到你们，眼睛亮了一下','Lights up at the sight of you'):f.l<=-2?A('假装没看见你们','Pretends not to have seen you'):p.temper,a:{n:p.n,j:p.job},who:id,known:true,ic:'friend'}:{t:p.see,sub:f.heard?A('你们听说过这个人','You’ve heard of this one'):A('还不认识','You haven’t met'),who:id,known:false,ic:'friend'}}),{t:A('不打扰了，继续走','Leave them to it, and move on'),tag:'leave',ic:'path'}])})},
 chatRep(){this.open('talk',A('说说话','Talking'),'folk');this.rep.same=1},
 do_folk(c,ph){const id=[0,1].map(i=>c[i]&&ph.opts[i][c[i].i].who||null),both=!!id[0]&&id[0]===id[1];if(!id[0]&&!id[1])return;this.chatRep();
  const conv=x=>({id:x,n:both?FOLK.shared:FOLK.turns,liked:0,live:0,said:[]});
  if(both){const o=conv(id[0]);this.conv=[o,o];this.dm('same');this.greet(o,2)}else this.conv=[0,1].map(i=>{if(!id[i])return null;const o=conv(id[i]);this.greet(o,i);return o});this.q.unshift(()=>this.phTalk())},
 /* one line of a conversation. by: 'them', or the player who speaks */
 line(v,by,t,a){this.rep.lines.push({k:'said',id:v.id,by,t,a:a||{}});v.said.push({by,t,a:a||{}})},
 greet(v,i){const id=v.id,p=this.person(id),f=this.fk(id),new_=!f.m;if(v.meet)return this.line(v,'them',(p.hi.find(h=>h.when&&this.hold(h.when))||p.hi[0]).t);if(f.m&&this.day-(f.on||0)>2&&!(this.mate&&this.mate.id===id))this.say(A('{n}，{j}，你们在{p}认识的。','{n}, {j}. You met here: {p}.'),{n:p.n,j:p.job,p:f.at||C.biomes[this.realmOf(id)].n},'recall');f.on=this.day;if(!f.m){f.m=f.heard=1;const ck=Object.keys(this.cast).find(k=>C.cast[k].n[0]===p.n[0]);f.at=f.at||ck&&this.cast[ck].at||this.spotName();const r=this.regard(this.here);f.l=clamp(f.l+(r>=3?1:r<=-3?-1:0),-3,3);this.rep.lines.push({k:'know',id});this.exp(.5);this.knot(id);if(p.about)this.say(A('{n}和这件事的关系：{x}','What {n} has to do with it: {x}'),{n:p.n,x:p.about},'fact')}
  /* a greeting is said once. After their own scene they start with that */
  f.hi=f.hi||{};const l=p.hi.map((h,k)=>({h,k})).filter(x=>!f.hi[x.k]&&(!x.h.when||this.hold(x.h.when,i===2?null:this.P[i]))).sort((a,b)=>(b.h.when||[]).length-(a.h.when||[]).length);
  const own=f.s&&!f.sd&&p.again&&!Array.isArray(p.again)&&Array.isArray(p.again[f.s])?p.again[f.s]:null,dn=own||(f.s&&!f.sd&&p.scene?this.once(this.DONE[f.s]||this.DONE.left):null);if(f.s)f.sd=1;if(dn)this.line(v,'them',dn,{e:p.scene.t});
  else if(l.length){f.hi[l[0].k]=1;this.line(v,'them',l[0].h.t)}else this.line(v,'them',this.once(new_?this.FIRST:this.AGAIN,1));
  const w=f.say&&this.once([f.say.t])?this.once(f.say.s?[A('“{rumor}听说是你们俩帮的忙。”','“{rumor} I hear you two had a hand in it.”'),A('“{rumor}谢谢你们。这话早该有人跟你们说。”','“{rumor} Thank you. Somebody should have said so before now.”')]:[A('“是你们吧？{rumor}。”','“That was you, wasn’t it? {rumor}.”'),A('“我听说了，{rumor}。在我这儿，你们不用排队。”','“I heard that {rumor}. You needn’t queue, not here.”'),A('“{rumor}？那就是自己人。”','“{rumor}? Then you’re among friends.”')]):null;if(!w)f.say=null;if(f.say){this.line(v,'them',w,{rumor:{t:this.inq(f.say.t),a:f.say.a}});f.say=null}},

 /* the first real talk with somebody whose greeting you have already overheard */
 FIRST:[A('“刚才就看见你们了。过来坐。”','“I saw you a moment ago. Come and sit down.”'),A('“你们不是本地人吧？说吧，什么事？”','“You’re not from here, are you? Well, what is it?”'),A('“找我？真找我？”','“Me? Are you sure you mean me?”'),A('“站着说累不累？这儿有地方。”','“Isn’t it tiring, talking on your feet? There’s room here.”')],
 DONE:{won:[A('“还记得上回那件事吧？我记得。你们不来，我现在还站在那儿发愁。”','“You remember that business the other day? So do I. If you hadn’t come, I’d still be standing there worrying.”'),A('“那件事以后，我睡得好多了。还没谢你们呢。”','“I’ve slept better since that business was settled. I never did thank you.”'),A('“我跟人讲了你们帮忙那回，讲得比真的还好听。你们别拆穿我。”','“I’ve been telling people how you helped me. It’s better when I tell it. Don’t give me away.”'),A('“上回那件事，多亏了你们。坐，这顿算我的。”','“That was good of you, the other day. Sit down. This one’s on me.”')],lost:[A('“上回那件事……算了，不怪你们。我后来自己想了个办法，也没想好。”','“That business of mine... never mind, I don’t blame you. I tried something on my own afterwards. That didn’t work either.”'),A('“那回没成，可你们来了。这个我记着。”','“It didn’t work out, that time. But you did come. I haven’t forgotten that.”')],left:[A('“上回话说到一半，你们走得挺急。没事，我还在想。”','“You left in a hurry, last time. It’s all right. I’m still thinking about it.”'),A('“我那件事，自己凑合着办了。你们忙你们的。”','“I’ve managed, more or less, with that business of mine. You’ve got your own things to see to.”')]},
 AGAIN:[A('“又是你们。坐。”','“You two again. Sit.”'),A('“我就猜你们还会来。”','“I had a feeling you’d be back.”'),A('“哟，还活着。”','“Well. Still alive.”'),A('“刚想起你们，你们就到了。”','“I was just thinking of you, and here you are.”'),A('“这回又想问什么？”','“What is it this time?”'),A('“你们的鞋，比上次更破了。”','“Your boots look worse than last time.”'),A('“别站着，挡光。”','“Don’t stand there. You’re in my light.”'),A('“说吧，我听着，手不停就是了。”','“Go on, I’m listening. I just won’t stop working.”'),A('“你们俩还没走散呢？好。”','“Still together, you two? Good.”'),A('“今天可以多聊两句。”','“I’ve got a little longer today.”')],
 /* ============ talking ============ */
 topics(i){const v=this.conv[i],p=this.person(v.id),f=this.fk(v.id),o=[];
  const big=v.meet||p.about,id0=v.id;if(v.n>0){const ab=x=>this.about_(id0,x),l0=(p.ask||[]).map((x,j)=>[x,j]).filter(([x,j])=>!f.h.includes('a'+j)&&this.hold(x.when,this.P[i])),l1=l0.filter(([x])=>{const q=ab(x);return !q||this.known_(v,q)}),l=l1.length>1?l1:l0;(big?l.filter(q=>q[0].when).concat(l.filter(q=>!q[0].when)):l).forEach(([x,j])=>{if(o.length<(big?5:4)&&!f.h.includes('a'+j)&&this.hold(x.when,this.P[i]))o.push(Object.assign({t:x.q,tag:x.show?'show':'ask',key:'a'+j,new:!!x.when,ic:'study'},x.show?{note:x.show}:ab(x)?{sub:A('{n}，{j}','{n}, {j}'),a:{n:this.person(ab(x)).n,j:this.person(ab(x)).job}}:{}))});
   (p.tie||[]).forEach((x,j)=>{const q=this.person(x.to);if(o.length<(big?6:5)&&q&&this.known_(v,x.to)&&!f.h.includes('t'+j))o.push({t:A('那{n}呢？','What about {n}?'),sub:A('{n}，{j}','{n}, {j}'),a:{n:q.n,j:q.job},tag:'tie',key:'t'+j,to:x.to,ic:'friend'})})}
  if(p.scene&&!f.s)o.push({t:A('{n}好像有心事','{n} has something on their mind'),a:{n:p.n},sub:p.want,tag:'scene',ic:'story'});
  if(f.s==='won'&&!this.mate&&!f.went&&(p.mate||!this.mainFolk().includes(p)))o.push({t:A('一起走几天吧','Walk with us for a few days'),sub:this.HELP[FOLK.help[p.at]||'heal'],tag:'join',ic:'path'});
  o.push({t:A('先告辞了','Say goodbye'),tag:'leave',ic:'path'});return o},
 /* whom a question is about, if it names somebody this person has ties to; and whether you can know that name: you have met them, or it has come up in this very talk */
 about_(id,x){const p=this.person(id);return (p.tie||[]).map(t=>t.to).concat(x.tells||[]).find(q=>q!==id&&this.person(q)&&(x.q[0].includes(this.person(q).n[0])||x.q[1].includes(this.person(q).n[1])))||null},
 known_(v,id){const n=this.person(id).n;return !!this.seen(id,'m')||v.said.some(s=>s.by==='them'&&(s.t[0].includes(n[0])||s.t[1].includes(n[1])))},
 phTalk(){const v=this.conv,tp=[0,1].map(i=>v[i]?this.topics(i):[]);
  [0,1].forEach(i=>{if(v[i]&&!(v[i].live&&v[i].n>0)&&tp[i].every(o=>o.tag==='leave')){v[i]=null;tp[i]=[]}});if(!v[0]&&!v[1])return; // nothing left to ask: no list with only a goodbye in it
  this.set_('talk',{title:A('说说话','Talking'),art:'folk',need:v.map(c=>!!c),with:v.map(c=>c&&c.id),said:v.map(c=>c?c.said.slice():[]),turns:v.map(c=>c?c.n:0),opts:tp,own:v.map(c=>!!c&&c.n>0),...(v.some(c=>c&&c.meet)?{meet:1}:{}),...(v.some(c=>c&&this.mainFolk().some(p=>p.id===c.id))?{main:1}:{})})},
 do_talk(c,ph){if([0,1].some(i=>c[i]&&(c[i].i===99||ph.opts[i][c[i].i].tag!=='leave')))this.chatRep();const v=this.conv.slice(),shared=!!v[0]&&v[0]===v[1],at=i=>c[i]&&c[i].i!==99?ph.opts[i][c[i].i]:{},twin=shared&&!!at(0).key&&at(0).key===at(1).key;let scene=null;
  for(const i of [0,1]){if(!c[i]||(twin&&i===1))continue;const o=at(i);
   if(c[i].i===99)this.chat(i,v[i],c[i]);else if(o.key){if(v[i].n>0)v[i].n--;this.answer(v[i],o.key,i)}
   else if(o.tag==='scene')scene={id:v[i].id,who:shared?[0,1]:[i]};
   else if(o.tag==='join'){this.join(v[i].id);this.conv[i]=null;if(shared)this.conv=[null,null]}else this.conv[i]=null}
  if(twin){this.dm('same');this.quest('meld')}const next=[];
  if(scene){scene.who.forEach(i=>{this.conv[i]=null});next.push(()=>this.phStory(this.sceneFor(scene.id),'story',{need:[0,1].map(i=>scene.who.includes(i)),res:scene.id}))}
  next.push(()=>this.phTalk());this.q.unshift(...next)},
 /* a topic from the list: an answer, or what they say about somebody else */
 answer(v,k,i,x){const id=v.id,p=this.person(id),f=this.fk(id),j=+k.slice(1),tie=k[0]==='t',o=tie?p.tie[j]:p.ask[j];if(!f.h.includes(k))f.h.push(k);
  if(!x){if(tie)this.line(v,i,A('那{n}呢？','What about {n}?'),{n:this.person(o.to).n});else this.line(v,i,o.q)}const wh=!tie&&o.tells&&o.tells!==id&&!this.seen(o.tells,'m')&&this.person(o.tells);if(wh)this.line(v,'them',A('{x}（说的是{n}，{j}。）','{x} (This is about {n}, {j}.)'),{x:o.a,n:wh.n,j:wh.job});else this.line(v,'them',tie?o.t:o.a); // whose secret it is, in the same breath
  (p.tie||[]).forEach(t=>{if(this.person(t.to))this.fk(t.to).heard=1});if(tie){this.fk(o.to).about=1;const w=this.whereIs(o.to);if(w)this.line(v,'them',A('“现在去找的话，多半在{p}。”','“You’ll most likely find them here: {p}.”'),{p:w})}if(!tie&&o.tells&&this.person(o.tells))this.fk(o.tells).about=1;if(!tie&&o.tells&&this.person(o.tells))this.learnSecret(o.tells,id);if(!tie&&o.fx){const was=this.cur;this.cur=id;this.fx(this.P[i],o.fx);this.cur=was}if(!tie&&o.learned)this.fact(o.learned);this.knot(id);this.exp(.5)},
 /* where somebody can be found right now, if they are about. Being told opens the place on the map */
 whereIs(id){for(const at in this.townFolk)if(this.townFolk[at].includes(id))return{t:A('{t}，{p}','{t}, {p}'),a:{t:this.town.n,p:this.SPOTS[at]}};const n=this.map&&this.map.nodes.find(n=>!n.done&&n.folk&&n.folk.includes(id));if(!n||n.k==='friend')return null;if(!n.open){n.open=n.isNew=true}n.fog=false;return n.t},
 SPOTS:{tavern:A('酒馆','the tavern'),shop:A('市集','the market'),temple:A('神殿','the temple'),study:A('图书馆','the library'),arena:A('竞技场','the arena'),tailor:A('裁缝铺','the tailor’s'),gate:A('城墙','the town wall'),board:A('委托板','the notice board')},
 /* own words. With a host: the host's answer. Without: whatever this person has to say that fits the words best */
 chat(i,v,c){const id=v.id,p=this.person(id),f=this.fk(id),j=c.j;this.P[i].n.own++;this.quest('own2');this.line(v,i,A('“{x}”','“{x}”'),{x:c.x});
  if(j){if(!v.live){v.live=1;v.n+=FOLK.live}v.n=j.end?0:Math.max(0,v.n-1);this.line(v,'them',j.say,{me:{P:i},ally:{P:1-i}});if(j.like&&!v.liked){v.liked=1;this.warm(id,j.like)}if(j.tells&&!p.villain&&(f.l>=1||f.s==='won'))this.learnSecret(id,id);if(j.fx)this.fx(this.P[i],j.fx);return}
  if(v.n>0)v.n--;const k=this.fits(p,f,c.x,this.P[i]);if(k)return this.answer(v,k,i,c.x);
  const r=this.smallTalk(id,p,f,c.x,i);this.line(v,'them',r.t,Object.assign({n:p.n,j:p.job},r.a));if(r.bye){v.n=0}},
 fits(p,f,x,P){const s=x.toLowerCase(),words=t=>{const l=[];(t[0].match(/[\u4e00-\u9fff]+/g)||[]).forEach(z=>{for(let i=0;i<z.length-1;i++){const g=z.slice(i,i+2);if(!/[你我他她的了是吗呢什么怎这那]/.test(g))l.push(g)}});return l.concat((t[1].toLowerCase().match(/[a-z]{4,}/g)||[]).filter(w=>!/^(what|when|where|which|your|with|that|this|have|does|about|there|their|they|from|would|could)$/.test(w)))};
  let best=null,top=1;const see=(k,n)=>{if(n>top){top=n;best=k}};
  (p.tie||[]).forEach((t,j)=>{const q=this.person(t.to);if(q&&(s.includes(q.n[0].toLowerCase())||s.includes(q.n[1].toLowerCase())))see('t'+j,10)});
  (p.ask||[]).forEach((a,j)=>{if(!this.hold(a.when,P))return;const n=new Set(words(a.q).filter(w=>s.includes(w))).size;if(n)see('a'+j,n*2+(f.h.includes('a'+j)?0:1))});return best},
 warm(id,n){const f=this.fk(id),o=f.l;f.l=clamp(o+n,-3,3);if(f.l!==o)this.rep.lines.push({k:'like',id,v:f.l-o,s:f.l})},

 /* ============ secrets, scenes, the web ============ */
 learnSecret(id,by){const f=this.fk(id);f.heard=1;if(f.k)return;f.k=1;this.rep.lines.push({k:'told',id,by});this.exp(1);this.knot(id)},
 knot(id){(C.knots||[]).forEach((k,i)=>{if(!k.who.includes(id)||this.knots[i]===2)return;const l=k.who.filter(x=>this.person(x)),know=l.filter(x=>this.seen(x,'k')).length,sides=l.filter(x=>this.seen(x,'k')||(this.seen(x,'h')||[]).length).length;
   if(l.length&&know>=FOLK.secrets&&l.filter(x=>this.seen(x,'m')||this.seen(x,'about')).length>=Math.ceil(l.length*FOLK.close)){this.knots[i]=2;this.rep.lines.push({k:'knot',i,s:2});this.fx(this.P[0],'2m+3 2f+1 N &'+k.realm+'+1');this.exp(6)}else if(sides>=2&&!this.knots[i]){this.knots[i]=1;this.rep.lines.push({k:'knot',i,s:1})}})},
 sceneFor(id){const p=this.person(id),s=p.scene;return{id,a:s.a||'house',c:{court:'noble',market:'merch',tailor:'merch',study:'sage',temple:'sage',road:'rogue'}[p.at]||(p.look&&+p.look.age===1&&+p.look.height===1?'kid':'folk'),t:s.t,x:s.x,o:s.o,r:s.r,won:s.won,lost:s.lost,res:1}},
 /* what people say about it afterwards. The written rumours each belong to one of the options, and this is true whichever it was */
 goodTurn(id){const n=this.person(id).n;return['{w}帮了'+n[0]+'一个忙','{w} did '+n[1]+' a good turn']},
 afterScene(id){const p=this.person(id),f=this.fk(id),r=this.result[id];f.s=r||'left';
  if(r==='won'){this.warm(id,2);this.web(id);if(this.ch(50))this.stand(this.realmOf(id),1);if(!f.k&&!(p.ask||[]).some(a=>a.tells===id)){this.say(p.secret,{},'npc');this.learnSecret(id,id)}}else if(r==='lost')this.warm(id,-1)},
 /* those who love them thank you for it, those who can't stand them don't */
 web(id){const p=this.person(id),r=p.scene&&(p.scene.won||this.result[id]==='won'&&this.goodTurn(id)),on={},all=C.people||{},back=(q,l)=>l.forEach(t=>{if(t.to===id)on[q]=t.k});(p.tie||[]).forEach(t=>{on[t.to]=t.k});for(const q in all)back(q,all[q].tie||[]);for(const q in this.guests)back(q,this.guests[q].tie);
  for(const q in on){const v={kin:1,friend:1,love:1,pity:1,feud:-1,rival:-1}[on[q]]||0;if(q===id||!v||!this.person(q))continue;const f=this.fk(q);f.l=clamp(f.l+v,-3,3);if(r&&v>0)f.say=p.scene.won?{t:p.scene.won,s:1,a:{me:{P:2}}}:{t:r,a:{w:{P:2}}}}},

 /* ============ company on the road ============ */
 join(id){const p=this.person(id);this.fk(id).went=1;this.mate={id,till:this.day+FOLK.stay,help:FOLK.help[p.at]||'heal'};this.say(A('{n}回屋拿了一个包袱，出来时连鞋都换好了。','{n} goes in for a bundle, and comes out with walking shoes already on.'),{n:p.n},'ok');this.rep.lines.push({k:'mate',id,s:1})},
 mateRoad(){const m=this.mate;if(!m)return;const p=this.person(m.id),f=this.fk(m.id);if(this.day>m.till){this.mate=null;this.say(A('{n}在路口停下，说自己该回去了。走出很远，又回头挥了挥手。','{n} stops at a crossroads and says it’s time to go home. A long way off, they turn and wave.'),{n:p.n});this.rep.lines.push({k:'mate',id:m.id,s:0});return}
  if(m.help==='heal')this.fx(this.P[0],'2h+6');if(!this.ch(FOLK.comment))return;const j=(p.ask||[]).findIndex((a,j)=>!f.h.includes('a'+j)&&this.hold(a.when));
  if(j<0){this.log(A('{n}走在旁边，哼着一首只会一半的歌。','{n} walks along, humming a song they only half know.'),{n:p.n});return}
  this.log(A('走着走着，你们和{n}聊了起来。','Somewhere along the way you get talking with {n}.'),{n:p.n});this.answer({id:m.id,said:[]},'a'+j,this.int(0,1))},
 mateIs(k){return !!this.mate&&this.mate.help===k},
 friendsHere(){return Object.keys(this.folks).filter(id=>this.folks[id].l>=2&&this.person(id)&&this.realmOf(id)===this.here).length},

 /* ============ at the end ============ */
 folkStand(H){Object.keys(this.folks).filter(id=>this.folks[id].s==='won'&&this.person(id)&&!this.mainFolk().some(p=>p.id===id)).sort((a,b)=>this.folks[b].l-this.folks[a].l||(a<b?-1:1)).slice(0,2).forEach(id=>{const p=this.person(id);H(p.stand||this.once([A('{n}（{j}）来了，手里拿着干活用的家伙，站到了你们旁边。','{n}, {j}, has come with the tools of the trade, and stands beside you.'),A('{n}（{j}）从后头挤上来，喘着气：“没来晚吧？”','{n}, {j}, pushes through from the back, out of breath. “I’m not late, am I?”'),A('{n}（{j}）也来了，没说话，冲你们点了点头。','{n}, {j}, has come too, says nothing, and gives you a nod.')],1),{n:p.n,j:p.job},()=>this.P.forEach(q=>{q.st.sh=(q.st.sh||0)+this.z(3)}),{id})})},
 folkAfter(max,c){const l=[];for(const id in this.folks){const f=this.folks[id],p=this.person(id);if(!p||!f.m)continue;const o=(p.late||[]).filter(x=>x.when?this.hold(x.when):f.h.length>0).map(x=>({x,n:x.when?x.when.length:0})).sort((a,b)=>b.n-a.n)[0];if(o)l.push({id,t:o.x.t,n:max?f.h.length*2+(f.s?4:0)+(f.went?6:0)+Math.abs(f.l):o.n*2+(f.s?4:0)+Math.abs(f.l)})}
  l.sort((a,b)=>b.n-a.n||(a.id<b.id?-1:1)).slice(0,max||6).forEach(o=>this.rep.lines.push({k:'say',t:o.t,a:{me:{P:0},ally:{P:1}},c:c||'after',id:o.id,from:this.person(o.id).n}))},

 /* everything the host needs to speak as this person to player i */
 sheetOf(id,i){const p=this.person(id),f=this.fk(id),v=this.conv[i||0];if(!p)return null;return{id,n:p.n,job:p.job,sex:p.sex,race:p.race,at:p.at,realm:this.realmOf(id),see:p.see,temper:p.temper,want:p.want,secret:p.secret,met:!!f.m,like:f.l,scene:f.s,told:!!f.k,maySecret:!p.villain&&(f.l>=1||f.s==='won'),villain:p.villain?1:0,about:p.about||null,goal:this.goal(),
   heard:(p.ask||[]).filter((a,j)=>f.h.includes('a'+j)).map(a=>({q:a.q,a:a.a})),unheard:(p.ask||[]).filter((a,j)=>!f.h.includes('a'+j)&&this.hold(a.when,this.P[i||0])).map(a=>({q:a.q,a:a.a})),
   ties:(p.tie||[]).filter(t=>this.person(t.to)).map(t=>{const q=this.person(t.to),b=(q.tie||[]).find(x=>x.to===id);return{to:t.to,n:q.n,job:q.job,k:t.k,t:t.t,back:b?{k:b.k,t:b.t}:null}}),rumours:this.deeds.slice(-6).map(d=>({t:d.r,a:{w:d.w.length>1?{P:2}:{P:d.w[0]}}})),said:v&&v.id===id?v.said.slice():[],turns:v&&v.id===id?v.n+(v.live?0:FOLK.live):FOLK.turns+FOLK.live}},

 HELP:{price:A('会砍价：东西便宜一成','Knows how to haggle: things cost a tenth less'),heal:A('会照顾人：路上每天恢复一些生命','Looks after people: a little health back on every journey'),check:A('见多识广：检定 +1','Has seen a thing or two: +1 to checks'),power:A('力气大：威力 +2','Strong: +2 power'),road:A('认得路：少遇到埋伏','Knows the roads: fewer ambushes')},
/* what people type first, in both languages, spelled any way. Each kind: [test on the words, answers]. {w} what they want, {q} somebody they are tied to, {tq} what they say about them */
 smallTalk(id,p,f,x,i){
  const s=' '+x.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9\u4e00-\u9fff]+/g,' ').trim()+' ',KEY=['what','want','doing','help','secret','name','thanks','thank','stupid','idiot','joke','hello','hungry','where','place','happy','news','need','love','sorry','know','work','goodbye','weather','family','friend','villain','trouble','funny','story'];
  /* one letter off still counts */
  const near=(a,b)=>{if(a===b)return true;if(a.length<4||Math.abs(a.length-b.length)>1)return false;let k=0;while(k<a.length&&a[k]===b[k])k++;const r=(p,q)=>a.slice(k+p)===b.slice(k+q);return r(1,1)||r(1,0)||r(0,1)||(a[k]===b[k+1]&&a[k+1]===b[k]&&a.slice(k+2)===b.slice(k+2))};
  const z=' '+s.trim().split(' ').map(w=>/^[a-z]+$/.test(w)&&w.length>3?KEY.find(k=>k===w)||KEY.find(k=>k.length===w.length&&k.split('').sort().join()===w.split('').sort().join())||KEY.find(k=>near(w,k))||w:w).join(' ')+' ',has=(...l)=>l.some(q=>q.test(z)),say=(l,a,o)=>Object.assign({t:l[hash(x+id+f.h.length)%l.length],a:a||{}},o),S=this.SMALL,clip=(t,L)=>t.replace(L?/[.!]$/:/[。！]$/,''),want=[clip(p.want[0],0),clip(p.want[1],1)];
  const ties=(p.tie||[]).filter(t=>this.person(t.to)),tie=ties.length?ties[hash(x+id)%ties.length]:null,q=tie&&this.person(tie.to),who=Object.keys(C.people||{}).concat(Object.keys(this.guests)).find(k=>{const o=this.person(k);return k!==id&&(z.includes(o.n[0].toLowerCase())||new RegExp(' '+o.n[1].toLowerCase().replace(/[^a-z ]/g,'')+' ').test(z))});
  if(who){const o=this.person(who),b=(o.tie||[]).some(t=>t.to===id)||o.at===p.at&&this.realmOf(who)===this.realmOf(id);this.fk(who).heard=1;return say(b?S.near:this.realmOf(who)===this.realmOf(id)?S.town:S.far,{o:o.n,oj:o.job,r:C.biomes[this.realmOf(who)].n})}
  const m=this.v.nm,said=z.includes(m[0].toLowerCase())||z.includes(m[1].toLowerCase());if(said||has(/ villain /,/首领|坏人|幕后/))return say(S.villain,{v:said?m:this.vn});
  if(has(/ (stupid|idiot|dumb|ugly|shut up|moron|fool|hate you|you suck|smelly) /,/笨|蠢|丑|滚|傻|讨厌你|闭嘴|白痴|难看/))return say(f.l>=2?S.insultFriend:S.insult);
  if(has(/ (thanks|thank|thx|ty|cheers) /,/谢/))return say(S.thanks);
  if(has(/ (goodbye|bye|see you|farewell) /,/再见|拜拜|回头见|先走/))return say(S.bye,{},{bye:1});
  if(has(/ secret /,/秘密|瞒着/))return f.k?say(S.known):say(tie?S.secret:S.secretAlone,{q:q&&q.n});
  if(has(/(can|may|could|let) (i|we|me|us) .*help/,/ help you /,/ need .*help/,/ (any )?trouble /,/ whats wrong /,/帮你|帮忙|帮到|需要帮|能帮|有麻烦|怎么了|出什么事/))return p.scene&&!f.s?say(S.helpScene,{w:want}):say(S.help,{w:want});
  if(has(/ what (do|did|would) you (want|need|wish|like)/,/ (want|need|wish|dream)/,/想要|愿望|心愿|缺什么|想干|梦想|需要什么/))return say(S.want,{w:want});
  if(has(/ (joke|funny|make me laugh) /,/笑话|搞笑|逗我|好笑/))return say(S.joke);
  if(has(/ (are you up to|what .*doing|you up to|how is work|hows work|busy|work) /,/在干|干嘛|干什么|做什么|忙什么|忙吗|在忙|干啥|工作/))return say(S.doing);
  if(has(/ (who are you|who r u|who you|your name|what is your name|whats your name|about yourself|what do you do) /,/ name /,/你是谁|叫什么|怎么称呼|介绍|你谁|名字/))return say(S.who,{e:p.temper});
  if(has(/ (how are you|how r u|how you|hows it going|how is it going|hows life|you ok|are you ok|are you happy|you alright|happy) /,/你好吗|还好吗|过得|最近怎|怎么样|开心|高兴吗|身体/))return say(f.l<=-1?S.howCold:S.how,{e:p.temper,w:want});
  if(has(/ (friend|friends|family|married|wife|husband|brother|sister|mother|father|children|kids) /,/朋友|家人|家里|结婚|老婆|老公|兄弟|姐妹|妈妈|爸爸|孩子|亲人/)&&tie){this.fk(tie.to).heard=1;return say(S.kin,{q:q.n,tq:tie.t})}
  if(has(/ (love you|like you|marry me|beautiful|cute|pretty|handsome) /,/喜欢你|爱你|嫁给|娶|好看|可爱|漂亮|帅/))return say(S.love);
  if(has(/ (where am i|where are we|what is this place|this place|where) /,/这是哪|这里是|什么地方|在哪|这地方/)){const n=this.nation(this.realmOf(id));return n.want?say(S.place,{r:C.biomes[this.realmOf(id)].n,l:this.RULES[this.realmOf(id)][0]}):say(S.any)}
  if(has(/ (news|whats new|happening|story|stories|heard) /,/消息|新鲜事|听说|发生|故事|八卦/))return this.deeds.length?say(S.news,{u:{t:this.deeds[this.deeds.length-1].r,a:{w:this.deeds[this.deeds.length-1].w.length>1?{P:2}:{P:this.deeds[this.deeds.length-1].w[0]}}}}):tie?say(S.kin,{q:q.n,tq:tie.t}):say(S.any);
  if(has(/ (hungry|food|eat|drink) /,/饿|吃|喝/))return say(S.food);if(has(/ (sorry|apolog\w*) /,/对不起|抱歉|不好意思/))return say(S.sorry);
  if(has(/^ (hi|hello|hey|yo|hiya|good (morning|evening|day|afternoon)|greetings|sup|howdy) /,/你好|您好|嗨|哈喽|早上好|早安|晚上好|打扰|在吗/))return say(f.h.length?S.hiAgain:S.hi);
  if(f.l<=-1)return say(S.cold);if(tie&&hash(x)%2){this.fk(tie.to).heard=1;return say(S.kin,{q:q.n,tq:tie.t})}return say(hash(x)%7===0?S.weather:S.any,{w:want})},
 SMALL:{
  hi:[A('{n}点点头，手里的活没停：“{j}。有事你说。”','{n} nods without stopping work. “{j}. Go on, what is it?”'),A('“你们好。”{n}打量了你们一眼，“外地人。鞋上都是土。”','“Hello yourselves.” {n} looks you over. “From away. It’s on your boots.”')],
  hiAgain:[A('“刚才不是打过招呼了？”{n}说，不过还是又点了点头。','“Didn’t we do that already?” says {n}, but nods again all the same.')],
  how:[A('“还是老样子。”{n}想了想，“要是能如愿就更好了。你问我愿望？{w}。”','“Same as ever,” says {n}, and thinks. “Better, if I had my wish. Which is? {w}.”'),A('“挺好，谢谢。没什么人问我这个。”{n}停了一下手里的活。','“Well enough, thank you. Not many ask.” {n} stops work for a moment.')],
  howCold:[A('“还行。你们来之前还行。”','“Fine. Up until now.”')],
  who:[A('“{n}。{j}。”停了一下，“别人说我这人{e}。我没意见。”','“{n}. {j}.” A pause. “People say I’m like this: {e}. I don’t argue.”'),A('“我叫{n}，{j}。你们呢？……哦，听说过。”','“{n}, {j}. And you two? ...Oh. I’ve heard.”')],
  doing:[A('“你看见什么就是什么。{j}的活，从早到晚。”','“What it looks like. {j}, morning to night.”'),A('{n}举起手里的东西给你们看：“这个。昨天也是这个。明天大概还是。”','{n} holds up the thing in hand. “This. Yesterday, also this. Tomorrow, I expect, this.”')],
  want:[A('{n}看了看四周，才小声说：“我的心愿？{w}。”','{n} looks round first, then says it low. “What I wish for? {w}.”'),A('“说了你们别笑。”{n}停了停，“{w}。”','“Don’t laugh.” {n} takes a moment. “{w}.”')],
  secret:[A('“我的？没有。”{n}答得太快了，“不过你们可以去问问{q}。”','“Mine? Haven’t got one.” It comes much too fast. “You might ask about {q}, though.”'),A('{n}检查了一下门关好没有：“这种事，去问别人。{q}什么都知道，就是不知道该不该说。”','{n} checks that the door is shut. “Ask somebody else about that sort of thing. {q} knows everything, except when to stop.”')],
  secretAlone:[A('“我的？没有。”{n}答得太快了。','“Mine? Haven’t got one.” It comes much too fast.')],
  known:[A('{n}看了你们很久：“你们已经知道了，是不是？……那就别再问了。”','{n} looks at you a long while. “You already know, don’t you. ...Then don’t ask.”')],
  helpScene:[A('{n}张了张嘴，又闭上，最后还是说了：“是有一件事。”看得出来，心里装着它很久了。','{n} starts, stops, and starts again. “There is one thing.” It has clearly been waiting for a while.')],
  help:[A('“帮我？”{n}愣了一下，“我想要的事，别人帮不上：{w}。不过谢谢你们问。”','“Help me?” {n} is taken aback. “What I want, nobody can fetch: {w}. Kind of you to ask, though.”'),A('“你们把路上的事办好，就算帮我了。”{n}说。','“Do what you came to do,” says {n}, “and that’ll be help enough.”')],
  near:[A('“{o}？{oj}？天天见。你们自己去聊聊，别说是我说的。”','“{o}? {oj}? See that face every day. Go and talk for yourselves, and don’t say I sent you.”')],
  town:[A('“{o}，{oj}，知道。点头的交情。”','“{o}, {oj}. I know who you mean. We nod.”')],
  far:[A('“{o}？{r}那边的人吧。名字听过，人没见过。”','“{o}? That’ll be somebody over in {r}. I’ve heard the name, never seen the face.”')],
  villain:[A('听到{v}这个名字，{n}把声音压低了：“小声点。这名字最近在哪儿都听得到，而且每次听到，东西就更贵了。”','At the name {v}, {n} drops to a whisper. “Not so loud. You hear that name everywhere lately, and every time you do, something costs more.”'),A('“{v}？”{n}摇头，“我只管我的活。可要是有人去拦，我不会说没看见你们往哪边走。”','“{v}?” {n} shakes a head. “I mind my work. But if somebody means to put a stop to it, I’d be glad to say which way the road goes.”')],
  insult:[A('{n}想了想，认真地点头：“这话我记下了。记在你们那一页。”','{n} considers this gravely, and nods. “Noted. On your page.”'),A('“嗯。”{n}说，“我听过更狠的，是我姨妈说的，她还是在夸我。”','“Mm,” says {n}. “I’ve had worse from my aunt, and she was being nice.”')],
  insultFriend:[A('{n}笑出了声：“这话也就你们说得。”','{n} laughs out loud. “From anybody else, I’d mind.”')],
  thanks:[A('“谢什么，”{n}摆摆手，“又没花钱。”','“What for?” {n} waves it off. “Didn’t cost me anything.”')],
  bye:[A('“走好。”{n}说，“回来的时候告诉我，前头怎么样。”','“Go well,” says {n}. “Tell me what it was like, on your way back.”')],
  joke:[A('{n}说：“一个{j}走进酒馆。”停了半天，“我就是。没了。”','“Somebody in my line walks into a tavern,” says {n}, and waits. “{j}. That’s me. That’s the joke.”'),A('{n}认真听完，问：“哪里好笑？”想了一会儿，忽然自己笑了起来。','{n} hears you out and asks which part was the funny one. A little later, out of nowhere, {n} starts to laugh.')],
  love:[A('{n}把手里的东西掉在了地上，捡起来，又掉了一次。','{n} drops the thing in hand, picks it up, and drops it again.')],
  kin:[A('“说到这个，你们见过{q}没有？”{n}说。{tq}','“Speaking of which,” says {n}, “have you met {q}?” {tq}')],
  place:[A('“这儿是{r}。先记住一条，能少吃点苦头。”{n}说。{l}','“This is {r}. Remember one thing and you’ll suffer less,” says {n}. {l}')],
  news:[A('“新鲜事？”{n}来了精神，“你们没听说吗，{u}。……哦。就是你们啊。”','“News?” {n} brightens. “Haven’t you heard? {u}. ...Oh. That was you.”')],
  food:[A('“饿了？”{n}翻了翻口袋，找出半块饼，掰成三份。','“Hungry?” {n} goes through a pocket or two, finds half a bun, and breaks it in three.')],
  sorry:[A('“没事。”{n}说。过了一会儿又说：“真的没事。”','“It’s all right,” says {n}. And a little later: “It really is.”')],
  cold:[A('{n}说：“嗯。”这就是全部的回答。','“Mm,” says {n}. That was the whole answer.'),A('{n}继续干活，活突然变得非常重要。','{n} goes on working. The work has suddenly become very important.')],
  any:[A('{n}想了想：“这个我答不上来。我只知道我自己想要什么：{w}。”','{n} considers it. “That one’s beyond me. All I know is what I want myself: {w}.”'),A('“这话得换个人问。”{n}说，“我是{j}，问我活上的事，我能说到天黑。”','“Wrong person for that,” says {n}. “{j}, that’s me. Ask me about the work and I’ll go on till dark.”'),A('{n}听得很认真，然后说：“你们说话真有意思。再说一遍，慢一点？”','{n} listens with great care. “You do talk interestingly. Once more, and slower?”')],
  weather:[A('{n}点点头，然后说起了天气。这天气也确实值得一说。','{n} nods, and starts on the weather. To be fair, it is quite some weather.')]}
});
