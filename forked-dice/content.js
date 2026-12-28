/* Forked Dice / 歧路双骰 — all words and numbers. Every text is [中文, English]. */
const C = {};
C.stats = {
  str:['力量','Might'], agi:['敏捷','Agility'], int:['智慧','Wits'],
  per:['感知','Sense'], cha:['魅力','Charm'], luk:['幸运','Luck']};
C.elem = {
  phys:['物理','Steel','#d9cfc4'], fire:['火','Fire','#ff7a3d'], ice:['冰','Ice','#8fdcff'],
  bolt:['雷','Bolt','#ffe25a'], holy:['圣光','Light','#fff6cf'], dark:['暗影','Shadow','#a77be0'],
  poison:['毒','Venom','#9bd04a'], sound:['音律','Sound','#ff9fd0']};

/* ---------- people ---------- */
C.races = {
 human:{n:['人类','Human'],s:{cha:1,luk:1},m:{},fate:1,d:['开局多 1 点命运','Starts with 1 extra fate']},
 elf:{n:['精灵','Elf'],s:{agi:1,per:1},m:{crit:6},d:['暴击 +6%','+6% critical']},
 dwarf:{n:['矮人','Dwarf'],s:{str:1,int:1},m:{arm:2},d:['护甲 +2','+2 armour']},
 orc:{n:['兽人','Orc'],s:{str:2},m:{},rage:1,d:['血量过半以下时伤害 +30%','+30% damage below half health']},
 cat:{n:['猫族','Catfolk'],s:{agi:1,luk:1},m:{},nine:1,d:['每局一次，倒下时留 1 点血','Once per game, survive a killing blow']},
 dragon:{n:['龙裔','Dragonborn'],s:{str:1,int:1},m:{burn:2},d:['攻击会点燃敌人','Attacks set foes alight']},
 fiend:{n:['魔裔','Fiendling'],s:{cha:2},m:{ls:8},d:['吸血 8%','8% life steal']},
 golem:{n:['机偶','Clockwork'],s:{str:1,int:1},m:{hp:8},nopo:1,d:['不会中毒，生命 +8','Immune to venom, +8 health']},
 ghost:{n:['半幽灵','Half-ghost'],s:{per:2},m:{dodge:10},d:['闪避 +10%','+10% dodge']},
 shroom:{n:['菇人','Mushroom folk'],s:{luk:2},m:{regen:2},d:['每回合回 2 点血','Regrow 2 health each round']}};
C.raceTalk = {
 human:['人类啊。寿命这么短，走路还这么慢。','A human. So few years, and you still walk that slowly.'],
 elf:['精灵？我奶奶的奶奶还欠你们一首诗。','An elf? My grandmother’s grandmother still owes your people a poem.'],
 dwarf:['矮人来了，大家把桌腿看好，别让他们评价手艺。','A dwarf. Hide the table legs, they’ll critique the joinery.'],
 orc:['兽人朋友，进门低头。上一位把门框带走了。','Mind your head, friend orc. The last one left wearing the door frame.'],
 cat:['先说好，桌上的杯子不许推。','Before we talk: the cups stay on the table.'],
 dragon:['请不要对着干草说话，谢谢。','Kindly don’t speak toward the hay.'],
 fiend:['你的角真漂亮。灵魂我就不卖了，上个月刚卖过。','Lovely horns. I won’t be selling my soul, I sold it last month.'],
 golem:['你滴答作响的声音，和我爷爷的钟一模一样。','You tick exactly like my grandfather’s clock.'],
 ghost:['你有一半在门里面，一半在门外面，到底进不进来？','Half of you is indoors and half isn’t. Which is it?'],
 shroom:['下雨天你们会长高，对吧？别骗我。','You people grow when it rains. Don’t deny it.']};

C.classes = {
 fighter:{n:['战士','Fighter'],main:'str',hp:43,en:6,s:{str:2},col:'#c8482f',
  t:['【战士】直接上，用身体说话','[Fighter] Walk straight in and let the body talk'],
  ok:['{me}用最笨的办法解决了问题，而且快得惊人。','{me} solves it the dumbest way possible, and astonishingly fast.'],
  no:['{me}撞上去了。问题没动，{me}动了。','{me} charges. The problem holds. {me} does not.']},
 mage:{n:['法师','Mage'],main:'int',hp:32,en:8,s:{int:2},col:'#5a6fd6',
  t:['【法师】临场改写一条咒语','[Mage] Rewrite a spell on the spot'],
  ok:['咒语里少了个字，效果反而更好。{me}假装这是设计好的。','A word goes missing and the spell works better. {me} pretends it was planned.'],
  no:['咒语生效了，生效在{me}的眉毛上。','The spell works. On {me}’s eyebrows.']},
 ranger:{n:['游侠','Ranger'],main:'agi',hp:38,en:6,s:{agi:1,per:1},col:'#7d8f3a',
  t:['【游侠】先蹲下来，看地上的痕迹','[Ranger] Crouch and read the ground first'],
  ok:['一根断草，两个脚印，{me}已经知道答案了。','One bent reed, two footprints, and {me} already knows the answer.'],
  no:['{me}跟着脚印走了一圈，发现那是自己的。','{me} tracks the footprints in a circle. They are {me}’s own.']},
 rogue:{n:['盗贼','Rogue'],main:'agi',hp:35,en:6,s:{agi:2},col:'#4a3f55',
  t:['【盗贼】趁没人注意，从侧面下手','[Rogue] Come at it sideways while nobody’s looking'],
  ok:['等大家反应过来，{me}已经把事办完，还顺手系好了鞋带。','By the time anyone notices, {me} is done and re-tying a boot.'],
  no:['{me}踩到了一只会尖叫的鸡。','{me} steps on a chicken with strong opinions.']},
 cleric:{n:['牧师','Cleric'],main:'per',hp:46,en:7,s:{per:1,cha:1},col:'#e8d9a0',
  t:['【牧师】祈祷，然后认真听回音','[Cleric] Pray, then actually listen'],
  ok:['神明回话了，语气像是刚被吵醒，但答案是对的。','The god answers, sounding freshly woken, but correct.'],
  no:['神明说：“正在忙，请稍后。”','The god says: “Busy. Try later.”']},
 bard:{n:['吟游诗人','Bard'],main:'cha',hp:37,en:7,s:{cha:2},col:'#d9569a',
  t:['【诗人】现场编一首歌','[Bard] Improvise a song about it'],
  ok:['押韵很勉强，情绪很到位，所有人都被打动了。','The rhymes limp, the feeling lands. Everyone is moved.'],
  no:['唱到第二句，石头都站起来离席了。','By the second line, the rocks get up and leave.']},
 necro:{n:['死灵师','Necromancer'],main:'int',hp:37,en:7,s:{int:1,per:1},col:'#5d4a78',
  t:['【死灵师】问问附近的死人','[Necromancer] Ask the local dead'],
  ok:['一位三百年前的邮差很乐意帮忙，他太久没跟人聊天了。','A postman three centuries dead is delighted to help. It’s been quiet.'],
  no:['死人们正在吵架，没空理{me}。','The dead are mid-argument and wave {me} off.']},
 alch:{n:['炼金术士','Alchemist'],main:'luk',hp:41,en:7,s:{luk:1,int:1},col:'#3f9c8f',
  t:['【炼金】把口袋里的东西全倒进一个瓶子','[Alchemist] Pour every pocket into one bottle'],
  ok:['瓶子变成了蓝色，这是好颜色。{me}松了口气。','It turns blue. Blue is good. {me} breathes out.'],
  no:['瓶子变成了一种{me}没见过的颜色。然后没有瓶子了。','It turns a colour {me} has never seen. Then there is no bottle.']}};

