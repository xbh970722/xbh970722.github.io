/* Forked Dice / 歧路双骰: everything on screen.
   1 helpers  2 words  3 the table (session, picks, saving)  4 the room (two phones)  5 small screens  6 character maker
   7 play (and the maps)  8 ending  9 sheets and codex  10 taps, keys, start
   The rules live in engine.js. This file never changes a Game except through game.submit. */
(()=>{
const VERSION=Net.VERSION||1;
/* a fingerprint of the rules and texts: two phones with different copies of the game must not play together */
let rules;const RULES=()=>rules||(rules=Game.print()); // the fingerprint of rules and texts: taken once, as soon as everything is loaded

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
/* pictures are large (a map 50 KB, a hero 25 KB), so each one is drawn once and kept */
const drawn=new Map();
function once(key,draw){let v=drawn.get(key);if(v===undefined){v=draw();if(drawn.size>90)drawn.delete(drawn.keys().next().value)}else drawn.delete(key);drawn.set(key,v);return v}
const VIS=['lvl','sk','gear','conds','scars','path','legend','form','own'];
function hero(h,v,o){const i=S.g&&S.wear?S.heroes.indexOf(h):-1,w=i>=0?S.wear[i]:null;if(w){h={...h,look:w.look};if(w.own&&v)v={...v,own:true}}
 const seen=v?VIS.map(k=>v[k]):0,low=v&&v.max?Math.ceil(4*v.hp/v.max):4;return once(JSON.stringify([h.race,h.cls,h.gender,h.look,seen,low,o]),()=>Art.figure(h,v,o))}
/* the main stories have a person as their villain; without a main story it is the old cloaked one */
const mainId=()=>{const m=S.g&&S.g.main;return typeof m==='string'&&Art.villain&&Art.villain(m)?m:null};
const looksNow=()=>S.heroes.map((h,i)=>({race:h.race,look:S.wear&&S.wear[i]?S.wear[i].look:h.look})),looksKey=()=>hash(JSON.stringify(looksNow())); // one of the villains is half of each of you
/* only a shadow for as long as nobody has told you who it is */
const villainPic=crop=>{const m=mainId(),unknown=!!m&&!S.g.vKnown;return once(['villain',m,crop,unknown,m&&looksKey()].join(),()=>{try{const x=m&&Art.npc(m+'_villain',{crop,unknown,heroes:looksNow()});if(x)return x}catch(e){}return Art.foe('boss',{boss:1})})};
const foePic=(spr,e)=>{const m=spr==='boss'?mainId():null;const heavy=!!(e.in&&e.in.k==='heavy'),hurt=m&&e.max?e.hp<=e.max*.25?2:e.hp<=e.max*.5?1:0:0,x=e.hp<=0?{...e,hp:1}:e; // the page itself fades the fallen
 return once(['foe',spr,e.boss?1:0,e.n?e.n[1]:'',heavy,m?m+hurt+looksKey():''].join(),()=>{if(m)try{return Art.foe(spr,{...x,main:m,heroes:looksNow()})}catch(y){}return Art.foe(spr,x)})};
let toastT;function toast(s){clearTimeout(toastT);toastBox.textContent=s;toastBox.className='show';toastT=setTimeout(()=>toastBox.className='',3600)}

/* ================= 2 words ================= */
const nameOf=i=>S.heroes&&S.heroes[i]?S.heroes[i].name:t('那个人','someone');
const who=i=>`<b class="who p${i}">${esc(nameOf(i))}</b>`;
const list=l=>l.filter(Boolean).join(t('，',', '));
function gearName(g){const src={w:C.weapons,a:C.armors,t:C.trinkets}[g.sl],b=src&&src[g.b],r=C.rar[g.r]||C.rar[0];if(!b)return'';
 const fx=(g.fx||[]).map(i=>C.gearFx[i]&&C.gearFx[i].n[L]).filter(Boolean);return L?(r[1]+fx.map(x=>x+' ').join('')+b[1]):(r[0]+fx.join('')+b[0])}
const gearHTML=g=>`<b class="rar r${g.r|0}">${esc(gearName(g))}</b>`;
/* arguments of a text: strings, pairs, players, gear or nested texts. val gives plain text, valh gives safe html */
const val=v=>{if(v==null)return'';if(Array.isArray(v))return pair(v);
 if(typeof v==='object'){if('P'in v)return v.P===2?nameOf(0)+t('和',' and ')+nameOf(1):nameOf(v.P);if(v.gear)return gearName(v.gear);if(v.t)return tx(v.t,v.a);return''}return String(v)};
const valh=v=>{if(v&&typeof v==='object'&&!Array.isArray(v)){if('P'in v)return v.P===2?who(0)+t('和',' and ')+who(1):who(v.P);if(v.gear)return gearHTML(v.gear);if(v.t)return txh(v.t,v.a)}return esc(val(v))};
const has=(a,k)=>a&&Object.prototype.hasOwnProperty.call(a,k);
const low=(before,x)=>L&&/^The /.test(x)&&/[a-z,;] $/.test(before)?'t'+x.slice(1):x; // "The Red Sand Sea", but "go to the Red Sand Sea"
const tx=(p,a)=>pair(p).replace(/\{(\w+)\}/g,(m,k,at,all)=>has(a,k)?low(all.slice(0,at),val(a[k])):m);
const txh=(p,a)=>pair(p).split(/(\{\w+\})/).map((x,i,l)=>{const m=x.match(/^\{(\w+)\}$/);return m&&has(a,m[1])?low(l[i-1]||'',valh(a[m[1]])):esc(x)}).join('');

/* Names that may need explaining become small buttons the first time they appear on a screen.
   txg is txh with that added; it is used for narration only, never inside another button */
const TERM={key:'',list:[],seen:new Set()};
function terms(){const g=S.g,key=S.steps+'|'+L+'|'+S.gno;if(TERM.key===key&&TERM.g===g)return TERM.list;const l=[],bare=n=>pair(n).replace(/^The /,'');
 const put=(n,id,min)=>{const x=esc(bare(n));if([...x].length>=min)l.push([x,id])};
 (plotNow()&&plotNow().who||[]).forEach((w,i)=>put(w.n,'who:'+i,L?3:2));
 for(const k in C.factions)put(C.factions[k].n,'fac:'+k,2);for(const k in C.biomes)put(C.biomes[k].n,'nat:'+k,2);
 const F=g.folk||{},mine=S.heroes.map(h=>h.name);for(const id in F)if(F[id].met&&!mine.includes(pair(g.person(id).n)))put(g.person(id).n,'folk:'+id,L?4:2);
 l.sort((a,b)=>b[0].length-a[0].length);Object.assign(TERM,{key,g,list:l});return l}
function gloss(x){if(!x||!S.g)return x;for(const[n,id]of terms()){if(TERM.seen.has(id))continue;let i=x.indexOf(n);if(L)while(i>=0&&(/[\w&;]/.test(x[i-1]||'')||/\w/.test(x[i+n.length]||'')))i=x.indexOf(n,i+1);if(i<0||x.lastIndexOf('<',i)>x.lastIndexOf('>',i)||(x.slice(0,i).match(/<button/g)||[]).length>(x.slice(0,i).match(/<\/button/g)||[]).length)continue;
  TERM.seen.add(id);const rest=x.slice(i+n.length),dot=(rest.match(/^[。，、；：！？”’）」』,.;:!?]+/)||[''])[0],b=`<button type="button" class="term" data-a="open" data-v="term:${esc(id)}">${n}</button>`; // a full stop never starts a line
  x=x.slice(0,i)+(dot?`<span class="nb">${b}${dot}</span>`:b)+rest.slice(dot.length)}return x}
const txg=(p,a)=>pair(p).split(/(\{\w+\})/).map((x,i,l)=>{const m=x.match(/^\{(\w+)\}$/);if(!m||!has(a,m[1]))return gloss(esc(x));const v=a[m[1]],h=low(l[i-1]||'',valh(v));return Array.isArray(v)||typeof v==='string'?gloss(h):h}).join('');
/* the main story as the engine tells it. Every text may be a pair or {t,a}, every list may be a single text */
const plotNow=()=>{const P=S.g&&S.g.plot;return P&&P.title?P:null};
const soFar=P=>{const l=listOf(P.sofar);return l.length?l:listOf(P.brief)};
/* what to do now; while a story has no goals written yet, the next place has to do */
const goalOf=P=>words(P.goal)||(P.next&&words(P.next.t)?t(`去看看“${words(P.next.t)}”`,`Go and see about “${words(P.next.t)}”`):'');
const words=x=>x==null?'':typeof x==='string'?x:Array.isArray(x)?pair(x):x.t?tx(x.t,x.a):'';
const listOf=x=>x==null?[]:Array.isArray(x)&&!(x.length===2&&typeof x[0]==='string')?x:[x];

const MODES=[['coop',['合作','Co-op'],['一条心，一起走到底。','One heart, one road, all the way.']],
 ['versus',['对战','Versus'],['同走一条路，最后决斗，只有一个赢家。','Share the road, then duel at the end. One winner.']],
 ['shady',['各怀鬼胎','Each with a secret'],['一起走，但各有一张不能给对方看的纸条。','Travel together, each with a note the other can’t see.']]];
const LONGER=[['史诗','Epic'],['玩好几个晚上','many evenings']];
let OPENWORLD=true; // settled in allHere, once every file has arrived
const lens=()=>OPENWORLD?[[['短','Short'],['约 1 小时','about 1 hour']],[['中','Medium'],['约 1 个半小时','about 1½ hours']],[['长','Long'],['约 2 小时','about 2 hours']]]
 :[[['短','Short'],['约 30 分钟','about 30 min']],[['中','Medium'],['约 40 分钟','about 40 min']],[['长','Long'],['约 50 分钟','about 50 min']]];
let LENS=lens();
/* the texts and the rules arrive after the home screen (see index.html). This runs when they are all here */
let ready=false;function allHere(){ready=true;RULES();OPENWORLD=!!((C.mains&&C.mains.length)||(C.towns&&C.towns.length));LENS=lens();if(Safe.set&&Safe.set({len:3}).len===3)LENS.push(LONGER);if(['home','rules'].includes(S.screen))render()}
const lenOf=v=>LENS[v]?v:0;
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
 const k=1+.25*((rank||1)-1),R=Math.round,pw=p&&S.g?S.g.pow(p):0,sh=n=>p&&S.g&&S.g.z?S.g.z(n):n,o=[];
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
 if(f.sh)o.push(t(`自己加 ${R(sh(f.sh+3)*k)} 点护盾`,`${R(sh(f.sh+3)*k)} shield for you`));
 if(f.sb)o.push(t(`两人各加 ${R(sh(f.sb+2)*k)} 点护盾`,`${R(sh(f.sb+2)*k)} shield for you both`));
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
function clueText(id){const v=S.g.v,q=S.g.vn||v.nm,n=[q[0],q[1][0].toUpperCase()+q[1].slice(1)];
 if(id==='name')return tx(['它的真名是{t}。','Its true name is {t}.'],{t:v.t});
 if(id==='weak')return tx(['它怕【{e}】。','It can’t stand {e}.'],{e:C.elem[v.weak].slice(0,2)});
 const x=v[id];return x?tx(['{n}{x}。','{n} {x}.'],{n,x}):''}

/* ================= 3 the table ================= */
/* S is what this phone knows. S.g is rebuilt from set + heroes + picks at any time. */
const S={screen:'home'};
function clearTable(){clearTimeout(S.botT);clearTimeout(S.askT);stopReveal();hush();if(S.room){try{S.room.close()}catch(e){}}
 for(const k of Object.keys(S))delete S[k];
 Object.assign(S,{screen:'home',kind:null,g:null,gno:1,set:null,heroes:[null,null],picks:[[],[]],cur:[0,0],steps:0,seen:[0,0],shown:[null,null],hold:0,me:0,
  ready:false,peer:null,room:null,net:{online:true,peers:{}},chat:[],bubbles:[null,null],foesAt:{},stepAt:{},guess:null,known:{},ask:null,fate:false,wear:[null,null]})}

const STATKEYS=Object.keys(C.stats);
/* everything that comes from the other phone passes through these three */
function cleanSet(x){x=x&&typeof x==='object'?x:{};const n=(v,d)=>v===0||v===1||v===2?v:d;
 return{seed:(Number(x.seed)>>>0)||1,mode:['coop','versus','shady'].includes(x.mode)?x.mode:'coop',len:lenOf(x.len),diff:n(x.diff,1),chaos:n(x.chaos,1),pro:x.pro===0?0:1,main:!ready&&typeof x.main==='string'?cut(x.main,30):(C.mains||[]).some(m=>m.id===x.main)?x.main:'vote'}}
function cleanHero(h){h=h&&typeof h==='object'?h:{};const k=(o,v)=>has(o,v)?v:Object.keys(o)[0];
 const o={name:cut(h.name,12).trim()||'?',gender:cut(h.gender,12).trim(),race:k(C.races,h.race),cls:k(C.classes,h.cls),bg:k(C.bgs,h.bg),trait:k(C.traits,h.trait),flaw:k(C.flaws,h.flaw),goal:k(C.goals,h.goal),bio:cut(h.bio,80).trim(),pts:{},lang:h.lang==='en'?'en':'zh'};
 let left=4;for(const s of STATKEYS){const v=Math.max(0,Math.min(left,Math.floor(Number(h.pts&&h.pts[s])||0)));if(v)o.pts[s]=v;left-=v}
 o.look=Art.fixLook(h.look&&typeof h.look==='object'?h.look:{},o.race);return o}
/* clothes changed during the game. Only for the eyes: it never reaches the rules */
const cleanWear=(w,race)=>w&&typeof w==='object'&&w.look&&typeof w.look==='object'?{look:Art.fixLook(w.look,race),own:!!w.own}:null;
function cleanPick(p){const n=v=>{v=Math.floor(Number(v));return v>=0&&v<=99?v:0};
 if(p===null||typeof p!=='object')return n(p);const o={i:n(p.i)};if(p.f)o.f=1;
 if(typeof p.x==='string')o.x=cut(p.x,60);
 for(const k of ['j','ev','who'])if(p[k]&&typeof p[k]==='object'&&!Array.isArray(p[k])){const s=JSON.stringify(p[k]);if(s.length<4000)o[k]=JSON.parse(s)}
 return o}

function deal(set,heroes,picks,seen){ // start, or start again from a save
 S.set=cleanSet(set);S.heroes=heroes.map(cleanHero);S.picks=(picks||[[],[]]).map(l=>(Array.isArray(l)?l:[]).map(cleanPick));
 S.cur=[0,0];S.steps=0;S.foesAt={};S.stepAt={};S.known={};S.shown=[null,null];S.bad=null;S.hold=0;S.guess=null;S.fate=false;S.viewKey=null;S.page=0;S.stamp=S.stamp||Date.now();
 S.g=new Game(S.set,S.heroes);S.heroes=S.g.P.map(p=>p.h);noteFoes(0);advance(true);
 S.seen=seen?seen.map(n=>Math.min(n|0,S.g.reports.length)):[0,0];S.screen='play'}
/* "Frenzied Moss wolf" is still a moss wolf */
const baseName=n=>{for(const k in C.biomes)for(const e of C.biomes[k].e)if(n[1].endsWith(e[1])&&n[0].endsWith(e[0]))return[e[0],e[1]];return n};
function noteFoes(from){const g=S.g;if(!g.b)return;for(let i=from;i<g.reports.length;i++){const r=g.reports[i];if(r.k==='battle'||isRound(r)){const v=g.view();S.foesAt[i]=v;
  v.forEach(e=>{const n=baseName(e.n),k=n[1];S.known[k]={n,spr:e.spr,boss:e.boss,lab:e.lab,weak:e.weak||(S.known[k]&&S.known[k].weak)||null}})}}}
/* submit every step for which all needed picks are there */
function advance(quiet){
 const g=S.g;let moved=0;
 try{while(g.phase&&[0,1].every(i=>!g.phase.need[i]||S.picks[i].length>S.cur[i])){
   const ph=g.phase,c=[0,1].map(i=>ph.need[i]?S.picks[i][S.cur[i]++]:null),from=g.reports.length;
   for(const i of [0,1])if(S.shown[i]!=null&&(ph.need[i]||S.kind==='same')){S.seen[i]=Math.max(S.seen[i],S.shown[i]+1);S.shown[i]=null}
   S.stepAt[from]={k:ph.k,t:c.map((x,i)=>x==null?null:pickText(ph,i,x)),same:c[0]!=null&&c[1]!=null&&idx(c[0])===idx(c[1])&&idx(c[0])!==99,need:ph.need.slice(),q:ph.k==='fire'&&ph.text[0]||null,guess:quiet||!S.guess||c[1-S.me]==null?null:{hit:S.guess.j===idx(c[1-S.me])}};
   g.submit(c);S.steps++;moved++;noteFoes(from);S.guess=null;S.fate=false}}
 catch(e){console.error(e);S.bad='engine'}
 if(sharedRead())S.seen[0]=S.seen[1]=Math.max(...S.seen);
 return moved}
const idx=p=>typeof p==='number'?p:p.i;
const pickText=(ph,i,p)=>{const n=idx(p);if(n===99&&typeof p==='object')return{own:p.x||''};const o=ph.opts[i][n];return o?{t:o.t,a:o.a,ic:o.s||o.ic,tag:o.tag}:null};
const sharedRead=()=>S.kind==='same'&&S.heroes[0].lang===S.heroes[1].lang;
const viewer=()=>S.kind==='net'?S.me:S.kind==='same'?S.hold:0;
const picked=i=>!!(S.g&&S.g.phase&&S.g.phase.need[i]&&S.picks[i].length>S.cur[i]);
const waits=i=>!!(S.g&&S.g.phase&&S.g.phase.need[i]&&S.picks[i].length<=S.cur[i]);

function pick(i,p){ // the only way a choice is made on this phone
 if(!waits(i)||S.bad)return;p=cleanPick(p);
 const more=hostScene(i);if(more)p=cleanPick({...(typeof p==='number'?{i:p}:p),...more});
 S.picks[i].push(p);S.fate=false;closeSheet();
 advance();save();send();render();botTurn()}
function botTurn(){ // the stand-in partner thinks for a moment
 if(S.kind!=='solo'||S.botT||!waits(1)||waits(0))return;const step=S.steps;
 S.botT=setTimeout(()=>{S.botT=0;if(S.kind!=='solo'||S.steps!==step||!waits(1))return;S.picks[1].push(cleanPick(Bot.pick(S.g,1)));advance();save();render();botTurn()},S.quick?0:500+Math.random()*700)}

const saveId=()=>S.kind==='net'?'r-'+S.code:'l-'+S.stamp;
function save(){if(!S.g)return;const id=saveId(),g=S.g;
 try{Net.save(id,{v:VERSION,r:RULES(),id,sig:g.sig(),steps:S.steps,kind:S.kind,code:S.code||null,seat:S.me+1,gno:S.gno,set:S.set,heroes:S.heroes,wear:S.wear,picks:S.picks,seen:S.seen,stamp:S.stamp,at:Date.now(),act:g.act,done:g.over?g.over.k:null})}catch(e){}
 store.here(id)}
function saves(){try{return(Net.list()||[]).filter(x=>x&&x.id&&x.v===VERSION&&Array.isArray(x.heroes))}catch(e){return[]}}
function dropSave(id){try{Net.drop(id)}catch(e){}}
function resume(id){let d=null;try{d=Net.load(id)}catch(e){}
 if(!d||d.v!==VERSION||!d.set){toast(t('这个存档打不开了','That save can’t be opened any more'));return false}
 if(d.r!==RULES())return oldPage(d);
 clearTable();S.kind=['net','same','solo'].includes(d.kind)?d.kind:'solo';S.code=d.code;S.me=d.kind==='net'&&d.seat===2?1:0;S.gno=d.gno||1;S.stamp=d.stamp;S.ready=true;
 deal(d.set,d.heroes,d.picks,d.seen);S.wear=[0,1].map(i=>cleanWear(d.wear&&d.wear[i],S.heroes[i].race));
 if(S.bad||(d.steps===S.steps&&d.sig!==S.g.sig())){clearTable();store.here(null);toast(t('游戏更新过了，这一局接不上了','The game has been updated, so this adventure can’t go on'));return false}
 S.again=S.steps>3;if(S.kind==='net')connect();render();botTurn();return true}

/* A journey is stored as its choices only. Under other rules or texts the same choices would tell a different story, so it is
   never replayed: a page says so, and the same two can set out again. Saves from before the fingerprint have none */
function oldPage(d){clearTable();S.kind=['net','same','solo'].includes(d.kind)&&(d.kind!=='net'||d.code)?d.kind:'solo';S.old=d.id;S.screen='old';S.code=d.code||null;S.me=S.kind==='net'&&d.seat===2?1:0;S.gno=Math.max(1,Math.floor(d.gno)||1);S.set=cleanSet(d.set);
 S.heroes=[0,1].map(i=>{const h=d.heroes&&d.heroes[i];if(!h)return null;const c=cleanHero(h),w=cleanWear(d.wear&&d.wear[i],c.race);return w?{...c,look:w.look}:c});
 if(S.kind==='net')connect();render();return true}
/* online: the room goes on to a new game number, and the other phone follows */
function moveOn(no,set){S.old=null;S.gno=no;S.ready=false;S.back=null;S.set=S.me===0?{...(S.set||cleanSet({})),seed:newSeed()}:set||null;closeSheet();S.screen='lobby';noteRoom()}
function afresh(){if(S.screen!=='old')return;
 if(S.kind==='net'){moveOn(S.gno+1);send();render();return}
 const old=S.old,kind=S.kind,set={...S.set,seed:newSeed()},hs=S.heroes;clearTable();S.kind=kind;S.stamp=Date.now();deal(set,hs);save();if(saveId()!==old)dropSave(old);render();botTurn()}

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
 if(p.r!==RULES()){ // written by another version: nothing in it can be played on
  if(S.g||no<S.gno)return;S.gno=no;S.ready=false;S.back=null;if(S.screen!=='old'&&Array.isArray(p.picks)&&p.picks.length){S.old='r-'+S.code;S.screen='old'}return}
 if(S.screen==='old'&&no>S.gno)moveOn(no,null); // already on the way to the new journey when this page was closed
 if(no>S.gno&&S.g){S.g=null;S.screen='lobby'}
 if(no>S.gno||(no===S.gno&&!S.g)){S.gno=no;S.ready=!!p.ready;S.back=Array.isArray(p.picks)?p.picks.map(cleanPick):[]}
 else if(no===S.gno&&S.g&&p.wear&&!S.wear[S.me])S.wear[S.me]=cleanWear(p.wear,S.heroes[S.me].race);
 if(no===S.gno&&S.g&&Array.isArray(p.picks)&&p.picks.length>S.picks[S.me].length){S.picks[S.me]=p.picks.map(cleanPick);advance(true);S.seen[S.me]=S.g.reports.length-1}}
function seatState(){const o={v:VERSION,r:RULES(),g:S.gno,hero:S.heroes[S.me],ready:!!S.ready,picks:S.g?S.picks[S.me]:S.back||[],sig:S.g?[S.steps,S.g.sig()]:null,wear:S.wear[S.me]||null,chat:S.myChat||null,emo:S.myEmo||null,ask:S.ask?{c:S.ask.c,x:S.ask.x,step:S.steps}:null};
 if(S.me===0)o.set=S.set;return o}
function send(){if(S.room)try{S.room.set(seatState())}catch(e){console.warn(e)}}

function onPeer(seat,st){
 if(!st||typeof st!=='object')return;
 if(seat===3){S.ai=cleanHost(st);hostAnswer();render();return}
 if(seat!==2-S.me)return;const you=1-S.me;
 S.oldVersion=st.r!==RULES();if(S.oldVersion){if(S.screen==='old'&&!S.heroes[you]&&st.hero)S.heroes[you]=cleanHero(st.hero);render();return}
 const p={g:Math.max(1,Math.floor(st.g)||1),ready:!!st.ready,hero:st.hero?cleanHero(st.hero):null,set:st.set?cleanSet(st.set):null,picks:Array.isArray(st.picks)?st.picks.slice(0,2000).map(cleanPick):[],sig:Array.isArray(st.sig)?st.sig:null};
 const news=(k,n)=>{const c=(st[k]&&st[k].c)|0,first=S['got_'+k]==null;const fresh=!first&&c>S['got_'+k];S['got_'+k]=Math.max(c,S['got_'+k]||0);return fresh};
 S.peer=p;
 if(news('chat')&&typeof st.chat.t==='string'){const x=cut(st.chat.t,80).trim();if(x){S.chat.push([you,x]);bubble(you,x)}}
 if(news('emo'))react(you,st.emo.e|0);
 if(p.g===S.gno){
  if(S.g)S.wear[you]=cleanWear(st.wear,S.heroes[you].race);
  if(!S.g){if(S.screen!=='old'||p.hero)S.heroes[you]=p.hero;if(you===0&&(S.screen!=='old'||p.set))S.set=p.set;tryStart()}
  else{const mine=S.picks[you];
   if(p.picks.length>mine.length){for(let n=mine.length;n<p.picks.length;n++)mine.push(p.picks[n]);if(advance())save()}
   if(!S.steps&&!p.picks.length&&!S.picks[S.me].length&&(!p.ready||JSON.stringify(p.hero)!==JSON.stringify(S.heroes[you]))){S.g=null;S.heroes[you]=p.hero;S.screen='lobby';tryStart()}
   if(p.sig&&S.g&&p.sig[0]===S.steps&&S.steps&&p.sig[1]!==S.g.sig())S.bad='sig';}}
 else if(p.g>S.gno&&!S.g){if(S.screen==='old')moveOn(p.g,p.set);S.gno=p.g;S.ready=false;S.heroes[you]=p.hero;if(you===0)S.set=p.set;send()}
 render()}
function tryStart(){ // both phones reach the same answer on their own
 if(S.g||!S.ready||!S.peer||!S.peer.ready||S.peer.g!==S.gno||!S.set||!S.heroes[0]||!S.heroes[1])return;
 const back=S.back||[],theirs=S.peer.picks,picks=S.me===0?[back,theirs]:[theirs,back];S.back=null;S.stamp=Date.now();
 deal(S.set,S.heroes,picks,back.length?[1e6,1e6]:null);if(back.length){S.seen=S.seen.map(n=>Math.max(0,n-1));S.again=back.length>3}
 closeSheet();save();send()}
const here=seat=>{const age=S.net.peers[seat];return typeof age==='number'&&age<(seat===3?60000:25000)}; // the live host is silent while it writes

/* the live host: an optional third seat */
function cleanHost(st){const str=(x,n)=>typeof x==='string'?cut(x,n):'',pr=(x,n)=>Array.isArray(x)&&x.length>=2?[str(x[0],n),str(x[1],n)]:null;
 return{name:str(st.name,20),g:st.g,say:(Array.isArray(st.say)?st.say:[]).slice(-20).map(s=>s&&{r:s.r|0,t:pr(s.t,400)}).filter(s=>s&&s.t),ans:st.ans&&typeof st.ans==='object'?st.ans:null,ev:list12(st.ev),who:list12(st.who)}}
const list12=l=>(Array.isArray(l)?l:[]).slice(0,12).filter(e=>e&&typeof e==='object'&&e.id!=null);
const hostHere=()=>!!(S.kind==='net'&&S.ai&&here(3)&&S.ai.g===S.gno);
function hostScene(i){if(i!==0||S.me!==0||!hostHere()||!['path','map'].includes(S.g.phase.k))return null;const fresh=k=>{const used=new Set(S.picks[0].map(p=>p&&p[k]&&String(p[k].id)));return S.ai[k].find(e=>!used.has(String(e.id)))};
 const ev=fresh('ev'),who=S.g.phase.k==='map'?fresh('who'):null;return ev||who?{...(ev?{ev}:{}),...(who?{who}:{})}:null}
function ownWords(i,x,f){ // own idea: ask the live host first, if there is one
 x=cut(x,60).trim();if(!x||!waits(i))return;
 if(!hostHere()||S.g.phase.k==='fire'){pick(i,{i:99,x,f:f?1:0});return}
 S.askC=(S.askC||0)+1;S.ask={c:S.askC,x,f:f?1:0,i};send();closeSheet();render();
 S.askT=setTimeout(()=>askDone(null),45000);hostAnswer()}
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
 put(app,`<div class="home"><div class="poster">${typeof Art==='undefined'?'':Art.poster()}</div>
 <div class="home-top">${langSwitch()}</div>
 <main class="home-in"><h1 class="logo"><span>${t('歧路双骰','Forked Dice')}</span></h1>
 <p class="lead">${t('两个人，两部手机，一条总在分岔的路。每件事都要掷了骰子才算数。','Two people, two phones, and a road that keeps forking. Nothing counts until it’s rolled.')}</p>
 <div class="stack">
 ${btn('new',t('开一个房间','Start a room'),{v:'net',c:'btn main'})}
 ${btn('go',t('输入房间号','Join with a code'),{v:'join'})}
 <div class="two">${btn('new',t('共用一部手机','Share one phone'),{v:'same',c:'btn ghost'})}${btn('new',t('先自己试玩','Try it alone'),{v:'solo',c:'btn ghost'})}</div></div>
 ${l.length?`<section class="saves"><h2>${t('继续上次的冒险','Pick up where you left off')}</h2>${l.map(saveRow).join('')}</section>`:''}
 <div class="two">${btn('open',t('怎么玩','How to play'),{v:'how',c:'link'})}${btn('open',t('设置','Settings'),{v:'menu',c:'link'})}</div></main></div>`)};
