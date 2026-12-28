/* People you get to know, the great choices, what is hidden, endings */
C.vTrue = [['阿穗','Sui'],['伊洛','Ilo'],['小满','Mella'],['第七个孩子','Seventh Child'],['诺言','Promise'],['灰烬','Cinder'],['未命名','Untitled'],['守夜的人','Nightwatch']];
C.vFrom = [
 ['九百年前，是负责擦拭天空的学徒，裂缝出现那天正好轮值','was the apprentice who polished the sky, and was on duty the day it cracked'],
 ['是第十颗星选中的孩子，只是没有人来接','was the child chosen by the tenth star, and nobody ever came to collect them'],
 ['曾和骰神下注，赌的是自己的故乡，赢了，却再也找不到回去的路','once bet a home town against the Dice God, won, and could never find the way back'],
 ['是上一批冒险者里活下来的那一个','is the one who survived from the last party of adventurers'],
 ['由所有没人听完的故事变成，最讨厌别人说“长话短说”','is made of every story nobody listened to the end of'],
 ['原本是这个世界的主持人，某天不想再念别人的命运了','used to be the host of this world, until one day they were tired of reading out other people’s fates']];
C.vLie = [
 ['其实从来没有想过要赢，只是在等有人来阻止','never meant to win, and has been waiting for someone to stop them'],
 ['手里的星是假的，真的那颗早就碎了，分在你们身上','holds a fake star. The real one broke long ago, and the pieces are in the two of you'],
 ['说自己不怕任何东西，但每晚都点着灯睡','claims to fear nothing, and sleeps with a lamp lit'],
 ['告诉所有人天空是骰神弄裂的，裂的那一刻，手却在自己的口袋里','told everyone the Dice God cracked the sky, but their own hand was on the table'],
 ['那支大军是空盔甲，里面装的全是风','has an army of empty armour, filled with wind'],
 ['早就后悔了，只是信都寄不出去','regretted it long ago. The letters just never got sent']];
C.clues = {name:['真名','True name'],weak:['弱点','Weakness'],why:['目的','Purpose'],from:['来历','Origin'],lie:['谎言','The lie']};

C.secrets = [
 ['骰神只剩一只手，因为另一只手一直按着第十颗星。','The Dice God has one free hand. The other has been holding down the tenth star.'],
 ['天空裂开那天，有十颗星落下，史书只敢写九颗。','Ten stars fell the day the sky broke. The histories only dare to say nine.'],
 ['每次有人掷出二十，裂缝就合上一点点。','Each time someone rolls a twenty, the crack closes by a hair.'],
 ['每次有人掷出一，远处某地就多出一座岛。','Each time someone rolls a one, an island appears somewhere far away.'],
 ['铁冠王庭的王座上坐着的是一顶空皇冠，侍从们轮流替它咳嗽。','Nobody sits under the Iron Crown. The servants take turns coughing for it.'],
 ['静默教团并不讨厌声音，他们是在听一首很轻的歌。','The Silent Order doesn’t hate sound. It’s trying to hear one very quiet song.'],
 ['野火没有领袖，因为领袖把自己的名字让给了别人。','Wildfire has no leader because the leader gave their name away.'],
 ['千帆同盟的账上，世界欠了虚空一颗星，利息九百年。','In the Thousand Sails’ ledgers, the world owes the Void one star, plus nine hundred years’ interest.'],
 ['拾星会每个人都知道答案的九分之一，他们只是谁也不问谁。','Every Gleaner knows a ninth of the answer. They just never ask each other.'],
 ['会说话的桥、井和箱子，都是当年离星星太近的人。','The bridges, wells and boxes that talk were once people who stood too close to a star.'],
 ['悬空废都不是飞上去的，是大地自己往下躲了一步。','The Hanging Capital never rose. The ground took one step down.'],
 ['世界上的每一只鹅都记得裂穹那天，这是它们脾气不好的原因。','Every goose remembers the day the sky broke. It explains the temper.'],
 ['冒险者总是两人一组，因为骰神输掉的那颗骰子，裂成了两半。','Adventurers come in pairs because the die the god lost broke in two.'],
 ['主持人也在这个世界里。你们见过的某个人，就是主持人。','The host is inside this world too. You’ve already met them.']];