C.bgs = {
 orphan:{n:['流浪孤儿','Street orphan'],s:{agi:1},g:5,p:1,call:['在桥洞下长大，床头挂着一块会发热的星骸碎片','grew up under a bridge with a warm shard of fallen star for a night-light']},
 noble:{n:['落魄贵族','Fallen noble'],s:{cha:1},g:35,call:['家族纹章还在，家族没了','still has the family crest, though no longer the family']},
 vet:{n:['退伍老兵','Old soldier'],s:{str:1},g:10,b:1,call:['打过第三次裂穹之战，赢了，也忘不掉','fought in the Third Sky War, won it, and can’t put it down']},
 pirate:{n:['海盗','Pirate'],s:{luk:1},g:20,b:1,call:['船沉过三次，每次都怪天气','has sunk three ships and blames the weather for each']},
 scribe:{n:['图书管理员','Librarian'],s:{int:1},g:10,call:['在一本不该借出的书里读到了自己的名字','found their own name in a book that is never lent out']},
 cook:{n:['厨师','Cook'],s:{per:1},g:15,p:2,call:['曾用一锅汤停止过一场战争','once stopped a war with a pot of soup']},
 gambler:{n:['赌徒','Gambler'],s:{luk:1},g:25,call:['和骰神本人赌过一把，结果还没揭晓','has an unfinished bet with the Dice God in person']},
 runaway:{n:['逃婚的人','Runaway fiancé(e)'],s:{agi:1},g:20,call:['从婚礼的窗户翻出来，礼服现在还穿在里面','left a wedding by the window and is still wearing the outfit underneath']},
 prophet:{n:['江湖神棍','Sham prophet'],s:{cha:1},g:15,call:['编了一辈子预言，上周有一条成真了','has invented prophecies for years, and last week one came true']},
 circus:{n:['马戏团演员','Circus performer'],s:{agi:1},g:12,call:['马戏团一夜之间消失，只剩一张明天的门票','lost a whole circus overnight and holds one ticket dated tomorrow']},
 grad:{n:['穿越来的研究生','Graduate student from another world'],s:{int:1},g:3,call:['在图书馆睡着，醒来就在这个世界，论文还没交','fell asleep in a library, woke up here, thesis still due']},
 exile:{n:['被放逐的守星人','Exiled star-warden'],s:{per:1},g:8,call:['曾看守一颗坠落的星，直到它开口说话','guarded a fallen star until the night it spoke']}};

C.traits = {
 brave:{n:['勇敢','Brave'],s:'str'}, careful:{n:['谨慎','Careful'],s:'per'}, curious:{n:['好奇','Curious'],s:'int'},
 smooth:{n:['圆滑','Smooth'],s:'cha'}, carefree:{n:['随缘','Easy-going'],s:'luk'}, quick:{n:['机灵','Quick'],s:'agi'},
 grim:{n:['冷面','Deadpan'],s:'per'}, warm:{n:['热心肠','Warm-hearted'],s:'cha'}, stubborn:{n:['倔强','Stubborn'],s:'str'}, dreamy:{n:['爱幻想','Dreamy'],s:'int'}};
C.flaws = {
 greedy:{n:['贪财','Greedy'],x:['{me}看见一枚金币卡在刺丛里，手比脑子快。','{me} spots a coin in a thorn bush. The hand moves before the mind.'],f:'g+10 h-4'},
 lost:{n:['路痴','No sense of direction'],x:['{me}坚持走“近路”，多绕了半天，倒是撞见一个空营地。','{me} insists on a shortcut. Half a day later, it leads to an empty camp.'],f:'p+1 h-3'},
 talk:{n:['话痨','Talks too much'],x:['{me}和一块路牌聊了很久。路牌好像有点感动。','{me} chats with a signpost at length. It seems touched.'],f:'m+2'},
 dark:{n:['怕黑','Afraid of the dark'],x:['天刚暗，{me}就点了四支火把，把自己烫了一下。','At dusk {me} lights four torches and gets singed by one.'],f:'h-3 w+1'},
 rash:{n:['冲动','Rash'],x:['{me}没等说完“别碰”就已经碰了。','{me} touches it somewhere between “don’t” and “touch”.'],f:'W'},
 proud:{n:['嘴硬','Never wrong'],x:['{me}坚称这不是迷路，这是“战略侦察”。士气居然提高了。','{me} calls it strategic scouting, not getting lost. Morale somehow rises.'],f:'m+1 h-2'},
 hungry:{n:['贪吃','Always hungry'],x:['{me}吃了路边的浆果。一半是甜的。','{me} eats roadside berries. Half of them are sweet.'],f:'h+6 T:tipsy'},
 omen:{n:['迷信','Superstitious'],x:['{me}绕着一只黑猫走了三圈，黑猫绕着{me}走了四圈。','{me} circles a black cat three times. The cat circles back four.'],f:'f+1 h-2'},
 klutz:{n:['手滑','Butterfingers'],x:['{me}掉了个瓶子，捡瓶子时又掉了钱包。','{me} drops a bottle, then the purse while reaching for the bottle.'],f:'g-6 b+1'},
 crush:{n:['容易心动','Falls in love easily'],x:['{me}对着远处的牧羊人看了太久。那是个稻草人。','{me} gazes too long at a distant shepherd. It’s a scarecrow.'],f:'T:love'}};
