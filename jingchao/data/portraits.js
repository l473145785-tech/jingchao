/* 人物头像 / 人物卡 / 交互表情（v7）
 * 全部为内联 SVG：43 位角色各有自己的长相（发型 / 发色 / 肤色 / 衣着 / 配饰），
 * 支持 8 种表情（neutral smile happy shy angry sad surprised think）与表情气泡。
 * 用法：CharArt.avatar(key, expr) → <svg>；CharArt.look(key) → 外观对象；CharArt.emote(type) → 小图标。
 */
(function () {
  var G = window.GameData = window.GameData || {};
  var uid = 0;

  var SKINS = ['#f7ddc8', '#f3d2b6', '#edc4a3', '#e6b792', '#dcab84'];
  var HAIRS = ['#24314f', '#3a2a24', '#4b3626', '#5b4636', '#2f3b52', '#3d3348'];
  var OUTFITS = ['#2f6fe4', '#3f7fc4', '#4a8fb5', '#5a7fd0', '#6a7fc0', '#3a8aa8', '#5f7ecb'];

  // 每位角色的外观（g 性别倾向 m/f，age 年龄 y/mid/old，hair 发型，hairC 发色，skin 肤色，outfit 衣着，accent 配饰色，acc 配饰，beard 胡子）
  var LOOKS = {
    me:     { g: 'm', age: 'y', hair: 'short', hairC: '#22314f', skin: 1, outfit: '#2f6fe4', accent: '#9ec2ff', acc: 'none' },
    // ---- 六位伙伴 ----
    zhou:   { g: 'm', age: 'y', hair: 'messy', hairC: '#3a2a24', skin: 1, outfit: '#e08a3c', accent: '#ffd9a0', acc: 'headband', accentC: '#2f6fe4' },
    ling:   { g: 'f', age: 'y', hair: 'bob', hairC: '#24314f', skin: 0, outfit: '#5b8def', accent: '#ffd6e2', acc: 'flower', accentC: '#ff8fab' },
    zhi:    { g: 'm', age: 'y', hair: 'short', hairC: '#2f3b52', skin: 1, outfit: '#3f8fb5', accent: '#bfe6f5', acc: 'none' },
    paper:  { g: 'f', age: 'y', hair: 'long', hairC: '#4a3b63', skin: 0, outfit: '#8a6fc9', accent: '#e6d6ff', acc: 'pin', accentC: '#ffe2a0' },
    fan:    { g: 'm', age: 'y', hair: 'short', hairC: '#2b3a4f', skin: 2, outfit: '#3b7f96', accent: '#cdeaf2', acc: 'scarf', accentC: '#e8f1fb' },
    nian:   { g: 'f', age: 'y', hair: 'long', hairC: '#3d3348', skin: 1, outfit: '#7d6bc0', accent: '#d9d0ff', acc: 'bunpin', accentC: '#f0cf8e' },
    // ---- 永昼岛 ----
    yz_lamp:      { g: 'm', age: 'old', hair: 'bald', hairC: '#c9ced8', skin: 2, outfit: '#5c6b8a', accent: '#c9d4e8', acc: 'none' },
    yz_dealer:    { g: 'f', age: 'mid', hair: 'bun', hairC: '#2a2233', skin: 1, outfit: '#b45a7a', accent: '#ffd0dc', acc: 'earring', accentC: '#f0cf8e' },
    yz_elder_sea: { g: 'm', age: 'old', hair: 'short', hairC: '#dfe4ee', skin: 2, outfit: '#6f7f9c', accent: '#dbe3f0', acc: 'none', beard: true },
    yz_wicker:    { g: 'm', age: 'mid', hair: 'short', hairC: '#3b2a22', skin: 2, outfit: '#8a6a45', accent: '#f0d5a8', acc: 'headband', accentC: '#c98f3e' },
    yz_wreck:     { g: 'm', age: 'mid', hair: 'messy', hairC: '#4b3a2c', skin: 3, outfit: '#7d7a6a', accent: '#d8d2c2', acc: 'none', beard: true },
    // ---- 回音岛 ----
    hy_granny:    { g: 'f', age: 'old', hair: 'bun', hairC: '#e2e6ef', skin: 1, outfit: '#9c7f9a', accent: '#f2d8e8', acc: 'glasses', accentC: '#8a94ad' },
    hy_baker:     { g: 'm', age: 'mid', hair: 'short', hairC: '#3d2f24', skin: 1, outfit: '#eef2fa', accent: '#9fc0ff', acc: 'hat', accentC: '#ffffff' },
    hy_wellman:   { g: 'm', age: 'old', hair: 'short', hairC: '#d8dde8', skin: 2, outfit: '#66758f', accent: '#cfd9ea', acc: 'blindfold', accentC: '#dfe7f5' },
    hy_woodman:   { g: 'm', age: 'old', hair: 'short', hairC: '#c9ced8', skin: 2, outfit: '#7a8a6b', accent: '#dbe6cf', acc: 'none' },
    hy_apprentice:{ g: 'm', age: 'y', hair: 'messy', hairC: '#4a3626', skin: 0, outfit: '#eaf1fb', accent: '#8fb4ff', acc: 'scarf', accentC: '#ffd6e2' },
    // ---- 倒悬岛 ----
    dx_elder:     { g: 'm', age: 'old', hair: 'topknot', hairC: '#dfe4ee', skin: 1, outfit: '#55688f', accent: '#d5deef', acc: 'glasses', accentC: '#8a94ad' },
    dx_upside:    { g: 'f', age: 'mid', hair: 'bun', hairC: '#2f2a38', skin: 2, outfit: '#4f8a83', accent: '#cdeee6', acc: 'none' },
    dx_traveler:  { g: 'm', age: 'mid', hair: 'short', hairC: '#3d4a5f', skin: 3, outfit: '#5a7fa8', accent: '#cfe1f5', acc: 'scarf', accentC: '#e8d9b8' },
    dx_clockman:  { g: 'm', age: 'mid', hair: 'short', hairC: '#7d8496', skin: 1, outfit: '#6b6f8a', accent: '#d8dcf0', acc: 'glasses', accentC: '#c9a24a' },
    dx_garden:    { g: 'f', age: 'y', hair: 'long', hairC: '#2e2a45', skin: 0, outfit: '#7fa8d8', accent: '#dcecff', acc: 'flower', accentC: '#ff9ec2' },
    // ---- 纸月岛 ----
    zy_lead:      { g: 'f', age: 'y', hair: 'long', hairC: '#3a2a3f', skin: 0, outfit: '#c06a7f', accent: '#ffd6dc', acc: 'pin', accentC: '#ffe2a0' },
    zy_stage:     { g: 'm', age: 'y', hair: 'short', hairC: '#2e3448', skin: 1, outfit: '#5a6f99', accent: '#cdd9f0', acc: 'headband', accentC: '#e6a23c' },
    zy_lantern:   { g: 'f', age: 'y', hair: 'bob', hairC: '#33283f', skin: 0, outfit: '#9a7fd0', accent: '#eadfff', acc: 'flower', accentC: '#ffe2a0' },
    zy_scribe:    { g: 'm', age: 'mid', hair: 'short', hairC: '#3a3327', skin: 1, outfit: '#6a7a95', accent: '#d6deee', acc: 'glasses', accentC: '#8a94ad' },
    zy_patron:    { g: 'm', age: 'old', hair: 'short', hairC: '#d5dae6', skin: 2, outfit: '#5d5a72', accent: '#d8d3e8', acc: 'hat', accentC: '#3d3a52' },
    // ---- 停风港 ----
    tf_sailor:    { g: 'm', age: 'mid', hair: 'short', hairC: '#2f3a4a', skin: 3, outfit: '#3f7fa5', accent: '#cde6f5', acc: 'headband', accentC: '#e8f1fb' },
    tf_fish:      { g: 'f', age: 'mid', hair: 'bun', hairC: '#2c2a33', skin: 2, outfit: '#4f8f9a', accent: '#d2eef0', acc: 'scarf', accentC: '#ffd9c2' },
    tf_lighthouse:{ g: 'm', age: 'old', hair: 'short', hairC: '#dfe4ee', skin: 1, outfit: '#44607f', accent: '#cfdced', acc: 'hat', accentC: '#1f3a5f' },
    tf_boneman:   { g: 'm', age: 'mid', hair: 'messy', hairC: '#4a3f33', skin: 3, outfit: '#7a6f5d', accent: '#e3d8c2', acc: 'none', beard: true },
    tf_salter:    { g: 'm', age: 'mid', hair: 'short', hairC: '#3a3a4a', skin: 3, outfit: '#d5e0ee', accent: '#7fa8d8', acc: 'headband', accentC: '#ffffff' },
    // ---- 遗忘岛 ----
    yw_shopmaster:{ g: 'm', age: 'old', hair: 'short', hairC: '#b9c0d0', skin: 1, outfit: '#5a4f7a', accent: '#d8cff0', acc: 'glasses', accentC: '#c9a24a' },
    yw_tea:       { g: 'm', age: 'y', hair: 'short', hairC: '#2f2c3d', skin: 1, outfit: '#6f8f7f', accent: '#d6efe2', acc: 'scarf', accentC: '#e8d9b8' },
    yw_scholar:   { g: 'm', age: 'mid', hair: 'short', hairC: '#3c3444', skin: 0, outfit: '#6b7ba0', accent: '#d5def0', acc: 'glasses', accentC: '#8a94ad' },
    yw_graver:    { g: 'f', age: 'old', hair: 'bun', hairC: '#e2e6ef', skin: 2, outfit: '#5f6478', accent: '#d5d9e8', acc: 'scarf', accentC: '#c8cfdf' },
    yw_dryer:     { g: 'm', age: 'mid', hair: 'short', hairC: '#3a2f2a', skin: 3, outfit: '#8a7a6a', accent: '#e8dccd', acc: 'none' }
  };

  function hashCode(str) { var h = 0; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 999983; return h; }
  function look(key) {
    var base = LOOKS[key];
    if (base) return base;
    // 没登记的（比如未来新增的 NPC）：按名字哈希生成一套稳定的外观
    var h = hashCode(String(key || '?'));
    var hairStyles = ['short', 'bob', 'long', 'bun', 'pony', 'messy', 'topknot'];
    return {
      g: h % 2 ? 'm' : 'f', age: 'mid', hair: hairStyles[h % hairStyles.length],
      hairC: HAIRS[h % HAIRS.length], skin: h % SKINS.length, outfit: OUTFITS[(h >> 3) % OUTFITS.length],
      accent: '#dbe8ff', acc: ['none', 'headband', 'scarf', 'glasses', 'pin'][(h >> 5) % 5], accentC: '#8fb4ff'
    };
  }

  function shade(hex, amt) {
    // 简单的颜色加深/变浅（amt -1..1）
    var c = hex.replace('#', '');
    if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
    var r = parseInt(c.slice(0, 2), 16), g = parseInt(c.slice(2, 4), 16), b = parseInt(c.slice(4, 6), 16);
    function mix(v) { var t = amt < 0 ? 0 : 255, p = Math.abs(amt); return Math.round(v + (t - v) * p); }
    return '#' + [mix(r), mix(g), mix(b)].map(function (v) { return ('0' + Math.max(0, Math.min(255, v)).toString(16)).slice(-2); }).join('');
  }

  /* ---------- 表情：眼睛 / 眉毛 / 嘴巴 ---------- */
  var EXPRS = {
    neutral:   { eye: 'dot',   brow: 0,    mouth: 'line',  blush: 0 },
    smile:     { eye: 'dot',   brow: -1,   mouth: 'smile', blush: 0.18 },
    happy:     { eye: 'arc',   brow: -2,   mouth: 'open',  blush: 0.34 },
    shy:       { eye: 'dot',   brow: -1,   mouth: 'small', blush: 0.62 },
    angry:     { eye: 'dot',   brow: 'angry', mouth: 'frown', blush: 0 },
    sad:       { eye: 'droop', brow: 'sad', mouth: 'sad',  blush: 0 },
    surprised: { eye: 'wide',  brow: -3,   mouth: 'o',     blush: 0.1 },
    think:     { eye: 'look',  brow: 'think', mouth: 'flat', blush: 0 }
  };

  function eyesSvg(kind) {
    var c = '#25324e';
    if (kind === 'arc') {
      return '<path d="M37 47 Q42 41 47 47" fill="none" stroke="' + c + '" stroke-width="2.6" stroke-linecap="round"/>' +
        '<path d="M53 47 Q58 41 63 47" fill="none" stroke="' + c + '" stroke-width="2.6" stroke-linecap="round"/>';
    }
    if (kind === 'wide') {
      return '<ellipse cx="42" cy="46" rx="4.4" ry="5.2" fill="#ffffff" stroke="' + c + '" stroke-width="1.2"/>' +
        '<ellipse cx="58" cy="46" rx="4.4" ry="5.2" fill="#ffffff" stroke="' + c + '" stroke-width="1.2"/>' +
        '<circle cx="42" cy="46.5" r="2" fill="' + c + '"/><circle cx="58" cy="46.5" r="2" fill="' + c + '"/>';
    }
    if (kind === 'look') {
      return '<ellipse cx="42" cy="46" rx="2.7" ry="3.4" fill="' + c + '"/><ellipse cx="58" cy="46" rx="2.7" ry="3.4" fill="' + c + '"/>' +
        '<circle cx="43.3" cy="45" r="1" fill="#fff"/><circle cx="59.3" cy="45" r="1" fill="#fff"/>' +
        '<path d="M47 43.6 L46.6 41.4 M63 43.6 L63.4 41.4" stroke="' + c + '" stroke-width="2" stroke-linecap="round"/>';
    }
    if (kind === 'droop') {
      return '<path d="M38 45.5 Q42 48.5 46 45.5 M54 45.5 Q58 48.5 62 45.5" fill="none" stroke="' + c + '" stroke-width="2.4" stroke-linecap="round"/>' +
        '<circle cx="42" cy="47.6" r="1.6" fill="' + c + '"/><circle cx="58" cy="47.6" r="1.6" fill="' + c + '"/>';
    }
    return '<ellipse cx="42" cy="46" rx="2.8" ry="3.6" fill="' + c + '"/><ellipse cx="58" cy="46" rx="2.8" ry="3.6" fill="' + c + '"/>' +
      '<circle cx="43.3" cy="44.9" r="1" fill="#fff"/><circle cx="59.3" cy="44.9" r="1" fill="#fff"/>';
  }
  function browsSvg(kind) {
    var c = '#25324e', sw = 2.1;
    if (kind === 'angry') return '<path d="M35.5 36 L46 40" stroke="' + c + '" stroke-width="' + sw + '" stroke-linecap="round"/><path d="M64.5 36 L54 40" stroke="' + c + '" stroke-width="' + sw + '" stroke-linecap="round"/>';
    if (kind === 'sad') return '<path d="M36 38 L46 35.4" stroke="' + c + '" stroke-width="' + sw + '" stroke-linecap="round"/><path d="M64 38 L54 35.4" stroke="' + c + '" stroke-width="' + sw + '" stroke-linecap="round"/>';
    if (kind === 'think') return '<path d="M36 36.4 L46 36" stroke="' + c + '" stroke-width="' + sw + '" stroke-linecap="round"/><path d="M54 37.6 Q59 34 64 34" fill="none" stroke="' + c + '" stroke-width="' + sw + '" stroke-linecap="round"/>';
    var dy = (kind || 0);
    return '<path d="M36 ' + (37 + dy * 0.7) + ' Q41 ' + (35 + dy * 0.7) + ' 46 ' + (37 + dy * 0.7) + '" fill="none" stroke="' + c + '" stroke-width="' + sw + '" stroke-linecap="round"/>' +
      '<path d="M54 ' + (37 + dy * 0.7) + ' Q59 ' + (35 + dy * 0.7) + ' 64 ' + (37 + dy * 0.7) + '" fill="none" stroke="' + c + '" stroke-width="' + sw + '" stroke-linecap="round"/>';
  }
  function mouthSvg(kind) {
    var c = '#25324e', lip = '#8a3a3a';
    if (kind === 'smile') return '<path d="M44 57 Q50 62.6 56 57" fill="none" stroke="' + c + '" stroke-width="2.2" stroke-linecap="round"/>';
    if (kind === 'open') return '<path d="M43.5 56.4 Q50 66.4 56.5 56.4 Z" fill="' + lip + '" stroke="' + c + '" stroke-width="1.4" stroke-linejoin="round"/><path d="M46 60.6 Q50 62.6 54 60.6" fill="none" stroke="#ffb3b3" stroke-width="2" stroke-linecap="round"/>';
    if (kind === 'small') return '<path d="M47 58 Q50 60.6 53 58" fill="none" stroke="' + c + '" stroke-width="2.2" stroke-linecap="round"/>';
    if (kind === 'frown') return '<path d="M45 61 Q50 56 55 61" fill="none" stroke="' + c + '" stroke-width="2.2" stroke-linecap="round"/>';
    if (kind === 'sad') return '<path d="M45.5 60.6 Q50 56.6 54.5 60.6" fill="none" stroke="' + c + '" stroke-width="2.1" stroke-linecap="round"/>';
    if (kind === 'o') return '<ellipse cx="50" cy="59" rx="3" ry="3.8" fill="' + lip + '" stroke="' + c + '" stroke-width="1.3"/>';
    if (kind === 'flat') return '<path d="M46 59 L53.5 58.4" fill="none" stroke="' + c + '" stroke-width="2.1" stroke-linecap="round"/>';
    return '<path d="M46 58.2 Q50 59.6 54 58.2" fill="none" stroke="' + c + '" stroke-width="2" stroke-linecap="round"/>';
  }

  /* ---------- 头像主体 ---------- */
  function avatar(key, expr, opts) {
    opts = opts || {};
    expr = expr || 'neutral';
    var E = EXPRS[expr] || EXPRS.neutral;
    var L = look(key);
    var skin = SKINS[L.skin != null ? L.skin : 1];
    var skinD = shade(skin, -0.14);
    var hair = L.hairC || '#2f3b52';
    var hairD = shade(hair, -0.25);
    var outfit = L.outfit || '#3f7fc4';
    var outfitD = shade(outfit, -0.22);
    var accent = L.accent || '#dbe8ff';
    var accentC = L.accentC || '#f0cf8e';
    var g = L.g || 'm', age = L.age || 'mid', style = L.hair || 'short';
    var n = ++uid;
    var bg1 = opts.bg1 || shade(accent, 0.45), bg2 = opts.bg2 || shade(outfit, 0.5);

    var out = '<svg class="avatar-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">';
    out += '<defs><linearGradient id="avbg' + n + '" x1="0" y1="0" x2="0.6" y2="1">' +
      '<stop offset="0" stop-color="' + bg1 + '"/><stop offset="1" stop-color="' + bg2 + '"/></linearGradient></defs>';
    out += '<rect width="100" height="100" fill="url(#avbg' + n + ')"/>';
    out += '<circle cx="62" cy="24" r="26" fill="#ffffff" opacity=".22"/>';
    out += '<circle cx="20" cy="86" r="22" fill="' + outfit + '" opacity=".12"/>';

    // 后发（长发 / 波波头 / 马尾 / 发髻）
    if (style === 'long') {
      out += '<path d="M25 44 C21 22 35 12 50 12 C65 12 79 22 75 44 L80 78 C72 84 64 78 61 64 L39 64 C36 78 28 84 20 78 Z" fill="' + hair + '"/>';
    } else if (style === 'bob') {
      out += '<path d="M26 44 C23 21 36 13 50 13 C64 13 77 21 74 44 L76 64 C68 69 61 63 58 56 L42 56 C39 63 32 69 24 64 Z" fill="' + hair + '"/>';
    } else if (style === 'pony') {
      out += '<path d="M70 28 C84 30 88 48 80 66 C78 56 74 50 70 46 Z" fill="' + hair + '"/>';
    } else if (style === 'bun') {
      out += '<circle cx="50" cy="12" r="9.5" fill="' + hair + '"/><circle cx="50" cy="12" r="9.5" fill="none" stroke="' + hairD + '" stroke-width="1" opacity=".5"/>';
    } else if (style === 'topknot') {
      out += '<circle cx="50" cy="12.5" r="6.8" fill="' + hair + '"/><rect x="45" y="17" width="10" height="3.4" rx="1.6" fill="' + hairD + '"/>';
    }

    // 身体 / 衣领
    out += '<path d="M10 100 C10 82 25 74 40 71 L60 71 C75 74 90 82 90 100 Z" fill="' + outfit + '"/>';
    out += '<path d="M10 100 C10 88 18 80 28 76 L32 100 Z" fill="' + outfitD + '" opacity=".55"/>';
    out += '<path d="M40 71 L50 84 L60 71 L56 69 L50 76 L44 69 Z" fill="#ffffff" opacity=".9"/>';
    out += '<path d="M42 72 L50 82 L58 72" fill="none" stroke="' + accent + '" stroke-width="2.2" stroke-linejoin="round"/>';

    // 脖子 + 头 + 耳朵
    out += '<rect x="44" y="61" width="12" height="12" rx="4.5" fill="' + skinD + '"/>';
    out += '<ellipse cx="30" cy="47" rx="3.6" ry="4.8" fill="' + skin + '"/><ellipse cx="70" cy="47" rx="3.6" ry="4.8" fill="' + skin + '"/>';
    out += '<ellipse cx="50" cy="43" rx="20" ry="22" fill="' + skin + '"/>';
    if (age === 'old') out += '<path d="M41 53 q2 3.4 4.4 1.2 M59 53 q-2 3.4 -4.4 1.2" fill="none" stroke="' + skinD + '" stroke-width="1.1" stroke-linecap="round" opacity=".7"/>';

    // 前发
    if (style === 'short') {
      out += '<path d="M29 43 C28 24 39 16 50 16 C62 16 72 24 71 43 C67 34 61 30 55 33 C50 26 41 28 36 35 C33.6 37.6 31 40 29 43 Z" fill="' + hair + '"/>';
    } else if (style === 'messy') {
      out += '<path d="M28 43 C27 26 39 16 50 16 C62 16 73 25 72 43 C68 36 63 32 58 35 C56 28 49 26 45 32 C40 27 34 32 31 39 Z" fill="' + hair + '"/>' +
        '<path d="M40 17 L43 10 L47 16 L52 9 L56 16 L62 12 L62 19 Z" fill="' + hair + '"/>';
    } else if (style === 'bob') {
      out += '<path d="M27 45 C27 24 38 15 50 15 C62 15 73 24 73 45 C68 36 63 32 57 34 C51 28 42 29 36 36 C33 39 30 42 27 45 Z" fill="' + hair + '"/>';
    } else if (style === 'long') {
      out += '<path d="M27 45 C26 24 38 15 50 15 C62 15 74 24 73 45 C69 34 61 29 53 34 C48 29 39 31 35 38 C32 40 29 42 27 45 Z" fill="' + hair + '"/>';
    } else if (style === 'bun' || style === 'topknot') {
      out += '<path d="M29 43 C28 24 39 16 50 16 C62 16 72 24 71 43 C64 31 56 28 50 28 C44 28 36 31 29 43 Z" fill="' + hair + '"/>';
    } else if (style === 'pony') {
      out += '<path d="M29 43 C28 24 39 16 50 16 C62 16 72 24 71 43 C65 33 58 30 52 33 C46 28 38 30 34 37 C32 39 30 41 29 43 Z" fill="' + hair + '"/>';
    } else if (style === 'bald') {
      out += '<path d="M28 44 C26 36 29 29 34 26 C31 33 31 40 32 47 Z" fill="' + hair + '" opacity=".85"/>' +
        '<path d="M72 44 C74 36 71 29 66 26 C69 33 69 40 68 47 Z" fill="' + hair + '" opacity=".85"/>';
    }

    // 胡子
    if (L.beard) out += '<path d="M38 54 Q50 64 62 54 Q61 69 50 73 Q39 69 38 54 Z" fill="' + hair + '" opacity=".92"/>';

    // 五官
    out += eyesSvg(E.eye);
    out += browsSvg(E.brow);
    if (E.blush > 0) {
      out += '<ellipse cx="38.5" cy="54" rx="5.4" ry="3" fill="#ff8c9c" opacity="' + E.blush + '"/>' +
        '<ellipse cx="61.5" cy="54" rx="5.4" ry="3" fill="#ff8c9c" opacity="' + E.blush + '"/>';
    }
    if (L.beard) out += mouthSvg(E.mouth);
    else out += mouthSvg(E.mouth);
    out += '<path d="M50 49.4 L49.2 52.6 L50.8 52.6" fill="none" stroke="' + skinD + '" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>';

    // 配饰
    if (L.acc === 'glasses') {
      out += '<circle cx="42" cy="46" r="6.4" fill="#ffffff" opacity=".2" stroke="' + (accentC || '#4a5a78') + '" stroke-width="1.6"/>' +
        '<circle cx="58" cy="46" r="6.4" fill="#ffffff" opacity=".2" stroke="' + (accentC || '#4a5a78') + '" stroke-width="1.6"/>' +
        '<path d="M48.4 46 L51.6 46" stroke="' + (accentC || '#4a5a78') + '" stroke-width="1.6"/>';
    } else if (L.acc === 'blindfold') {
      out += '<rect x="28" y="41" width="44" height="10" rx="4.6" fill="' + accentC + '" stroke="#a7b6cf" stroke-width="1.2"/>' +
        '<path d="M28 45 L22 43 M72 45 L78 43" stroke="#a7b6cf" stroke-width="1.6" stroke-linecap="round"/>';
    } else if (L.acc === 'headband') {
      out += '<path d="M29.5 31.5 Q50 24.5 70.5 31.5 L70.5 37 Q50 30.5 29.5 37 Z" fill="' + (accentC || '#2f6fe4') + '"/>';
    } else if (L.acc === 'hat') {
      out += '<path d="M28 30 C28 17 39 11 50 11 C61 11 72 17 72 30 Z" fill="' + (accentC || '#fff') + '" stroke="' + shade(accentC || '#ffffff', -0.2) + '" stroke-width="1.2"/>' +
        '<rect x="25" y="28" width="50" height="6.4" rx="3.2" fill="' + shade(accentC || '#ffffff', -0.12) + '"/>';
    } else if (L.acc === 'flower') {
      var fx = 67, fy = 27;
      out += '<g>' + [0, 72, 144, 216, 288].map(function (a) {
        var r = a * Math.PI / 180;
        return '<circle cx="' + (fx + Math.cos(r) * 4.2).toFixed(1) + '" cy="' + (fy + Math.sin(r) * 4.2).toFixed(1) + '" r="3.3" fill="' + (accentC || '#ff9ec2') + '"/>';
      }).join('') + '<circle cx="' + fx + '" cy="' + fy + '" r="2.6" fill="#ffe2a0"/></g>';
    } else if (L.acc === 'pin') {
      out += '<path d="M59 24 L72 28" stroke="' + (accentC || '#ffe2a0') + '" stroke-width="2.4" stroke-linecap="round"/>' +
        '<circle cx="73" cy="28.4" r="3" fill="' + (accentC || '#ffe2a0') + '"/>';
    } else if (L.acc === 'bunpin') {
      out += '<path d="M42 15 L58 10" stroke="' + (accentC || '#f0cf8e') + '" stroke-width="2.2" stroke-linecap="round"/>' +
        '<circle cx="59" cy="9.6" r="2.8" fill="' + (accentC || '#f0cf8e') + '"/>';
    } else if (L.acc === 'scarf') {
      out += '<path d="M37 69 Q50 78 63 69 L66 79 Q50 88 34 79 Z" fill="' + (accentC || '#e8f1fb') + '"/>' +
        '<path d="M56 78 L62 90 L55 88 Z" fill="' + (accentC || '#e8f1fb') + '" opacity=".9"/>';
    } else if (L.acc === 'earring') {
      out += '<circle cx="71.4" cy="53.4" r="2.4" fill="' + (accentC || '#f0cf8e') + '"/>';
    }

    out += '</svg>';
    return out;
  }

  /* ---------- 表情气泡（小 SVG 图标） ---------- */
  var EMOTES = {
    heart:   '<path d="M12 20 C5 15 3 11 5 8 C7 5.4 10.6 6 12 9 C13.4 6 17 5.4 19 8 C21 11 19 15 12 20 Z" fill="#ff6b8a"/>',
    note:    '<path d="M10 16 L10 6 L18 4 L18 13" fill="none" stroke="#3f7fe8" stroke-width="2.2" stroke-linecap="round"/><circle cx="8" cy="16.6" r="2.6" fill="#3f7fe8"/><circle cx="16" cy="13.6" r="2.6" fill="#3f7fe8"/>',
    anger:   '<path d="M8.5 5.5 Q10.5 10 14.5 8.5 M19 15.5 Q17 11 13 12.5 M5.5 15.5 Q9.5 14 8 10 M12.5 8 Q14 12 18.5 10.5" fill="none" stroke="#e05252" stroke-width="2.2" stroke-linecap="round"/>',
    sweat:   '<path d="M12 3 C9 8 7 10.6 7 13.4 C7 16.4 9.2 18.6 12 18.6 C14.8 18.6 17 16.4 17 13.4 C17 10.6 15 8 12 3 Z" fill="#6fb6f2"/><path d="M10 13.6 Q10.4 15.6 12 16" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>',
    question:'<text x="12" y="18" text-anchor="middle" font-size="17" font-weight="700" fill="#3f7fe8" font-family="Arial,sans-serif">?</text>',
    exclaim: '<text x="12" y="18" text-anchor="middle" font-size="17" font-weight="700" fill="#f08a3c" font-family="Arial,sans-serif">!</text>',
    sparkle: '<path d="M12 3 L14 9.6 L20.5 12 L14 14.4 L12 21 L10 14.4 L3.5 12 L10 9.6 Z" fill="#f3c14b"/><circle cx="18.5" cy="5.5" r="1.4" fill="#ffd978"/>',
    dots:    '<circle cx="6" cy="12" r="2" fill="#6b86b8"/><circle cx="12" cy="12" r="2" fill="#6b86b8"/><circle cx="18" cy="12" r="2" fill="#6b86b8"/>',
    star:    '<path d="M12 3.4 L14.6 9 L20.8 9.8 L16.2 14 L17.4 20.2 L12 17.2 L6.6 20.2 L7.8 14 L3.2 9.8 L9.4 9 Z" fill="#f3c14b"/>'
  };
  function emote(type) {
    return '<svg viewBox="0 0 24 24" class="emote-svg" aria-hidden="true">' + (EMOTES[type] || EMOTES.sparkle) + '</svg>';
  }

  /* ---------- 表情映射 & 人物卡上的「互动表情」 ---------- */
  var TOPIC_EXPR = { chat: 'smile', ask: 'think', local: 'happy' };
  var REACTIONS = {
    praise:   { name: '夸一句', expr: 'happy',     emote: 'note',    lines: ['被这么一夸，眉眼都舒展开了。', '「……你这么说，我可要当真了。」'] },
    tease:    { name: '逗一下', expr: 'shy',       emote: 'heart',   lines: ['被逗得别过脸去，耳根有点红。', '「少来。」嘴上这么说，嘴角却没压住。'] },
    sorry:    { name: '道个歉', expr: 'sad',       emote: 'sweat',   lines: ['垂下眼睛，轻轻说了声「没事」。', '愣了一下，摆摆手，脸色缓和下来。'] },
    surprise: { name: '吓一跳', expr: 'surprised', emote: 'exclaim', lines: ['冷不防被吓了一跳，眼睛瞪得溜圆。', '「你干嘛！」——话没说完自己先笑了。'] },
    angry:    { name: '惹生气', expr: 'angry',     emote: 'anger',   lines: ['眉头一皱，抱着胳膊不理你了。', '瞪了你一眼——哄两句就好了。'] },
    think:    { name: '出个谜', expr: 'think',     emote: 'question',lines: ['歪着头想了半天，还没想明白。', '「这个嘛……」托着下巴认真思考起来。'] }
  };
  var REACT_ORDER = ['praise', 'tease', 'sorry', 'surprise', 'angry', 'think'];

  window.CharArt = {
    avatar: avatar,
    look: look,
    emote: emote,
    exprOf: function (topic) { return TOPIC_EXPR[topic] || 'neutral'; },
    reactions: REACTIONS,
    reactionOrder: REACT_ORDER
  };
})();