/* recurring companions of the road: three meetings, a quest between, a secret at the end */
C.cast = {
 tailor:{n:['裁缝阿九','Nine the Tailor'],q:['戴顶针的陌生人','A stranger with a thimble'],a:'tailor',c:'folk',quest:'gear',gift:'I:shadow',clue:1,
  x:['路边有人在缝一段影子，针脚细得看不见。她抬头，先看你们的衣服。','Someone by the road is sewing a length of shadow, stitches too fine to see. She looks up, at your clothes first.'],
  o:[['per',10,['夸她的针脚','Praise the stitching'],['“懂行。”她把你们的扣子全换了一遍。','“You know your work.” She replaces all your buttons.'],'w+1',['“那是线头。”','“That’s a loose thread.”'],'m-1'],
     ['cha',11,['请她补一补衣服','Ask her to mend your coat'],['补完比新的还好，她只收了一个故事。','Better than new. She takes one story as payment.'],'h+10 m+1',['她补得很好，补丁是荧光的。','Beautifully mended. The patch glows.'],'T:glow'],
     ['int',12,['问那是谁的影子','Ask whose shadow it is'],['她停了一下针。“一位老主顾的。他个子很高，后来更高了。”','The needle stops. “An old client’s. He was tall. Then he got taller.”'],'N',['“顾客隐私。”针扎歪了，扎在{me}手上。','“Client privacy.” The needle slips into {me}’s hand.'],'h-3']],
  mid:['阿九剪断线头：“我接了个大活，布料不够。替我找几件像样的装备来，我只看一眼，不收你们的。”','Nine snips a thread. “I’ve a big job and no inspiration. Get yourselves some proper gear and let me look. I won’t keep it.”'],
  end:['阿九看着你们的新装备，慢慢放下针。“首领那件斗篷是我缝的，用的是他自己的影子。他要是没了斗篷，就只是个怕冷的人。”','Nine looks at your new gear and slowly sets down her needle. “I made the villain’s cloak, out of his own shadow. Without it, he’s only someone who feels the cold.”']},
 captain:{n:['贝壳船长','Captain Cockle'],q:['抱着船舵的醉汉','A drunk hugging a ship’s wheel'],a:'captain',c:'rogue',quest:'kill',gift:'b+2 g+25',clue:1,
  x:['一个人抱着船舵坐在离海很远的地方，正对着空气下令：“左满舵！”草地往左倒了倒。','A man hugs a ship’s wheel, nowhere near the sea, giving orders to the air. “Hard to port!” The grass leans left.'],
  o:[['cha',10,['回答：“是，船长！”','Answer: “Aye, Captain!”'],['他眼睛亮了，当场任命{me}为大副。','His eyes light up. {me} is first mate on the spot.'],'m+2 r+1',['“谁准你说话了，水手？”','“Who said you could speak, sailor?”'],'m-1'],
     ['str',11,['和他拼酒','Drink with him'],['喝到第九杯，他把藏宝图画在了{me}手背上。','On the ninth cup he draws a treasure map on {me}’s hand.'],'g+25 T:tipsy',['第二杯。','The second cup.'],'T:tipsy h-4'],
     ['per',12,['问他的船去哪了','Ask where the ship is'],['他指了指天上那条裂缝。','He points at the crack in the sky.'],'N',['他开始哭，草地开始涨潮。','He starts to cry. The meadow develops a tide.'],'r+1']],
  mid:['船长拍桌：“我的老对头们在前面的路上！替我打倒几个，别说是我让你们去的。说吧，其实说也行。”','The captain slaps the table. “Old enemies on the road ahead! Knock a few down for me. Don’t say I sent you. Well, say it if you like.”'],
  end:['船长脱下帽子。“第十颗星是我撞沉的。不是首领。他替我背了九百年的黑锅，我一直没敢说。”','The captain takes off his hat. “I’m the one who rammed the tenth star. Not him. He’s carried the blame nine hundred years, and I never had the nerve to say.”']},
 child:{n:['小问号','Question Mark'],q:['一直提问的孩子','A child who won’t stop asking'],a:'child',c:'kid',quest:'meld',gift:'f+3',clue:1,
  x:['一个孩子跟上了你们：“为什么天是裂的？为什么你们两个走在一起？为什么一后面是二？”','A child falls into step. “Why is the sky cracked? Why are you two together? Why does two come after one?”'],
  o:[['int',10,['认真回答每一个','Answer every one seriously'],['孩子想了想，说：“你答错了三个，但是我喜欢。”','The child thinks. “Three were wrong. I liked them.”'],'S:int+1',['“为什么你不知道？”','“Why don’t you know?”'],'m-1'],
     ['cha',10,['反过来问孩子','Ask some back'],['孩子愣住，第一次被人问，高兴得转了六圈。','Nobody’s ever asked before. The child spins six times.'],'f+1 r+1',['孩子回答了，答案有四个小时长。','The child answers. It takes four hours.'],'c+1'],
     ['agi',11,['比赛谁先跑到那棵树','Race to that tree'],['孩子每次都刚好领先一步，每次都刚好是六步。','The child always wins by one step, and always in six.'],'S:agi+1',['树先跑了。','The tree runs first.'],'h-5']],
  mid:['小问号掰着手指：“如果两个人想到一样的事，会怎么样？你们做一次给我看。要真的想到一样的。”','Question Mark counts on their fingers. “What happens if two people think the same thing? Show me once. It has to be for real.”'],
  end:['小问号站定，影子是方的，有六个面。“原来是这样啊。我就是骰神弄丢的那颗。谢谢你们，我想好要掷几了。”','Question Mark stands still. The shadow is square, with six faces. “So that’s how it works. I’m the die the god lost. Thank you. I know what I want to land on now.”']},
 monk:{n:['嘘修士','Brother Shh'],q:['只写字不说话的修士','A monk who only writes'],a:'monk',c:'sage',quest:'noharm',gift:'I:bell',clue:1,
  x:['灰袍修士在沙地上写字：“请小声。它刚睡着。”他指了指天空。','A grey-robed monk writes in the sand: “Quietly, please. It’s only just dropped off.” He points to the sky.'],
  o:[['per',10,['也用写的','Write back'],['你们用沙地聊了一个下午，他的字越写越开心。','You talk in sand all afternoon. His handwriting grows happier.'],'r+1 w+1 @silent+1',['{me}写错一个字，意思变得很冒犯。','{me} misspells a word, rather offensively.'],'m-1'],
     ['agi',11,['模仿他走路不出声','Copy his silent walk'],['{me}学会了，连自己的脚步都没听见。','{me} gets it, and can’t hear their own feet.'],'S:agi+1',['一脚踩在枯枝上。全世界都看过来了。','A dry twig. The whole world looks over.'],'c+1'],
     ['cha',12,['大声问他为什么不说话','Ask loudly why he won’t speak'],['他写：“因为我说过最后一句话了，对一个学生。”','He writes: “I’ve already said my last words. To a student.”'],'N',['天空翻了个身。','The sky turns over in its sleep.'],'2h-6']],
  mid:['修士写道：“请替我证明一件事：有些战斗，两个人都可以不倒下。”','He writes: “Prove something for me. That there are fights where neither of you falls.”'],
  end:['修士看着你们，九百年来第一次开口，声音像旧门：“首领是我的学生。我教他沉默，忘了教他求助。”','He looks at you and, for the first time in nine hundred years, speaks, in a voice like an old door. “The villain was my student. I taught him silence. I forgot to teach him to ask for help.”']},
 rival:{n:['冒险者排行榜第一','The Top-Ranked Adventurer'],q:['一位过分闪亮的冒险者','An unreasonably shiny adventurer'],a:'rival',c:'noble',quest:'fame',gift:'L',clue:1,
  x:['一个浑身发亮的冒险者站在石头上摆姿势。“哦，竞争对手。你们排第几？没关系，我不介意。”','A gleaming adventurer poses on a rock. “Ah, competition. What’s your rank? Never mind, I don’t judge.”'],
  o:[['cha',11,['比他更会摆姿势','Out-pose them'],['路人给{me}鼓掌。对方悄悄记下了那个角度。','Passers-by applaud {me}. The rival takes notes on the angle.'],'m+4',['抽筋了。','Cramp.'],'h-4 m-1'],
     ['str',12,['切磋一下','Suggest a friendly bout'],['三个回合，对方笑了：“终于有意思了。”','Three rounds in, they grin. “Finally. Someone interesting.”'],'S:str+1 m+2',['对方赢了，还帮{me}拍了拍灰。这更气人。','They win, and dust {me} off. Which is worse.'],'h-10'],
     ['per',11,['看出他的盔甲是借的','Notice the armour is rented'],['对方脸红了。“……请你们吃饭，别说出去。”','They go red. “…Dinner’s on me. Don’t tell anyone.”'],'2h+12 r+1',['{me}说出来了，声音有点大。','{me} says it, slightly too loudly.'],'m-2']],
  mid:['“敢不敢比一比？”对方弹了弹头发，“等你们的名声够响，再来找我。我会假装没在等。”','“Care to make it a contest?” They flick their hair. “Come find me when you’re properly famous. I’ll pretend I wasn’t waiting.”'],
  end:['他把头盔摘下来，露出一张很累的脸。“我第一，是因为前面的人都去找首领了，没回来。你们别去。如果非去不可，带上这个。”','The helmet comes off. The face is very tired. “I’m first because everyone ahead of me went after the villain and didn’t come back. Don’t go. If you must, take this.”']}};
