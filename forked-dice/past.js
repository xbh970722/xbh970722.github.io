/* Who the two are and why they go; people of the main story who can be questioned; talks with the villain; the campfire. Loaded after plot.js.
   C.origins, C.bonds, C.stakes, C.past, C.fireside, and per main story people and meet. Everything is optional. */
const PAST={
 bonds:3,                    // how many ways to know each other are offered
 line:45,                    // chance per journey that the past gets a line
 /* when somebody out of the past turns up: [act, after which move, first or second player], by length */
 when:[[[1,1,0],[2,1,1]],[[1,3,0],[2,2,1]],[[1,5,0],[2,3,1]],[[1,6,0],[2,3,1]]],
 turns:5,meet:6,             // exchanges with a person of the main story; with the villain (both of you together)
 ask:2};                     // most people of the main story offered at once

mix(Game.prototype,{
 pastStart(){this.bondId=null;this.bondMe=0;this.ours=null;this.pastSaid={};this.pastFirst=this.int(0,1);this.pastPlan=(PAST.when[this.set.len]||[]).map(([act,at,j])=>({act,at,i:j?1-this.pastFirst:this.pastFirst,done:false}));this.mets={};this.learnedIds={};this.fires={};this.lastMod=null},
 /* a line that belongs to one player's past */
 own1(i,t,a,c){this.say(t,Object.assign({me:{P:i},ally:{P:1-i}},a),c);this.rep.lines[this.rep.lines.length-1].p=i},
 origin(i){return (C.origins||{})[this.P[i].h.bg]||null},

 /* ============ before the road ============ */
 beforeRoad(){if(!this.world)return;if(this.origin(0)||this.origin(1))this.q.push(()=>this.phOrigin());if((C.bonds||[]).length)this.q.push(()=>this.phBond())},
 phOrigin(){const l=[0,1].map(i=>this.origin(i));if(!this.set.pro){this.open('origin',A('上路之前','Before the Road'),'fire');l.forEach((o,i)=>{if(o)this.tellOrigin(i,this.int(0,o.o.length-1),true)});return}
  this.set_('origin',{title:A('上路之前','Before the Road'),art:'fire',big:1,need:l.map(o=>!!o),text:[],each:l.map((o,i)=>o?{title:{t:A('{me}：上路之前','{me}, before the road'),a:{me:{P:i}}},art:o.a||'fire',text:[{t:o.x,a:{me:{P:i},ally:{P:1-i}}}]}:null),opts:l.map((o,i)=>o?o.o.map(x=>({t:x.t,a:{me:{P:i},ally:{P:1-i}}})):[])})},
 do_origin(c,ph){this.open('origin',ph.title,'fire');[0,1].forEach(i=>{if(c[i])this.tellOrigin(i,c[i].i)})},
 tellOrigin(i,k,brief){const p=this.P[i],o=this.origin(i),x=o.o[k],a={me:{P:i},ally:{P:1-i}},id='origin_'+p.h.bg;p.origin={t:this.firstLine(o.x),a};p.want=o.want?{t:o.want,a}:null;
  this.own1(i,o.x,{},'past');if(!brief)this.own1(i,A('{me}选了：{o}','{me} chose: {o}'),{o:{t:x.t,a}},'q');this.own1(i,x.r,{},'');if(o.want)this.own1(i,o.want,{},'want');
  if(x.flag){this.flags[x.flag]=1;this.setBy[x.flag]=id;this.setHow[x.flag]={id,p:i,w:k,plain:1}}this.fx(p,x.fx)},
 phBond(){const l=this.shuffle(C.bonds.filter(b=>this.hold(b.when))).slice(0,PAST.bonds);this.bondMe=this.int(0,1);if(!l.length)return;if(!this.set.pro){this.bondId=l[0].id;this.open('bond',l[0].t,'fire');this.say(l[0].x,this.bondArgs(),'past');return this.tellBond(this.int(0,l[0].o.length-1))}
  this.set_('bond',{title:A('你们俩是怎么认识的？','How Do You Two Know Each Other?'),art:'fire',big:1,step:0,bonds:l.map(b=>b.id),text:[{t:A('选一段你们共同的过去。意见不合，由骰子裁定。','Choose the past you share. If you differ, the dice decide.')}],opts:[0,1].map(()=>l.map(b=>({t:b.t,sub:b.sub,a:this.bondArgs(),bond:b.id})))})},
 bondArgs(){return{me:{P:this.bondMe},ally:{P:1-this.bondMe}}},
 bondOf(){return (C.bonds||[]).find(b=>b.id===this.bondId)},
 do_bond(c,ph){const k=this.voteOpen('bond',ph.title,c,ph.opts);if(ph.step)return this.tellBond(k,c[0]&&c[1]&&c[0].i!==c[1].i);this.bondId=ph.bonds[k];const b=this.bondOf(),a=this.bondArgs();
  this.q.unshift(()=>this.set_('bond',{title:b.t,art:'fire',big:1,step:1,text:[{t:b.x,a}],opts:[0,1].map(()=>b.o.map(o=>({t:o.t,a})))}))},
 voteOpen(k,t,c,opts){this.open(k,t,'fire');return this.vote(c,opts)},
 tellBond(k,told){const b=this.bondOf(),o=b.o[k],a=this.bondArgs(),id='bond_'+b.id;let r=0;this.ours={n:b.t,t:{t:b.sub,a},more:[{t:o.r,a}]};if(!told)this.say(A('后来就这么定了：{o}','And this is how it was settled: {o}'),{o:{t:o.t,a}},'q');this.say(o.r,a,'');
  const rest=(o.fx||'').split(' ').filter(w=>{const m=w.match(/^r([+-]\d)$/);if(m)r+=+m[1];return !m}).join(' ');this.bond=clamp(1+r,0,4);if(o.flag){this.flags[o.flag]=1;this.setBy[o.flag]=id;this.setHow[o.flag]={id,p:2,w:k,plain:1}}this.fx(this.P[this.bondMe],rest)},
 /* why this story is each hero's own business */
 stakes(){const s=C.stakes&&C.stakes[this.main];if(s)[0,1].forEach(i=>{const t=s[this.P[i].h.bg];if(t)this.own1(i,t,{v:this.vn},'stake')})},

 /* ============ the past comes back ============ */
 /* one line on a journey: from one hero's past or from the shared one, each once */
 pastLine(){if(!this.ch(PAST.line))return;const l=[],put=(x,k,i,a)=>(x||[]).forEach((y,n)=>{if(this.act+1>=(y.act||1)&&!this.pastSaid[k+n]&&!this.pastSaid[k+'@'+this.act]&&this.hold(y.when)&&this.suits(y.t))l.push({y,key:k+n,k,i,a})});
  [0,1].forEach(i=>{const o=this.origin(i);if(o)put(o.later,'o'+i+'_',i,{me:{P:i},ally:{P:1-i}})});const b=this.bondOf();if(b)put(b.later,'b_',null,this.bondArgs());if(!l.length)return;
  const x=this.pick(l);this.pastSaid[x.key]=1;this.pastSaid[x.k+'@'+this.act]=1;this.say(x.y.t,x.a,'past');if(x.i!==null)this.rep.lines[this.rep.lines.length-1].p=x.i;else this.ours.more.push({t:x.y.t,a:x.a})},
 pastDue(force){return this.pastPlan.find(x=>!x.done&&x.act===this.act&&!this.leg&&(force||this.moves>=x.at)&&C.past&&C.past[this.P[x.i].h.bg])},
 n_past(x){if(x.done)return;x.done=true;this.phStory(C.past[this.P[x.i].h.bg],'story',{cls:x.i,past:1})},
 /* 1 the two heroes, 2 what is between them */
 pastEnd(part,c){const best=(l,k)=>(l||[]).filter(y=>this.hold(y.when)).map((y,n)=>({y,n,w:y.when?[].concat(y.when).length+([].concat(y.when).some(c=>/^(won|lost):/.test(c))?2:0):0})).sort((a,b)=>b.w-a.w||a.n-b.n)[0];
  if(part!==2)[0,1].forEach(i=>{const o=this.origin(i),x=o&&best((o.end||[]).filter(y=>!this.spoken['t:'+y.t[1]]));if(x){this.spoken['t:'+x.y.t[1]]=++this.spokenN;this.own1(i,x.y.t,{},c||'after')}});if(part===1)return;const b=this.bondOf(),x=b&&best(b.end);if(x)this.say(x.y.t,this.bondArgs(),c||'after')},

 /* ============ people of the main story ============ */
 mainFolk(){const m=this.mainOf();return m&&m.people||[]},
 villainId(){return this.main+'_villain'},
 /* the villain as somebody to talk to, for the meeting that is on now */
 villainSheet(){const m=this.mainOf(),v=this.v,x=this.meeting;if(!m||!x)return null;const one=t=>Array.isArray(t)&&typeof t[0]==='string';return{id:this.villainId(),tier:2,villain:1,n:v.nm,job:m.villain.job||A('这件事背后的人','The one behind all this'),see:x.see||x.x||m.hook,temper:m.villain.temper||A('客气，有理由','Polite, with reasons'),want:[v.why[0],v.why[1].replace(/^(means|wants) to /,'To ')],secret:v.lie,look:m.villain.look||null,race:m.villain.race||null,at:'court',hi:one(x.hi)?[{t:x.hi}]:x.hi&&x.hi.length?x.hi:[{t:A('“坐吧。我们迟早要谈的。”','“Sit. We were always going to have this talk.”')}],ask:x.ask||[],tie:[]}},
 /* who can be questioned right now. near: they stand beside the scene */
 toAsk(){const n=this.map&&this.map.nodes.some(n=>n.k==='main'&&!n.done);if(this.epic&&!n&&!this.curMain)return[];return this.mainFolk().filter(p=>(!p.acts||p.acts.includes(this.act))&&(!hasKey(C.biomes,p.at_realm)||p.at_realm===this.here)&&this.hold(p.when)&&this.moreToSay(p.id)).sort((a,b)=>this.seen(a.id,'m')-this.seen(b.id,'m')).slice(0,PAST.ask)},
 moreToSay(id){const p=this.person(id),f=this.fk(id);return (p.ask||[]).some((a,j)=>!f.h.includes('a'+j)&&this.hold(a.when))||!!p.scene&&!f.s||(p.tie||[]).some((t,j)=>!f.h.includes('t'+j)&&!!this.person(t.to)&&!!this.seen(t.to,'m'))||f.s==='won'&&!this.mate&&!f.went&&(!!p.mate||!this.mainFolk().includes(p))},
 /* options to talk go to the end of a list, cost nothing, and lead back to the same choice */
 talkOpts(ids){return [...new Set(ids)].filter(id=>id&&this.person(id)&&(!this.seen(id,'m')||this.moreToSay(id))).map(id=>{const p=this.person(id),m=this.mainFolk().some(q=>q.id===id),j=!p.n[0].includes(p.job[0].slice(-2)),mate=this.mate&&this.mate.id===id,o={t:mate?A('和同行的{n}说说话','Talk to {n}, who is with you'):m?j?A('问问{n}（{j}）','Ask {n} ({j})'):A('问问{n}','Ask {n}'):this.seen(id,'m')?A('和{n}说说话','Talk to {n}'):j?A('和旁边的人说说话：{n}（{j}）','Talk to the person beside you: {n} ({j})'):A('和旁边的人说说话：{n}','Talk to the person beside you: {n}'),a:{n:p.n,j:p.job},tag:'talk',who:id,ic:'friend',known:!!this.seen(id,'m')};if(m)o.main=1;o.sub=m&&p.about||A('聊几句，不花一天','A few words. It won’t cost a day');return o})},
 withTalk(ids){const ph=this.phase,l=this.talkOpts(ids);if(!ph||!l.length)return;[0,1].forEach(i=>{if(ph.need[i])ph.opts[i]=ph.opts[i].concat(l.map(o=>({...o})))})},
 /* somebody chose to talk instead: the other one's choice is kept, the talk is held, then the talker chooses again */
 sideTalk(c,ph){const kept=(ph.kept||[null,null]).slice(),full=ph.full||ph.opts,id=[0,1].map(i=>{const o=c[i]&&c[i].i!==99&&ph.opts[i][c[i].i];if(o&&o.tag==='talk')return o.who;if(c[i])kept[i]=c[i];return null}),both=!!id[0]&&id[0]===id[1];if(ph.side&&id.includes(ph.side.id)){const f=this.fk(ph.side.id);if(f.hi)delete f.hi[0];ph.side=null}const was=id.map(x=>x&&this.fk(x).s);this.chatRep(); // the onlooker's remark had not been heard yet, so it is the greeting
  const conv=x=>({id:x,n:this.mainFolk().some(p=>p.id===x)?PAST.turns:both?FOLK.shared:FOLK.turns,liked:0,live:0,said:[]});if(both){const o=conv(id[0]);this.conv=[o,o];this.greet(o,2)}else this.conv=[0,1].map(i=>{if(!id[i])return null;const o=conv(id[i]);this.greet(o,i);return o});
  this.q.unshift(()=>this.phTalk(),()=>this.backTo(ph,full,kept,id,was))},
 /* back from a talk: one line instead of the whole scene. The first text stays in `was`. What the talk has opened is there now */
 BACK:{won:[A('{n}的事办妥了。你们回过头来，眼前这件还等着。','That’s {n} seen to. You turn back, and this is still waiting.')],lost:[A('{n}的事没办成。你们回过头来，眼前这件还等着。','It didn’t work out for {n}. You turn back, and this is still waiting.')],left:[A('{n}的事先放一放。眼前这件还等着。','{n}’s trouble will have to keep. This is still waiting.')],
  talk:[A('跟{n}说完话，你们回过头来。','You finish with {n}, and turn back.'),A('{n}的话，你们记下了。接着办眼前的事。','You make a note of what {n} said. Now, where were you?'),A('{n}摆摆手，让你们先忙。','{n} waves you off. You’ve got things to do.')],two:[A('跟{n}和{m}都说完了，你们回过头来。','You finish with {n} and {m}, and turn back.')]},
 backLine(id,was){const l=id.filter((x,i)=>x&&id.indexOf(x)===i),q=l.find(x=>this.fk(x).s&&this.fk(x).s!==was[id.indexOf(x)]),k=q?hasKey(this.BACK,this.fk(q).s)?this.fk(q).s:'left':l.length>1?'two':'talk',n=q||l[0];return{t:this.once(this.BACK[k],1),a:{n:this.person(n).n,m:l.length>1?this.person(l[1]).n:''},c:'back'}},
 backTo(ph,full,kept,id,was){const need=[0,1].map(i=>ph.need[i]&&!kept[i]),gone=id.filter(x=>x),f=full.map((l,i)=>l.filter(o=>!(o.tag==='talk'&&gone.includes(o.who))).map(o=>o.pct!==undefined?Object.assign({},o,this.opt(this.P[i],o.s,o.dc)):o));
  if(ph.ev&&ph.ev.o&&ph.dcx!==undefined)f.forEach((l,i)=>{if(!need[i]||ph.cls>=0&&ph.cls!==i)return;const ow={me:{P:i},ally:{P:1-i}};ph.ev.o.forEach((x,w)=>{if(!x[7])return;const j=l.findIndex(o=>o.w===w);if(j>=0&&!l[j].lock)return;const q=this.written(ph.ev,w,this.P[i],ph.dcx,ow);if(q&&!q.lock){if(j>=0)l[j]=q;else l.splice(l.reduce((z,o,n)=>o.w>=0?n+1:z,0),0,q)}})});
  this.phase=Object.assign({},ph,ph.k==='map'&&!ph.apart?{ta:{...ph.ta,d:this.days-this.left+1}}:{},{text:[this.backLine(id,was)],was:ph.was||ph.text},{full:f,kept,need,opts:f.map((l,i)=>need[i]?l:[]),own:ph.own?ph.own.map((x,i)=>x&&need[i]):undefined})},

 /* ============ talking with the villain ============ */
 meetDue(force){const m=this.mainOf(),l=m&&m.meet;if(!l||this.act<1||this.mets[this.act])return null;const x=l[this.act-1];if(!x||!this.hold(x.when))return null;return force||this.act===1&&this.mainDone?x:null},
 n_meet(x){this.mets[this.act]=1;this.meeting=x;this.fk(this.villainId()).h=[];this.open('meet',x.t||A('和{v}面对面','Face to Face with {v}'),'boss');this.rep.ta={v:this.vn};this.say(x.x||A('{v}在路边的一张桌子旁坐着，桌上有三杯茶。一杯已经凉了。','{v} is sitting at a table by the road. There are three cups of tea on it, and one has gone cold.'),{v:this.vn},'big');
  const o={id:this.villainId(),n:PAST.meet,liked:1,live:0,said:[],meet:1};this.conv=[o,o];this.greet(o,2);this.q.unshift(()=>this.phTalk(),()=>this.phMeet(x))},
 phMeet(x){const l=x.o||(x.choice&&x.choice.o)||[];if(!l.length)return;this.set_('meet',{title:x.t||A('和{v}面对面','Face to Face with {v}'),ta:{v:this.vn},art:'boss',big:1,text:[{t:(x.choice&&x.choice.x)||x.end||A('{v}站起来，等着你们说最后一句。','{v} stands up, and waits for your last word.'),a:{v:this.vn}}],who:this.villainId(),choices:l,opts:[0,1].map(i=>l.map(o=>({t:o.t,sub:o.sub,a:{me:{P:i},ally:{P:1-i},v:this.vn}})))})},
 do_meet(c,ph){this.open('meet',ph.title,'boss');this.rep.ta=ph.ta;const same=c[0].i===c[1].i,k=this.vote(c,same?null:ph.opts),o=ph.choices[k],me=c[0].i===k?0:1;if(same)this.say(A('你们的回答：{x}','Your answer: {x}'),{x:{t:o.t,a:{me:{P:me},ally:{P:1-me},v:this.vn}}},'q');this.say(o.r,{me:{P:me},ally:{P:1-me},v:this.vn},'big');if(o.flag){this.flags[o.flag]=1;this.setBy[o.flag]=this.main}this.fx(this.P[me],o.fx);if(o.learned)this.fact(o.learned);if(o.later)this.meetLine=o.later;if(o.last)this.lastMod=o.last},

 /* ============ the campfire ============ */
 phFire(){const l=(C.fireside||[]).map((q,i)=>i).filter(i=>!this.fires[i]);if(!l.length)return;const i=this.pick(l),q=C.fireside[i];this.fires[i]=1;
  this.set_('fire',{title:A('火边的问题','A Question by the Fire'),art:'fire',fire:i,text:[{t:q.q,a:{me:{P:0},ally:{P:1}}}],opts:[0,1].map(p=>q.a.map(t=>({t,a:{me:{P:p},ally:{P:1-p}}}))),own:[true,true]})},
 do_fire(c,ph){const q=C.fireside[ph.fire];this.open('fire',ph.title,'fire');this.say(q.q,{me:{P:0},ally:{P:1}},'q');[0,1].forEach(i=>{const own=c[i].i===99;if(own){this.P[i].n.own++;this.quest('own2')}this.own1(i,A('{me}：{x}','{me}: {x}'),{x:own?c[i].x:{t:q.a[c[i].i],a:{me:{P:i},ally:{P:1-i}}}},'answer')});
  if(c[0].i!==99&&c[0].i===c[1].i){this.dm('same');this.quest('meld')}const o=this.bond;this.bond=Math.min(12,this.bond+1);if(this.bond!==o)this.rep.lines.push({k:'bond',v:1});[0,1].forEach(i=>{const w=c[i].i===99?'':((q.fx||[])[c[i].i]||'').split(' ').filter(x=>!/^r/.test(x)).join(' ');this.fx(this.P[i],w)})}
});
