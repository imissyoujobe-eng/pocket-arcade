/* Troops: detailed 16-bit style pixel people for the shooting games.
   Every figure is painted one pixel at a time onto a small 48 x 60 picture (about 48 pixels from boots to helmet),
   with three or four shades per part, camouflage, webbing, pouches, a face and a dark outline, then kept and
   stamped on screen with hard pixel edges, like a 16-bit console sprite.
     TROOPS.front(c, pose, frame, skin, kind, x, y, s, flash)   a soldier facing you
        pose: 'run' (frames 0-3), 'aim', 'crouch', 'hit'        kind: 0 helmet, 1 bush hat, 2 beret (officer)
     TROOPS.side(c, who, frame, skin, kind, dir, x, y, s, flash) a runner seen from the side
        who: 'sol' or 'host' (hostage, hands up)                 dir: 1 runs right, -1 runs left
   (x, y) is the spot between the feet; s is screen units per sprite pixel (a standing soldier is 48 tall). */
(function () {
  'use strict';
  var SW = 48, SH = 60, CX = 24, FY = 56, cache = {}, T = {};
  var OUT = [20, 12, 6];
  // uniform, webbing, boots, gun metal, wood, helmet
  var U = ['#2a3618', '#46582a', '#60743a', '#869a54'], CAMO = ['#5a5228', '#2c3a18'];
  var V = ['#2e2a18', '#5e5636', '#857a4e', '#a89c68'];
  var B = ['#120c08', '#2a1d12', '#4a3622', '#6a5236'];
  var G = ['#0c0c10', '#25252c', '#454550', '#7a7a88'];
  var WD = ['#3e2410', '#6e4420', '#9a6630'];
  var HM = ['#222c14', '#3a4820', '#56682e', '#7e9048'];
  var BER = ['#5a1018', '#8e1c26', '#b83440', '#e06a70'];
  var HAT = ['#3a3420', '#5e5634', '#80764a', '#a39a66'];
  var SHIRT = ['#8f8a7c', '#c9c4b4', '#f2efe4', '#ffffff'], TROU = ['#4a3e30', '#7a6a54', '#9c8a70'];
  var HAIR = [['#1c120a', '#3a2614', '#5a3c20'], ['#0e0c0c', '#24201e', '#3c3632'], ['#5a3a12', '#8a5e20', '#b8863a'], ['#3a1c0e', '#6a3418', '#8e4c24']];

  function hex(h) { var n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function mix(h, k) { var c = hex(h), t = k > 0 ? 255 : 0, a = Math.abs(k); return '#' + c.map(function (v) { v = Math.round(v + (t - v) * a); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function skinOf(base) { return [mix(base, -0.42), mix(base, -0.18), base, mix(base, 0.3)]; }
  function hash(x, y) { var h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }

  // ---- tiny pixel painter ----
  function Painter() {
    var cv = document.createElement('canvas'); cv.width = SW; cv.height = SH;
    var g = cv.getContext('2d'), P = { cv: cv, g: g, dy: 0 };
    P.r = function (col, x, y, w, h) { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y + P.dy), w == null ? 1 : w, h == null ? 1 : h); };
    // box with light from the upper left: bright top and left edge, dark bottom and right edge
    P.box = function (pal, x, y, w, h) { P.r(pal[1], x, y, w, h); P.r(pal[2], x, y, w, 1); P.r(pal[2], x, y, 1, h - 1); P.r(pal[0], x, y + h - 1, w, 1); P.r(pal[0], x + w - 1, y + 1, 1, h - 1); };
    // a limb: a thick shaded line from (x0, y0) down to (x1, y1), w pixels wide
    P.limb = function (pal, x0, y0, x1, y1, w) {
      var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1), hz = Math.abs(x1 - x0) > Math.abs(y1 - y0);
      for (var i = 0; i <= n; i++) {
        var x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n);
        if (hz) { P.r(pal[1], x, y - (w >> 1), 1, w); P.r(pal[2], x, y - (w >> 1), 1, 1); P.r(pal[0], x, y - (w >> 1) + w - 1, 1, 1); }
        else { P.r(pal[1], x - (w >> 1), y, w, 1); P.r(pal[2], x - (w >> 1), y, 1, 1); P.r(pal[0], x - (w >> 1) + w - 1, y, 1, 1); }
      }
    };
    P.rows = function (pal, y, rows) { rows.forEach(function (q, i) { P.r(pal, q[0], y + i, q[1] - q[0] + 1, 1); }); };
    // finish: camouflage blotches on the plain uniform colour, then a dark outline round the whole figure
    P.done = function (camo) {
      var im = g.getImageData(0, 0, SW, SH), d = im.data, u1 = hex(U[1]), u2 = hex(U[2]), c0 = hex(CAMO[0]), c1 = hex(CAMO[1]), x, y, i;
      if (camo) for (y = 0; y < SH; y++) for (x = 0; x < SW; x++) {
        i = (y * SW + x) * 4; if (!d[i + 3]) continue;
        var m1 = d[i] === u1[0] && d[i + 1] === u1[1] && d[i + 2] === u1[2], m2 = d[i] === u2[0] && d[i + 1] === u2[1] && d[i + 2] === u2[2];
        if (!m1 && !m2) continue;
        var n = hash(Math.floor((x + (y >> 1)) / 3) + camo * 7, Math.floor(y / 2));
        if (n < 0.13) { d[i] = c0[0]; d[i + 1] = c0[1]; d[i + 2] = c0[2]; } else if (n < 0.27 && m1) { d[i] = c1[0]; d[i + 1] = c1[1]; d[i + 2] = c1[2]; }
      }
      var a = new Uint8Array(SW * SH); for (i = 0; i < SW * SH; i++) a[i] = d[i * 4 + 3] > 0 ? 1 : 0;
      for (y = 0; y < SH; y++) for (x = 0; x < SW; x++) {
        if (a[y * SW + x]) continue;
        if ((x > 0 && a[y * SW + x - 1]) || (x < SW - 1 && a[y * SW + x + 1]) || (y > 0 && a[(y - 1) * SW + x]) || (y < SH - 1 && a[(y + 1) * SW + x])) { i = (y * SW + x) * 4; d[i] = OUT[0]; d[i + 1] = OUT[1]; d[i + 2] = OUT[2]; d[i + 3] = 255; }
      }
      g.putImageData(im, 0, 0);
      // a white copy for the hit flash
      var w = document.createElement('canvas'); w.width = SW; w.height = SH; var wg = w.getContext('2d');
      wg.drawImage(cv, 0, 0); wg.globalCompositeOperation = 'source-in'; wg.fillStyle = '#fff'; wg.fillRect(0, 0, SW, SH);
      cv.white = w; return cv;
    };
    return P;
  }

  // ---- parts shared by the poses (front view, centred on x = 24) ----
  // head facing you: top of the face at y. look: 0 eyes on you, 1 one eye shut on the sights, 2 hit
  function headFront(P, S, kind, y, look) {
    var r = P.r;
    r(S[1], 21, y + 8, 6, 1);                                             // neck
    r(S[2], 20, y, 8, 6); r(S[2], 21, y + 6, 6, 1); r(S[1], 22, y + 7, 4, 1);    // face and jaw
    r(S[3], 21, y + 2, 2, 2); r(S[1], 27, y + 1, 1, 5); r(S[1], 20, y + 5, 1, 1); r(S[1], 26, y + 6, 1, 1);
    r(S[1], 19, y + 2, 1, 2); r(S[0], 28, y + 2, 1, 2); r(S[0], 19, y + 3, 1, 1);     // ears
    r(S[0], 20, y, 8, 1);                                                // shade under the brim
    if (look === 2) { r('#1a1210', 21, y + 2, 2, 1); r('#1a1210', 25, y + 2, 2, 1); r('#3a1410', 23, y + 5, 2, 2); }
    else {
      r('#2a1a10', 21, y + 1, 2, 1); r('#2a1a10', 25, y + 1, 2, 1);          // brows
      if (look === 1) r('#1a1210', 21, y + 2, 2, 1); else { r('#f4f0e8', 21, y + 2, 1, 1); r('#14100c', 22, y + 2, 1, 1); }
      r('#14100c', 25, y + 2, 1, 1); r('#f4f0e8', 26, y + 2, 1, 1);
      r(S[1], 24, y + 3, 1, 2); r(S[3], 23, y + 3, 1, 1); r(S[0], 24, y + 4, 1, 1);     // nose
      r('#6a2a20', 22, y + 5, 4, 1); r(S[1], 23, y + 6, 2, 1);               // mouth, chin
    }
    if (kind === 0) {              // steel helmet with a net, a band of leaves and a chin strap
      P.rows(HM[1], y - 5, [[21, 26], [19, 28], [18, 29], [18, 29], [17, 30]]);
      r(HM[2], 20, y - 4, 4, 1); r(HM[2], 19, y - 3, 4, 2); r(HM[3], 21, y - 4, 2, 1); r(HM[3], 20, y - 3, 1, 1);
      r(HM[0], 27, y - 3, 2, 3); r(HM[0], 29, y - 2, 1, 2);
      for (var k = 0; k < 6; k++) r(HM[0], 19 + k * 2 + (k & 1), y - 2 - (k % 3 === 1 ? 1 : 0), 1, 1);
      r(HM[0], 17, y - 1, 14, 1); r(HM[2], 18, y - 1, 3, 1);
      r(U[3], 22, y - 1, 2, 1); r(U[2], 26, y - 2, 2, 1); r(U[3], 27, y - 1, 1, 1);
      r(V[0], 20, y + 4, 1, 3); r(V[0], 27, y + 4, 1, 3);
    } else if (kind === 1) {       // bush hat with a wide floppy brim
      P.rows(HAT[1], y - 5, [[20, 27], [19, 28], [19, 28], [19, 28]]);
      r(HAT[2], 20, y - 5, 4, 1); r(HAT[2], 19, y - 4, 2, 2); r(HAT[3], 21, y - 4, 2, 1); r(HAT[0], 27, y - 4, 2, 3);
      r(HAT[0], 19, y - 2, 10, 1); r(V[2], 22, y - 2, 2, 1);
      r(HAT[1], 15, y - 1, 18, 1); r(HAT[2], 15, y - 1, 6, 1); r(HAT[0], 16, y, 16, 1); r(HAT[0], 30, y - 1, 3, 1);
      r(V[0], 20, y + 4, 1, 4); r(V[0], 27, y + 4, 1, 4); r(V[0], 21, y + 8, 6, 1);
    } else {                       // officer: red beret with a badge, dark glasses, moustache
      P.rows(BER[1], y - 5, [[21, 28], [19, 30], [18, 31], [18, 31], [18, 29]]);
      r(BER[2], 21, y - 4, 4, 1); r(BER[2], 19, y - 3, 3, 2); r(BER[3], 22, y - 4, 2, 1); r(BER[0], 28, y - 3, 3, 2); r(BER[0], 30, y - 2, 2, 2); r(BER[0], 18, y - 1, 12, 1);
      r('#f0c84a', 21, y - 2, 2, 2); r('#fff2a0', 21, y - 2, 1, 1);
      if (look !== 2) { r('#0c0c10', 20, y + 2, 8, 2); r(S[2], 24, y + 3, 1, 1); r('#5a6a8a', 21, y + 2, 1, 1); r('#5a6a8a', 25, y + 2, 1, 1); r('#2a1a10', 22, y + 5, 4, 1); r('#1a1008', 21, y + 5, 1, 1); r('#1a1008', 26, y + 5, 1, 1); }
    }
  }
  // chest facing you: jacket, collar, webbing straps, three pouches, grenade, belt and buckle. Top at y.
  function torsoFront(P, y, h) {
    var r = P.r;
    P.box(U, 17, y, 14, h); r(U[2], 15, y, 2, 1); r(U[1], 15, y + 1, 2, 2); r(U[1], 31, y, 2, 3); r(U[0], 32, y + 1, 1, 2);     // shoulders
    r(U[0], 22, y, 4, 1); r(U[3], 20, y, 2, 1); r(U[3], 26, y, 2, 1);                                              // collar
    r(U[0], 24, y + 1, 1, h - 4); r(U[3], 23, y + 2, 1, 1); r(U[3], 23, y + 5, 1, 1);                               // buttoned front
    r(V[1], 19, y, 2, h - 3); r(V[2], 19, y, 1, h - 3); r(V[1], 27, y, 2, h - 3); r(V[0], 28, y, 1, h - 3);                // straps
    r(HM[0], 19, y + 3, 2, 3); r(HM[2], 19, y + 3, 1, 1); r(G[3], 20, y + 2, 1, 1);                                 // grenade on the strap
    var py = y + h - 8;
    [17, 22, 27].forEach(function (px) { P.box(V, px, py, 4, 5); r(V[3], px, py, 4, 1); r(V[0], px, py + 2, 4, 1); r(G[3], px + 1, py + 3, 1, 1); });
    r(B[1], 17, y + h - 2, 14, 2); r(B[2], 17, y + h - 2, 14, 1); r('#e8c04a', 23, y + h - 2, 2, 2); r('#fff0a0', 23, y + h - 2, 1, 1);
    r(V[1], 30, y + h - 5, 2, 4); r(V[0], 31, y + h - 5, 1, 4);                                                // canteen on the hip
  }
  // one leg seen from the front: thigh, cargo pocket, knee pad, shin and laced boot. len = pixels down to the sole
  function legFront(P, x, y, len, far, out) {
    var r = P.r, pal = far ? [U[0], mix(U[1], -0.12), U[1], U[2]] : U, bl = len - 5;
    P.box(pal, x, y, 5, bl); r(pal[0], x + (out > 0 ? 4 : 0), y + 3, 1, 4); r(pal[3], x + (out > 0 ? 3 : 1), y + 3, 1, 1);
    var ky = y + Math.round(bl * 0.5); P.box(V, x, ky, 5, 3); r(V[0], x + 1, ky + 1, 3, 1);
    r(pal[0], x, y + bl - 1, 5, 1);
    var by = y + bl; P.box(B, x - (out < 0 ? 1 : 0), by, 6, 5); r(B[3], x + 1, by, 1, 1); r(B[3], x + 3, by + 1, 1, 1); r(B[3], x + 1, by + 2, 1, 1); r(B[0], x - (out < 0 ? 1 : 0), by + 4, 6, 1);
  }
  // rifle carried across the chest, low butt on the left up to the muzzle on the right
  function riflePort(P, x0, y0) {
    var r = P.r;
    for (var i = 0; i < 22; i++) {
      var x = x0 + i, y = y0 - Math.round(i * 0.62), th = i > 17 ? 2 : 3;
      if (i < 6) { r(WD[1], x, y, 1, th); r(WD[2], x, y, 1, 1); r(WD[0], x, y + th - 1, 1, 1); }
      else { r(G[1], x, y, 1, th); r(i > 17 ? G[3] : G[2], x, y, 1, 1); r(G[0], x, y + th - 1, 1, 1); }
    }
    r(G[0], x0 + 10, y0 - 4, 2, 4); r(G[2], x0 + 10, y0 - 4, 1, 3); r(G[3], x0 + 16, y0 - 12, 1, 2); r(G[0], x0 + 7, y0 - 3, 2, 2);
  }

  // ---- a soldier facing you ----
  function paintFront(pose, fr, skin, kind) {
    var P = Painter(), r = P.r, S = skinOf(skin);
    if (pose === 'crouch') {
      // down on one knee behind cover, rifle held upright, head low
      P.limb(G, 14, 27, 14, 47, 2); r(G[3], 14, 27, 1, 3); r(WD[1], 13, 47, 3, 6); r(WD[2], 13, 47, 1, 6); r(G[0], 15, 40, 2, 4);
      P.box(U, 16, 50, 9, 4); P.box(B, 13, 52, 5, 4); r(B[3], 14, 52, 2, 1);                // kneeling leg and boot
      P.box(U, 25, 44, 7, 8); P.box(V, 25, 44, 7, 3); r(V[0], 26, 45, 5, 1); P.box(B, 25, 52, 8, 4); r(B[3], 26, 52, 2, 1); r(B[0], 25, 55, 8, 1);  // raised knee
      torsoFront(P, 39, 11);
      P.limb(U, 16, 40, 15, 45, 3); r(S[2], 14, 44, 3, 2); r(S[1], 14, 45, 3, 1);          // arm on the rifle
      P.limb(U, 32, 40, 30, 46, 3); r(S[2], 28, 46, 3, 2); r(S[1], 28, 47, 3, 1);
      headFront(P, S, kind, 31, 0);
      return P.done(1 + kind);
    }
    if (pose === 'hit') {
      // thrown back: arms flung wide, rifle dropping
      legFront(P, 17, 37, 19, false, -1); legFront(P, 26, 37, 18, true, 1);
      torsoFront(P, 21, 16);
      P.limb(U, 16, 22, 9, 17, 3); r(S[2], 7, 14, 3, 3); r(S[1], 7, 16, 3, 1);
      P.limb(U, 32, 22, 39, 18, 3); r(S[2], 39, 15, 3, 3); r(S[1], 39, 17, 3, 1);
      P.limb(G, 36, 26, 44, 38, 2); r(WD[1], 43, 37, 3, 4);
      headFront(P, S, kind, 11, 2);
      return P.done(1 + kind);
    }
    if (pose === 'aim') {
      // standing square, rifle in the shoulder and pointed straight at you
      legFront(P, 17, 37, 19, false, -1); legFront(P, 26, 37, 19, false, 1);
      torsoFront(P, 21, 16);
      headFront(P, S, kind, 12, 1);
      P.limb(U, 16, 22, 13, 21, 3); P.limb(U, 13, 21, 18, 20, 3);                     // trigger arm, elbow out
      P.limb(U, 32, 23, 32, 29, 3); P.limb(U, 32, 29, 28, 26, 3);                     // support arm under the barrel
      r(G[1], 21, 18, 6, 5); r(G[2], 21, 18, 6, 1); r(G[0], 21, 22, 6, 1); r(G[0], 26, 19, 1, 4);       // receiver, end on
      r(G[2], 22, 19, 4, 3); r(G[3], 22, 19, 3, 1); r(G[3], 22, 20, 1, 1); r('#000', 23, 20, 2, 2);          // muzzle
      r(G[0], 23, 16, 2, 2); r(G[3], 23, 16, 1, 1);                                 // front sight
      r(G[0], 23, 23, 3, 5); r(G[2], 23, 23, 1, 4);                                 // magazine
      r(S[2], 18, 19, 3, 3); r(S[1], 18, 21, 3, 1); r(S[0], 20, 19, 1, 2);                // trigger hand
      r(S[2], 25, 24, 4, 3); r(S[3], 25, 24, 2, 1); r(S[1], 25, 26, 4, 1); r(S[0], 26, 25, 1, 1); r(S[0], 28, 25, 1, 1);   // support hand
      return P.done(1 + kind);
    }
    // running at you with the rifle across the chest: 0 left foot down, 1 passing, 2 right foot down, 3 passing
    var up = fr & 1 ? -1 : 0, sw = fr === 0 ? 1 : fr === 2 ? -1 : 0;
    if (fr === 0) { legFront(P, 26, 37, 13, true, 1); legFront(P, 17, 37, 19, false, -1); }
    else if (fr === 2) { legFront(P, 17, 37, 13, true, -1); legFront(P, 26, 37, 19, false, 1); }
    else if (fr === 1) { legFront(P, 26, 36, 16, true, 1); legFront(P, 17, 36, 20, false, -1); }
    else { legFront(P, 17, 36, 16, true, -1); legFront(P, 26, 36, 20, false, 1); }
    P.dy = up;
    torsoFront(P, 21, 16);
    P.limb(U, 16, 23, 15, 29 + sw, 3); P.limb(U, 32, 23, 31, 26 - sw, 3);
    riflePort(P, 12, 34 + sw);
    P.limb(U, 15, 29 + sw, 18, 32 + sw, 3); r(S[2], 18, 31 + sw, 3, 3); r(S[3], 18, 31 + sw, 2, 1); r(S[0], 20, 32 + sw, 1, 2);
    P.limb(U, 31, 26 - sw, 28, 25 - sw, 3); r(S[2], 26, 24 - sw, 3, 3); r(S[3], 26, 24 - sw, 2, 1); r(S[1], 26, 26 - sw, 3, 1);
    headFront(P, S, kind, 12, 0);
    P.dy = 0;
    return P.done(1 + kind);
  }

  // ---- a runner seen from the side (painted running right) ----
  // legs for the four steps of a run: [hipToKnee, kneeToAnkle] for the near leg and the far leg
  var STEP = [
    { n: [23, 37, 29, 44, 31, 51], f: [23, 37, 18, 44, 13, 48] },
    { n: [23, 37, 24, 45, 23, 52], f: [23, 37, 28, 43, 24, 47] },
    { n: [23, 37, 18, 44, 13, 48], f: [23, 37, 29, 44, 31, 51] },
    { n: [23, 37, 28, 43, 24, 47], f: [23, 37, 24, 45, 23, 52] }
  ];
  function legSide(P, q, pal, shoe) {
    P.limb(pal, q[0], q[1], q[2], q[3], 5); P.limb(pal, q[2], q[3], q[4], q[5], 4);
    var bx = q[4] - 2, by = q[5] + 1;
    P.r(shoe[1], bx, by, 7, 3); P.r(shoe[2], bx, by, 6, 1); P.r(shoe[0], bx, by + 2, 7, 1); P.r(shoe[1], bx + 6, by + 1, 1, 2); P.r(shoe[3], bx + 1, by, 1, 1);
  }
  function headSide(P, S, y) {
    var r = P.r;
    r(S[1], 23, y + 8, 4, 1);
    r(S[2], 23, y, 7, 6); r(S[2], 24, y + 6, 5, 1); r(S[1], 25, y + 7, 3, 1);
    r(S[2], 30, y + 3, 1, 2); r(S[3], 30, y + 3, 1, 1); r(S[1], 23, y + 1, 1, 5); r(S[0], 24, y + 2, 1, 2); r(S[3], 26, y + 2, 2, 1);
    r('#2a1a10', 27, y + 1, 2, 1); r('#14100c', 28, y + 2, 1, 1); r('#f4f0e8', 27, y + 2, 1, 1); r('#6a2a20', 28, y + 5, 2, 1); r(S[1], 26, y + 5, 1, 1);
  }
  function paintSide(who, fr, skin, kind) {
    var P = Painter(), r = P.r, S = skinOf(skin), q = STEP[fr], up = fr & 1 ? -1 : 0;
    if (who === 'host') {
      // a hostage: white shirt, hands up over the head, red headband
      var H = HAIR[kind % HAIR.length], TD = [mix(TROU[0], -0.2), TROU[0], TROU[1], TROU[2]], SHO = [B[0], '#4a2e18', '#6e4a28', '#94683c'];
      legSide(P, q.f, TD, SHO); legSide(P, q.n, [TROU[0], TROU[1], TROU[2], mix(TROU[2], 0.2)], SHO);
      P.dy = up;
      P.limb(SHIRT, 23, 23, 29, 20, 3); P.limb(SHIRT, 30, 20, 30, 12, 3); r(S[1], 29, 8, 3, 4);   // far arm up
      P.box(SHIRT, 19, 21, 9, 15); r(SHIRT[3], 20, 22, 3, 2); r(SHIRT[0], 22, 30, 5, 1); r(SHIRT[0], 20, 26, 1, 6); r(SHIRT[1], 24, 21, 3, 1);
      r(B[1], 19, 35, 9, 2); r(B[2], 19, 35, 9, 1); r('#c8c8d0', 26, 35, 2, 2);
      headSide(P, S, 12);
      P.rows(H[1], 9, [[22, 28], [21, 29], [21, 29], [21, 24]]); r(H[2], 23, 9, 4, 1); r(H[0], 21, 12, 3, 3); r(H[0], 22, 15, 1, 2);
      r('#c8202a', 21, 11, 9, 2); r('#f05a5a', 22, 11, 5, 1); r('#8a1018', 20, 12, 2, 3);
      P.limb(SHIRT, 24, 24, 31, 22, 3); P.limb(SHIRT, 33, 21, 33, 13, 3); r(S[2], 32, 8, 3, 5); r(S[3], 32, 8, 2, 1); r(S[1], 34, 9, 1, 4); r(S[0], 33, 10, 1, 2);     // near arm up, open hand
      P.dy = 0;
      return P.done(0);
    }
    var UD = [mix(U[0], -0.25), U[0], mix(U[1], -0.1), U[1]];
    legSide(P, q.f, UD, B);
    legSide(P, q.n, U, B);
    var k = q.n; P.box(V, k[2] - 2, k[3] - 1, 5, 3);                                     // knee pad on the near leg
    P.dy = up;
    P.box(V, 13, 22, 6, 11); r(V[3], 13, 22, 6, 1); r(V[0], 13, 26, 6, 1); r(G[3], 15, 27, 1, 1); r(V[2], 14, 28, 2, 3);       // pack
    P.rows(U[2], 19, [[14, 18], [13, 19], [14, 18]]); r(U[3], 14, 19, 3, 1); r(U[0], 14, 21, 5, 1); r(V[0], 16, 19, 1, 3);    // bedroll
    P.box(U, 19, 21, 9, 15); r(U[3], 20, 21, 3, 1);
    r(V[1], 21, 21, 2, 12); r(V[2], 21, 21, 1, 12); P.box(V, 24, 29, 4, 5); r(V[0], 24, 31, 4, 1);                      // strap, pouch
    r(B[1], 19, 35, 9, 2); r(B[2], 19, 35, 9, 1); r(V[1], 18, 33, 3, 4); r(V[0], 20, 33, 1, 4);                         // belt, canteen
    // rifle held forward at the hip
    r(WD[1], 22, 27, 6, 3); r(WD[2], 22, 27, 6, 1); r(WD[0], 22, 29, 5, 1);
    r(G[1], 28, 26, 10, 3); r(G[2], 28, 26, 10, 1); r(G[0], 28, 28, 10, 1); r(G[1], 38, 27, 5, 1); r(G[3], 38, 26, 5, 1); r(G[0], 42, 25, 1, 1);
    r(G[0], 31, 29, 2, 4); r(G[2], 31, 29, 1, 3); r(G[0], 29, 29, 1, 2);
    P.limb(U, 22, 23, 25, 28, 3); P.limb(U, 25, 28, 29, 27, 3); r(S[2], 29, 27, 2, 2); r(S[1], 29, 28, 2, 1);                  // near arm to the grip
    r(S[2], 35, 28, 2, 2); r(S[1], 35, 29, 2, 1); P.limb(UD, 27, 24, 34, 29, 2);
    headSide(P, S, 12);
    if (kind === 0) { P.rows(HM[1], 7, [[22, 27], [21, 29], [20, 30], [20, 30], [20, 31]]); r(HM[2], 23, 8, 3, 1); r(HM[2], 22, 9, 3, 1); r(HM[3], 24, 8, 1, 1); r(HM[0], 20, 11, 12, 1); r(HM[0], 21, 9, 2, 2); r(HM[0], 26, 10, 1, 1); r(HM[0], 28, 9, 1, 1); r(U[3], 23, 11, 2, 1); r(U[2], 27, 10, 2, 1); r(V[0], 24, 15, 1, 4); }
    else if (kind === 1) { P.rows(HAT[1], 7, [[22, 28], [21, 29], [21, 29], [21, 29]]); r(HAT[2], 23, 7, 3, 1); r(HAT[0], 21, 10, 9, 1); r(HAT[1], 18, 11, 16, 1); r(HAT[2], 24, 11, 6, 1); r(HAT[0], 18, 12, 4, 1); r(V[0], 24, 15, 1, 5); }
    else { P.rows(BER[1], 7, [[23, 29], [21, 30], [20, 30], [19, 30], [19, 27]]); r(BER[2], 24, 8, 4, 1); r(BER[3], 25, 8, 2, 1); r(BER[0], 19, 10, 3, 2); r(BER[0], 21, 11, 10, 1); r('#f0c84a', 28, 9, 2, 2); r('#0c0c10', 26, 14, 4, 2); r('#5a6a8a', 27, 14, 1, 1); }
    P.dy = 0;
    return P.done(1 + kind);
  }

  function get(key, make) { return cache[key] || (cache[key] = make()); }
  function stamp(c, img, x, y, s, flip, flash) {
    var m = c.getTransform ? c.getTransform() : { a: 1 }, was = c.imageSmoothingEnabled;
    // close up: hard pixel edges, like a console sprite. Far away (smaller than its own pixels): smoothed
    c.imageSmoothingEnabled = Math.abs(m.a) * s < 1.6;
    c.save(); c.translate(x, y); if (flip) c.scale(-1, 1);
    c.drawImage(img, -CX * s, -FY * s, SW * s, SH * s);
    if (flash > 0) { c.globalAlpha = Math.min(0.85, flash * 6); c.drawImage(img.white, -CX * s, -FY * s, SW * s, SH * s); }
    c.restore(); c.imageSmoothingEnabled = was;
  }
  T.front = function (c, pose, fr, skin, kind, x, y, s, flash) {
    if (pose !== 'run') fr = 0; fr &= 3; kind = kind % 3;
    stamp(c, get('f' + pose + fr + skin + kind, function () { return paintFront(pose, fr, skin, kind); }), x, y, s, false, flash);
  };
  T.side = function (c, who, fr, skin, kind, dir, x, y, s, flash) {
    fr &= 3; if (who !== 'host') kind = kind % 3;
    stamp(c, get('s' + who + fr + skin + kind, function () { return paintSide(who, fr, skin, kind); }), x, y, s, dir < 0, flash);
  };
  T.sprite = function (view, a, fr, skin, kind) { return view === 'side' ? paintSide(a, fr, skin, kind) : paintFront(a, fr, skin, kind); };
  T.H = 48;
  window.TROOPS = T;
})();