C.quests = {
 gear:{n:['给阿九看看好装备','Show Nine some proper gear'],d:['两人合计穿戴至少 3 件精良以上的装备','Wear at least 3 Fine or better pieces between you']},
 kill:{n:['替船长教训旧仇家','Settle the captain’s scores'],d:['接下委托后再打倒 3 个敌人','Defeat 3 more foes after taking this on'],count:3},
 meld:{n:['想到一样的事','Think the same thing'],d:['在同一个场景里做出相同的选择','Make the same choice in the same scene']},
 noharm:{n:['谁也不倒下','Nobody falls'],d:['接下委托后打赢一场战斗，两人都没倒下','Win a fight after this with both of you standing']},
 fame:{n:['让对手不得不看见你们','Become impossible to ignore'],d:['两人的名声合计达到 22','Reach 22 fame between you']}};

/* great choices at the end of an act. Votes; a tie is settled by dice. [option, result, fx, law, tag] */
C.forks = [
{id:'shard',t:['第一颗星骸','The First Star-Shard'],x:['守星者倒下，星骸在你们手里跳动，像一颗小心脏。四面八方都有人赶来：王庭的骑士、野火的信使，还有虚空里伸出的一只很有礼貌的手。','The warden falls, and the star-shard beats in your hands like a small heart. Riders are coming from the Crown, runners from Wildfire, and out of the dark, one very polite hand.'],
 o:[[['交给铁冠王庭，换来秩序','Give it to the Iron Crown, for order'],['城门为你们打开，街上安静了。太安静了。','The gates open for you. The streets go quiet. Very quiet.'],'2g+30 @crown+2 @wild-1','gold','crown'],
    [['交给野火，让它烧起来','Give it to Wildfire, and let it burn'],['当晚，九座城同时点起了灯。有人在屋顶上唱你们的名字。','That night nine cities light their lamps at once. Someone on a roof is singing your names.'],'2m+4 @wild+2 @crown-1','crit','wild'],
    [['自己留着，两人各一半','Keep it, half each'],['碎片分开时叹了口气，然后在你们胸口安顿下来。','It sighs as it splits, and settles behind your ribs.'],'2I:shard','surge','self'],
    [['和那只手握一握','Shake the polite hand'],['手很冷，很有诚意。它拿走了星骸，留下了一句真话。','It’s cold, and sincere. It takes the shard and leaves one true thing.'],'Q Q @silent+1','fog','void']]},
{id:'city',t:['燃烧的首都','The Burning Capital'],x:['首领的先锋军到了。火从三个方向烧进首都：粮仓、图书馆、下城区。你们只来得及去一处。钟声在数数。','The villain’s vanguard has come. Fire enters the capital from three sides: the granary, the library, the lower town. You can reach only one. The bells are counting.'],
 o:[[['救下城区的人','Save the people of the lower town'],['你们一趟一趟地背人出来，直到分不清谁在背谁。城里人记住了你们的脸。','You carry people out, trip after trip, until it isn’t clear who is carrying whom. The city learns your faces.'],'2m+6 2h-8 @wild+1 !city','mend','people'],
    [['救图书馆','Save the library'],['九百年的字被抢了出来。其中一页，正写着你们要找的答案。','Nine hundred years of words are dragged clear. One page holds the answer you were looking for.'],'Q N @stars+2','poles','books'],
    [['救粮仓','Save the granary'],['没有人为粮仓写歌。但那个冬天，没有人饿死。','Nobody writes songs about a granary. But nobody starves that winter.'],'2p+2 2g+20 @sails+1 !city','kind','grain'],
    [['谁也不救，直取先锋将军','Save none, and go for the general'],['将军倒下时，火已经烧完了。你们赢了，站在很大的一片安静里。','The general falls as the fires burn out. You’ve won, and stand in a very large silence.'],'2L 2c+1','glass','blade']]},
{id:'quiet',t:['静默的提议','The Offer of Silence'],x:['静默教团的大主教走出队列，递来一把剪刀：“剪断命运线，世界就不再掷骰。没有奇迹，也没有意外。所有人都会安全，也只会安全。”','The Silent Order’s archbishop steps forward with a pair of scissors. “Cut the thread of fate and the world stops rolling. No miracles, no accidents. Everyone will be safe, and only safe.”'],
 o:[[['剪断','Cut it'],['咔嚓。鸟停在半空想了想，决定按时回家。世界变得很稳。','Snip. A bird pauses in the air, thinks, and decides to be home on time. The world grows steady.'],'2w+3 @silent+3','kind','cut'],
    [['把剪刀掰断','Snap the scissors'],['大主教看着碎片，九百年来第一次笑出了声，然后吓了自己一跳。','The archbishop stares at the pieces and laughs out loud for the first time in centuries, startling himself.'],'2f+2 @silent-2 @wild+1','chaos','snap'],
    [['剪掉一半','Cut half of it'],['从此好事照常发生，坏事要先预约。','From now on good things happen as usual, and bad ones need an appointment.'],'2f+1 2w+1','mend','half'],
    [['给线打一个结，系住两个人','Tie it round the two of you'],['线变成了红色。你们同时感到了对方的心跳。','The thread turns red. You both feel the other’s heartbeat.'],'r+4 2T:hero','link','knot']]},
{id:'sea',t:['沉没的第十国','The Drowned Tenth Realm'],x:['退潮了，退得比任何人记得的都远。海底露出一座完整的城，灯还亮着。史书说只有九个国度。千帆同盟的船已经在抛锚。','The tide goes out further than anyone remembers. On the sea bed stands a whole city, lamps still lit. The histories say there are only nine realms. The Thousand Sails are already dropping anchor.'],
 o:[[['把它升上来','Raise it'],['第十国的人揉着眼睛走上岸，第一句话是：“现在几点？”','The people of the tenth realm walk ashore rubbing their eyes. The first thing they say is, “What time is it?”'],'2m+5 N @stars+1 !city','echo','raise'],
    [['让它继续睡','Let it sleep'],['你们轻轻关上了城门。海水回来时，绕开了门缝。','You close the gates softly. When the sea returns, it goes around the gap.'],'2w+2 r+2 @silent+1','yawn','sleep'],
    [['让千帆同盟来谈价','Let the Thousand Sails name a price'],['合同有四百页。第三百九十九页很可疑，但钱是真的。','The contract runs to four hundred pages. Page 399 is suspicious, but the money is real.'],'2g+55 @sails+2 2m-2','gold','sold'],
    [['独自进城，敲敲那扇亮灯的门','Go in and knock at the lit door'],['开门的人长得很像首领，只是老一些，温和一些。“你们来晚了，但总算来了。”','Whoever opens looks a lot like the villain, only older and kinder. “You’re late. But you came.”'],'Q Q l','fog','door']]}];
