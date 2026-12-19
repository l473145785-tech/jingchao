/* 镜岛场景美术：全部为内联 SVG 插画（矢量、轻量、离线可用）
 * 每个岛：一张「岛图」overview（400x520）+ 各地点场景（400x300）。
 * 热点坐标写在 data/islandPlaces.js 的 x/y（百分比），与这里画的元素大致对齐。
 */
(function () {
  var G = window.GameData = window.GameData || {};
  var B = {};

  /* ---------------- 基础构件 ---------------- */
  function Art(prefix, vb) {
    var defs = '', n = 0;
    return {
      lin: function (a, b, c) {
        var id = prefix + '_' + (++n);
        defs += '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/>' +
          (c ? '<stop offset=".56" stop-color="' + c + '"/>' : '') + '<stop offset="1" stop-color="' + b + '"/></linearGradient>';
        return 'url(#' + id + ')';
      },
      linx: function (a, b, c) {
        var id = prefix + '_' + (++n);
        defs += '<linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + a + '"/>' +
          (c ? '<stop offset=".5" stop-color="' + c + '"/>' : '') + '<stop offset="1" stop-color="' + b + '"/></linearGradient>';
        return 'url(#' + id + ')';
      },
      rad: function (inner, outer) {
        var id = prefix + '_' + (++n);
        defs += '<radialGradient id="' + id + '"><stop offset="0" stop-color="' + inner + '"/><stop offset="1" stop-color="' + outer + '" stop-opacity="0"/></radialGradient>';
        return 'url(#' + id + ')';
      },
      out: function (body) {
        return '<svg class="scene-svg" viewBox="' + vb + '" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>' + defs + '</defs>' + body + '</svg>';
      }
    };
  }
  function rnd(seed) { var s = seed % 233280; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  function stars(seed, n, maxY, color, op) {
    var r = rnd(seed), o = '';
    for (var i = 0; i < n; i++) o += '<circle cx="' + (r() * 400).toFixed(1) + '" cy="' + (r() * maxY).toFixed(1) + '" r="' + (0.5 + r() * 1.3).toFixed(1) + '" fill="' + color + '" opacity="' + ((op || .65) * (0.45 + r() * 0.55)).toFixed(2) + '"/>';
    return o;
  }
  function glow(x, y, r, color, op, cls) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + color + '" opacity="' + (op == null ? .3 : op) + '" class="' + (cls || 'sc-soft') + '"/>';
  }
  function lantern(x, y, s, c1, c2, gc) {
    return '<g>' + (gc ? glow(x, y, 30 * s, gc, .32) : '') +
      '<line x1="' + x + '" y1="' + (y - 22 * s) + '" x2="' + x + '" y2="' + (y - 11 * s) + '" stroke="' + c2 + '" stroke-width="' + (1.2 * s) + '"/>' +
      '<ellipse cx="' + x + '" cy="' + y + '" rx="' + (8.5 * s) + '" ry="' + (11 * s) + '" fill="' + c1 + '" class="sc-flick"/>' +
      '<ellipse cx="' + x + '" cy="' + y + '" rx="' + (3.6 * s) + '" ry="' + (10 * s) + '" fill="none" stroke="' + c2 + '" stroke-width="' + (1 * s) + '" opacity=".5"/>' +
      '<rect x="' + (x - 5 * s) + '" y="' + (y - 14.2 * s) + '" width="' + (10 * s) + '" height="' + (3 * s) + '" rx="' + (1.2 * s) + '" fill="' + c2 + '"/>' +
      '<rect x="' + (x - 4 * s) + '" y="' + (y + 11 * s) + '" width="' + (8 * s) + '" height="' + (2.4 * s) + '" rx="' + s + '" fill="' + c2 + '"/>' +
      '<line x1="' + x + '" y1="' + (y + 13.4 * s) + '" x2="' + x + '" y2="' + (y + 21 * s) + '" stroke="' + c2 + '" stroke-width="' + (1.2 * s) + '"/></g>';
  }
  function person(x, y, s, body, head, cloak) {
    return '<g><ellipse cx="' + x + '" cy="' + y + '" rx="' + (11 * s) + '" ry="' + (2.6 * s) + '" fill="#000" opacity=".3"/>' +
      (cloak ? '<path d="M' + (x - 9 * s) + ' ' + y + ' L' + (x - 10 * s) + ' ' + (y - 22 * s) + ' Q' + x + ' ' + (y - 30 * s) + ' ' + (x + 10 * s) + ' ' + (y - 22 * s) + ' L' + (x + 9 * s) + ' ' + y + ' Z" fill="' + cloak + '"/>' : '') +
      '<path d="M' + (x - 7 * s) + ' ' + y + ' L' + (x - 5.5 * s) + ' ' + (y - 25 * s) + ' Q' + x + ' ' + (y - 31 * s) + ' ' + (x + 5.5 * s) + ' ' + (y - 25 * s) + ' L' + (x + 7 * s) + ' ' + y + ' Z" fill="' + body + '"/>' +
      '<circle cx="' + x + '" cy="' + (y - 36 * s) + '" r="' + (5.4 * s) + '" fill="' + (head || body) + '"/></g>';
  }
  function roof(x, y, w, h, fill) {
    return '<path d="M' + (x - 7) + ' ' + (y + 3) + ' Q' + (x + 3) + ' ' + (y - 1) + ' ' + (x + w * .2) + ' ' + y + ' L' + (x + w * .36) + ' ' + (y - h) + ' L' + (x + w * .64) + ' ' + (y - h) + ' L' + (x + w * .8) + ' ' + y + ' Q' + (x + w - 3) + ' ' + (y - 1) + ' ' + (x + w + 7) + ' ' + (y + 3) + ' L' + (x + w + 2) + ' ' + (y + 6) + ' L' + (x - 2) + ' ' + (y + 6) + ' Z" fill="' + fill + '"/>';
  }
  function building(x, y, w, h, fill, win, cols, rows, op) {
    var o = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '"/>';
    if (win) {
      cols = cols || 3; rows = rows || 4;
      var gw = w / cols, gh = h / rows;
      for (var i = 0; i < cols; i++) for (var j = 0; j < rows; j++) {
        if (((i * 5 + j * 11 + Math.round(x + y)) % 6) === 0) continue;
        o += '<rect x="' + (x + gw * (i + .26)).toFixed(1) + '" y="' + (y + gh * (j + .24)).toFixed(1) + '" width="' + (gw * .46).toFixed(1) + '" height="' + (gh * .44).toFixed(1) + '" fill="' + win + '" opacity="' + (op || .82) + '"/>';
      }
    }
    return o;
  }
  function water(y, h, fill, line, op, n) {
    var o = '<rect x="0" y="' + y + '" width="400" height="' + h + '" fill="' + fill + '"/>';
    if (line) {
      var r = rnd(Math.round(y * 17 + 13));
      for (var i = 0; i < (n || 12); i++) {
        var yy = y + 5 + r() * (h - 12), xx = r() * 350, len = 26 + r() * 90;
        o += '<path d="M' + xx.toFixed(1) + ' ' + yy.toFixed(1) + ' q' + (len / 4).toFixed(1) + ' -2.6 ' + (len / 2).toFixed(1) + ' 0 t' + (len / 2).toFixed(1) + ' 0" fill="none" stroke="' + line + '" stroke-width="1.1" opacity="' + ((op || .3) * (0.6 + r() * 0.6)).toFixed(2) + '"/>';
      }
    }
    return o;
  }
  function arch(x, y, w, h, fill, op) {
    return '<path d="M' + x + ' ' + (y + h) + ' L' + x + ' ' + (y + w / 2) + ' Q' + x + ' ' + y + ' ' + (x + w / 2) + ' ' + y + ' Q' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + w / 2) + ' L' + (x + w) + ' ' + (y + h) + ' Z" fill="' + fill + '"' + (op ? ' opacity="' + op + '"' : '') + '/>';
  }
  function fog(y, color, op, w, h) {
    return '<rect x="-20" y="' + y + '" width="440" height="' + (h || 26) + '" rx="13" fill="' + color + '" opacity="' + (op || .25) + '" class="sc-soft"/>';
  }
  function bunting(x1, x2, y, sag, cols, n) {
    var o = '<path d="M' + x1 + ' ' + y + ' Q' + ((x1 + x2) / 2) + ' ' + (y + sag) + ' ' + x2 + ' ' + y + '" fill="none" stroke="rgba(90,60,50,.6)" stroke-width="1"/>';
    for (var i = 1; i < n; i++) {
      var t = i / n, x = x1 + (x2 - x1) * t, yy = y + sag * 2 * t * (1 - t) * 2;
      o += '<path d="M' + (x - 5) + ' ' + yy.toFixed(1) + ' L' + (x + 5) + ' ' + yy.toFixed(1) + ' L' + x + ' ' + (yy + 11).toFixed(1) + ' Z" fill="' + cols[i % cols.length] + '" opacity=".9"/>';
    }
    return o;
  }
  function figureRow(y, n, color, op, seed) {
    var r = rnd(seed || 7), o = '';
    for (var i = 0; i < n; i++) {
      var x = 20 + r() * 360, s = .55 + r() * .35;
      o += '<g opacity="' + (op || .8) + '"><circle cx="' + x.toFixed(0) + '" cy="' + (y - 13 * s).toFixed(0) + '" r="' + (5.2 * s).toFixed(1) + '" fill="' + color + '"/><path d="M' + (x - 7 * s).toFixed(0) + ' ' + y + ' Q' + x.toFixed(0) + ' ' + (y - 17 * s).toFixed(0) + ' ' + (x + 7 * s).toFixed(0) + ' ' + y + ' Z" fill="' + color + '"/></g>';
    }
    return o;
  }
  function ribbon(x, y, w, h, fill, op) {
    return '<path d="M' + x + ' ' + y + ' q' + (w / 4) + ' -' + h + ' ' + (w / 2) + ' 0 t' + (w / 2) + ' 0" fill="none" stroke="' + fill + '" stroke-width="1.3" opacity="' + (op || .45) + '"/>';
  }
  function steam(x, y, s, color) {
    return '<g fill="none" stroke="' + color + '" stroke-width="' + (2 * s) + '" opacity=".34" class="sc-soft2">' +
      '<path d="M' + x + ' ' + y + ' q' + (-8 * s) + ' ' + (-12 * s) + ' 0 ' + (-22 * s) + ' t' + (4 * s) + ' ' + (-22 * s) + '"/>' +
      '<path d="M' + (x + 10 * s) + ' ' + y + ' q' + (8 * s) + ' ' + (-14 * s) + ' 0 ' + (-24 * s) + ' t' + (-4 * s) + ' ' + (-20 * s) + '"/></g>';
  }
  function cloud(x, y, w, color, op) {
    return '<g fill="' + color + '" opacity="' + (op || .25) + '" class="sc-soft"><ellipse cx="' + x + '" cy="' + y + '" rx="' + w + '" ry="' + (w * .22) + '"/><ellipse cx="' + (x + w * .5) + '" cy="' + (y - w * .1) + '" rx="' + (w * .6) + '" ry="' + (w * .2) + '"/><ellipse cx="' + (x - w * .55) + '" cy="' + (y + w * .04) + '" rx="' + (w * .55) + '" ry="' + (w * .16) + '"/></g>';
  }
  function moonShape(x, y, r, fill, glowColor, op) {
    return glow(x, y, r * 2.6, glowColor || fill, .26) + '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"/>' +
      '<circle cx="' + (x - r * .28) + '" cy="' + (y - r * .18) + '" r="' + (r * .16) + '" fill="#000" opacity=".07"/>' +
      '<circle cx="' + (x + r * .3) + '" cy="' + (y + r * .22) + '" r="' + (r * .1) + '" fill="#000" opacity=".06"/>' +
      '<circle cx="' + (x + r * .05) + '" cy="' + (y - r * .42) + '" r="' + (r * .07) + '" fill="#000" opacity=".05"/>';
  }

  /* ======================================================================
     1 永昼岛 —— 不夜的港，灯与宵夜
     ====================================================================== */
  function yzOverview() {
    var a = Art('yzo', '0 0 400 520');
    var sky = a.lin('#070b1e', '#151a3a', '#3d2136');
    var sea = a.lin('#0a1428', '#04070f');
    var b = '<rect width="400" height="520" fill="' + sky + '"/>' + stars(11, 48, 250, '#f4e2b8', .7);
    b += glow(216, 140, 160, '#e8a64a', .26);
    b += '<path d="M0 342 Q70 302 130 332 T250 324 T400 340 L400 384 L0 384 Z" fill="#0b1020" opacity=".92"/>';
    // 灯楼
    b += '<rect x="198" y="150" width="38" height="200" fill="#0d1226"/>';
    b += roof(188, 172, 58, 16, '#0a0e1f') + roof(184, 218, 66, 16, '#0b1022') + roof(180, 266, 74, 16, '#0c1124');
    b += building(204, 184, 26, 150, 'rgba(0,0,0,0)', '#f2b458', 1, 7, .9);
    b += '<line x1="217" y1="92" x2="217" y2="116" stroke="#e6bd77" stroke-width="2"/>' + lantern(217, 140, 2.3, '#f6b24a', '#f8e0a8', '#f0a63c');
    // 左侧夜市
    b += '<rect x="0" y="332" width="176" height="48" fill="#0c1020"/>';
    var i, sx;
    for (i = 0; i < 3; i++) {
      sx = 10 + i * 54;
      b += '<rect x="' + sx + '" y="320" width="46" height="46" fill="#141226"/>' + roof(sx - 5, 322, 56, 13, i % 2 ? '#5a2530' : '#4a371f') + lantern(sx + 23, 300, .8, '#f2a94a', '#f7dfaa', '#f09a3a');
    }
    // 右侧后巷
    b += '<rect x="262" y="234" width="68" height="150" fill="#0d1124"/>' + roof(255, 238, 82, 18, '#0a0d1e') + building(270, 264, 52, 102, 'rgba(0,0,0,0)', '#f0a44c', 2, 4, .82);
    b += '<rect x="336" y="272" width="64" height="112" fill="#0c1022"/>' + roof(330, 278, 76, 16, '#090c1b');
    b += lantern(303, 302, 1.0, '#e65a4a', '#ffd9a0', '#e05040') + lantern(358, 318, .85, '#e65a4a', '#ffd9a0', '#e05040');
    // 暗渠口
    b += '<path d="M146 520 L146 470 Q186 428 226 470 L226 520 Z" fill="#03050b"/>' + glow(186, 488, 48, '#5d8fd6', .2);
    for (i = 0; i < 6; i++) b += '<circle cx="' + (162 + i * 10) + '" cy="' + (464 + (i % 2) * 9) + '" r="2.2" fill="#ffe2a0" opacity=".85" class="sc-flick"/>';
    // 海面
    b += water(434, 90, sea, '#3a5a8a', .34);
    b += '<rect x="198" y="442" width="38" height="3" fill="#e9a54b" opacity=".35"/><rect x="206" y="456" width="22" height="2.5" fill="#e9a54b" opacity=".28"/><rect x="212" y="468" width="10" height="2" fill="#e9a54b" opacity=".22"/>';
    // 一串灯
    b += '<path d="M0 290 Q100 268 196 294" fill="none" stroke="#3a3248" stroke-width="1.2"/>';
    for (i = 0; i < 7; i++) {
      var t = i / 6, lx = t * 190, ly = 290 - 20 * Math.sin(Math.PI * t) + 12;
      b += glow(lx, ly, 10, '#f6a23a', .24) + '<circle cx="' + lx.toFixed(0) + '" cy="' + ly.toFixed(0) + '" r="3" fill="#f6b24a" class="sc-flick"/>';
    }
    return a.out(b);
  }

  function yztTower() {
    var a = Art('yzt', '0 0 400 300');
    var bg = a.lin('#150e0a', '#241710', '#0a0706');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    b += glow(258, 122, 170, '#e89a3c', .3) + glow(258, 122, 80, '#ffd68a', .28);
    // 梁与吊链
    b += '<rect x="0" y="0" width="400" height="20" fill="#0a0705"/><rect x="70" y="20" width="9" height="90" fill="#17100b"/><rect x="320" y="20" width="9" height="70" fill="#17100b"/>';
    b += '<line x1="258" y1="20" x2="258" y2="86" stroke="#9a7a48" stroke-width="3"/><line x1="228" y1="20" x2="244" y2="96" stroke="#6a5432" stroke-width="1.4"/><line x1="288" y1="20" x2="272" y2="96" stroke="#6a5432" stroke-width="1.4"/>';
    // 大灯
    b += '<circle cx="258" cy="126" r="74" fill="none" stroke="#c9a15f" stroke-width="1.6" opacity=".45"/><circle cx="258" cy="126" r="88" fill="none" stroke="#c9a15f" stroke-width="1" opacity=".25"/>';
    for (var k = 0; k < 16; k++) {
      var an = k * Math.PI / 8;
      b += '<line x1="' + (258 + 74 * Math.cos(an)).toFixed(1) + '" y1="' + (126 + 74 * Math.sin(an)).toFixed(1) + '" x2="' + (258 + 80 * Math.cos(an)).toFixed(1) + '" y2="' + (126 + 80 * Math.sin(an)).toFixed(1) + '" stroke="#c9a15f" stroke-width="1.2" opacity=".55"/>';
    }
    b += lantern(258, 126, 3.3, '#f6b04a', '#ffe3ab', '#f2a03c');
    b += '<path d="M232 156 Q258 176 284 156" fill="none" stroke="#c9a15f" stroke-width="2" opacity=".5"/>';
    // 左侧油架
    b += '<rect x="8" y="86" width="92" height="6" fill="#2a1c12"/><rect x="8" y="150" width="92" height="6" fill="#2a1c12"/>';
    for (k = 0; k < 4; k++) b += '<ellipse cx="' + (24 + k * 21) + '" cy="' + (72 + (k % 2) * 3) + '" rx="8" ry="11" fill="#3d2a1a"/><rect x="' + (20 + k * 21) + '" y="' + (57 + (k % 2) * 3) + '" width="8" height="4" fill="#6b4b2a"/>';
    for (k = 0; k < 4; k++) if (k !== 2) b += '<ellipse cx="' + (24 + k * 21) + '" cy="' + (137 + (k % 2) * 2) + '" rx="8" ry="11" fill="#35251a"/><rect x="' + (20 + k * 21) + '" y="' + (122 + (k % 2) * 2) + '" width="8" height="4" fill="#6b4b2a"/>';
    // 守灯的老仆
    b += person(96, 232, 1.45, '#2d2019', '#4a3526', '#3b2820');
    b += '<line x1="120" y1="190" x2="138" y2="202" stroke="#4a3526" stroke-width="3"/>' + glow(142, 202, 16, '#ffcf7a', .4) + '<circle cx="142" cy="202" r="5" fill="#ffd98a" class="sc-flick"/>';
    // 地板
    b += '<rect x="0" y="236" width="400" height="64" fill="#1c120c"/><path d="M0 252 H400 M0 272 H400" stroke="#2a1b11" stroke-width="1.2"/>';
    // 总闸 + 旧账
    b += '<rect x="184" y="226" width="64" height="10" fill="#33231a"/><rect x="192" y="232" width="6" height="22" fill="#33231a"/><rect x="234" y="232" width="6" height="22" fill="#33231a"/>';
    b += '<rect x="198" y="214" width="34" height="12" rx="1.5" fill="#d9c39a" transform="rotate(-4 215 220)"/><rect x="202" y="210" width="34" height="12" rx="1.5" fill="#c9b082" transform="rotate(3 219 216)"/><path d="M206 214 h20 M206 217 h14" stroke="#6a5432" stroke-width="1" transform="rotate(3 219 216)"/>';
    b += '<rect x="262" y="196" width="10" height="40" fill="#3a271a"/><circle cx="267" cy="194" r="7" fill="#5a3d24"/>';
    // 右侧梯子与光斑
    b += '<line x1="352" y1="60" x2="342" y2="240" stroke="#3d2a1b" stroke-width="4"/><line x1="374" y1="60" x2="364" y2="240" stroke="#3d2a1b" stroke-width="4"/>';
    for (k = 0; k < 6; k++) b += '<line x1="' + (350 - k * 1.6) + '" y1="' + (84 + k * 26) + '" x2="' + (372 - k * 1.6) + '" y2="' + (84 + k * 26) + '" stroke="#3d2a1b" stroke-width="3"/>';
    for (k = 0; k < 9; k++) b += '<circle cx="' + (150 + (k * 37) % 210) + '" cy="' + (70 + (k * 53) % 150) + '" r="1.6" fill="#ffd98a" opacity=".5" class="sc-flick"/>';
    return a.out(b);
  }

  function yztMarket() {
    var a = Art('yzm', '0 0 400 300');
    var bg = a.lin('#0d1030', '#1c1540', '#2c1a30');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>' + stars(23, 20, 120, '#f2dfb0', .5);
    // 远处楼群
    b += '<path d="M0 120 L36 120 L36 96 L64 96 L64 122 L108 122 L108 104 L140 104 L140 130 L400 130 L400 300 L0 300 Z" fill="#0c0d22" opacity=".85"/>';
    // 灯串
    b += '<path d="M0 44 Q100 66 200 46 T400 52" fill="none" stroke="#3c3556" stroke-width="1.3"/>';
    for (var i = 0; i < 13; i++) {
      var t = i / 12, x = t * 400, y = 46 + 12 * Math.sin(Math.PI * t * 2) + 10;
      b += glow(x, y, 8, '#f7aa45', .26) + '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="2.6" fill="#ffd27d" class="sc-flick"/>';
    }
    // 三个摊棚
    function stall(x, y, w, c1, c2) {
      return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="10" fill="' + c1 + '"/>' +
        '<path d="M' + (x - 4) + ' ' + (y + 10) + ' L' + (x + w + 4) + ' ' + (y + 10) + ' L' + (x + w - 4) + ' ' + (y + 36) + ' L' + (x + 4) + ' ' + (y + 36) + ' Z" fill="' + c2 + '"/>' +
        '<path d="M' + (x + w * .33) + ' ' + (y + 10) + ' L' + (x + w * .28) + ' ' + (y + 36) + ' M' + (x + w * .66) + ' ' + (y + 10) + ' L' + (x + w * .72) + ' ' + (y + 36) + '" stroke="' + c1 + '" stroke-width="4" opacity=".7"/>';
    }
    b += stall(18, 148, 96, '#4d2a35', '#7a3340') + stall(132, 142, 120, '#4a3520', '#8a5a2c') + stall(272, 150, 110, '#3c2c4a', '#5e3f6e');
    // 摊台
    b += '<rect x="18" y="204" width="96" height="42" fill="#2a1a16"/><rect x="132" y="196" width="120" height="52" fill="#2e1e18"/><rect x="272" y="204" width="110" height="42" fill="#221a2c"/>';
    // 阿昼（左摊）
    b += person(96, 222, 1.32, '#2c2946', '#e6c39c', '#3a2f52');
    b += '<rect x="82" y="186" width="30" height="10" rx="2" fill="#e9e1cf"/>';
    // 虾饺蒸笼（中摊）
    for (i = 0; i < 3; i++) b += '<ellipse cx="192" cy="' + (178 - i * 9) + '" rx="30" ry="8" fill="#c9a26a"/><rect x="162" y="' + (170 - i * 9) + '" width="60" height="8" fill="#b98f58"/><ellipse cx="192" cy="' + (170 - i * 9) + '" rx="30" ry="7" fill="#d9b77f"/>';
    b += '<ellipse cx="192" cy="152" rx="26" ry="7" fill="#e3c48f"/>' + steam(186, 146, .9, '#fff3dd') + steam(200, 144, .7, '#fff3dd');
    b += glow(192, 172, 60, '#ffb45c', .22);
    // 灯笼铺（右）
    b += '<line x1="272" y1="156" x2="382" y2="156" stroke="#5a4050" stroke-width="2.5"/>';
    b += lantern(300, 182, 1.1, '#e8723f', '#ffe0a3', '#f08a3a') + lantern(332, 170, .9, '#f0b04a', '#ffe6b0', '#f0a63c') + lantern(356, 188, 1.0, '#d85a4a', '#ffd7a0', '#e05a40');
    // 桌凳与人群
    b += '<rect x="224" y="244" width="64" height="8" fill="#3a261c"/><rect x="230" y="252" width="6" height="24" fill="#2a1b13"/><rect x="274" y="252" width="6" height="24" fill="#2a1b13"/>';
    b += figureRow(286, 15, '#070812', .82, 31);
    b += '<rect x="0" y="284" width="400" height="16" fill="#07070f"/>';
    return a.out(b);
  }

  function yztGamble() {
    var a = Art('yzg', '0 0 400 300');
    var bg = a.lin('#0c080d', '#1b1016', '#0a0709');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    // 巷子透视墙
    b += '<path d="M0 0 L128 76 L128 226 L0 300 Z" fill="#140d12"/><path d="M400 0 L272 76 L272 226 L400 300 Z" fill="#120b10"/>';
    b += '<rect x="128" y="76" width="144" height="150" fill="#1d1117"/>' + arch(170, 118, 60, 108, '#3a2218') + glow(200, 194, 40, '#ffb45c', .25);
    b += '<path d="M0 300 L128 226 L272 226 L400 300 Z" fill="#171014"/>';
    // 横梁与红灯笼
    b += '<rect x="120" y="62" width="160" height="8" fill="#0c080a"/>' + glow(200, 92, 90, '#e04a3a', .22);
    b += lantern(172, 104, 1.3, '#e6523f', '#ffd69a', '#e04a36') + lantern(228, 104, 1.3, '#e6523f', '#ffd69a', '#e04a36');
    // 方桌
    b += '<rect x="160" y="196" width="96" height="12" fill="#4a2f1e"/><rect x="166" y="208" width="8" height="42" fill="#2f1c11"/><rect x="242" y="208" width="8" height="42" fill="#2f1c11"/>';
    b += '<ellipse cx="208" cy="194" rx="22" ry="8" fill="#1a100b" stroke="#c9a15f" stroke-width="1.4"/><ellipse cx="208" cy="190" rx="10" ry="6" fill="#8a2f2a"/>';
    b += '<circle cx="200" cy="186" r="2" fill="#f4e6cf"/><circle cx="212" cy="184" r="2" fill="#f4e6cf"/><circle cx="207" cy="191" r="2" fill="#f4e6cf"/>';
    b += glow(208, 192, 46, '#ffb45c', .18);
    // 老板娘
    b += person(96, 246, 1.4, '#2a1c26', '#5a3a30', '#4f2430');
    b += '<rect x="80" y="188" width="34" height="7" rx="3" fill="#d8b36a" opacity=".7"/>';
    // 封好的筹码包（右）
    b += '<rect x="280" y="188" width="30" height="22" rx="2" fill="#5a3a26"/><rect x="280" y="195" width="30" height="4" fill="#c9a15f"/><path d="M294 178 q6 6 0 12" stroke="#d8b36a" stroke-width="2" fill="none"/>';
    // 醉在三号桌的人
    b += person(314, 268, 1.22, '#221820', '#3c2a26', '#2a1e28');
    b += '<path d="M326 232 q14 -4 18 10" stroke="#3c2a26" stroke-width="4" fill="none"/><ellipse cx="346" cy="244" rx="6" ry="8" fill="#3a2a1e"/>';
    // 凳子与骰子
    b += '<rect x="140" y="238" width="26" height="6" fill="#33221a"/><rect x="152" y="244" width="5" height="22" fill="#22160f"/>';
    b += '<rect x="252" y="238" width="26" height="6" fill="#33221a"/><rect x="262" y="244" width="5" height="22" fill="#22160f"/>';
    for (i = 0; i < 4; i++) b += glow(196 + (i * 23) % 26, 160 + (i % 2) * 10, 9, '#ffb45c', .2) + '<circle cx="' + (196 + i * 7) + '" cy="' + (160 + (i % 2) * 9) + '" r="1.8" fill="#ffd98a" opacity=".65" class="sc-flick"/>';
    return a.out(b);
  }

  function yztCanal() {
    var a = Art('yzc', '0 0 400 300');
    var bg = a.lin('#06080d', '#0a1119', '#05070b');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    // 砖拱
    for (var k = 0; k < 3; k++) b += arch(18 - k * 6, 40 - k * 4, 364 + k * 12, 230, 'none') + '<path d="M' + (18 - k * 6) + ' ' + (270) + ' L' + (18 - k * 6) + ' ' + (40 - k * 4 + (364 + k * 12) / 2) + ' Q' + (18 - k * 6) + ' ' + (40 - k * 4) + ' 200 ' + (40 - k * 4) + ' Q' + (382 + k * 6) + ' ' + (40 - k * 4) + ' ' + (382 + k * 6) + ' ' + (40 - k * 4 + (364 + k * 12) / 2) + ' L' + (382 + k * 6) + ' 270" fill="none" stroke="#1d2a33" stroke-width="10" opacity="' + (.55 - k * .14) + '"/>';
    b += glow(200, 200, 130, '#28506a', .35);
    // 隧道口
    b += arch(120, 128, 160, 112, '#03060a') + '<path d="M120 240 L120 208 Q120 128 200 128 Q280 128 280 208 L280 240 Z" fill="none" stroke="#2a3d48" stroke-width="6" opacity=".7"/>';
    b += glow(200, 214, 60, '#3f7396', .3);
    // 油管
    b += '<path d="M0 96 H118 Q150 96 150 124" fill="none" stroke="#3d3020" stroke-width="12"/><path d="M0 96 H118 Q150 96 150 124" fill="none" stroke="#7a5c30" stroke-width="2" opacity=".7"/>';
    b += '<circle cx="150" cy="126" r="5" fill="#c9a15f"/><path d="M150 132 v16" stroke="#c9a15f" stroke-width="2" opacity=".6" class="sc-flick"/>';
    // 暗渠水面
    b += '<rect x="0" y="216" width="400" height="84" fill="#061019"/>';
    b += '<path d="M0 232 Q80 226 160 232 T320 230 T400 234" fill="none" stroke="#2c5a6a" stroke-width="2" opacity=".5"/>';
    b += water(238, 60, 'rgba(0,0,0,0)', '#4f8aa0', .32, 15);
    b += glow(200, 252, 70, '#c98a2c', .22);
    for (k = 0; k < 6; k++) b += '<ellipse cx="' + (150 + k * 22) + '" cy="' + (250 + (k % 3) * 12) + '" rx="' + (10 + k * 2) + '" ry="2.4" fill="#d9a44b" opacity=".28" class="sc-soft2"/>';
    // 梯子（左）
    b += '<line x1="36" y1="120" x2="30" y2="256" stroke="#3d2a1b" stroke-width="4"/><line x1="60" y1="120" x2="54" y2="256" stroke="#3d2a1b" stroke-width="4"/>';
    for (k = 0; k < 6; k++) b += '<line x1="' + (35 - k * .6) + '" y1="' + (140 + k * 22) + '" x2="' + (59 - k * .6) + '" y2="' + (140 + k * 22) + '" stroke="#3d2a1b" stroke-width="3"/>';
    // 灯蛾
    for (k = 0; k < 9; k++) {
      var mx = 150 + (k * 47) % 150, my = 150 + (k * 31) % 80;
      b += glow(mx, my, 12, '#ffd27d', .26) + '<circle cx="' + mx + '" cy="' + my + '" r="2.2" fill="#ffe6a8" class="sc-flick"/>';
    }
    return a.out(b);
  }

  B.yongzhou = { overview: yzOverview, locs: { tower: yztTower, market: yztMarket, gamble: yztGamble, canal: yztCanal } };

  /* ======================================================================
     2 回音岛 —— 永远过不完的生日
     ====================================================================== */
  function hyConfetti(seed, n, maxY) {
    var r = rnd(seed), cols = ['#d96a6a', '#e6b45c', '#7f9bd1', '#8fbf9a', '#d98fb0'], o = '';
    for (var i = 0; i < n; i++) {
      var x = (r() * 400).toFixed(1), y = (r() * maxY).toFixed(1), c = cols[Math.floor(r() * cols.length)];
      if (r() < .5) o += '<circle cx="' + x + '" cy="' + y + '" r="' + (1.2 + r() * 1.8).toFixed(1) + '" fill="' + c + '" opacity=".75"/>';
      else o += '<rect x="' + x + '" y="' + y + '" width="' + (4 + r() * 5).toFixed(1) + '" height="2.2" rx="1" fill="' + c + '" opacity=".72" transform="rotate(' + (r() * 140 - 70).toFixed(0) + ' ' + x + ' ' + y + ')"/>';
    }
    return o;
  }
  function hyOverview() {
    var a = Art('hyo', '0 0 400 520');
    var sky = a.lin('#f1e0cf', '#e4bfb2', '#8e6a74');
    var b = '<rect width="400" height="520" fill="' + sky + '"/>';
    b += cloud(90, 80, 70, '#fff6e6', .5) + cloud(320, 120, 64, '#fff6e6', .42) + cloud(240, 50, 48, '#fff6e6', .36);
    b += bunting(6, 394, 64, 42, ['#c95a5a', '#e2ae55', '#7f95c9', '#8fb896', '#cf8aa8'], 17);
    // 钟楼
    b += '<rect x="174" y="140" width="52" height="212" fill="#b58b7c"/><rect x="214" y="140" width="12" height="212" fill="#9b7368"/>';
    b += '<path d="M164 142 L200 96 L236 142 Z" fill="#7d4d54"/>' + roof(166, 160, 68, 10, '#8a5a5c');
    b += '<circle cx="200" cy="182" r="25" fill="#f7ecd6" stroke="#8a5a3a" stroke-width="4"/><circle cx="200" cy="182" r="2.4" fill="#6a432a"/>';
    b += '<path d="M200 182 L200 166 M200 182 L213 186" stroke="#6a432a" stroke-width="2.4" stroke-linecap="round"/>';
    b += building(184, 226, 32, 110, 'rgba(0,0,0,0)', '#f3d9a8', 1, 5, .8);
    // 生日广场（左）
    b += '<rect x="20" y="344" width="168" height="14" fill="#c8a37c" opacity=".6"/>';
    b += '<rect x="44" y="322" width="136" height="8" fill="#f1e2c8"/><rect x="48" y="330" width="6" height="30" fill="#8a6a55"/><rect x="168" y="330" width="6" height="30" fill="#8a6a55"/>';
    b += '<ellipse cx="112" cy="314" rx="22" ry="8" fill="#f6ead2"/><ellipse cx="112" cy="306" rx="15" ry="6" fill="#fff8ea"/><line x1="112" y1="300" x2="112" y2="290" stroke="#c95a5a" stroke-width="2"/>' + glow(112, 290, 8, '#ffd27d', .6);
    b += person(70, 334, .62, '#8a5d68', '#e6c3a8') + person(152, 334, .62, '#5f6e86', '#e6c3a8');
    b += '<line x1="40" y1="290" x2="44" y2="322" stroke="#9a7a6a" stroke-width="1"/><ellipse cx="39" cy="282" rx="8" ry="10" fill="#d98a9a"/><line x1="172" y1="286" x2="168" y2="322" stroke="#9a7a6a" stroke-width="1"/><ellipse cx="173" cy="278" rx="8" ry="10" fill="#e2b45c"/>';
    // 旧礼堂（右）
    b += '<rect x="268" y="262" width="106" height="90" fill="#8f6470"/><path d="M260 264 L321 232 L382 264 Z" fill="#6a3f4c"/>';
    b += arch(280, 282, 20, 52, '#f6d9a6', .9) + arch(310, 282, 20, 52, '#f6d9a6', .9) + arch(340, 282, 20, 52, '#f6d9a6', .9);
    b += '<rect x="266" y="352" width="110" height="10" fill="#6a4a44"/>';
    // 旧戏台（下）
    b += '<rect x="150" y="430" width="100" height="12" fill="#6f5058"/><rect x="156" y="410" width="88" height="22" fill="#8a5a62"/>';
    b += '<path d="M156 410 h20 v22 h-20 Z M236 410 h8 v22 h-8 Z" fill="#5c3440"/><path d="M176 410 h60 v6 h-60 Z" fill="#c9a15f" opacity=".6"/>';
    b += glow(200, 407, 28, '#f6d9a6', .3);
    // 地面与远处
    b += '<path d="M0 356 Q80 348 170 360 T400 354 L400 520 L0 520 Z" fill="#6d5560" opacity=".55"/>';
    b += '<path d="M0 420 Q100 400 200 416 T400 408 L400 520 L0 520 Z" fill="#4a3a48" opacity=".6"/>';
    b += hyConfetti(41, 46, 390);
    return a.out(b);
  }

  function hyClock() {
    var a = Art('hyc', '0 0 400 300');
    var bg = a.lin('#2a1a22', '#4a2d37', '#160e13');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    b += glow(200, 112, 150, '#f0c070', .22);
    // 墙板
    b += '<path d="M0 0 H400 V40 H0 Z" fill="#1d1218"/><path d="M0 248 H400 V300 H0 Z" fill="#1a1117"/>';
    for (var k = 0; k < 5; k++) b += '<line x1="' + (20 + k * 90) + '" y1="40" x2="' + (20 + k * 90) + '" y2="248" stroke="#2e1c25" stroke-width="2"/>';
    // 大钟
    b += '<circle cx="200" cy="112" r="86" fill="#8a6a3e" opacity=".4"/><circle cx="200" cy="112" r="78" fill="#d8b36a"/><circle cx="200" cy="112" r="70" fill="#f5e7cf"/>';
    for (k = 0; k < 12; k++) {
      var an = k * Math.PI / 6, r1 = k % 3 === 0 ? 56 : 60;
      b += '<line x1="' + (200 + r1 * Math.sin(an)).toFixed(1) + '" y1="' + (112 - r1 * Math.cos(an)).toFixed(1) + '" x2="' + (200 + 66 * Math.sin(an)).toFixed(1) + '" y2="' + (112 - 66 * Math.cos(an)).toFixed(1) + '" stroke="#7a5a34" stroke-width="' + (k % 3 === 0 ? 3.4 : 1.6) + '"/>';
    }
    b += '<path d="M200 112 L200 62 M200 112 L238 128" stroke="#5c3f22" stroke-width="4" stroke-linecap="round"/><circle cx="200" cy="112" r="5" fill="#8a6a3e"/>';
    // 钟摆
    b += '<line x1="200" y1="190" x2="200" y2="250" stroke="#c9a15f" stroke-width="3"/><circle cx="200" cy="256" r="13" fill="#d8b36a"/><circle cx="196" cy="252" r="5" fill="#f5e7cf" opacity=".5"/>';
    // 齿轮
    function gear(x, y, r, c) {
      var o = '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="none" stroke="' + c + '" stroke-width="5" opacity=".55"/>';
      for (var i = 0; i < 8; i++) { var an = i * Math.PI / 4; o += '<line x1="' + (x + (r - 6) * Math.cos(an)).toFixed(1) + '" y1="' + (y + (r - 6) * Math.sin(an)).toFixed(1) + '" x2="' + (x + (r + 6) * Math.cos(an)).toFixed(1) + '" y2="' + (y + (r + 6) * Math.sin(an)).toFixed(1) + '" stroke="' + c + '" stroke-width="4" opacity=".55"/>'; }
      return o;
    }
    b += gear(58, 214, 22, '#8a6a3e') + gear(344, 96, 16, '#8a6a3e') + gear(334, 206, 12, '#6f5432');
    // 钟绳（许愿热点）
    b += '<line x1="210" y1="182" x2="208" y2="248" stroke="#d8b36a" stroke-width="3"/><circle cx="208" cy="248" r="5" fill="#b08a4f"/><line x1="208" y1="253" x2="204" y2="268" stroke="#d8b36a" stroke-width="2"/><line x1="208" y1="253" x2="212" y2="268" stroke="#d8b36a" stroke-width="2"/>';
    // 阿铃
    b += person(96, 262, 1.45, '#3a2a38', '#e9cbb0', '#4a3148');
    b += '<rect x="108" y="212" width="22" height="28" rx="2" fill="#efe2c8" transform="rotate(-8 118 226)"/><path d="M112 220 h12 M112 225 h9" stroke="#8a6a55" stroke-width="1.2" transform="rotate(-8 118 226)"/>';
    // 旧日历堆
    b += '<rect x="292" y="232" width="44" height="7" fill="#e2cfae" transform="rotate(-8 314 235)"/><rect x="296" y="222" width="46" height="7" fill="#efe0c4" transform="rotate(5 319 225)"/><rect x="288" y="212" width="40" height="7" fill="#d9c39a" transform="rotate(-3 308 215)"/>';
    b += '<rect x="336" y="200" width="26" height="34" fill="#2c1c24"/><path d="M340 206 h18 M340 212 h18 M340 218 h12" stroke="#c9a15f" stroke-width="1.2" opacity=".6"/>';
    b += hyConfetti(9, 16, 240).replace(/#7f9bd1|#8fbf9a/g, '#c9a15f');
    return a.out(b);
  }

  function hySquare() {
    var a = Art('hys', '0 0 400 300');
    var sky = a.lin('#f3e6d4', '#ecc9b6', '#c48f8a');
    var b = '<rect width="400" height="300" fill="' + sky + '"/>';
    // 远处屋檐
    b += '<path d="M0 150 L50 150 L50 128 L96 128 L96 154 L150 154 L150 138 L190 138 L190 158 L400 158 L400 300 L0 300 Z" fill="#a87c7c" opacity=".45"/>';
    b += bunting(10, 390, 36, 34, ['#c95a5a', '#e2ae55', '#7f95c9', '#8fb896'], 15);
    // 气球
    var bs = [[36, 92, '#d98a9a'], [58, 74, '#e2b45c'], [352, 84, '#8fa5c9'], [374, 104, '#d98a9a']];
    for (var i = 0; i < bs.length; i++) {
      b += '<line x1="' + bs[i][0] + '" y1="' + (bs[i][1] + 12) + '" x2="' + (bs[i][0] + (i % 2 ? 6 : -5)) + '" y2="' + (bs[i][1] + 70) + '" stroke="#9a7a6a" stroke-width="1"/>';
      b += '<ellipse cx="' + bs[i][0] + '" cy="' + bs[i][1] + '" rx="11" ry="14" fill="' + bs[i][2] + '" opacity=".9"/><ellipse cx="' + (bs[i][0] - 3) + '" cy="' + (bs[i][1] - 4) + '" rx="3" ry="4" fill="#fff" opacity=".35"/>';
    }
    // 广场地面
    b += '<rect x="0" y="240" width="400" height="60" fill="#b58b7c"/><path d="M0 256 H400 M0 276 H400" stroke="#9c7468" stroke-width="1.4" opacity=".6"/>';
    // 长桌
    b += '<rect x="36" y="206" width="328" height="14" fill="#f3e6cf"/><path d="M36 220 v34 M364 220 v34" stroke="#8a6a55" stroke-width="2"/><path d="M36 220 h328 v10 h-328 Z" fill="#e6d2b4"/>';
    // 大蛋糕
    b += '<rect x="168" y="178" width="64" height="28" rx="4" fill="#fff6e6"/><rect x="176" y="164" width="48" height="20" rx="4" fill="#f8ead2"/><path d="M168 190 q10 8 20 0 t20 0 t24 0" fill="none" stroke="#d98a9a" stroke-width="3"/>';
    for (i = 0; i < 4; i++) b += '<line x1="' + (182 + i * 10) + '" y1="164" x2="' + (182 + i * 10) + '" y2="152" stroke="#c95a5a" stroke-width="2.4"/><circle cx="' + (182 + i * 10) + '" cy="149" r="3" fill="#ffd27d" class="sc-flick"/>';
    b += glow(200, 160, 40, '#ffd27d', .3);
    // 阿婆
    b += person(96, 268, 1.45, '#7a5062', '#efd2b6', '#8a5d6a');
    b += '<path d="M116 232 l20 -10" stroke="#e9e1cf" stroke-width="4" stroke-linecap="round"/>';
    // 纪念品摊（右）
    b += '<rect x="278" y="196" width="72" height="52" fill="#8a6270"/><rect x="270" y="188" width="88" height="10" fill="#c95a5a"/><rect x="272" y="198" width="88" height="4" fill="#f3e6cf" opacity=".8"/>';
    b += '<rect x="286" y="210" width="24" height="30" fill="#6a4a55"/><rect x="318" y="210" width="24" height="30" fill="#6a4a55"/>';
    b += '<line x1="282" y1="188" x2="282" y2="170" stroke="#8a6a55" stroke-width="2"/><circle cx="282" cy="168" r="5" fill="#e2b45c"/><line x1="346" y1="188" x2="346" y2="168" stroke="#8a6a55" stroke-width="2"/><ellipse cx="346" cy="164" rx="5" ry="6" fill="#d98a9a"/>';
    // 排队的人
    b += figureRow(290, 10, '#6a4a55', .7, 19);
    b += hyConfetti(77, 40, 270);
    return a.out(b);
  }

  function hyHall() {
    var a = Art('hyh', '0 0 400 300');
    var bg = a.lin('#1b1118', '#2e1d27', '#120c11');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    // 三扇拱窗
    b += glow(120, 120, 90, '#f3cf9a', .18) + glow(280, 120, 90, '#f3cf9a', .18);
    b += arch(76, 58, 46, 116, '#2a1a22') + arch(76, 62, 46, 112, '#f2d3a2', .92);
    b += arch(177, 50, 46, 124, '#2a1a22') + arch(177, 54, 46, 120, '#f6d9a6', .95);
    b += arch(278, 58, 46, 116, '#2a1a22') + arch(278, 62, 46, 112, '#f2d3a2', .92);
    b += '<path d="M99 62 V174 M223 54 V174 M301 62 V174" stroke="#b58b5c" stroke-width="2" opacity=".45"/>';
    // 舞台
    b += '<rect x="40" y="172" width="320" height="12" fill="#4a2f38"/><rect x="40" y="184" width="320" height="34" fill="#2a1a21"/>';
    b += '<rect x="52" y="176" width="14" height="38" fill="#5a3a44"/><rect x="334" y="176" width="14" height="38" fill="#5a3a44"/>';
    // 话筒
    b += '<line x1="200" y1="176" x2="200" y2="136" stroke="#8a7a6a" stroke-width="3"/><rect x="192" y="126" width="16" height="12" rx="6" fill="#3a2f2a"/><circle cx="200" cy="132" r="5" fill="#c9a15f" opacity=".6"/>';
    // 留声机
    b += '<rect x="172" y="168" width="42" height="10" fill="#5a3a26"/><rect x="180" y="178" width="26" height="20" fill="#3d2818"/><path d="M192 168 Q206 136 228 140 L236 152 Q214 148 204 168 Z" fill="#c9a15f"/><ellipse cx="234" cy="146" rx="6" ry="9" fill="#e6c383" transform="rotate(32 234 146)"/>';
    b += '<circle cx="193" cy="188" r="5" fill="#1a100b" stroke="#c9a15f" stroke-width="1.4"/>';
    // 蛋糕师
    b += person(96, 266, 1.45, '#5a3d4a', '#efd2b6', '#6a4a58');
    b += '<rect x="80" y="230" width="30" height="24" rx="2" fill="#e9dcc4"/>';
    // 最后一排的老人（坐）
    b += '<circle cx="300" cy="222" r="9" fill="#c9a98f"/><path d="M284 260 Q286 230 300 230 Q314 230 316 260 Z" fill="#3a2a33"/><rect x="278" y="258" width="44" height="6" fill="#2a1c24"/><path d="M280 264 v22 M320 264 v22" stroke="#2a1c24" stroke-width="3"/>';
    // 旧物箱
    b += '<rect x="222" y="244" width="38" height="24" fill="#4a3222"/><rect x="222" y="244" width="38" height="6" fill="#6a4a32"/><path d="M241 244 v24" stroke="#c9a15f" stroke-width="2" opacity=".6"/>';
    // 椅子影
    b += figureRow(296, 12, '#0c080d', .8, 43);
    // 吊灯
    b += '<line x1="150" y1="0" x2="150" y2="26" stroke="#5a4050" stroke-width="1.4"/><circle cx="150" cy="32" r="10" fill="#e2b45c" opacity=".6" class="sc-flick"/>' + glow(150, 32, 30, '#e2b45c', .28);
    b += hyConfetti(3, 12, 200).replace(/#7f9bd1|#8fbf9a/g, '#b58b5c');
    return a.out(b);
  }

  function hyStage() {
    var a = Art('hyst', '0 0 400 300');
    var bg = a.lin('#120c11', '#24151b', '#0b070a');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    // 幕布
    b += '<path d="M0 0 H120 Q96 90 104 300 H0 Z" fill="#5c2230"/><path d="M400 0 H280 Q304 90 296 300 H400 Z" fill="#5c2230"/>';
    for (var k = 0; k < 5; k++) {
      b += '<path d="M' + (12 + k * 22) + ' 0 Q' + (4 + k * 22) + ' 140 ' + (14 + k * 22) + ' 300" fill="none" stroke="#3d1620" stroke-width="5" opacity=".6"/>';
      b += '<path d="M' + (388 - k * 22) + ' 0 Q' + (396 - k * 22) + ' 140 ' + (386 - k * 22) + ' 300" fill="none" stroke="#3d1620" stroke-width="5" opacity=".6"/>';
    }
    // 中央暗口与光束
    b += '<rect x="104" y="0" width="192" height="230" fill="#0c070b"/>';
    b += '<path d="M200 20 L116 230 L284 230 Z" fill="#f2d3a2" opacity=".08"/>' + glow(200, 168, 60, '#f2d3a2', .12);
    // 顶沿
    b += '<rect x="96" y="0" width="208" height="16" fill="#3d1620"/><path d="M104 16 q12 14 0 26 M132 16 q12 14 0 26 M160 16 q12 14 0 26 M188 16 q12 14 0 26 M216 16 q12 14 0 26 M244 16 q12 14 0 26 M272 16 q12 14 0 26" fill="none" stroke="#7a3a44" stroke-width="6" opacity=".6"/>';
    // 地板
    b += '<rect x="0" y="230" width="400" height="70" fill="#2a1a20"/><path d="M0 246 H400 M0 262 H400 M0 280 H400" stroke="#1a1015" stroke-width="1.4"/>';
    // 坏掉的聚光灯、木偶
    b += '<ellipse cx="304" cy="264" rx="22" ry="7" fill="#1a1015"/><rect x="292" y="246" width="24" height="18" fill="#3a2a30"/><path d="M292 252 l-22 -8 l4 18 z" fill="#4a3a40"/><circle cx="270" cy="250" r="4" fill="#f2d3a2" opacity=".35"/>';
    b += '<circle cx="142" cy="262" r="8" fill="#8a6a5a"/><path d="M142 270 v14 M134 278 h16 M140 284 l-6 12 M146 284 l6 12" stroke="#b08a6a" stroke-width="2.4" fill="none"/>';
    // 灰尘
    for (k = 0; k < 24; k++) b += '<circle cx="' + (112 + (k * 53) % 180) + '" cy="' + (30 + (k * 37) % 200) + '" r="' + (0.8 + (k % 3) * .5) + '" fill="#f2d3a2" opacity="' + (.15 + (k % 4) * .08) + '" class="sc-flick"/>';
    return a.out(b);
  }

  B.huiyin = { overview: hyOverview, locs: { clock: hyClock, square: hySquare, hall: hyHall, stage: hyStage } };

  /* ======================================================================
     3 倒悬岛 —— 什么都是反着的
     ====================================================================== */
  function dxInvertedRoof(x, y, w, h, fill) {
    // y 为屋檐线（在上），屋脊尖角朝下
    return '<path d="M' + (x - 6) + ' ' + (y - 2) + ' Q' + (x + w * .5) + ' ' + (y + 2) + ' ' + (x + w + 6) + ' ' + (y - 2) + ' L' + (x + w * .82) + ' ' + (y + h) + ' L' + (x + w * .18) + ' ' + (y + h) + ' Z" fill="' + fill + '"/>';
  }
  function dxOverview() {
    var a = Art('dxo', '0 0 400 520');
    var sky = a.lin('#06171d', '#0d2f3a', '#0a1a26');
    var sea = a.lin('#071a22', '#030b10');
    var b = '<rect width="400" height="520" fill="' + sky + '"/>' + stars(17, 28, 300, '#a8e6e0', .55);
    b += glow(200, 190, 170, '#3ad6cc', .14);
    // 头顶的“地面”与倒挂的路灯
    b += '<rect x="0" y="0" width="400" height="92" fill="#0a222b"/><rect x="0" y="88" width="400" height="6" fill="#17414d"/>';
    for (var i = 0; i < 5; i++) {
      var lx = 34 + i * 84;
      b += '<line x1="' + lx + '" y1="92" x2="' + lx + '" y2="124" stroke="#24505c" stroke-width="3"/><circle cx="' + lx + '" cy="130" r="5" fill="#9fe6df" class="sc-flick"/>' + glow(lx, 130, 20, '#6ad6d0', .22);
    }
    // 中央倒悬的广场拱门与潮碑
    b += '<path d="M148 92 V196 Q148 246 200 246 Q252 246 252 196 V92" fill="none" stroke="#123540" stroke-width="14"/>';
    b += '<line x1="200" y1="92" x2="200" y2="138" stroke="#3a6a74" stroke-width="2.4"/>';
    b += '<rect x="184" y="138" width="32" height="146" rx="3" fill="#1c4450"/><rect x="188" y="142" width="4" height="138" fill="#2f6a76" opacity=".6"/>';
    b += '<path d="M192 156 h16 M192 168 h10 M192 180 h16 M192 194 h8 M196 206 h12 M192 220 h16 M192 234 h10 M192 248 h16" stroke="#7fe6dc" stroke-width="2" opacity=".75"/>';
    b += glow(200, 282, 34, '#8a6cf0', .28) + '<path d="M184 284 L200 302 L216 284 Z" fill="#8a6cf0" opacity=".5"/>';
    // 左侧倒市
    b += '<rect x="34" y="104" width="112" height="14" fill="#0e2c35"/>';
    b += '<rect x="44" y="118" width="42" height="66" fill="#123540"/>' + dxInvertedRoof(38, 184, 54, 14, '#5a2a45');
    b += '<rect x="96" y="132" width="46" height="92" fill="#0f2f3a"/>' + dxInvertedRoof(90, 224, 58, 14, '#2a456a');
    b += '<circle cx="66" cy="160" r="9" fill="#3d6a5a"/><rect x="59" y="150" width="14" height="5" fill="#5a8a70"/>';
    b += lantern(106, 252, .9, '#e07a5a', '#ffd9a6', '#e07a50') + lantern(140, 238, .8, '#e0b05a', '#ffe4ae', '#e0a850');
    b += '<rect x="118" y="150" width="12" height="10" fill="#c9a15f" opacity=".7"/><rect x="130" y="150" width="12" height="10" fill="#c9a15f" opacity=".4"/>';
    // 右侧倒言赌坊
    b += '<rect x="264" y="104" width="96" height="142" fill="#182f45"/>' + dxInvertedRoof(258, 246, 108, 18, '#3b2a5a');
    b += '<circle cx="306" cy="164" r="18" fill="#0d1b2a" stroke="#c9a15f" stroke-width="2"/><circle cx="306" cy="164" r="10" fill="none" stroke="#8a6cf0" stroke-width="2" stroke-dasharray="4 6"/>';
    b += building(274, 190, 76, 48, 'rgba(0,0,0,0)', '#e0b05a', 3, 2, .75);
    // 左下浮岛与倒写学堂
    b += '<path d="M62 356 Q112 340 162 356 Q150 372 112 374 Q74 372 62 356 Z" fill="#0e2c35"/>';
    b += '<rect x="84" y="372" width="58" height="44" fill="#143844"/>' + dxInvertedRoof(78, 416, 70, 14, '#4a2a52');
    b += '<rect x="94" y="382" width="14" height="18" fill="#ffd98a" opacity=".75"/><rect x="118" y="382" width="14" height="18" fill="#ffd98a" opacity=".5"/>';
    b += '<rect x="84" y="372" width="58" height="4" fill="#3ad6cc" opacity=".4"/>';
    // 右下夹层
    b += '<rect x="250" y="384" width="90" height="16" fill="#123540"/><rect x="262" y="400" width="68" height="8" fill="#0a1c24"/>';
    b += '<path d="M270 400 l14 16 h-18 l14 16 h-18 M320 400 l-14 16 h18 l-14 16 h18" fill="none" stroke="#3fa6a0" stroke-width="2.4" opacity=".8"/>';
    b += glow(296, 432, 26, '#3ad6cc', .2);
    // 海面与倒影
    b += water(462, 58, sea, '#2a6a78', .35);
    b += '<rect x="190" y="466" width="20" height="40" fill="#3ad6cc" opacity=".14"/><rect x="70" y="468" width="70" height="3" fill="#e0a850" opacity=".2"/><rect x="274" y="470" width="64" height="3" fill="#e0b05a" opacity=".2"/>';
    return a.out(b);
  }

  function dxSquare() {
    var a = Art('dxs', '0 0 400 300');
    var bg = a.lin('#081e26', '#0e3440', '#07161d');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    // 顶部倒悬的街面
    b += '<rect x="0" y="0" width="400" height="44" fill="#0a232c"/><rect x="0" y="42" width="400" height="4" fill="#1b4a56"/>';
    // 倒挂着走的人影
    b += '<g opacity=".8" fill="#061218">';
    var ps = [44, 72, 108, 300, 336, 366];
    for (var i = 0; i < ps.length; i++) {
      var x = ps[i];
      b += '<circle cx="' + x + '" cy="' + (52 + (i % 2) * 5) + '" r="4.6"/><path d="M' + (x - 6) + ' 44 Q' + x + ' ' + (62 + (i % 2) * 5) + ' ' + (x + 6) + ' 44 Z"/>';
    }
    b += '</g>';
    // 倒挂路灯
    b += '<line x1="56" y1="46" x2="56" y2="80" stroke="#24505c" stroke-width="3"/><circle cx="56" cy="86" r="6" fill="#9fe6df" class="sc-flick"/>' + glow(56, 86, 26, '#6ad6d0', .22);
    b += '<line x1="344" y1="46" x2="344" y2="74" stroke="#24505c" stroke-width="3"/><circle cx="344" cy="80" r="6" fill="#e0a850" class="sc-flick"/>' + glow(344, 80, 26, '#e0a850', .22);
    // 倒 U 形拱门
    b += '<path d="M142 46 V186 Q142 246 200 246 Q258 246 258 186 V46" fill="none" stroke="#113440" stroke-width="16"/>';
    b += '<path d="M142 46 V186 Q142 246 200 246 Q258 246 258 186 V46" fill="none" stroke="#2a6a76" stroke-width="2" opacity=".5"/>';
    // 倒悬潮碑
    b += '<line x1="200" y1="46" x2="200" y2="94" stroke="#3a6a74" stroke-width="3"/>';
    b += '<rect x="182" y="94" width="36" height="132" rx="3" fill="#1e4753"/><rect x="187" y="98" width="4" height="124" fill="#33707c" opacity=".6"/>';
    b += '<path d="M190 114 h20 M190 128 h12 M190 142 h20 M190 156 h8 M196 170 h12 M190 186 h20 M190 200 h10" stroke="#8ff0e6" stroke-width="2.4" opacity=".8"/>';
    b += glow(200, 236, 40, '#8a6cf0', .28);
    // 飘着的碎石
    b += '<rect x="92" y="112" width="10" height="7" fill="#17414d" transform="rotate(18 97 115)"/><rect x="300" y="130" width="12" height="8" fill="#17414d" transform="rotate(-14 306 134)"/><rect x="272" y="92" width="7" height="5" fill="#17414d" transform="rotate(30 275 94)"/>';
    // 阿直站着的石台
    b += '<rect x="0" y="236" width="152" height="12" fill="#0c2a33"/><rect x="0" y="248" width="152" height="52" fill="#071a20"/>';
    b += person(96, 236, 1.45, '#2b3a55', '#b9cfe0', '#34496a');
    b += '<path d="M112 202 l22 4" stroke="#8a6cf0" stroke-width="2.4" opacity=".7"/>';
    // 水面与倒影
    b += water(258, 42, '#051318', '#2a6a78', .3, 10);
    b += '<rect x="190" y="264" width="20" height="30" fill="#3ad6cc" opacity=".13"/>';
    return a.out(b);
  }

  function dxMarket() {
    var a = Art('dxm', '0 0 400 300');
    var bg = a.lin('#071c24', '#0d303c', '#06161c');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    // 顶部石梁
    b += '<rect x="0" y="0" width="400" height="30" fill="#0a232c"/><rect x="0" y="28" width="400" height="3" fill="#1b4a56"/>';
    // 悬在头顶的竹竿与菜筐
    b += '<line x1="0" y1="56" x2="400" y2="56" stroke="#2c4a55" stroke-width="4"/><line x1="0" y1="64" x2="400" y2="64" stroke="#1f3b45" stroke-width="1.6"/>';
    function basket(x, y, c) {
      return '<line x1="' + x + '" y1="56" x2="' + x + '" y2="' + (y - 14) + '" stroke="#3a5a65" stroke-width="2"/>' +
        '<ellipse cx="' + x + '" cy="' + y + '" rx="20" ry="12" fill="' + c + '"/><ellipse cx="' + x + '" cy="' + (y - 2) + '" rx="16" ry="8" fill="#16323b"/>' +
        '<circle cx="' + (x - 8) + '" cy="' + (y - 3) + '" r="5" fill="#5a9a6a"/><circle cx="' + (x + 5) + '" cy="' + (y - 4) + '" r="6" fill="#c9764a"/><circle cx="' + (x + 12) + '" cy="' + (y + 1) + '" r="4" fill="#7ab07a"/>';
    }
    b += basket(248, 140, '#a8763e') + basket(88, 152, '#8a5f36') + basket(326, 148, '#a8763e');
    // 倒挂的灯笼
    b += lantern(146, 118, 1.0, '#e07a5a', '#ffd6a0', '#e07a50') + lantern(200, 104, .85, '#e0b05a', '#ffe4ae', '#e0a850') + lantern(366, 124, .8, '#e07a5a', '#ffd6a0', '#e07a50');
    // 三个摊位（檐朝下）
    function stallD(x, y, w, c1, c2) {
      return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + 52 + '" fill="#102c36"/>' +
        '<path d="M' + (x - 6) + ' ' + y + ' L' + (x + w + 6) + ' ' + y + ' L' + (x + w - 6) + ' ' + (y + 22) + ' L' + (x + 6) + ' ' + (y + 22) + ' Z" fill="' + c1 + '"/>' +
        '<path d="M' + (x + w * .3) + ' ' + (y + 22) + ' L' + (x + w * .22) + ' ' + (y + 40) + ' M' + (x + w * .52) + ' ' + (y + 22) + ' L' + (x + w * .5) + ' ' + (y + 40) + ' M' + (x + w * .74) + ' ' + (y + 22) + ' L' + (x + w * .8) + ' ' + (y + 40) + '" stroke="' + c2 + '" stroke-width="5" opacity=".6"/>' +
        '<rect x="' + (x + 6) + '" y="' + (y + 52) + '" width="' + (w - 12) + '" height="6" fill="' + c1 + '" opacity=".7"/>';
    }
    b += stallD(52, 160, 92, '#3a6a70', '#0c222a') + stallD(158, 154, 84, '#5a3a6a', '#130f22') + stallD(256, 160, 92, '#6a4a3a', '#1c120d');
    // 摊主与人
    b += person(96, 236, 1.25, '#3a2a45', '#bfd6dc', '#4a3558');
    b += '<path d="M104 196 q12 -10 24 0" fill="none" stroke="#c9a15f" stroke-width="3"/>';
    b += person(200, 234, 1.15, '#2a3d52', '#c9dbe4', '#344a62');
    // 水洼倒影
    b += water(242, 58, '#051318', '#3a8a94', .32, 14);
    b += '<rect x="64" y="250" width="68" height="3" fill="#e0b05a" opacity=".2"/><rect x="268" y="252" width="66" height="3" fill="#e07a5a" opacity=".2"/><rect x="176" y="256" width="52" height="3" fill="#b08ae0" opacity=".2"/>';
    // 正走鞋（一只鞋挂在摊前）
    b += '<path d="M304 172 h20 v10 h-26 q-8 0 -8 -6 q0 -4 8 -4 z" fill="#c9a15f" opacity=".85"/>';
    return a.out(b);
  }

  function dxGamble() {
    var a = Art('dxg', '0 0 400 300');
    var bg = a.lin('#140f24', '#241a3e', '#0c0816');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    b += glow(208, 150, 130, '#8a6cf0', .22);
    // 顶与地
    b += '<rect x="0" y="0" width="400" height="26" fill="#120c20"/><rect x="0" y="236" width="400" height="64" fill="#150f26"/>';
    // 吊灯
    b += '<line x1="208" y1="0" x2="208" y2="40" stroke="#5a4a80" stroke-width="2"/>';
    b += '<path d="M168 52 Q208 26 248 52 L238 62 Q208 46 178 62 Z" fill="#c9a15f" opacity=".8"/><circle cx="208" cy="58" r="8" fill="#ffe0a0" class="sc-flick"/>' + glow(208, 58, 46, '#e0b05a', .3);
    // 倒挂的骰子串
    for (var i = 0; i < 5; i++) {
      var dx = 60 + i * 70, dy = 44 + (i % 2) * 16;
      b += '<line x1="' + dx + '" y1="26" x2="' + dx + '" y2="' + dy + '" stroke="#4a3a70" stroke-width="1.4"/><rect x="' + (dx - 7) + '" y="' + dy + '" width="14" height="14" rx="3" fill="#d8c7a8"/><circle cx="' + (dx - 3) + '" cy="' + (dy + 4) + '" r="1.4" fill="#3a2a4a"/><circle cx="' + (dx + 3) + '" cy="' + (dy + 9) + '" r="1.4" fill="#3a2a4a"/>';
    }
    // 倒言赌桌
    b += '<rect x="150" y="180" width="116" height="14" fill="#3d2c5a"/><rect x="158" y="194" width="10" height="46" fill="#241838"/><rect x="248" y="194" width="10" height="46" fill="#241838"/>';
    b += '<rect x="150" y="180" width="116" height="4" fill="#8a6cf0" opacity=".45"/>';
    b += '<ellipse cx="208" cy="176" rx="24" ry="8" fill="#170f26" stroke="#c9a15f" stroke-width="1.6"/><ellipse cx="208" cy="172" rx="11" ry="6" fill="#5a2a52"/>';
    b += '<circle cx="200" cy="168" r="2" fill="#f4e6cf"/><circle cx="212" cy="167" r="2" fill="#f4e6cf"/><circle cx="207" cy="174" r="2" fill="#f4e6cf"/>';
    // 两侧的赌客
    b += person(122, 236, 1.25, '#2a2244', '#b9a8e0', '#342a55') + person(286, 236, 1.25, '#2a2244', '#b9a8e0', '#342a55');
    // 旧货摊（左）
    b += '<rect x="52" y="202" width="58" height="40" fill="#2c2046"/><rect x="46" y="194" width="70" height="8" fill="#4a3a6a"/>';
    b += '<circle cx="68" cy="192" r="8" fill="#3d5a5a"/><rect x="82" y="184" width="18" height="12" fill="#5a4050"/><circle cx="104" cy="190" r="6" fill="#c9764a"/>';
    b += '<rect x="60" y="212" width="20" height="14" fill="#1c1430"/><rect x="86" y="212" width="16" height="18" fill="#1c1430"/>';
    // 反写的牌子
    b += '<rect x="318" y="86" width="52" height="30" rx="2" fill="#1c1430" stroke="#c9a15f" stroke-width="1.2"/><path d="M328 94 h30 M328 102 h18 M344 98 v16" stroke="#e0b05a" stroke-width="2" opacity=".7"/>';
    return a.out(b);
  }

  function dxSchool() {
    var a = Art('dxs2', '0 0 400 300');
    var bg = a.lin('#0d2430', '#154250', '#091a21');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    // 黑板
    b += '<rect x="126" y="46" width="148" height="76" rx="2" fill="#0b1a1f" stroke="#6a4a2a" stroke-width="6"/>';
    b += '<path d="M142 70 h30 M142 84 h46 M142 98 h22 M210 70 h20 M210 84 h36 M210 98 h28" stroke="#bfe6df" stroke-width="2.2" opacity=".75"/>';
    b += '<path d="M258 60 v48 M270 60 v48 M264 60 v48" stroke="#bfe6df" stroke-width="1.6" opacity=".5"/>';
    // 倒挂的课桌
    b += '<line x1="214" y1="0" x2="214" y2="140" stroke="#3a5a64" stroke-width="2"/><line x1="262" y1="0" x2="262" y2="140" stroke="#3a5a64" stroke-width="2"/>';
    b += '<rect x="196" y="168" width="86" height="10" fill="#5a3f2a"/><rect x="206" y="178" width="8" height="26" fill="#3d2a1c"/><rect x="264" y="178" width="8" height="26" fill="#3d2a1c"/>';
    b += '<rect x="214" y="156" width="44" height="12" fill="#d9c9a8" transform="rotate(-4 236 162)"/><path d="M222 158 l14 6" stroke="#3a2a1a" stroke-width="2"/>';
    // 墨与笔
    b += '<ellipse cx="272" cy="164" rx="8" ry="4" fill="#0c0c12" stroke="#c9a15f" stroke-width="1"/>';
    // 老先生
    b += person(96, 252, 1.5, '#2a3a4a', '#b9d0d8', '#33495c');
    b += '<path d="M92 214 q4 22 8 22 q4 0 8 -22" fill="#e6e0d0" opacity=".85"/>';
    b += '<path d="M120 200 l20 6" stroke="#e0b05a" stroke-width="3" stroke-linecap="round"/>';
    // 右侧窗（倒着的天）
    b += '<rect x="306" y="58" width="66" height="92" fill="#0a1a21" stroke="#3a6a74" stroke-width="4"/><rect x="312" y="64" width="54" height="80" fill="#1f5a68" opacity=".65"/>';
    b += '<path d="M339 64 V144 M312 104 H366" stroke="#0a1a21" stroke-width="3"/><circle cx="326" cy="128" r="9" fill="#9fe6df" opacity=".5"/>';
    // 地板
    b += '<rect x="0" y="252" width="400" height="48" fill="#0a1c23"/><path d="M0 266 H400 M0 282 H400" stroke="#123039" stroke-width="1.4"/>';
    // 飘着的粉笔灰
    for (var k = 0; k < 16; k++) b += '<circle cx="' + (130 + (k * 41) % 150) + '" cy="' + (58 + (k * 29) % 120) + '" r="1" fill="#d9f0ec" opacity=".35" class="sc-flick"/>';
    return a.out(b);
  }

  function dxCavern() {
    var a = Art('dxc', '0 0 400 300');
    var bg = a.lin('#040d12', '#07161d', '#030a0e');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    // 上下两块楼板
    b += '<rect x="0" y="0" width="400" height="62" fill="#0e2a33"/><rect x="0" y="58" width="400" height="6" fill="#1f4f5c"/>';
    b += '<rect x="0" y="240" width="400" height="60" fill="#0b2028"/><rect x="0" y="236" width="400" height="6" fill="#19414d"/>';
    for (var k = 0; k < 9; k++) b += '<line x1="' + (k * 50) + '" y1="62" x2="' + (k * 50 - 10) + '" y2="86" stroke="#143a45" stroke-width="1.4" opacity=".7"/>';
    b += glow(200, 150, 120, '#2a8a94', .2);
    // 倒长的楼梯（折线）
    b += '<path d="M84 240 V214 h56 V188 h-56 V162 h56 V136 h-56" fill="none" stroke="#2a5863" stroke-width="9" stroke-linejoin="round"/>';
    b += '<path d="M84 240 V214 h56 V188 h-56 V162 h56 V136 h-56" fill="none" stroke="#5aa8b0" stroke-width="1.6" opacity=".5" stroke-linejoin="round"/>';
    b += '<path d="M316 62 V88 h-52 V114 h52 V140 h-52 V166 h52" fill="none" stroke="#2a5863" stroke-width="8" stroke-linejoin="round"/>';
    // 黏丝
    b += '<path d="M150 62 Q160 140 146 236 M260 236 Q250 150 262 62 M200 62 Q206 120 198 170" fill="none" stroke="#8fb8c0" stroke-width="1" opacity=".28"/>';
    // 倒着爬的影蛛
    b += '<g opacity=".85"><ellipse cx="238" cy="150" rx="14" ry="10" fill="#060c10"/><circle cx="232" cy="148" r="1.8" fill="#9fe6df"/><circle cx="244" cy="148" r="1.8" fill="#9fe6df"/><path d="M224 150 l-14 -8 M224 154 l-16 4 M252 150 l14 -8 M252 154 l16 4 M228 144 l-8 -14 M248 144 l8 -14" stroke="#060c10" stroke-width="2" fill="none"/></g>';
    // 远处的灯
    b += glow(330, 206, 30, '#e0a850', .22) + '<circle cx="330" cy="206" r="5" fill="#e0b05a" class="sc-flick"/>';
    // 水滴
    for (k = 0; k < 6; k++) b += '<circle cx="' + (110 + k * 40) + '" cy="' + (90 + (k * 31) % 120) + '" r="1.6" fill="#7fd6d0" opacity=".5"/>';
    return a.out(b);
  }

  B.daoxuan = { overview: dxOverview, locs: { square: dxSquare, market: dxMarket, gamble: dxGamble, school: dxSchool, cavern: dxCavern } };

  /* ======================================================================
     4 纸月岛 —— 台上永远团圆
     ====================================================================== */
  function zyOverview() {
    var a = Art('zyo', '0 0 400 520');
    var sky = a.lin('#140e20', '#261738', '#3a2144');
    var b = '<rect width="400" height="520" fill="' + sky + '"/>' + stars(29, 44, 300, '#f2e0c0', .68);
    b += moonShape(298, 96, 42, '#f4e6c8', '#f0d9a8', .34);
    b += cloud(120, 110, 56, '#6a4a7a', .3) + cloud(330, 160, 46, '#6a4a7a', .26);
    // 主戏台
    b += '<rect x="134" y="198" width="132" height="158" fill="#3a2338"/>' + roof(126, 204, 148, 24, '#6e2434');
    b += '<rect x="122" y="204" width="156" height="8" fill="#8a3242"/><circle cx="200" cy="194" r="8" fill="#f4e6c8"/><circle cx="200" cy="194" r="15" fill="none" stroke="#e6c383" stroke-width="1.4" opacity=".6"/>';
    b += '<rect x="140" y="236" width="120" height="20" fill="#241326" stroke="#c9a15f" stroke-width="1.4"/>';
    for (var i = 0; i < 9; i++) b += '<circle cx="' + (150 + i * 12.5) + '" cy="' + (236 + (i % 2 ? 0 : 20)) + '" r="2.4" fill="#ffd98a" class="sc-flick"/>';
    b += arch(148, 268, 34, 88, '#1a0e1e') + arch(183, 268, 34, 88, '#1a0e1e') + arch(218, 268, 34, 88, '#1a0e1e');
    b += arch(150, 272, 30, 82, '#7a2a38', .92) + arch(185, 272, 30, 82, '#c9a15f', .55) + arch(220, 272, 30, 82, '#7a2a38', .92);
    b += '<path d="M165 272 v82 M200 272 v82 M235 272 v82" stroke="#b08a4f" stroke-width="1.2" opacity=".5"/>';
    b += '<circle cx="200" cy="306" r="9" fill="#f4e6c8" opacity=".85"/>';
    b += glow(200, 306, 34, '#f4e6c8', .25);
    // 左侧后台
    b += '<rect x="38" y="296" width="86" height="66" fill="#2c1c30"/>' + roof(32, 300, 98, 16, '#4a2a3c');
    b += '<line x1="26" y1="282" x2="128" y2="288" stroke="#6a4a6a" stroke-width="1.6"/>';
    var cs = [[44, '#8a3242'], [66, '#c9a15f'], [88, '#5a4a8a'], [110, '#8a5a3a']];
    for (i = 0; i < cs.length; i++) b += '<path d="M' + cs[i][0] + ' 284 l-7 26 h20 l-7 -26 z" fill="' + cs[i][1] + '" opacity=".8"/>';
    b += building(50, 314, 62, 38, 'rgba(0,0,0,0)', '#ffd98a', 2, 1, .7);
    // 右侧作坊
    b += '<rect x="290" y="296" width="82" height="66" fill="#2a1a34"/>' + roof(284, 300, 94, 16, '#4a2a3c');
    for (i = 0; i < 4; i++) {
      var mx = 304 + i * 19, my = 258 + (i % 2) * 10, mr = 8 + (i % 2) * 3;
      b += '<line x1="' + mx + '" y1="226" x2="' + mx + '" y2="' + (my - mr) + '" stroke="#6a4a6a" stroke-width="1"/>' + moonShape(mx, my, mr, '#f4e6c8', '#f0d9a8', .2);
    }
    b += '<rect x="282" y="228" width="98" height="4" fill="#5a3a5a"/>';
    // 左下的票房
    b += '<rect x="114" y="408" width="62" height="40" fill="#3a2338"/><path d="M108 408 L182 408 L176 396 L114 396 Z" fill="#6e2434"/><rect x="124" y="416" width="42" height="24" fill="#ffd98a" opacity=".78"/><path d="M145 416 v24" stroke="#3a2338" stroke-width="2"/>';
    b += glow(145, 428, 26, '#ffd98a', .28);
    // 右下的道具库入口
    b += '<rect x="258" y="420" width="56" height="30" fill="#0e0814"/><rect x="252" y="416" width="68" height="6" fill="#3a2338"/><path d="M268 422 L310 448 M282 420 L312 438" stroke="#241326" stroke-width="3"/><circle cx="286" cy="434" r="3" fill="#ffd98a" opacity=".7" class="sc-flick"/>';
    // 舞台前的地与观众
    b += '<path d="M0 360 Q100 352 200 362 T400 356 L400 520 L0 520 Z" fill="#211530"/>';
    b += '<path d="M0 462 Q120 450 240 462 T400 458 L400 520 L0 520 Z" fill="#150e22"/>';
    return a.out(b);
  }

  function zyStage() {
    var a = Art('zys', '0 0 400 300');
    var bg = a.lin('#1c1024', '#2e1a3c', '#120b18');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    // 纸月亮
    b += moonShape(200, 70, 30, '#f4e6c8', '#f0d9a8', .36);
    // 背景幕布上的远城
    b += '<path d="M110 208 L110 168 L128 168 L128 150 L146 150 L146 176 L170 176 L170 160 L186 160 L186 180 L214 180 L214 156 L232 156 L232 172 L256 172 L256 148 L274 148 L274 168 L292 168 L292 208 Z" fill="#241530" opacity=".85"/>';
    b += glow(200, 178, 60, '#f0d9a8', .12);
    // 红幕
    b += '<path d="M0 0 H96 Q76 100 92 236 H0 Z" fill="#6e2434"/><path d="M400 0 H304 Q324 100 308 236 H400 Z" fill="#6e2434"/>';
    for (var k = 0; k < 4; k++) {
      b += '<path d="M' + (14 + k * 22) + ' 0 Q' + (6 + k * 22) + ' 110 ' + (14 + k * 22) + ' 236" fill="none" stroke="#4a1624" stroke-width="5" opacity=".65"/>';
      b += '<path d="M' + (386 - k * 22) + ' 0 Q' + (394 - k * 22) + ' 110 ' + (386 - k * 22) + ' 236" fill="none" stroke="#4a1624" stroke-width="5" opacity=".65"/>';
    }
    b += '<path d="M92 228 l8 14 l8 -14 M308 228 l8 14 l8 -14" fill="none" stroke="#c9a15f" stroke-width="3"/>';
    // 顶部帷幔
    b += '<path d="M86 0 H314 V20 Q288 34 262 20 Q236 34 210 20 Q184 34 158 20 Q132 34 106 20 L86 22 Z" fill="#7d2430"/><path d="M86 20 Q110 34 132 20 Q158 34 184 20 Q210 34 236 20 Q262 34 288 20 Q302 28 314 20" fill="none" stroke="#c9a15f" stroke-width="2" opacity=".7"/>';
    // 舞台地板
    b += '<rect x="0" y="236" width="400" height="64" fill="#2a1a22"/><path d="M0 252 H400 M0 268 H400 M0 286 H400" stroke="#1a0f16" stroke-width="1.4"/>';
    b += '<rect x="76" y="232" width="248" height="8" fill="#4a2f38"/>';
    // 台柱（左）
    b += person(112, 236, 1.5, '#8a2a3a', '#f0d6ba', '#a03a4a');
    b += '<path d="M126 196 q16 -14 22 -4" fill="none" stroke="#f0d6ba" stroke-width="5" stroke-linecap="round"/>';
    b += '<path d="M100 178 q12 -22 24 0" fill="none" stroke="#e6c383" stroke-width="2.4"/>';
    // 龙套（中）
    b += person(224, 236, 1.25, '#4a5a8a', '#f0d6ba', '#5a6a9a');
    b += '<ellipse cx="224" cy="188" rx="15" ry="4" fill="#c9a15f"/><path d="M216 188 q8 -12 16 0" fill="#c9a15f"/>';
    // 醉汉（右，靠在柱子上）
    b += person(316, 252, 1.2, '#3a2a3a', '#d9b89a', '#4a3345');
    b += '<path d="M330 214 q14 -3 18 8" stroke="#3a2a3a" stroke-width="4" fill="none"/><ellipse cx="350" cy="226" rx="6" ry="8" fill="#6a4a2a"/>';
    // 脚灯
    for (k = 0; k < 7; k++) {
      var fx = 96 + k * 34;
      b += glow(fx, 230, 12, '#ffcf7a', .34) + '<ellipse cx="' + fx + '" cy="230" rx="4" ry="3" fill="#ffd98a" class="sc-flick"/>';
    }
    // 观众剪影
    b += figureRow(298, 14, '#0b0710', .9, 55);
    return a.out(b);
  }

  function zyBackstage() {
    var a = Art('zyb', '0 0 400 300');
    var bg = a.lin('#1a1022', '#2a1830', '#110a17');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    b += glow(104, 130, 86, '#ffd48a', .18);
    // 化妆镜
    b += '<rect x="52" y="60" width="104" height="112" rx="4" fill="#3a2436" stroke="#c9a15f" stroke-width="4"/><rect x="64" y="72" width="80" height="88" fill="#f0dcc2" opacity=".85"/>';
    b += '<path d="M78 92 h52 M78 104 h38 M78 116 h44" stroke="#b08a6a" stroke-width="2" opacity=".5"/>';
    for (var k = 0; k < 9; k++) {
      var ang = k * Math.PI / 4.5, bx = 104 + Math.cos(ang) * 60, by = 116 + Math.sin(ang) * 62;
      if (k === 0) { bx = 104; by = 60; } if (k === 2) { bx = 156; by = 116; } if (k === 4) { bx = 104; by = 172; } if (k === 6) { bx = 52; by = 116; }
      b += '<circle cx="' + bx.toFixed(0) + '" cy="' + by.toFixed(0) + '" r="4.4" fill="#ffe0a0" class="sc-flick"/><circle cx="' + bx.toFixed(0) + '" cy="' + by.toFixed(0) + '" r="10" fill="#ffd48a" opacity=".2" class="sc-soft2"/>';
    }
    // 戏服架
    b += '<line x1="236" y1="70" x2="386" y2="70" stroke="#6a4a5a" stroke-width="3"/><line x1="240" y1="70" x2="240" y2="228" stroke="#4a3345" stroke-width="3"/><line x1="382" y1="70" x2="382" y2="228" stroke="#4a3345" stroke-width="3"/>';
    function robe(x, c) {
      return '<path d="M' + x + ' 74 l-16 20 l8 8 l6 -8 v74 h26 v-74 l6 8 l8 -8 l-16 -20 q-10 -8 -22 0 z" fill="' + c + '"/><path d="M' + x + ' 78 v92" stroke="#000" stroke-width="1" opacity=".2"/>';
    }
    b += robe(262, '#7a2a3a') + robe(298, '#4a5a8a') + robe(334, '#c9a15f') + robe(366, '#5a3a6a');
    // 裂了的纸月亮（委托）
    b += moonShape(214, 130, 30, '#f4e6c8', '#f0d9a8', .3);
    b += '<path d="M200 112 l10 16 l-8 12 l12 14" fill="none" stroke="#8a6a5a" stroke-width="2" opacity=".7"/>';
    // 阿纸
    b += person(96, 262, 1.42, '#3a3048', '#efd2b6', '#4a3c5c');
    b += '<ellipse cx="120" cy="232" rx="14" ry="6" fill="#e9dcc4"/><path d="M112 232 q8 -8 16 0" fill="#c9a15f" opacity=".7"/>';
    // 道具箱（护符）
    b += '<rect x="288" y="188" width="52" height="40" fill="#4a3222"/><rect x="288" y="188" width="52" height="8" fill="#6a4a32"/><rect x="300" y="176" width="28" height="14" fill="#3d2818"/><path d="M314 188 v40" stroke="#c9a15f" stroke-width="2" opacity=".6"/>';
    // 旧纸摊
    b += '<rect x="188" y="212" width="52" height="28" fill="#3a2a3a"/><rect x="194" y="204" width="40" height="8" fill="#d9c39a" transform="rotate(-4 214 208)"/><rect x="198" y="198" width="34" height="8" fill="#efe0c4" transform="rotate(5 215 202)"/>';
    // 地板
    b += '<rect x="0" y="252" width="400" height="48" fill="#140c1a"/>';
    return a.out(b);
  }

  function zyWorkshop() {
    var a = Art('zyw', '0 0 400 300');
    var bg = a.lin('#1c1226', '#2e1c3a', '#140c1c');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    b += glow(200, 150, 140, '#f0d9a8', .16);
    // 棚顶与挂杆
    b += '<path d="M0 0 H400 V26 L382 40 H18 L0 26 Z" fill="#0f0a16"/>';
    b += '<line x1="0" y1="64" x2="400" y2="64" stroke="#5a3f55" stroke-width="4"/><line x1="0" y1="88" x2="400" y2="88" stroke="#3d2a3a" stroke-width="2"/>';
    // 挂着的纸月亮
    var ms = [[44, 100, 14], [104, 118, 20], [160, 94, 11], [236, 112, 17], [300, 100, 22], [354, 122, 13]];
    for (var i = 0; i < ms.length; i++) {
      b += '<line x1="' + ms[i][0] + '" y1="' + (i % 2 ? 88 : 64) + '" x2="' + ms[i][0] + '" y2="' + (ms[i][1] - ms[i][2]) + '" stroke="#6a4a6a" stroke-width="1.2"/>' + moonShape(ms[i][0], ms[i][1], ms[i][2], '#f4e6c8', '#f0d9a8', .22);
    }
    // 梯子与后生
    b += '<line x1="78" y1="118" x2="70" y2="256" stroke="#5a3f2a" stroke-width="5"/><line x1="108" y1="118" x2="100" y2="256" stroke="#5a3f2a" stroke-width="5"/>';
    for (var k = 0; k < 6; k++) b += '<line x1="' + (76 - k * 1.6) + '" y1="' + (136 + k * 22) + '" x2="' + (106 - k * 1.6) + '" y2="' + (136 + k * 22) + '" stroke="#5a3f2a" stroke-width="3.4"/>';
    b += person(112, 224, 1.35, '#4a3a5a', '#efd2b6', '#5a486c');
    b += '<path d="M126 186 q14 -16 24 -8" fill="none" stroke="#efd2b6" stroke-width="5" stroke-linecap="round"/>';
    // 工作台与竹篾、浆糊
    b += '<rect x="176" y="190" width="116" height="12" fill="#4a3022"/><rect x="184" y="202" width="8" height="44" fill="#2e1c12"/><rect x="276" y="202" width="8" height="44" fill="#2e1c12"/>';
    b += '<path d="M186 190 q30 -22 56 0 q16 -14 34 0" fill="none" stroke="#c9a15f" stroke-width="2.4"/>';
    b += '<ellipse cx="258" cy="184" rx="12" ry="7" fill="#d9c9a8"/><ellipse cx="258" cy="180" rx="10" ry="5" fill="#f0e6d0"/><path d="M262 174 q4 -8 8 -4" stroke="#c9a15f" stroke-width="2" fill="none"/>';
    b += '<rect x="204" y="170" width="26" height="18" rx="3" fill="#e9dcc4" transform="rotate(-6 217 179)"/>';
    // 灯
    b += lantern(330, 176, 1.1, '#f0b04a', '#ffe0a3', '#f0a03c');
    // 地板
    b += '<rect x="0" y="256" width="400" height="44" fill="#130c1a"/>';
    // 散落的纸屑
    for (k = 0; k < 14; k++) b += '<rect x="' + (140 + (k * 47) % 230) + '" y="' + (240 + (k * 13) % 46) + '" width="6" height="3" rx="1" fill="#e9dcc4" opacity=".35" transform="rotate(' + (k * 37 % 60 - 30) + ' 0 0)"/>';
    return a.out(b);
  }

  function zyBooth() {
    var a = Art('zybo', '0 0 400 300');
    var bg = a.lin('#1c1024', '#2f1a38', '#120b18');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    // 木板墙
    for (var k = 0; k < 9; k++) b += '<rect x="' + (k * 46) + '" y="0" width="44" height="300" fill="#2a1a2c" opacity="' + (k % 2 ? .55 : .3) + '"/><line x1="' + (k * 46) + '" y1="0" x2="' + (k * 46) + '" y2="300" stroke="#160d1a" stroke-width="2"/>';
    // 右侧幕布
    b += '<path d="M340 0 H400 V300 H352 Q334 150 340 0 Z" fill="#6e2434"/><path d="M356 0 Q348 150 362 300" fill="none" stroke="#4a1624" stroke-width="5" opacity=".6"/>';
    // 招牌
    b += '<rect x="122" y="40" width="156" height="40" rx="3" fill="#3a2338" stroke="#c9a15f" stroke-width="2"/>';
    b += '<path d="M146 56 h28 M146 66 h20 M170 52 l10 18 M182 56 h24 M188 62 h12 M188 68 h12" stroke="#e0b05a" stroke-width="2.4" opacity=".85"/>';
    b += '<circle cx="260" cy="60" r="9" fill="#f4e6c8" opacity=".85"/><circle cx="200" cy="32" r="4" fill="#ffe0a0" class="sc-flick"/>';
    // 售票窗口
    b += '<rect x="128" y="96" width="144" height="112" rx="4" fill="#3a2338" stroke="#c9a15f" stroke-width="3"/>';
    b += '<rect x="140" y="108" width="120" height="72" fill="#ffd98a" opacity=".85"/><rect x="140" y="108" width="120" height="72" fill="none" stroke="#241326" stroke-width="2"/>';
    b += glow(200, 144, 70, '#ffd27d', .3);
    // 窗口里的签筒与算盘
    b += '<rect x="176" y="150" width="26" height="30" rx="2" fill="#6a3a2a"/><path d="M180 150 v-16 M186 150 v-20 M192 150 v-14 M198 150 v-18" stroke="#e0b05a" stroke-width="2.4"/>';
    b += '<rect x="216" y="156" width="34" height="22" fill="#3d2818" stroke="#c9a15f" stroke-width="1.4"/><path d="M216 163 h34 M216 170 h34" stroke="#c9a15f" stroke-width="1"/><circle cx="224" cy="159" r="2" fill="#e0b05a"/><circle cx="234" cy="166" r="2" fill="#e0b05a"/><circle cx="242" cy="173" r="2" fill="#e0b05a"/>';
    // 窗口里的人的剪影
    b += '<circle cx="158" cy="146" r="13" fill="#241326"/><path d="M138 180 Q140 154 158 158 Q176 160 178 180 Z" fill="#241326"/>';
    // 窗台与铜铃
    b += '<rect x="120" y="182" width="160" height="10" fill="#5a3a2a"/><rect x="120" y="192" width="160" height="4" fill="#3a2338"/>';
    b += '<circle cx="250" cy="178" r="5" fill="#c9a15f"/><line x1="250" y1="182" x2="250" y2="190" stroke="#c9a15f" stroke-width="1.4"/>';
    // 挂在墙上的小纸月
    b += moonShape(76, 108, 20, '#f4e6c8', '#f0d9a8', .22) + moonShape(96, 176, 11, '#e9dcc4', '#f0d9a8', .18);
    // 地面
    b += '<rect x="0" y="236" width="400" height="64" fill="#170e1e"/>';
    // 地上的红绳栏
    b += '<line x1="40" y1="212" x2="40" y2="270" stroke="#c9a15f" stroke-width="3"/><line x1="80" y1="212" x2="80" y2="270" stroke="#c9a15f" stroke-width="3"/><path d="M40 226 Q60 244 80 226" fill="none" stroke="#8a3242" stroke-width="3"/>';
    return a.out(b);
  }

  function zyProps() {
    var a = Art('zyp', '0 0 400 300');
    var bg = a.lin('#0c0712', '#1a1022', '#08050c');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    b += glow(194, 160, 90, '#e0a850', .18);
    // 木柱与横梁
    b += '<rect x="26" y="0" width="18" height="300" fill="#1c1218"/><rect x="356" y="0" width="18" height="300" fill="#1c1218"/><rect x="0" y="24" width="400" height="16" fill="#1c1218"/>';
    // 置物架
    b += '<rect x="52" y="86" width="124" height="7" fill="#2e1e24"/><rect x="52" y="142" width="124" height="7" fill="#2e1e24"/>';
    for (var k = 0; k < 4; k++) b += '<rect x="' + (60 + k * 28) + '" y="' + (66 + (k % 2) * 5) + '" width="20" height="20" fill="#33222a"/><rect x="' + (60 + k * 28) + '" y="' + (122 + (k % 2) * 4) + '" width="20" height="20" fill="#2a1a22"/>';
    // 挂着的戏服
    var cs = [[250, '#4a2a3a'], [300, '#2f3a56'], [342, '#4a3a2a']];
    for (k = 0; k < cs.length; k++) {
      var x = cs[k][0];
      b += '<line x1="' + x + '" y1="40" x2="' + x + '" y2="62" stroke="#4a3345" stroke-width="2"/>';
      b += '<path d="M' + x + ' 62 l-18 22 l9 8 l7 -8 v76 h30 v-76 l7 8 l9 -8 l-18 -22 q-12 -8 -26 0 z" fill="' + cs[k][1] + '" opacity=".92"/>';
    }
    // 断线木偶（右）
    b += '<line x1="292" y1="24" x2="292" y2="196" stroke="#6a5560" stroke-width="1" opacity=".5"/><line x1="302" y1="24" x2="302" y2="196" stroke="#6a5560" stroke-width="1" opacity=".5"/>';
    b += '<circle cx="297" cy="200" r="12" fill="#c9b7a0"/><circle cx="292" cy="198" r="2.2" fill="#9fe6df" class="sc-flick"/><circle cx="302" cy="198" r="2.2" fill="#9fe6df" class="sc-flick"/>';
    b += '<path d="M284 216 h26 l-4 34 h-18 z" fill="#8a2f3a"/><path d="M284 220 l-16 18 M310 220 l14 14 M290 250 l-6 22 M300 250 l8 22" stroke="#c9b7a0" stroke-width="3" fill="none"/>';
    // 倒地的道具与蜘蛛网
    b += '<rect x="64" y="244" width="70" height="10" fill="#3a2a30" transform="rotate(-8 99 249)"/><rect x="112" y="258" width="42" height="12" fill="#4a3a2a"/><circle cx="150" cy="250" r="9" fill="#d9c9a8" opacity=".8"/>';
    b += '<path d="M40 40 Q90 70 56 96 M40 40 Q70 90 120 50 M360 40 Q320 70 350 100" fill="none" stroke="#8a8a9a" stroke-width="1" opacity=".25"/>';
    // 烛台
    b += '<rect x="188" y="200" width="10" height="46" fill="#4a3a2a"/><rect x="182" y="244" width="22" height="6" fill="#3a2a1c"/><rect x="190" y="184" width="6" height="18" fill="#e9dcc4"/>';
    b += glow(193, 180, 20, '#ffd27d', .45) + '<ellipse cx="193" cy="178" rx="3.4" ry="6" fill="#ffd98a" class="sc-flick"/>';
    // 地面
    b += '<rect x="0" y="264" width="400" height="36" fill="#0d0812"/>';
    return a.out(b);
  }

  B.zhiyue = { overview: zyOverview, locs: { stage: zyStage, backstage: zyBackstage, workshop: zyWorkshop, booth: zyBooth, props: zyProps } };

  /* ======================================================================
     5 停风港 —— 一直没有风
     ====================================================================== */
  function tfFish(x, y, s, c) {
    return '<g opacity=".9"><line x1="' + x + '" y1="' + (y - 16 * s) + '" x2="' + x + '" y2="' + (y - 8 * s) + '" stroke="#5a4a3a" stroke-width="' + s + '"/><path d="M' + (x - 12 * s) + ' ' + y + ' Q' + x + ' ' + (y - 9 * s) + ' ' + (x + 12 * s) + ' ' + y + ' Q' + x + ' ' + (y + 9 * s) + ' ' + (x - 12 * s) + ' ' + y + ' Z" fill="' + c + '"/><path d="M' + (x + 11 * s) + ' ' + y + ' l' + (7 * s) + ' ' + (-6 * s) + ' v' + (12 * s) + ' z" fill="' + c + '"/><circle cx="' + (x - 7 * s) + '" cy="' + (y - 1 * s) + '" r="' + (1.4 * s) + '" fill="#1c2428"/></g>';
  }
  function tfOverview() {
    var a = Art('tfo', '0 0 400 520');
    var sky = a.lin('#8a9ea3', '#5a727b', '#24363e');
    var sea = a.lin('#2c444c', '#12222a');
    var b = '<rect width="400" height="520" fill="' + sky + '"/>';
    b += cloud(90, 80, 76, '#c9d6d6', .35) + cloud(300, 120, 66, '#c9d6d6', .3) + fog(170, '#b9c9c9', .16, 40);
    // 海
    b += water(296, 224, sea, '#6a8e98', .3, 18);
    // 鲸影
    b += '<g opacity=".55"><ellipse cx="248" cy="462" rx="116" ry="24" fill="#081820"/><path d="M130 458 q-24 -16 -40 -4 q14 6 16 18 q14 -6 26 -2 z" fill="#081820"/><circle cx="330" cy="456" r="3" fill="#081820"/></g>';
    b += glow(248, 462, 90, '#0a1a20', .35);
    for (var k = 0; k < 5; k++) b += '<circle cx="' + (206 + k * 16) + '" cy="' + (428 - (k % 2) * 8) + '" r="2" fill="#a8c4c8" opacity=".3"/>';
    // 船坞平台与船骨
    b += '<rect x="18" y="322" width="200" height="22" fill="#2c2520"/><path d="M18 322 h200 v4 h-200 z" fill="#5a4a3c"/>';
    for (k = 0; k < 7; k++) {
      var rx = 44 + k * 24, hh = 60 + Math.sin(k / 6 * Math.PI) * 80;
      b += '<path d="M' + (rx - 10) + ' 322 Q' + (rx + 2) + ' ' + (322 - hh) + ' ' + (rx + 12) + ' ' + (322 - hh) + ' Q' + (rx + 24) + ' ' + (322 - hh * .7) + ' ' + (rx + 30) + ' 322" fill="none" stroke="#6a533c" stroke-width="6" opacity=".8"/>';
    }
    b += '<rect x="112" y="184" width="7" height="140" fill="#4a3a2c"/><line x1="115" y1="196" x2="46" y2="322" stroke="#5a4a3a" stroke-width="1.4" opacity=".7"/><line x1="115" y1="196" x2="196" y2="322" stroke="#5a4a3a" stroke-width="1.4" opacity=".7"/>';
    // 栈桥
    b += '<path d="M222 330 L352 340 L356 350 L224 340 Z" fill="#4a3c30"/><path d="M232 340 v40 M272 342 v40 M312 345 v38 M346 350 v36" stroke="#3a2e24" stroke-width="5"/>';
    // 晒鱼场
    b += '<line x1="22" y1="372" x2="140" y2="378" stroke="#4a3c2c" stroke-width="3"/>';
    for (k = 0; k < 5; k++) b += tfFish(40 + k * 22, 392 + (k % 2) * 8, .8, '#8a8578');
    b += '<line x1="26" y1="396" x2="26" y2="446" stroke="#3a2e24" stroke-width="3"/><line x1="138" y1="398" x2="138" y2="446" stroke="#3a2e24" stroke-width="3"/>';
    b += '<rect x="14" y="444" width="138" height="10" fill="#2a241e"/>';
    // 酒棚
    b += '<rect x="292" y="372" width="82" height="64" fill="#2a221c"/><path d="M284 374 L333 348 L382 374 Z" fill="#3d2a20"/><rect x="304" y="390" width="26" height="20" fill="#e8b45c" opacity=".8"/><rect x="340" y="392" width="14" height="44" fill="#1c1612"/>';
    b += glow(322, 400, 40, '#ffb45c', .3) + lantern(366, 384, .8, '#e8a04a', '#ffe0a3', '#e8903a');
    // 水道口
    b += '<ellipse cx="208" cy="452" rx="36" ry="20" fill="#061216"/><ellipse cx="208" cy="452" rx="36" ry="20" fill="none" stroke="#3a4a4e" stroke-width="4"/><path d="M190 470 q18 10 36 0" fill="none" stroke="#4f7a84" stroke-width="2" opacity=".6"/>';
    b += glow(208, 454, 26, '#2a7a86', .2);
    // 前景暗色堤岸
    b += '<path d="M0 480 Q90 468 180 486 T400 478 L400 520 L0 520 Z" fill="#0d1a20" opacity=".9"/>';
    return a.out(b);
  }

  function tfDock() {
    var a = Art('tfd', '0 0 400 300');
    var bg = a.lin('#2a251f', '#1e1a15', '#12100c');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    // 窗光
    b += '<rect x="310" y="26" width="70" height="54" fill="#a8b8b8" opacity=".3"/><path d="M310 26 L150 300 L260 300 L380 80 Z" fill="#cfdada" opacity=".07"/>';
    b += '<rect x="310" y="26" width="70" height="54" fill="none" stroke="#4a3c2c" stroke-width="4"/><path d="M345 26 V80 M310 53 H380" stroke="#4a3c2c" stroke-width="2"/>';
    // 船骨（大）
    b += '<path d="M74 246 Q92 96 200 78 Q308 96 326 246" fill="none" stroke="#6a533c" stroke-width="11"/>';
    b += '<path d="M102 246 Q118 124 200 106 Q282 124 298 246" fill="none" stroke="#5a4632" stroke-width="8"/>';
    b += '<path d="M136 246 Q148 156 200 140 Q252 156 264 246" fill="none" stroke="#4f3d2c" stroke-width="7"/>';
    b += '<path d="M170 246 Q178 190 200 176 Q222 190 230 246" fill="none" stroke="#463626" stroke-width="6"/>';
    b += '<path d="M84 210 H316 M98 170 H302 M118 134 H282" stroke="#5a4632" stroke-width="3" opacity=".5"/>';
    b += '<rect x="196" y="70" width="8" height="176" fill="#3d2e20" opacity=".8"/>';
    // 地板与木屑
    b += '<rect x="0" y="244" width="400" height="56" fill="#1a1510"/><path d="M0 258 H400 M0 274 H400" stroke="#2a221a" stroke-width="1.4"/>';
    for (var k = 0; k < 18; k++) b += '<ellipse cx="' + (40 + (k * 53) % 320) + '" cy="' + (252 + (k * 17) % 40) + '" rx="' + (3 + k % 3 * 2) + '" ry="1.6" fill="#c9a876" opacity=".4"/>';
    // 小帆
    b += person(96, 262, 1.45, '#3d3a2e', '#e2c6a4', '#4f4a3a');
    b += '<path d="M114 222 l22 -10 l4 6 l-20 12 z" fill="#8a8f96"/><path d="M116 222 l-10 6" stroke="#4a3626" stroke-width="5" stroke-linecap="round"/>';
    // 三块船板（委托）
    b += '<rect x="176" y="226" width="70" height="9" fill="#c9a876" transform="rotate(-6 211 230)"/><rect x="180" y="214" width="66" height="9" fill="#b8946a" transform="rotate(4 213 218)"/><rect x="184" y="202" width="62" height="9" fill="#d2b282" transform="rotate(-2 215 206)"/>';
    // 工具架
    b += '<rect x="272" y="120" width="86" height="66" fill="#2c241c" stroke="#4a3a2a" stroke-width="4"/><path d="M272 142 H358" stroke="#4a3a2a" stroke-width="3"/>';
    b += '<path d="M288 142 v26 M288 168 h-6 v8 h12 v-8 z M306 142 l6 22" stroke="#b9a58a" stroke-width="3" fill="none"/><circle cx="312" cy="166" r="6" fill="none" stroke="#b9a58a" stroke-width="3"/><rect x="330" y="128" width="8" height="34" fill="#8a6a4a" transform="rotate(12 334 145)"/>';
    b += '<rect x="344" y="150" width="10" height="22" fill="#c9a15f" opacity=".8"/>';
    // 船钉坠挂在架边
    b += '<line x1="350" y1="186" x2="350" y2="200" stroke="#c9a15f" stroke-width="1.6"/><path d="M344 200 h12 l-2 16 h-8 z" fill="#d8b36a"/>';
    // 吊灯
    b += '<line x1="180" y1="0" x2="180" y2="26" stroke="#4a3c2c" stroke-width="1.6"/>' + lantern(180, 38, .9, '#e8a04a', '#ffe0a3', '#e8903a');
    return a.out(b);
  }

  function tfPier() {
    var a = Art('tfp', '0 0 400 300');
    var sky = a.lin('#9fb2b4', '#778f96', '#3a525a');
    var b = '<rect width="400" height="300" fill="' + sky + '"/>';
    b += cloud(110, 54, 70, '#d9e4e2', .4) + cloud(320, 84, 56, '#d9e4e2', .34);
    // 无风的旗
    b += '<line x1="70" y1="96" x2="70" y2="210" stroke="#2a2a28" stroke-width="4"/><path d="M70 100 q-18 10 -30 0 q10 8 30 4 z" fill="#7a3a34" opacity=".8"/><path d="M354 106 v110 M354 108 q14 8 24 2 q-10 6 -24 2 z" fill="#3a4a52" stroke="#2a2a28" stroke-width="3"/>';
    // 海面
    b += water(158, 142, a.lin('#7c979c', '#3a565e'), '#d0dedd', .35, 18);
    // 远处鲸影
    b += '<ellipse cx="318" cy="202" rx="46" ry="9" fill="#213a42" opacity=".45"/><path d="M276 200 q-12 -8 -20 -2 q8 4 8 8 q8 -4 12 -2 z" fill="#213a42" opacity=".45"/>';
    // 栈桥
    b += '<path d="M0 300 L0 240 L246 190 L292 194 L298 208 L86 300 Z" fill="#5a4a3a"/>';
    b += '<path d="M0 240 L246 190 L248 196 L0 250 Z" fill="#8a7358"/>';
    for (var k = 0; k < 8; k++) b += '<line x1="' + (34 + k * 32) + '" y1="' + (232 - k * 6.4) + '" x2="' + (36 + k * 32) + '" y2="' + (262 - k * 6.4) + '" stroke="#3a2e22" stroke-width="2" opacity=".7"/>';
    // 缆桩
    b += '<rect x="140" y="196" width="12" height="42" fill="#3a2e22"/><ellipse cx="146" cy="196" rx="10" ry="4" fill="#5a4a3a"/><rect x="214" y="182" width="12" height="40" fill="#3a2e22"/><ellipse cx="220" cy="182" rx="10" ry="4" fill="#5a4a3a"/><rect x="268" y="186" width="12" height="34" fill="#3a2e22"/>';
    b += '<path d="M146 206 Q200 230 220 192" fill="none" stroke="#b9a58a" stroke-width="2.4" opacity=".7"/>';
    // 老水手
    b += person(96, 262, 1.45, '#3a4248', '#d2b898', '#4a545c');
    b += '<path d="M76 220 q10 12 24 2" fill="none" stroke="#3a4248" stroke-width="5"/>';
    // 盐袋
    b += '<path d="M178 226 q4 -22 20 -22 q16 0 20 22 q-20 8 -40 0 z" fill="#c9b998"/><path d="M186 208 l6 -8 l6 8" fill="none" stroke="#8a7a5a" stroke-width="3"/><path d="M198 230 q4 -18 18 -18 q14 0 18 18 q-18 8 -36 0 z" fill="#b9a888"/>';
    // 钓竿
    b += '<path d="M300 232 L342 132" stroke="#6a5438" stroke-width="3"/><line x1="342" y1="132" x2="352" y2="212" stroke="#d0dedd" stroke-width="1" opacity=".7"/><ellipse cx="352" cy="214" rx="8" ry="2.4" fill="none" stroke="#d0dedd" stroke-width="1.2" opacity=".7"/><circle cx="352" cy="212" r="2.4" fill="#e6b45c"/>';
    b += '<rect x="292" y="232" width="14" height="30" fill="#4a3a2a"/><ellipse cx="299" cy="232" rx="10" ry="4" fill="#6a563e"/>';
    // 雾
    b += fog(140, '#dfe9e6', .2, 22) + fog(118, '#dfe9e6', .14, 16);
    return a.out(b);
  }

  function tfFishyard() {
    var a = Art('tff', '0 0 400 300');
    var bg = a.lin('#7c9296', '#5a7278', '#2c3d42');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    b += water(96, 60, '#3a555c', '#9fb8ba', .3, 8);
    // 竹架
    var xs = [18, 112, 206, 300, 386];
    for (var i = 0; i < xs.length; i++) b += '<line x1="' + xs[i] + '" y1="40" x2="' + xs[i] + '" y2="250" stroke="#5a4a32" stroke-width="5"/>';
    b += '<line x1="0" y1="72" x2="400" y2="72" stroke="#6a563a" stroke-width="5"/><line x1="0" y1="116" x2="400" y2="116" stroke="#5a4a32" stroke-width="4"/><line x1="0" y1="164" x2="400" y2="164" stroke="#5a4a32" stroke-width="4"/><line x1="0" y1="208" x2="400" y2="208" stroke="#4a3c2a" stroke-width="3"/>';
    // 挂着的鱼
    var r = rnd(91);
    for (i = 0; i < 14; i++) {
      var fx = 28 + i * 26 + r() * 8, row = i % 3, fy = 92 + row * 44 + r() * 6;
      b += tfFish(fx, fy, .78 + r() * .2, row === 1 ? '#b9b2a0' : '#8f8a7c');
    }
    // 地面/码头
    b += '<rect x="0" y="246" width="400" height="54" fill="#3a322a"/><path d="M0 246 h400 v5 h-400 z" fill="#5a4f40"/>';
    // 阿嫂
    b += person(88, 264, 1.45, '#4a3a45', '#e2c6a4', '#5a4854');
    b += '<path d="M108 226 l22 -8" stroke="#c9a15f" stroke-width="4" stroke-linecap="round"/><ellipse cx="132" cy="216" rx="12" ry="5" fill="#c9a15f"/>';
    // 鱼汤锅
    b += '<rect x="152" y="204" width="64" height="12" rx="3" fill="#3a3a3e"/><ellipse cx="184" cy="202" rx="32" ry="12" fill="#5a5a60"/><ellipse cx="184" cy="196" rx="30" ry="10" fill="#d9cbb0"/><ellipse cx="184" cy="196" rx="22" ry="6" fill="#c9b89a"/>';
    b += steam(176, 188, .9, '#fff6e8') + steam(192, 186, .8, '#fff6e8');
    b += '<path d="M156 216 v24 M212 216 v24" stroke="#2a2a2e" stroke-width="4"/>';
    b += glow(184, 198, 40, '#ffb45c', .25);
    // 旧货筐
    b += '<path d="M246 218 l52 0 l-6 34 l-40 0 z" fill="#8a6a44"/><path d="M246 218 l52 0 l-2 7 l-48 0 z" fill="#a8845a"/><path d="M256 222 v28 M270 222 v28 M284 222 v28" stroke="#5a4228" stroke-width="1.6" opacity=".6"/>';
    b += '<circle cx="262" cy="216" r="7" fill="#3d5a5a"/><rect x="274" y="208" width="16" height="10" fill="#6a4a4a"/><circle cx="288" cy="214" r="5" fill="#c9a15f"/>';
    // 要出港的渔人
    b += person(336, 266, 1.35, '#33424a', '#d2b898', '#3f5058');
    b += '<path d="M352 232 q14 6 16 22 q-12 4 -20 -4 z" fill="#8a7a5a"/>';
    // 雾气
    b += fog(150, '#e2ecea', .16, 20) + fog(210, '#e2ecea', .1, 14);
    return a.out(b);
  }

  function tfTavern() {
    var a = Art('tft', '0 0 400 300');
    var bg = a.lin('#201811', '#2e2218', '#130e0a');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    b += glow(204, 122, 120, '#ffb45c', .22);
    // 木板墙
    for (var k = 0; k < 10; k++) b += '<rect x="' + (k * 41) + '" y="0" width="39" height="300" fill="#2a1e15" opacity="' + (k % 2 ? .5 : .25) + '"/><line x1="' + (k * 41) + '" y1="0" x2="' + (k * 41) + '" y2="300" stroke="#130d08" stroke-width="2"/>';
    // 小窗
    b += '<rect x="44" y="46" width="56" height="44" fill="#6f8a8e" opacity=".45"/><path d="M72 46 V90 M44 68 H100" stroke="#1c130c" stroke-width="3"/><rect x="44" y="46" width="56" height="44" fill="none" stroke="#3a2a1c" stroke-width="4"/>';
    // 吊灯
    b += '<line x1="204" y1="0" x2="204" y2="40" stroke="#4a3c2c" stroke-width="2"/>' + lantern(204, 54, 1.15, '#e8a04a', '#ffe0a3', '#e8903a');
    // 酒桶
    b += '<ellipse cx="46" cy="240" rx="24" ry="34" fill="#4a3220"/><ellipse cx="46" cy="240" rx="24" ry="34" fill="none" stroke="#2a1c10" stroke-width="3"/><path d="M24 228 h44 M24 252 h44" stroke="#2a1c10" stroke-width="3"/><ellipse cx="46" cy="212" rx="14" ry="5" fill="#6a4a30"/>';
    b += '<ellipse cx="84" cy="254" rx="20" ry="26" fill="#3d2a1c"/><path d="M66 246 h36 M66 262 h36" stroke="#241810" stroke-width="2.4"/>';
    // 桌与赌具
    b += '<rect x="136" y="186" width="138" height="14" rx="2" fill="#5a3f2a"/><rect x="136" y="186" width="138" height="4" fill="#8a6a48"/><rect x="146" y="200" width="10" height="58" fill="#3a281a"/><rect x="254" y="200" width="10" height="58" fill="#3a281a"/>';
    b += '<ellipse cx="204" cy="182" rx="16" ry="6" fill="#c9a15f" opacity=".85"/><rect x="190" y="164" width="28" height="20" rx="4" fill="#8a2f2a"/><path d="M190 172 h28" stroke="#d8b36a" stroke-width="2"/>';
    b += '<circle cx="240" cy="182" r="4" fill="#d8b36a"/><circle cx="250" cy="178" r="4" fill="#d8b36a"/><circle cx="246" cy="188" r="4" fill="#d8b36a"/>';
    b += '<rect x="152" y="176" width="22" height="14" fill="#e9dcc4" transform="rotate(-12 163 183)"/><rect x="160" y="180" width="20" height="12" fill="#d9c9a8" transform="rotate(8 170 186)"/>';
    // 两个船工
    b += person(112, 268, 1.5, '#2f3a40', '#c9b090', '#3b474e');
    b += person(296, 268, 1.5, '#3a3230', '#c9b090', '#483e3a');
    b += '<path d="M72 232 q14 10 30 2" fill="none" stroke="#2f3a40" stroke-width="5"/><path d="M320 230 q12 10 24 4" fill="none" stroke="#3a3230" stroke-width="5"/>';
    // 架上的瓶船
    b += '<rect x="312" y="112" width="58" height="6" fill="#3d2a1c"/><path d="M322 112 q6 -22 14 -24 q8 -2 8 8 v16 z" fill="none" stroke="#9fb8b8" stroke-width="2" opacity=".7"/><path d="M334 96 l8 -14 l8 14 z" fill="#c9b998" opacity=".7"/>';
    // 地上零钱
    for (k = 0; k < 6; k++) b += '<circle cx="' + (168 + k * 24) + '" cy="' + (272 + (k % 2) * 6) + '" r="3" fill="#d8b36a" opacity="' + (.35 + (k % 3) * .12) + '"/>';
    return a.out(b);
  }

  function tfCanal() {
    var a = Art('tfc', '0 0 400 300');
    var bg = a.lin('#0a1216', '#122228', '#060c0f');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    // 砖墙
    for (var k = 0; k < 7; k++) b += '<path d="M0 ' + (20 + k * 34) + ' H400" stroke="#1a2c32" stroke-width="1.4" opacity=".6"/><path d="M' + (k % 2 ? 40 : 80) + ' ' + (20 + k * 34) + ' v34 M' + (k % 2 ? 140 : 180) + ' ' + (20 + k * 34) + ' v34 M' + (k % 2 ? 240 : 280) + ' ' + (20 + k * 34) + ' v34 M' + (k % 2 ? 340 : 380) + ' ' + (20 + k * 34) + ' v34" stroke="#1a2c32" stroke-width="1.2" opacity=".45"/>';
    // 光束
    b += '<path d="M36 0 L120 0 L230 300 L90 300 Z" fill="#ffd98a" opacity=".07"/>' + glow(70, 30, 40, '#ffd27d', .3);
    b += '<rect x="30" y="14" width="16" height="22" rx="3" fill="#3a2a1c"/><circle cx="38" cy="40" r="5" fill="#ffd98a" class="sc-flick"/>';
    // 石阶
    b += '<path d="M0 300 L0 196 L64 196 L64 214 L118 214 L118 238 L176 238 L176 264 L230 264 L230 300 Z" fill="#1c3038"/>';
    b += '<path d="M0 196 H64 V214 H118 V238 H176 V264 H230" fill="none" stroke="#3d5a62" stroke-width="3" opacity=".7"/>';
    // 水
    b += water(244, 56, '#05121a', '#3d7a86', .3, 12);
    b += glow(210, 268, 50, '#2a8a94', .16);
    // 鳄鱼般的眼睛
    b += glow(310, 236, 34, '#c9d66a', .16) + '<ellipse cx="300" cy="236" rx="9" ry="4" fill="#c9d66a" opacity=".9" class="sc-flick"/><ellipse cx="322" cy="236" rx="9" ry="4" fill="#c9d66a" opacity=".9" class="sc-flick"/><circle cx="300" cy="236" r="1.6" fill="#1a2410"/><circle cx="322" cy="236" r="1.6" fill="#1a2410"/>';
    b += '<path d="M272 252 q36 -12 70 0 q-30 8 -70 0 z" fill="#0a1a1c" opacity=".8"/>';
    // 铁链与木桩
    b += '<path d="M240 0 q10 60 -4 116" fill="none" stroke="#3d4a4e" stroke-width="4" stroke-dasharray="8 5"/><rect x="338" y="120" width="14" height="150" fill="#2a2620"/><ellipse cx="345" cy="120" rx="12" ry="5" fill="#4a443a"/><path d="M345 128 q-10 20 0 40" fill="none" stroke="#8a7a5a" stroke-width="3" opacity=".6"/>';
    // 水滴
    for (k = 0; k < 8; k++) b += '<circle cx="' + (60 + (k * 47) % 300) + '" cy="' + (30 + (k * 31) % 190) + '" r="1.4" fill="#8fd6d0" opacity=".45"/>';
    return a.out(b);
  }

  B.tingfeng = { overview: tfOverview, locs: { dock: tfDock, pier: tfPier, fishyard: tfFishyard, tavern: tfTavern, canal: tfCanal } };

  /* ======================================================================
     6 遗忘岛 —— 什么都收，什么都忘
     ====================================================================== */
  function ywOverview() {
    var a = Art('ywo', '0 0 400 520');
    var sky = a.lin('#1a130e', '#2e2218', '#231a13');
    var b = '<rect width="400" height="520" fill="' + sky + '"/>' + stars(37, 22, 240, '#e6d3b3', .4);
    b += fog(240, '#c9b08a', .12, 34) + fog(330, '#c9b08a', .1, 28);
    // 当铺
    b += '<rect x="142" y="152" width="116" height="190" fill="#2e2118"/>' + roof(134, 160, 132, 26, '#1f1610');
    b += '<rect x="150" y="166" width="100" height="6" fill="#4a3626"/>';
    b += building(160, 196, 34, 44, 'rgba(0,0,0,0)', '#e8b45c', 2, 2, .82) + building(208, 196, 34, 44, 'rgba(0,0,0,0)', '#e8b45c', 2, 2, .82);
    b += '<rect x="152" y="252" width="96" height="4" fill="#4a3626"/>';
    b += '<rect x="176" y="270" width="48" height="72" fill="#1a120d"/><rect x="178" y="272" width="44" height="66" fill="none" stroke="#4a3626" stroke-width="2"/><path d="M200 272 V338" stroke="#4a3626" stroke-width="2"/>';
    b += '<rect x="138" y="342" width="124" height="8" fill="#4a3a2c"/><rect x="128" y="350" width="144" height="8" fill="#3a2e22"/>';
    // 当铺招牌
    b += '<line x1="200" y1="160" x2="200" y2="186" stroke="#8a6a44" stroke-width="2"/><rect x="180" y="186" width="40" height="50" rx="2" fill="#1c130d" stroke="#c9a15f" stroke-width="2"/>';
    b += '<text x="200" y="221" text-anchor="middle" font-size="30" font-family="serif" fill="#e6c383">当</text>';
    b += glow(200, 212, 34, '#e8b45c', .25) + lantern(146, 214, .85, '#e8a04a', '#ffe0a3', '#e8903a') + lantern(254, 214, .85, '#e8a04a', '#ffe0a3', '#e8903a');
    // 名字墙（左）
    b += '<rect x="16" y="286" width="112" height="86" fill="#3a2f24"/><rect x="10" y="280" width="124" height="8" fill="#241c15"/>';
    for (var k = 0; k < 28; k++) {
      var px = 24 + (k % 7) * 14, py = 298 + Math.floor(k / 7) * 16;
      b += '<rect x="' + px + '" y="' + py + '" width="10" height="11" fill="' + (k % 4 === 0 ? '#c9a15f' : '#8a7358') + '" opacity="' + (.35 + (k % 5) * .12) + '"/>';
    }
    b += lantern(64, 268, .85, '#e8b45c', '#ffe6b0', '#e8a850');
    // 茶馆（右）
    b += '<rect x="276" y="292" width="106" height="80" fill="#33261b"/><path d="M268 294 L329 262 L390 294 Z" fill="#241a12"/>';
    b += '<rect x="190" y="0" width="0" height="0"/>';
    b += '<rect x="288" y="308" width="42" height="32" fill="#e8b45c" opacity=".75"/><path d="M309 308 V340 M288 324 H330" stroke="#33261b" stroke-width="2.4"/>';
    b += '<rect x="344" y="314" width="18" height="52" fill="#1c140e"/>';
    b += steam(304, 300, 1.2, '#f0e2c8');
    // 后巷赌局（左下）
    b += '<rect x="108" y="418" width="58" height="8" fill="#4a3a2a"/><rect x="112" y="426" width="6" height="26" fill="#2e2218"/><rect x="156" y="426" width="6" height="26" fill="#2e2218"/>';
    b += glow(137, 406, 26, '#ffd27d', .35) + '<rect x="133" y="398" width="8" height="14" fill="#c9a15f"/><ellipse cx="137" cy="396" rx="4" ry="6" fill="#ffd98a" class="sc-flick"/>';
    // 地窖口（右下）
    b += '<rect x="244" y="424" width="58" height="36" fill="#0c0907"/><rect x="238" y="418" width="70" height="8" fill="#3a2e22"/><path d="M254 426 L292 458 M270 424 L296 444" stroke="#3a2e22" stroke-width="4"/><circle cx="266" cy="438" r="3.4" fill="#ffd27d" opacity=".7" class="sc-flick"/>';
    // 街面
    b += '<path d="M0 360 Q100 354 200 364 T400 358 L400 520 L0 520 Z" fill="#1c1510"/>';
    b += '<path d="M0 470 Q120 460 220 470 T400 464 L400 520 L0 520 Z" fill="#120d09"/>';
    return a.out(b);
  }

  function ywPawn() {
    var a = Art('ywp', '0 0 400 300');
    var bg = a.lin('#241811', '#33241a', '#150e0a');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    b += glow(200, 112, 100, '#e8b45c', .16);
    // 背后货架
    b += '<rect x="10" y="64" width="380" height="6" fill="#3d2c1e"/><rect x="10" y="118" width="380" height="6" fill="#3d2c1e"/>';
    var r = rnd(53);
    for (var k = 0; k < 20; k++) {
      var sx = 18 + (k % 10) * 37, sy = 40 + Math.floor(k / 10) * 54, sw = 20 + r() * 8, sh = 14 + r() * 8;
      b += '<rect x="' + sx.toFixed(0) + '" y="' + (sy + 10).toFixed(0) + '" width="' + sw.toFixed(0) + '" height="' + sh.toFixed(0) + '" rx="2" fill="' + (k % 3 === 0 ? '#5a432c' : '#463322') + '"/><path d="M' + (sx + 2).toFixed(0) + ' ' + (sy + 20).toFixed(0) + ' h' + (sw - 4).toFixed(0) + '" stroke="#8a6a44" stroke-width="1.6" opacity=".5"/>';
    }
    // 最深处那一格（发光）
    b += '<rect x="182" y="84" width="40" height="46" rx="2" fill="#140d09" stroke="#c9a15f" stroke-width="2"/><rect x="190" y="94" width="24" height="28" fill="#e8b45c" opacity=".55" class="sc-flick"/>';
    b += glow(202, 108, 30, '#ffd27d', .35) + '<rect x="188" y="86" width="6" height="42" fill="#a87a3a"/><rect x="208" y="86" width="6" height="42" fill="#a87a3a"/>';
    // 栅栏
    for (k = 0; k < 9; k++) b += '<line x1="' + (132 + k * 19) + '" y1="130" x2="' + (132 + k * 19) + '" y2="176" stroke="#4a3626" stroke-width="2.6" opacity=".85"/>';
    b += '<rect x="126" y="128" width="162" height="6" fill="#4a3626"/>';
    // 阿念 与 掌柜（柜台后）
    b += person(96, 218, 1.4, '#3a4a44', '#e9cfb0', '#465a52');
    b += person(272, 214, 1.42, '#3a2e2a', '#d2b696', '#4a3b35');
    b += '<path d="M258 184 q12 -8 26 -4" fill="none" stroke="#c9b090" stroke-width="2.4"/>';
    // 高柜台
    b += '<rect x="16" y="174" width="368" height="10" fill="#6a4c32"/><rect x="16" y="184" width="368" height="40" fill="#3a281b"/>';
    b += '<path d="M42 190 v28 M96 190 v28 M150 190 v28 M204 190 v28 M258 190 v28 M312 190 v28 M366 190 v28" stroke="#2a1c12" stroke-width="2" opacity=".7"/>';
    b += '<rect x="16" y="178" width="368" height="3" fill="#b08a52" opacity=".6"/>';
    // 阿念的账本与算盘（委托）
    b += '<rect x="168" y="224" width="58" height="38" fill="#4a3322"/><rect x="168" y="224" width="58" height="5" fill="#7a5a36"/>';
    b += '<rect x="176" y="212" width="38" height="10" rx="1" fill="#e9dcc4" transform="rotate(-3 195 217)"/><rect x="180" y="208" width="38" height="10" rx="1" fill="#d9c9a8" transform="rotate(3 199 213)"/>';
    // 放大镜、天平
    b += '<path d="M282 196 a9 9 0 1 0 0.1 0 M289 202 l10 10" fill="none" stroke="#c9a15f" stroke-width="2.4"/><path d="M330 196 h40 M350 196 v-14 M334 182 h32 M334 182 l-6 12 h12 z M366 182 l-6 12 h12 z" fill="none" stroke="#c9a15f" stroke-width="2"/>';
    // 吊灯
    b += '<line x1="200" y1="0" x2="200" y2="26" stroke="#4a3a2a" stroke-width="1.6"/><circle cx="200" cy="34" r="9" fill="#e8b45c" opacity=".8" class="sc-flick"/>' + glow(200, 34, 34, '#e8b45c', .3);
    // 柜台前的地
    b += '<rect x="0" y="250" width="400" height="50" fill="#150e0a"/>';
    for (k = 0; k < 12; k++) b += '<circle cx="' + (30 + (k * 61) % 340) + '" cy="' + (262 + (k * 13) % 26) + '" r="1.6" fill="#e6d3b3" opacity=".25"/>';
    return a.out(b);
  }

  function ywWall() {
    var a = Art('yww', '0 0 400 300');
    var bg = a.lin('#1d1611', '#2e241b', '#15100c');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    // 石墙
    b += '<rect x="0" y="26" width="400" height="206" fill="#3a2f24"/><rect x="0" y="26" width="400" height="8" fill="#211912"/><rect x="0" y="228" width="400" height="8" fill="#211912"/>';
    for (var row = 0; row < 4; row++) b += '<path d="M0 ' + (72 + row * 40) + ' H400" stroke="#2a2118" stroke-width="1.4" opacity=".6"/>';
    // 名字牌
    var r = rnd(67);
    for (var k = 0; k < 60; k++) {
      var x = 10 + (k % 15) * 26 + r() * 4, y = 46 + Math.floor(k / 15) * 40 + r() * 4;
      if (x > 160 && x < 244 && y > 150) continue;
      b += '<rect x="' + x.toFixed(0) + '" y="' + y.toFixed(0) + '" width="16" height="18" rx="1.5" fill="' + (r() < .18 ? '#c9a15f' : '#9a8768') + '" opacity="' + (.22 + r() * .4).toFixed(2) + '"/><path d="M' + (x + 4).toFixed(0) + ' ' + (y + 6).toFixed(0) + ' h8 M' + (x + 4).toFixed(0) + ' ' + (y + 11).toFixed(0) + ' h6" stroke="#2a2118" stroke-width="1.2" opacity=".55"/>';
    }
    // 空着的那块（描名字热点）
    b += '<rect x="168" y="156" width="64" height="66" rx="2" fill="#2a2118" stroke="#c9a15f" stroke-width="1.4" stroke-dasharray="5 4"/><path d="M186 178 h28 M186 192 h18 M196 168 v40" stroke="#e0b05a" stroke-width="2" opacity=".55"/>';
    b += glow(200, 188, 34, '#e8b45c', .18);
    // 灯笼
    b += lantern(70, 56, 1.0, '#e8a04a', '#ffe0a3', '#e8903a') + lantern(336, 56, 1.0, '#e8a04a', '#ffe0a3', '#e8903a');
    // 收条人（左）
    b += person(88, 262, 1.4, '#4a3c33', '#dfc4a4', '#57473c');
    b += '<rect x="100" y="218" width="24" height="14" fill="#e9dcc4" transform="rotate(8 112 225)"/><path d="M102 222 h18 M102 226 h12" stroke="#8a6a4a" stroke-width="1.2" transform="rotate(8 112 225)"/>';
    // 刻名匠的摊子（右）
    b += '<rect x="286" y="196" width="76" height="42" fill="#3d2c1e"/><rect x="280" y="188" width="88" height="9" fill="#5a4028"/><rect x="286" y="196" width="76" height="4" fill="#8a6a44" opacity=".6"/>';
    b += '<path d="M304 188 v-22 M312 188 v-16" stroke="#b9a58a" stroke-width="3"/><circle cx="304" cy="164" r="4" fill="#c9a15f"/><path d="M328 186 l10 -16 l6 4 l-10 16 z" fill="#d8b36a"/>';
    b += '<circle cx="348" cy="180" r="7" fill="none" stroke="#e6c383" stroke-width="3"/>';
    // 地上的名字碎屑与灯
    b += '<rect x="0" y="236" width="400" height="64" fill="#17110d"/>';
    for (k = 0; k < 16; k++) b += '<circle cx="' + (20 + (k * 73) % 360) + '" cy="' + (250 + (k * 17) % 36) + '" r="1.6" fill="#c9b08a" opacity=".28"/>';
    return a.out(b);
  }

  function ywTea() {
    var a = Art('ywt', '0 0 400 300');
    var bg = a.lin('#221710', '#33251a', '#140d09');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    b += glow(196, 110, 120, '#e8b45c', .18);
    // 灶与壶（左后）
    b += '<rect x="26" y="150" width="86" height="60" fill="#2c2119"/><ellipse cx="68" cy="150" rx="40" ry="10" fill="#3d3024"/><path d="M40 150 h56 v22 q-28 14 -56 0 z" fill="#5a4632"/><path d="M86 156 q18 -4 16 -16" fill="none" stroke="#5a4632" stroke-width="5"/><ellipse cx="68" cy="140" rx="26" ry="6" fill="#7a5c3c"/>';
    b += '<ellipse cx="68" cy="196" rx="22" ry="8" fill="#e8843a" opacity=".35" class="sc-flick"/>' + steam(60, 134, 1.0, '#f0e2c8') + steam(76, 132, .8, '#f0e2c8');
    // 墙上的旧茶牌
    for (var k = 0; k < 9; k++) b += '<rect x="' + (142 + (k % 5) * 34) + '" y="' + (44 + Math.floor(k / 5) * 26) + '" width="22" height="15" rx="1.5" fill="#5a432c" opacity="' + (.45 + (k % 3) * .14) + '"/><path d="M' + (146 + (k % 5) * 34) + ' ' + (50 + Math.floor(k / 5) * 26) + ' h14 M' + (146 + (k % 5) * 34) + ' ' + (54 + Math.floor(k / 5) * 26) + ' h9" stroke="#e0c9a0" stroke-width="1.2" opacity=".45"/>';
    // 圆窗
    b += '<circle cx="330" cy="76" r="34" fill="#0e0a07" stroke="#5a432c" stroke-width="5"/><circle cx="330" cy="76" r="27" fill="#e8c98a" opacity=".35"/><path d="M330 49 V103 M303 76 H357" stroke="#5a432c" stroke-width="3"/>' + glow(330, 76, 46, '#ffd27d', .2);
    // 长桌与茶博士
    b += person(88, 256, 1.42, '#4a4438', '#e2c6a4', '#595240');
    b += '<path d="M108 216 q14 8 26 -2" fill="none" stroke="#e2c6a4" stroke-width="5" stroke-linecap="round"/><ellipse cx="140" cy="212" rx="11" ry="7" fill="#7a5c3c"/><path d="M148 208 l10 -6" stroke="#7a5c3c" stroke-width="4"/>';
    b += steam(140, 202, .6, '#f0e2c8');
    b += '<rect x="142" y="212" width="240" height="12" fill="#5a402a"/><rect x="142" y="212" width="240" height="4" fill="#8a6a44"/><rect x="152" y="224" width="10" height="52" fill="#3a281b"/><rect x="362" y="224" width="10" height="52" fill="#3a281b"/>';
    // 忘忧茶（杯）
    b += '<rect x="160" y="196" width="22" height="16" rx="2" fill="#e9dcc4"/><path d="M182 200 q8 4 0 8" fill="none" stroke="#e9dcc4" stroke-width="3"/><ellipse cx="171" cy="196" rx="11" ry="3.4" fill="#8a5c32"/>' + steam(171, 192, .5, '#f0e2c8');
    // 旧物筐
    b += '<path d="M232 200 l46 0 l-5 14 l-36 0 z" fill="#8a6a44"/><circle cx="246" cy="198" r="6" fill="#3d5a5a"/><rect x="256" y="190" width="14" height="9" fill="#6a4a4a"/><circle cx="268" cy="196" r="4.4" fill="#c9a15f"/>';
    // 算盘与账本（追漏账委托）
    b += '<rect x="300" y="186" width="56" height="26" fill="#3d2818" stroke="#c9a15f" stroke-width="1.6"/><path d="M300 194 h56 M300 202 h56" stroke="#c9a15f" stroke-width="1"/><circle cx="310" cy="190" r="2.2" fill="#e0b05a"/><circle cx="322" cy="198" r="2.2" fill="#e0b05a"/><circle cx="336" cy="190" r="2.2" fill="#e0b05a"/><circle cx="346" cy="206" r="2.2" fill="#e0b05a"/>';
    b += '<rect x="304" y="176" width="36" height="10" rx="1" fill="#e9dcc4" transform="rotate(-4 322 181)"/>';
    // 椅与茶客剪影
    b += person(90, 290, 1.0, '#1a120d', '#1a120d') + person(300, 290, 1.0, '#1a120d', '#1a120d');
    // 地板
    b += '<rect x="0" y="256" width="400" height="44" fill="#150e0a"/>';
    // 蒸汽
    b += steam(370, 200, .7, '#f0e2c8');
    return a.out(b);
  }

  function ywBet() {
    var a = Art('ywb', '0 0 400 300');
    var bg = a.lin('#1a120d', '#2a1e15', '#110b08');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    b += glow(200, 150, 110, '#ffb45c', .2);
    // 砖墙与木门
    for (var k = 0; k < 7; k++) b += '<path d="M0 ' + (24 + k * 32) + ' H400" stroke="#2a1f16" stroke-width="1.2" opacity=".6"/>';
    b += '<rect x="286" y="60" width="82" height="160" fill="#241910"/><rect x="286" y="60" width="82" height="160" fill="none" stroke="#4a3626" stroke-width="4"/><path d="M327 60 V220" stroke="#4a3626" stroke-width="2"/><circle cx="316" cy="144" r="4" fill="#c9a15f"/>';
    // 挂着的布
    b += '<path d="M40 56 h70 v52 q-18 10 -34 0 q-16 10 -36 0 z" fill="#5a3a3a" opacity=".8"/><path d="M48 70 h54 M48 84 h40" stroke="#c9a15f" stroke-width="1.4" opacity=".4"/>';
    // 油灯
    b += '<line x1="200" y1="0" x2="200" y2="96" stroke="#4a3a2a" stroke-width="1.6"/>';
    b += '<path d="M180 112 q20 -20 40 0 l-6 14 h-28 z" fill="#c9a15f"/><ellipse cx="200" cy="128" rx="5" ry="8" fill="#ffd98a" class="sc-flick"/>';
    b += glow(200, 112, 60, '#ffd27d', .4) + glow(200, 138, 34, '#ffb45c', .3);
    // 矮桌
    b += '<rect x="148" y="194" width="112" height="12" rx="2" fill="#4a3322"/><rect x="148" y="194" width="112" height="4" fill="#8a6a44"/><rect x="158" y="206" width="9" height="46" fill="#2e2016"/><rect x="242" y="206" width="9" height="46" fill="#2e2016"/>';
    // 铜钱与茶杯
    b += '<circle cx="196" cy="190" r="7" fill="#d8b36a"/><circle cx="196" cy="190" r="2.6" fill="#1a120d"/><circle cx="212" cy="188" r="7" fill="#c9a15f"/><circle cx="212" cy="188" r="2.6" fill="#1a120d"/><circle cx="204" cy="180" r="6" fill="#e0b05a" transform="rotate(20 204 180)"/><circle cx="204" cy="180" r="2.2" fill="#1a120d"/>';
    b += '<rect x="228" y="180" width="16" height="12" rx="2" fill="#e9dcc4"/><path d="M228 184 h16" stroke="#8a6a44" stroke-width="1.4"/>';
    // 凳子与牌
    b += '<rect x="110" y="222" width="26" height="6" fill="#3a2a1c"/><rect x="121" y="228" width="6" height="26" fill="#241810"/><rect x="268" y="222" width="26" height="6" fill="#3a2a1c"/><rect x="278" y="228" width="6" height="26" fill="#241810"/>';
    b += '<rect x="130" y="206" width="20" height="28" rx="2" fill="#d9c9a8" transform="rotate(-14 140 220)"/><rect x="134" y="212" width="12" height="16" fill="#8a2f2a" transform="rotate(-14 140 220)"/>';
    // 地面
    b += '<rect x="0" y="252" width="400" height="48" fill="#130d09"/>';
    for (k = 0; k < 6; k++) b += '<circle cx="' + (170 + k * 26) + '" cy="' + (262 + (k % 2) * 8) + '" r="2.6" fill="#c9a15f" opacity=".4"/>';
    return a.out(b);
  }

  function ywCellar() {
    var a = Art('ywc', '0 0 400 300');
    var bg = a.lin('#090604', '#140e0a', '#060403');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    b += glow(150, 170, 80, '#e8a04a', .16);
    // 石阶（从右上往左下？）
    b += '<path d="M0 0 H240 L240 40 L200 40 L200 80 L160 80 L160 120 L120 120 L120 160 L80 160 L80 200 L40 200 L40 240 L0 240 Z" fill="#241a13"/>';
    b += '<path d="M240 40 H200 V80 H160 V120 H120 V160 H80 V200 H40 V240 H0" fill="none" stroke="#4a3626" stroke-width="3" opacity=".6"/>';
    // 墙
    for (var k = 0; k < 8; k++) b += '<path d="M0 ' + (10 + k * 36) + ' H400" stroke="#1c130d" stroke-width="1.2" opacity=".5"/>';
    // 货架与包裹
    b += '<rect x="250" y="60" width="140" height="7" fill="#33261b"/><rect x="250" y="126" width="140" height="7" fill="#33261b"/>';
    var r = rnd(13);
    for (k = 0; k < 10; k++) {
      var px = 256 + (k % 5) * 26, py = 38 + Math.floor(k / 5) * 66, s = 18 + r() * 6;
      b += '<rect x="' + px + '" y="' + (py + 12) + '" width="' + s.toFixed(0) + '" height="' + (s * .8).toFixed(0) + '" rx="3" fill="' + (k % 2 ? '#4a3626' : '#3a2a1e') + '"/><path d="M' + (px + 2) + ' ' + (py + 18) + ' h' + (s - 4).toFixed(0) + '" stroke="#8a6a44" stroke-width="1.4" opacity=".5"/>';
    }
    // 堆在地上的包裹
    b += '<rect x="196" y="228" width="52" height="38" rx="3" fill="#3d2c1e"/><rect x="236" y="214" width="46" height="52" rx="3" fill="#33241a"/><rect x="286" y="230" width="60" height="36" rx="3" fill="#2c1f16"/><path d="M204 236 h36 M208 246 h28 M244 224 h30 M248 236 h22" stroke="#7a5c3c" stroke-width="1.6" opacity=".55"/>';
    // 黑暗里的眼睛
    b += glow(322, 232, 34, '#c9d66a', .18) + '<ellipse cx="310" cy="228" rx="8" ry="4" fill="#c9d66a" opacity=".9" class="sc-flick"/><ellipse cx="334" cy="228" rx="8" ry="4" fill="#c9d66a" opacity=".9" class="sc-flick"/><circle cx="310" cy="228" r="1.6" fill="#10160a"/><circle cx="334" cy="228" r="1.6" fill="#10160a"/>';
    // 蜡烛
    b += '<rect x="144" y="176" width="10" height="46" fill="#4a3a2a"/><rect x="138" y="220" width="22" height="6" fill="#33261b"/><rect x="146" y="160" width="6" height="18" fill="#e9dcc4"/>';
    b += glow(149, 154, 24, '#ffd27d', .45) + '<ellipse cx="149" cy="152" rx="3.4" ry="6" fill="#ffd98a" class="sc-flick"/>';
    // 梯子（左）
    b += '<line x1="56" y1="20" x2="40" y2="250" stroke="#3d2c1e" stroke-width="4"/><line x1="84" y1="20" x2="68" y2="250" stroke="#3d2c1e" stroke-width="4"/>';
    for (k = 0; k < 6; k++) b += '<line x1="' + (54 - k * 2.8) + '" y1="' + (50 + k * 34) + '" x2="' + (82 - k * 2.8) + '" y2="' + (50 + k * 34) + '" stroke="#3d2c1e" stroke-width="3"/>';
    // 蛛网与浮尘
    b += '<path d="M0 0 Q60 30 40 70 M0 0 Q90 20 80 40 M400 0 Q340 24 360 60" fill="none" stroke="#8a8a9a" stroke-width="1" opacity=".2"/>';
    for (k = 0; k < 12; k++) b += '<circle cx="' + (100 + (k * 53) % 240) + '" cy="' + (60 + (k * 37) % 170) + '" r="1" fill="#e6d3b3" opacity=".25" class="sc-flick"/>';
    return a.out(b);
  }

  B.yiwang = { overview: ywOverview, locs: { pawn: ywPawn, wall: ywWall, tea: ywTea, bet: ywBet, cellar: ywCellar } };


  /* ======================================================================
     v4.1 新增地点（一）：永昼 / 回音 / 倒悬 —— 每岛补三个不同风格的场景
     ====================================================================== */

  /* 永昼 · 听潮崖：岛的尽头，开阔、安静、带一点诗意 */
  function yzCliff() {
    var a = Art('yzcl', '0 0 400 300');
    var sky = a.lin('#0a0f2c', '#2a2148', '#b46a44');
    var sea = a.lin('#3a3350', '#0b1226');
    var b = '<rect width="400" height="300" fill="' + sky + '"/>' + stars(73, 34, 150, '#f4e2b8', .7);
    b += glow(290, 186, 120, '#f09a4a', .32);
    b += water(188, 112, sea, '#c98a5a', .28, 16);
    b += '<path d="M0 190 Q60 172 120 186 T240 184 T400 188 L400 196 L0 196 Z" fill="#0c1226" opacity=".8"/>';
    var isl = [[318, 172, 34], [352, 164, 22], [288, 178, 18]];
    for (var i = 0; i < isl.length; i++) b += '<path d="M' + (isl[i][0] - isl[i][2]) + ' ' + isl[i][1] + ' Q' + isl[i][0] + ' ' + (isl[i][1] - isl[i][2] * .7) + ' ' + (isl[i][0] + isl[i][2]) + ' ' + isl[i][1] + ' Z" fill="#0a1022"/><circle cx="' + (isl[i][0] - 4) + '" cy="' + (isl[i][1] - 5) + '" r="1.6" fill="#ffd98a"/><circle cx="' + (isl[i][0] + 6) + '" cy="' + (isl[i][1] - 3) + '" r="1.3" fill="#ffd98a"/>';
    b += '<path d="M0 300 L0 214 Q60 204 104 212 L150 224 Q200 228 246 226 L300 232 L338 252 L360 300 Z" fill="#11101c"/>';
    b += '<path d="M0 300 L0 214 Q60 204 104 212 L150 224 L120 300 Z" fill="#191627" opacity=".8"/>';
    b += '<path d="M326 230 L360 300 L300 300 L300 236 Z" fill="#0a0a14"/>';
    b += '<rect x="62" y="186" width="70" height="8" fill="#33263a"/><rect x="66" y="194" width="6" height="44" fill="#2a2030"/><rect x="122" y="194" width="6" height="44" fill="#2a2030"/>';
    b += roof(54, 186, 86, 22, '#221a2e') + '<path d="M58 164 h78" stroke="#3a2c44" stroke-width="4"/>' + lantern(98, 168, 1.0, '#f2a94a', '#ffe0a3', '#f09a3a');
    b += '<rect x="150" y="220" width="150" height="4" fill="#3a2c36"/>';
    for (i = 0; i < 8; i++) b += '<rect x="' + (156 + i * 20) + '" y="218" width="4" height="22" fill="#2c2029"/>';
    b += person(128, 258, 1.42, '#2a2238', '#c9b29a', '#3a2c44');
    b += '<ellipse cx="128" cy="196" rx="17" ry="4.5" fill="#c9a15f" opacity=".8"/>';
    for (i = 0; i < 3; i++) b += '<path d="M' + (206 + i * 16) + ' 214 q3 -12 6 -12 v-8 h4 v8 q3 0 6 12 z" fill="#8fa4b8" opacity=".75"/><rect x="' + (211 + i * 16) + '" y="194" width="6" height="5" fill="#c9a15f"/>';
    b += '<path d="M250 92 q6 -6 12 0 M268 80 q6 -6 12 0 M236 74 q5 -5 10 0" fill="none" stroke="#1a1a2c" stroke-width="2"/>';
    return a.out(b);
  }

  /* 永昼 · 灯芯工坊：暖色匠人手艺铺，梁上挂着没糊完的灯架 */
  function yzWick() {
    var a = Art('yzwk', '0 0 400 300');
    var bg = a.lin('#24150c', '#3d2716', '#190f09');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    b += glow(200, 170, 120, '#f0a84a', .24);
    b += '<rect x="292" y="34" width="72" height="86" fill="#0a0f26" stroke="#4a3322" stroke-width="5"/><path d="M328 34 V120 M292 76 H364" stroke="#4a3322" stroke-width="3"/>';
    var st = [[304, 48], [320, 60], [340, 44], [352, 70], [310, 92], [346, 100], [332, 84]];
    for (var i = 0; i < st.length; i++) b += '<circle cx="' + st[i][0] + '" cy="' + st[i][1] + '" r="1.4" fill="#f4e2b8" opacity=".8"/>';
    b += '<path d="M298 52 l6 -10 l6 10 z" fill="#1c120a"/>';
    b += '<rect x="0" y="0" width="400" height="18" fill="#150d08"/>';
    for (i = 0; i < 4; i++) {
      var x = 60 + i * 62, y = 60 + (i % 2) * 14;
      b += '<line x1="' + x + '" y1="18" x2="' + x + '" y2="' + (y - 26) + '" stroke="#6a5432" stroke-width="1.6"/>' +
        '<circle cx="' + x + '" cy="' + y + '" r="20" fill="none" stroke="#c9a15f" stroke-width="1.6" opacity=".55"/>' +
        '<ellipse cx="' + x + '" cy="' + y + '" rx="12" ry="15" fill="#e8a04a" opacity="' + (i % 2 ? .28 : .16) + '" class="sc-flick"/>' +
        '<path d="M' + (x - 12) + ' ' + y + ' h24 M' + x + ' ' + (y - 15) + ' v30" stroke="#c9a15f" stroke-width="1" opacity=".5"/>';
    }
    b += '<rect x="14" y="70" width="56" height="6" fill="#3a271a"/><rect x="14" y="122" width="56" height="6" fill="#3a271a"/><rect x="14" y="174" width="56" height="6" fill="#3a271a"/>';
    var cols = ['#c9764a', '#e8c07a', '#8a6a4a', '#b04a3a', '#d9b36a', '#7a8a5a', '#c98a4a', '#9a5a3a'];
    for (i = 0; i < 8; i++) b += '<circle cx="' + (26 + (i % 3) * 16) + '" cy="' + (58 + Math.floor(i / 3) * 52) + '" r="9" fill="' + cols[i] + '"/><circle cx="' + (26 + (i % 3) * 16) + '" cy="' + (58 + Math.floor(i / 3) * 52) + '" r="4" fill="#2a1a10"/>';
    b += '<rect x="84" y="196" width="286" height="14" fill="#5a3d26"/><rect x="84" y="196" width="286" height="4" fill="#8a6440"/><rect x="96" y="210" width="10" height="62" fill="#3a281a"/><rect x="348" y="210" width="10" height="62" fill="#3a281a"/>';
    b += '<path d="M120 196 q30 -26 60 0 M140 196 q26 -20 52 0" fill="none" stroke="#c9a15f" stroke-width="2.4"/>';
    b += '<rect x="196" y="180" width="52" height="16" rx="2" fill="#f0e2c8" transform="rotate(-4 222 188)"/><path d="M206 184 h32 M206 190 h22" stroke="#b89a6a" stroke-width="1.4"/>';
    b += '<ellipse cx="286" cy="188" rx="16" ry="8" fill="#d9c9a8"/><ellipse cx="286" cy="183" rx="13" ry="6" fill="#f5ecd8"/><path d="M292 177 q5 -8 9 -3" stroke="#c9a15f" stroke-width="2" fill="none"/>';
    b += lantern(248, 150, .9, '#f6b04a', '#ffe3ab', '#f0a03c');
    b += person(96, 264, 1.42, '#4a3424', '#e2c4a2', '#5c4330');
    b += '<path d="M112 228 q14 6 26 0" fill="none" stroke="#e2c4a2" stroke-width="5" stroke-linecap="round"/>';
    b += '<rect x="0" y="272" width="400" height="28" fill="#140c07"/>';
    for (i = 0; i < 12; i++) b += '<circle cx="' + (100 + (i * 41) % 240) + '" cy="' + (262 + (i * 7) % 24) + '" r="1.8" fill="#e8c07a" opacity=".4"/>';
    return a.out(b);
  }

  /* 永昼 · 搁浅船骸：黄昏荒滩上的破船骨，冷蓝灰加一点残灯 */
  function yzWreck() {
    var a = Art('yzwr', '0 0 400 300');
    var sky = a.lin('#14202c', '#3a3a44', '#8a5a3a');
    var sea = a.lin('#2a3a44', '#0e1820');
    var b = '<rect width="400" height="300" fill="' + sky + '"/>';
    b += cloud(96, 56, 62, '#5a6272', .5) + cloud(320, 74, 48, '#5a6272', .45);
    b += glow(260, 150, 90, '#e0a05a', .26);
    b += water(152, 34, sea, '#c9a07a', .3, 8);
    b += '<path d="M0 184 Q110 172 210 186 T400 180 L400 300 L0 300 Z" fill="#1a2026"/>';
    b += '<path d="M0 252 Q120 238 260 254 T400 246 L400 300 L0 300 Z" fill="#11161b"/>';
    b += '<path d="M48 268 Q74 120 150 86 Q216 72 262 128 Q300 190 318 268" fill="none" stroke="#4a3a2c" stroke-width="12"/>';
    b += '<path d="M84 268 Q104 164 156 132 Q204 120 238 164 Q268 212 282 268" fill="none" stroke="#3d3024" stroke-width="9"/>';
    b += '<path d="M118 268 Q132 200 164 178 Q200 172 222 206 Q240 236 248 268" fill="none" stroke="#332820" stroke-width="7"/>';
    b += '<path d="M56 236 L300 252 M72 196 L292 216 M96 156 L268 178" stroke="#4a3a2c" stroke-width="5" opacity=".65"/>';
    b += '<path d="M168 96 L236 18" stroke="#3a2e22" stroke-width="7"/><path d="M214 44 q36 8 44 40 q-26 -12 -50 -6 z" fill="#8a7a64" opacity=".7"/><path d="M230 34 q24 10 22 34 q-16 -10 -30 -8 z" fill="#6a5d4c" opacity=".6"/>';
    b += '<path d="M168 96 L110 200 M168 96 L250 170" stroke="#5a4a3a" stroke-width="1.4" opacity=".6"/>';
    b += '<path d="M150 268 Q160 216 188 204 Q216 212 222 268 Z" fill="#0b0c10"/>';
    b += glow(186, 236, 34, '#ffb45c', .4) + lantern(186, 232, .8, '#f2a94a', '#ffe0a3', '#f09a3a');
    b += '<rect x="236" y="238" width="30" height="24" fill="#3a2c20"/><rect x="236" y="238" width="30" height="5" fill="#5a4632"/><ellipse cx="270" cy="260" rx="14" ry="6" fill="none" stroke="#6a563e" stroke-width="3"/><ellipse cx="270" cy="256" rx="12" ry="5" fill="none" stroke="#6a563e" stroke-width="3"/>';
    b += person(318, 272, 1.4, '#2c2a32', '#c9b29a', '#3a3640');
    b += '<path d="M332 236 q14 8 14 26 q-12 4 -18 -8 z" fill="#6a5a48"/>';
    b += '<path d="M62 92 q6 -6 12 0 M84 78 q6 -6 12 0" fill="none" stroke="#1a1a24" stroke-width="2"/>';
    return a.out(b);
  }

  /* 回音 · 回声井：暮色花园，粉紫柔光、许愿纸签、萤火 */
  function hyWell() {
    var a = Art('hywl', '0 0 400 300');
    var sky = a.lin('#d6c4dc', '#b79cc6', '#5a4a74');
    var b = '<rect width="400" height="300" fill="' + sky + '"/>';
    b += cloud(84, 62, 56, '#f2e6f0', .5) + cloud(330, 88, 48, '#f2e6f0', .4);
    b += '<path d="M0 190 Q40 150 86 178 Q130 146 176 180 Q232 152 280 182 Q334 154 400 184 L400 300 L0 300 Z" fill="#4a3d66" opacity=".65"/>';
    b += '<rect x="0" y="222" width="400" height="78" fill="#3a3058"/><path d="M0 238 H400 M0 262 H400" stroke="#2c2446" stroke-width="1.4" opacity=".7"/>';
    b += '<path d="M148 232 Q150 198 200 194 Q250 198 252 232 Z" fill="#2a2344" opacity=".5"/>';
    b += '<rect x="146" y="206" width="108" height="18" fill="#8a7a92"/><rect x="152" y="224" width="96" height="22" fill="#6a5c78"/><path d="M170 224 v22 M190 224 v22 M210 224 v22 M230 224 v22" stroke="#3f3654" stroke-width="2"/>';
    b += '<ellipse cx="200" cy="206" rx="54" ry="12" fill="#c9b8d0"/><ellipse cx="200" cy="206" rx="40" ry="8" fill="#241d3c"/>';
    for (var k = 0; k < 5; k++) b += '<path d="M' + (164 + k * 16) + ' 218 v8 M' + (172 + k * 16) + ' 218 v8" stroke="#b8a8c4" stroke-width="2" opacity=".6"/>';
    b += '<rect x="152" y="128" width="8" height="76" fill="#5a4a6a"/><rect x="240" y="128" width="8" height="76" fill="#5a4a6a"/>';
    b += roof(136, 132, 128, 26, '#6a3a55') + '<path d="M160 118 h80" stroke="#8a4a66" stroke-width="5"/>';
    b += '<line x1="200" y1="106" x2="200" y2="188" stroke="#d8c8a8" stroke-width="2.4"/><circle cx="200" cy="190" r="7" fill="#b8a07a"/>';
    b += '<path d="M60 112 Q120 140 176 122 M224 122 Q280 144 344 116" fill="none" stroke="#8a7a9a" stroke-width="1.2"/>';
    for (k = 0; k < 9; k++) {
      var wx = 76 + k * 30 + (k > 4 ? 24 : 0), wy = 126 + (k % 3) * 8 + (k > 4 ? 4 : 0);
      b += '<rect x="' + wx + '" y="' + wy + '" width="9" height="15" rx="1" fill="#f6ecd8" opacity=".85"/><path d="M' + (wx + 2) + ' ' + (wy + 5) + ' h5 M' + (wx + 2) + ' ' + (wy + 9) + ' h4" stroke="#b89a8a" stroke-width="1"/>';
    }
    b += '<path d="M34 258 Q40 190 22 150 Q52 172 58 210 Q64 176 84 158 Q74 200 72 258 Z" fill="#3a3054"/><circle cx="34" cy="142" r="26" fill="#7a9a8a" opacity=".5"/><circle cx="78" cy="152" r="22" fill="#8aa89a" opacity=".45"/><circle cx="334" cy="158" r="30" fill="#7a9a8a" opacity=".4"/><path d="M352 258 Q348 196 366 160 Q350 200 348 258 Z" fill="#3a3054"/>';
    b += person(96, 268, 1.42, '#4a4268', '#d9c2ae', '#5a527c');
    b += '<path d="M112 204 L146 204" stroke="#b8a07a" stroke-width="3" stroke-linecap="round"/>';
    for (k = 0; k < 12; k++) b += glow(120 + (k * 47) % 220, 160 + (k * 31) % 100, 10, '#ffe6a8', .3) + '<circle cx="' + (120 + (k * 47) % 220) + '" cy="' + (160 + (k * 31) % 100) + '" r="1.8" fill="#ffe6a8" class="sc-flick"/>';
    for (k = 0; k < 8; k++) b += '<ellipse cx="' + (60 + (k * 53) % 300) + '" cy="' + (146 + (k * 29) % 110) + '" rx="3" ry="1.6" fill="#e8b8c8" opacity=".6" transform="rotate(' + (k * 40) + ' ' + (60 + (k * 53) % 300) + ' ' + (146 + (k * 29) % 110) + ')"/>';
    return a.out(b);
  }

  /* 回音 · 旋转木马：废弃游乐场，褪色的粉与青，有点怪、有点温柔 */
  function hyCarousel() {
    var a = Art('hycr', '0 0 400 300');
    var bg = a.lin('#241c32', '#3a2742', '#161220');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    b += glow(200, 150, 150, '#e8a0a0', .16);
    b += '<rect x="0" y="244" width="400" height="56" fill="#1c1526"/><path d="M0 258 H400" stroke="#2a2038" stroke-width="1.4"/>';
    b += '<ellipse cx="200" cy="244" rx="126" ry="16" fill="#4a2f48"/><ellipse cx="200" cy="238" rx="126" ry="15" fill="#7a4a62"/><ellipse cx="200" cy="236" rx="112" ry="12" fill="#5a3650"/>';
    b += '<rect x="192" y="96" width="16" height="142" fill="#c9a15f" opacity=".8"/><rect x="196" y="96" width="4" height="142" fill="#f0cf8e" opacity=".4"/>';
    b += '<path d="M118 150 Q200 58 282 150 Z" fill="#c96a76"/><path d="M200 70 L200 150" stroke="#f0e0c8" stroke-width="2" opacity=".45"/>';
    b += '<path d="M132 150 Q150 86 200 70 Q168 106 168 150 Z" fill="#f0dfc8" opacity=".5"/><path d="M268 150 Q250 86 200 70 Q232 106 232 150 Z" fill="#f0dfc8" opacity=".4"/>';
    b += '<path d="M118 150 H282 V160 Q250 172 232 160 Q216 172 200 160 Q184 172 168 160 Q150 172 118 160 Z" fill="#8a3f58"/><circle cx="200" cy="62" r="6" fill="#f0cf8e"/>';
    for (var k = 0; k < 13; k++) {
      var bx = 122 + k * 13, by = 166 + (k % 2) * 3;
      b += (k % 3 === 0) ? (glow(bx, by, 9, '#ffe0a0', .45) + '<circle cx="' + bx + '" cy="' + by + '" r="3" fill="#ffe6b0" class="sc-flick"/>') : '<circle cx="' + bx + '" cy="' + by + '" r="3" fill="#4a3a48"/>';
    }
    function horse(x, y, s, c, flip) {
      return '<g transform="translate(' + x + ' ' + y + ') scale(' + (flip ? -s : s) + ' ' + s + ')"><path d="M-18 0 q2 -16 16 -18 l8 -14 q3 -5 8 0 l4 8 q8 2 8 10 l-6 2 q-4 4 -10 4 l-4 14 h-5 l2 -12 q-8 0 -12 6 l-2 6 h-5 l1 -10 q-6 2 -10 4 z" fill="' + c + '"/><path d="M10 -30 q4 -8 10 -4" stroke="' + c + '" stroke-width="4" fill="none"/></g>';
    }
    b += '<line x1="146" y1="154" x2="146" y2="228" stroke="#d8b36a" stroke-width="4"/>' + horse(146, 208, 1.05, '#f0e0c8', false);
    b += '<line x1="256" y1="154" x2="256" y2="228" stroke="#d8b36a" stroke-width="4"/>' + horse(256, 200, 1.0, '#d9a0a8', true);
    b += '<line x1="200" y1="154" x2="200" y2="226" stroke="#d8b36a" stroke-width="4"/>' + horse(200, 216, .92, '#9a8ac0', false);
    b += hyConfetti(91, 26, 236);
    b += person(72, 268, 1.42, '#4a3a55', '#d9c2ae', '#5c4a68');
    b += '<path d="M88 232 l22 -8" stroke="#c9a15f" stroke-width="3.5" stroke-linecap="round"/>';
    b += '<path d="M330 206 l6 14 l15 2 l-11 10 l3 15 l-13 -8 l-13 8 l3 -15 l-11 -10 l15 -2 z" fill="#c9a15f" opacity=".65" transform="rotate(18 330 220)"/>';
    return a.out(b);
  }

  /* 回音 · 蛋糕后厨：奶油暖黄、铜锅、炉火，甜腻而烟火气 */
  function hyKitchen() {
    var a = Art('hykt', '0 0 400 300');
    var bg = a.lin('#3d281a', '#5a3a24', '#24160e');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    b += glow(210, 120, 130, '#ffb85c', .24);
    for (var k = 0; k < 6; k++) b += '<path d="M0 ' + (22 + k * 32) + ' H400" stroke="#2c1c12" stroke-width="1.2" opacity=".55"/>';
    b += '<rect x="18" y="84" width="118" height="140" rx="8" fill="#3a2a1e"/><rect x="18" y="84" width="118" height="10" fill="#4f3826"/>';
    b += arch(42, 122, 70, 88, '#160d08') + arch(48, 130, 58, 80, '#e8843a', .55);
    b += glow(77, 182, 40, '#ff9a3a', .4) + '<path d="M60 198 q10 -18 22 -6 q8 -16 20 -2 q8 -10 14 2" fill="none" stroke="#ffd27d" stroke-width="2.4" opacity=".6" class="sc-flick"/>';
    b += '<rect x="30" y="92" width="94" height="5" fill="#5a4028"/>';
    b += '<line x1="160" y1="46" x2="380" y2="46" stroke="#5a4028" stroke-width="3"/>';
    for (k = 0; k < 5; k++) {
      var px = 178 + k * 44, pr = 11 + (k % 2) * 3;
      b += '<line x1="' + px + '" y1="46" x2="' + px + '" y2="' + (64 - pr) + '" stroke="#3a2a1a" stroke-width="2"/><circle cx="' + px + '" cy="66" r="' + pr + '" fill="' + (k % 2 ? '#b06a3a' : '#c9854a') + '"/><circle cx="' + (px - 3) + '" cy="63" r="' + (pr * .3) + '" fill="#f0c98a" opacity=".5"/>';
    }
    b += '<rect x="292" y="88" width="72" height="64" fill="#e8c9a0" opacity=".5" stroke="#4a3322" stroke-width="5"/><path d="M328 88 V152 M292 120 H364" stroke="#4a3322" stroke-width="3"/>';
    b += '<rect x="140" y="196" width="248" height="14" fill="#6a4a2e"/><rect x="140" y="196" width="248" height="4" fill="#9a7048"/><rect x="152" y="210" width="10" height="58" fill="#3d2a1a"/><rect x="366" y="210" width="10" height="58" fill="#3d2a1a"/>';
    b += '<ellipse cx="300" cy="190" rx="42" ry="10" fill="#f0e2c8"/><rect x="264" y="164" width="72" height="26" rx="4" fill="#f6ecd8"/><path d="M264 176 q12 8 24 0 t24 0 t24 0" fill="none" stroke="#e8a0a8" stroke-width="4"/>';
    b += '<ellipse cx="200" cy="190" rx="24" ry="9" fill="#c9a15f"/><ellipse cx="200" cy="186" rx="20" ry="7" fill="#f6ecd8"/><path d="M196 168 l10 14 M204 166 l-6 16" stroke="#b9a58a" stroke-width="2.4" fill="none"/><path d="M190 178 q10 12 20 0" fill="none" stroke="#b9a58a" stroke-width="2.4"/>';
    b += '<ellipse cx="242" cy="193" rx="7" ry="5" fill="#f0dcc0"/><ellipse cx="256" cy="194" rx="7" ry="5" fill="#f0dcc0"/><ellipse cx="250" cy="186" rx="7" ry="5" fill="#f6e8d4"/>';
    b += '<path d="M162 194 q14 -10 28 0 z" fill="#f6f0e2"/>' + steam(196, 178, .8, '#fff3dd');
    b += person(88, 268, 1.38, '#6a4a3a', '#efd2b6', '#7c5a48');
    b += '<rect x="74" y="212" width="30" height="26" rx="2" fill="#f0e2c8"/><path d="M80 220 h18 M80 226 h12" stroke="#b08a6a" stroke-width="1.4"/>';
    b += '<rect x="0" y="268" width="400" height="32" fill="#1c1109"/>';
    for (k = 0; k < 14; k++) b += '<circle cx="' + (60 + (k * 53) % 300) + '" cy="' + (258 + (k * 11) % 38) + '" r="' + (1 + k % 2) + '" fill="#f6f0e2" opacity=".35"/>';
    return a.out(b);
  }

  /* 倒悬 · 逆流溪：明亮的水色奇观，瀑布从水潭升向天空 */
  function dxStream() {
    var a = Art('dxst', '0 0 400 300');
    var bg = a.lin('#05202a', '#0c4450', '#04151c');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    b += glow(196, 140, 150, '#3ad6cc', .2);
    for (var k = 0; k < 7; k++) {
      var fx = 28 + k * 56, fl = 34 + (k % 3) * 10;
      b += '<path d="M' + fx + ' 0 q-14 ' + (fl * .6) + ' -30 ' + fl + ' M' + fx + ' 0 q14 ' + (fl * .5) + ' 30 ' + (fl - 6) + '" fill="none" stroke="#3f8a6a" stroke-width="3" opacity=".6"/>';
    }
    b += '<path d="M168 254 Q142 190 160 130 Q176 82 178 0 L226 0 Q224 90 238 140 Q252 196 230 256 Z" fill="#2a8a94" opacity=".35"/>';
    b += '<path d="M180 254 Q166 186 182 126 Q190 80 192 0 L206 0 Q204 88 214 134 Q226 192 214 254 Z" fill="#9ff0e6" opacity=".5" class="sc-flick"/>';
    for (k = 0; k < 7; k++) b += '<path d="M' + (172 + k * 8) + ' 250 Q' + (158 + k * 9) + ' 170 ' + (180 + k * 5) + ' 90 T' + (190 + k * 4) + ' 0" fill="none" stroke="#d6fffa" stroke-width="' + (1.2 + (k % 2)) + '" opacity=".5"/>';
    b += fog(150, '#a8f0e8', .16, 26) + fog(206, '#a8f0e8', .14, 22) + fog(84, '#a8f0e8', .1, 18);
    b += water(248, 52, '#041a20', '#6ae0d6', .4, 14);
    b += glow(200, 258, 60, '#3ad6cc', .26);
    for (k = 0; k < 12; k++) b += '<circle cx="' + (162 + (k * 17) % 76) + '" cy="' + (240 + (k * 13) % 20) + '" r="' + (1.4 + k % 2) + '" fill="#d6fffa" opacity=".6" class="sc-flick"/>';
    b += '<path d="M0 300 L0 190 Q40 176 74 206 Q100 228 118 262 L136 300 Z" fill="#0b2830"/><path d="M400 300 L400 196 Q360 182 330 208 Q304 232 290 264 L274 300 Z" fill="#0a2229"/>';
    b += '<path d="M20 216 q26 -10 44 6 M332 216 q22 -8 44 6" fill="none" stroke="#2a5a62" stroke-width="4" opacity=".6"/>';
    b += person(318, 268, 1.4, '#3a4a52', '#cfe0e0', '#4a5c66');
    b += '<path d="M334 232 q18 10 16 30" fill="none" stroke="#8a6a4a" stroke-width="4" stroke-linecap="round"/><path d="M348 262 l6 -10 l6 10 z" fill="#c9a15f"/>';
    for (k = 0; k < 14; k++) b += glow(130 + (k * 41) % 160, 60 + (k * 23) % 180, 8, '#9ff0e6', .3) + '<circle cx="' + (130 + (k * 41) % 160) + '" cy="' + (60 + (k * 23) % 180) + '" r="1.6" fill="#d6fffa" class="sc-flick"/>';
    return a.out(b);
  }

  /* 倒悬 · 倒置钟楼：蓝紫机械，指针倒着走，齿轮在黑暗里转 */
  function dxClocktower() {
    var a = Art('dxct', '0 0 400 300');
    var bg = a.lin('#150f2c', '#281d48', '#0d091a');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    b += glow(200, 124, 130, '#6a8ae0', .2);
    function gear(x, y, r, c, n) {
      var o = '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="none" stroke="' + c + '" stroke-width="6" opacity=".45"/>';
      for (var i = 0; i < (n || 10); i++) { var an = i * Math.PI * 2 / (n || 10); o += '<line x1="' + (x + (r - 6) * Math.cos(an)).toFixed(1) + '" y1="' + (y + (r - 6) * Math.sin(an)).toFixed(1) + '" x2="' + (x + (r + 7) * Math.cos(an)).toFixed(1) + '" y2="' + (y + (r + 7) * Math.sin(an)).toFixed(1) + '" stroke="' + c + '" stroke-width="5" opacity=".45"/>'; }
      return o;
    }
    b += gear(60, 74, 34, '#5a7aaa', 12) + gear(338, 96, 28, '#7a6a9a', 10) + gear(86, 232, 26, '#4a6a8a', 10) + gear(326, 224, 30, '#6a5a8a', 12);
    b += '<circle cx="200" cy="124" r="92" fill="#3a2f5a" opacity=".55"/><circle cx="200" cy="124" r="84" fill="#5a7ab0"/><circle cx="200" cy="124" r="76" fill="#e8e2d0"/>';
    for (var k = 0; k < 12; k++) {
      var an = k * Math.PI / 6, r1 = 62, r2 = 70;
      b += '<line x1="' + (200 + r1 * Math.sin(an)).toFixed(1) + '" y1="' + (124 - r1 * Math.cos(an)).toFixed(1) + '" x2="' + (200 + r2 * Math.sin(an)).toFixed(1) + '" y2="' + (124 - r2 * Math.cos(an)).toFixed(1) + '" stroke="#3a3158" stroke-width="' + (k % 3 === 0 ? 4 : 2) + '"/>';
    }
    b += '<path d="M200 124 L162 100 M200 124 L200 78" stroke="#2c2448" stroke-width="5" stroke-linecap="round"/><circle cx="200" cy="124" r="6" fill="#5a7ab0"/><circle cx="200" cy="124" r="2.4" fill="#e8e2d0"/>';
    b += '<line x1="200" y1="208" x2="200" y2="262" stroke="#c9a15f" stroke-width="3"/><circle cx="200" cy="268" r="14" fill="#8a7ab0"/><circle cx="195" cy="263" r="4" fill="#e8e2d0" opacity=".5"/>';
    b += '<line x1="48" y1="110" x2="36" y2="262" stroke="#5a4a7a" stroke-width="5"/><line x1="76" y1="110" x2="64" y2="262" stroke="#5a4a7a" stroke-width="5"/>';
    for (k = 0; k < 6; k++) b += '<line x1="' + (47 - k * 2) + '" y1="' + (132 + k * 24) + '" x2="' + (75 - k * 2) + '" y2="' + (132 + k * 24) + '" stroke="#5a4a7a" stroke-width="3.4"/>';
    b += person(96, 268, 1.4, '#33405a', '#cfe0e0', '#3f4e6c');
    b += '<path d="M114 232 l20 -10" stroke="#c9a15f" stroke-width="4" stroke-linecap="round"/>';
    b += '<rect x="0" y="262" width="400" height="38" fill="#0e0a1a"/>';
    for (k = 0; k < 10; k++) b += '<circle cx="' + (116 + (k * 47) % 190) + '" cy="' + (40 + (k * 37) % 210) + '" r="1.6" fill="#9ab8ff" opacity=".55" class="sc-flick"/>';
    return a.out(b);
  }

  /* 倒悬 · 倒生花园：倒垂的树与向上飘的花，粉青紫的梦 */
  function dxGarden() {
    var a = Art('dxgd', '0 0 400 300');
    var bg = a.lin('#0e2c3a', '#214a56', '#33325a');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    b += glow(200, 120, 130, '#f0a8c0', .18);
    b += '<path d="M70 0 Q64 50 86 84 Q108 50 100 0 Z" fill="#14323e"/><path d="M306 0 Q310 44 292 76 Q270 44 282 0 Z" fill="#12303a"/>';
    b += '<ellipse cx="78" cy="86" rx="64" ry="34" fill="#2a5a62" opacity=".8"/><ellipse cx="50" cy="104" rx="40" ry="22" fill="#33707a" opacity=".65"/><ellipse cx="118" cy="98" rx="36" ry="20" fill="#27545e" opacity=".7"/>';
    b += '<ellipse cx="300" cy="80" rx="58" ry="30" fill="#2a5a62" opacity=".75"/><ellipse cx="330" cy="96" rx="36" ry="20" fill="#33707a" opacity=".6"/>';
    for (var k = 0; k < 8; k++) b += '<path d="M' + (40 + k * 44) + ' ' + (98 + (k % 2) * 14) + ' q4 28 -2 ' + (46 + (k % 3) * 14) + '" fill="none" stroke="#3f7a7a" stroke-width="2" opacity=".7"/>';
    b += '<path d="M0 232 Q100 222 200 228 T400 222 L400 300 L0 300 Z" fill="#102c36"/>';
    b += '<path d="M170 300 L150 262 Q190 250 240 258 L262 300 Z" fill="#3a4a62" opacity=".55"/>';
    for (k = 0; k < 4; k++) b += '<ellipse cx="' + (190 + k * 14) + '" cy="' + (268 + k * 10) + '" rx="' + (26 + k * 4) + '" ry="6" fill="#1c3a44" opacity=".7"/>';
    b += '<line x1="150" y1="0" x2="150" y2="142" stroke="#14323e" stroke-width="3"/><ellipse cx="150" cy="150" rx="13" ry="9" fill="#f0a0b8" class="sc-flick"/><ellipse cx="138" cy="160" rx="9" ry="6" fill="#f6c0d0" opacity=".85"/>';
    b += '<line x1="252" y1="0" x2="252" y2="118" stroke="#14323e" stroke-width="3"/><ellipse cx="252" cy="126" rx="11" ry="8" fill="#f0c090" class="sc-flick"/>';
    b += '<rect x="300" y="196" width="26" height="46" fill="#2a4a54"/><rect x="294" y="190" width="38" height="8" fill="#3a5e68"/><rect x="305" y="204" width="16" height="16" fill="#ffd98a" opacity=".8" class="sc-flick"/>' + glow(313, 212, 26, '#ffd27d', .3);
    b += person(104, 272, 1.4, '#e0d4e0', '#efd9c8', '#e8dcea');
    b += '<path d="M86 200 q18 -14 36 0" fill="none" stroke="#c9a15f" stroke-width="3"/>';
    for (k = 0; k < 22; k++) {
      var px = 40 + (k * 61) % 320, py = 60 + (k * 43) % 200, pc = ['#f0a8c0', '#f6c8d8', '#f0c090', '#e8e2d0'][k % 4];
      b += '<ellipse cx="' + px + '" cy="' + py + '" rx="' + (3 + k % 2) + '" ry="' + (1.6 + (k % 2) * .8) + '" fill="' + pc + '" opacity="' + (.45 + (k % 3) * .15) + '" transform="rotate(' + (k * 37 % 180) + ' ' + px + ' ' + py + ')"/>';
    }
    for (k = 0; k < 10; k++) b += glow(60 + (k * 67) % 290, 110 + (k * 29) % 120, 8, '#ffe6b8', .26) + '<circle cx="' + (60 + (k * 67) % 290) + '" cy="' + (110 + (k * 29) % 120) + '" r="1.6" fill="#ffe6b8" class="sc-flick"/>';
    return a.out(b);
  }

  /* ======================================================================
     v4.1 新增地点（二）：纸月 / 停风 / 遗忘
     ====================================================================== */

  /* 纸月 · 纸月长街：成百上千盏纸月的节日夜街，热闹、暖、亮 */
  function zyStreet() {
    var a = Art('zyst2', '0 0 400 300');
    var bg = a.lin('#170f2a', '#2a1840', '#452448');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>' + stars(61, 26, 110, '#f2e0c0', .6);
    b += glow(200, 150, 80, '#f4e6c8', .3);
    b += '<path d="M0 0 L120 74 L120 226 L0 300 Z" fill="#2a1a36"/><path d="M400 0 L280 74 L280 226 L400 300 Z" fill="#251632"/>';
    b += '<path d="M0 0 L120 74 L120 90 L0 26 Z" fill="#3d2548"/><path d="M400 0 L280 74 L280 90 L400 26 Z" fill="#362040"/>';
    b += '<path d="M0 300 L120 226 L280 226 L400 300 Z" fill="#1c1228"/>';
    for (var k = 0; k < 4; k++) {
      var t = k / 3;
      b += '<rect x="' + (16 + t * 20) + '" y="' + (120 + t * 40) + '" width="' + (26 - t * 10) + '" height="' + (34 - t * 12) + '" fill="#ffd98a" opacity=".55"/><rect x="' + (382 - t * 20) + '" y="' + (120 + t * 40) + '" width="' + (26 - t * 10) + '" height="' + (34 - t * 12) + '" fill="#ffd98a" opacity=".5"/>';
    }
    var rows = [[70, 26], [104, 14], [136, 8]];
    for (var r = 0; r < rows.length; r++) {
      var y0 = rows[r][0];
      b += '<path d="M40 ' + y0 + ' Q200 ' + (y0 + rows[r][1]) + ' 360 ' + y0 + '" fill="none" stroke="#5a4060" stroke-width="1.4"/>';
      for (var m = 1; m < 8; m++) {
        var mx = 40 + (320 / 8) * m, my = y0 + rows[r][1] * 2 * (m / 8) * (1 - m / 8) * 2 + 12, mr = 9 - r * 2;
        b += '<line x1="' + mx + '" y1="' + (my - mr - 4) + '" x2="' + mx + '" y2="' + (my - mr) + '" stroke="#6a4a6a" stroke-width="1"/>' + moonShape(mx, my, mr, '#f4e6c8', '#f0d9a8', .22);
      }
    }
    b += '<path d="M18 216 L86 200 L98 236 L30 254 Z" fill="#5a2a44"/><rect x="34" y="232" width="58" height="24" fill="#3a2138" transform="rotate(-10 63 244)"/>';
    b += '<path d="M382 216 L314 200 L302 236 L370 254 Z" fill="#5a2a44"/><rect x="308" y="232" width="58" height="24" fill="#3a2138" transform="rotate(10 337 244)"/>';
    b += person(92, 268, 1.38, '#6a3a55', '#efd2b6', '#7c4866');
    b += '<path d="M108 232 l16 12" stroke="#efd2b6" stroke-width="5" stroke-linecap="round"/><circle cx="128" cy="246" r="9" fill="#ffd98a" opacity=".9" class="sc-flick"/>' + glow(128, 246, 22, '#ffcf7a', .4);
    for (k = 0; k < 4; k++) b += '<circle cx="' + (150 + k * 46) + '" cy="' + (272 + (k % 2) * 10) + '" r="5" fill="#ffd98a" opacity=".65"/><circle cx="' + (150 + k * 46) + '" cy="' + (272 + (k % 2) * 10) + '" r="12" fill="#ffcf7a" opacity=".18" class="sc-soft"/>';
    return a.out(b);
  }

  /* 纸月 · 班主书房：幽暗、书卷气、上锁的箱子与红幕 */
  function zyStudy() {
    var a = Art('zystd', '0 0 400 300');
    var bg = a.lin('#1a121e', '#2c1d26', '#100b12');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    b += glow(120, 150, 100, '#ffb45c', .18);
    function shelf(x, y, w, h) {
      var o = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#2a1c20" stroke="#3d2a2c" stroke-width="3"/>';
      for (var r = 0; r < 5; r++) {
        var sy = y + 8 + r * (h - 12) / 5;
        o += '<rect x="' + (x + 6) + '" y="' + sy.toFixed(1) + '" width="' + (w - 12) + '" height="4" fill="#3d2a2c"/>';
        for (var c = 0; c < 6; c++) {
          if ((r * 3 + c * 5 + x) % 7 === 0) continue;
          var bw = 5 + (c + r) % 4, bh = 16 + ((c * 3 + r * 5) % 10);
          o += '<rect x="' + (x + 10 + c * ((w - 20) / 6)).toFixed(1) + '" y="' + (sy - bh - 2).toFixed(1) + '" width="' + bw + '" height="' + bh + '" fill="' + ['#5a3a44', '#4a4a6a', '#6a463a', '#4a3a52'][c % 4] + '" opacity=".8"/>';
        }
      }
      return o;
    }
    b += shelf(16, 44, 96, 190) + shelf(300, 36, 86, 200);
    b += '<path d="M356 0 H400 V300 H342 Q328 150 356 0 Z" fill="#5a1f2e"/><path d="M368 4 Q352 150 370 296" fill="none" stroke="#3d1420" stroke-width="5" opacity=".6"/>';
    b += '<rect x="128" y="48" width="46" height="58" fill="#2a1c20" stroke="#c9a15f" stroke-width="2.4"/><rect x="134" y="54" width="34" height="46" fill="#3a2a36"/><circle cx="151" cy="72" r="9" fill="#c9a15f" opacity=".45"/><path d="M137 94 q14 -18 28 0" fill="#c9a15f" opacity=".35"/>';
    b += '<rect x="184" y="58" width="38" height="48" fill="#2a1c20" stroke="#c9a15f" stroke-width="2.4"/><path d="M192 70 h22 M192 78 h16 M192 86 h20" stroke="#e0c9a0" stroke-width="1.6" opacity=".55"/>';
    b += '<rect x="120" y="196" width="176" height="14" fill="#4a3022"/><rect x="120" y="196" width="176" height="4" fill="#7a5236"/><rect x="132" y="210" width="12" height="60" fill="#2e1e14"/><rect x="272" y="210" width="12" height="60" fill="#2e1e14"/>';
    b += '<rect x="150" y="184" width="60" height="12" fill="#e9dcc4" transform="rotate(-3 180 190)"/><rect x="152" y="180" width="60" height="10" fill="#f0e6d0" transform="rotate(2 182 185)"/><path d="M158 186 h26 M158 191 h16" stroke="#8a6a4a" stroke-width="1.4"/>';
    b += '<rect x="244" y="186" width="16" height="10" fill="#efe0c4"/><path d="M260 188 q8 -2 10 -10" fill="none" stroke="#c9a15f" stroke-width="2.4"/><rect x="236" y="170" width="6" height="18" fill="#e9dcc4"/>';
    b += glow(239, 162, 18, '#ffd27d', .45) + '<ellipse cx="239" cy="160" rx="3" ry="5.4" fill="#ffd98a" class="sc-flick"/>';
    b += '<path d="M206 190 q14 -26 30 0 q-14 12 -30 0 z" fill="#e9dcc4" opacity=".9"/><circle cx="215" cy="184" r="3" fill="#2a1c20"/><circle cx="229" cy="184" r="3" fill="#2a1c20"/><path d="M216 192 q5 4 10 0" stroke="#8a3a44" stroke-width="2" fill="none"/>';
    b += '<rect x="300" y="232" width="62" height="40" fill="#3a2620"/><rect x="300" y="232" width="62" height="9" fill="#5a3c2c"/><rect x="326" y="244" width="10" height="12" fill="#c9a15f"/><circle cx="331" cy="248" r="2.4" fill="#1a1218"/>';
    b += person(92, 270, 1.4, '#3d3048', '#e2c6a4', '#4c3d5a');
    b += '<path d="M110 234 q16 6 26 -2" fill="none" stroke="#e2c6a4" stroke-width="5" stroke-linecap="round"/>';
    b += '<rect x="0" y="266" width="400" height="34" fill="#120c14"/>';
    for (var k = 0; k < 8; k++) b += '<rect x="' + (130 + (k * 47) % 190) + '" y="' + (256 + (k * 13) % 36) + '" width="14" height="10" fill="#e9dcc4" opacity=".45" transform="rotate(' + (k * 31 % 60 - 30) + ' ' + (130 + (k * 47) % 190) + ' ' + (256 + (k * 13) % 36) + ')"/>';
    return a.out(b);
  }

  /* 纸月 · 屋顶月台：高处、安静、只有一轮巨大的纸月与空包厢 */
  function zyBalcony() {
    var a = Art('zybl', '0 0 400 300');
    var sky = a.lin('#170f36', '#2e1e56', '#5a3a68');
    var b = '<rect width="400" height="300" fill="' + sky + '"/>' + stars(47, 44, 210, '#f2e0c0', .7);
    b += moonShape(296, 92, 50, '#f4e6c8', '#f0d9a8', .32);
    b += cloud(110, 120, 56, '#4a3a70', .35);
    b += '<path d="M0 214 L40 214 L40 196 L74 178 L108 196 L108 214 L136 214 L150 202 L164 214 L240 214 L256 198 L272 214 L316 214 L330 200 L344 214 L400 214 L400 300 L0 300 Z" fill="#1a1234"/>';
    for (var k = 0; k < 9; k++) b += '<circle cx="' + (28 + k * 44) + '" cy="' + (212 + (k % 3) * 4) + '" r="2.6" fill="#ffd98a" opacity=".8" class="sc-flick"/>' + glow(28 + k * 44, 212 + (k % 3) * 4, 9, '#ffcf7a', .26);
    b += '<rect x="0" y="232" width="400" height="68" fill="#2a1c34"/><path d="M0 246 H400 M0 262 H400 M0 280 H400" stroke="#1a1022" stroke-width="1.4"/>';
    b += '<rect x="0" y="212" width="400" height="6" fill="#4a3050"/><rect x="0" y="236" width="400" height="4" fill="#3a2440"/>';
    for (k = 0; k < 11; k++) b += '<rect x="' + (14 + k * 37) + '" y="218" width="5" height="22" fill="#3a2440"/>';
    function chair(x, y, flip) {
      return '<g transform="translate(' + x + ' ' + y + ') scale(' + (flip ? -1 : 1) + ' 1)"><path d="M-16 0 v-32 q0 -8 8 -8 h16 q8 0 8 8 v32 z" fill="#7a2a44"/><rect x="-20" y="-10" width="40" height="10" rx="3" fill="#8f3452"/><rect x="-20" y="0" width="6" height="24" fill="#3a2030"/><rect x="14" y="0" width="6" height="24" fill="#3a2030"/></g>';
    }
    b += chair(150, 244, false) + chair(248, 244, true);
    b += '<rect x="186" y="226" width="30" height="6" fill="#4a3050"/><rect x="199" y="232" width="4" height="26" fill="#3a2440"/><ellipse cx="201" cy="222" rx="7" ry="5" fill="#d9c9a8"/>';
    b += person(118, 266, 1.36, '#3a3050', '#d9c2ae', '#4a3e64');
    b += '<path d="M134 232 l20 8" stroke="#c9a15f" stroke-width="3.4" stroke-linecap="round"/>';
    for (k = 0; k < 12; k++) b += '<circle cx="' + (40 + (k * 61) % 320) + '" cy="' + (50 + (k * 31) % 160) + '" r="1.6" fill="#f6ecd8" opacity=".45" class="sc-flick"/>';
    return a.out(b);
  }

  /* 停风港 · 无风灯塔：雾中高塔，灰白、孤独、静 */
  function tfLighthouse() {
    var a = Art('tflh', '0 0 400 300');
    var sky = a.lin('#93a6a8', '#5f7780', '#263842');
    var b = '<rect width="400" height="300" fill="' + sky + '"/>';
    b += cloud(80, 60, 64, '#d6e0de', .4) + cloud(300, 46, 54, '#d6e0de', .34);
    b += fog(90, '#dfe8e6', .2, 20) + fog(170, '#dfe8e6', .16, 16);
    b += water(206, 94, a.lin('#5f7a80', '#263c44'), '#c9d8d8', .32, 14);
    b += '<path d="M0 300 L0 262 Q60 246 120 258 Q180 242 250 260 Q320 248 400 264 L400 300 Z" fill="#1c2a30"/>';
    b += '<path d="M226 270 L242 86 L302 86 L318 270 Z" fill="#d8d4c4"/><path d="M232 230 L312 230 L314 252 L230 252 Z" fill="#8a5a4a"/><path d="M240 150 L304 150 L306 170 L238 170 Z" fill="#8a5a4a"/>';
    b += '<rect x="234" y="70" width="76" height="18" fill="#3a3a40"/><rect x="242" y="44" width="60" height="28" fill="#bfd0ce" opacity=".6" stroke="#3a3a40" stroke-width="3"/><path d="M272 44 V72 M242 58 H302" stroke="#3a3a40" stroke-width="2"/>';
    b += '<path d="M236 44 Q272 18 308 44 Z" fill="#3a3a40"/><circle cx="272" cy="40" r="5" fill="#6a7a80"/>' + glow(272, 58, 30, '#ffd27d', .12);
    b += '<path d="M230 70 H314" stroke="#2a2a30" stroke-width="4"/>';
    b += '<path d="M258 270 v-34 q14 -14 28 0 v34 z" fill="#2a2a36"/><path d="M240 270 h96 v8 h-96 z" fill="#2a3a40"/><path d="M226 278 h130 v10 h-130 z" fill="#24343a"/>';
    b += person(120, 274, 1.42, '#33444c', '#d2b898', '#40525a');
    b += '<path d="M136 238 q16 0 24 -8" fill="none" stroke="#d2b898" stroke-width="5" stroke-linecap="round"/>';
    b += '<path d="M72 96 q6 -6 12 0 M96 82 q6 -6 12 0 M330 114 q6 -6 12 0" fill="none" stroke="#2a3a40" stroke-width="2"/>';
    return a.out(b);
  }

  /* 停风港 · 鲸骨滩：巨兽骨架拱成长廊，苍茫、令人屏息 */
  function tfWhalebone() {
    var a = Art('tfwb', '0 0 400 300');
    var sky = a.lin('#a9b6b4', '#6c8288', '#2a3c44');
    var b = '<rect width="400" height="300" fill="' + sky + '"/>';
    b += cloud(320, 60, 60, '#dfe8e6', .4) + fog(130, '#dfe8e6', .22, 22);
    b += water(164, 44, a.lin('#5a747a', '#2a4148'), '#d0dedd', .32, 10);
    b += '<path d="M0 196 Q100 184 200 194 T400 188 L400 300 L0 300 Z" fill="#26343a"/>';
    b += '<path d="M0 246 Q130 234 260 248 T400 240 L400 300 L0 300 Z" fill="#18242a"/>';
    b += '<path d="M40 236 Q90 70 200 62 Q310 70 356 236" fill="none" stroke="#cfc9b6" stroke-width="10" stroke-linecap="round"/>';
    b += '<path d="M40 236 Q90 70 200 62 Q310 70 356 236" fill="none" stroke="#9a9484" stroke-width="3" opacity=".6"/>';
    var ribs = [[70, 118, 150, 160, 88], [104, 86, 190, 150, 120], [140, 70, 214, 142, 150], [200, 62, 220, 138, 172], [260, 70, 226, 142, 150], [298, 88, 230, 150, 120], [328, 122, 240, 162, 92]];
    for (var k = 0; k < ribs.length; k++) {
      var r = ribs[k];
      b += '<path d="M' + r[0] + ' ' + r[1] + ' Q' + r[2] + ' ' + r[3] + ' ' + r[4] + ' 252" fill="none" stroke="#d9d3c0" stroke-width="9" opacity=".9"/>';
      b += '<path d="M' + r[0] + ' ' + r[1] + ' Q' + r[2] + ' ' + r[3] + ' ' + r[4] + ' 252" fill="none" stroke="#8f8978" stroke-width="2" opacity=".5"/>';
    }
    for (k = 0; k < 7; k++) b += '<path d="M' + (86 + k * 38) + ' ' + (96 + (k % 2) * 12) + ' q-4 22 2 40" fill="none" stroke="#3f6a5e" stroke-width="2" opacity=".6"/>';
    b += person(316, 276, 1.3, '#2f3a40', '#c9b090', '#3b484e') + '<path d="M330 242 q12 10 10 26" fill="none" stroke="#8a7a5a" stroke-width="3"/>';
    b += fog(196, '#dfe8e6', .14, 18);
    return a.out(b);
  }

  /* 停风港 · 盐田镜池：几何镜面水池倒映天光，安静、干净、开阔 */
  function tfSaltpans() {
    var a = Art('tfsp', '0 0 400 300');
    var sky = a.lin('#d9c2b0', '#a8a0a0', '#4a5a62');
    var b = '<rect width="400" height="300" fill="' + sky + '"/>';
    b += cloud(90, 50, 66, '#f0e2d2', .45) + cloud(310, 76, 50, '#f0e2d2', .35);
    b += glow(232, 128, 80, '#ffd9a8', .35);
    b += '<rect x="0" y="140" width="400" height="160" fill="#93a6aa"/>';
    var rows = [134, 160, 190, 228, 276, 340];
    var ups = [24, 58, 90, 118, 144, 168, 190, 210, 232, 256, 282, 310, 342, 376];
    for (var r = 0; r < rows.length - 1; r++) {
      var y1 = rows[r], y2 = rows[r + 1];
      var t1 = (y1 - 134) / 166, t2 = (y2 - 134) / 166;
      for (var c = 0; c < ups.length - 1; c++) {
        var xa1 = 200 + (ups[c] - 200) * (0.12 + t1 * .95), xb1 = 200 + (ups[c + 1] - 200) * (0.12 + t1 * .95);
        var xa2 = 200 + (ups[c] - 200) * (0.12 + t2 * .95), xb2 = 200 + (ups[c + 1] - 200) * (0.12 + t2 * .95);
        var col = ['#c9b4b0', '#b8b0b4', '#a8b4b8', '#d0b4a4', '#8fa4aa'][(r + c) % 5];
        b += '<path d="M' + xa1.toFixed(1) + ' ' + y1 + ' L' + xb1.toFixed(1) + ' ' + y1 + ' L' + xb2.toFixed(1) + ' ' + y2 + ' L' + xa2.toFixed(1) + ' ' + y2 + ' Z" fill="' + col + '" opacity="' + (.55 + ((r + c) % 3) * .1) + '"/>';
      }
    }
    for (r = 0; r < rows.length; r++) {
      var y = rows[r], t = (y - 134) / 166, lw = 2 + t * 7;
      b += '<line x1="0" y1="' + y + '" x2="400" y2="' + y + '" stroke="#3d4a4e" stroke-width="' + lw.toFixed(1) + '" opacity=".85"/>';
    }
    for (c = 0; c < ups.length; c++) {
      var x0 = 200 + (ups[c] - 200) * (0.12 + .02), x1 = 200 + (ups[c] - 200) * (0.12 + 1.07);
      b += '<line x1="' + x0.toFixed(1) + '" y1="136" x2="' + x1.toFixed(1) + '" y2="300" stroke="#3d4a4e" stroke-width="' + (2 + Math.abs(ups[c] - 200) / 36).toFixed(1) + '" opacity=".8"/>';
    }
    b += '<path d="M120 216 Q140 184 160 216 Z" fill="#f0ece0"/><path d="M132 204 Q140 190 148 204" fill="none" stroke="#c9c4b4" stroke-width="2"/><path d="M238 244 Q266 198 294 244 Z" fill="#f0ece0"/><path d="M252 226 Q266 208 280 226" fill="none" stroke="#c9c4b4" stroke-width="2"/>';
    b += '<path d="M58 244 l38 0 l-5 24 l-28 0 z" fill="#8a6a44"/><path d="M62 240 Q77 226 92 240 Z" fill="#f0ece0"/>';
    b += person(318, 262, 1.4, '#3a4a50', '#d2b898', '#47585f');
    b += '<path d="M300 232 L262 248 M262 244 l-12 4 M262 248 l-10 8" stroke="#6a563e" stroke-width="3" fill="none" stroke-linecap="round"/>';
    b += fog(150, '#e8efec', .16, 14) + fog(110, '#e8efec', .1, 12);
    return a.out(b);
  }

  /* 遗忘 · 旧书院：破天窗的光柱、歪斜书架、散落书页，旧纸与灰 */
  function ywAcademy() {
    var a = Art('ywac', '0 0 400 300');
    var bg = a.lin('#241f18', '#352e22', '#14110d');
    var b = '<rect width="400" height="300" fill="' + bg + '"/>';
    b += '<path d="M150 0 H300 L270 22 H196 Z" fill="#0d0b08"/>';
    b += '<path d="M196 22 H270 L340 270 H80 Z" fill="#e8d3a8" opacity=".08"/>' + glow(232, 80, 60, '#f0d9a8', .25);
    for (var k = 0; k < 4; k++) b += '<line x1="' + (204 + k * 18) + '" y1="22" x2="' + (160 + k * 46) + '" y2="120" stroke="#f0d9a8" stroke-width="2" opacity=".2"/>';
    b += '<g transform="rotate(-4 60 160)"><rect x="14" y="76" width="88" height="170" fill="#2a2018" stroke="#3d2f22" stroke-width="3"/>';
    for (k = 0; k < 5; k++) {
      var sy = 86 + k * 30;
      b += '<rect x="20" y="' + sy + '" width="76" height="4" fill="#3d2f22"/>';
      for (var c = 0; c < 5; c++) if ((k * 3 + c * 2) % 5 !== 0) b += '<rect x="' + (24 + c * 14) + '" y="' + (sy - 18 + (c % 2) * 3) + '" width="8" height="18" fill="' + ['#6a533a', '#5a4a4a', '#7a6444', '#4a3d32'][c % 4] + '" opacity=".85" transform="rotate(' + ((c + k) % 3 - 1) * 4 + ' ' + (28 + c * 14) + ' ' + sy + ')"/>';
    }
    b += '</g>';
    b += '<rect x="296" y="66" width="92" height="180" fill="#2a2018" stroke="#3d2f22" stroke-width="3"/>';
    for (k = 0; k < 5; k++) {
      var sy2 = 76 + k * 32;
      b += '<rect x="302" y="' + sy2 + '" width="80" height="4" fill="#3d2f22"/>';
      for (c = 0; c < 5; c++) if ((k + c * 3) % 4 !== 0) b += '<rect x="' + (306 + c * 15) + '" y="' + (sy2 - 20) + '" width="9" height="20" fill="' + ['#6a533a', '#5a4a4a', '#7a6444', '#4a3d32'][(c + k) % 4] + '" opacity=".8"/>';
    }
    b += '<rect x="128" y="58" width="88" height="32" rx="2" fill="#2a2018" stroke="#8a6a44" stroke-width="2"/><path d="M140 72 h26 M172 68 h22 M148 82 h16 M174 80 h14" stroke="#c9a15f" stroke-width="2" opacity=".55"/>';
    b += '<rect x="60" y="244" width="40" height="10" fill="#5a4632" transform="rotate(-14 80 249)"/><rect x="100" y="252" width="34" height="8" fill="#6a533a" transform="rotate(8 117 256)"/><rect x="232" y="250" width="44" height="9" fill="#5a4632" transform="rotate(-6 254 254)"/>';
    for (k = 0; k < 10; k++) b += '<rect x="' + (120 + (k * 41) % 200) + '" y="' + (226 + (k * 17) % 60) + '" width="14" height="10" fill="#e9dcc4" opacity=".5" transform="rotate(' + (k * 43 % 80 - 40) + ' ' + (120 + (k * 41) % 200) + ' ' + (226 + (k * 17) % 60) + ')"/>';
    function desk(x, y, w) {
      return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="9" fill="#5a4028"/><rect x="' + (x + 6) + '" y="' + (y + 9) + '" width="6" height="34" fill="#3a281a"/><rect x="' + (x + w - 12) + '" y="' + (y + 9) + '" width="6" height="34" fill="#3a281a"/><rect x="' + (x + w * .4) + '" y="' + (y - 7) + '" width="22" height="8" fill="#2a2018"/><circle cx="' + (x + w * .72) + '" cy="' + (y - 3) + '" r="3" fill="#e9dcc4"/>';
    }
    b += desk(150, 206, 86) + desk(180, 240, 80);
    b += person(120, 272, 1.4, '#3a3a32', '#d2b898', '#4a4a40');
    b += '<path d="M116 232 q4 22 8 22 q4 0 8 -22" fill="#e6e0d0" opacity=".8"/><path d="M140 240 l18 4" stroke="#c9a15f" stroke-width="3" stroke-linecap="round"/>';
    b += '<rect x="0" y="268" width="400" height="32" fill="#120f0b"/>';
    return a.out(b);
  }

  /* 遗忘 · 无名墓园：冷灰、肃穆、微雾，无名碑与烛火 */
  function ywGraveyard() {
    var a = Art('ywgv', '0 0 400 300');
    var sky = a.lin('#3a3a42', '#56504e', '#262422');
    var b = '<rect width="400" height="300" fill="' + sky + '"/>';
    b += cloud(96, 60, 68, '#8a8a90', .35) + cloud(320, 88, 56, '#8a8a90', .3);
    b += fog(120, '#d9d4c8', .16, 20) + fog(190, '#d9d4c8', .12, 18);
    b += '<path d="M0 176 Q80 150 160 172 T320 166 T400 176 L400 210 L0 210 Z" fill="#2a2a30" opacity=".8"/>';
    b += '<path d="M0 196 Q110 182 200 192 T400 186 L400 300 L0 300 Z" fill="#2d2c2a"/><path d="M0 252 Q130 240 260 254 T400 246 L400 300 L0 300 Z" fill="#1e1d1c"/>';
    b += '<path d="M326 252 Q334 180 316 128 Q344 152 350 196 Q356 156 378 136 Q366 190 362 252 Z" fill="#141416"/>';
    b += '<path d="M334 160 Q306 142 288 150 M348 176 Q372 150 390 156 M340 200 Q310 190 296 204" fill="none" stroke="#141416" stroke-width="4"/>';
    for (var k = 0; k < 6; k++) {
      var gx = 292 + k * 16, gy = 148 + (k % 2) * 14;
      b += '<line x1="' + gx + '" y1="' + gy + '" x2="' + gx + '" y2="' + (gy + 12) + '" stroke="#6a5a48" stroke-width="1"/><rect x="' + (gx - 3) + '" y="' + (gy + 12) + '" width="7" height="18" fill="#e9dcc4" opacity=".75"/>';
    }
    function stone(x, y, w, h, c, glowC) {
      return (glowC ? glow(x + w / 2, y - h * .4, w, glowC, .2) : '') + '<path d="M' + x + ' ' + y + ' L' + x + ' ' + (y - h + w / 2) + ' Q' + x + ' ' + (y - h) + ' ' + (x + w / 2) + ' ' + (y - h) + ' Q' + (x + w) + ' ' + (y - h) + ' ' + (x + w) + ' ' + (y - h + w / 2) + ' L' + (x + w) + ' ' + y + ' Z" fill="' + c + '"/><path d="M' + (x + w * .2) + ' ' + (y - h * .35) + ' h' + (w * .6) + ' M' + (x + w * .24) + ' ' + (y - h * .55) + ' h' + (w * .5) + '" stroke="#1a1a1c" stroke-width="1.6" opacity=".45"/>';
    }
    var stones = [[66, 238, 26, 40, '#5a5a62'], [104, 250, 30, 46, '#4a4a52'], [144, 236, 22, 34, '#60606a'], [246, 246, 30, 44, '#4e4e58'], [282, 236, 24, 36, '#5c5c66'], [40, 262, 34, 50, '#465058', '#e8b45c'], [216, 264, 28, 40, '#54545c'], [184, 252, 26, 42, '#5e5e66', '#f0c070']];
    for (k = 0; k < stones.length; k++) {
      var s = stones[k];
      b += stone(s[0], s[1], s[2], s[3], s[4], s[5]);
    }
    b += '<rect x="52" y="212" width="5" height="12" fill="#e9dcc4"/><ellipse cx="54.5" cy="210" rx="2.4" ry="4" fill="#ffd98a" class="sc-flick"/>' + glow(54.5, 210, 16, '#ffd27d', .45);
    b += '<circle cx="186" cy="202" r="5" fill="#d9a0a8"/><circle cx="198" cy="206" r="5" fill="#c9a15f"/><path d="M192 206 v14" stroke="#3f6a5e" stroke-width="2"/>';
    b += person(120, 276, 1.4, '#3a3a44', '#d2bc9f', '#484852');
    b += '<path d="M140 248 L196 260" stroke="#8a7a5a" stroke-width="3" stroke-linecap="round"/><path d="M190 252 l14 4 l-2 16 l-14 -2 z" fill="#8a7a5a"/>';
    b += fog(214, '#d9d4c8', .12, 16);
    return a.out(b);
  }

  /* 遗忘 · 晒忘台：夕阳下把旧记忆像布匹一样晾在长杆上，奇诡而温暖 */
  function ywDryingterrace() {
    var a = Art('ywdt', '0 0 400 300');
    var sky = a.lin('#3d2a1e', '#7a4e2c', '#d0904e');
    var b = '<rect width="400" height="300" fill="' + sky + '"/>';
    b += glow(300, 132, 90, '#ffd9a0', .4);
    b += cloud(90, 56, 64, '#c9a07a', .4) + cloud(260, 84, 48, '#c9a07a', .3);
    b += '<path d="M0 152 Q90 144 180 154 T400 148 L400 168 L0 168 Z" fill="#2a1c14"/>';
    b += '<rect x="0" y="216" width="400" height="84" fill="#1c140e"/><path d="M0 232 H400 M0 256 H400" stroke="#120d09" stroke-width="1.4"/>';
    var rows = [[122, 8, .72], [162, 12, .86], [206, 16, 1]];
    for (var r = 0; r < rows.length; r++) {
      var y = rows[r][0], rr = rows[r][2];
      b += '<line x1="10" y1="' + y + '" x2="390" y2="' + y + '" stroke="#3a2a1c" stroke-width="' + (5 * rr).toFixed(1) + '"/>';
      for (var p = 0; p < 5; p++) b += '<line x1="' + (30 + p * 86) + '" y1="' + (y - 6) + '" x2="' + (30 + p * 86) + '" y2="' + (y + 44 * rr) + '" stroke="#3a2a1c" stroke-width="' + (4 * rr).toFixed(1) + '"/>';
      for (var k = 0; k < 22; k++) {
        var x = 22 + k * 17 + (r % 2) * 6, len = (20 + (k * 7 + r * 5) % 24) * rr;
        var c = ['#efe0c4', '#d9c39a', '#c9a15f', '#e8d3b0', '#b89a78'][k % 5];
        b += '<rect x="' + x + '" y="' + (y + 2) + '" width="' + (9 + k % 3) + '" height="' + len.toFixed(1) + '" rx="1.4" fill="' + c + '" opacity="' + (.55 + (k % 3) * .12) + '"' + (k % 4 === 0 ? ' class="sc-flick"' : '') + '/>';
      }
    }
    b += '<path d="M52 250 l50 0 l-6 34 l-38 0 z" fill="#8a6a44"/><path d="M56 246 Q77 230 98 246 Z" fill="#efe0c4"/>';
    b += '<path d="M258 260 l46 0 l-5 28 l-36 0 z" fill="#7a5a3a"/><rect x="268" y="240" width="16" height="24" fill="#efe0c4" transform="rotate(-8 276 252)"/>';
    for (k = 0; k < 12; k++) {
      var fx = 30 + (k * 53) % 330, fy = 60 + (k * 31) % 110;
      b += '<rect x="' + fx + '" y="' + fy + '" width="10" height="14" rx="1" fill="#f6ecd8" opacity=".55" transform="rotate(' + (k * 37 % 120 - 60) + ' ' + fx + ' ' + fy + ')"/>';
    }
    b += person(322, 274, 1.42, '#4a3a2c', '#d9c2a2', '#5a4836');
    b += '<path d="M304 244 l-28 -8" stroke="#d9c2a2" stroke-width="5" stroke-linecap="round"/><rect x="264" y="230" width="22" height="16" fill="#efe0c4" transform="rotate(-10 275 238)"/>';
    return a.out(b);
  }

  /* 注册到各岛 */
  B.yongzhou.locs.cliff = yzCliff; B.yongzhou.locs.wick = yzWick; B.yongzhou.locs.wreck = yzWreck;
  B.huiyin.locs.well = hyWell; B.huiyin.locs.carousel = hyCarousel; B.huiyin.locs.kitchen = hyKitchen;
  B.daoxuan.locs.stream = dxStream; B.daoxuan.locs.clocktower = dxClocktower; B.daoxuan.locs.garden = dxGarden;
  B.zhiyue.locs.street = zyStreet; B.zhiyue.locs.study = zyStudy; B.zhiyue.locs.balcony = zyBalcony;
  B.tingfeng.locs.lighthouse = tfLighthouse; B.tingfeng.locs.whalebone = tfWhalebone; B.tingfeng.locs.saltpans = tfSaltpans;
  B.yiwang.locs.academy = ywAcademy; B.yiwang.locs.graveyard = ywGraveyard; B.yiwang.locs.dryingterrace = ywDryingterrace;

  /* ---------------- 组装：把所有场景生成好放进 GameData.sceneArt ---------------- */
  G.sceneArt = {};
  Object.keys(B).forEach(function (isl) {
    var b = B[isl], o = { overview: b.overview(), locs: {} };
    Object.keys(b.locs).forEach(function (k) { o.locs[k] = b.locs[k](); });
    G.sceneArt[isl] = o;
  });
})();