C.goals = {
 rich:{n:['成为巨富','Get very rich'],ok:['{me}买下了一座山，后来发现山是活的，两边相处得不错。','{me} buys a mountain, learns it’s alive, and they get along.'],no:['{me}没发财，但学会了把别人的钱包看成风景。','{me} never gets rich, but learns to see other people’s purses as scenery.']},
 fame:{n:['让所有人记住我','Be remembered by everyone'],ok:['三百年后，孩子们跳绳时还在唱{me}的名字。','Three hundred years on, children still skip rope to {me}’s name.'],no:['历史书里{me}的名字印错了一个字。{me}寄去了四十封更正信。','The histories misspell {me}’s name. {me} has written forty letters about it.']},
 truth:{n:['查明星星为何坠落','Learn why the stars fell'],ok:['{me}写下了答案，封进石头，只留了一句：值得。','{me} writes the answer down, seals it in stone, and adds one line: worth it.'],no:['{me}离答案还差一颗星。那颗星偶尔会朝这边眨眼。','{me} is one star short of the answer. That star sometimes winks.']},
 revenge:{n:['找到仇人','Find an old enemy'],ok:['仇人就在眼前。{me}看了很久，然后让出了半条长凳。','The enemy is right there. {me} looks a long while, then shares the bench.'],no:['仇人听说{me}来了，改名换姓开了家面包店。面包很好吃。','The enemy hears {me} is coming, changes names and opens a bakery. The bread is good.']},
 home:{n:['找一个能回去的地方','Find a place to go back to'],ok:['旅程结束后，有一扇窗总为{me}亮着。','When the road ends, one window is always lit for {me}.'],no:['{me}还在路上。背包里多了一把不知道开哪扇门的钥匙。','{me} is still on the road, with a key to some door or other.']},
 power:{n:['掌握最强的力量','Master the greatest power'],ok:['{me}抬手，风停了。{me}想了想，又让它继续吹。','{me} lifts a hand and the wind stops. {me} thinks about it, and lets it go on.'],no:['{me}没有成为最强，但再也没有人敢插{me}的队。','{me} isn’t the strongest, but nobody cuts in line any more.']},
 protect:{n:['保护身边的人','Keep someone safe'],ok:['那天该倒下的人都站着。{me}数了两遍，才肯坐下。','Everyone who might have fallen is standing. {me} counts twice before sitting down.'],no:['{me}在名单上补了几个名字，每年来念一次。','{me} adds a few names to a list, and reads it aloud once a year.']},
 fun:{n:['只是来玩的','Just here for fun'],ok:['{me}玩得很开心。这在史诗里很少见，所以吟游诗人们很头疼。','{me} has a wonderful time. Epics rarely cover that, and the bards are stumped.'],no:['{me}说下次一定更好玩。大家已经开始收拾行李。','{me} says next time will be better. Everyone is already packing.']}};

/* ---------- world ---------- */
C.lore = [
 ['九百年前，天空像盘子一样裂开，九颗星从裂缝里掉下来。','Nine hundred years ago the sky broke like a plate, and nine stars fell through the crack.'],
 ['每一颗星砸出一个国度，也砸出一条新的法则。有的地方雨往上下，有的地方谎话会结冰。','Each star made a country where it landed, and a new law with it. In one, rain falls upward. In another, lies freeze.'],
 ['人们说，是骰神和虚空打赌，输掉了一颗骰子。从那以后，这个世界的每件事都要掷一下才算数。','They say the Dice God bet against the Void and lost a die. Since then, nothing in this world counts until it’s rolled.']];
C.worldName = ['裂穹之地','The Sundered Vault'];
C.factions = {
 crown:{n:['铁冠王庭','The Iron Crown'],d:['九国中最后的王权，相信秩序就是把门锁好','The last throne of the nine realms. Believes order means good locks'],c:'#c9a24b'},
 silent:{n:['静默教团','The Silent Order'],d:['认为世界太吵，想把骰声也关掉','Finds the world too loud and means to quiet the dice'],c:'#b9c4cf'},
 sails:{n:['千帆同盟','The Thousand Sails'],d:['商人、走私客和会计组成的海上国度','A nation at sea, made of traders, smugglers and accountants'],c:'#4fb3c9'},
 wild:{n:['野火','Wildfire'],d:['没有领袖的起义军，每个人都说自己不是领袖','A revolt with no leader. Everyone in it will tell you so'],c:'#ff7a3d'},
 stars:{n:['拾星会','The Star Gleaners'],d:['收集星骸的学者，彼此从不借笔记','Scholars who gather star-shards and never share notes'],c:'#b79bff'}};
C.biomes = {
 forest:{n:['迷雾古林','The Mistwood'],l:['树会在夜里换位置，只有老鼠记得原来的路。','The trees trade places at night. Only the mice remember the old road.'],c:['#1d3b3a','#6fa08a','#12302c'],p:'tree',
  e:[['苔藓狼','Moss wolf','beast'],['迷路的树精','Lost treant','plant'],['偷名字的狐狸','Name-stealing fox','beast'],['雾中人','The one in the fog','ghost']]},
 desert:{n:['赤砂海','The Red Sand Sea'],l:['沙丘下埋着一座还在营业的城。','Under the dunes lies a city that is still open for business.'],c:['#7a2f1c','#f0a35a','#c25a2c'],p:'dune',
  e:[['沙蝎将军','Scorpion general','bug'],['会讨价的蜃影','Haggling mirage','ghost'],['干尸会计','Mummy accountant','bone'],['沙虫幼崽','Baby sandworm','worm']]},
 frost:{n:['霜誓高原','Frostoath Heights'],l:['在这里说出口的誓言会结成冰，掉在地上摔碎就算违约。','Oaths spoken here freeze solid. Drop one, and you’ve broken it.'],c:['#2c4a73','#cfe6f5','#eaf4fb'],p:'ice',
  e:[['冰棱魔像','Icicle golem','golem'],['雪地里的牙','Teeth in the snow','beast'],['冻僵的骑士','Frozen knight','bone'],['会冷笑的雪人','Sneering snowman','golem']]},
 swamp:{n:['万菇沼泽','The Myriad Mire'],l:['蘑菇们在地下连成一个念头，已经想了四百年。','The mushrooms share one thought underground. They’ve been on it four hundred years.'],c:['#33264a','#c07fa8','#4b3a63'],p:'shroom',
  e:[['孢子巨蟾','Spore toad','blob'],['唱歌的泥','Singing mud','blob'],['毒菇骑兵','Toadstool cavalry','plant'],['水底的手','The hand below','ghost']]},
 lava:{n:['熔心裂谷','The Moltenheart Rift'],l:['大地的心脏露在外面，跳得很慢，像在等谁。','The earth’s heart is exposed here, beating slowly, as if waiting.'],c:['#2a0d14','#ff6a3a','#5a1a18'],p:'lava',
  e:[['熔岩犬','Lava hound','beast'],['余烬妖','Ember imp','imp'],['黑曜石卫兵','Obsidian guard','golem'],['会咳嗽的火山','Coughing volcano','blob']]},
 coast:{n:['千帆残港','Wreckhaven'],l:['一千条沉船在水下列队，随时准备再次出发。','A thousand sunken ships stand in formation below, ready to sail again.'],c:['#17405a','#7fd0d0','#0f5a6a'],p:'mast',
  e:[['藤壶船长','Captain Barnacle','bone'],['欠债的章鱼','Octopus in debt','worm'],['风暴海鸥','Storm gull','bird'],['潮汐幽灵','Tide ghost','ghost']]},
 ruin:{n:['悬空废都','The Hanging Capital'],l:['旧都没有倒塌，它往上掉了，至今还没落地。','The old capital never fell down. It fell up, and hasn’t landed.'],c:['#4a2b5e','#ffb59a','#7a4a78'],p:'pillar',
  e:[['无头卫兵','Headless sentry','bone'],['石像鬼学徒','Apprentice gargoyle','bird'],['旧日回声','Echo of old days','ghost'],['失控的吊灯','Rogue chandelier','imp']]}};