C.forkEnd = { // a line in the last chapter
 crown:['铁冠王庭把那天定为节日，每家每户都要准时开心。','The Iron Crown made it a holiday. Every household is happy on schedule.'],
 wild:['野火终于烧完了。灰里长出的第一样东西是一家茶馆。','Wildfire finally burned out. The first thing to grow in the ash was a tea house.'],
 self:['有时夜里，你们胸口的半颗星会同时亮一下，像在打招呼。','Some nights the two half-stars in your chests light up together, like a wave.'],
 void:['那只有礼貌的手每年寄来一张明信片，上面什么也没有。','The polite hand sends a postcard every year. There’s nothing on it.'],
 people:['下城区新生的孩子，有一半叫你们的名字，另一半叫“另一个”。','Half the children in the lower town are named after one of you. The other half are named “the other one.”'],
 books:['图书馆重建了。逾期罚款也恢复了。','The library was rebuilt. So were the late fees.'],
 grain:['每年第一锅粥，要先盛两碗放在窗台上。没人记得为什么。','Each year the first two bowls of porridge go on the windowsill. Nobody remembers why.'],
 blade:['首都的地图上有一块空白，绘图师总会在那里停一停笔。','There’s a blank on the map of the capital, where the mapmaker’s pen always pauses.'],
 cut:['世界再没有出过意外。偶尔有人坐在窗边，觉得少了什么。','There were no more accidents. Now and then someone sits by a window and feels something is missing.'],
 snap:['世界仍然乱七八糟，每个人都抱怨，没有人想换。','The world stayed a mess. Everyone complains, and nobody would trade it.'],
 half:['坏事开始认真排队，有时等得太久，就算了。','Bad things queue politely now. Sometimes the wait is too long and they give up.'],
 knot:['你们再也没能玩好捉迷藏，因为总能感觉到对方在哪。','You two were never any good at hide and seek again. You always know where the other one is.'],
 raise:['世界有了第十个国度，地图全部重印，拾星会很兴奋。','The world has a tenth realm. All the maps had to be reprinted. The Gleaners were thrilled.'],
 sleep:['渔夫说，退潮时能听见海底有人打呼噜，很安详。','Fishermen say you can hear snoring at low tide. It sounds peaceful.'],
 sold:['第十国现在是个度假村。第三百九十九页的后果，下个月到期。','The tenth realm is a resort now. Page 399 falls due next month.'],
 door:['那扇亮灯的门再没关上过，谁都可以进去坐坐。','The lit door never closed again. Anyone can go in and sit down.']};

