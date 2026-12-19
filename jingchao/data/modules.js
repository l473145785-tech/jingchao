/* 模组系统（替代旧「镜芯」）：潮像模组（Boss 首通）＋ 随机碎片（贪食之匣吞噬）
 * kind: rule 规则 / value 数值 / trigger 触发
 * 品质 q：1 粗胚 ×1.0 ｜ 2 精良 ×1.25 ｜ 3 稀有 ×1.5 ｜ 4 传说 ×1.75
 * desc 里的 {key} 会按品质自动换算成实际数值。
 */
window.GameData = window.GameData || {};

GameData.modules = {
  qualityNames: { 1: '粗胚', 2: '精良', 3: '稀有', 4: '传说' },
  kindNames: { rule: '规则', value: '数值', trigger: '触发' },
  qualityMul: [0, 1, 1.25, 1.5, 1.75],
  bases: {
    /* ---- 潮像模组（钉下镜岛首通获得，品质固定 2） ---- */
    changming: { name: '长明模组', kind: 'rule', boss: true, desc: '每场战斗第一击伤害 +{firstHitPct}%', fx: { firstHitPct: 30 } },
    huixiang:  { name: '回响模组', kind: 'trigger', boss: true, desc: '攻击时 {echoHitChance}% 概率追加一次 0.5 倍伤害', fx: { echoHitChance: 20 } },
    fanjing:   { name: '反镜模组', kind: 'rule', boss: true, desc: '受到攻击时反弹 {reflectPct}% 伤害', fx: { reflectPct: 20 } },
    zhiyue:    { name: '纸月模组', kind: 'rule', boss: true, desc: '每场战斗第一次倒下时保留 1 点生命', fx: { reviveOnce: 1 } },
    feng:      { name: '风芯模组', kind: 'value', boss: true, desc: '闪避 +{dodgeAddPct}%；首回合受到的伤害 -{firstCutPct}%', fx: { dodgeAddPct: 12, firstCutPct: 30 } },
    ming:      { name: '名芯模组', kind: 'value', boss: true, desc: '攻击伤害 +{atkPct}%', fx: { atkPct: 12 } },

    /* ---- 通用碎片（贪食之匣吞噬精英掉落；也可被其他装配装上） ---- */
    fengren: { name: '锋刃碎片', kind: 'value', frag: true, desc: '攻击伤害 +{atkPct}%', fx: { atkPct: 15 } },
    houjia:  { name: '厚甲碎片', kind: 'value', frag: true, desc: '生命上限 +{hpFlat}', fx: { hpFlat: 28 } },
    ruimu:   { name: '锐目碎片', kind: 'value', frag: true, desc: '暴击率 +{critAddPct}%', fx: { critAddPct: 10 } },
    jifeng:  { name: '疾步碎片', kind: 'value', frag: true, desc: '闪避 +{dodgeAddPct}%', fx: { dodgeAddPct: 8 } },
    jingzhi: { name: '定盘碎片', kind: 'value', frag: true, desc: '受到的伤害 -{dmgReducePct}%', fx: { dmgReducePct: 8 } },
    shixue:  { name: '嗜血碎片', kind: 'rule', frag: true, desc: '每回合回复 {regenFlat} 点生命', fx: { regenFlat: 5 } },
    xianfa:  { name: '先手碎片', kind: 'rule', frag: true, desc: '每场战斗第一击伤害 +{firstHitPct}%', fx: { firstHitPct: 50 } },
    lianji:  { name: '连击碎片', kind: 'rule', frag: true, desc: '攻击命中时 {comboChancePct}% 概率追加一次 0.6 倍伤害', fx: { comboChancePct: 30 } },
    tunshi:  { name: '吞噬本能', kind: 'rule', frag: true, desc: '吞噬精英时回复 {killHeal} 点生命', fx: { killHeal: 8 } },
    liansuo: { name: '连锁触发', kind: 'trigger', frag: true, desc: '余响复现时，{chainChancePct}% 概率再连锁复现一次（再衰减 50%）', fx: { chainChancePct: 50 } },
    fuzhi:   { name: '复制增益', kind: 'trigger', frag: true, desc: '每次获得增益，下一次复现效果 +{buffCopyPct}%（最多叠 3 层）', fx: { buffCopyPct: 50 } },
    yuyin:   { name: '余音', kind: 'trigger', frag: true, desc: '余响复现的效果 +{echoBoostPct}%', fx: { echoBoostPct: 25 } }
  },

  // 贪食之匣掉落池
  fragPool: ['fengren', 'houjia', 'ruimu', 'jifeng', 'jingzhi', 'shixue', 'xianfa', 'lianji', 'tunshi', 'liansuo', 'fuzhi', 'yuyin'],
  // 新档初始模组（三系各一，保证开局就能装配）
  starter: [
    { baseId: 'fengren', quality: 1 }, { baseId: 'houjia', quality: 1 },
    { baseId: 'xianfa', quality: 1 }, { baseId: 'lianji', quality: 1 },
    { baseId: 'yuyin', quality: 1 }, { baseId: 'fuzhi', quality: 1 }
  ],
  // 碎片品质掉落概率
  fragQuality: [ { q: 1, p: 0.62 }, { q: 2, p: 0.28 }, { q: 3, p: 0.08 }, { q: 4, p: 0.02 } ],
  // 贪食之匣腹袋
  bag: { baseCapacity: 2, maxCapacity: 5, perEats: 3 },
  // 未定之器局内解锁表
  rewrite: { perRound: 2, perFuxie: 2, rule2: 2, value2: 4, quality2: 6, rule3: 9, value3AndQuality3: 12 },
  // 余响之心
  echo: { hitRatio: 0.40, hurtRatio: 0.35, hurtHeal: 2, hitsPerEcho: 3, hurtsPerEcho: 3, trigger2At: 1, trigger3At: 3, maxBuffStacks: 3 }
};