function saveRow(s){const was=ready&&s.r!==RULES();const hs=s.heroes.map(h=>ready?cleanHero(h):{name:cut(h&&h.name,12)}),act=[t('第一幕','Act one'),t('第二幕','Act two'),t('第三幕','Act three')][s.act|0],kind={net:t('两部手机','two phones'),same:t('一部手机','one phone'),solo:t('试玩','solo')}[s.kind]||'';
 return`<div class="save">${btn('resume',`<span class="faces">${!ready?'<i class="p0"></i><i class="p1"></i>':hs.map((h,i)=>`<i class="p${i}">${hero(h,null,{crop:'head',pose:'idle',player:i})}</i>`).join('')}</span><span class="slip-t"><b>${esc(hs[0].name)}${t(' 和 ',' and ')}${esc(hs[1].name)}</b><small>${was?`<em class="tag older">${t('旧版本','Older version')}</em>`:s.done?t('已经走完','finished'):act} · ${kind}${s.code?' · '+esc(s.code):''}</small></span>`,{v:s.id,c:'slip'})}${btn('drop',t('删除','Delete'),{v:s.id,c:'link small',name:t('删除这个存档','Delete this save')})}</div>`}

DRAW.rules=()=>{const s=S.set,row=(k,arr)=>`<div class="opts three">${arr.map((x,i)=>slip('set',k+':'+i,s[k]===i,pair(x[0]),pair(x[1]))).join('')}</div>`;
 put(app,`${backBar(S.back2lobby?'tolobby':'home',S.back2lobby?t('回到房间','Back to the room'):t('返回','Back'))}<main class="page"><h1>${t('这一局怎么玩','How do you want to play?')}</h1>
 <h2>${t('你们的关系','You two')}</h2><div class="opts">${MODES.map(m=>slip('set','mode:'+m[0],s.mode===m[0],pair(m[1]),pair(m[2]))).join('')}</div>
 <h2>${t('路有多长','Length')}</h2>${row('len',LENS)}
 <h2>${t('难度','Difficulty')}</h2>${row('diff',DIFFS)}
 <h2>${t('命运的脾气','Fate’s mood')}</h2>${row('chaos',CHAOS)}
 ${!ready?`<h2>${t('讲哪个故事','Which story?')}</h2><p class="hint">${t('书还在搬过来的路上……','The books are still on their way…')}</p>`:OPENWORLD&&(C.mains||[]).length?`<h2>${t('讲哪个故事','Which story?')}</h2><div class="opts">${slip('set','main:vote',s.main==='vote',t('到时候再选','Choose when you get there'),t('开场时从三个故事里投票','Vote on three stories at the start'))}${C.mains.filter(m=>!m.when).map(m=>slip('set','main:'+m.id,s.main===m.id,pair(m.title),`${pair(m.kind)} · ${esc(pair(m.hook))}`)).join('')}</div>`:''}
 ${!ready||C.origins?`<h2>${t('你们从前的事','Your life before this')}</h2><div class="opts two-up">${slip('set','pro:1',s.pro!==0,t('先讲一讲','Tell it first'),t('你们是谁，怎么认识的。大约三分钟','Who you are and how you met. About three minutes'))}${slip('set','pro:0',s.pro===0,t('直接上路','Straight to the road'),t('过去由骰子决定，写在人物页上','The dice decide your past. You’ll find it on your hero’s page'))}</div>`:''}
 <div class="foot">${btn('rulesok',S.back2lobby?t('就这样','Done'):S.kind==='net'?t('开房间','Open the room'):t('去捏角色','Make your characters'),{c:'btn main'})}</div></main>`)};

/* somebody was quicker than the network: say so kindly, and show how far it is */
const WAITS=[['正在点亮九个国度的灯','Lighting the lamps of nine realms'],['正在叫醒路上的人','Waking the people of the road'],['正在给鹅法官烫假发','Ironing the Goose Judge’s wig'],['正在把地图铺平','Smoothing out the map'],['正在数骰子，少了一颗','Counting the dice. One is missing'],['正在烧开主持人的茶','Boiling the host’s tea']];
DRAW.loading=()=>{const bad=LOAD.failed,pc=Math.round(100*LOAD.part());put(app,`${backBar('home',t('返回','Back'))}<main class="page narrow loading"><h1>${bad?t('没下载完','That didn’t all arrive'):t('马上就好','Nearly there')}</h1>
 ${bad?`<p>${t('网络断了一下。再试一次就行，已经下载的不用重来。','The connection dropped. Try again: what has already arrived is kept.')}</p>${btn('reload',t('再试一次','Try again'),{c:'btn main'})}`:`<p class="center">${pair(WAITS[Math.floor(Date.now()/2600)%WAITS.length])}</p><div class="loadbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pc}" aria-label="${t('下载进度','Progress')}"><i style="width:${pc}%"></i></div><p class="hint center">${t('第一次要下载全部的故事，以后就快了。','The first time brings all the stories. After that it’s quick.')}</p>`}</main>`)};
async function allLoaded(){if(ready)return true;S.screen='loading';render();const tick=setInterval(()=>{if(S.screen==='loading')render();else clearInterval(tick)},400);
 await LOAD.all;clearInterval(tick);return S.screen==='loading'&&!LOAD.failed}
DRAW.join=()=>{const e=S.netErr,why={missing:t('没有这个房间。看看房间号有没有打错？','No room with that code. Could there be a typo?'),full:t('这个房间已经有两个人了。','That room already has two players.'),offline:t('连不上网络。检查一下，再试一次。','Can’t reach the network. Check it and try again.'),version:t('你们两边的游戏版本不一样，刷新一下页面。','Your phones have different versions. Please refresh the page.'),denied:t('服务器没有答应，过一会儿再试。','The server said no. Try again in a little while.')}[e]||(e?t('没连上，再试一次。','That didn’t work. Try again.'):'');
 put(app,`${backBar('home',t('返回','Back'))}<main class="page narrow"><h1>${t('输入房间号','Enter the room code')}</h1>
 <p>${t('六个字母和数字，朋友那边能看到。也可以把整个链接粘贴进来。','Six letters and numbers from your friend’s screen. Pasting the whole link works too.')}</p>
 <label class="field"><span>${t('房间号','Room code')}</span><input data-in="code" value="${esc(S.typed||'')}" maxlength="120" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" class="code"></label>
 ${why&&!S.linking?`<p class="warn" role="alert">${why}</p>`:''}
 ${btn('join',S.linking?t('正在进门……','Opening the door…'):t('进房间','Join'),{c:'btn main',dis:S.linking})}</main>`)};

DRAW.old=()=>{put(app,`${backBar('home',t('返回','Back'))}<main class="page narrow lobby"><h1>${t('游戏更新过了','The game has been updated')}</h1>
 <p class="big">${t('规则和故事都变了，这段旅程没法接着走。你们俩还在，随时可以重新出发。','This journey can’t go on under the new rules. The two of you are still here, and can set out again.')}</p>
 ${S.oldVersion?'':netNote()}<div class="guests">${S.heroes.map((h,i)=>h?`<section class="guest p${i}"><div class="fig">${hero(h,vis0(h),{crop:'full',pose:'idle',player:i,label:h.name})}</div><h2>${esc(h.name)}</h2></section>`:'').join('')}</div>
 <div class="stack">${btn('afresh',t('还是这两个人，重新出发','Start a new journey with the same two'),{c:'btn main'})}${btn('drop',t('删除旧的旅程','Delete it'),{v:S.old,c:'btn ghost'})}</div>
 ${S.kind==='net'?`<p class="hint center">${t('另一部手机会跟着一起换到新的旅程。','The other phone will follow you to the new journey.')}</p>`:''}</main>`)};