/* doing it your own way: words -> stat */
C.keys = {
 str:/打|砍|揍|踢|推|撞|搬|举|扔|拆|砸|拔|抓住|摔|拳|力|fight|hit|punch|kick|smash|push|lift|throw|break|grab|wrestle|force|pull|carry/i,
 agi:/跑|跳|躲|偷|溜|爬|逃|翻|闪|藏|潜|舞|滚|run|jump|dodge|steal|sneak|climb|escape|hide|dance|roll|flip|slip|race/i,
 cha:/说|唱|骗|夸|哄|求|谈|笑|亲|抱|邀|道歉|表白|装|演|请|劝|sing|talk|lie|charm|flatter|beg|joke|kiss|hug|invite|apolog|pretend|act|ask|persuade|tell|bribe/i,
 int:/想|算|读|研究|造|修|计划|设|写|发明|解|魔法|咒|炼|think|study|read|build|fix|plan|write|invent|solve|spell|magic|craft|calculate|trick/i,
 per:/看|听|闻|找|观察|等|跟踪|感受|祈祷|闭眼|检查|look|listen|smell|search|watch|wait|track|feel|pray|examine|inspect|notice/i};
C.own = {
 ask:['自己编一个办法','Do it your own way'],
 lead:['{me}的办法是：“{q}”。','{me} has a different idea: “{q}.”'],
 ok:[['所有人都停下来看。居然成了，而且成得很漂亮。','Everyone stops to look. It works, and it looks good doing it.'],
  ['世界想了想，决定允许这件事发生。','The world thinks it over and decides to allow it.'],
  ['主持人翻了翻规则书，没找到禁止的条款。','The host checks the rulebook and finds nothing against it.'],
  ['这个办法不该有用。它有用。','That shouldn’t have worked. It did.'],
  ['在场的一位老人摘下帽子：“上一次有人这么干，还是我爷爷。”','An old man takes off his hat. “Last person to try that was my grandfather.”'],
  ['效果好得有点过分，旁边的一棵树也跟着受益了。','It works slightly too well. A nearby tree also benefits.']],
 no:[['想法很好，物理不同意。','Lovely idea. Physics objects.'],
  ['差一点。差的那一点，刚好砸在{me}头上。','So close. The missing inch lands on {me}’s head.'],
  ['围观的人假装在看风景。','The onlookers pretend to admire the view.'],
  ['成功了，不过是在隔壁那个世界。','It succeeds, in the world next door.'],
  ['事情朝一个谁也没想到的方向发展了，包括{me}。','Events go somewhere nobody expected, {me} included.'],
  ['主持人把脸埋进了手里。','The host puts their face in their hands.']]};

