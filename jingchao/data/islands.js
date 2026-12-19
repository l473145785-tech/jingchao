/* 七座镜岛 + 七条出身线（数据）
 * boss 的机制 id：lightdark 明暗 / beat 八拍 / mirror 镜像 / stage 幕间 / anchor 压舱锚 / name 名字 / guardian 守衡人
 */
window.GameData = window.GameData || {};

GameData.origins = [
  {
    id: 'home', name: '本岛 · 钉镜班', glyph: '钉', islandId: null, unlocked: true,
    homeIsland: null, startStage: 'child',
    tagline: '三号班，正经编制，管饭。',
    desc: '本岛码头边长大，钟伯一手带进钉镜局。你见过灯楼外的海，也背过整本《钉镜人守则》。',
    intro: '你是本岛的孩子。七十年没下过雨的小港，钟伯把你领进钉镜局，发了钉匣、发了守则。别的岛的人怎么活，你还没真正见过。',
    perk: '钉镜局腰牌：所有委托的镜贝奖励 +20%。',
    attrs: { brave: 7, body: 6, dex: 6, charm: 5, intel: 6, family: 4, stamina: 5 }
  },
  {
    id: 'yongzhou', name: '永昼岛 · 夜市收摊的', glyph: '昼', islandId: 'yongzhou', companionId: 'zhou',
    homeIsland: 'yongzhou', startStage: 'teen', unlocked: false,
    tagline: '灯亮着的时候，就还能再吃一碗。',
    desc: '你在不夜岛的夜市里长大，凌晨四点的虾饺和灯油味就是你的童年。隔壁摊的阿昼比你大两岁。',
    intro: '你是永昼岛夜市里长大的孩子。凌晨四点收摊，天亮从来没真正来过。你知道哪家虾饺的馅是隔夜的，也知道赌档哪张桌最肥。',
    perk: '本地人：永昼岛委托镜贝 +25%、集市 -15%；对本地人能说「本地话」。',
    attrs: { brave: 5, body: 5, dex: 6, charm: 8, intel: 5, family: 6, stamina: 4 }
  },
  {
    id: 'huiyin', name: '回音岛 · 第 4002 次', glyph: '铃', islandId: 'huiyin', companionId: 'ling',
    homeIsland: 'huiyin', startStage: 'teen', unlocked: false,
    tagline: '别人年年过生日，你年年过别人的生日。',
    desc: '你在回音岛长大，生日歌听得能背。全岛只有阿铃记得今天是第几次——你们俩是唯一会对视一眼的人。',
    intro: '你是回音岛长大的孩子。你听过四千遍同一首生日歌，也见过阿铃在所有人笑的时候偷偷写字。这岛哪里不对劲，你从小就觉得。',
    perk: '本地人：回音岛委托镜贝 +25%、集市 -15%；对本地人能说「本地话」。',
    attrs: { brave: 4, body: 5, dex: 6, charm: 7, intel: 8, family: 5, stamina: 4 }
  },
  {
    id: 'daoxuan', name: '倒悬岛 · 正着走', glyph: '直', islandId: 'daoxuan', companionId: 'zhi',
    homeIsland: 'daoxuan', startStage: 'teen', unlocked: false,
    tagline: '你说的话，这里的人要倒过来听。',
    desc: '你在倒悬岛长大，学会的第一件事是分清正反话。阿直是唯一跟你一样“反着”的孩子——你们一起被围观长大。',
    intro: '你是倒悬岛长大的孩子，从小被人倒着说话。你习惯正着看一件倒着放的事——比如岛心那块碑，你早就想反过来读。',
    perk: '本地人：倒悬岛委托镜贝 +25%、集市 -15%；对本地人能说「本地话」。',
    attrs: { brave: 5, body: 6, dex: 9, charm: 4, intel: 6, family: 4, stamina: 5 }
  },
  {
    id: 'zhiyue', name: '纸月岛 · 后台的提词人', glyph: '纸', islandId: 'zhiyue', companionId: 'paper',
    homeIsland: 'zhiyue', startStage: 'teen', unlocked: false,
    tagline: '台上在演幸福，你在幕布后面递词。',
    desc: '你在纸月岛的戏班后台长大，负责提词、递道具、把纸月亮举起来。阿纸是你最好的搭档，你们合计过把剧本改了。',
    intro: '你是纸月岛戏班后台长大的孩子，替主角递了十几年的词。你太清楚哪一句亮、哪一句是假的——以及班主箱底压着的戏单。',
    perk: '本地人：纸月岛委托镜贝 +25%、集市 -15%；对本地人能说「本地话」。',
    attrs: { brave: 4, body: 5, dex: 6, charm: 8, intel: 8, family: 4, stamina: 4 }
  },
  {
    id: 'tingfeng', name: '停风港 · 木屑堆里的', glyph: '帆', islandId: 'tingfeng', companionId: 'fan',
    homeIsland: 'tingfeng', startStage: 'teen', unlocked: false,
    tagline: '港里没有风，可你总听见船在响。',
    desc: '你在停风港的船坞长大，跟小帆一起刨了十几年的木头。你们俩造的船，从来没下过水。',
    intro: '你是停风港船坞里长大的孩子，手上有十年的木刺。你听着一个没有风的港长大，最清楚那头鲸每七年会在水底翻一次身。',
    perk: '本地人：停风港委托镜贝 +25%、集市 -15%；对本地人能说「本地话」。',
    attrs: { brave: 7, body: 8, dex: 6, charm: 5, intel: 5, family: 4, stamina: 4 }
  },
  {
    id: 'yiwang', name: '遗忘岛 · 账本里长大的', glyph: '念', islandId: 'yiwang', companionId: 'nian',
    homeIsland: 'yiwang', startStage: 'teen', unlocked: false,
    tagline: '你记得所有人的名字，除了自己的。',
    desc: '你在遗忘岛的当铺里长大，替人抄账、认字、念名字。阿念和你守着同一本账本，谁也不肯先忘。',
    intro: '你是遗忘岛当铺账本里长大的孩子，替人记了十几年的名字。当铺最深处那一格，你早就注意到——它二十年没动过了。',
    perk: '本地人：遗忘岛委托镜贝 +25%、集市 -15%；对本地人能说「本地话」。',
    attrs: { brave: 4, body: 5, dex: 5, charm: 5, intel: 10, family: 6, stamina: 4 }
  }
];