C.affix = [
 {n:['狂暴的','Frenzied'],m:{atk:1.3,hp:.9}},{n:['披甲的','Armoured'],m:{arm:4}},{n:['剧毒的','Venomous'],m:{po:3}},
 {n:['胆小的','Cowardly'],m:{hp:.7,flee:1}},{n:['镜面的','Mirrored'],m:{thorn:15}},{n:['吸血的','Bloodthirsty'],m:{ls:35}},
 {n:['巨大的','Enormous'],m:{hp:1.45,atk:1.1}},{n:['半透明的','See-through'],m:{dodge:22}},{n:['贪财的','Greedy'],m:{steal:6}},
 {n:['着火的','Burning'],m:{bu:2}},{n:['结霜的','Frosted'],m:{fz:14}},{n:['喝醉的','Drunken'],m:{miss:25,atk:1.35}},
 {n:['读过书的','Well-read'],m:{fast:1}},{n:['睡眼惺忪的','Half-asleep'],m:{late:1,hp:1.2}},{n:['自称国王的','Self-crowned'],m:{hp:1.2,gold:2}}];

C.vName = [['咽星者','Starswallower'],['无面女王','The Faceless Queen'],['第十颗星','The Tenth Star'],['倒悬之王','The Upside-Down King'],['最后的会计','The Final Accountant'],['缄口主教','Bishop Hush'],['梦中养的龙','The Dragon Raised in Dreams'],['骰神的影子','The Dice God’s Shadow'],['千目灯塔','The Thousand-Eyed Lighthouse'],['空王座','The Empty Throne']];
C.vWhy = [
 ['想把裂开的天空缝起来，用所有人的影子当线','means to sew the sky shut, using everyone’s shadow for thread'],
 ['要收回这九百年里人们借走的每一天','is collecting every day the world has borrowed in nine hundred years'],
 ['相信只要世界停止掷骰，就不会再有人输','believes that if the dice stop, nobody will ever lose again'],
 ['正在把九个国度折成一本书，准备合上','is folding the nine realms into a book, and is about to close it'],
 ['想让死去的星星重新燃烧，燃料是还活着的城市','would relight the dead stars, and the fuel is living cities'],
 ['忘了自己是谁，于是决定让所有人也忘记','has forgotten who they are, and wants everyone else to forget too']];
C.vTwist = [
 {id:'heal',n:['{v}笑了，伤口里长出新的星光。','{v} laughs, and new starlight grows in the wounds.']},
 {id:'swap',n:['{v}打了个响指，你们两人的血量对调了。','{v} snaps their fingers. Your health totals trade places.']},
 {id:'call',n:['{v}敲了敲地面，地面回敲了两下。有东西出来了。','{v} knocks on the ground. The ground knocks back. Something climbs out.']},
 {id:'mirror',n:['{v}变成了你们两个人的样子，连吵架的语气都一样。','{v} takes both your faces, down to the way you bicker.']},
 {id:'rage',n:['{v}收起了礼貌。','{v} puts the good manners away.']},
 {id:'dice',n:['{v}抢过主持人的骰子，掷了一下。世界的法则变了。','{v} grabs the host’s dice and rolls. The law of the world changes.']}];

C.laws = [
 {id:'crit',n:['双月之夜','Night of Two Moons'],d:['所有人的暴击率翻倍，敌人也一样','Critical chance doubles, for foes too']},
 {id:'poles',n:['命运两极','Fate at Both Ends'],d:['掷出 3 以下算 1，18 以上算 20','Rolls of 3 or less count as 1, 18 or more as 20']},
 {id:'glass',n:['玻璃世界','World of Glass'],d:['所有伤害提高 35%','All damage up 35%']},
 {id:'fog',n:['大雾','The Great Fog'],d:['看不见敌人的意图，但你们的闪避 +8%','Enemy plans are hidden, but you dodge 8% more']},
 {id:'surge',n:['灵潮涌动','High Tide of Magic'],d:['每回合多回 1 点能量','1 extra energy each round']},
 {id:'yawn',n:['集体犯困','The Long Yawn'],d:['敌人有两成机会忘记动手','Foes have a 1 in 5 chance to forget to act']},
 {id:'gold',n:['金雨','Golden Rain'],d:['获得的金币多一半','Half again as much gold']},
 {id:'mend',n:['慈悲之风','A Kind Wind'],d:['所有治疗提高一半','All healing up by half']},
 {id:'link',n:['命运红线','The Red Thread'],d:['两人受到的伤害平分','You two split all damage taken']},
 {id:'chaos',n:['骰神打喷嚏','The Dice God Sneezes'],d:['怪事发生的机会大增','Strange things happen far more often']},
 {id:'echo',n:['回声谷','Valley of Echoes'],d:['技能有两成机会白送一次半价重放','Skills have a 1 in 5 chance to echo at half strength']},
 {id:'kind',n:['好心情','Good Mood'],d:['所有检定的难度 -2','All checks are 2 easier']}];