/* working against your friend (versus and shady tables) */
C.sab = [
 {t:['悄悄把{ally}的鞋带系在一起','Quietly tie {ally}’s bootlaces together'],s:'agi',dc:12,ok:['{ally}用脸探了探路。{me}在看云。','{ally} explores the road face first. {me} studies the clouds.'],f:'~h-9 m+1',no:['{me}系的是自己的。','{me} has tied their own.'],n:'h-9'},
 {t:['跟旁人说{ally}的坏话','Spread a rumour about {ally}'],s:'cha',dc:12,ok:['传闻长了腿，还长了翅膀。','The rumour grows legs, then wings.'],f:'~m-4 m+2',no:['听众是{ally}的表亲。','The listener is {ally}’s cousin.'],n:'m-4'},
 {t:['顺走{ally}的一点金币','Relieve {ally} of some coins'],s:'agi',dc:13,ok:['{ally}的钱袋轻了，心情没变，因为还没发现。','{ally}’s purse is lighter. The mood isn’t, yet.'],f:'~g-18 g+18',no:['{ally}的钱袋里有捕鼠夹。','{ally} keeps a mousetrap in there.'],n:'h-7 g-8'},
 {t:['在{ally}的水壶里加点东西','Add something to {ally}’s flask'],s:'int',dc:12,ok:['{ally}喝了一口，然后“呱”了一声。','{ally} takes a sip and says, “Ribbit.”'],f:'~T:frog m+1',no:['两个水壶长得一样。','The flasks look identical.'],n:'T:frog'}];