GameData.originMap = {};
GameData.origins.forEach(function (o) { GameData.originMap[o.id] = o; });

GameData.islands = [
  // ------------------------------------------------------------------ 1
  {
    id: 'yongzhou', order: 1, name: '永昼岛', alias: '不夜岛', glyph: '灯',
    accent: '#4f8ff0', themeLine: '靠不停的热闹，盖住安静',
    mapY: 11,
    intro: '灯从海面一直亮到山坡上。夜市的油烟、赌档的吆喝、二十四小时的早茶——这座岛没有人睡觉。「灯一关，大家就会听见海还在。」',
    entryEvent: {
      title: '第一碗虾饺',
      text: '你还没站稳，一个围着围裙的少年就把三笼虾饺塞到你手里：「新来的？先吃！不收钱——吃了就得帮我收摊。」他叫阿昼，看火的，兼职在赌档发牌。',
      choices: [
        { text: '坐下，把三笼全吃了', fx: { stamina: 1, aff: { zhou: 10 } }, result: '你吃完抬起头，阿昼正撑着下巴看你吃，笑得眼睛都没了：「行，够意思。灯楼的钥匙我借你。」' },
        { text: '先问清灯楼怎么走', fx: { intel: 1, coins: 4 }, result: '阿昼一边收碗一边给你画图：「灯总闸在灯楼顶上。你要是能让这破灯灭一晚——我请你吃一年虾饺。」' }
      ]
    },
    boss: {
      name: '守灯姥', title: '永昼岛的潮像', hp: 66, atk: 11,
      mechId: 'lightdark', mechName: '明暗',
      mechHint: '灯灭时，你的伤害减半。场黑时可用「点灯」把灯点回来。',
      attacks: ['灯芯抽打', '滚油泼来', '灯罩当头砸下'],
      darkMove: '守灯姥一口气吹灭了场上的灯'
    },
    module: { baseId: 'changming', quality: 2 },
    truth: { id: 't_yz', name: '灯的背面', text: '灯不是为活人点的，是怕黑的人太多了。钉下去的那一刻，全岛六十年第一次听见了海。' },
    companionId: 'zhou',
    nailText: '你握住钉匣，把它按进灯楼的地板里。\n灯一盏一盏地灭下去，声音被吸进潮里。',
    afterText: '阿昼站在熄了的摊子前，不知道把手往哪儿放。\n过了很久他说：「挺好。明天能睡个整觉了。」'
  },
  // ------------------------------------------------------------------ 2
  {
    id: 'huiyin', order: 2, name: '回音岛', alias: '生日岛', glyph: '铃',
    accent: '#5b7fe6', themeLine: '永远重复最好的一天',
    mapY: 23,
    intro: '岛上今天在庆生。明天也是。彩带刚扫完，又挂了上去；蛋糕刚切完，又端上一模一样的一块。所有人都很快乐，快乐得很准时。',
    entryEvent: {
      title: '第 4002 块蛋糕',
      text: '一个抱着记录本的女孩穿过人群，把一块蛋糕塞给你：「祝你生日快乐——虽然不是你生日。这是第 4002 块了，快许愿，走个流程。」她叫阿铃。',
      choices: [
        { text: '闭上眼睛，认真许个愿', fx: { charm: 1, aff: { ling: 10 } }, result: '你许完愿，阿铃盯着你看了两秒：「你是第一个许愿许这么久的人。」' },
        { text: '先问她：你记了多少次？', fx: { intel: 1, mem: '第 4002 次的生日' }, result: '阿铃翻开记录本，密密麻麻全是同一行字，只有日期那一栏在往上走。「我记着呢，」她说，「总不能所有人都忘了。」' }
      ]
    },
    boss: {
      name: '回响', title: '回音岛的潮像', hp: 88, atk: 12,
      mechId: 'beat', mechName: '八拍',
      mechHint: '它按固定八拍出招。第八拍出手攻击可「破拍」：打断它、伤害 +50%。',
      attacks: ['旧调重弹', '钟摆横扫', '生日歌高音'],
      breakMove: '回响的第八拍走完一整轮，钟楼跟着颤了一下'
    },
    module: { baseId: 'huixiang', quality: 2 },
    truth: { id: 't_hy', name: '不肯过去的昨天', text: '岛民反复过那一天，是因为那一天之后的第二天……他们没准备过。' },
    companionId: 'ling',
    nailText: '你把钉按进钟楼的地基。\n钟停在一首唱到一半的歌上。',
    afterText: '有人回过神来，望着天色问了一句：「明天……要做什么？」\n没有人回答。有人当场哭了。'
  },
  // ------------------------------------------------------------------ 3
  {
    id: 'daoxuan', order: 3, name: '倒悬岛', alias: '反话岛', glyph: '直',
    accent: '#3fa2d6', themeLine: '什么都反着来，就不会受伤',
    mapY: 35,
    intro: '屋顶在下，街道在上，人们倒立着走。这里的人说话要反着听：「哭要笑，饿先睡。」只有一个男孩——脚朝下踩路、正着走路，被全岛当怪人看。',
    entryEvent: {
      title: '你“不好”吗',
      text: '你刚踩上倒悬的街，一群人就围上来，笑嘻嘻地问：「新来的，你今天不好吧？」人群外圈站着一个正着走路的男孩，低着头看鞋尖。',
      choices: [
        { text: '学着反话答：「我今天糟透了」', fx: { dex: 1, aff: { zhi: 10 } }, result: '人群哄笑：「懂规矩！」阿直抬起头，第一次正眼看你，小声说：「……你也是正着站的。」' },
        { text: '走过去，站到阿直旁边', fx: { brave: 1, aff: { zhi: 8 } }, result: '你学着阿直的样子正着站好。围观的人散了，阿直闷闷地说：「你站歪了。往这边一点。」' }
      ]
    },
    boss: {
      name: '倒影三友', title: '倒悬岛的潮像', hp: 108, atk: 13,
      mechId: 'mirror', mechName: '镜像',
      mechHint: '它用你的钉匣打你。镜像亮着时你的伤害 -30%；可用「换位」打碎镜像。',
      attacks: ['照你的样子落锤', '照你的样子甩钩', '照你的样子碎镜'],
      copyLead: '三面倒影同时摆出你的架势'
    },
    module: { baseId: 'fanjing', quality: 2 },
    truth: { id: 't_dx', name: '反着走的代价', text: '岛民把一切反过来，是因为正着看太重了。钉住之后，他们第一次分不清哪边才是正面。' },
    companionId: 'zhi',
    nailText: '你把钉按进倒悬的街心。\n三面倒影碎成水。',
    afterText: '阿直站在街口，第一次没有被人围观。\n可有人在他背后嘀咕：「他们钉完上一座，我们这儿的潮就涨了。」'
  },
  // ------------------------------------------------------------------ 4
  {
    id: 'zhiyue', order: 4, name: '纸月岛', alias: '戏台岛', glyph: '纸',
    accent: '#6a86f0', themeLine: '演出来的幸福',
    mapY: 47,
    intro: '整座岛是一台戏。人人有角色、有台词、有谢幕的姿势。月亮是纸糊的，每晚准时升起来，亮得不刺眼。谁演得越好，越低着头下台。',
    entryEvent: {
      title: '你演一棵树',
      text: '幕布一掀，一个女人（也可能是个男人）举着纸月亮冲过来：「新来的！缺一笔景，你来演棵树！不用说话，站着就行！」后台有个道具师正偷偷往剧本上写字，抬眼看了你一下。',
      choices: [
        { text: '站好，演一棵树', fx: { stamina: 1, coins: 6, aff: { paper: 10 } }, result: '你一动不动站了整场。谢幕时台下鼓起掌——阿纸凑过来小声说：「你是我见过最像树的人。这句是夸你。」' },
        { text: '抢班主的词儿接一句', fx: { charm: 1, intel: 1, aff: { paper: 6 } }, result: '全场一愣，随即大笑。班主脸都绿了，阿纸在后台笑得直拍桌子，把新写的台词塞进你袖子。' }
      ]
    },
    boss: {
      name: '班主', title: '纸月岛的潮像', hp: 130, atk: 14,
      mechId: 'stage', mechName: '幕间',
      mechHint: '追光每回合会点一幕：攻（攻击）、守（架盾/反照）、特（特殊招）。演对了它顿一下；演错了它的笑很响。',
      attacks: ['追光打来', '幕布缠身', '纸月压顶'],
      stageLead: '班主的追光打在你身上'
    },
    module: { baseId: 'zhiyue', quality: 2 },
    truth: { id: 't_zy', name: '台下的人', text: '台下坐着的都是自己买票进来的。他们不是来看戏的，是来证明自己过得还行。' },
    companionId: 'paper',
    nailText: '你把钉按进戏台的正中央。\n纸月亮从中间裂开，飘下来。',
    afterText: '幕布落下。观众席上的人坐在黑暗里，手还举着——\n第一次，不用鼓掌了。阿纸把剧本合上，又打开，在自己的名字后面添了两个字。'
  },
  // ------------------------------------------------------------------ 5
  {
    id: 'tingfeng', order: 5, name: '停风港', alias: '无风港', glyph: '帆',
    accent: '#2f8fc9', themeLine: '不起风，就不会翻船',
    mapY: 59,
    intro: '港里没有风。船不出海，网晒了又收，收了又晒。水底下卧着一头巨大的「压舱鲸」——只要它不动，就不起风；不起风，就不翻船。码头尽头，一个少年造了二十年一艘没下水的船。',
    entryEvent: {
      title: '帮我翻个面',
      text: '小帆从船肚子底下钻出来，满手木刺：「搭把手，翻个面。这一面刨了三天了。」远处水面下，一道鲸影慢慢地翻了个身。',
      choices: [
        { text: '挽起袖子，帮他翻', fx: { body: 1, aff: { fan: 10 } }, result: '你们俩把船板翻过来，小帆趴在船沿上拍了拍：「滑不滑？等它下水那天，我带你头一趟。」' },
        { text: '先蹲在码头看那道鲸影', fx: { intel: 1, mem: '压舱鲸的影子' }, result: '鲸影每一次呼吸，港里的水面就平一分。你忽然明白：不是这里没有风，是有人替这里把风按住了。' }
      ]
    },
    boss: {
      name: '港主 · 压舱鲸', title: '停风港的潮像', hp: 152, atk: 15,
      mechId: 'anchor', mechName: '压舱锚',
      mechHint: '两条压舱锚没拆之前，它只吃三成伤害。先用「拆锚」把锚拆掉。',
      attacks: ['鲸尾拍击', '潮吸', '锚链横扫'],
      anchorLead: '两条压舱锚在水下绷得笔直'
    },
    module: { baseId: 'feng', quality: 2 },
    truth: { id: 't_tf', name: '风不是敌人', text: '风会翻船。可不起风，船就一辈子停在港里，人一辈子在岸上等。' },
    companionId: 'fan',
    nailText: '你把钉按进码头最深的那块石板。\n压舱鲸沉下去，海面起了第一道皱。',
    afterText: '风回来了。刮了一场没人准备好的雨。\n小帆的船在浪里晃了晃——没翻。他站在船头，喊得嗓子都哑了。'
  },
  // ------------------------------------------------------------------ 6
  {
    id: 'yiwang', order: 6, name: '遗忘岛', alias: '当铺岛', glyph: '名',
    accent: '#5f76e0', themeLine: '拿记性换平安',
    mapY: 71,
    intro: '这里的人客客气气，就是总忘了你的名字。记忆当铺收一切「押下的记性」：押掉一段伤心，换一夜好睡。当铺最深处有一格，押着别人的名字，二十年没人来取。',
    entryEvent: {
      title: '客官贵姓',
      text: '茶摊老板笑眯眯地问：「客官贵姓？」——这是第三次了。旁边当铺门口，一个抱着账本的学徒抬头看了你一眼，轻轻替老板答了三个字：你的名字。',
      choices: [
        { text: '再答一遍，笑着的', fx: { charm: 1, aff: { nian: 10 } }, result: '老板连声道谢，转身又忘了。阿念合上账本：「你别怪他。他押掉的东西，比你看见的多。」' },
        { text: '反问老板：那你贵姓？', fx: { intel: 1, mem: '当铺最深处的那一格' }, result: '老板愣在原地，张了张嘴，回头朝当铺里喊：「阿念——我叫什么来着？」阿念没有答，只是把账本翻到了最深处那一页。' }
      ]
    },
    boss: {
      name: '记名先生', title: '遗忘岛的潮像', hp: 178, atk: 17,
      mechId: 'name', mechName: '名字',
      mechHint: '每隔两拍它会收走你一招的名字。被收走的那招用不了——用「喊回」把名字喊回来。',
      attacks: ['点名', '翻账', '把名字收走'],
      nameLead: '记名先生翻开账本，念了一个名字'
    },
    module: { baseId: 'ming', quality: 2 },
    truth: { id: 't_yw', name: '被押着的名字', text: '当铺最深处那一格押着一个名字：沈望。押了二十年。押他的人，是他自己。' },
    companionId: 'nian',
    nailText: '你把钉按进当铺的门槛里。\n账本自己翻动起来，一页一页往回翻。',
    afterText: '所有被押下的记性一下子放了出来。整条街的人同时想起自己失去了谁，哭成一片。\n阿念把账本合上：「最深处那格，我替你留着门。」'
  },
  // ------------------------------------------------------------------ 7
  {
    id: 'jingxin', order: 7, name: '镜心', alias: '第七岛 · 本岛的倒影', glyph: '守',
    accent: '#2f6fe4', themeLine: '本岛把雨全关在了门外',
    mapY: 84,
    intro: '没有灯、没有声音的「自己家」。空码头、空茶馆、空街道——你认得每一块砖，却不认得这份安静。镜塔底下坐着一个人，攥着一颗总钉，像在等谁。他的钉匣里，一枚模组都没装。',
    entryEvent: {
      title: '镜塔底下',
      text: '空荡荡的自家街口，一个老头坐在镜塔底下，背对着你。潮水在他脚边起起落落，总钉被他攥在手里，攥了二十年。',
      choices: [
        { text: '走过去', fx: { brave: 1, mem: '守衡人的背影' }, result: '你走过去。他没有回头，只说了一句：「鞋底泥蹭干净再进来。这是你自己家。」' },
        { text: '先绕着街走一圈', fx: { intel: 1, mem: '空无一人的自家街' }, result: '你走过自己每天打水上工的码头、吃过饭的店——一个人也没有。你忽然想起来：这些地方，本来都该有人在的。' }
      ]
    },
    boss: {
      name: '守衡人', title: '沈望 · 第七岛的潮像', hp: 250, atk: 18,
      mechId: 'guardian', mechName: '赶人 · 失名 · 撑锚',
      mechHint: '没走通镜桥、没见过真相之前，你打不赢他。走通镜桥（5 波潮影）后——才可能起钉。',
      attacks: ['把你推回船上', '失名潮涌', '镜海倒灌'],
      anchorLead: '镜海从脚底漫上来'
    },
    module: null,
    truth: { id: 't_jx', name: '守衡人', text: '他坐在这里二十年，不是被钉住的。是他自己不肯走。' },
    companionId: null,
    nailText: '你握住钉匣。总钉在你们两个人手里，一个往里按，一个往外拔。',
    afterText: '潮从他身上退了下去。'
  }
];

GameData.islandMap = {};
GameData.islands.forEach(function (i) { GameData.islandMap[i.id] = i; });