/* attire: how rich you look, and who minds */
C.attire = [['寒酸','Threadbare'],['普通','Plain'],['体面','Respectable'],['华贵','Splendid'],['传奇','Legendary']];
C.folk = { // reaction to low / middle / high clothing: [line, dcShift, pricePercent]
 noble:{n:['贵族','Noble'],lo:[['对方先看了看你们的鞋，再看了看自己的手帕。“仆人走后门。”','They look at your boots, then at their handkerchief. “Deliveries at the back.”'],3,20],mid:[['对方点了点头，点得很小。','They nod, very slightly.'],0,0],hi:[['对方立刻起身，把最好的椅子让了出来。','They rise at once and give up the good chair.'],-3,-10]},
 folk:{n:['平民','Commoner'],lo:[['“一看就是走远路的。坐，汤还热。”','“You’ve come a long way, haven’t you. Sit, the soup’s warm.”'],-2,-15],mid:[['对方打量了一眼，继续手里的活。','They glance up and go back to work.'],0,0],hi:[['对方把孩子往身后拉了拉。穿成这样的人，上次是来收税的。','They pull a child back. The last people dressed like that came for taxes.'],2,20]},
 rogue:{n:['道上的人','Outlaw'],lo:[['“穷成这样还敢走这条路？算了，自己人。”','“That broke, on this road? Forget it, you’re one of us.”'],-3,-10],mid:[['对方的眼睛在你们的钱袋上停了一下。','Their eyes rest on your purses a moment.'],0,0],hi:[['对方吹了声口哨。暗处有人也吹了一声。','They whistle. Someone in the dark whistles back.'],3,10]},
 merch:{n:['商人','Merchant'],lo:[['“只看不买的话，请不要呼吸在货上。”','“If you’re only looking, please don’t breathe on the stock.”'],1,5],mid:[['“欢迎欢迎，今天刚到的货。”','“Welcome, welcome. All fresh today.”'],0,0],hi:[['对方眼睛一亮，悄悄把价签翻了个面。','Their eyes light up. The price tags are quietly turned over.'],-1,25]},
 sage:{n:['学者','Scholar'],lo:[['“衣服破了？好，说明时间花在了正事上。”','“Torn coat? Good. You spend your time on real things.”'],-2,0],mid:[['对方没抬头，用笔指了指椅子。','They don’t look up, and point a pen at the chair.'],0,0],hi:[['“这么贵的料子，够我买十年的墨水。”语气有点酸。','“That cloth would keep me in ink for ten years.” It comes out sour.'],2,0]},
 kid:{n:['孩子','Child'],lo:[['“你们是乞丐吗？我可以分你们半个饼。”','“Are you beggars? You can have half my bun.”'],-1,0],mid:[['孩子绕着你们转了一圈，觉得还行。','The child circles you once and decides you’ll do.'],0,0],hi:[['“哇，你会发光！是英雄吗？能摸一下吗？”','“Whoa, you’re shiny! Are you heroes? Can I touch it?”'],-3,0]},
 spirit:{n:['亡灵','Spirit'],lo:[['“我死的时候也穿成这样。”语气很怀念。','“That’s what I was wearing when I died.” Fondly.'],-2,0],mid:[['对方直接从你们的衣服里穿了过去。','They drift straight through your coats.'],0,0],hi:[['“活人才讲究这个。”对方有点嫉妒。','“Only the living bother with that.” A little jealous.'],1,0]},
 beast:{n:['异兽','Creature'],lo:[['它闻了闻你们，觉得味道很诚实。','It sniffs you and finds the smell honest.'],-1,0],mid:[['它歪了歪头。','It tilts its head.'],0,0],hi:[['它盯着你们身上反光的地方，瞳孔放大了。','It stares at the shiny bits, pupils widening.'],1,0]}};

/* ---------- skills: [id, name, element, cost, cooldown, effects] ---------- */
const S=(id,zh,en,e,c,cd,f)=>({id,n:[zh,en],e,c,cd,f});
C.skills = [
 S('f1','重劈','Cleave','phys',2,0,{d:150}),S('f2','盾墙','Shield Wall','phys',2,1,{sb:9,tn:1}),S('f3','旋风斩','Whirlwind','phys',3,0,{da:105}),
 S('f4','战吼','War Cry','sound',2,3,{upb:2}),S('f5','断筋','Hamstring','phys',2,0,{d:110,wk:2}),S('f6','背水一战','Last Stand','phys',3,2,{d:270,sc:12}),
 S('m1','火球','Fireball','fire',2,0,{d:135,bu:2}),S('m2','寒冰锥','Ice Spike','ice',2,0,{d:110,fz:40}),S('m3','连锁闪电','Chain Lightning','bolt',3,0,{da:115}),
 S('m4','法力涌流','Mana Surge','bolt',0,3,{en:3,up:1}),S('m5','陨石','Meteor','fire',5,3,{da:200,bu:2}),S('m6','时间小偷','Thief of Time','dark',3,3,{d:70,fz:85}),
 S('r1','连珠箭','Triple Shot','phys',2,0,{d:60,x:3}),S('r2','猎人印记','Hunter’s Mark','phys',1,2,{d:60,vu:3}),S('r3','毒箭','Venom Arrow','poison',2,0,{d:95,po:4}),
 S('r4','箭雨','Rain of Arrows','phys',3,0,{da:100}),S('r5','隐匿','Vanish','dark',1,3,{sh:12,cr:1}),S('r6','狼群','Wolf Pack','phys',3,1,{d:50,x:4}),
 S('o1','背刺','Backstab','phys',2,1,{cr:1,d:105}),S('o2','顺手牵羊','Light Fingers','phys',1,0,{d:85,gd:7}),S('o3','淬毒','Poisoned Edge','poison',2,0,{d:75,po:5}),
 S('o4','烟雾弹','Smoke Bomb','dark',2,3,{wka:2,sh:8}),S('o5','命运飞刀','Knife of Fate','phys',2,0,{rnd:320}),S('o6','影分身','Shadow Doubles','dark',3,1,{d:75,x:3}),
 S('c1','治愈祷言','Healing Prayer','holy',2,0,{hb:75}),S('c2','圣光','Holy Light','holy',2,0,{d:150}),S('c3','庇护','Sanctuary','holy',2,1,{sb:14}),
 S('c4','净化之焰','Cleansing Flame','holy',3,0,{da:105,cl:1}),S('c5','起死回生','Second Dawn','holy',3,3,{rv:1,hl:110}),S('c6','天罚','Judgement','holy',4,2,{d:245}),
 S('b1','破音高歌','Cracked High Note','sound',2,0,{d:125,wk:1}),S('b2','安可','Encore','sound',1,3,{eb:2,upb:1}),S('b3','摇篮曲','Lullaby','sound',2,2,{fz:80}),
 S('b4','英雄史诗','Epic Ballad','sound',3,3,{upb:3,hb:40}),S('b5','即兴发挥','Improvise','sound',2,0,{rnd:300}),S('b6','嘲讽小调','Mocking Tune','sound',2,1,{d:70,vu:2,wk:2}),
 S('n1','灵魂汲取','Soul Drain','dark',2,0,{d:115,ls:50}),S('n2','召唤骷髅','Raise Skeletons','dark',3,0,{d:45,x:4}),S('n3','瘟疫','Pestilence','poison',3,0,{da:65,poa:4}),
 S('n4','以血为墨','Ink of Blood','dark',2,1,{d:235,sc:10}),S('n5','恐惧','Dread','dark',2,2,{wk:3,fz:35,d:60}),S('n6','骨甲','Bone Armour','dark',2,1,{sh:22}),
 S('a1','酸液瓶','Acid Flask','poison',2,0,{d:115,vu:2}),S('a2','爆炸烧瓶','Bang Flask','fire',3,0,{da:105,bua:2}),S('a3','可疑的药水','Dubious Potion','poison',2,0,{hbr:150}),
 S('a4','液氮','Liquid Frost','ice',2,1,{d:95,fz:50}),S('a5','超频药剂','Overclock Tonic','bolt',2,3,{upb:2,eb:1}),S('a6','点石成金','Midas Touch','bolt',3,1,{d:165,gd:12}),
 S('g1','第二口气','Second Wind','phys',1,3,{h:75}),S('g2','板砖','Brick','phys',1,1,{d:110,fz:25}),S('g3','掷骰子','Roll the Bones','phys',2,0,{rnd:350}),
 S('g4','生命链接','Life Link','holy',1,1,{hl:110,sc:7}),S('g5','雷霆一击','Thunderclap','bolt',3,0,{d:170,fz:20}),S('g6','霜息','Frost Breath','ice',3,0,{da:85,fz:20}),
 S('g7','怒火','Fury','fire',1,2,{up:2,d:60,bu:1}),S('g8','荆棘','Thornskin','poison',1,2,{sh:12,th:3})];