/* think-alike */
C.melds = [
 {x:['一位蒙眼的神伸出双手：“两个人，同时，说出我最想要的东西。说得一样，我就实现它。”','A blindfolded god holds out both hands. “Together, name what I want most. Agree, and I’ll grant it.”'],o:[['一次好眠','A good night’s sleep'],['有人记得自己的生日','Someone to remember my birthday'],['热汤','Hot soup'],['一个对手','A worthy opponent']]},
 {x:['四扇门。门后有人在笑，也有人在煮东西。只有两个人选同一扇，门才会开。','Four doors. Behind them someone is laughing, and someone is cooking. A door opens only if you both choose it.'],o:[['红色的门','The red door'],['最小的门','The smallest door'],['画上去的门','The painted-on door'],['已经开着的门','The door that’s already open']]},
 {x:['冥河的渡船夫问：“如果只能带一样东西过河？”他要两个人答得一样。','The ferryman asks: “If you could take one thing across?” He wants the same answer from both of you.'],o:[['一盏灯','A lamp'],['一首歌','A song'],['对方','Each other'],['零钱','Small change']]},
 {x:['一只猫头鹰拿着小本子：“灵魂伴侣资格考试，只有一题：晚饭吃什么？”','An owl with a clipboard: “Kindred spirits exam. One question. What’s for dinner?”'],o:[['火锅','Hot pot'],['面','Noodles'],['随便','“Anything”'],['昨天剩的','Yesterday’s leftovers']]},
 {x:['风暴里，两根缆绳都快断了。没时间商量，喊出同一个方向！','In the storm both ropes are fraying. No time to talk. Shout the same direction!'],o:[['左','Left'],['右','Right'],['往下','Down'],['闭眼','Eyes shut']]},
 {x:['石碑上刻着：“写下世界上最可怕的动物。两份答案一致者，得见真相。”','A stone reads: “Name the most frightening animal alive. If both answers agree, the truth is shown.”'],o:[['鹅','Goose'],['人','People'],['深海里那个','The one in the deep sea'],['清晨的公鸡','A rooster at dawn']]}];
