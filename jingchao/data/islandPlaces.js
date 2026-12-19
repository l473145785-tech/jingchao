/* 六座镜岛的「地点场景」数据（每个岛的地方都不一样，各有自己的场景、人物与可做的事）
 * 参考 Quest-n-Click 的点选场景模型：地点(room) 是数据，场景里的可点热点(props) 带类型与状态，
 * 岛图上的地点标记(pins) 直接落在场景里，不再是一排通用选项按钮。
 *
 * 热点类型 spot.type：
 *   npc        与岛上的人对话（ref = npc.companionId 或 npc.id）
 *   commission 接委托（ref = islandLife[岛].commissions[].id，耗 1 潮）
 *   shop       买东西（ref = 'salve' | 'frag' | 护符 id）
 *   gamble     赌一把（热点上带 title/desc/oddLabel/evenLabel 等主题文案）
 *   dungeon    下地洞打野怪（耗 1 潮）
 *   scout      巡岛打探（耗 1 潮，首次必得线索）
 *   special    每个地方独有的一次性小互动（special: { title, desc, text, fx }）
 */
window.GameData = window.GameData || {};

GameData.islandPlaces = {
  /* ============================== 1 永昼岛 ============================== */
  yongzhou: {
    shop: {
      salve: { name: '热汤虾饺', desc: '一碗刚出笼的虾饺，立刻回复 40% 生命（每岛限 2 碗）', text: '热汤顺着喉咙下去，人活过来一半。' },
      frag: { name: '灯下摸彩', desc: '从灯影里的布袋摸一枚随机模组碎片（粗胚或精良，每岛限 1 次）', text: '你把手伸进布袋，摸出一枚碎片：' }
    },
    locations: [
      {
        id: 'tower', name: '长明灯楼', glyph: '灯', sub: '七十年没熄过的那盏灯', ox: 54, oy: 30, art: 'tower',
        desc: '灯楼里永远是暖的。几百盏灯从穹顶一路垂到地面，灯油味厚得像一层雾。总闸在最里头，压着一本没人翻的旧账。',
        spots: [
          { id: 'keeper', type: 'npc', ref: 'yz_lamp', label: '守灯的老仆', glyph: '仆', x: 24, y: 64 },
          { id: 'ledger', type: 'scout', label: '总闸下的旧账', glyph: '查', x: 52, y: 70 },
          { id: 'warm', type: 'special', label: '灯下取暖', glyph: '暖', x: 75, y: 58,
            special: { title: '灯下取暖', desc: '把手贴在灯楼最老的那盏灯罩上。暖意从掌心一直走到脚底。', text: '你在灯下站了一会儿。被海风吹硬的地方，一寸一寸松开了。', fx: { healPct: 0.22 } } }
        ]
      },
      {
        id: 'market', name: '不夜市集', glyph: '市', sub: '凌晨四点还冒着热气的宵夜街', ox: 26, oy: 64, art: 'market',
        desc: '摊子从码头一路摆到灯楼脚下，油锅的响动和叫卖声混在一起。灯亮着，就没人觉得该睡。',
        spots: [
          { id: 'zhou', type: 'npc', ref: 'zhou', label: '阿昼', glyph: '昼', x: 24, y: 62 },
          { id: 'dumpling', type: 'shop', ref: 'salve', label: '虾饺摊', glyph: '饺', x: 49, y: 66 },
          { id: 'lottery', type: 'shop', ref: 'frag', label: '灯下摸彩', glyph: '彩', x: 37, y: 77 },
          { id: 'lanternshop', type: 'shop', ref: 'lamp', label: '灯笼铺', glyph: '灯', x: 75, y: 60 },
          { id: 'yz1', type: 'commission', ref: 'yz1', label: '帮阿昼收摊', glyph: '托', x: 60, y: 78 }
        ]
      },
      {
        id: 'gamble', name: '后巷赌档', glyph: '赌', sub: '灯照不到的第三条巷子', ox: 77, oy: 64, art: 'gamble',
        desc: '一挂红灯笼，一张油腻的方桌，骰盅一响，整条巷子的影子都跟着晃。老板娘坐在桌后，像一尊算盘成的佛。',
        spots: [
          { id: 'dealer', type: 'npc', ref: 'yz_dealer', label: '赌档老板娘', glyph: '庄', x: 24, y: 58 },
          { id: 'table', type: 'gamble', label: '骰子桌', glyph: '骰', x: 52, y: 66, dice: true,
            title: '后巷骰子桌', desc: '老板娘把骰盅往桌上一磕：猜单双，押中双倍返还。今日只开三把。',
            oddLabel: '押单', evenLabel: '押双', oddDesc: '骰子 1 / 3 / 5', evenDesc: '骰子 2 / 4 / 6' },
          { id: 'yz2', type: 'commission', ref: 'yz2', label: '替赌档跑腿', glyph: '托', x: 75, y: 58 },
          { id: 'yz3', type: 'commission', ref: 'yz3', label: '醉在三号桌的人', glyph: '托', x: 78, y: 76 }
        ]
      },
      {
        id: 'canal', name: '灯棚暗渠', glyph: '渠', sub: '灯油流进黑里的地方', ox: 46, oy: 85, art: 'canal',
        desc: '灯棚底下，暗渠的水泛着一层油光。上头每灭一盏灯，这里就多一只扑腾的蛾。',
        spots: [
          { id: 'dive', type: 'dungeon', label: '钻下暗渠', glyph: '洞', x: 50, y: 58,
            enter: '暗渠里黑得看不见脚。你把灯芯咬在嘴里，滑了下去。' }
        ]
      },
      {
        id: 'cliff', name: '听潮崖', glyph: '崖', sub: '岛的尽头，能听见镜海', ox: 86, oy: 28, art: 'cliff',
        desc: '灯楼再往外走，是岛尽头的一段断崖。风从镜海那头吹来，崖下潮声一阵一阵，远处雾里浮着几座看不清的岛。木亭里的老人每天在这儿写信。',
        spots: [
          { id: 'elder', type: 'npc', ref: 'yz_elder_sea', label: '看海的老人', glyph: '崖', x: 28, y: 64 },
          { id: 'listen', type: 'special', label: '崖边听潮', glyph: '听', x: 52, y: 58,
            special: { title: '在崖边听一次潮', desc: '把耳朵贴在崖壁上。石壁很凉，底下有声音一阵一阵地涌上来。', text: '潮声隔着石壁传上来，一下一下，像有人在很深的地方敲一面鼓。你听了一阵，胸口那点闷气不知不觉散了。', fx: { healPct: 0.14, exp: 5 } } },
          { id: 'yz4', type: 'commission', ref: 'yz4', label: '把漂瓶放进海里', glyph: '托', x: 72, y: 64 }
        ]
      },
      {
        id: 'wick', name: '灯芯工坊', glyph: '芯', sub: '一根灯芯要搓三百下', ox: 14, oy: 46, art: 'wick',
        desc: '一间永远飘着灯油味的工坊。梁上挂着一排还没糊纸的灯架，墙上码着各色线轴，长桌上摊着竹篾、皮纸和一碗浆糊。',
        spots: [
          { id: 'wicker', type: 'npc', ref: 'yz_wicker', label: '搓灯芯的匠人', glyph: '芯', x: 26, y: 64 },
          { id: 'roll', type: 'special', label: '学搓一根灯芯', glyph: '搓', x: 54, y: 62,
            special: { title: '跟着匠人搓一根灯芯', desc: '匠人把一撮棉线塞进你手里：“三百下，一下不许少。”', text: '你搓到第二百下时手指已经不听使唤。匠人接过去补完最后一百下，对着灯看了很久，点了点头：“能点一宿。”', fx: { exp: 6, attrs: { dex: 1 } } } }
        ]
      },
      {
        id: 'wreck', name: '搁浅船骸', glyph: '骸', sub: '一条搁了浅、再也下不了水的船', ox: 14, oy: 84, art: 'wreck',
        desc: '黄昏的荒滩上横着一条旧船的骨架，桅杆斜斜地指着天，破帆还挂在上面。船腹里有人点了一盏灯，远远看着像谁没走。',
        spots: [
          { id: 'beachman', type: 'npc', ref: 'yz_wreck', label: '滩上拾荒的人', glyph: '拾', x: 26, y: 64 },
          { id: 'stash', type: 'special', label: '翻找船舱', glyph: '翻', x: 52, y: 60,
            special: { title: '在船骸的舱底翻找', desc: '舱底积着灯油和沙，一只被泡透的木匣半埋在里头。', text: '你撬开木匣，里面躺着一枚被灯油养得发亮的模组碎片，还有半张写着灯油配方的旧纸。', fx: { coins: 4, exp: 4, frag: 1 } } }
        ]
      }
    ]
  },

  /* ============================== 2 回音岛 ============================== */
  huiyin: {
    shop: {
      salve: { name: '生日奶油蛋糕', desc: '一块永远切得一样大的蛋糕，立刻回复 40% 生命（每岛限 2 块）', text: '奶油有点腻，可咽下去之后，胸口那块空的地方被填上了。' },
      frag: { name: '旧物箱', desc: '礼堂旧物箱里摸一枚随机模组碎片（粗胚或精良，每岛限 1 次）', text: '你在旧物箱底翻出一枚碎片：' }
    },
    locations: [
      {
        id: 'clock', name: '八拍钟楼', glyph: '钟', sub: '走到第八拍就重来', ox: 50, oy: 28, art: 'clock',
        desc: '大钟挂在楼顶，钟摆每过八拍就轻轻卡一下，像谁在心里数着数。钟楼后面堆着撕下来的日历。',
        spots: [
          { id: 'ling', type: 'npc', ref: 'ling', label: '阿铃', glyph: '铃', x: 24, y: 64 },
          { id: 'calendar', type: 'scout', label: '钟楼后的旧日历', glyph: '查', x: 81, y: 62 },
          { id: 'rope', type: 'special', label: '钟绳·许个明天', glyph: '愿', x: 52, y: 58,
            special: { title: '在钟下许一个「明天」', desc: '钟绳垂下来，刚好够得着。', text: '你没许愿，只是握着钟绳，低声说了一句：“明天见。”钟摆晃了一下，像听懂了。', fx: { healPct: 0.12, exp: 6 } } },
          { id: 'hy1', type: 'commission', ref: 'hy1', label: '补记录本', glyph: '托', x: 56, y: 80 }
        ]
      },
      {
        id: 'square', name: '生日广场', glyph: '糕', sub: '第 4002 场生日会', ox: 25, oy: 64, art: 'square',
        desc: '彩带一年比一年旧，蛋糕永远是同一个味道。广场中央的长桌摆了四千次，每个人都在笑，像照着同一张相片。',
        spots: [
          { id: 'granny', type: 'npc', ref: 'hy_granny', label: '分蛋糕的阿婆', glyph: '婆', x: 24, y: 62 },
          { id: 'cake', type: 'shop', ref: 'salve', label: '长桌·奶油蛋糕', glyph: '糕', x: 50, y: 66 },
          { id: 'keepsake', type: 'shop', ref: 'echo', label: '纪念品摊', glyph: '摊', x: 76, y: 62 },
          { id: 'hy2', type: 'commission', ref: 'hy2', label: '把蛋糕端上桌', glyph: '托', x: 63, y: 42 }
        ]
      },
      {
        id: 'hall', name: '旧礼堂', glyph: '堂', sub: '四千场生日会办过的地方', ox: 76, oy: 66, art: 'hall',
        desc: '礼堂的椅子磨得发亮，台上立着一支没人用的话筒。角落的留声机还在转，唱的永远是同一句。',
        spots: [
          { id: 'baker', type: 'npc', ref: 'hy_baker', label: '蛋糕师', glyph: '师', x: 24, y: 64 },
          { id: 'vinyl', type: 'special', label: '听一张旧唱片', glyph: '曲', x: 48, y: 56,
            special: { title: '听一张旧唱片', desc: '留声机的针落下去，沙沙声里浮出一首走调的生日歌。', text: '你靠在椅背上听完了整首。奇怪，跑调的地方反而比记忆里好听。', fx: { healPct: 0.16, exp: 4 } } },
          { id: 'oldman', type: 'commission', ref: 'hy3', label: '最后一排的老人', glyph: '托', x: 75, y: 68 },
          { id: 'oldbox', type: 'shop', ref: 'frag', label: '旧物箱', glyph: '箱', x: 60, y: 78 }
        ]
      },
      {
        id: 'stage', name: '旧戏台', glyph: '台', sub: '幕布后面总有人重复同一个尾音', ox: 50, oy: 84, art: 'stage',
        desc: '钟楼后头有一座废戏台，幕布落了灰，风从破洞里穿过，唱的还是昨天那一句。',
        spots: [
          { id: 'enter', type: 'dungeon', label: '掀开幕布', glyph: '洞', x: 50, y: 58,
            enter: '幕布一掀，灰尘扑了满脸。里头有东西在重复同一个尾音。' }
        ]
      },
      {
        id: 'well', name: '回声井', glyph: '井', sub: '对着井口喊一句，它会学你', ox: 13, oy: 46, art: 'well',
        desc: '钟楼后面的一个小花园，暮色里浮着紫粉色的雾。老井上搭着木亭，井绳垂着，井沿挂满一圈写字的纸签，萤火在花树间起落。',
        spots: [
          { id: 'wellman', type: 'npc', ref: 'hy_wellman', label: '守井的盲眼阿公', glyph: '井', x: 28, y: 64 },
          { id: 'shout', type: 'special', label: '对井口喊名字', glyph: '喊', x: 52, y: 60,
            special: { title: '对着井口喊一声自己的名字', desc: '井里很黑，水面一动不动。你深吸一口气，把名字喊了下去。', text: '回声过了很久才回来，却不像你的声音，倒像是很多人一起喊的。你愣了一会儿，忽然觉得没那么孤单了。', fx: { exp: 6, attrs: { intel: 1 } } } }
        ]
      },
      {
        id: 'carousel', name: '旋转木马', glyph: '马', sub: '停了转、还在晃的木马', ox: 88, oy: 38, art: 'carousel',
        desc: '游乐场早荒了，只有这座木马还立在原地。顶棚褪成旧粉，灯泡坏了一半还亮着一半，三匹木马停在半空，音乐盒里卡着半首生日歌。',
        spots: [
          { id: 'woodman', type: 'npc', ref: 'hy_woodman', label: '看守木马的老头', glyph: '马', x: 24, y: 64 },
          { id: 'hy4', type: 'commission', ref: 'hy4', label: '卡住的八音盒', glyph: '托', x: 50, y: 66 },
          { id: 'ride', type: 'special', label: '坐一次不转的木马', glyph: '坐', x: 76, y: 62,
            special: { title: '坐一次不转的木马', desc: '你挑了一匹褪色的白马跨上去。它不会转，但你轻轻一晃，它也就跟着晃了。', text: '木马吱呀吱呀地摇着，你什么也没想，就那样晃了很久。下来的时候，心里像被谁悄悄擦干净了一块。', fx: { healPct: 0.14, exp: 5 } } }
        ]
      },
      {
        id: 'kitchen', name: '蛋糕后厨', glyph: '厨', sub: '糖霜与炉火的味道', ox: 12, oy: 82, art: 'kitchen',
        desc: '生日广场后头的后厨，烤炉烧得通红，铜锅挂了一排。长桌上摆着打发的奶油、鸡蛋和刚脱模的蛋糕坯，空气里全是甜味。',
        spots: [
          { id: 'apprentice', type: 'npc', ref: 'hy_apprentice', label: '蛋糕后厨的学徒', glyph: '徒', x: 28, y: 64 },
          { id: 'cream', type: 'special', label: '偷吃一勺奶油', glyph: '甜', x: 54, y: 62,
            special: { title: '偷吃一勺刚打发的奶油', desc: '学徒朝门外看了一眼，把碗推到你面前。', text: '奶油凉丝丝的，甜得人眯起眼睛。学徒小声说：“别告诉师父。这是今天的，不是前天的。”', fx: { healPct: 0.16, exp: 4 } } }
        ]
      }
    ]
  },

  /* ============================== 3 倒悬岛 ============================== */
  daoxuan: {
    shop: {
      salve: { name: '倒灌凉茶', desc: '一碗从下往上倒进嘴里的凉茶，立刻回复 40% 生命（每岛限 2 碗）', text: '凉茶倒着灌下去，脑子反而清醒了。' },
      frag: { name: '旧货摊', desc: '倒市旧货摊上摸一枚随机模组碎片（粗胚或精良，每岛限 1 次）', text: '摊主把布包倒过来一抖，掉出一枚碎片：' }
    },
    locations: [
      {
        id: 'square', name: '倒悬广场', glyph: '碑', sub: '那块碑是倒着刻的', ox: 50, oy: 56, art: 'square',
        desc: '广场倒挂在头顶：屋檐朝下，石阶朝上，人们踩着“天花板”走路。最中间那块潮碑倒着立，字是反的。',
        spots: [
          { id: 'zhi', type: 'npc', ref: 'zhi', label: '阿直', glyph: '直', x: 24, y: 66 },
          { id: 'stele', type: 'special', label: '倒着读碑', glyph: '碑', x: 52, y: 60,
            special: { title: '倒着读那块潮碑', desc: '你蹲下身，从碑脚往碑头，一个字一个字倒着念。', text: '“安定”两个字翻过来，背面刻的是：“被倒过来的安定”。你把这句记在心里，脑子忽然清亮了些。', fx: { exp: 7, attrs: { intel: 1 } } } },
          { id: 'dx1', type: 'commission', ref: 'dx1', label: '把正路扫出来', glyph: '托', x: 75, y: 68 }
        ]
      },
      {
        id: 'market', name: '倒市', glyph: '市', sub: '菜挂在头顶的集市', ox: 24, oy: 42, art: 'market',
        desc: '摊子全倒挂着，菜筐悬在“天上”，摊主探出身子招徕客人。水洼里照着另一座城，正着的。',
        spots: [
          { id: 'aunt', type: 'npc', ref: 'dx_upside', label: '卖茶的大婶', glyph: '婶', x: 24, y: 58 },
          { id: 'shoeshop', type: 'shop', ref: 'walk', label: '正走鞋摊', glyph: '鞋', x: 50, y: 64 },
          { id: 'dx2', type: 'commission', ref: 'dx2', label: '假镜摊', glyph: '托', x: 75, y: 58 },
          { id: 'dx3', type: 'commission', ref: 'dx3', label: '接一筐菜', glyph: '托', x: 62, y: 46 }
        ]
      },
      {
        id: 'gamble', name: '倒言赌坊', glyph: '赌', sub: '说的话要倒过来听', ox: 76, oy: 44, art: 'gamble',
        desc: '赌坊的桌子钉在“天花板”上，骰子叮叮当当往下掉。这里的人押注说反话，赢了才说“我输了”。',
        spots: [
          { id: 'table', type: 'gamble', label: '倒言骰桌', glyph: '骰', x: 52, y: 62,
            title: '倒言赌坊', desc: '这里的人说反话：你押“顺”，开出来偏要反着算。今日只开三把。',
            oddLabel: '押“顺”', evenLabel: '押“倒”', oddDesc: '骰子开顺数 1 / 3 / 5', evenDesc: '骰子开倒数 2 / 4 / 6' },
          { id: 'junk', type: 'shop', ref: 'frag', label: '旧货摊', glyph: '筐', x: 26, y: 68 }
        ]
      },
      {
        id: 'school', name: '倒写学堂', glyph: '学', sub: '先生教了一辈子反话', ox: 28, oy: 74, art: 'school',
        desc: '学堂设在一间倒扣的屋子里，学生悬着脚写字，黑板上的字全是反的。老先生坐在最上头，冲你笑得很和蔼。',
        spots: [
          { id: 'elder', type: 'npc', ref: 'dx_elder', label: '老先生', glyph: '老', x: 26, y: 64 },
          { id: 'write', type: 'special', label: '写一个反字', glyph: '笔', x: 56, y: 62,
            special: { title: '跟着老先生写一个反字', desc: '老先生把毛笔塞给你，让你把“安”字倒过来写一遍。', text: '你写完最后一笔，老先生凑近看了半天，说：“好哇，真难看！”——你知道这是夸。', fx: { exp: 6, attrs: { dex: 1 } } } }
        ]
      },
      {
        id: 'cavern', name: '天花板夹层', glyph: '夹', sub: '两层街之间走不出的夹层', ox: 72, oy: 80, art: 'cavern',
        desc: '从头顶的豁口翻过去，就是两层街之间的夹层。楼梯倒着往上长，黑暗里有东西在倒着爬。',
        spots: [
          { id: 'enter', type: 'dungeon', label: '翻进夹层', glyph: '洞', x: 50, y: 58,
            enter: '你翻过豁口，脚下一空，落在了一条倒长的楼梯上。' }
        ]
      },
      {
        id: 'stream', name: '逆流溪', glyph: '溪', sub: '从海里往天上流的水', ox: 48, oy: 21, art: 'stream',
        desc: '一道亮得发青的水从崖脚的水潭里升起，哗哗地往天上流，在半空碎成水雾。两边的石头缝里长着倒垂的蕨，水声大得说话都得喊。',
        spots: [
          { id: 'traveler', type: 'npc', ref: 'dx_traveler', label: '溯溪旅人', glyph: '旅', x: 24, y: 64 },
          { id: 'scoop', type: 'special', label: '接一捧逆泉水', glyph: '泉', x: 46, y: 62,
            special: { title: '接一捧往天上流的泉水', desc: '溪水往上跑，你把手掌反过来扣下去，才堪堪接住一点。', text: '水是甜的，凉的，喝下去像有一条小溪从喉咙一直流到心里。', fx: { healPct: 0.16, exp: 5 } } },
          { id: 'dx4', type: 'commission', ref: 'dx4', label: '舀一壶逆泉水', glyph: '托', x: 70, y: 64 }
        ]
      },
      {
        id: 'clocktower', name: '倒置钟楼', glyph: '钟', sub: '一圈一圈往回走的钟', ox: 90, oy: 24, art: 'clocktower',
        desc: '钟楼里没有窗，只有一只巨大的钟悬在正中央，指针慢慢地倒着走。墙里的齿轮转个不停，钟摆一下一下，把落下的灰又扫回去。',
        spots: [
          { id: 'clockman', type: 'npc', ref: 'dx_clockman', label: '修钟匠', glyph: '匠', x: 24, y: 62 },
          { id: 'turn', type: 'special', label: '把钟拨回一刻钟', glyph: '拨', x: 52, y: 62,
            special: { title: '把钟拨回一刻钟', desc: '修钟匠把一把铜钥匙递给你：“轻点，它脾气怪。”', text: '钟面轻轻震了一下，你分明听见很远处有个孩子笑了一声，又立刻没了。修钟匠说：“听，刚才有个人少忘了一件事。”', fx: { exp: 7, attrs: { dex: 1 } } } }
        ]
      },
      {
        id: 'garden', name: '倒生花园', glyph: '花', sub: '花往天上开，树干朝下长', ox: 12, oy: 60, art: 'garden',
        desc: '一座倒着长的花园。树干从头顶垂下来，花却一朵一朵往天上飘，粉的白的，落在半空就停住。石灯亮着，照见一个仰头数花的姑娘。',
        spots: [
          { id: 'girl', type: 'npc', ref: 'dx_garden', label: '数花瓣的姑娘', glyph: '花', x: 28, y: 64 },
          { id: 'stand', type: 'special', label: '在花树下站一会儿', glyph: '花', x: 54, y: 60,
            special: { title: '在倒生的花树下站一会儿', desc: '花瓣往你头顶落——不，是往天上开。你仰着头看了好一会儿。', text: '有一片花瓣擦过你的肩，轻得像没有。你忽然觉得，倒着看这个世界，也没那么别扭。', fx: { healPct: 0.18, exp: 4 } } }
        ]
      }
    ]
  },

  /* ============================== 4 纸月岛 ============================== */
  zhiyue: {
    shop: {
      salve: { name: '纸月糕', desc: '一块做成月亮形状的糯米糕，立刻回复 40% 生命（每岛限 2 块）', text: '甜味在舌尖化开，像把一小片月亮咽了下去。' },
      frag: { name: '旧纸摊', desc: '后台旧纸摊上摸一枚随机模组碎片（粗胚或精良，每岛限 1 次）', text: '你在旧纸堆里翻出一枚碎片：' }
    },
    locations: [
      {
        id: 'stage', name: '纸月戏台', glyph: '台', sub: '台上演着《月满人家》', ox: 50, oy: 36, art: 'stage',
        desc: '两幅红幕一拉，台上就永远是团圆夜。纸月亮悬在正当中，亮得比真月亮还认真。台下坐满了买票来证明自己过得还行的人。',
        spots: [
          { id: 'lead', type: 'npc', ref: 'zy_lead', label: '台柱', glyph: '伶', x: 28, y: 56 },
          { id: 'zy2', type: 'commission', ref: 'zy2', label: '跑一场龙套', glyph: '托', x: 54, y: 64 },
          { id: 'zy3', type: 'commission', ref: 'zy3', label: '门口的醉汉', glyph: '托', x: 78, y: 68 }
        ]
      },
      {
        id: 'backstage', name: '戏班后台', glyph: '后', sub: '堆满行头与旧纸月亮的地方', ox: 24, oy: 66, art: 'backstage',
        desc: '镜子四周镶着一圈灯泡，戏服挂成一排，纸月亮破了又糊。阿纸蹲在道具堆里，手上永远沾着浆糊。',
        spots: [
          { id: 'paper', type: 'npc', ref: 'paper', label: '阿纸', glyph: '纸', x: 24, y: 64 },
          { id: 'zy1', type: 'commission', ref: 'zy1', label: '裂了的纸月亮', glyph: '托', x: 54, y: 41 },
          { id: 'propbox', type: 'shop', ref: 'mask', label: '道具箱', glyph: '具', x: 76, y: 62 },
          { id: 'oldpaper', type: 'shop', ref: 'frag', label: '旧纸摊', glyph: '纸', x: 61, y: 78 }
        ]
      },
      {
        id: 'workshop', name: '纸月作坊', glyph: '坊', sub: '一张一张糊月亮的地方', ox: 76, oy: 64, art: 'workshop',
        desc: '棚顶挂满了晾干的纸月亮，大大小小，像一屋子不会落的灯。后生踩着梯子，正往最高那个架子上换月亮。',
        spots: [
          { id: 'boy', type: 'npc', ref: 'zy_stage', label: '举灯牌的后生', glyph: '灯', x: 28, y: 64 },
          { id: 'glue', type: 'special', label: '糊一张纸月亮', glyph: '月', x: 58, y: 60,
            special: { title: '亲手糊一张纸月亮', desc: '后生递给你一张竹篾和一碗浆糊。', text: '你糊得歪歪扭扭，后生接过去端详了半天：“能用。月亮本来就歪。”你心里松快了一截。', fx: { exp: 7, aff: { paper: 3 } } } }
        ]
      },
      {
        id: 'booth', name: '票房', glyph: '票', sub: '押这出戏今晚是喜是悲', ox: 36, oy: 82, art: 'booth',
        desc: '戏台侧边开了个小窗口，木牌上写着今晚的戏码。窗口后头摆着一只签筒，看客们在这儿押结局。',
        spots: [
          { id: 'bet', type: 'gamble', label: '押这出戏的结局', glyph: '签', x: 50, y: 62, dice: false,
            title: '票房 · 押这出戏的结局', desc: '戏单上今晚演的是《月满人家》，你押结局是“喜”还是“悲”？今日只开三把。',
            oddLabel: '押“喜”', evenLabel: '押“悲”', oddDesc: '今晚照着本子演', evenDesc: '今晚台上要出岔子',
            faceOdd: '喜', faceEven: '悲' }
        ]
      },
      {
        id: 'props', name: '道具库', glyph: '库', sub: '坏掉的道具都往这儿扔', ox: 70, oy: 84, art: 'props',
        desc: '戏台底下的道具库又潮又黑，坏掉的桌椅、断线的木偶、褪色的戏服堆到屋顶。有几件好像自己在动。',
        spots: [
          { id: 'enter', type: 'dungeon', label: '钻进道具库', glyph: '洞', x: 50, y: 58,
            enter: '你弯下腰钻进道具库，身后的门自己合上了。' }
        ]
      },
      {
        id: 'street', name: '纸月长街', glyph: '街', sub: '挂了成百上千盏纸月亮的长街', ox: 88, oy: 40, art: 'street',
        desc: '戏台外头的一条长街。两边屋檐挤得只剩一线天，头顶横七竖八拉满了绳，绳上挂着一轮又一轮纸糊的月亮，大的小的，全亮着。',
        spots: [
          { id: 'lampgirl', type: 'npc', ref: 'zy_lantern', label: '卖纸灯的女孩', glyph: '灯', x: 22, y: 64 },
          { id: 'release', type: 'special', label: '放一盏纸灯', glyph: '放', x: 46, y: 64,
            special: { title: '在长街上放一盏纸灯', desc: '女孩递给你一盏小小的纸灯和一截蜡烛头。', text: '灯亮起来的时候，你在心里许了个没说出口的愿。灯挂在绳上晃了晃，像点了点头。', fx: { healPct: 0.08, exp: 6 } } },
          { id: 'zy4', type: 'commission', ref: 'zy4', label: '把灯挂上最高的檐角', glyph: '托', x: 70, y: 60 }
        ]
      },
      {
        id: 'study', name: '班主书房', glyph: '书', sub: '锁着一箱旧剧本的书房', ox: 12, oy: 42, art: 'study',
        desc: '戏台后头最里头的一间屋子，终年拉着厚幕。书架顶到房梁，桌上摊着账本、半张面具和一盏将尽的烛，墙角一只箱子挂着铜锁。',
        spots: [
          { id: 'scribe', type: 'npc', ref: 'zy_scribe', label: '抄剧本的先生', glyph: '抄', x: 26, y: 64 },
          { id: 'crossed', type: 'special', label: '读一页划掉的台词', glyph: '读', x: 54, y: 62,
            special: { title: '读一页被划掉的台词', desc: '桌角压着一页旧剧本，纸都脆了，上面有一句被墨笔重重划掉：“……可若有一日，台上的人不想再演了呢？”', text: '你把那行字读了两遍。烛火跳了一下，像是有人在你背后轻轻叹了一口气。', fx: { exp: 8, attrs: { intel: 1 } } } }
        ]
      },
      {
        id: 'balcony', name: '屋顶月台', glyph: '月', sub: '全场最高、最少人的座位', ox: 30, oy: 15, art: 'balcony',
        desc: '顺着窄梯爬到戏院屋顶，是一方小小的露台。一张旧圆桌，两把天鹅绒椅子，头顶是一轮大得不像话的纸月亮。底下城市的灯像撒了一地的金屑。',
        spots: [
          { id: 'patron', type: 'npc', ref: 'zy_patron', label: '老看客', glyph: '客', x: 26, y: 64 },
          { id: 'moonbath', type: 'special', label: '在空包厢看月光', glyph: '月', x: 58, y: 60,
            special: { title: '在空包厢里看一场月光', desc: '你在一把椅子上坐下。露台上没有别人，纸月亮的光落在你肩上，很轻。', text: '你坐了很久，久到忘了自己是在看戏还是在看月亮。下楼的时候，脚步比上来时轻。', fx: { healPct: 0.2, exp: 4 } } }
        ]
      }
    ]
  },

  /* ============================== 5 停风港 ============================== */
  tingfeng: {
    shop: {
      salve: { name: '滚烫鱼汤', desc: '一海碗奶白的鱼汤，立刻回复 40% 生命（每岛限 2 碗）', text: '热汤下肚，肩上的木屑味都被冲淡了。' },
      frag: { name: '旧货筐', desc: '鱼棚角落的旧货筐里翻一枚随机模组碎片（粗胚或精良，每岛限 1 次）', text: '你在旧货筐底翻出一枚碎片：' }
    },
    locations: [
      {
        id: 'dock', name: '望风船坞', glyph: '坞', sub: '造了二十年还没下水的船', ox: 30, oy: 56, art: 'dock',
        desc: '船坞里立着一副巨大的船骨，木头的香味混着潮气。小帆从船肚子底下钻出来，满脸都是木屑。',
        spots: [
          { id: 'fan', type: 'npc', ref: 'fan', label: '小帆', glyph: '帆', x: 24, y: 64 },
          { id: 'ledger', type: 'scout', label: '刨花下的旧账', glyph: '查', x: 46, y: 49 },
          { id: 'tf1', type: 'commission', ref: 'tf1', label: '刨最后三块船板', glyph: '托', x: 56, y: 72 },
          { id: 'toolrack', type: 'shop', ref: 'nail', label: '工具架', glyph: '架', x: 76, y: 62 }
        ]
      },
      {
        id: 'pier', name: '老码头', glyph: '码', sub: '没有风，帆都垂着', ox: 62, oy: 60, art: 'pier',
        desc: '栈桥一直伸进镜子一样的海里。没有风，桅杆不响，连旗子都垂着头。老水手蹲在缆桩上，逢人就要讲他三十年前差一点出的那次海。',
        spots: [
          { id: 'sailor', type: 'npc', ref: 'tf_sailor', label: '老水手', glyph: '水', x: 24, y: 62 },
          { id: 'tf2', type: 'commission', ref: 'tf2', label: '搬一船盐', glyph: '托', x: 52, y: 68 },
          { id: 'fish', type: 'special', label: '钓一次潮', glyph: '钓', x: 76, y: 62,
            special: { title: '在栈桥尽头钓一次潮', desc: '没有风，浮漂一动不动。你只是把线垂进水里，等。', text: '等了很久，线忽然一沉。你拖上来半截旧缆绳，上面缠着几枚被潮水磨亮的镜贝。', fx: { coins: 9, exp: 4 } } }
        ]
      },
      {
        id: 'fishyard', name: '晒鱼场', glyph: '鱼', sub: '一天翻三遍的鱼', ox: 20, oy: 78, art: 'fishyard',
        desc: '竹架上挂满了一排排鱼，没风，晒了三天还是软的。阿嫂一边翻鱼一边骂天气，锅里的鱼汤倒是滚得正欢。',
        spots: [
          { id: 'sis', type: 'npc', ref: 'tf_fish', label: '阿嫂', glyph: '嫂', x: 22, y: 64 },
          { id: 'soup', type: 'shop', ref: 'salve', label: '鱼汤锅', glyph: '汤', x: 46, y: 66 },
          { id: 'basket', type: 'shop', ref: 'frag', label: '旧货筐', glyph: '筐', x: 68, y: 66 },
          { id: 'tf3', type: 'commission', ref: 'tf3', label: '要出港的渔人', glyph: '托', x: 84, y: 60 }
        ]
      },
      {
        id: 'tavern', name: '船工酒棚', glyph: '酒', sub: '赌鲸今晚翻不翻身', ox: 80, oy: 77, art: 'tavern',
        desc: '低矮的木棚里挂着几盏油灯，船工们下了工就挤在这儿。桌上摆着海图、骰子和半壶浊酒，输赢都赌同一件事：那头鲸什么时候翻身。',
        spots: [
          { id: 'bet', type: 'gamble', label: '押鲸翻身', glyph: '押', x: 50, y: 62, dice: false,
            title: '酒棚 · 押鲸翻身', desc: '船工们赌那头鲸今晚翻不翻身。猜“翻”或“不翻”。今日只开三把。',
            oddLabel: '押“翻”', evenLabel: '押“不翻”', oddDesc: '鲸今晚会翻身', evenDesc: '鲸一夜不动',
            faceOdd: '翻', faceEven: '静' }
        ]
      },
      {
        id: 'canal', name: '旧船坞水道', glyph: '渠', sub: '水底还在慢慢流的黑渠', ox: 52, oy: 86, art: 'canal',
        desc: '船坞底下的石阶一直通到水里。没风的港，水底的黑渠还在慢慢流，有什么东西在里头啃木头。',
        spots: [
          { id: 'enter', type: 'dungeon', label: '下旧水道', glyph: '洞', x: 50, y: 58,
            enter: '你顺着石阶下到水里，渠水没过膝盖，冰凉。' }
        ]
      },
      {
        id: 'lighthouse', name: '无风灯塔', glyph: '塔', sub: '守着一盏不亮的灯', ox: 88, oy: 32, art: 'lighthouse',
        desc: '港外礁石上立着一座老灯塔，白漆被雾泡得发灰。灯室里没有光，栏杆上停着几只海鸟，塔脚下有个人正仰头擦着灯罩。',
        spots: [
          { id: 'keeper', type: 'npc', ref: 'tf_lighthouse', label: '灯塔守望人', glyph: '塔', x: 26, y: 64 },
          { id: 'climb', type: 'special', label: '爬上灯塔顶看雾', glyph: '登', x: 56, y: 60,
            special: { title: '沿着铁梯爬上灯塔顶', desc: '铁梯很陡，海雾从脚下的缝隙里涌上来，凉丝丝地贴在脸上。', text: '站在灯室外面，整座港都在雾底下：船坞、码头、酒棚，全缩成小小几块。你忽然明白，为什么有人愿意守着一盏不亮的灯。', fx: { exp: 7, attrs: { intel: 1 } } } }
        ]
      },
      {
        id: 'whalebone', name: '鲸骨滩', glyph: '骨', sub: '巨兽的骨架拱成一条长廊', ox: 10, oy: 50, art: 'whalebone',
        desc: '港的另一头是一片黑沙滩。一副巨大得不像话的骨架从沙里拱起来，一根根肋骨弯成穹顶，人走在底下，像走在一座骨头搭的教堂里。',
        spots: [
          { id: 'boneman', type: 'npc', ref: 'tf_boneman', label: '拾骨人', glyph: '骨', x: 24, y: 64 },
          { id: 'walk', type: 'special', label: '在鲸肋间穿行', glyph: '行', x: 52, y: 60,
            special: { title: '在鲸肋之间走一趟', desc: '你从第一根肋骨下走进去。骨头比人高出许多，风穿过肋缝，发出很低很低的哨音。', text: '走到尽头时你回头看了一眼。海雾从骨架那头漫过来，那一瞬，你几乎听见它还在呼吸。', fx: { exp: 8, coins: 4 } } }
        ]
      },
      {
        id: 'saltpans', name: '盐田镜池', glyph: '盐', sub: '每一格池子都照着一小片天', ox: 40, oy: 70, art: 'saltpans',
        desc: '港边一片一格一格的浅盐池，被土埂隔得方方正正。池水平得像镜子，一格映着云，一格映着晚霞，白花花的盐堆在池边，像未化的雪。',
        spots: [
          { id: 'salter', type: 'npc', ref: 'tf_salter', label: '晒盐工', glyph: '盐', x: 22, y: 64 },
          { id: 'scoop', type: 'special', label: '收一小堆盐', glyph: '盐', x: 46, y: 64,
            special: { title: '帮晒盐工收一小堆盐', desc: '你拿木耙把池边析出的盐粒推到一起，白得晃眼。', text: '盐粒在掌心沙沙响。晒盐工说：“拿去吧，回去熬汤，比外头买的香。”', fx: { coins: 8, exp: 4 } } },
          { id: 'tf4', type: 'commission', ref: 'tf4', label: '赶在雾前收盐', glyph: '托', x: 70, y: 62 }
        ]
      }
    ]
  },

  /* ============================== 6 遗忘岛 ============================== */
  yiwang: {
    shop: {
      salve: { name: '忘忧茶', desc: '一碗记名茶馆的浓茶，立刻回复 40% 生命（每岛限 2 碗）', text: '茶汤苦得清醒，喝完之后，身上的疼淡了一层。' },
      frag: { name: '旧物筐', desc: '茶馆角落的旧物筐里翻一枚随机模组碎片（粗胚或精良，每岛限 1 次）', text: '你在旧物筐底翻出一枚碎片：' }
    },
    locations: [
      {
        id: 'pawn', name: '无名当铺', glyph: '当', sub: '什么都收，什么都忘', ox: 50, oy: 40, art: 'pawn',
        desc: '当铺的柜台高得看不见人，只露出阿念的半张脸和一摞账本。货架上包着旧布的东西堆到房梁，最深处有一格二十年没动过。',
        spots: [
          { id: 'nian', type: 'npc', ref: 'nian', label: '阿念', glyph: '念', x: 24, y: 62 },
          { id: 'master', type: 'npc', ref: 'yw_shopmaster', label: '掌柜', glyph: '当', x: 68, y: 60 },
          { id: 'slot', type: 'scout', label: '最深处那一格', glyph: '查', x: 50, y: 42 },
          { id: 'yw1', type: 'commission', ref: 'yw1', label: '整理一天的名字', glyph: '托', x: 48, y: 73 }
        ]
      },
      {
        id: 'wall', name: '名字墙', glyph: '墙', sub: '整条街的名字都刻在这儿', ox: 22, oy: 64, art: 'wall',
        desc: '一整面墙密密麻麻刻满了名字，有的深有的浅。有人每天来描一遍自己的名字，生怕哪天连这儿也认不出他。',
        spots: [
          { id: 'yw2', type: 'commission', ref: 'yw2', label: '送一张押条', glyph: '托', x: 22, y: 66 },
          { id: 'carve', type: 'special', label: '描自己的名字', glyph: '名', x: 50, y: 62,
            special: { title: '在名字墙上描一遍自己的名字', desc: '你从刻名匠那儿借来一把小凿，在墙脚找到一块还空着的地方。', text: '你一凿一凿刻下自己的名字。刻完退后两步看了看——石头记得你了。', fx: { exp: 8, attrs: { intel: 1 } } } },
          { id: 'ring', type: 'shop', ref: 'ring', label: '刻名匠的摊子', glyph: '摊', x: 76, y: 64 }
        ]
      },
      {
        id: 'tea', name: '记名茶馆', glyph: '茶', sub: '一天问八遍「贵姓」', ox: 78, oy: 64, art: 'tea',
        desc: '茶馆里雾气腾腾，茶博士端着壶穿梭，逢人就问“贵姓”。墙上挂着一排旧茶牌，谁来过都写在上面，字快掉光了。',
        spots: [
          { id: 'doc', type: 'npc', ref: 'yw_tea', label: '茶博士', glyph: '茶', x: 22, y: 62 },
          { id: 'teacup', type: 'shop', ref: 'salve', label: '忘忧茶', glyph: '茶', x: 44, y: 66 },
          { id: 'basket', type: 'shop', ref: 'frag', label: '旧物筐', glyph: '筐', x: 62, y: 66 },
          { id: 'yw3', type: 'commission', ref: 'yw3', label: '追一笔漏账', glyph: '托', x: 81, y: 62 }
        ]
      },
      {
        id: 'bet', name: '当票赌局', glyph: '局', sub: '押这枚铜钱是记还是忘', ox: 34, oy: 82, art: 'bet',
        desc: '茶馆后巷支着一张矮桌，一盏油灯照着几枚铜钱。坐庄的人不问押多少，只问一句：“你押记得，还是忘了？”',
        spots: [
          { id: 'bet', type: 'gamble', label: '押“记”或“忘”', glyph: '押', x: 50, y: 62, dice: false,
            title: '当票赌局', desc: '押这枚铜钱落桌是“记”还是“忘”。今日只开三把。',
            oddLabel: '押“记”', evenLabel: '押“忘”', oddDesc: '铜钱落在“记”面', evenDesc: '铜钱落在“忘”面',
            faceOdd: '记', faceEven: '忘' }
        ]
      },
      {
        id: 'cellar', name: '当铺地窖', glyph: '窖', sub: '押下来的东西堆了一层又一层', ox: 68, oy: 84, art: 'cellar',
        desc: '当铺后头有道往下的石阶，越往下越安静。被押下来的东西堆到了顶，最底下的几件好像还活着。',
        spots: [
          { id: 'enter', type: 'dungeon', label: '下地窖', glyph: '洞', x: 50, y: 58,
            enter: '你扶着潮冷的墙一步步往下走。最底下的那层，有什么东西翻了个身。' }
        ]
      },
      {
        id: 'academy', name: '旧书院', glyph: '院', sub: '学生走了，书都留下了', ox: 14, oy: 34, art: 'academy',
        desc: '一间荒了很多年的书院。屋顶破了个天窗，淡光漏下来照着满地的书页。书架歪的歪、塌的塌，只有一个老书生还在缝书，笔和墨都干了。',
        spots: [
          { id: 'scholar', type: 'npc', ref: 'yw_scholar', label: '抄书的旧书生', glyph: '书', x: 26, y: 64 },
          { id: 'scroll', type: 'special', label: '读一页残卷', glyph: '读', x: 54, y: 62,
            special: { title: '读一页从书里掉出来的残卷', desc: '纸页发脆，字迹却意外地清楚，写的是这岛还没叫“遗忘岛”之前的事。', text: '“……他们以记性换安稳，当铺只取其一，余者皆好。”你读了两遍，把它轻轻夹回书里。', fx: { exp: 8, attrs: { intel: 1 } } } }
        ]
      },
      {
        id: 'graveyard', name: '无名墓园', glyph: '冢', sub: '埋的不是人，是没人赎回去的东西', ox: 86, oy: 34, art: 'graveyard',
        desc: '雾里一片缓坡，立着十几块大小不一的石碑。碑面全是空的，一横一竖都没刻。坡顶一棵老树挂满白纸，风一过哗哗地响。',
        spots: [
          { id: 'graver', type: 'npc', ref: 'yw_graver', label: '扫墓的老妇', glyph: '碑', x: 26, y: 64 },
          { id: 'wipe', type: 'special', label: '替无名碑拂灰', glyph: '拂', x: 52, y: 60,
            special: { title: '替一座无名碑拂去灰', desc: '你蹲下来，用袖子擦掉碑面上的雾水和灰。石头忽然透出一点暖。', text: '擦到第三下时，你隐约听见一个很轻的声音说了声“谢谢”，再听就只剩风声了。', fx: { healPct: 0.16, exp: 5 } } }
        ]
      },
      {
        id: 'dryingterrace', name: '晒忘台', glyph: '晾', sub: '把旧记忆晾在太阳底下', ox: 50, oy: 15, art: 'dryingterrace',
        desc: '岛的高处搭着一排排长竹竿，竿上挂满了布条似的旧记忆，一匹一匹，在夕阳里透着光。有风吹过，它们轻轻打卷，像许多面没写字的旗。',
        spots: [
          { id: 'dryer', type: 'npc', ref: 'yw_dryer', label: '收忆人', glyph: '晾', x: 22, y: 64 },
          { id: 'browse', type: 'special', label: '翻看一张旧忆', glyph: '翻', x: 46, y: 64,
            special: { title: '翻看一匹晾着的旧记忆', desc: '你挑了一匹颜色最浅的，凑近一看：里面是一个夏天的午后，有人在院子里摇蒲扇，蝉一直叫。', text: '你只看了一眼就松了手。那点暖意却留在指尖，久久没散。', fx: { exp: 6, coins: 5 } } },
          { id: 'yw4', type: 'commission', ref: 'yw4', label: '把旧忆收进箱', glyph: '托', x: 70, y: 62 }
        ]
      }
    ]
  }
};