C.pool = {fighter:'f',mage:'m',ranger:'r',rogue:'o',cleric:'c',bard:'b',necro:'n',alch:'a'};
// skills that only the world can teach
C.wildSkills = [
 S('x1','小龙吐息','Dragonet’s Breath','fire',2,1,{da:130,bua:2}),S('x2','审判之鹅','Goose of Judgement','sound',2,1,{d:120,fz:60}),
 S('x3','倒放','Rewind','bolt',3,3,{hb:95,cl:1}),S('x4','月光漏勺','Moon Ladle','holy',2,0,{d:110,hb:35}),
 S('x5','影子拳','Shadow Fist','dark',1,1,{d:140}),S('x6','冷到结冰的笑话','A Joke So Bad It Freezes','ice',1,2,{fz:90}),
 S('x7','鱼雨','Fishfall','ice',2,0,{d:55,x:4}),S('x8','借来的二十年','Twenty Borrowed Years','dark',3,3,{d:330,sc:15}),
 S('x9','集体的念头','The Shared Thought','poison',2,2,{eb:3,poa:3}),S('x10','断头台回旋','Head Boomerang','phys',2,0,{da:120}),
 S('x11','星语','Star Tongue','holy',3,1,{da:150,vu:2}),S('x12','逾期罚款','Overdue Fine','sound',2,1,{d:120,gd:15})];
C.perks = [
 {id:'hp',n:['铁打的身子','Iron constitution'],d:['生命上限 +14','+14 max health'],m:{hp:14}},
 {id:'crit',n:['一击致命','Killer instinct'],d:['暴击 +9%','+9% critical'],m:{crit:9}},
 {id:'arm',n:['皮糙肉厚','Thick skin'],d:['护甲 +3','+3 armour'],m:{arm:3}},
 {id:'ls',n:['嗜血','Bloodlust'],d:['吸血 +10%','+10% life steal'],m:{ls:10}},
 {id:'reg',n:['好睡眠','Sound sleeper'],d:['每回合回 3 点血','Regain 3 health each round'],m:{regen:3}},
 {id:'main',n:['专精','Mastery'],d:['主属性 +2','+2 main stat'],m:{main:2}},
 {id:'fate',n:['命运宠儿','Fate’s favourite'],d:['立刻得到 3 点命运','Gain 3 fate now'],m:{},fate:3},
 {id:'en',n:['深呼吸','Deep breath'],d:['战斗开始时多 3 点能量','Start fights with 3 more energy'],m:{en0:3}}];

C.combos = [
 {k:'fire+ice',n:['蒸汽爆发','Steam Burst'],f:{da:70,wka:1}},{k:'fire+poison',n:['毒焰爆燃','Toxic Blaze'],f:{da:110}},
 {k:'ice+phys',n:['碎冰','Shatter'],f:{d:120}},{k:'bolt+ice',n:['超导','Superconduct'],f:{d:60,vu:2}},
 {k:'dark+holy',n:['黄昏审判','Twilight Verdict'],f:{d:200}},{k:'phys+phys',n:['夹击','Pincer'],f:{d:75}},
 {k:'bolt+fire',n:['过载','Overload'],f:{d:70,fz:60}},{k:'dark+poison',n:['枯萎','Wither'],f:{d:50,po:6}},
 {k:'holy+holy',n:['圣咏','Hymn'],f:{hb:60}},{k:'sound+*',n:['共鸣','Resonance'],f:{d:50,eb:1}},
 {k:'fire+phys',n:['烈刃','Burning Blade'],f:{d:60,bu:3}},{k:'phys+poison',n:['见血封喉','Blood Venom'],f:{d:50,po:4}},
 {k:'bolt+phys',n:['引雷','Lightning Rod'],f:{d:95}},{k:'holy+phys',n:['圣剑','Hallowed Edge'],f:{d:60,hb:30}},
 {k:'dark+phys',n:['暗袭','Ambush'],f:{d:90}},{k:'=',n:['元素共振','Elemental Echo'],f:{d:90}}];

/* ---------- things ---------- */
C.weapons = [['剑','Sword','sword'],['战斧','Axe','axe'],['匕首','Dagger','dagger'],['法杖','Staff','staff'],['长弓','Bow','bow'],['战锤','Hammer','hammer'],['琵琶','Lute','lute'],['平底锅','Frying Pan','pan'],['大部头','Heavy Tome','book'],['长枪','Spear','spear'],['镰刀','Scythe','scythe'],['油纸伞','Paper Umbrella','umb']];
C.armors = [['旅行外套','Travel Coat','coat'],['皮甲','Leathers','leather'],['锁子甲','Chainmail','chain'],['板甲','Plate','plate'],['法袍','Robe','robe'],['羽衣','Feather Mantle','feather'],['礼服','Finery','fine'],['稻草衣','Straw Cape','straw']];
C.trinkets = [['护符','Amulet','amulet'],['戒指','Ring','ring'],['怀表','Pocket Watch','watch'],['玻璃眼','Glass Eye','eye'],['兔脚','Rabbit’s Foot','foot'],['小铃铛','Little Bell','bell'],['干花','Pressed Flower','flower'],['旧钥匙','Old Key','key']];
C.rar = [['','','#b9aca0'],['精良的','Fine ','#7fc4ff'],['稀有的','Rare ','#d59bff'],['传说的','Legendary ','#ffd84f']];
C.gearFx = [
 {n:['饮血','Bloodfed'],m:{ls:9}},{n:['幸运','Lucky'],m:{luk:2}},{n:['沉重','Weighty'],m:{pow:4}},{n:['会低语的','Whispering'],m:{int:2}},{n:['带刺的','Barbed'],m:{thorn:12}},
 {n:['燃烧','Burning'],m:{burn:2}},{n:['巨人','Giant’s'],m:{hp:12}},{n:['疾风','Windswift'],m:{agi:2}},{n:['鹰眼','Hawk-eyed'],m:{crit:9}},{n:['龟壳','Tortoise'],m:{arm:3}},
 {n:['招财','Coin-calling'],m:{gold:30}},{n:['星尘','Stardust'],m:{en0:2}},{n:['春草','Springgrass'],m:{regen:2}},{n:['猫步','Catstep'],m:{dodge:8}},{n:['讨喜','Charming'],m:{cha:2}},{n:['蛮牛','Bullish'],m:{str:2}},{n:['夜视','Night-seeing'],m:{per:2}}];