C.contests = [ // rock-paper-scissors in costume
 {x:['路中央只有一把椅子。规则写在椅背上：两个人，一把椅子，一场比试。','One chair in the middle of the road. The rules are on the back: two people, one chair, one contest.'],o:[['猛冲','Rush it'],['设套','Set a trap'],['装作不在乎','Act like you don’t care']]},
 {x:['一只铜喇叭宣布：“友谊赛！输的人也有奖，只是比较小。”','A brass horn announces: “A friendly match! The loser gets a prize too. A smaller one.”'],o:[['强攻','Strike hard'],['智取','Outwit'],['虚张声势','Bluff']]}];
C.chest = {t:['双锁宝箱','The Chest With Two Locks'],x:['箱子有两把锁，两把钥匙，一条规则：“都选平分，各得一份大的。一人独吞，独吞者全得。两人都想独吞，箱子得。”','A chest with two locks, two keys and one rule: “Both share, and each gets plenty. One grabs, and the grabber takes all. Both grab, and I keep it.”'],
 o:[['平分','Share'],['独吞','Grab it all']]};
C.missions = [
 {id:'gold',n:['离开时口袋里要有 90 枚金币','Finish with 90 gold in your pocket']},{id:'ones',n:['掷出的 1 不少于对方','Roll at least as many 1s as the other']},
 {id:'hoard',n:['结束时还留着 2 瓶药','Finish with 2 potions unused']},{id:'kills',n:['打倒的敌人比对方多','Defeat more foes than the other']},
 {id:'fame',n:['名声比对方高','Be more famous than the other']},{id:'weird',n:['身上至少带过 4 种奇怪状态','Suffer at least 4 odd conditions']},
 {id:'own',n:['至少 2 次用自己编的办法','Do it your own way at least twice']},{id:'clean',n:['一次也没有倒下','Never once be felled']}];
C.titles = [
 {id:'ones',n:['骰神的出气筒','The Dice God’s Punchbag'],d:['掷出 1 最多','Most natural 1s']},{id:'twenties',n:['被星星偏爱的人','Loved by the Stars'],d:['掷出 20 最多','Most natural 20s']},
 {id:'dmg',n:['行走的灾难','Walking Disaster'],d:['伤害最高','Most damage']},{id:'heal',n:['靠得住的人','The Reliable One'],d:['治疗和护盾最多','Most healing and shielding']},
 {id:'downs',n:['地板鉴赏家','Connoisseur of Floors'],d:['倒下最多','Felled most often']},{id:'own',n:['规则书的敌人','Enemy of the Rulebook'],d:['自创办法最多','Most ideas of their own']},
 {id:'conds',n:['怪事收藏家','Collector of Oddities'],d:['经历的怪状态最多','Most odd conditions']},{id:'gold',n:['钱袋很重的人','Heavy of Purse'],d:['剩下的金币最多','Most gold left']}];
