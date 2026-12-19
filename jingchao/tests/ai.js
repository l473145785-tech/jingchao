/* 测试用战斗启发式 AI（牌组制 v5）：返回 makeAI(JC).fight(save, island, opts) */
function makeAI(JC) {
  const B = JC.Battle;

  function incoming(b) {
    const it = B.intent(b) || { dmg: 0 };
    let dmg = b.boss.stun > 0 ? 0 : it.dmg;
    const ei = B.eliteIntent(b);
    if (ei) dmg += ei.dmg;
    return dmg;
  }

  function cardScore(b, card) {
    const def = card.def, p = b.player, atk = p.atk, fx = def.fx || [];
    const ctx = { atkBefore: b.turn.attacks };
    const lowHp = p.hp / p.maxHp < 0.42;
    const inc = incoming(b);
    const danger = inc >= p.maxHp * 0.22 ? 1.7 : 1;
    const hungry = 1 + (p.hunger || 0) * 0.08;
    let score = 0;
    for (const f of fx) {
      if (!B._cond(b, f.when, ctx)) continue;
      switch (f.t) {
        case 'dmg': score += atk * f.mult * (f.hits || 1) * hungry * (b.islandId === 'huiyin' && b.round % 8 === 0 ? 1.5 : 1); break;
        case 'bite': if (b.rigState.elite && b.rigState.elite.alive) score += atk * f.mult * hungry + (b.rigState.elite.hp <= atk * f.mult * hungry ? 6 : 0); break;
        case 'devour':
          if (b.rigState.elite && b.rigState.elite.alive) {
            const d = atk * 1.35 * hungry;
            score += d + (b.rigState.elite.hp <= d ? 26 : 0);
          }
          break;
        case 'block': score += f.val * (lowHp ? 1.5 : 1) * danger; break;
        case 'heal': score += Math.min(f.val, p.maxHp - p.hp) * (lowHp ? 2.6 : 0.8); break;
        case 'draw': score += f.n * 4.5; break;
        case 'energy': score += f.n * 5; break;
        case 'nextEnergy': score += f.n * 5; break;
        case 'nextDraw': score += f.n * 3.5; break;
        case 'rewrite': score += f.n * 2.4; break;
        case 'onBuff': if (b.rigId === 'echo') score += 5; break;
        case 'str': score += 9; break;
        case 'echoBoost': score += 7; break;
        case 'hunger': score += 7; break;
        case 'reflect': score += 4; break;
        case 'counter': score += 4; break;
        case 'mark': score += 5; break;
        case 'weaken': score += 6; break;
        case 'stun': score += 8; break;
        case 'coins': score += f.n * 0.5; break;
        default: break;
      }
    }
    if (def.sp === 'chongzou') {
      const last = b.turn.lastAttack;
      score = last && last.def ? Math.max(score, (last.def.fx || []).reduce((s, f) => s + (f.t === 'dmg' ? atk * f.mult * (f.hits || 1) : 0), 0)) : atk * 0.8;
    }
    // 纸月岛：优先凑追光
    if (b.islandId === 'zhiyue' && b.mech.demand) {
      const matched = b.mech.demand === 'attack' ? b.turn.attacks > 0 : b.turn.skills > 0;
      if (!matched) score += (b.mech.demand === 'attack') === (def.type === 'attack') ? 28 : 0;
    }
    // 能量效率：同样分数下更省潮力
    return score - (def.cost || 0) * 0.3;
  }

  function pickCard(b) {
    const playable = b.hand.filter(c => B.cardPlayable(b, c).ok);
    if (!playable.length) return null;
    let best = null, bestScore = -1;
    for (const c of playable) {
      const s = cardScore(b, c);
      if (s > bestScore) { bestScore = s; best = c; }
    }
    return bestScore > 0.5 ? best : null;
  }

  function pickToken(b) {
    const has = id => (b.tokens || []).find(t => t.id === id);
    if (has('hanhui')) return has('hanhui');
    if (has('diandeng') && b.energy >= 1) return has('diandeng');
    if (has('huanwei') && b.energy >= 1) return has('huanwei');
    if (has('chaiao') && b.energy >= 1) return has('chaiao');
    return null;
  }

  function fight(save, island, opts) {
    const b = B.create(save, island, opts || {});
    let guard = 0;
    while (b.status === 'active' && guard++ < 140) {
      if (b.trueBattle && b.mech.guardianPhase === 3) { B.pull(b, save); break; }
      let inner = 0, played = true;
      while (played && b.status === 'active' && inner++ < 14) {
        played = false;
        const tok = pickToken(b);
        if (tok) { const r = B.useToken(b, save, tok.id); if (r.ok) { played = true; continue; } }
        const card = pickCard(b);
        if (card) { const r = B.playCard(b, save, card.uid); if (r.ok) { played = true; continue; } }
      }
      if (b.status !== 'active') break;
      B.endTurn(b, save);
    }
    B.syncToSave(b, save);
    return b;
  }
  return { fight, cardScore };
}
module.exports = makeAI(global.JC);