// keepsakes: one of a kind, found in stories. k = what it can stand in for later
C.relics = {
 tear:{n:['石像的眼泪','A Statue’s Tear'],d:['战斗开始获得 6 点护盾','Start fights with 6 shield'],m:{sh0:6},k:'gem'},
 hat:{n:['会下蛋的头盔','The Egg-Laying Helmet'],d:['每次休息多得 1 瓶药','1 extra potion at every rest'],m:{arm:1},k:'food',egg:1},
 letter:{n:['未来的信','Letter from Later'],d:['首领战先手','You act first against the final foe'],m:{luk:1},k:'paper',first:1},
 bell:{n:['静默之铃','The Bell of Hush'],d:['闪避 +6%','+6% dodge'],m:{dodge:6},k:'music'},
 bone:{n:['一枚骨质象棋','A Bone Chess Piece'],d:['智慧 +1，暴击 +4%','+1 Wits, +4% critical'],m:{int:1,crit:4},k:'bone'},
 moon:{n:['一瓶月光','Bottled Moonlight'],d:['感知 +1，每回合回 1 血','+1 Sense, regrow 1 a round'],m:{per:1,regen:1},k:'light'},
 crown:{n:['猫国荣誉市民徽章','Honorary Citizen of the Cat Realm'],d:['敏捷 +1，幸运 +1','+1 Agility, +1 Luck'],m:{agi:1,luk:1},k:'badge'},
 scale:{n:['小龙的乳鳞','A Baby Dragon Scale'],d:['护甲 +2，点燃敌人','+2 armour, sets foes alight'],m:{arm:2,burn:1},k:'gem'},
 ticket:{n:['幽灵船票（往返）','Ghost Ship Ticket (Return)'],d:['倒下时有三成机会站起来','30% chance to stand back up when felled'],m:{},k:'paper',back:1},
 hour:{n:['一个小时','One Hour, Slightly Used'],d:['战斗开始多 2 点能量','2 extra energy at the start of fights'],m:{en0:2},k:'time'},
 key:{n:['不知开哪扇门的钥匙','A Key to Some Door'],d:['幸运 +1','+1 Luck'],m:{luk:1},k:'key'},
 feather:{n:['鹅法官的羽毛笔','The Goose Judge’s Quill'],d:['魅力 +2','+2 Charm'],m:{cha:2},k:'badge'},
 shadow:{n:['别人的影子','Somebody Else’s Shadow'],d:['威力 +3','+3 power'],m:{pow:3},k:'dark'},
 shard:{n:['星骸碎片','Star-Shard'],d:['威力 +2，生命 +6','+2 power, +6 health'],m:{pow:2,hp:6},k:'light',story:1},
 head:{n:['备用的头','A Spare Head'],d:['生命 +10','+10 health'],m:{hp:10},k:'bone'},
 cake:{n:['强盗的生日蛋糕','Bandit Birthday Cake'],d:['每次休息多回 15 点血','Rests heal 15 more'],m:{},k:'food',cake:1},
 song:{n:['写着你们名字的歌谱','A Song With Your Names In It'],d:['名声越高，威力越高','More fame, more power'],m:{},k:'music',famepow:1,story:1},
 page:{n:['从火里抢出的一页','A Page Saved From Fire'],d:['智慧 +2','+2 Wits'],m:{int:2},k:'paper'}};
// lasting conditions from the road. t = places it lasts. v = how it shows on the figure
C.conds = {
 tipsy:{n:['微醺','Tipsy'],d:['魅力 +2，敏捷 -2','+2 Charm, -2 Agility'],m:{cha:2,agi:-2},t:2,v:'blush'},
 love:{n:['心动','Smitten'],d:['魅力 +2，智慧 -2','+2 Charm, -2 Wits'],m:{cha:2,int:-2},t:3,v:'hearts'},
 frog:{n:['变成青蛙','Turned into a frog'],d:['敏捷 +3，力量 -2，说话带呱','+3 Agility, -2 Might, croaks mid-sentence'],m:{agi:3,str:-2},t:2,v:'frog'},
 giant:{n:['巨大化','Enlarged'],d:['力量 +3，闪避 -8%','+3 Might, -8% dodge'],m:{str:3,dodge:-8},t:2,v:'giant'},
 tiny:{n:['缩小了','Shrunk'],d:['闪避 +15%，力量 -2','+15% dodge, -2 Might'],m:{dodge:15,str:-2},t:2,v:'tiny'},
 haunted:{n:['被幽灵跟着','Followed by a ghost'],d:['感知 +2，生命 -6','+2 Sense, -6 health'],m:{per:2,hp:-6},t:4,v:'ghost'},
 stone:{n:['石化的左手','Stone left hand'],d:['护甲 +4，敏捷 -2','+4 armour, -2 Agility'],m:{arm:4,agi:-2},t:3,v:'stone'},
 bloom:{n:['头上开花','In bloom'],d:['魅力 +1，每回合回 2 血','+1 Charm, regrow 2 a round'],m:{cha:1,regen:2},t:4,v:'bloom'},
 glow:{n:['发光','Glowing'],d:['感知 +2，闪避 -5%','+2 Sense, -5% dodge'],m:{per:2,dodge:-5},t:3,v:'glow'},
 noshade:{n:['没有影子','Shadowless'],d:['闪避 +8%，幸运 -1','+8% dodge, -1 Luck'],m:{dodge:8,luk:-1},t:5,v:'noshade'},
 back:{n:['倒着走路','Walking backwards'],d:['感知 +2，敏捷 -1','+2 Sense, -1 Agility'],m:{per:2,agi:-1},t:3,v:'flip'},
 cold:{n:['重感冒','A heavy cold'],d:['所有检定 -1','-1 to every check'],m:{chk:-1},t:3,v:'cold'},
 hero:{n:['备受鼓舞','Inspired'],d:['所有检定 +2，威力 +2','+2 to every check, +2 power'],m:{chk:2,pow:2},t:3,v:'spark'},
 old:{n:['老了二十岁','Twenty years older'],d:['智慧 +3，生命 -8','+3 Wits, -8 health'],m:{int:3,hp:-8},t:6,v:'old'},
 young:{n:['返老还童','Young again'],d:['敏捷 +2，幸运 +1，智慧 -1','+2 Agility, +1 Luck, -1 Wits'],m:{agi:2,luk:1,int:-1},t:4,v:'tiny'},
 shroomed:{n:['听得见蘑菇说话','Hears mushrooms'],d:['幸运 +2，魅力 -1','+2 Luck, -1 Charm'],m:{luk:2,cha:-1},t:4,v:'cap'},
 wanted:{n:['被通缉','Wanted'],d:['力量 +1，魅力 -2','+1 Might, -2 Charm'],m:{str:1,cha:-2},t:4,v:'mask'},
 halo:{n:['被神记住了','Noticed by a god'],d:['幸运 +2，暴击 +5%','+2 Luck, +5% critical'],m:{luk:2,crit:5},t:4,v:'halo'}};