DRAW.lobby=()=>{
 const me=S.me,you=1-me,p=S.peer,set=S.set,on=here(you+1);
 const side=i=>{const h=S.heroes[i],mine=i===me,rd=mine?S.ready:p&&p.g===S.gno&&p.ready;
  return`<section class="guest p${i}">${bubbleHTML(i)}<div class="fig">${h?hero(h,vis0(h),{crop:'full',pose:rd?'cheer':'idle',player:i,label:h.name}):`<div class="nobody" aria-hidden="true">?</div>`}</div>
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
const vis0=h=>once('vis'+JSON.stringify([h.race,h.cls,h.bg,h.trait,h.pts]),()=>{try{return new Game({seed:1,mode:'coop',len:0,diff:1,chaos:0},[h,h]).snap()[0]}catch(e){return null}});
function netNote(){
 if(S.oldVersion)return`<div class="note warn" role="alert">${t('两部手机的游戏版本不一样。两边都刷新一下就好。','Your two phones have different versions of the game. Refresh both, and all is well.')} ${btn('reload',t('刷新','Refresh'),{c:'chip'})}</div>`;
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
/* gender tips the odds of hair, clothes and beard, and a body type picked by hand counts instead of it. Nothing is ever ruled out */
const rollLook=(race,gender,frame)=>Art.fixLook(Art.sets?Art.randomLook(newSeed(),{race,...(frame&&frame!=='auto'?{frame}:{gender})}):Art.randomLook(race),race);
const partOf=k=>lookTabs().flatMap(x=>x.parts).find(p=>p.key===k);
/* a gender suggests a frame, until somebody picks one by hand. It limits nothing */
function setFrame(h){const p=partOf('frame'),g=GENDERS.findIndex(x=>x.includes(h.gender));if(!p||g<0)return;const n=p.opts.length-1;h.look.frame=p.opts[[0,n,Math.floor(n/2),Math.floor(n/2)][g]].v}
function randomHero(){const race=anyKey(C.races),cls=anyKey(C.classes),w=Math.random();
 const gender=pair(w<.45?GENDERS[0]:w<.9?GENDERS[1]:GENDERS[2]),h={name:pic(NAMES[L]),gender,race,cls,bg:anyKey(C.bgs),trait:anyKey(C.traits),flaw:anyKey(C.flaws),goal:anyKey(C.goals),bio:'',pts:randomPts(cls),look:rollLook(race,gender),lang:L?'en':'zh'};setFrame(h);return h}
const heroKey=i=>S.kind==='same'&&i?'hero2':'hero';
function openMaker(i,h){L=(h?h.lang==='en':prefs.lang==='en')?1:0;S.m={i,h:h?JSON.parse(JSON.stringify(h)):randomHero(),tab:'who',sub:'sets',locks:{},framed:!!h,undo:[],fresh:!h,last:!h&&store.get(heroKey(i))};S.screen='maker';render()}
const M=()=>S.m;
function change(f){const m=S.m;m.undo.push(JSON.stringify(m.h));if(m.undo.length>60)m.undo.shift();f(m.h);m.h.look=Art.fixLook(m.h.look,m.h.race);render()}
const chips=(k,arr)=>`<div class="chips">${arr.map(([v,label,on])=>btn(k,label,{v,on,c:'chip'})).join('')}</div>`;
const statTotal=(h,s)=>1+(C.classes[h.cls].s[s]||0)+(C.races[h.race].s[s]||0)+(C.bgs[h.bg].s[s]||0)+(h.pts[s]||0);
const statBonus=o=>Object.keys(o.s).map(s=>`${statN(s)} +${o.s[s]}`).join(t('，',', '));
const startSkills=cls=>[1,2].map(n=>C.pool[cls]+n);

const pathsHTML=cls=>{const S1=C.classStory&&C.classStory[cls],l=(S1&&S1.paths||[]).map(k=>C.paths&&C.paths[k]).filter(Boolean);return l.length?`<p><small>${t('以后可以走的路','Paths you may take later')}</small><br><b>${l.map(q=>pair(q.n)).join(t('，或者 ',' or '))}</b></p>`:''};
const TABS=[['who',['身份','Who']],['craft',['本领','Craft']],['heart',['性格','Heart']],['look',['模样','Looks']]];
const PANEL={
 who:h=>`<label class="field"><span>${t('名字','Name')}</span><input data-in="name" value="${esc(h.name)}" maxlength="12" autocomplete="off" spellcheck="false"></label>
  <h2>${t('性别','Gender')}</h2>${chips('gender',GENDERS.map(g=>[g[L],pair(g),GENDERS.some(x=>x===g)&&g.includes(h.gender)]))}
  <label class="field"><span>${t('或者自己写','Or in your own words')}</span><input data-in="gender" value="${GENDERS.some(g=>g.includes(h.gender))?'':esc(h.gender)}" maxlength="12" autocomplete="off"></label>
  <h2>${t('种族','People')}</h2><div class="opts two-up">${Object.keys(C.races).map(k=>slip('race',k,h.race===k,pair(C.races[k].n),`${pair(C.races[k].d)}${t('。','. ')}${statBonus(C.races[k])}`)).join('')}</div>`,
 craft:h=>`<h2>${t('职业','Class')}</h2><div class="opts two-up">${Object.keys(C.classes).map(k=>{const c=C.classes[k];return slip('cls',k,h.cls===k,pair(c.n),t(`靠${statN(c.main)}吃饭，${c.hp} 点生命`,`Lives by ${statN(c.main)}, ${c.hp} health`))}).join('')}</div>
  <div class="teach"><h3>${t(`${pair(C.classes[h.cls].n)}一开始会的`,`A ${pair(C.classes[h.cls].n)} starts with`)}</h3>${startSkills(h.cls).map(id=>`<p><b>${pair(SK[id].n)}</b> <em class="el ${SK[id].e}">${pair(C.elem[SK[id].e])}</em><br>${esc(skillWords(id,1,null))}</p>`).join('')}${pathsHTML(h.cls)}</div>
  <h2>${t('来历','Background')}</h2><div class="opts">${Object.keys(C.bgs).map(k=>{const b=C.bgs[k];return slip('bg',k,h.bg===k,pair(b.n),`${esc(pair(b.call))}${t('。','. ')}${statBonus(b)}${t('，',', ')}${t(`带 ${10+(b.g||0)} 金币`,`${10+(b.g||0)} gold`)}${b.p?t(`，多 ${b.p} 瓶药`,`, ${b.p} extra potion${b.p>1?'s':''}`):''}${b.b?t('，一颗炸弹',', a bomb'):''}`)}).join('')}</div>
  <h2>${t('分 4 点本事','Spend 4 points')}</h2><p class="points">${t(`还剩 <b>${4-ptsUsed(h)}</b> 点`,`<b>${4-ptsUsed(h)}</b> left`)}</p>
  <div class="stats">${STATS.map(s=>`<div class="stat"><span class="ic">${icon(s,28)}</span><span class="slip-t"><b>${statN(s)}${C.classes[h.cls].main===s?` <em class="mainstat">${t('主属性','main')}</em>`:''}</b><small>${pair(STAT_HELP[s])}</small></span>${btn('pt','−',{v:s+'-',c:'step',dis:!h.pts[s],name:t(`${statN(s)}减一`,`Less ${statN(s)}`)})}<output>${statTotal(h,s)}</output>${btn('pt','+',{v:s+'+',c:'step',dis:ptsUsed(h)>=4,name:t(`${statN(s)}加一`,`More ${statN(s)}`)})}</div>`).join('')}</div>`,
 heart:h=>`<h2>${t('性子','Temperament')}</h2>${chips('trait',Object.keys(C.traits).map(k=>[k,`${pair(C.traits[k].n)} <small>${statN(C.traits[k].s)} +2</small>`,h.trait===k]))}<p class="hint">${t('掷这一项的骰子时会多 2 点。','You add 2 when you roll for that stat.')}</p>
  <h2>${t('毛病','Flaw')}</h2>${chips('flaw',Object.keys(C.flaws).map(k=>[k,pair(C.flaws[k].n),h.flaw===k]))}<p class="hint">${t('路上会时不时发作，好坏都有。','It shows up along the way, for better and worse.')}</p>
  <h2>${t('心愿','Goal')}</h2>${chips('goal',Object.keys(C.goals).map(k=>[k,pair(C.goals[k].n),h.goal===k]))}<p class="hint">${t('走到最后，故事会告诉你有没有实现。','The ending tells you whether it came true.')}</p>
  <label class="field"><span>${t('关于这个人，再说一句（80 字以内）','One more thing about them (up to 80 characters)')}</span><textarea data-in="bio" maxlength="80" rows="2">${esc(h.bio)}</textarea></label>`,
 look:h=>lookPanel(h)};
const ptsUsed=h=>STATS.reduce((a,s)=>a+(h.pts[s]||0),0);
/* ---- looks. Everything here is read from Art.LOOK, Art.sets and Art.bodies, so it grows with them ---- */
const LOCK=on=>`<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 11h14v10H5z" fill="currentColor"/><path d="${on?'M8 11V7a4 4 0 0 1 8 0v4':'M8 11V7a4 4 0 0 1 7.6-1.7'}" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>`;
const groupKind=g=>g.kind||({body:'body',face:'face',hair:'face',details:'face'}[g.id]||'clothes');
const groups=()=>lookTabs().filter(g=>!S.m.wardrobe||groupKind(g)==='clothes'||g.id==='hair');
const closeness=(g,p)=>(p&&p.crop)||(p&&['tail','wings'].includes(p.key)?'full':'')||g.crop||(groupKind(g)==='face'?'bust':'full');
/* how close the large preview should be: the whole figure for body and clothes, the head for the face */
function previewCrop(){const m=S.m;if(m.tab!=='look'||m.sub==='sets')return'full';const g=groups().find(g=>g.id===m.sub)||groups()[0],p=partOf(m.touched||m.open||'');return closeness(g,p&&g.parts.includes(p)?p:null)}
const optName=(p,h)=>{const o=p.opts.find(o=>o.v===h.look[p.key]);return o?pair(o.n):''};
const lockBtn=p=>{const on=!!S.m.locks[p.key];return btn('lock',LOCK(on),{v:p.key,on,c:'lock',name:t(`${on?'已锁住':'锁住'}${pair(p.n)}，骰子${on?'不会改':'就不会改'}`,`${on?'Locked':'Lock'} ${pair(p.n)} against the dice`)})};
const dot=o=>o&&o.c?`<i class="dot" style="background:linear-gradient(90deg,${o.c} 50%,${o.c2||o.c} 50%)"></i>`:'';
/* a step: five words in a row when there are few, otherwise minus and plus with the word between. Nothing to drag */
function stepRow(p,h){const at=p.opts.findIndex(o=>o.v===h.look[p.key]),name=pair(p.n);
 return`<div class="steprow"><span class="step-n">${name}</span><div class="stepper">${btn('look','−',{v:p.key+':'+(at-1),c:'step',dis:at<=0,name:t(name+'，少一点',name+', less')})}<output>${optName(p,h)}</output>${btn('look','+',{v:p.key+':'+(at+1),c:'step',dis:at>=p.opts.length-1,name:t(name+'，多一点',name+', more')})}</div>${lockBtn(p)}</div>`}
function fold(p,h,g){const open=S.m.open===p.key,cur=p.opts.find(o=>o.v===h.look[p.key]);
 return`<section class="fold ${open?'open':''}"><div class="fold-h"><button type="button" data-a="fold" data-v="${esc(p.key)}" class="fold-b" aria-expanded="${open}"><b>${pair(p.n)}</b><span>${dot(cur)}${cur?pair(cur.n):''}</span><i class="arrow" aria-hidden="true"></i></button>${lockBtn(p)}</div>${open?`<div class="fold-in">${p.type==='color'?swatches(p,h):tiles(p,h,g)}</div>`:''}</section>`}
const swatches=(p,h)=>`<div class="swatches">${p.opts.map((o,i)=>`<button type="button" data-a="look" data-v="${esc(p.key+':'+i)}" class="sw" aria-pressed="${o.v===h.look[p.key]}"><i style="${o.c?`background:linear-gradient(90deg,${o.c} 50%,${o.c2||o.c} 50%)`:''}"></i>${pair(o.n)}</button>`).join('')}</div>`;
/* options as small pictures of this very hero wearing each of them; drawn only while the section is open */
function tiles(p,h,g){if(p.pic===false)return chips('look',p.opts.map((o,i)=>[p.key+':'+i,pair(o.n),o.v===h.look[p.key]]));const near=closeness(g,p),crop=near==='full'?'full':near==='bust'&&groupKind(g)==='face'?'head':near;
 return`<div class="tiles c-${crop}">${p.opts.map((o,i)=>`<button type="button" data-a="look" data-v="${esc(p.key+':'+i)}" class="tile" aria-pressed="${o.v===h.look[p.key]}">${small(h,{[p.key]:o.v,...(g.id==='hair'&&partOf('head')&&p.key!=='head'?{head:'none'}:{})},crop)}<span>${pair(o.n)}</span></button>`).join('')}</div>`}
const small=(h,change,crop)=>{try{return Art.figure({...h,look:Art.fixLook({...h.look,...change},h.race)},null,{crop,base:false,...EMPTY(Object.keys(change)[0])})}catch(e){return''}};
/* what somebody holds in the hand only shows without a weapon */
const EMPTY=k=>k==='held'?{gear:false}:{};
const setTiles=(a,list,h)=>`<div class="tiles c-full">${list.map((x,i)=>`<button type="button" data-a="${a}" data-v="${i}" class="tile">${small(h,x.look,'full')}<span>${Array.isArray(x.n)?pair(x.n):esc(x.n)}</span></button>`).join('')}</div>`;
const myLooks=()=>{const l=store.get('looks',[]);return Array.isArray(l)?l.filter(x=>x&&x.look).slice(0,6):[]};
/* parts that belong together share a small heading */
const heading=(p,before)=>p.grp&&(!before||!before.grp||before.grp[1]!==p.grp[1])?`<h3>${pair(p.grp)}</h3>`:'';
function lookPanel(h){const m=S.m,G=groups(),tab=m.sub==='sets'?null:G.find(g=>g.id===m.sub)||G[0],saved=myLooks();
 const dice=`<div class="chips dicebar"><span class="dice-l">${icon('dice',26)}<span class="sr">${t('掷骰子','Roll the dice for')}</span></span>${m.wardrobe?'':btn('roll',t('整个样子','Whole look'),{v:'all',c:'chip'})+btn('roll',t('只掷脸','Face only'),{v:'face',c:'chip'})}${btn('roll',t('只掷衣服','Clothes only'),{v:'clothes',c:'chip'})}</div>`;
 const tabs=`<div class="pages looktabs">${btn('sub',t('整套','Outfits'),{v:'sets',on:!tab,c:'chip'})}${G.map(g=>btn('sub',pair(g.n),{v:g.id,on:tab===g,c:'chip'})).join('')}</div>`;
 if(!tab)return`${dice}${tabs}${Art.sets?`<h2>${t('现成的一整套','Ready-made outfits')}</h2>${setTiles('wearset',Art.sets,h)}`:''}
  <h2>${t('我存下的样子','Looks I saved')} <small>${saved.length}/6</small></h2>${saved.length?`${setTiles('wearmine',saved,h)}<div class="chips">${saved.map((x,i)=>btn('dropmine',t(`删掉“${esc(x.n)}”`,`Delete “${esc(x.n)}”`),{v:i,c:'link small'})).join('')}</div>`:`<p class="hint">${t('存下来，下次还能穿。只存在这部手机上。','Save one and wear it again next time. It stays on this phone.')}</p>`}
  ${saved.length<6?`<label class="field"><span>${t('给现在这身起个名字','Name what you’re wearing now')}</span><input data-in="lookname" maxlength="12" autocomplete="off" enterkeyhint="done"></label>${btn('savelook',t('存下来','Save this look'),{c:'btn ghost slim'})}`:''}`;
 const step=p=>p.type==='step',coarse=tab.parts.filter(p=>!p.fine),fine=tab.parts.filter(p=>p.fine),preset=Art.bodies&&groupKind(tab)==='body';
 return`${dice}${tabs}${preset?`<h2>${t('先挑一个大概','Start from a shape')}</h2>${setTiles('wearbody',Art.bodies,h)}`:''}
  ${coarse.map((p,i)=>heading(p,coarse[i-1])+(step(p)?stepRow(p,h):fold(p,h,tab))).join('')}
  ${fine.length?`<section class="fold ${m.fine?'open':''}"><div class="fold-h"><button type="button" data-a="finer" class="fold-b" aria-expanded="${!!m.fine}"><b>${t('微调','Fine tuning')}</b><span>${t(`${fine.length} 项`,`${fine.length} more`)}</span><i class="arrow" aria-hidden="true"></i></button></div>${m.fine?`<div class="fold-in">${btn('unfine',t('回到预设','Back to the preset'),{c:'btn ghost slim'})}${fine.map((p,i)=>heading(p,fine[i-1])+(step(p)?stepRow(p,h):fold(p,h,tab))).join('')}</div>`:''}</section>`:''}`}
/* change a look, but leave locked parts alone */
const dress=(h,change)=>{for(const k in change)if(!S.m.locks[k]&&partOf(k))h.look[k]=change[k]};

/* the wardrobe during a game: clothes and hair, for the eyes only */
function openWardrobe(i){const h=S.heroes[i],w=S.wear[i];S.m={i,h:{...h,look:{...(w?w.look:h.look)}},wardrobe:true,own:!!(w&&w.own),tab:'look',sub:'sets',undo:[],locks:{}};openSheet({k:'wardrobe'})}
function wardrobeSheet(){const m=S.m,v={...S.g.snap()[m.i],own:m.own};
 return`<div class="wr-top"><div class="fig p${m.i}">${once('wr'+JSON.stringify([m.h.look,m.own,previewCrop(),v.lvl,v.gear,v.conds]),()=>Art.figure(m.h,v,{crop:previewCrop(),player:m.i,label:m.h.name}))}</div><div class="wr-side">${btn('ownclothes',m.own?t('正在穿自己的衣服','Showing my own clothes'):t('正在穿装备','Showing my gear'),{on:m.own,c:'chip'})}${btn('undo',t('撤销','Undo'),{c:'chip',dis:!m.undo.length})}${btn('wearok',t('就穿这身','Wear this'),{c:'btn main'})}</div></div>
 <p class="hint">${t('只是换个样子，不影响本事。对方也看得到。','It changes how you look, never what you can do. Your friend sees it too.')}</p>${lookPanel(m.h)}`}

DRAW.maker=()=>{const m=S.m,h=m.h,c=C.classes[h.cls];
 if(!app.querySelector('.maker'))app.innerHTML=`<div class="maker"><div class="mk-left"><div class="mk-bar"></div><div class="mk-fig"></div><div class="mk-tools"></div></div><div class="mk-right"><div class="mk-tabs"></div><main class="mk-panel"></main></div><div class="mk-foot"></div></div>`;
 const q=x=>app.querySelector(x);q('.maker').classList.toggle('looking',m.tab==='look');
 put(q('.mk-bar'),`${btn('makerback',t('返回','Back'),{c:'link'})}${langSwitch()}`);
 drawMakerFigure();
 put(q('.mk-tools'),`${btn('diceall',t('全部重掷','Reroll all'),{c:'chip'})}${btn('undo',t('撤销','Undo'),{c:'chip',dis:!m.undo.length})}${m.last?btn('lasthero',t(`用上次的 ${esc(cleanHero(m.last).name)}`,`Use ${esc(cleanHero(m.last).name)} again`),{c:'chip hot'}):''}`);
 put(q('.mk-tabs'),TABS.map(x=>btn('tab',pair(x[1]),{v:x[0],on:m.tab===x[0],c:'tab'})).join(''));
 if(put(q('.mk-panel'),PANEL[m.tab](h))&&m.scroll){m.scroll=false;const y=q('.mk-right').getBoundingClientRect().top+scrollY-q('.mk-left').offsetHeight;if(innerWidth<760&&scrollY>y)scrollTo(0,Math.max(0,y))}
 put(q('.mk-foot'),btn('makerok',S.kind==='same'?(m.i?t('第二位好了，出发','Player two is done, let’s go'):t('第一位好了','Player one is done')):t('就是 TA 了','That’s the one'),{c:'btn main'}))};
function drawMakerFigure(){const m=S.m,h=m.h,box=app.querySelector('.mk-fig');if(!box)return;let ch;try{ch=cleanHero(h)}catch(e){return}
 put(box,`<div class="fig p${m.i}">${hero(ch,m.tab==='look'?null:vis0(ch),{crop:previewCrop(),pose:'idle',player:m.i,label:ch.name,...EMPTY(m.touched)})}</div>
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
const isRound=r=>!!r.same&&r.k!=='talk';
const says=r=>r.lines.filter(l=>l.k==='say');
const heavy=r=>says(r).length>2||r.lines.some(l=>l.k==='versus'||l.k==='roll'||l.k==='d6'||l.c==='wild'||(l.c==='bad'&&l.k==='say'));
/* the story before the story: big pictures, a few lines a page */
const PRO=['intro','origin','bond'],calmPage=r=>!!r&&PRO.includes(r.k);
const played=()=>!!store.get('played');
const light=r=>r.k==='talk'||(['mini','news','board'].includes(r.k)&&!heavy(r));
function joins(r,ph){return light(r)||((isRound(r)||r.k==='battle')&&ph.k==='battle'&&(isRound(r)||says(r).length<=2))}
/* a question that reads differently for each player */
function mineOf(ph,w){const e=ph.each&&ph.each[w];if(!e)return ph;const o={...ph,...e};if(o.title&&o.title.t){o.ta=o.title.a;o.title=o.title.t}return o}
const much=(g,a,b)=>{let n=0;for(let i=a;i<=b;i++)n+=g.reports[i].lines.reduce((s,l)=>s+long(l),0);return n}; // how much there is to read in reports a to b
function view(){const g=S.g,w=viewer(),n=g.reports.length,ph=g.phase,s=S.seen[w];
 if(wantsRecap(s))return{k:'prev',w,pre:[],r:null,i:null};
 let j=s;while(j<n-1&&light(g.reports[j])&&(g.reports[j].k==='talk'||much(g,s,j+1)<260))j++; // several small steps in a row share one screen with the next thing
 if(j>s&&['twist','end'].includes(g.reports[j].k))j--; // these two stand alone
 const pre=[];for(let i=s;i<j;i++)pre.push(i);
 const join=ph&&s<n&&j===n-1&&joins(g.reports[j],ph)&&(['talk','battle'].includes(ph.k)||g.reports[j].k==='talk'||much(g,s,j)<260);
 if(s<n&&!join)return{k:'report',i:j,r:g.reports[j],w,pre};
 if(!ph)return{k:'end',w};
 if(S.kind==='same'){const first=[0,1].find(waits);
  if(first!=null&&first!==w){if(sharedRead()&&!ph.duel&&['battle','loot','level','shop','town','board','promote','legend','quest','folk','talk','court'].includes(ph.k)){S.hold=first;/* nothing secret here, so no cover */return view()}return{k:'cover',to:first,w}}}
 return{k:'ask',i:join?j:null,r:join?g.reports[j]:null,ph:mineOf(ph,w),w,pre:join?pre:[]}}

DRAW.play=()=>{
 const v=view();L=S.kind==='same'?(S.heroes[v.k==='cover'?v.to:v.w].lang==='en'?1:0):prefs.lang==='en'?1:0;document.documentElement.lang=L?'en':'zh-CN';
 if(v.k==='end'){S.screen='end';return render()}
 if(!app.querySelector('.play'))app.innerHTML=`<div class="play"><header class="hud">${[0,1].map(i=>`<button type="button" class="seat p${i}" data-a="open" data-v="hero:${i}"><span class="head"></span><span class="lv"></span><span class="who-line"></span><span class="hp"><i></i><em></em></span><span class="strip"></span></button><div class="bub b${i}" aria-live="polite"></div>`).join('')}</header>
  <div class="table"><div class="left"><div class="notes"></div><section class="stage"></section><div class="goalbox"></div><section class="foes"></section></div>
  <main class="tale"><div class="lines"></div><div class="live"></div><div class="ask"></div><div class="sayline"></div><div class="foot"></div></main></div><div class="coverbox"></div></div>`;
 const q=x=>app.querySelector(x),key=[v.k,v.k==='report'?v.i:v.k==='prev'?'p':S.steps,v.k==='cover'?v.to:v.w,S.page||0].join(':'),fresh=key!==S.viewKey;
 if(fresh){S.viewKey=key;S.guard=Date.now()+300;stopReveal();S.fate=false;hush();if(S.sheet&&(S.sheet.k==='own'||S.sheet.k==='sure'))S.sheet=null;S.older=false}
 put(q('.coverbox'),v.k==='cover'?`<div class="cover p${v.to}"><div class="cover-in">${hero(S.heroes[v.to],S.g.snap()[v.to],{crop:'bust',pose:'idle',player:v.to})}<h1>${t(`把手机交给 ${esc(nameOf(v.to))}`,`Pass the phone to ${esc(nameOf(v.to))}`)}</h1><p>${t('另一位先别偷看。','No peeking, the other one.')}</p>${btn('mine',t(`我是 ${esc(nameOf(v.to))}`,`I’m ${esc(nameOf(v.to))}`),{v:v.to,c:'btn main'})}</div></div>`:'');
 q('.play').classList.toggle('covered',v.k==='cover');
 if(v.k==='cover'){if(fresh)focusOn('.cover .btn');return}
 TERM.seen=new Set();LISTENED.clear();
 const g=S.g,ph=v.ph,fight=v.k==='ask'?ph.k==='battle':v.k==='report'&&!!(isRound(v.r)||v.r.k==='battle'),r=v.r;
 if(v.k==='ask'&&v.i!=null)S.shown[v.w]=v.i;
 q('.play').classList.toggle('fight',fight);q('.play').classList.toggle('mapping',v.k==='ask'&&['map','realm','route'].includes(ph.k));q('.play').classList.toggle('big',v.k==='ask'&&!!ph.big);
 drawHud(v,fight);put(q('.notes'),netNote());drawStage(v,fight,fresh);put(q('.goalbox'),goalLine(v,fight));
 const pre=v.pre.map(i=>recapHTML(g.reports[i],i,v.w,ph||{})).join('');
 const lines=v.k==='prev'?prevHTML():v.k==='report'?(S.page?'':pre)+reportHTML(r,v.i,v.w):r?pre+recapHTML(r,v.i,v.w,ph):'';
 q('.play').classList.toggle('before',v.k==='ask'?PRO.includes(ph.k):calmPage(r));q('.play').classList.toggle('telling',v.k==='prev'||!!(r&&r.k==='sofar'));q('.play').classList.toggle('airy',v.k==='report'&&airy(r,v.i)&&!(pre&&!S.page));
 const box=q('.lines');if(put(box,lines)){if(fresh&&!atOnce(v))startReveal(box,v.k==='ask');else showAll(box)}
 put(q('.live'),r&&S.ai?S.ai.say.filter(s=>s.r===v.i).map(s=>`<p class="host live-host"><small>${esc(S.ai.name||t('现场主持人','Live host'))}${t(' 说',' says')}</small>${esc(pair(s.t))}</p>`).join(''):'');
 put(q('.ask'),v.k==='ask'?askHTML(v,ph):'');put(q('.sayline'),sayLine(v,ph));drawFoot();fitPicture(v);
 const chatting=v.k==='ask'&&ph.k==='talk',still=chatting&&S.chatting;S.chatting=chatting;q('.play').classList.toggle('chatting',chatting);
 if(fresh&&still){const f=q('.sayline textarea');if(f&&S.sent){f.value='';S.sent=false;if(matchMedia('(pointer:fine)').matches)f.focus({preventScroll:true})}if(scrollY>q('.stage').offsetHeight)scrollTo({top:0,behavior:calm()?'auto':'smooth'});if(prefs.speak)speak(lastSaid(ph,v.w))}
 else if(fresh){scrollTo(0,0);const h=q('.tale h1')||q('.tale h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}
  if(prefs.speak)speak(v.k==='prev'?soFar(plotNow()).map(words).join(' '):v.k==='report'?[tx(r.title,r.ta),...pages(r)[S.page||0].filter(l=>l.k==='say').map(l=>tx(l.t,l.a))].join(L?' ':'。'):[ph.title&&tx(ph.title,ph.ta),...ph.text.map(l=>tx(l.t,l.a))].filter(Boolean).join(L?' ':'。'))}};
const focusOn=x=>{const n=app.querySelector(x);if(n)n.focus({preventScroll:true})};
/* on a quiet page the picture gets the room that the text leaves */
function fitPicture(v){const pl=app.querySelector('.play'),sc=pl.querySelector('.stage div.scene'),last=pl.querySelector('.lines .ln:last-child'),foot=pl.querySelector('.foot');pl.style.removeProperty('--pic');
 if(v.k!=='report'||!pl.classList.contains('airy')||innerWidth>=760||innerWidth>innerHeight||!sc||!last||S.rv&&!S.rv.done)return;
 const room=innerHeight-(last.getBoundingClientRect().bottom+scrollY)-foot.offsetHeight-26;pl.style.setProperty('--pic',Math.round(Math.max(innerHeight*.27,Math.min(innerHeight*.56,sc.offsetHeight+room)))+'px')}
function drawFoot(){const b=app.querySelector('.foot');if(!b||!S.viewKey)return;const rep=/^(report|prev)/.test(S.viewKey),v=rep?view():null,pro=v&&v.r&&calmPage(v.r)&&played();
 put(b,rep?(pro?btn('skippro',t('这段我听过，往下走','I know this part, go on'),{c:'link'}):'')+btn('next',S.rv&&!S.rv.done?t('跳过','Skip'):t('继续','Continue'),{c:'btn main go'}):'')}

/* ---- the two heroes on top ---- */
const snapOf=v=>v.k==='report'?v.r.snap:S.g.snap();
const num=(k,n,label)=>`<span class="n-${k}">${icon(k,16)}<b>${n}</b><span class="sr">${label}</span></span>`;
function drawHud(v,fight){const sn=snapOf(v),g=S.g,live=v.k==='ask';
 [0,1].forEach(i=>{const s=sn[i],el=app.querySelector(`.seat.p${i}`),q=x=>el.querySelector(x),h=S.heroes[i];
  put(q('.head'),hero(h,s,{crop:'head',pose:s.hp<=0?'down':'idle',player:i}));put(q('.lv'),`<span class="sr">${t('等级','Level')} </span>${s.lvl}`);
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
/* calm: the villain is only talking to you */
function scene(b,k,act,calm){const m=['boss','stairs'].includes(k)?mainId():null;if(m&&calm&&k==='boss')k=m+'_villain';const id=[b,k,act,S.set.seed%97,m&&m+looksKey()].join();if(!sceneCache.has(id)){if(sceneCache.size>24)sceneCache.clear();sceneCache.set(id,Art.scene(b,k,{seed:S.set.seed%97+act,act,people:false,...(m?{main:m,heroes:looksNow()}:{})}))}return sceneCache.get(id)}
function drawStage(v,fight,fresh){
 const g=S.g,r=v.r,ask=v.k==='ask',now=!r&&!ask,art=fight?'battle':ask?v.ph.art:now?'map':r.art,act=ask||now?g.act:r.act,bio=ask&&v.ph.biome||(ask||now?g.here||g.biomes[g.act]:r.biome);
 const sn=snapOf(v),i=v.i,before=i>0?g.reports[i-1].snap:null,won=r&&r.lines.some(l=>l.k==='dm'&&l.s==='win');
 const duel=fight&&S.set.mode==='versus'&&g.b&&g.b.o.duel;
 const pose=k=>sn[k].hp<=0?'down':won?'cheer':before&&r&&r.snap[k].hp<before[k].hp?'hurt':r&&r.lines.some(l=>l.k==='roll'&&l.p===k&&l.nat===20)?'cheer':'idle';
 const talkTo=ask&&v.ph.k==='talk'?talkSeat(v.ph,v.w):-1,meet=ask&&v.ph.k==='folk';
 const atlas=ask&&['map','realm','route'].includes(v.ph.k);
 const only=ask?(v.ph.k==='origin'?v.w:null):r&&r.k==='origin'?((pages(r)[S.page||0]||[]).find(l=>l.p!=null)||{p:null}).p:null;
 const foes=fight&&!duel?(ask?g.view():S.foesAt[i]||[]):[];
 const fig=k=>`<div class="fig p${k} ${pose(k)}">${hero(S.heroes[k],sn[k],{crop:'full',pose:pose(k),player:k,label:nameOf(k)})}</div>`;
 const foe=e=>`<div class="foe ${e.hp<=0?'gone':''} ${e.boss?'boss':e.lab}">${foePic(e.spr,e)}</div>`;
 const secret=g.P[v.w].mission,tools=[btn('open',`${icon('codex',20)}<span>${t('见闻录','Codex')}</span>`,{v:'codex',c:'tool'}),secret&&(S.kind!=='same'||ask)?btn('open',`${icon('secret',20)}<span>${t('纸条','Note')}</span>`,{v:'secret',c:'tool'}):'',S.kind==='net'?btn('open',`${icon('talk',20)}<span>${t('说话','Talk')}</span>`,{v:'talk',c:'tool'}):'',btn('open',`${icon('menu',20)}<span>${t('菜单','Menu')}</span>`,{v:'menu',c:'tool'})].join('');
 const law=g.law,bt=C.biomes[bio],step=ask&&act===g.act&&!g.world?` ${Math.min(g.node+1,g.per)}/${g.per}`:'';
 const bar=`<div class="bar">${btn('open',fight?`<b>${duel?t('决斗，','Duel, '):''}${t(`第 ${ask?v.ph.round:r.ta?r.ta.n:1} 回合`,`${duel?'round':'Round'} ${ask?v.ph.round:r.ta?r.ta.n:1}`)}</b><small>${pair(bt.n)} · ${pair(law.n)}</small>`:`<b>${pair(bt.n)}</b><small>${ask&&g.map?t(`<b class="left">还剩 ${g.left} 天</b>`,`<b class="left">${g.left} day${g.left===1?'':'s'} left</b>`):t(`第${'一二三'[act]}幕${step}`,`Act ${act+1}${step}`)} · ${pair(law.n)}</small>`,{v:'codex:laws',c:'where'})}<nav class="tools" aria-label="${t('工具','Tools')}">${tools}</nav></div>`;
 put(app.querySelector('.stage'),talkTo>=0?talkStage(v.ph.with[talkTo],bio,act,tools,v.ph):atlas?`<div class="look atlas">${v.ph.k==='map'?realmMap(v.ph,v.w):worldMap(v.ph,v.w)}</div>`+bar:`<div class="look"><div class="scene">${scene(bio,art,act,(ask?v.ph.k:r&&r.k)==='meet')}</div><div class="cast ${fight?(duel?'duel':'fighting'):''}"><div class="heroes ${only!=null?'only':''}">${only!=null?fig(only):fig(0)+fig(1)}</div>${foes.length?`<div class="mob n${foes.length}">${foes.map(foe).join('')}</div>`:''}${meet?`<div class="locals">${v.ph.opts[v.w].filter(o=>o.who).map(o=>`<div class="fig">${bodyOf(o.who,'full',false)}</div>`).join('')}</div>`:''}</div></div>`+bar);
 put(app.querySelector('.foes'),foes.map((e,n)=>{const was=before&&S.foesAt[i-1]?S.foesAt[i-1][n]:null;return e.hp<=0&&was&&was.hp<=0?'':foePlate(e,ask,was)}).join(''))}
function foePlate(e,ask,was){const pc=100*e.hp/e.max,a=was&&was.max===e.max?100*was.hp/was.max:pc,st=stWords(e.st);
 return`<div class="plate ${e.hp<=0?'gone':''}"><div class="p1l"><b>${esc(pair(e.n))}</b>${e.lab==='elite'?`<em>${t('强敌','tough')}</em>`:''}${e.lv?`<em class="lvl">${e.lv} ${t('级','lv')}</em>`:''}<span class="hp"><i style="width:${pc}%;--a:${a}%"></i><em>${e.hp<=0?t('倒下了','down'):`${e.hp}/${e.max}`}</em></span></div>
 ${e.hp>0?`<div class="p2l"><span>${t('怕','Weak to')} ${e.weak?`<em class="el ${e.weak}">${pair(C.elem[e.weak])}</em>`:'<em>???</em>'}</span>${ask&&e.in?`<span class="intent">${intent(e)}</span>`:''}${st.length?`<span class="st">${st.join(' · ')}</span>`:''}</div>${ask&&e.in&&e.in.say?`<p class="foesay">${txh(e.in.say.t,e.in.say.a)}</p>`:''}`:''}</div>`}
/* what a foe is about to do; the exact number only after studying it, and nothing in the great fog */
function intent(e){const x=e.in,k=x.k,to=who(x.t);if(k==='fog')return t('雾太大，看不清它要做什么','Too much fog to read it');
 const n=e.kn&&x.d?t(`，约 ${x.d} 点`,`, about ${x.d}`):'';
 return{hit:t(`要打 ${to}${n}`,`Will hit ${to}${n}`),heavy:t(`要重击 ${to}${n}！`,`Heavy blow at ${to}${n}!`),all:t(`要横扫你们俩${n}`,`Will sweep you both${n}`),charge:t('正在蓄力','Is gathering strength'),curse:t(`要骂 ${to}，让人虚弱`,`Will curse ${to}`),guard:t('要缩起来防守','Will guard'),heal:t('要给自己疗伤','Will heal itself')}[k]||'???'}

/* ---- the maps. The list of places below is the real control; a tap on the map does the same ---- */
const DANGER_WORD=[['远不是你们的对手','Far below you'],['旗鼓相当','About even'],['很危险','Dangerous'],['去了就是疯了','Madness']];
function realmMap(ph,w){const g=S.g,bio=ph.biome||g.biomes[g.act],mv=(g.mapView&&g.mapView(w))||ph.map,at=n=>ph.opts[w].findIndex(o=>o.to===n.id),can=n=>{const j=at(n);return j>=0&&!ph.opts[w][j].dis};
 const places=mv.nodes.map(n=>({x:n.x,y:n.y,ic:n.ic,mark:n.mark||undefined,state:n.id===mv.at?'here':n.done?'done':n.ic==='unk'?'fog':'seen',d:n.danger==null?undefined:n.danger}));
 const opt={seed:S.set.seed%997+g.act,reach:mv.nodes.map((n,i)=>can(n)?i:-1).filter(i=>i>=0),label:t('这一带的地图','Map of this realm')};
 const pic=once('realm'+JSON.stringify([bio,places,opt]),()=>Art.realm(bio,places,opt));const no=numbers(ph,w).no;
 return`<div class="atlas-in">${pic}${mv.nodes.map(n=>{const j=at(n);return can(n)?`<button type="button" data-a="pick" data-v="${j}" class="spot" style="left:${clampN(n.x,4,96)}%;top:${clampN(n.y,5,95)}%"${waits(w)?'':' disabled'} aria-label="${esc(tx(n.t))}"><i>${no[j]}</i></button>`:''}).join('')}</div>`}
const clampN=(v,a,b)=>Math.max(a,Math.min(b,v));
/* where Art.world puts the seven nations, in percent */
const NATION_AT={ruin:[50,20],frost:[19.5,36.5],lava:[80.5,35.7],desert:[50,51.3],swamp:[81.5,66.5],forest:[18.5,70],coast:[50,87]};
const worldArt=(o)=>once('world'+JSON.stringify(o),()=>Art.world({...o,lang:L?'en':'zh',label:t('世界地图','Map of the world')}));
const relations=()=>S.g.rel||{};
function worldMap(ph,w){const g=S.g,been=g.biomes.slice(0,g.act),reach=ph.opts[w].map(o=>o.realm).filter(Boolean);
 return`<div class="atlas-in">${worldArt({l:L,here:been[been.length-1],visited:been,reach,relations:relations(),rep:g.stance||{}})}${ph.opts[w].map((o,j)=>{const p=NATION_AT[o.realm];return p&&!o.dis?`<button type="button" data-a="pick" data-v="${j}" class="spot wide" style="left:${p[0]}%;top:${p[1]}%"${waits(w)?'':' disabled'} aria-label="${esc(pair(o.t))}"><i>${j+1}</i></button>`:''}).join('')}</div>`}
/* one place in the list: what is known, how far, how dangerous, how long it will wait */
function mapWords(x){let s=x.a&&x.a.s;while(s&&!Array.isArray(s)&&s.a&&s.a.s)s=s.a.s;
 const c=(k,h)=>`<em class="tag ${k}">${h}</em>`,mark=MARKS[x.mark];
 return{sub:x.tag?tx(x.sub,x.a):s?val(s):'',side:x.days?`<span class="days">${t(`<b>${x.days}</b> 天`,`<b>${x.days}</b> day${x.days>1?'s':''}`)}</span>`:'',
  tag:[mark?c('m-'+x.mark,pair(mark)):'',x.new?c('new',t('新发现','New')):'',x.danger!=null?c('d'+x.danger,(x.lv?t(`${x.lv} 级 · `,`Lv ${x.lv} · `):'')+pair(DANGER_WORD[x.danger])):'',x.risk?c('risk',t('路上不太平','Unsafe road')):'',x.due?c('due',t(`${x.due} 天内要去`,`Due in ${x.due} day${x.due>1?'s':''}`)):''].join('')}}
/* the days of this act as a row of candles */
const daysHTML=g=>g.map&&g.days?`<p class="candles" aria-label="${t(`还剩 ${g.left} 天`,`${g.left} days left`)}">${Array.from({length:g.days},(_,i)=>`<i class="${i<g.days-g.left?'out':''}"></i>`).join('')}<b>${t(`还剩 ${g.left} 天`,`${g.left} day${g.left===1?'':'s'} left`)}</b></p>`:'';

/* ---- people ---- */
const person=id=>S.g.person?S.g.person(id):null,personName=id=>{const p=person(id);return p?`<b class="npc-name">${esc(pair(p.n))}</b>`:''};
const bodyOf=(id,crop,unknown)=>{if(mainId()&&isVillain(id))return villainPic(crop);const p=person(id);return once(['npc',id,crop,!!unknown].join(),()=>{try{return Art.npc(p?{realm:S.g.realmOf?S.g.realmOf(id):id.split('_')[0],...p,id}:id,{crop,unknown:!!unknown})}catch(e){return''}})};
const faceOf=(id,unknown)=>bodyOf(id,'head',unknown);
const LIKES=v=>v>=3?t('把你们当成自己人','Counts you as family'):v===2?t('很喜欢你们','Is fond of you'):v===1?t('对你们印象不错','Thinks well of you'):v===0?t('还说不上熟','Doesn’t know you well'):v===-1?t('有点防着你们','Is a little wary of you'):v===-2?t('不想看见你们','Would rather not see you'):t('讨厌你们','Can’t stand you');
/* whose conversation is on screen: mine, or the friend's while mine is over */
const talkSeat=(ph,w)=>ph.with[w]?w:ph.with[1-w]?1-w:-1;
const lastSaid=(ph,w)=>{const i=talkSeat(ph,w),l=i<0?null:ph.said[i].filter(x=>x.by==='them').pop();return l?tx(l.t,l.a):''};
const aboutMain=id=>!!(S.g.mainFolk&&S.g.mainFolk().some(p=>p.id===id)),isVillain=id=>!!(S.g.villainId&&id===S.g.villainId())||id==='villain';
function talkStage(id,bio,act,tools,ph){const g=S.g;ph={...ph,main:ph.main||aboutMain(id),meet:ph.meet||isVillain(id)};const p=person(id)||{n:g.v.nm,job:['首领','The villain']},f=g.folk[id]||{like:0},foe=ph.meet&&!mainId();
 return`<div class="look facing"><div class="scene">${scene(bio,'town',act)}</div><div class="portrait ${foe?'big-foe':''}">${foe?villainPic('bust'):bodyOf(id,'bust')}</div></div><div class="bar">${btn('open',`<b>${ph.main||ph.meet?icon('main',17):''}${esc(pair(p.n))}</b><small>${esc(pair(p.job))}${ph.meet?'':` · ${LIKES(f.like)}`}</small>`,{v:ph.meet?'codex:villain':'person:'+id,c:'where'})}<nav class="tools" aria-label="${t('工具','Tools')}">${tools}</nav></div>`}
const saidHTML=(x,cls)=>`<div class="line ${x.by==='them'?'them':'mine p'+x.by} ${cls||''}"><p>${x.by==='them'?'':`<small>${esc(nameOf(x.by))}</small>`}${txh(x.t,x.a)}</p></div>`;
/* a conversation: their latest words large, what came before one tap away, topics below, your own words at the foot */
function talkHTML(ph,w){
 const i=talkSeat(ph,w);if(i<0)return'';const mine=i===w,l=ph.said[i],at=l.map(x=>x.by).lastIndexOf('them'),back=at>0&&l[at-1].by!=='them'?at-1:at,older=l.slice(0,Math.max(0,back)),now=l.slice(Math.max(0,back));
 const wait=mine&&picked(w)?S.picks[w][S.cur[w]]:null,o=wait!=null?pickText(ph,w,wait):null,both=ph.with[0]&&ph.with[0]===ph.with[1];
 const asking=S.ask&&S.ask.i===w?S.ask.x:null,said=o?o.own!=null?`“${esc(o.own)}”`:txh(o.t,o.a):asking?`“${esc(asking)}”`:'';
 return`<h1 class="sr">${t('和','Talking to ')}${personName(ph.with[i])}${t('说话','')}</h1>
 ${mine?both?`<p class="who-here">${t(`${who(1-w)} 也在旁边。`,`${who(1-w)} is here with you.`)}</p>`:'':`<p class="who-here">${t(`${who(i)} 还在聊，你在旁边听着。`,`${who(i)} is still talking. You listen in.`)}</p>`}
 <div class="talk">${older.length?btn('older',S.older?t('收起前面说过的','Hide what was said before'):t(`前面说过的（${older.length} 句）`,`What was said before (${older.length})`),{c:'link small',on:!!S.older}):''}${S.older?older.map(x=>saidHTML(x,'old')).join(''):''}
 ${now.map((x,n)=>saidHTML(x,x.by==='them'?'latest':'')).join('')}
 ${said?`<div class="line mine p${w} pending"><p><small>${esc(nameOf(w))}</small>${said}</p></div>`:''}
 ${asking?`<div class="line them thinking"><p><span class="sr">${t('正在想怎么回答','Thinking of an answer')}</span><i></i><i></i><i></i></p></div><div class="fuse"><i></i></div>${btn('noask',t('不等了','Don’t wait'),{c:'chip'})}`
   :o?`<p class="hint">${t(`等 ${who(1-w)} 说完……`,`Waiting for ${who(1-w)} to speak…`)}</p>`:''}</div>
 ${mine&&waits(w)&&!asking?`<div class="choices k-talk" role="group" aria-label="${t('聊点什么','Things to talk about')}">${talkTopics(ph,w)}</div>${ph.turns[w]>0?`<p class="hint turns">${t(`还能聊 ${ph.turns[w]} 句`,`${ph.turns[w]} more to say before they have to go`)}</p>`:`<p class="hint turns">${t('对方该去忙了。','They have things to get back to.')}</p>`}`:''}`}
function talkTopics(ph,w){let n=0;const o=ph.opts[w],shown=x=>x.tag==='show'&&x.note;
 const notes=o.map((x,j)=>shown(x)?`<button type="button" data-a="pick" data-v="${j}" data-k="${++n}" class="note-btn"><b>${txh(x.note,x.a)}</b><small>${txh(x.t,x.a)}</small></button>`:'').join('');
 return(notes?`<div class="known-notes"><p>${t('你们知道的事，拿出来问问','What you know. Put it to them')}</p>${notes}</div>`:'')+o.map((x,j)=>shown(x)?'':`<button type="button" data-a="pick" data-v="${j}" data-k="${++n}" class="slip opt talk-${x.tag}"><span class="ic">${x.tag==='tie'&&x.to?`<span class="face tiny">${faceOf(x.to,!(S.g.folk[x.to]||{}).met)}</span>`:icon({ask:'talk',show:'clue',choice:'main',scene:'story',join:'travel',leave:'back'}[x.tag]||'talk',26)}</span><span class="slip-t"><b>${txh(x.t,x.a)}</b>${x.sub?`<small>${esc(tx(x.sub,x.a))}</small>`:''}${x.new?`<em class="tag when">${t('因为你们','Because of you')}</em>`:''}</span></button>`).join('')}
/* the text field has its own place in the page, so that nothing redraws it while somebody is typing */
function sayLine(v,ph){if(v.k!=='ask'||ph.k!=='talk'||!waits(v.w)||S.ask||!ph.own||!ph.own[v.w])return'';
 return`<label><span class="sr">${t('用自己的话说','Say it in your own words')}</span><textarea data-in="say" rows="1" maxlength="60" enterkeyhint="send" placeholder="${t('想说什么都行……','Say anything you like…')}"></textarea></label>${btn('say',t('说','Say'),{c:'btn main'})}`}

/* ---- reading a report ---- */
const HOSTLINE=(s,n)=>{const q=(C.hosts[prefs.host].q||{})[s];return q&&q.length?q[hash('h'+n)%q.length]:null};
const dieHTML=(n,color,nat)=>`<span class="die" data-n="${n}" data-c="${color}" data-t="${nat||0}">${Art.die(n,{color,nat})}</span>`;
const PCOL=['#ff7d5c','#5fe0cf'],LEMON='#ffe25a';
const ln=(d,cls,html)=>`<div class="ln wait ${cls}" data-d="${d}">${html}</div>`;
/* how two nations stand with each other: picture, words */
const RELATION={'-3':['war',['战争','war']],'-2':['blockade',['封锁','blockade']],'-1':['cold',['冷淡','cold']],0:['neutral',['各过各的','no dealings']],1:['trade',['通商','trade']],2:['pact',['结盟','a pact']],3:['union',['联合','union']]};
const needOf=id=>{const q=S.g.jobs&&S.g.jobs.find(q=>q.id===id);return q?q.n:''};
const signed=n=>n>0?'+'+n:String(n);
function chip([k,v,x]){ // one consequence
 const c=(cls,ic,s)=>`<span class="gain ${cls}">${ic?icon(ic,18):''}${s}</span>`,num=(ic,zh,en)=>c(v<0?'down':'up',ic,`${t(zh,en)} ${signed(v)}`);
 switch(k){
  case'h':return num('hp','生命','Health');case'g':return num('gold','金币','Gold');case'm':return num('fame','名声','Fame');case'f':return num('fate','命运','Fate');case'p':return num('pot','药','Potions');case'b':return num('bomb','炸弹','Bombs');case'sh':return num('sh','护盾','Shield');
  case'w':return c('up','bless',t(`祝福 ${signed(v)}，下次掷骰更稳`,`Blessing ${signed(v)}: better next roll`));case'c':return c('down','curse',t(`诅咒 ${signed(v)}，掷骰变难`,`Curse ${signed(v)}: harder rolls`));
  case'stat':return c(v<0?'down':'up',x,`${statN(x)} ${signed(v)}`);
  case'sk':return SK[x]?c('new','study',t(`学会【${pair(SK[x].n)}】`,`Learned ${pair(SK[x].n)}`)):'';case'up':return SK[x]?c('new','study',t(`【${pair(SK[x].n)}】升到 ${v} 级`,`${pair(SK[x].n)} is now rank ${v}`)):'';
  case'cond':return C.conds[x]?c('odd','cond',`${pair(C.conds[x].n)}<small>${pair(C.conds[x].d)}</small>`):'';case'relic':return C.relics[x]?c('new','relic',t(`得到信物【${pair(C.relics[x].n)}】`,`Keepsake: ${pair(C.relics[x].n)}`)):'';
  case'loot':return x&&x.sl?c('new','loot',`${t('捡到','Found')} ${gearHTML(x)}`):'';case'perk':{const p=C.perks.find(p=>p.id===x);return p?c('new','level',`${pair(p.n)}<small>${pair(p.d)}</small>`):''}
  case'path':{const p=C.paths&&C.paths[x];return p?c('new','level',`${pair(p.n)}<small>${pair(p.d)}</small>`):''}case'legend':{const q=(C.legends||[]).find(q=>q.id===x);return q?c('new','legend',`${pair(q.n)}<small>${pair(q.d)}</small>`):''}
  case'form':return SK[x]?c('new','level',t(`【${pair(SK[x].n)}】有了第二形态`,`${pair(SK[x].n)} has a second form`)):''}return''}
const sayHTML=(l,r)=>`<p>${l.c==='stake'&&l.p!=null?`<small>${t(`这件事和 ${who(l.p)} 有什么关系`,`Why this matters to ${who(l.p)}`)}</small>`:''}${l.id&&l.c==='side'&&person(l.id)?`${personName(l.id)}${t('：',': ')}`:''}${l.from?`<em class="tag">${t('来自：','From: ')}${esc(pair(l.from))}</em> `:''}${l.c==='recap'&&r&&r.k!=='sofar'&&(r.lines[r.lines.indexOf(l)-1]||{}).c!=='recap'?`<small>${r.k==='main'?t('出了什么事','What is going on'):t('之前','Before this')}</small>`:l.c==='out'?`<small>${t('结果','How it ended')}</small>`:l.c==='why'?`<small>${t('为什么打起来','Why there is a fight')}</small>`:l.c==='goal'?`<small>${t('现在要做的','What to do now')}</small>`:l.c==='past'&&r&&!calmPage(r)?`<small>${l.p!=null?t(`${who(l.p)} 想起从前`,`${who(l.p)} remembers`):t('你们想起从前','You both remember')}</small>`:''}${txg(l.t,l.a)}</p>`;
function lineHTML(r,l,n,w){
 switch(l.k){
  case'say':if(l.c==='also')return ln(700,'also',`<span class="face p${l.p}">${hero(S.heroes[l.p],null,{crop:'head',pose:'idle',player:l.p})}</span><p>${txg(l.t,l.a)}${l.roll?`<small>${statN(l.roll.s)}${t('：',': ')}${l.roll.d} ${l.roll.m<0?'−':'+'} ${Math.abs(l.roll.m)} = ${l.roll.d+l.roll.m}${t('，需要 ',', needed ')}${l.roll.dc}</small>`:''}</p>`);
   if(l.c==='result'){const won=S.g.over&&S.g.over.k!=='lost'&&r.act===S.g.reports[S.g.reports.length-1].act&&r.title[1]!=='This Time You Lost';return ln(700,'result '+(won?'won':'lost'),`${icon(won?'legend':'n_lava',40)}<p>${txh(l.t,l.a)}</p>`)}
   if(l.c==='helper'){const f=l.id&&person(l.id);return ln(900,'helper',`<span class="face">${f?faceOf(l.id):icon('friend',30)}</span><p><small>${t('有人来帮忙了','Help arrives')}</small>${txg(l.t,l.a)}</p>`)}
   if(r.k==='end'&&(l.c==='hero'||l.c==='friends'||l.c==='person')){const both=l.c==='friends'||l.c==='hero'&&l.p==null,face=i=>`<span class="face p${i}">${hero(S.heroes[i],null,{crop:'head',pose:'cheer',player:i})}</span>`;return ln(900,'fate-line',`<span class="two-faces">${both?face(0)+face(1):l.c==='hero'?face(l.p):l.id&&person(l.id)?`<span class="face">${faceOf(l.id)}</span>`:''}</span><p>${txg(l.t,l.a)}</p>`)}
   if(r.k==='end'&&l.c==='fact')return ln(900,'card fact-card',`${mainId()?`<span class="face">${villainPic('head')}</span>`:icon('clue',28)}<p><small>${t('到底是怎么回事','What was really going on')}</small>${txg(l.t,l.a)}</p>`);
   if(l.c==='fact')return ln(900,'card fact-card',`${icon('clue',28)}<p><small>${t('现在知道了','Now you know')}</small>${txg(l.t,l.a)}</p>`);
   return ln(Math.min(1500,300+tx(l.t,l.a).length*(L?9:26)),'say '+(l.c||''),sayHTML(l,r));
  case'log':return ln(260,'log '+(l.c||''),`<p>${txh(l.t,l.a)}</p>`);
  case'dm':{const q=HOSTLINE(l.s,n);return q?ln(500,'host',`<p><small>${pair(C.hosts[prefs.host].n)}</small>${esc(pair(q))}</p>`):''}
  case'roll':{const big=l.nat===20?t('大成功！','Perfect!'):l.nat===1?t('大失败','Disaster'):l.ok?t('成了','It works'):t('没成','It doesn’t');
   return ln(1250,`roll ${l.ok?'ok':'no'} nat${l.nat||0}`,`${l.d2!=null?`<span class="die spare">${Art.die(l.d2,{color:'#b98a92'})}</span>`:''}${dieHTML(l.d,LEMON,l.nat)}<p>${who(l.p)} <span>${statN(l.s)}</span><strong class="after">${big}</strong><small class="after">${l.d} ${l.m<0?'−':'+'} ${Math.abs(l.m)} = ${l.d+l.m}${t('，需要 ',', needed ')}${l.dc}</small></p>`)}
  case'versus':return ln(1500,'versus',`<div class="vs"><span class="${l.a>l.b?'win':''}">${dieHTML(l.a,PCOL[0])}<b class="p0">${esc(nameOf(0))}</b></span><em>${t('对','vs')}</em><span class="${l.b>l.a?'win':''}">${dieHTML(l.b,PCOL[1])}<b class="p1">${esc(nameOf(1))}</b></span></div>`);
  case'd6':return ln(1200,'d6s',`${l.d.map(x=>`<span class="die6">${Art.d6(x)}</span>`).join('')}<b class="after">${l.d.reduce((a,b)=>a+b,0)}</b>`);
  case'gain':{const c=l.it.map(chip).join('');return c?ln(420,'gains',`${l.p===2?`<b>${t('两人都有','Both of you')}</b>`:who(l.p)}${c}`):''}
  case'clue':return ln(900,'card clue',`${icon('clue',28)}<p><small>${t('你们知道了首领的一个秘密','You learn one of the villain’s secrets')}${t('：',': ')}${pair(C.clues[l.id]||'')}</small>${esc(clueText(l.id))}</p>`);
  case'lore':return C.secrets[l.i]?ln(900,'card lore',`${icon('lore',28)}<p><small>${t('世界的一个秘密','A secret of the world')}</small>${esc(pair(C.secrets[l.i]))}</p>`):'';
  case'combo':{const c=C.combos.find(c=>c.k===l.id);return c?ln(520,'combo',`<strong>${pair(c.n)}${t('！','!')}</strong><span>${l.nw?t('新发现的连携','A combo you just discovered'):t('你们的招式撞到了一起','Your moves meet')}</span>`):''}
  case'quest':{const q=C.quests[l.id];return q?ln(600,'card quest',`${icon('quest',28)}<p><small>${l.s?t('委托完成','Task done'):t('接下委托','New task')}</small>${pair(q.n)}${l.s?'':`<br><span>${pair(q.d)}</span>`}</p>`):''}
  case'met':{const m=C.cast[l.id];return m?ln(500,'card',`${icon('friend',28)}<p><small>${t('认识了一个人','Someone you know now')}</small>${pair(m.n)}</p>`):''}
  case'fac':{const f=C.factions[l.f];return f?ln(300,'mini',`<span class="gain ${l.v<0?'down':'up'}">${pair(f.n)}${t('对你们的看法 ',' think of you: ')}${signed(l.v)}</span>`):''}
  case'rep':return C.biomes[l.b]?ln(300,'mini',`<span class="gain ${l.v<0?'down':'up'}">${icon('n_'+l.b,18)}${pair(C.biomes[l.b].n)}${t('对你们的印象 ',' thinks of you: ')}${signed(l.v)}</span>`):'';
  case'rel':return C.biomes[l.a]&&C.biomes[l.b]?ln(400,'mini',`<span class="gain ${l.v<0?'down':'up'}">${icon(RELATION[l.s][0],18)}${pair(C.biomes[l.a].n)}${t('和',' and ')}${pair(C.biomes[l.b].n)}${t('：',': ')}${pair(RELATION[l.s][1])}</span>`):'';
  case'bond':return ln(300,'mini',`<span class="gain ${l.v<0?'down':'up'}">${icon('bond',18)}${t('羁绊','Bond')} ${signed(l.v)}</span>`);
  case'odds':return ln(500,'mini',`<span class="gain new"><span>${who(l.p)} ${t('从此看得清胜算了','can now read the exact odds')}</span></span>`);
  case'lvl':return ln(1100,'levelup',`<strong>${l.v}</strong><p>${l.n>1?t(`一口气升了 ${l.n} 级`,`${l.n} levels at once`):t('升级了','Level up')}<small>${t('两个人一起变强了一点','You both grow a little stronger')}</small></p>`);
  case'job':{const j=(C.board||[]).find(j=>j.id===l.id);return j?ln(700,'card quest',`${icon('board',28)}<p><small>${[t('接下委托','Job taken'),t('委托完成','Job done'),t('委托过期了','Job lapsed')][l.s]||''}</small>${pair(j.t)}${l.s?'':`<br><span>${esc(tx(j.x,{n:needOf(l.id)}))}</span>`}</p>`):''}
  case'unclue':return ln(900,'card lost',`${icon('clue',28)}<p><small>${t('一个秘密不作数了','A secret no longer holds')}</small>${pair(C.clues[l.id]||'')}</p>`);
  case'said':{const n=l.by==='them'?personName(l.id):who(l.by);return ln(500,'said',`<p><small>${n}</small>${txg(l.t,l.a)}</p>`)}
  case'know':return person(l.id)?ln(500,'card know',`<span class="face">${faceOf(l.id)}</span><p><small>${t('认识了一个人','Someone you know now')}</small>${personName(l.id)}${t('，',', ')}${pair(person(l.id).job)}</p>`):'';
  case'like':return person(l.id)?ln(350,'mini',`<span class="gain ${l.v<0?'down':'up'}"><span>${personName(l.id)}${t('：',': ')}${LIKES(l.s)}</span></span>`):'';
  case'told':return person(l.id)?ln(900,'card told',`${icon('secret',28)}<p><small>${t(`${personName(l.id)}的秘密`,`${personName(l.id)}’s secret`)}</small>${esc(pair(person(l.id).secret))}</p>`):'';
  case'knot':{const k=(C.knots||[])[l.i];return k?ln(900,'card',`${icon('thread',28)}<p><small>${l.s===2?t('这一团线解开了','You have untangled this knot'):t('这几个人之间有事','There is something between these people')}</small>${pair(k.n)}</p>`):''}
  case'mate':return person(l.id)?ln(600,'card know',`<span class="face">${faceOf(l.id)}</span><p><small>${l.s?t('一起上路','On the road together'):t('就此告别','Parting ways')}</small>${personName(l.id)}</p>`):'';
  case'secret':return l.p===w&&S.kind!=='same'?ln(700,'card secret',`${icon('secret',28)}<p><small>${t('只有你看得到的纸条','A note only you can see')}</small>${pair((C.missions.find(m=>m.id===l.id)||{n:''}).n)}</p>`):''}
 return''}

/* both choices, turned over together */
const REVEAL=new Set(['path','story','friend','meld','contest','chest','fork','gate','last','split','death','gamble','rest','main','realm','map','town','board','whom','bond','fire','meet','route','again']);
const VOTES=new Set(['path','fork','gate','last','main','realm','map','whom','bond','meet','route','again']); // one road for two: the dice decide
function revealHTML(i,small){const s=S.stepAt[i];if(!s||!REVEAL.has(s.k)||!s.t[0]||!s.t[1]||s.t.some(x=>x.tag==='talk'))return'';
 const say=p=>p.own!=null?`“${esc(p.own)}”`:txh(p.t,p.a);
 const verdict=s.k==='fire'?s.same?t('答得一模一样','Word for word the same'):t('原来你是这么想的','So that’s how you see it'):s.same?t('想到一块儿了！','Great minds!'):VOTES.has(s.k)&&S.g.reports[i].lines.some(l=>l.k==='versus')?t('意见不合，掷骰子','You disagree. Roll for it'):s.k==='meld'?t('没对上','No match'):t('各有各的主意','Each to their own');
 const gs=s.guess,hit=gs==null?'':gs.hit?`<small>${t('而且你猜中了！','And you guessed it!')}</small>`:`<small>${t('你没猜到','You didn’t see that coming')}</small>`;
 const up=S.g.reports[i].lines.find(l=>l.k==='bond');
 if(small&&s.same)return ln(700,'reveal same small one',`<span class="face p0">${hero(S.heroes[0],null,{crop:'head',pose:'cheer',player:0})}</span><span class="face p1">${hero(S.heroes[1],null,{crop:'head',pose:'cheer',player:1})}</span><p><strong>${verdict}</strong>${say(s.t[0])}${hit}${up?` <b class="upb">${t('羁绊','Bond')} ${signed(up.v)}</b>`:''}</p>`);
 return ln(small?500:1100,`reveal ${s.same?'same':'split'} ${small?'small':''}`,`${s.q?`<p class="asked">${txh(s.q.t,s.q.a)}</p>`:''}<div class="picks">${[0,1].map(k=>`<div class="pk p${k}"><span class="face">${hero(S.heroes[k],null,{crop:'head',pose:s.same?'cheer':'idle',player:k})}</span><span><small>${esc(nameOf(k))}</small>${say(s.t[k])}</span></div>`).join('')}</div><strong class="verdict">${verdict}${hit}</strong>`)}
/* a long chapter is read a few lines at a time, so that nobody drowns in text */
/* the other player's way through a scene: one line, with the throw in small print */
function oneLine(lines){const out=[];for(const l of lines){const q=out[out.length-1];if(l.k==='say'&&l.c==='also'&&q&&q.k==='roll'&&q.p===l.p)out[out.length-1]={...l,roll:q};else out.push(l)}return out}
const long=l=>l.k==='say'?tx(l.t,l.a).length*(L?.42:1):l.k==='said'?0:22;
function pages(r){r={...r,lines:inOrder(r,r.lines)};if(r.k==='end'&&r.lines.some(l=>l.c==='result'))return endPages(r.lines);
 if(calmPage(r)){const out=[[]];let sum=0;for(const l of r.lines){const n=long(l),c=out[out.length-1],one=x=>x.k==='say'&&!!(x.a&&x.a.me),turn=c.length&&l.k==='say'&&(l.p!=null?c[0].p!==l.p:r.k==='intro'&&one(l)&&!one(c[0]));if(c.length&&(turn||(sum+n>140&&l.k==='say'))){out.push([]);sum=0}out[out.length-1].push(l);sum+=n}return out}
 if(isRound(r)||r.lines.reduce((a,l)=>a+long(l),0)<=230)return[r.lines];const out=[[]];let sum=0;
 for(const l of r.lines){const n=long(l);if(sum&&sum+n>165&&l.k==='say'){out.push([]);sum=0}out[out.length-1].push(l);sum+=n}return out}
const airy=(r,i)=>{if(r.k==='sofar'||r.k==='end')return false;if(r.k==='twist')return r.lines.reduce((a,l)=>a+long(l),0)<80;if(calmPage(r)&&!(S.stepAt[i]&&REVEAL.has(S.stepAt[i].k)&&!S.page))return true;const p=pages(r)[S.page||0]||[],st=S.stepAt[i];return!isRound(r)&&r.k!=='battle'&&p.length<4&&p.reduce((a,l)=>a+long(l),0)<85&&!p.some(l=>['roll','versus','d6'].includes(l.k))&&!(st&&REVEAL.has(st.k)&&!S.page)};
/* a main story or somebody's own story says so */
const storyMark=(main,cls)=>main?`<p class="mark-line main">${icon('main',18)}${t('主线','Main story')}</p>`:cls>=0&&cls!=null?`<p class="mark-line">${icon('level',18)}<span>${t(`${who(cls)} 自己的故事`,`${who(cls)}’s own story`)}</span></p>`:'';
/* a result tells first what happened, then what you know now, then what you gained; the host's remark comes last */
const RANK={clue:1,unclue:1,lore:1,told:1,knot:1,quest:1,job:1,met:1,know:1,combo:1,gain:2,bond:2,fac:2,rep:2,rel:2,like:2,odds:2,mate:2,dm:3};
/* the ending, one subject at a time: won or lost, what was really going on, the two of you, the people, a last word */
function endPages(lines){const at={result:0,big:0,fact:1,hero:2,friends:2,person:3,last:4},out=[[],[],[],[],[]];let c=0;for(const l of lines){if(l.k==='say'&&at[l.c]!=null)c=at[l.c];out[c].push(l)}
 const last=out.pop(),full=out.filter(x=>x.length);full.length?full[full.length-1].push(...last):full.push(last);return full}
function inOrder(r,lines){lines=oneLine(lines);if(r.k==='origin'&&S.kind!=='same'&&S.g.set.pro)lines=lines.filter(l=>!(l.p===viewer()&&l.c==='past')); // you have just read your own part above the question
 if(isRound(r)||['origin','bond','intro','act','end','battle','sofar','main'].includes(r.k))return lines;
 const of=l=>l.k==='say'?({fact:1,goal:1.5,side:2.5,recap:-1,recall:-1}[l.c]||0):l.k==='log'&&l.c==='from'?2:RANK[l.k]||0,l=lines.map((x,i)=>[of(x),i,x]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2]);
 const out=[];let sum={};for(const x of l){if(x.k!=='gain'){if(x.c==='from')sum={};out.push(x);continue} // who gave it stays right above the gift
  if(sum[x.p])sum[x.p].it=sum[x.p].it.concat(x.it);else out.push(sum[x.p]={...x})} // one row of gains for each player
 const a=sum[0],b=sum[1];if(a&&b&&JSON.stringify(a.it)===JSON.stringify(b.it)){a.p=2;out.splice(out.indexOf(b),1)}return out}
function reportHTML(r,i,w){r={...r,lines:inOrder(r,r.lines)};const pg=pages(r),at=Math.min(S.page||0,pg.length-1),from=pg.slice(0,at).reduce((a,p)=>a+p.length,0);r={...r,lines:pg[at]};
 const show=S.stepAt[i]&&REVEAL.has(S.stepAt[i].k)&&S.stepAt[i].t.every(Boolean);
 const L0=r.lines.filter(l=>!(show&&l.k==='log'&&l.a&&l.a.x&&l.a.me&&(r.k==='meld'||r.k==='contest'))&&!(show&&r.k==='fire'&&l.k==='say'&&(l.c==='answer'||l.c==='q')));
 if(calmPage(r)&&at)return`<h1 class="sr">${txh(r.title,r.ta)}</h1>${L0.map((l,n)=>lineHTML(r,l,i*31+from+n,w)).join('')}`;
 return`<h1 class="${['origin','bond','act','intro','fork','end','main','realm','route','again','twist','promote','legend','sofar'].includes(r.k)?'grand':''}">${txh(r.title,r.ta)}</h1>${at?'':storyMark(r.main,r.cls)}${at?'':revealHTML(i)}${isRound(r)?battleRows({...r,lines:L0},i,w):L0.map((l,n)=>lineHTML(r,l,i*31+from+n,w)).join('')}`}
const LISTENED=new Set();
function overheard(r,w,ph){if(r.k!=='talk'||ph.k==='talk')return'';const l=r.lines.find(l=>l.k==='said'&&l.by===1-w&&person(l.id));if(!l||LISTENED.has(l.id))return'';LISTENED.add(l.id);
 return ln(300,'overheard',`<p>${t(`${who(1-w)} 和${personName(l.id)}聊了一会儿。`,`${who(1-w)} had a talk with ${personName(l.id)}.`)}</p>${btn('open',t('说了什么','What was said'),{v:'person:'+l.id,c:'chip'})}`)}
function recapHTML(r,i,w,ph){const rev=revealHTML(i,true);
 const body=isRound(r)?battleRows(r,i,w):overheard(r,w,ph)+inOrder(r,r.lines).filter(l=>!(r.k==='talk'&&(l.k==='dm'||l.k==='said'||(ph.k==='talk'&&l.k==='know')))).filter(l=>!(rev&&(l.k==='dm'||l.k==='bond'))).map((l,n)=>lineHTML(r,l,i*31+n,w)).join('');
 return rev||body?`<div class="recap ${isRound(r)?'round':''}">${rev}${body}</div>`:''}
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
const atOnce=v=>{if(v.k!=='report'||!S.page&&v.pre.length)return false;const l=pages(v.r)[S.page||0]||[];return!l.some(x=>['roll','versus','d6','lvl'].includes(x.k))&&(S.page||!(S.stepAt[v.i]&&REVEAL.has(S.stepAt[v.i].k)))&&(calmPage(v.r)||l.reduce((a,x)=>a+long(x),0)<=130)};
function startReveal(box,fast){stopReveal();const nodes=[...box.querySelectorAll('.ln')];if(!nodes.length)return;if(calm()||S.quick)return showAll(box);
 const rv=S.rv={box,n:0,done:false};
 const step=()=>{if(S.rv!==rv)return;const el=nodes[rv.n++];if(!el){rv.done=true;drawFoot();return}
  el.classList.remove('wait');el.querySelectorAll('.die[data-n]').forEach(tumble);
  if(!fast&&rv.n>1){const b=el.getBoundingClientRect(),low=innerHeight-90;if(b.bottom>low&&b.height<low)scrollBy({top:b.bottom-low,behavior:'smooth'})}
  rv.t=setTimeout(step,(+el.dataset.d||300)*(fast&&!el.querySelector('.die')?.45:1))};step()}
function showAll(box){stopReveal();box.querySelectorAll('.ln.wait').forEach(e=>e.classList.remove('wait'));box.querySelectorAll('.die[data-n]').forEach(land);if(box.querySelector('.ln'))S.rv={box,done:true};drawFoot()}
const land=el=>{const d=el.dataset;el.innerHTML=Art.die(+d.n,{color:d.c,nat:+d.t});el.classList.remove('rolling');el.closest('.ln').classList.add('landed')};
function tumble(el){let n=0;el.classList.add('rolling');const d={t:setInterval(()=>{if(++n>9){clearInterval(d.t);land(el);return}el.innerHTML=Art.die(1+Math.floor(Math.random()*20),{color:el.dataset.c})},80)};dice.push(d)}

/* ---- the main story: what you are doing now, and what came before ---- */
function goalLine(v,fight){const P=plotNow(),goal=P&&goalOf(P);if(!goal||fight)return'';
 const show=v.k==='ask'&&v.ph.k==='talk'?false:v.k==='ask'?['map','town','board','folk','whom','rest','realm','shop'].includes(v.ph.k)||v.ph.main:v.r&&(v.r.main||['act','news'].includes(v.r.k));
 return show?btn('open',`${icon('main',20)}<span><b>${t('现在','Now')}</b> ${esc(goal)}</span>`,{v:'codex:plot',c:'goal'}):''}
/* "Previously": when a saved game is opened again, and before a new act if the engine does not tell it itself */
function wantsRecap(s){const P=plotNow(),r=S.g.reports[s];if(!P||S.g.over||!soFar(P).length)return false;if(S.again)return true;if(S.g.recap)return false; // the engine opens an act with its own page of this kind
 return!!(r&&r.k==='act'&&r.act>0&&S.told!==r.act&&!r.lines.some(l=>l.c==='recap'))}
const nextPlace=P=>P.next?[words(P.next.t),words(P.next.where)].filter(Boolean).map(esc).join(t('，',', ')):'';
const prevHTML=()=>{const P=plotNow();return`<p class="kicker">${t('前情提要','Previously')}</p><h1 class="grand">${esc(words(P.title))}</h1><div class="story-so-far">${[...soFar(P).slice(-3),...listOf(P.known).slice(-2)].map(x=>`<p>${gloss(esc(words(x)))}</p>`).join('')}</div>${goalOf(P)?`<div class="goal-card"><small>${t('现在要做的','What to do now')}</small><p>${esc(goalOf(P))}</p>${nextPlace(P)?`<small>${t('去哪里：','Where: ')}${nextPlace(P)}</small>`:''}</div>`:''}`};
/* what drives these two: what each wants, and what lies between them. Empty until the engine knows it */
const wantOf=i=>words(S.g.P[i].want),pastOf=i=>words(S.g.P[i].origin);
function oursHTML(){const o=S.g.ours;return o?[o.n&&`<b>${esc(words(o.n))}</b>`,o.t&&esc(words(o.t)),...listOf(o.more).map(x=>esc(words(x)))].filter(Boolean).join('<br>'):''}
const whoWeAre=()=>[0,1].map(i=>wantOf(i)||pastOf(i)?`<div class="mover"><span class="face p${i}">${hero(S.heroes[i],null,{crop:'head',pose:'idle',player:i})}</span><p>${who(i)}<br>${[pastOf(i),wantOf(i)&&`${t('想要的是：','Wants: ')}${wantOf(i)}`].filter(Boolean).map(esc).join('<br>')}</p></div>`:'').join('')+(oursHTML()?`<p><small>${t('你们之间','Between the two of you')}</small><br>${oursHTML()}</p>`:'');
function plotPage(){const P=plotNow(),li=l=>`<ol>${l.map(x=>`<li>${esc(words(x))}</li>`).join('')}</ol>`,past=[...listOf(P.sofar),...listOf(P.known)].filter((x,i,l)=>words(x)&&l.findIndex(y=>words(y)===words(x))===i),sec=(h,b)=>b?`<section><h3>${h}</h3>${b}</section>`:'';
 return`<div class="plot"><h2>${esc(words(P.title))}</h2>${sec(t('出了什么事','What happened'),words(P.brief)&&`<p>${esc(words(P.brief))}</p>`)}${sec(t('到现在为止','So far'),past.length?li(past):`<p>${t('你们才刚开始。','You have only just begun.')}</p>`)}
 ${sec(t('现在要做的','What to do now'),goalOf(P)&&`<p><b>${esc(goalOf(P))}</b></p>${nextPlace(P)?`<p>${t('去哪里：','Where: ')}${nextPlace(P)}</p>`:''}`)}${sec(t('你们是谁','Who you are'),whoWeAre())}${sec(t('谁是谁','Who is who'),listOf(P.who).length?`<dl>${listOf(P.who).map(w=>`<div><dt>${esc(words(w.n))}</dt><dd>${esc(words(w.d))}</dd></div>`).join('')}</dl>`:'')}${P.truth?sec(t('真相','The truth'),`<p>${esc(words(P.truth))}</p>`):''}</div>`}

/* ---- the question ---- */
function askHTML(v,ph){if(ph.k==='talk')return talkHTML(ph,v.w);const w=v.w,g=S.g,fight=ph.k==='battle';
 const head=fight?`<h2 class="sr">${t(`第 ${ph.round} 回合，你要怎么做？`,`Round ${ph.round}. What do you do?`)}</h2>`:ph.k==='map'?`<h1 class="sr">${txh(ph.title,ph.ta)}</h1>`:ph.title?`<h1 class="${ph.big?'grand':''}">${txh(ph.title,ph.ta)}</h1>`:'';
 const aside=x=>x.c==='side'||x.c==='npc'&&['story','friend','town','shop'].includes(ph.k),all=ph.k==='map'&&!ph.apart&&g.moves&&g.left>2?[]:ph.text;
 const text=[...all.filter(x=>x.c==='recap'),...all.filter(x=>x.c!=='recap'&&!aside(x)),...all.filter(aside)].map(x=>`<p class="${aside(x)?'aside':['npc','echo','recap','fact','recall','why','goal','detour','past'].includes(x.c)?x.c==='goal'?'now-goal':x.c:''}">${x.c==='recap'?`<small>${t('之前','Before this')}</small>`:''}${x.tag?`<em class="tag">${pair(x.tag)}</em> `:''}${txg(x.t,x.a)}</p>`).join('');
 return`${head}${fight?'':storyMark(ph.main,ph.cls)}${ph.k==='map'?daysHTML(g):''}${text}${waits(w)&&!S.ask?choicesHTML(ph,w):waitingHTML(ph,w)}`}
const ICON_OF={battle:'atk',shield:'def',eye:'look',p:'pot',b:'bomb',f:'fate',coin:'gold'};
const optIcon=(x,sk,ph)=>x.s||(sk?sk.e:ph.k==='path'||ph.k==='map'||ph.k==='town'?x.ic:ph.k==='realm'||ph.k==='route'?x.realm?'n_'+x.realm:'path':x.lock?'secret':ICON_OF[x.ic]||x.ic||(ph.k==='contest'||ph.k==='meld'?'dot':'dice'));
/* the order on the screen: on the map the main story comes first, then people to talk to, then the rest */
function numbers(ph,w){const o=ph.opts[w],isMain=x=>ph.k==='map'&&!ph.apart&&x.mark==='main'&&x.tag!=='talk',talk=x=>x.tag==='talk'&&!!x.who,l=o.map((x,j)=>j),main=l.filter(j=>isMain(o[j])),talks=l.filter(j=>talk(o[j])),rest=l.filter(j=>!isMain(o[j])&&!talk(o[j]));let n=0;const no=[];[...main,...talks,...rest].forEach(j=>{no[j]=o[j].dis?0:++n});return{main,talks,rest,no,n}}
function choicesHTML(ph,w){const g=S.g,p=g.P[w],o=ph.opts[w],fight=ph.k==='battle',you=1-w,N=numbers(ph,w);let n=N.n;
 const it=ph.items&&ph.items[w];
 const fate=ph.fate&&p.fate>0&&o.some(x=>x.s)?fateButton(p.fate):'';
 const talkers=N.talks.map(j=>o[j].dis?'':talkButton(o[j],j,N.no[j])).join(''),top=N.main.map(j=>optHTML(o[j],j,ph,p,w,N.no[j])).join('');
 const rows=N.rest.map(j=>optHTML(o[j],j,ph,p,w,N.no[j])).join('');
 const own=ph.own&&ph.own[w]?`<button type="button" data-a="open" data-v="own" class="slip opt own" data-k="${++n}"><span class="ic">${icon('own',28)}</span><span class="slip-t"><b>${ph.k==='fire'?t('说点别的','Say something else'):pair(C.own.ask)}</b><small>${ph.k==='fire'?t('用自己的话回答','Answer in your own words'):fight?t('每场战斗一次','Once per fight'):t('写下来，骰子会听','Write it down. The dice are listening')}</small></span></button>`:'';
 return`${it?lootCard(it,p):''}${ph.title&&ph.title[1]==='The Tailor'?btn('wardrobe',t('顺便换身衣服、换个发型','Try on clothes and a new haircut'),{c:'btn ghost slim'}):''}${(S.kind!=='same'&&picked(you))||(ph.kept&&ph.kept[you])?`<p class="nudged">${t(`${who(you)} 已经选好了，在等你。`,`${who(you)} has chosen and is waiting for you.`)}</p>`:''}${ph.stuck&&ph.stuck[w]?`<p class="nudged">${t('你这回合动不了，随便选一个，等它过去。','You can’t move this round. Pick anything and ride it out.')}</p>`:''}${top?`<div class="choices">${top}</div>`:''}${talkers?`<div class="choices talkers" role="group" aria-label="${t('可以找人聊聊','People you can talk to')}"><p>${t('可以找人聊聊，不花时间','People to talk to. It takes no time')}</p>${talkers}</div>`:''}${fate}<div class="choices ${fight||ph.k==='town'?'grid':''} k-${ph.k}" role="group" aria-label="${t('选一个','Choose one')}">${rows}${own}</div>${PRO.includes(ph.k)&&played()?btn('letdice',t('让骰子替我选','Let the dice choose for me'),{c:'link'}):''}`}
/* one person, with face and name */
function talkButton(x,j,n){const p=person(x.who),f=(S.g.folk||{})[x.who]||{},known=!!p&&(x.main||x.known!==false),sub=p?[pair(p.job),x.sub?words(x.sub):f.met?'':t('还没说过话','Not spoken yet')].filter(Boolean).join(' · '):'';
 return`<button type="button" data-a="pick" data-v="${j}" data-k="${n}" class="slip opt talker ${x.main?'main':''}"><span class="face">${faceOf(x.who,!p)}</span><span class="slip-t"><b>${known?t(`和${esc(pair(p.n))}聊聊`,`Talk to ${esc(pair(p.n))}`):txh(x.t,x.a)}</b>${sub?`<small>${esc(sub)}</small>`:''}${x.main?`<em class="tag m-main">${t('主线','Main story')}</em>`:''}</span><span class="ic">${icon(x.main?'main':'talk',26)}</span></button>`}
const MARKS={main:['主线','Main story'],side:['支线','Side story'],friend:['有人在等','Someone waits'],rumour:['传闻','Rumour']};
function whyNot(x,ph,p){if(!x.dis)return'';if(x.sold)return t('卖完了','Sold out');if(x.pr>p.gold)return t(`还差 ${x.pr-p.gold} 金币`,`${x.pr-p.gold} gold short`);
 if(x.a_==='sk')return x.cdn>0?t(`再等 ${x.cdn} 回合`,`Ready in ${x.cdn} round${x.cdn>1?'s':''}`):t(`能量不够，要 ${x.cost} 点`,`Needs ${x.cost} energy`);
 if(x.days)return t('剩下的日子不够走到那里','Not enough days left to get there');if(x.a_==='pot')return t('没有药了','No potions left');if(x.a_==='wild')return t('这场已经用过了','Already used in this fight');return''}
function optHTML(x,j,ph,p,w,n){
 const sk=x.skill&&SK[x.skill],ic=optIcon(x,sk,ph),why=x.lock?'':whyNot(x,ph,p);
 let sub=x.sub?tx(x.sub,x.a):'';if(sk)sub=skillWords(x.skill,x.rank,p);if(x.g)sub=[modWords(x.g.m),nowWearing(x.g,p)].filter(Boolean).join(t('。','. '));
 if(ph.k==='path')sub=[pair(KIND[x.ic]||KIND.unk),sub].filter(Boolean).join(' · ');
 if(ph.k==='shop'&&x.ic==='relic')sub=t('有什么用？带一阵子才知道','What does it do? Carry it a while and see');
 /* extras that an expanded engine may add to an option: a tagline, days on the road, a mark, a reason */
 if(x.tagline)sub=[pair(x.tagline),sub].filter(Boolean).join(' · ');if(x.because)sub=[pair(x.because),sub].filter(Boolean).join(t('。','. '));
 if(ph.k==='promote'&&x.line)sub=[pair(C.paths[x.path].d),sk?`${pair(sk.n)}${t('：',': ')}${skillWords(x.skill,1,p)}`:''].filter(Boolean).join(t('。','. '));
 const mark=MARKS[x.mark],TAG={bg:['来历','Your past'],back:['支持','Back them up'],when:['因为你们','Because of you'],leave:['绕开','Walk on']}[x.tag];
 let tag=x.lock?`<em class="tag lock">${t('还走不通','Not open to you')}</em>`:TAG&&x.tag!=='leave'?`<em class="tag ${x.tag}">${pair(TAG)}</em>`:mark?`<em class="tag">${pair(mark)}</em>`:x.tag==='cls'?`<em class="tag cls">${t('职业','Class')}</em>`:x.tag==='relic'?`<em class="tag relic">${t('信物','Keepsake')}</em>`:x.tag==='sab'?`<em class="tag sab">${t('使坏','Sabotage')}</em>`:'';
 let side='';if(x.lock){}else if(x.pct!=null){const pc=S.fate&&ph.fate&&x.pctf!=null?x.pctf:x.pct,[k,wd]=oddsWord(pc);side=`<span class="odds ${k}">${p.odds?pc+'%':pair(wd)}</span>`}
 else if(x.days&&ph.k!=='map')side=`<span class="price">${ph.k==='route'?signed(x.days):x.days} ${t('天','day'+(Math.abs(x.days)>1?'s':''))}</span>`;else if(x.pr!=null&&!x.sold)side=`<span class="price">${icon('gold',18)}${x.pr}</span>`;else if(x.cost!=null&&x.a_==='sk')side=`<span class="cost">${icon('en',16)}${x.cost}</span>`;
 if(ph.k==='map'){const m=mapWords(x,n);tag=m.tag;sub=m.sub;side=m.side}
 const label=ph.k==='story'||ph.k==='friend'?txh(x.t,x.a).replace(/^(【[^】]+】|\[[^\]]+\] )/,''):txh(x.t,x.a);
 const front=ph.k==='folk'&&x.who?`<span class="face">${faceOf(x.who,false)}</span>`:'';
 return`<button type="button" data-a="pick" data-v="${j}" class="slip opt ${x.tag||''} ${x.lock?'locked':''} ${['main','realm'].includes(ph.k)?'cover-slip':''} ${ph.k==='map'&&x.mark==='main'||x.tag==='straight'?'main-card':''} ${sk?'el-'+sk.e:''}"${x.dis?' disabled':''}${n?` data-k="${n}"`:''}>${front||`<span class="ic">${icon(ic,28)}${n&&(ph.k==='map'||ph.k==='realm'||ph.k==='route')?`<b class="no">${n}</b>`:''}${x.s?`<small>${statN(x.s)}</small>`:''}</span>`}<span class="slip-t"><b>${label}${x.rank>1&&x.a_?` <i class="rank">+${x.rank-1}</i>`:''}</b>${tag}${sub?`<small>${esc(sub)}</small>`:''}${why?`<small class="why">${why}</small>`:''}</span>${side}</button>`}
function nowWearing(g,p){const c=p.gear[g.sl];return c?t('现在：','Now: ')+gearName(c)+(modWords(c.m)?` (${modWords(c.m)})`:''):t('现在：空着','Now: nothing')}
const lootCard=(g,p)=>`<div class="lootcard r${g.r}">${icon({w:'atk',a:'sh',t:'relic'}[g.sl],34)}<p>${gearHTML(g)}<small>${esc(modWords(g.m))}</small><small>${esc(nowWearing(g,p))}</small></p></div>`;

function waitingHTML(ph,w){const you=1-w,g=S.g,mine=S.picks[w][S.cur[w]],pt=picked(w)?pickText(ph,w,mine):null;
 if(S.ask)return`<div class="waiting"><p class="mine">“${esc(S.ask.x)}”</p><p class="dots">${t('主持人放下茶杯，正在认真想你的主意','The host puts down their tea and thinks it over')}</p>${btn('noask',t('不等了，直接掷骰子','Don’t wait, just roll'),{c:'btn ghost'})}</div>`;
 const why=pt?'':ph.kept&&ph.kept[w]?t('你已经选好了，等聊完就出发。','Your choice is made. It counts as soon as the talk is over.'):ph.k==='battle'?t('你倒下了。撑住，同伴还站着。','You’re down. Hold on, your friend is still up.'):ph.k==='shop'?t('你逛完了。','You’re done shopping.'):t('这次没有你的事。','Nothing for you to do this time.');
 const common=ph.opts[you].map((o,j)=>[o,j]).filter(([o])=>!o.tag&&!o.dis);
 const guess=S.kind==='net'&&pt&&REVEAL.has(ph.k)&&common.length?`<div class="guess"><p>${S.guess?t('猜好了，等着揭晓。','Locked in. Let’s see.'):t(`你猜 ${who(you)} 会选什么？`,`What will ${who(you)} choose?`)}</p><div class="chips">${common.map(([o,j])=>btn('guess',txh(o.t,o.a),{v:j,on:!!S.guess&&S.guess.j===j,c:'chip'})).join('')}</div></div>`:'';
 return`<div class="waiting">${pt?`<p class="mine"><small>${t('你选了','You chose')}</small>${pt.own!=null?`“${esc(pt.own)}”`:txh(pt.t,pt.a)}</p>`:`<p class="mine">${why}</p>`}
 <div class="dots"><span class="face p${you}">${hero(S.heroes[you],null,{crop:'head',pose:'idle',player:you})}</span><span>${t(`等 ${who(you)} `,`Waiting for ${who(you)}`)}<i></i><i></i><i></i></span></div>${guess}
 ${S.kind==='net'?`<div class="chips">${btn('nudge',t('催一下','Nudge'),{c:'chip hot',dis:Date.now()-(S.nudged||0)<4000})}${REACT.slice(0,4).map((r,i)=>btn('emo',pair(r),{v:i,c:'chip'})).join('')}</div>`:''}</div>`}

/* ================= 8 ending ================= */
const endText=()=>{if(toldEnd()){const l=S.g.reports.filter(r=>r.k==='end'&&r.lines.some(l=>l.c==='result')).pop().lines.filter(l=>l.k==='say'&&l.c==='big');if(l.length)return l.map(x=>tx(x.t,x.a)).join(L?' ':'')}const g=S.g,k=g.over.k,e=g.ENDS[k][1],r=g.reports[g.reports.length-1];return pair(e)?tx(e,{v:g.v.nm,t:g.v.t}):r.lines[0]&&r.lines[0].t?tx(r.lines[0].t,r.lines[0].a):''};
const toldEnd=()=>S.g.reports.filter(r=>r.k==='end').some(r=>r.lines.some(l=>l.c==='result'));
const endAgain=()=>{const l=S.g.reports.filter(r=>r.k==='end'&&(S.g.over.k==='lost'||r===S.g.reports[S.g.reports.length-1])).slice(-2);return`<div class="lines read">${l.flatMap(r=>endPages(r.lines).flat().map((x,n)=>lineHTML(r,x,n,viewer()))).join('').replace(/class="ln wait /g,'class="ln ')}</div>`};
const STATROWS=[['dmg',['造成的伤害','Damage dealt']],['heal',['治疗和护盾','Healing and shields']],['kills',['打倒的敌人','Foes defeated']],['twenties',['掷出 20','Natural 20s']],['ones',['掷出 1','Natural 1s']],['own',['自己编的办法','Ideas of your own']],['downs',['倒下','Times felled']]];
const missionName=id=>pair((C.missions.find(m=>m.id===id)||{n:''}).n);
DRAW.end=()=>{store.set('played',1);if(S.kind==='same')L=S.heroes[S.hold].lang==='en'?1:0;
 const g=S.g,o=g.over,sn=g.snap(),win=o.w===0||o.w===1?o.w:null,wantsMore=S.peer&&S.peer.g>S.gno,last=g.reports[g.reports.length-1];
 const award=([id,n])=>{const x=C.titles.find(x=>x.id===id);return x?`<p class="award"><b>${pair(x.n)}</b><small>${pair(x.d)}${t('：',': ')}${n}</small></p>`:''};
 const col=i=>{const h=S.heroes[i],m=o.mis[i];return`<section class="guest p${i} ${win===i?'winner':''}"><h2>${esc(h.name)}</h2><p class="score"><b>${o.score[i]}</b> ${t('分','points')}</p>
  ${o.titles[i].map(award).join('')}${m?`<p class="award note-line"><small>${t('纸条上写着','The note said')}</small>${missionName(m.id)}<b class="${m.ok?'yes':'nope'}">${m.ok?t('做到了','Done'):t('没做到','Not done')}</b></p>`:''}</section>`};
 put(app,`<div class="end"><div class="look"><div class="scene">${scene(last.biome,last.art||'map',last.act)}</div><div class="cast"><div class="heroes">${[0,1].map(i=>`<div class="fig p${i}">${bubbleHTML(i)}${hero(S.heroes[i],sn[i],{crop:'full',pose:o.k==='lost'||win===1-i?'idle':'cheer',player:i,label:nameOf(i)})}</div>`).join('')}</div></div></div><main class="page"><p class="kicker verdict-line ${o.k==='lost'?'lost':'won'}">${o.k==='duel'?t('决斗分出了胜负','The duel is decided'):o.k==='lost'?t('这一次，你们输了','This time you lost'):t('你们赢了','You won')}</p><h1 class="grand">${pair(g.ENDS[o.k][0])}</h1>${mainId()&&g.vKnown?`<div class="behind"><span class="face">${villainPic('head')}</span><p><small>${t('这件事背后的人','The one behind it all')}</small><b>${esc(pair(g.v.nm))}</b></p></div>`:''}${toldEnd()?btn('open',t('再读一遍结局','Read the ending again'),{v:'ending',c:'btn ghost slim'}):`<p class="big">${esc(endText())}</p>`}
 ${win!=null?`<p class="crown">${t(`这一局，${who(win)} 赢了。`,`${who(win)} wins this one.`)}</p>`:o.w===-1?`<p class="crown">${t('平手。谁也别说谁。','A draw. Nobody gets to gloat.')}</p>`:''}
 ${netNote()}<div class="guests">${col(0)}${col(1)}</div>
 <h2>${t('一路上的数字','The road in numbers')}</h2><table class="nums"><thead><tr><td></td><th scope="col">${who(0)}</th><th scope="col">${who(1)}</th></tr></thead><tbody>${STATROWS.map(([k,n])=>`<tr><th scope="row">${pair(n)}</th><td>${g.P[0].n[k]|0}</td><td>${g.P[1].n[k]|0}</td></tr>`).join('')}</tbody></table>
 <p class="hint">${t(`一共做了 ${S.steps} 次决定，知道首领的 ${g.clueN()} 个秘密，羁绊 ${g.bond}。`,`${S.steps} decisions, ${g.clueN()} of the villain’s secrets, bond ${g.bond}.`)}</p>
 <div class="stack">${wantsMore?`<p class="center">${t(`${who(1-S.me)} 想再来一局。`,`${who(1-S.me)} wants another go.`)}</p>`:''}${btn('again',t('同样两个人，再来一局','Same two, new adventure'),{v:'same',c:'btn main'})}${btn('again',t('换个角色再来','New characters'),{v:'new',c:'btn ghost'})}
 ${btn('copy',t('复制我们的故事','Copy our story'),{c:'btn ghost'})}<div class="two">${btn('open',t('翻翻见闻录','Look through the codex'),{v:'codex',c:'link'})}${S.kind==='same'&&!sharedRead()?btn('flip',L?'中文':'English',{c:'link'}):''}${btn('home',t('回到首页','Home'),{c:'link'})}</div></div></main></div>`)};
function again(v){
 const kind=S.kind;
 if(kind==='net'){const p=S.peer;S.gno=p&&p.g>S.gno?p.g:S.gno+1;Object.assign(S,{g:null,ready:false,back:null,picks:[[],[]],cur:[0,0],steps:0,bad:null,ask:null,wear:[null,null]});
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
function closeSheet(){if(!S.sheet)return;if(S.sheet.k==='wardrobe')S.m=null;S.sheet=null;drawSheet();if(backTo&&backTo.isConnected)backTo.focus({preventScroll:true});backTo=null}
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
 return`<div class="hero-top"><div class="fig p${i}">${hero(h,s,{crop:'full',pose:s.hp<=0?'down':'idle',player:i,label:h.name})}</div>
  <div><p><b>${[h.gender&&esc(h.gender),pair(C.races[h.race].n),pair(C.classes[h.cls].n),t(`${s.lvl} 级`,`level ${s.lvl}`)].filter(Boolean).join(' · ')}</b></p><p class="hint">${pair(C.bgs[h.bg].call)}${t('。','.')}</p>${h.bio?`<p class="quote">“${esc(h.bio)}”</p>`:''}
  <dl>${p.path&&C.paths[p.path]?kv(t('道路','Path'),pair(C.paths[p.path].n)):''}${p.legend?kv(t('名号','Known as'),pair(g.legendOf(p.legend).n)):''}${g.xp!=null?kv(t('离下一级','To next level'),`${Math.floor(g.xp)}/10`):''}${kv(t('生命','Health'),`${s.hp} / ${s.max}`)}${kv(t('威力','Power'),Math.round(g.pow(p)))}${kv(t('能量上限','Energy'),s.men)}${kv(t('金币','Gold'),s.gold)}${kv(t('名声','Fame'),s.fame)}${kv(t('命运','Fate'),s.fate)}${kv(t('疤','Scars'),s.scars)}${kv(t('羁绊','Bond'),g.bond)}</dl></div></div>
  ${wantOf(i)?fact(t(`${who(i)} 想要什么`,`What ${who(i)} wants`),`${pastOf(i)?`${esc(pastOf(i))}<br>`:''}<b>${esc(wantOf(i))}</b>`):''}${oursHTML()?fact(t('你们之间','What is between you two'),oursHTML()):''}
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
/* one person: what you know so far */
function personSheet(id){const g=S.g,p=person(id),f=g.folk[id]||{heard:[],ties:[],like:0},b=C.biomes[f.realm];
 const ties=(p.tie||[]).map((x,j)=>f.ties.includes(j)&&person(x.to)?btn('open',`<span class="face">${faceOf(x.to,!(g.folk[x.to]||{}).met)}</span><span class="slip-t"><small>${pair(TIE[x.k][0])}</small><b>${esc(pair(person(x.to).n))}</b><small>${esc(pair(x.t))}</small></span>`,{v:'person:'+x.to,c:'slip pickme person-row',on:false}):'').join('');
 return`<div class="hero-top"><div class="fig">${bodyOf(id,'full',!f.met)}</div><div><p><b>${f.met?esc(pair(p.job)):t('还没见过','Not met yet')}</b></p><p class="hint">${b?pair(b.n):''}</p>${f.met?`<p class="quote">${esc(pair(p.temper))}</p><dl>${kv(t('对你们','Towards you'),LIKES(f.like))}</dl>`:''}${f.scene?`<p class="hint">${f.scene==='won'?t('你们帮过这个忙。','You helped when it mattered.'):f.scene==='lost'?t('那件事没办好。','It did not go well.'):t('你们没有插手。','You kept out of it.')}</p>`:''}</div></div>
 ${f.met&&(f.like>=1||f.heard.length)?fact(t('想要什么','What they want'),esc(pair(p.want))):''}
 ${f.told?fact(t('秘密','Secret'),esc(pair(p.secret))):locked(t('秘密','Secret'),t('也许要等熟一点，也许要问别人。','Perhaps once you’re closer. Perhaps somebody else will tell.'))}
 ${f.heard.length?`<h3>${t('聊过的事','What you’ve talked about')}</h3>${f.heard.map(j=>p.ask[j]?fact(esc(pair(p.ask[j].q)),esc(pair(p.ask[j].a))):'').join('')}`:''}
 ${ties?`<h3>${t('说起过的人','People they’ve mentioned')}</h3><div class="opts">${ties}</div>`:''}<div class="stack">${btn('page',t('回到人物页','Back to people'),{v:'people',c:'btn ghost'})}</div>`}
/* how two people are bound: words, colour */
const TIE={kin:[['家人','Family'],'#ffb52e'],love:[['心里有这个人','In love'],'#ff9fd0'],ex:[['旧情','Once together'],'#c98fb0'],feud:[['死对头','Feud'],'#ff5a4d'],debt:[['欠着账','Debt'],'#d9b45a'],rival:[['对手','Rival'],'#ff8f4d'],friend:[['朋友','Friend'],'#8fd46a'],fear:[['怕这个人','Afraid of them'],'#a77be0'],pity:[['心疼这个人','Feels for them'],'#7fc4ff'],suspects:[['信不过','Suspicious of them'],'#c9bcae']};
function knotHTML(k){const g=S.g,n=k.who.filter(person),C0=n.length,pos=n.map((_,i)=>{const a=-Math.PI/2+i*2*Math.PI/C0;return[50+36*Math.cos(a),47+34*Math.sin(a)]}),kinds=new Set();
 const lines=n.map((id,i)=>{const f=g.folk[id];return f?(person(id).tie||[]).map((x,j)=>{const z=n.indexOf(x.to);if(z<0||!f.ties.includes(j)||!TIE[x.k])return'';kinds.add(x.k);return`<line x1="${pos[i][0]}" y1="${pos[i][1]}" x2="${pos[z][0]}" y2="${pos[z][1]}" stroke="${TIE[x.k][1]}" stroke-width="1.4"/>`}).join(''):''}).join('');
 return`<div class="knot"><h3>${k.s?pair(k.n):QQQ()} <small>${k.s===2?t('已经解开','untangled'):pair(C.biomes[k.realm].n)}</small></h3><div class="web"><svg viewBox="0 0 100 100" aria-hidden="true">${lines}</svg>${n.map((id,i)=>{const f=g.folk[id];return f?btn('open',`<span class="face">${faceOf(id,!f.met)}</span><small>${esc(pair(person(id).n))}</small>`,{v:'person:'+id,c:'knot-face'}).replace('<button ',`<button style="left:${pos[i][0].toFixed(1)}%;top:${pos[i][1].toFixed(1)}%" `):`<div class="knot-face" style="left:${pos[i][0].toFixed(1)}%;top:${pos[i][1].toFixed(1)}%"><span class="face">${faceOf(id,true)}</span><small>${QQQ()}</small></div>`}).join('')}</div>${kinds.size?`<p class="legend">${[...kinds].map(x=>`<span><i style="background:${TIE[x][1]}"></i>${pair(TIE[x][0])}</span>`).join('')}</p>`:''}</div>`}
/* one plain line about a name in the text */
function termSheet(v){const[k,id]=v.split(':'),g=S.g;let n='',d='',more='';
 if(k==='who'){const w=listOf(plotNow()&&plotNow().who)[+id]||{};n=words(w.n);d=words(w.d);more=btn('open',t('看整个故事','The whole story so far'),{v:'codex:plot',c:'btn ghost'})}
 else if(k==='fac'){n=pair(C.factions[id].n);d=pair(C.factions[id].d)+t('。','.');more=`<p class="hint">${LIKING(g.fac[id]||0)}</p>`}
 else if(k==='nat'){n=pair(C.biomes[id].n);d=pair(C.biomes[id].l);more=btn('open',t('看看诸国','The nations'),{v:g.nations?'codex:nations':'codex:laws',c:'btn ghost'})}
 else if(k==='folk'&&person(id)){const p=person(id);n=pair(p.n);d=`${pair(p.job)}${t('。','. ')}${pair(p.temper)}${t('。','.')}`;more=btn('open',t('你们知道的事','What you know'),{v:'person:'+id,c:'btn ghost'})}
 return[n,`<p class="plain">${esc(d)}</p><div class="stack">${more}</div>`]}
const SHEET={
 ending:()=>[pair(S.g.ENDS[S.g.over.k][0]),endAgain()],
 sure:x=>[tx(x.o.t,x.o.a),`<div class="sure">${icon('elite',44)}<p>${txh(x.o.sure.t,x.o.sure.a)}</p></div><div class="stack">${btn('close',t('再想想','Let me think again'),{c:'btn main'})}${btn('sure',t('去，我们准备好了','Go. We are ready'),{v:x.v,c:'btn ghost'})}</div>`],
 person:x=>[pair(person(x.id).n),personSheet(x.id)],term:x=>termSheet(x.id),
 hero:x=>[S.heroes[x.i].name,heroSheet(x.i)],
 wardrobe:()=>[t('衣橱','Wardrobe'),wardrobeSheet()],
 secret:()=>[t('只有你看得到','For your eyes only'),`<div class="note-paper"><p>${missionName(S.g.P[viewer()].mission)}</p></div><p class="hint">${t('做到了，最后会多 15 分。别让对方猜到。','Manage it and you gain 15 points at the end. Don’t let on.')}</p>`],
 own:x=>{const p=S.g.P[viewer()],ph=S.g.phase;const fire=ph&&ph.k==='fire';return[fire?t('你的回答','Your answer'):pair(C.own.ask),`<label class="field"><span>${fire?esc(tx(ph.text[0].t,ph.text[0].a)):t('你想怎么做？（60 字以内）','What do you do? (up to 60 characters)')}</span><textarea data-in="own" maxlength="60" rows="2" enterkeyhint="done">${esc(x.text||'')}</textarea></label>
  ${fire?'':`<p class="hint">${t('没有灵感？点一个试试：','Stuck? Tap one:')}</p><div class="chips">${x.ex.map((e,i)=>btn('ex',pair(e),{v:i,c:'chip'})).join('')}</div>`}
  ${p.fate>0&&ph&&ph.fate?fateButton(p.fate):''}${btn('ownok',fire?t('就这么说','Say it'):t('就这么办','Do it'),{c:'btn main'})}`]},
 talk:()=>[t('说话','Talk'),`<div class="chips">${REACT.map((r,i)=>btn('emo',pair(r),{v:i,c:'chip'})).join('')}${btn('nudge',t('催一下','Nudge'),{c:'chip hot'})}</div>
  <div class="log-chat">${S.chat.slice(-12).map(([i,s])=>`<p>${who(i)} ${esc(s)}</p>`).join('')||`<p class="hint">${t('还没人说话。','Nobody has said anything yet.')}</p>`}</div>
  <label class="field"><span>${t('说一句','Say something')}</span><input data-in="chat" maxlength="80" enterkeyhint="send" autocomplete="off"></label>${btn('chat',t('发出去','Send'),{c:'btn main'})}`],
 menu:()=>[t('设置','Settings'),`${S.kind==='same'&&S.g?'':`<h3>${t('语言','Language')}</h3>${langSwitch()}`}
  <h3>${t('谁来主持','Who’s hosting?')}</h3><div class="opts">${Object.keys(C.hosts).map(k=>{const h=C.hosts[k];return slip('host',k,prefs.host===k,pair(h.n),`“${pair(h.q.n20[0])}”`)}).join('')}</div>
  ${canSpeak?`<h3>${t('朗读','Read aloud')}</h3>${btn('speak',prefs.speak?t('正在朗读，点一下关掉','On. Tap to turn it off'):t('把故事念给我听','Read the story to me'),{on:prefs.speak,c:'btn ghost'})}`:''}
  ${S.kind==='net'&&S.code?`<h3>${t('房间号','Room code')} ${esc(S.code)}</h3>${btn('share',t('再发一次链接','Send the link again'),{c:'btn ghost'})}`:''}
  <h3>${t('其他','More')}</h3><div class="stack">${S.g&&S.screen==='play'?btn('wardrobe',t('换衣服和发型','Change clothes and hair'),{c:'btn ghost'}):''}${btn('open',t('怎么玩','How to play'),{v:'how',c:'btn ghost'})}${S.g?btn('open',t('离开这一局','Leave this adventure'),{v:'leave',c:'btn ghost'}):''}</div>
  <p class="hint build">${t('版本','Version')} ${esc(typeof BUILD==='string'?BUILD:'?')}${ready?' · '+RULES():''}</p>`],
 how:()=>[t('怎么玩','How to play'),`<ol class="how">${RULES_OF_PLAY.map(r=>`<li>${pair(r)}</li>`).join('')}</ol><p class="hint">${t('键盘也能玩：数字键选，回车继续。','A keyboard works too: number keys choose, Enter continues.')}</p>`],
 leave:()=>[t('要离开吗？','Leave now?'),`<p>${t('进度已经存好，首页的“继续”里能找到。','Your progress is saved. You’ll find it on the home screen.')}</p><div class="stack">${btn('home',t('离开','Leave'),{c:'btn main'})}${btn('close',t('接着玩','Keep playing'),{c:'btn ghost'})}</div>`],
 drop:x=>[t('删掉这个存档？','Delete this save?'),`<p>${t('删掉就找不回来了。','It can’t be brought back.')}</p><div class="stack">${btn('dropok',t('删掉','Delete it'),{v:x.id,c:'btn main'})}${btn('close',t('留着','Keep it'),{c:'btn ghost'})}</div>`],
 text:x=>[t('全选，然后复制','Select all, then copy'),`<textarea class="copybox" readonly rows="10">${esc(x.s)}</textarea>`],
 codex:x=>[t('见闻录','Codex'),`<div class="pages">${CODEX.filter(([k])=>!ONLY[k]||ONLY[k]()).map(([k,n])=>btn('page',pair(n),{v:k,on:x.p===k,c:'chip'})).join('')}</div>${(PAGE[x.p]||PAGE.villain)()}`]};
const IDEAS=[['给它唱首歌','Sing it a song'],['假装是来修水管的','Pretend to be the plumber'],['把午饭分它一半','Offer it half my lunch'],['躲到同伴身后','Hide behind my friend'],['认真地道歉','Apologise, sincerely'],['用鞋子当诱饵','Use a boot as bait'],['和它比谁先眨眼','Challenge it to a staring contest'],['翻个跟头过去','Somersault past it'],['挠它痒痒','Tickle it'],['写一张欠条','Write an IOU'],['闭上眼睛仔细听','Close my eyes and listen'],['把它举起来转圈','Pick it up and spin around']];

/* the codex: what you know, and a hint for what you don't */
const CODEX=[['plot',['故事','Story']],['villain',['首领','Villain']],['threads',['因果','Threads']],['jobs',['委托','Jobs']],['people',['人物','People']],['web',['关系','Ties']],['deeds',['传闻','Rumours']],['lore',['秘闻','Lore']],['combos',['连携','Combos']],['foes',['敌人','Foes']],['nations',['诸国','Nations']],['sides',['势力','Factions']],['laws',['世界','World']],['map',['地图','Map']]];
const QQQ=()=>t('？？？','???');
const fact=(head,body)=>`<div class="fact"><small>${head}</small><p>${body}</p></div>`,locked=(head,hint)=>`<div class="fact locked"><small>${head}</small><p><b>${QQQ()}</b> ${hint}</p></div>`;
const elName=k=>k==='*'?t('任意','Anything'):C.elem[k]?`<em class="el ${k}">${pair(C.elem[k])}</em>`:'';
const HINTS={name:['路上认识的人，陪他们走到最后，会告诉你们。','See someone on the road through to the end, and they may tell you.'],weak:['打赢强敌，或者去赌桌边请庄家喝一杯。','Beat a tough foe, or buy the dealer at the dice table a drink.'],why:['商队老板卖消息，不便宜。','The caravan sells news, at a price.'],from:['有些故事里藏着它的过去。选那些会打听的办法。','Its past hides in the stories you meet. Choose the ways that ask questions.'],lie:['两个人想到一块儿的时候，有些事会自己浮出来。','When the two of you think alike, some things come to light.']};
const LIKING=v=>v>=3?t('当你们是自己人','They count you as their own'):v>0?t('对你们有好感','They like you'):v<=-2?t('记着你们的仇','They hold a grudge'):v<0?t('不太高兴','They are not pleased'):t('还没注意到你们','They haven’t noticed you');
/* some pages exist only in the open world */
const ONLY={plot:()=>!!plotNow(),threads:()=>!!S.g.world,jobs:()=>!!S.g.world,nations:()=>!!S.g.nations,sides:()=>!S.g.nations,web:()=>!!(C.knots&&C.knots.length&&S.g.folk)};

const withFace=(id,unknown,head,body,cls)=>`<div class="fact face-row ${cls||''}"><span class="face">${faceOf(id,unknown)}</span><div><small>${head}</small><p>${body}</p></div></div>`;
const STATE={open:['还没了结','Still open'],waiting:['好像还会有后话','Something may yet come of it'],closed:['了结了','Settled'],lost:['错过了','Missed']};
const RESPECT=v=>v>=4?t('把你们当自己人','You are one of their own'):v>=2?t('很欢迎你们','You are welcome there'):v>0?t('印象不错','They think well of you'):v===0?t('对你们没什么看法','They have no opinion of you'):v>-2?t('不太待见你们','They are cool towards you'):v>-4?t('不欢迎你们','You are not welcome'):t('恨不得把你们赶出去','They would rather see you gone');
const PAGE={
 plot:()=>plotNow()?plotPage():PAGE.villain(),
 nations(){const g=S.g,been=g.nations.filter(n=>n.been).map(n=>n.b),here=g.nations.find(n=>n.here);
  return`<div class="map">${worldArt({l:L,here:here&&here.b,visited:been,relations:relations(),rep:g.stance||{}})}</div>${g.nations.slice().sort((a,b)=>b.been-a.been).map(n=>{const N=(C.nations&&C.nations[n.b])||{},near=Object.keys(n.rel).filter(b=>n.rel[b]&&Math.abs(n.rel[b])>1).map(b=>`${pair(C.biomes[b].n)}${t('：',': ')}${pair(RELATION[n.rel[b]][1])}`),pc=n.price-100;
   return`<div class="fact face-row ${n.been?'':'locked'}"><span class="emblem">${icon('n_'+n.b,34)}</span><div><small>${n.been?`${RESPECT(n.regard)}${Math.abs(pc)>=3?t(`，东西${pc>0?'贵':'便宜'} ${Math.abs(pc)}%`,`, prices ${pc>0?'up':'down'} ${Math.abs(pc)}%`):''}`:t('还没去过','Not visited yet')}</small><p><b>${pair(C.biomes[n.b].n)}</b>${n.been&&N.ruler?`<br>${t('当家的','Ruler')}${t('：',': ')}${pair(N.ruler.n)}`:''}${n.been&&N.way?`<br>${esc(pair(N.way))}`:''}${n.been&&N.taboo&&N.taboo.t?`<br>${t('规矩','Custom')}${t('：',': ')}${esc(pair(N.taboo.t))}`:''}${near.length?`<br><small>${near.join(t('；','; '))}</small>`:''}</p></div></div>`}).join('')}<h3>${t('势力','Factions')}</h3>${PAGE.sides()}`},
 threads(){const l=(S.g.threads||[]).filter(x=>x.k==='story'),by=k=>l.filter(x=>x.s===k);const part=(k)=>by(k).length?`<h3>${pair(STATE[k])}</h3>${by(k).reverse().map(x=>`<div class="fact ${k==='waiting'||k==='open'?'':'locked'}"><p>${txh(x.t,x.a)}</p></div>`).join('')}`:'';
  return`<p class="hint">${t('你们做过的事，世界都记着。有些会自己找上门来。','The world remembers what you do. Some of it comes back to find you.')}</p>${l.length?['open','waiting','lost','closed'].map(part).join(''):locked(t('因果','Threads'),t('还什么都没惹出来。','You haven’t set anything in motion yet.'))}`},
 jobs(){const g=S.g,job=q=>{const j=C.board.find(j=>j.id===q.id),left=q.due-g.day,cls=q.done||q.lost?'locked':'';return`<div class="fact ${cls}"><small>${q.done?t('做完了','Done'):q.lost?t('过期了','Lapsed'):`${Math.min(q.p||0,q.n)} / ${q.n}${t('，还有 ',', ')}${Math.max(0,left)}${t(' 天',left===1?' day left':' days left')}`}</small><p><b>${pair(j.t)}</b><br>${esc(tx(j.x,{n:q.n}))}</p></div>`};
  const fr=g.quests.map(q=>{const c=C.quests[q.id],n=C.cast[q.npc];return c&&n?withFace(q.npc,false,q.done?t('做到了，去告诉他们','Done. Go and tell them'):pair(n.n),`${esc(tx(c.d,{n:q.n}))}`,q.done&&g.cast[q.npc].s===3?'locked':''):''}).join('');
  return g.jobs.length||fr?`${g.jobs.map(job).reverse().join('')}${fr?`<h3>${t('朋友托你们的事','What friends asked of you')}</h3>${fr}`:''}`:locked(t('委托','Jobs'),t('镇上的委托板上有活。','There’s work on the notice board in town.'))},
 villain(){const g=S.g,q=g.vn||g.v.nm;return`<div class="face-row villain-row"><span class="face">${villainPic('head')}</span><div><h3>${pair([q[0],q[1][0].toUpperCase()+q[1].slice(1)])}</h3></div></div><p class="hint">${t(`知道了 ${g.clueN()} / 5 个秘密。知道得越多，它越弱，结局也越多。`,`${g.clueN()} of 5 secrets known. The more you know, the weaker it gets, and the more endings open.`)}</p>${Object.keys(C.clues).map(k=>g.clue[k]?fact(pair(C.clues[k]),esc(clueText(k))):locked(pair(C.clues[k]),pair(HINTS[k]))).join('')}`},
 people(){const g=S.g,l=Object.keys(g.cast).filter(k=>C.cast[k]),left=g.castPool.length-l.length;
  const stage=c=>!c.s?t('刚打了个照面','You’ve only just met'):c.s===1?t('认识了，似乎有事想拜托你们','You know each other. They seem to want a favour'):c.s===9?t('你们婉拒了委托','You turned down the task'):c.s===3?t('委托完成，成了朋友','Task done, and a friend made'):c.done?t('委托做到了，再遇见时告诉他们','Done. Tell them when you next meet'):t('正在办的委托','Task in hand');
  const F=g.folk||{},ids=Object.keys(F),nat=[...new Set(ids.map(id=>F[id].realm))];
  const folk=nat.map(b=>{const met=ids.filter(id=>F[id].realm===b).sort((x,y)=>F[y].met-F[x].met||F[y].like-F[x].like),all=Object.keys(C.people||{}).filter(id=>id.split('_')[0]===b).length;
   return`<h3>${pair(C.biomes[b].n)}${all?` <small>${t(`认识 ${met.filter(id=>F[id].met).length} / ${all}`,`${met.filter(id=>F[id].met).length} of ${all} met`)}</small>`:''}</h3>${met.map(id=>{const p=person(id),f=F[id];return btn('open',`<span class="face">${faceOf(id,!f.met)}</span><span class="slip-t"><b>${esc(pair(p.n))}</b><small>${f.met?`${esc(pair(p.job))} · ${LIKES(f.like)}`:t('只听人说起过','You’ve only heard the name')}</small></span>${f.told?`<span class="ic">${icon('secret',24)}</span>`:''}`,{v:'person:'+id,c:'slip pickme person-row',on:false})}).join('')}`}).join('');
  if(folk&&!l.length)return folk;
  return folk+(folk?`<h3>${t('旅人','Travellers')}</h3>`:'')+l.map(k=>{const c=g.cast[k],n=C.cast[k],q=C.quests[n.quest],qs=g.quests.find(q=>q.npc===k),need=qs&&qs.n||4,n4=qs&&!c.done&&qs.p?` (${Math.min(need,qs.p)}/${need})`:'';return withFace(k,!c.s,stage(c),`<b>${pair(c.s?n.n:n.q)}</b>${c.s===2&&q?`<br>${esc(tx(q.d,{n:need}))}${n4}`:''}${c.s===3?`<br>${esc(pair(n.end))}`:''}`)}).join('')
   +(left>0&&!C.people?locked(t(`还有 ${left} 个人`,`${left} more to meet`),t('路口出现“遇见人”时，去看看。','When a fork offers a meeting, go and see.')):'')},
 web(){const g=S.g,state={};(g.knotsKnown||[]).forEach(k=>{state[k.i]=k.s});const l=C.knots.map((k,i)=>({...k,i,s:state[i]||0})).filter(k=>k.who.some(id=>g.folk[id]));
  return`<p class="hint">${t('只有听谁说起过谁，线才会连上。','A line appears once you have heard one of them speak of the other.')}</p>${l.length?l.sort((a,b)=>b.s-a.s).map(knotHTML).join(''):locked(t('关系','Ties'),t('多和人聊聊，就会发现他们彼此认识。','Talk to people, and you’ll find they all know each other.'))}`},
 deeds(){const g=S.g;return g.deeds.length?g.deeds.slice(-30).reverse().map(d=>fact(d.ok?t('好名声','Good word'):t('坏名声','Bad word'),txh(d.r,{w:d.w.length>1?{P:2}:{P:d.w[0]}})+(d.q?`<br>“${esc(d.q)}”`:''))).join(''):locked(t('传闻','Rumours'),t('等你们做出点事情，人们就会开始议论。','Do something worth talking about, and people will.'))},
 lore(){const g=S.g,n=g.lore.length,ep=Array.isArray(C.epoch)?C.epoch:[];
  return C.lore.map(l=>fact(t('人人都知道','Everybody knows'),pair(l))).join('')+g.lore.map(i=>fact(t('没几个人知道','Hardly anyone knows'),pair(C.secrets[i]))).join('')
   +(n<C.secrets.length?locked(t(`还有 ${C.secrets.length-n} 件`,`${C.secrets.length-n} more`),t('休息时读读书，多向奇怪的东西打听。','Study when you rest, and ask strange things strange questions.')):'')
   +(ep.length?`<h3>${t('编年','The ages')}</h3>`+ep.slice(0,n+1).map((e,i)=>fact(t(`第 ${i+1} 页`,`Page ${i+1}`),pair(e))).join('')+(ep.length>n+1?locked(t('后面的几页','The later pages'),t('粘在一起了。每多知道一件秘闻，就能多翻开一页。','Stuck together. Each piece of lore opens one more.')):''):'')},
 combos(){const g=S.g;return`<p class="hint">${t('同一回合里，两人的招式碰到一起，就会撞出连携。','When your moves meet in the same round, they set each other off.')}</p>`+C.combos.map(c=>{const[a,b]=c.k==='='?[]:c.k.split('+');
   return g.combo[c.k]?fact(a?`${elName(a)} + ${elName(b)}`:t('同样的元素','The same element twice'),`<b>${pair(c.n)}</b><br>${esc(fxWords(c.f,1,null))}`):locked(a?`${elName(a)} + ${QQQ()}`:t('同样的……','The same…'),t('一起试试看。','Try it together.'))}).join('')},
 foes(){const l=Object.values(S.known);return l.length?l.map(f=>`<div class="fact foe-row"><span class="foe-pic">${foePic(f.spr,f)}</span><p><b>${pair(f.n)}</b><br>${t('怕','Weak to')} ${f.weak?elName(f.weak):t('？？？ 用“观察”，或者碰巧打中','??? Study it, or get lucky')}</p></div>`).join(''):locked(t('敌人','Foes'),t('还没打过架。快了。','No fights yet. Soon.'))},
 sides(){return Object.keys(C.factions).map(k=>{const v=S.g.fac[k]||0;return fact(LIKING(v)+(v?` (${signed(v)})`:''),`<b>${pair(C.factions[k].n)}</b><br>${pair(C.factions[k].d)}`)}).join('')},
 laws(){const g=S.g,rep=g.rep||{},actN=i=>t(`第${'一二三'[i]}幕`,`Act ${i+1}`);return fact(t('此刻的天象，对所有人都有效','The sky’s mood, for everyone'),`<b>${pair(g.law.n)}</b><br>${pair(g.law.d)}`)+g.biomes.map((b,i)=>{const r=C.realm&&C.realm[b];
   return i<=g.act?fact(actN(i),[`<b>${pair(C.biomes[b].n)}</b>`,pair(C.biomes[b].l),...(r?['law','wound','saying'].map(k=>Array.isArray(r[k])?pair(r[k]):''):[])].filter(Boolean).join('<br>')):locked(actN(i),t('还没走到。','Not there yet.'))}).join('')},
 map(){const g=S.g;if(!g.world)return`<div class="map">${Art.map(g)}</div>`;const been=g.biomes.slice(0,g.act+1);
  return`${g.map?`<h3>${pair(C.biomes[g.biomes[g.act]].n)}</h3><div class="map">${realmMap({k:'map',map:g.map,opts:[[],[]]},viewer())}</div>`:''}${ONLY.nations()?'':`<h3>${t('世界','The world')}</h3><div class="map">${worldArt({l:L,here:been[been.length-1],visited:been})}</div>`}`}};

/* ================= 10 taps, keys, start ================= */
const SLOW=new Set(['pick','afresh','skippro','letdice','say','next','mine','second','again','ownok','guess']); // ignored for a moment after the screen changes
const setUrl=code=>{try{history.replaceState(null,'',location.pathname+(code?'?r='+code:''))}catch(e){}};
const rooms=()=>store.get('rooms',{}); // which seat this device has in which room
function noteRoom(){const r=rooms();delete r[S.code];r[S.code]=S.me+1;const k=Object.keys(r);while(k.length>12)delete r[k.shift()];store.set('rooms',r);setUrl(S.code)}
async function joinRoom(code){clearTable();S.typed=code;if(!await allLoaded())return;clearTable();S.kind='net';S.code=S.typed=code;S.me=rooms()[code]===1?0:1;S.screen='join';
 await connect();if(S.room&&S.code===code&&S.screen==='old'){noteRoom();return}if(!S.room||S.code!==code||S.screen!=='join')return;
 noteRoom();if(S.me===0&&!S.set)S.set=cleanSet({seed:newSeed()});if(S.heroes[S.me]){S.screen='lobby';tryStart();render()}else openMaker(S.me)}
function goHome(){clearTable();store.here(null);setUrl('');render()}
const look=(k,i)=>change(h=>{const p=partOf(k),o=p&&p.opts[i];S.m.touched=k;if(k==='frame')S.m.framed=true;if(o)h.look[k]=o.v});
/* bring a section that was just opened up under the preview */
function showFold(){const el=document.querySelector('.fold.open'),top=document.querySelector(S.m.wardrobe?'.wr-top':'.mk-left');if(!el||!top)return;const wide=innerWidth>=760&&!S.m.wardrobe,y=el.getBoundingClientRect().top-(wide?60:top.getBoundingClientRect().bottom)-4;
 (S.m.wardrobe?sheetBox.querySelector('.sheet-in'):window).scrollBy({top:y,behavior:calm()?'auto':'smooth'})}
const setHero=k=>v=>change(h=>h[k]=v);
const ACT={
 lang(v){L=v==='en'?1:0;if(S.screen==='maker')S.m.h.lang=v;if(!(S.kind==='same'&&S.screen==='maker')){prefs.lang=v;savePrefs()}hush();
  if(S.kind==='net'&&S.heroes[S.me]&&!S.g){S.heroes[S.me].lang=v;send()}render()},
 flip(){S.hold=1-S.hold;render()},home:goHome,leave:goHome,reload:()=>location.reload(),
 relink(){const force=S.netErr==='taken'||S.netErr==='full';if(S.room)try{S.room.close()}catch(e){}S.room=null;connect(force)},
 go(v){S.screen=v;S.netErr=null;render()},
 new(v){clearTable();S.kind=v;S.set=cleanSet({...store.get('set',{len:0,diff:1,chaos:1}),seed:newSeed()});S.screen='rules';render()},
 rules(){S.back2lobby=true;S.screen='rules';render()},tolobby(){S.back2lobby=false;S.screen='lobby';send();render()},
 set(v){const[k,x]=v.split(':');S.set=cleanSet({...S.set,[k]:k==='mode'||k==='main'?x:+x});store.set('set',S.set);render()},
 async rulesok(){if(S.back2lobby)return ACT.tolobby();if(!await allLoaded())return;S.set=cleanSet(S.set);if(S.kind!=='net')return openMaker(0);S.code=Net.newCode();S.me=0;S.screen='lobby';noteRoom();connect()},
 join(){const c=Net.cleanCode(S.typed||'');if(c)joinRoom(c);else toast(t('房间号是六个字母和数字','A code has six letters and numbers'))},
 async share(){const url=Net.link(S.code),text=t(`来玩《歧路双骰》，房间号 ${S.code}`,`Come play Forked Dice with me. Room ${S.code}`);
  if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({title:t('歧路双骰','Forked Dice'),text,url});return}catch(e){if(e&&e.name==='AbortError')return}}copyText(url,t('链接复制好了，发给朋友吧','Link copied. Send it to your friend'))},
 make(){S.ready=false;send();openMaker(S.me,S.heroes[S.me])},
 ready(){S.ready=!S.ready;send();tryStart();render()},
 makerback(){const i=S.m.i;S.m=null;if(S.kind==='net'){S.screen='lobby';render()}else if(i===1)openMaker(0,S.heroes[0]);else{S.screen='rules';render()}},
 second:()=>openMaker(1),makerok:makerDone,
 tab(v){S.m.tab=v;S.m.scroll=true;render()},sub(v){Object.assign(S.m,{sub:v,touched:'',open:null,scroll:true});render()},
 diceall(){change(h=>{const n=randomHero();if(S.m.named)n.name=h.name;n.lang=h.lang;n.bio=h.bio;Object.assign(h,n)})},
 fold(v){const m=S.m;m.open=m.open===v?null:v;m.touched=m.open||'';render();showFold()},finer(){S.m.fine=!S.m.fine;S.m.open=null;render();showFold()},
 lock(v){S.m.locks[v]=!S.m.locks[v];render()},
 roll(v){const m=S.m;change(h=>{const n=rollLook(h.race,h.gender,m.framed&&h.look.frame),out={};lookTabs().forEach(g=>{const k=groupKind(g);if(v==='all'||k===v)g.parts.forEach(p=>{if(!(m.wardrobe&&k==='body'))out[p.key]=n[p.key]})});const f=h.look.frame;dress(h,out);if(f&&!m.framed)h.look.frame=f});if(m.sub!=='sets'){m.touched='';render()}},
 wearset(v){const x=Art.sets[+v];if(x)change(h=>dress(h,x.look))},wearbody(v){const x=Art.bodies[+v];if(x)change(h=>{S.m.body=x;dress(h,x.look)})},
 unfine(){change(h=>{const d=Art.defaultLook(h.race,h.cls,h.gender),x=S.m.body?S.m.body.look:{};lookTabs().flatMap(g=>g.parts).filter(p=>p.fine).forEach(p=>{h.look[p.key]=has(x,p.key)?x[p.key]:d[p.key]})})},
 wearmine(v){const x=myLooks()[+v];if(x)change(h=>{const all={...x.look};if(S.m.wardrobe)lookTabs().filter(g=>groupKind(g)==='body').forEach(g=>g.parts.forEach(p=>delete all[p.key]));dress(h,all)})},
 dropmine(v){const l=myLooks();l.splice(+v,1);store.set('looks',l);render()},
 savelook(){const f=document.querySelector('[data-in=lookname]'),n=cut(f&&f.value,12).trim()||t('我的样子','My look'),l=myLooks();l.push({n,look:{...S.m.h.look}});store.set('looks',l.slice(0,6));toast(t('存好了','Saved'));render()},
 wardrobe(){openWardrobe(viewer())},ownclothes(){S.m.own=!S.m.own;render()},
 wearok(){const m=S.m;S.wear[m.i]={look:Art.fixLook(m.h.look,m.h.race),own:m.own};closeSheet();save();send();render()},
 undo(){const m=S.m,u=m.undo.pop();if(u){m.h=JSON.parse(u);render()}},
 lasthero(){const l=cleanHero(S.m.last);S.m.last=null;S.m.named=true;change(h=>Object.assign(h,l,{lang:h.lang}))},
 gender:v=>change(h=>{h.gender=v;if(!S.m.framed)setFrame(h)}),race:setHero('race'),cls:setHero('cls'),bg:setHero('bg'),trait:setHero('trait'),flaw:setHero('flaw'),goal:setHero('goal'),
 pt(v){const s=v.slice(0,3),d=v[3]==='+'?1:-1;change(h=>{const n=(h.pts[s]||0)+d;if(n>=0&&(d<0||ptsUsed(h)<4))h.pts[s]=n})},
 look(v){const n=v.lastIndexOf(':');look(v.slice(0,n),+v.slice(n+1))},
 async resume(v){if(!await allLoaded())return;if(resume(v)){if(S.kind==='net')noteRoom()}else render()},
 drop:v=>openSheet({k:'drop',id:v}),dropok(v){dropSave(v);if(store.here()===v)store.here(null);closeSheet();if(S.screen==='old')return goHome();render()},afresh,
 sure(v){const x=S.sheet;closeSheet();if(x&&x.o===((S.g.phase||{opts:[[],[]]}).opts[viewer()]||[])[+v])ACT.pick(v,true)},
 pick(v,sure){sure=sure===true;const w=viewer(),ph=S.g.phase,o=ph&&ph.opts[w][+v];if(o&&!o.dis&&waits(w)&&o.sure&&!sure)return openSheet({k:'sure',v,o});if(o&&!o.dis&&waits(w))pick(w,S.fate&&ph.fate&&o.s?{i:+v,f:1}:+v)},
 older(){S.older=!S.older;render()},
 say(){const f=app.querySelector('.sayline textarea'),x=f&&f.value.trim();if(!x){f&&f.focus();return}S.sent=true;ownWords(viewer(),x,0)},
 fate(){S.fate=!S.fate;render()},
 next(){if(S.rv&&!S.rv.done)return showAll(S.rv.box);const v=view();if(v.k==='prev'){const r=S.g.reports[S.seen[v.w]];if(!S.again&&r)S.told=r.act;S.again=false;if(r&&r.k==='act')S.told=r.act;return render()}if(v.k!=='report')return;if((S.page||0)<pages(v.r).length-1){S.page=(S.page||0)+1;render();return}S.page=0;S.seen[v.w]=v.i+1;if(sharedRead())S.seen=[v.i+1,v.i+1];save();render()},
 skippro(){const v=view(),n=S.g.reports;if(v.k!=='report')return;let i=v.i;while(i<n.length&&calmPage(n[i]))i++;S.page=0;S.seen[v.w]=i;if(sharedRead())S.seen=[i,i];save();render()},
 letdice(){const w=viewer(),l=S.g.phase.opts[w].map((o,j)=>j).filter(j=>!S.g.phase.opts[w][j].dis&&S.g.phase.opts[w][j].tag!=='talk');if(l.length)pick(w,pic(l))},
 mine(v){S.hold=+v;render()},guess(v){if(!S.guess){S.guess={j:+v};render()}},noask:()=>askDone(null),
 nudge(){if(Date.now()-(S.nudged||0)<4000)return;S.nudged=Date.now();sayEmo(NUDGE);toast(t('催过了','Nudged'));closeSheet();render();setTimeout(()=>{if(S.kind)render()},4100)},
 emo(v){sayEmo(+v);closeSheet()},
 chat(){const i=sheetBox.querySelector('[data-in=chat]');if(i&&i.value.trim()){sayChat(i.value);closeSheet()}},
 open(v){const[k,x]=v.split(':');if(k==='term')return openSheet({k,id:v.slice(5)});if(k!=='own')return openSheet(k==='person'?{k,id:x}:k==='hero'?{k,i:+x}:k==='codex'?{k,p:x||(plotNow()?'plot':'villain')}:{k});
  openSheet({k,ex:IDEAS.slice().sort(()=>Math.random()-.5).slice(0,3)});if(matchMedia('(pointer:fine)').matches)sheetBox.querySelector('textarea').focus()},
 page(v){S.sheet={k:'codex',p:v,top:true};drawSheet()},ex(v){const f=sheetBox.querySelector('textarea');f.value=S.sheet.text=pair(S.sheet.ex[+v])},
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
 if(e.key==='Enter'&&typing&&!e.isComposing&&!e.shiftKey){const go={code:'join',chat:'chat',own:'ownok',say:'say',lookname:'savelook'}[f.dataset.in];if(go){e.preventDefault();ACT[go]()}else if(f.tagName==='INPUT')f.blur();return}
 if(e.key==='Tab'&&S.sheet){const l=[...sheetBox.querySelectorAll('button:not([disabled]),input,textarea')],a=l[0],b=l[l.length-1],out=!l.includes(f);
  if(e.shiftKey?(f===a||out):(f===b||(out&&!sheetBox.contains(f)))){e.preventDefault();(e.shiftKey?b:a).focus()}return}
 if(typing||S.sheet||e.metaKey||e.ctrlKey||e.altKey)return;
 if(/^[1-9]$/.test(e.key)){const b=app.querySelector(`.choices [data-k="${e.key}"]`);if(b){e.preventDefault();b.click()}}
 else if(e.key==='Enter'&&f.tagName!=='BUTTON'){const b=app.querySelector('.foot .btn, .cover .btn');if(b){e.preventDefault();b.click()}}});
addEventListener('pagehide',hush);

/* start: a link with a room code, or whatever this tab was playing, or home */
clearTable();LOAD.art.then(()=>{if(S.screen==='home')render()});LOAD.all.then(()=>{if(!LOAD.failed)allHere();else if(S.screen==='loading')render()});
{const code=Net.cleanCode(new URLSearchParams(location.search).get('r')||''),kept=code?'r-'+code:store.here(),s=kept&&saves().find(x=>x.id===kept);
 if(s)allLoaded().then(ok=>{if(!ok)return;if(resume(s.id)){if(S.kind==='net')noteRoom()}else if(code)joinRoom(code);else render()});else if(code)joinRoom(code);else render()}
window.App={S,Net,render,storyText,skillWords,view};
})();