/* ---------- wild magic ---------- */
C.wild = [
 [['{me}的头发开始讲述另一个人的一生。','{me}’s hair starts narrating someone else’s life.'],'m+1'],
 [['{me}打了个喷嚏，喷出一枚金币。又打了一个。','{me} sneezes out a gold coin. Then another.'],'g+18'],
 [['一扇门打开，走出来另一个{me}，看了看，摇摇头，回去了。','A door opens. Another {me} steps out, looks around, shakes their head, goes back.'],'f+1'],
 [['呱。','Ribbit.'],'T:frog'],
 [['{me}突然长到三层楼高，衣服也很配合。','{me} is suddenly three storeys tall. The clothes cooperate.'],'T:giant'],
 [['{me}变得可以装进茶杯。','{me} now fits in a teacup.'],'T:tiny'],
 [['{me}的头顶开出一朵花，花对大家点头致意。','A flower opens on {me}’s head and nods to everyone.'],'T:bloom'],
 [['两个人的钱包里的东西互换了位置。','The contents of both purses change places.'],'Xg'],
 [['两个人的伤口互换了主人。','Your wounds trade owners.'],'Xh'],
 [['天上掉下一口箱子，箱子上写着“不好意思”。','A crate falls from the sky. It’s labelled “Sorry.”'],'l'],
 [['主持人的骰子滚到了桌子底下。算你们赢。','The host’s die rolls under the table. Call it a win.'],'2f+1'],
 [['{me}短暂地记起了自己的上辈子，是一把椅子。','{me} briefly recalls a past life as a chair.'],'S:per+1'],
 [['重力休息了三秒钟。','Gravity takes three seconds off.'],'2h-4'],
 [['一群蝴蝶经过，留下一张发票。','A cloud of butterflies passes and leaves an invoice.'],'g-8 w+1'],
 [['{me}的影子鞠了一躬，走了。','{me}’s shadow bows and leaves.'],'T:noshade'],
 [['有人在很远的地方替{me}许了个愿。','Far away, somebody makes a wish for {me}.'],'h+14 w+1'],
 [['{me}开始发光，睡觉时很不方便。','{me} begins to glow, which is hard on sleep.'],'T:glow'],
 [['空气里出现一行小字：“以上内容纯属虚构。”','Small print appears in the air: “The above is fictional.”'],'2h+6'],
 [['一只手从地里伸出来，和{me}击了个掌，又缩回去了。','A hand rises from the earth, high-fives {me}, and withdraws.'],'S:luk+1'],
 [['{me}忽然会了一招谁也没教过的东西。','{me} suddenly knows something nobody taught them.'],'K:?']];

/* ---------- hosts ---------- */
C.hosts = {
 teller:{n:['说书人','The Storyteller'],q:{
  n20:[['二十！听，骰神在鼓掌，虽然只有一只手。','Twenty! Hear that? The Dice God is clapping, with one hand.'],['这一掷，会被刻在某块石头上。','Somebody will carve that roll in stone.']],
  n1:[['一。诸位，请为这一刻默哀。','One. Friends, a moment of silence.'],['所有伟大的故事里都有这么一页，通常会被撕掉。','Every great tale has a page like this. It’s usually torn out.']],
  same:[['两个人想到了一块儿，命运也省了点力气。','Two minds, one thought. Fate gets to rest its feet.']],
  split:[['一个往左，一个往右，故事正好需要两只脚。','One goes left, one goes right. A story needs two feet.']],
  win:[['尘埃落定，你们还站着。','The dust settles, and you’re still standing.']],
  own:[['书上没写过这个办法。我现在写上去。','The book doesn’t have that one. I’m writing it in now.']]}},
 snark:{n:['毒舌主持','The Snark'],q:{
  n20:[['二十？行，我检查一下骰子。','Twenty? Fine. Let me inspect that die.'],['别得意，运气也会看错人。','Don’t gloat. Luck picks the wrong person sometimes.']],
  n1:[['一。我准备了安慰的话，但笑忘了。','One. I had something kind ready, but I laughed and lost it.'],['恭喜，这很难做到。','Congratulations. That’s hard to do.']],
  same:[['两个人加起来一个主意，也算主意。','One idea between two people. Still counts.']],
  split:[['好的，分头行动，恐怖片都这么开始。','Splitting up. That’s how the scary ones start.']],
  win:[['赢了。敌人回去要写检讨。','You won. They’ll be filling out forms about it.']],
  own:[['我主持这么多年，头一次有人这么干。','All my years hosting, and nobody has tried that.']]}},
 gentle:{n:['温柔守夜人','The Night Keeper'],q:{
  n20:[['真漂亮。星星都低头看了一眼。','Beautiful. The stars leaned in to see.']],
  n1:[['没关系，坐一会儿再走。','It’s all right. Sit a minute, then go on.'],['连月亮也有掉下来的时候。','Even the moon slips sometimes.']],
  same:[['你们看了对方一眼，就都明白了。','One look between you, and you both knew.']],
  split:[['走不同的路，也能在同一堆火边碰头。','Different roads can still meet at the same fire.']],
  win:[['好了，结束了。先看看彼此有没有受伤。','There. It’s over. Check each other for wounds.']],
  own:[['我喜欢这个主意。我们试试看。','I like that idea. Let’s see what happens.']]}}};
