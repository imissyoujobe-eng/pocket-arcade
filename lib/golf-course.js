// The golf course of Fairway Nine: nine holes and the shape of the land they lie on.
// Distances and heights are course yards. Every hole starts at 0,0 and plays towards larger y; x is left and right.
// The shapes here are both what is drawn (golf-land.js) and what the ball meets, so they can never disagree.
//
const GolfCourse = (() => {
// par, line: middle of the fairway from tee to green (y always grows), width: fairway, green: [x, y, half width, half depth],
// sand: [x, y, radius], trees: extra [x, y] on top of the ones beside the hole,
// water: { line, r, deep } a thick line; `deep` cuts a gorge for it.
// The shape of the land: rise: [y, height] along the hole, sides: how much higher (or lower) the ground is
// off to the [left, right], hills: [x, y, radius, height] single humps, or hollows if negative.
// tower: lifts the camera on the tee, to see down into a gorge.
// For water: wall: how wide the cliff down to it is, steady: its edge does not wander, path: a strip of dry land across it.
// look: which colors and trees it is drawn with, far: how tall the mountains around it are (1 is full size), few: at most this many trees.
const ring = (x, y, r) => Array.from({ length: 25 }, (_, i) => [x + Math.sin(i / 12 * Math.PI) * r, y - Math.cos(i / 12 * Math.PI) * r]);
// The number in front sets how the land rolls, where the trees stand and how the edges wander.
const COURSE = {
  0: { name: 'Big Country', par: 4, line: [[0, 0], [-30, 140], [-26, 290], [34, 410], [40, 545]], width: 50, green: [40, 545, 18, 15], sand: [[-46, 322, 11], [18, 338, 9], [12, 532, 9], [66, 556, 8], [44, 520, 6]],
    water: [{ line: [[36, 130], [48, 190], [44, 250], [82, 316], [112, 384]], r: 27 }], rise: [[0, 78], [16, 74], [130, 16], [300, 3], [420, 12], [545, 34]], sides: [48, 6], hills: [[-84, 210, 40, 16], [104, 476, 40, 18], [-4, 440, 26, 6]], tower: 4 },
  1: { name: 'Island Green', par: 3, look: 'palms', far: 0.1, line: [[0, 0], [0, 70], [0, 141]], width: 26, green: [0, 141, 14, 13], sand: [[-13, 129, 3.4]], trees: [[-58, 58], [60, 62], [-96, 120], [98, 126], [52, 226], [-40, 236]],
    water: [{ line: ring(0, 141, 56), r: 36, deep: 3, steady: true, path: { line: [[-12, 151], [-80, 202]], r: 2.8 } }], rise: [[0, 15], [12, 14], [48, 5], [141, 5]], sides: [10, 16], hills: [[108, 150, 38, 11], [-108, 120, 38, 9], [20, 262, 50, 14]], tower: 3 },
  2: { name: 'The Old Quarry', par: 5, look: 'quarry', far: 0.14, line: [[0, 0], [44, 130], [56, 260], [18, 390], [-62, 480]], width: 42, green: [-62, 480, 14, 13], sand: [[84, 286, 10], [66, 330, 8], [-38, 484, 8], [-66, 502, 6]],
    water: [{ line: [[-46, 90], [-34, 180], [-28, 270], [-62, 366], [-130, 410]], r: 36, deep: 30, wall: 15 }], rise: [[0, 44], [16, 42], [130, 20], [280, 24], [400, 18], [480, 10]], sides: [4, 26], hills: [[-90, 520, 40, 16]], tower: 4 },
  3: { name: 'Snakebite', par: 4, look: 'palms', far: 0.12, line: [[0, 0], [-14, 120], [-4, 240], [44, 340], [104, 428]], width: 38, green: [104, 428, 15, 14], sand: [[-34, 246, 10], [-14, 286, 8], [80, 432, 8], [122, 412, 7], [112, 452, 6]],
    water: [{ line: [[54, 96], [58, 180], [76, 256], [122, 326]], r: 25 }], rise: [[0, 24], [110, 7], [290, 6], [360, 12], [428, 24]], sides: [32, 2], hills: [[-70, 190, 36, 12], [150, 460, 44, 14]], tower: 2 },
  4: { name: 'Big Dunes', par: 3, look: 'dunes', far: 0.2, few: 26, line: [[0, 0], [8, 100], [0, 198]], width: 34, green: [0, 198, 20, 15], sand: [[-34, 198, 10], [31, 206, 10], [12, 173, 8], [-66, 216, 14], [38, 240, 16], [-4, 246, 10]],
    water: [{ line: [[-160, 112], [-60, 94], [16, 104], [84, 84], [160, 98]], r: 30 }], rise: [[0, 42], [16, 40], [66, 5], [140, 4], [198, 12]], sides: [20, 24], hills: [[-50, 238, 32, 30], [50, 246, 36, 38], [0, 276, 44, 34], [-86, 168, 32, 24], [90, 172, 34, 28]], tower: 5 },
  5: { name: 'Around the Lake', par: 5, look: 'palms', far: 0.1, line: [[0, 0], [56, 124], [78, 258], [38, 392], [-72, 486]], width: 44, green: [-72, 486, 17, 14], sand: [[108, 270, 10], [98, 312, 9], [58, 246, 7], [-46, 498, 9], [-40, 476, 7]],
    water: [{ line: [[-62, 84], [-40, 180], [-22, 270], [-54, 356], [-114, 420]], r: 48 }], rise: [[0, 26], [14, 25], [110, 6], [300, 5], [486, 11]], sides: [4, 18], hills: [[-100, 530, 40, 14], [120, 180, 36, 12]], tower: 5 },
  8: { name: 'Shortcut', par: 4, line: [[0, 0], [16, 120], [10, 240], [-38, 320], [-96, 388]], width: 36, green: [-96, 388, 13, 13], sand: [[38, 250, 10], [-14, 350, 8], [-74, 402, 6]],
    water: [{ line: [[-120, 210], [-74, 240], [-62, 296], [-92, 340]], r: 17, deep: 4 }], rise: [[0, 26], [170, 6], [250, 10], [388, 5]], sides: [-10, 38], hills: [[8, 160, 26, 7]] },
  14: { name: 'Rollercoaster', par: 4, line: [[0, 0], [26, 130], [-10, 270], [20, 370], [66, 470]], width: 40, green: [66, 470, 15, 13], sand: [[-38, 280, 9], [14, 262, 8], [42, 462, 8], [88, 480, 7]],
    rise: [[0, 22], [80, -4], [170, 18], [250, 2], [335, 26], [400, 4], [470, 28]], sides: [30, 24] },
  17: { name: 'Mountain Home', par: 4, line: [[0, 0], [24, 140], [-8, 300], [16, 410], [-34, 530]], width: 44, green: [-34, 530, 18, 15], sand: [[24, 312, 10], [-38, 296, 9], [-8, 522, 8]], water: [{ line: [[-84, 380], [-52, 430], [-66, 490], [-78, 560]], r: 17 }],
    rise: [[0, 84], [70, 66], [230, 14], [340, 3], [530, 10]], sides: [32, 44], tower: 4 },
};
const ORDER = [0, 1, 2, 3, 4, 5, 14, 8, 17];
// Fairways and streams are given as a few points and drawn through them as a flowing curve.
function flowing(points, steps = 6) {
  const out = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const [a, b, c, d] = [points[i - 2] || points[i - 1], points[i - 1], points[i], points[i + 1] || points[i]];
    for (let k = 1; k < steps; k++) {
      const t = k / steps;
      out.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)));
    }
    out.push(points[i]);
  }
  return out;
}
const HOLES = {};
for (const n of ORDER) { const H = COURSE[n]; HOLES[n] = { ...H, line: flowing(H.line), water: H.water?.map(w => {
  const line = flowing(w.line), xs = line.map(p => p[0]), ys = line.map(p => p[1]), m = w.r * 1.3;
  return { ...w, line, box: [Math.min(...xs) - m, Math.max(...xs) + m, Math.min(...ys) - m, Math.max(...ys) + m] }; // box: nowhere outside it is wet
}) }; }
const LIMIT = 80; // this far from the middle of the hole is out of bounds

const TREE = { r: 4.5, h: 18 };
const hyp = Math.hypot;
const dist = (a, b) => hyp(a[0] - b[0], a[1] - b[1]);
function toSegment(x, y, [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay;
  const u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  const px = x - ax - u * dx, py = y - ay - u * dy;
  return Math.sqrt(px * px + py * py);
}
function toLine(x, y, line) {
  let d = Infinity;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i];
    // Skip stretches that are certainly further away than the best so far.
    if (y - Math.max(a[1], b[1]) > d || Math.min(a[1], b[1]) - y > d || x - Math.max(a[0], b[0]) > d || Math.min(a[0], b[0]) - x > d) continue;
    d = Math.min(d, toSegment(x, y, a, b));
  }
  return d;
}

// ---- the lie of the land ----
const smooth = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
const hash = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
// Smooth random bumps, -1 to 1.
function bumps(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
// Reads [position, value] points as one smooth curve.
function curve(points, t) {
  if (t <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) if (t < points[i][0]) {
    const [a, p] = points[i - 1], [b, q] = points[i];
    return p + (q - p) * smooth((t - a) / (b - a));
  }
  return points[points.length - 1][1];
}
function middle(line, y) {
  for (let i = 1; i < line.length; i++) if (y <= line[i][1] || i === line.length - 1) {
    const [a, b] = [line[i - 1], line[i]], u = Math.max(0, Math.min(1, (y - a[1]) / (b[1] - a[1])));
    return a[0] + (b[0] - a[0]) * u;
  }
}

// Crested mountains, 0 to about 1: sharp ridges with smaller ridges running off them.
function peaks(x, y) {
  let sum = 0, size = 0.62, keep = 1, f = 1 / 640;
  for (let k = 0; k < 5; k++) {
    let v = 1 - Math.abs(bumps(x * f, y * f)); v *= v * keep;
    sum += v * size; keep = Math.min(1, v * 1.7); size *= 0.48; f *= 2.1;
    [x, y] = [x * 0.8 - y * 0.6 + 37, x * 0.6 + y * 0.8];
  }
  return sum;
}

function rolling(n, x, y) {
  const H = HOLES[n], s = x - middle(H.line, y), side = H.sides[s < 0 ? 0 : 1], off = Math.abs(s);
  const along = (1 - smooth((y - H.green[1] - 25) / 150)) * (1 - smooth((-y - 25) / 90)); // the valley walls end with the hole
  let z = curve(H.rise, y) + side * along * smooth((off - H.width * 0.28) / 72);
  z += bumps(x / 46 + n * 17, y / 46) * 1.6 + bumps(x / 19, y / 19 + n * 31) * 0.45;
  for (const [hx, hy, r, h] of H.hills || []) z += h * Math.exp(-((x - hx) ** 2 + (y - hy) ** 2) / (r * r));
  // Past the edge of the hole the ground climbs through foothills into sharp mountains.
  const q = Math.max(off - 100, y - H.green[1] - 90, -50 - y, 0);
  if (q > 0) {
    z += smooth(q / 160) * (9 + 11 * bumps(x / 110 + n * 7, y / 110));
    if (q > 60) z += smooth((q - 60) / 1900) * (60 + 760 * peaks(x + n * 911, y)) * (H.far ?? 1);
  }
  return z;
}
const levels = new Map();
function waterLevel(n, i) {
  const k = n * 10 + i;
  if (!levels.has(k)) {
    const w = HOLES[n].water[i], near = w.line.reduce((a, b) => Math.abs(b[0]) < Math.abs(a[0]) ? b : a);
    levels.set(k, rolling(n, ...near) - (w.deep || 1.5));
  }
  return levels.get(k);
}
// ---- outlines ----
// Yards to the edge of each shape, negative inside. Nothing on a real course is a perfect circle, so every edge wanders.
const lobes = (a, seed) => Math.sin(a * 2 + seed) * 0.5 + Math.sin(a * 3 + seed * 1.7) * 0.35 + Math.sin(a * 5 + seed * 2.3) * 0.15; // -1 to 1
function sandEdge(n, i, x, y) {
  const [sx, sy, r] = HOLES[n].sand[i], dx = x - sx, dy = y - sy;
  return hyp(dx, dy) - r * (1 + 0.24 * lobes(Math.atan2(dy, dx), n * 9 + i * 4));
}
function waterEdge(n, i, x, y) {
  const w = HOLES[n].water[i];
  const d = toLine(x, y, w.line) - w.r * (1 + (w.steady ? 0.02 : 0.22) * bumps(x / 24 + n * 3, y / 24 + i * 7));
  return w.path ? Math.max(d, w.path.r - toLine(x, y, w.path.line)) : d;
}
function greenEdge(n, x, y) {
  const [gx, gy, rx, ry] = HOLES[n].green, dx = (x - gx) / rx, dy = (y - gy) / ry;
  return (hyp(dx, dy) - 1 - 0.1 * lobes(Math.atan2(dy, dx), n + 2)) * Math.min(rx, ry);
}
function fairwayEdge(n, x, y) {
  const H = HOLES[n], side = x < middle(H.line, y) ? 3 : 9;
  return toLine(x, y, fairway(n)) - H.width / 2 * (1 + 0.24 * bumps(y / 40 + n * 11, side));
}

// The height of the ground anywhere, worked out from the shapes above.
function rawHeight(n, x, y) {
  const H = HOLES[n], [gx, gy, rx, ry] = H.green;
  let z = rolling(n, x, y);
  const wet = (H.water || []).map((w, i) => [waterEdge(n, i, x, y), waterLevel(n, i), w.wall || 9 + (w.deep || 0) * 0.95, w.path]);
  for (const [d, level, bank] of wet) z += (level - z) * (1 - smooth(d / bank));
  const top = curve(H.rise, gy);
  // The green sits on a shelf that leans a little, so putts break.
  const lean = hash(n, 9) * 6.283, tilt = 0.006 + hash(n, 10) * 0.012;
  z += (top + ((x - gx) * Math.cos(lean) + (y - gy) * Math.sin(lean)) * tilt - z) * (1 - smooth((hyp((x - gx) / (rx + 5), (y - gy) / (ry + 5)) - 1) * 1.1));
  z += (curve(H.rise, 0) - z) * (1 - smooth((hyp(x, y) - 7) / 9));
  H.sand.forEach(([sx, sy, r], i) => {
    if (Math.abs(x - sx) > r + 16 || Math.abs(y - sy) > r + 16) return;
    const d = sandEdge(n, i, x, y);
    z += 0.9 * Math.exp(-(((d - 1.2) / 2.2) ** 2)) - 1.7 * smooth(-d / r + 0.1);
  });
  for (const [d, level, , path] of wet) if (d < 0) z = level; else if (path && toLine(x, y, path.line) < path.r) z = Math.max(z, level + 1);
  return z;
}
// The same heights on a grid, which is what the ball meets and what is drawn.
const STEP = 2.5, lands = new Map();
function land(n) {
  if (lands.has(n)) return lands.get(n);
  const H = HOLES[n], xs = H.line.map(p => p[0]), x0 = Math.min(...xs) - 130, y0 = -60;
  const w = Math.ceil((Math.max(...xs) + 130 - x0) / STEP) + 1, h = Math.ceil((H.green[1] + 130 - y0) / STEP) + 1, z = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) z[j * w + i] = rawHeight(n, x0 + i * STEP, y0 + j * STEP);
  const L = { x0, y0, step: STEP, w, h, z };
  lands.set(n, L);
  return L;
}
function heightAt(n, x, y) {
  const L = land(n), u = Math.max(0, Math.min(L.w - 1.001, (x - L.x0) / STEP)), v = Math.max(0, Math.min(L.h - 1.001, (y - L.y0) / STEP));
  const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * L.w + i, z = L.z;
  // The same two triangles that are drawn, so the ball sits exactly on the grass.
  return a + b < 1 ? z[k] + (z[k + 1] - z[k]) * a + (z[k + L.w] - z[k]) * b
    : z[k + L.w + 1] + (z[k + L.w] - z[k + L.w + 1]) * (1 - a) + (z[k + 1] - z[k + L.w + 1]) * (1 - b);
}
// The same trees for everybody, worked out from the hole number.
const forests = new Map();
function treesOf(n) {
  if (forests.has(n)) return forests.get(n);
  const H = HOLES[n], out = [...(H.trees || [])];
  let s = n * 7919 + 13;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const xs = H.line.map(p => p[0]), x0 = Math.min(...xs) - LIMIT - 20, wide = Math.max(...xs) + LIMIT + 20 - x0, end = H.green[1] + 45;
  for (let i = 0; i < 5200 && out.length < (H.few ?? 230); i++) {
    const x = x0 + rnd() * wide, y = -10 + rnd() * (end + 10), luck = rnd();
    const d = toLine(x, y, H.line);
    if (d < H.width / 2 + 17 || d > LIMIT + 18) continue;
    if (d < H.width / 2 + 27 && luck < 0.55) continue;
    if (bumps(x / 34 + n * 13, y / 34) < -0.25 + luck * 0.3) continue; // they stand in groves, with clearings between
    if (H.water?.some((w, k) => waterEdge(n, k, x, y) < 6 + (w.deep || 0) * 0.6) || H.sand.some(b => hyp(x - b[0], y - b[1]) < b[2] * 1.24 + 6)) continue;
    if (dist([x, y], H.green) < 34 || out.some(t => dist(t, [x, y]) < 6.5)) continue;
    out.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
  }
  forests.set(n, out);
  return out;
}

// The mown part: it starts a way past the tee, and on a par 3 only just before the green.
const mown = new Map();
function fairway(n) {
  if (!mown.has(n)) {
    const { par, line, green, width } = HOLES[n], y = par === 3 ? green[1] - 24 : 60 + width / 2;
    mown.set(n, [[middle(line, y), y], ...line.filter(p => p[1] > y + 1)]);
  }
  return mown.get(n);
}

function groundAt(n, x, y) {
  const H = HOLES[n];
  if (H.water?.some((w, i) => x > w.box[0] && x < w.box[1] && y > w.box[2] && y < w.box[3] && waterEdge(n, i, x, y) < 0)) return 'water';
  if (H.sand.some((q, i) => Math.abs(x - q[0]) < q[2] * 1.3 && Math.abs(y - q[1]) < q[2] * 1.3 && sandEdge(n, i, x, y) < 0)) return 'sand';
  const e = greenEdge(n, x, y);
  if (e < 0) return 'green';
  if (e < 4) return 'fringe';
  if (hyp(x, y) < 6) return 'tee';
  if (fairwayEdge(n, x, y) < 0) return 'fairway';
  if (toLine(x, y, H.line) > LIMIT) return 'out';
  return treesOf(n).some(t => Math.abs(x - t[0]) < TREE.r && hyp(x - t[0], y - t[1]) < TREE.r) ? 'trees' : 'rough';
}
return { HOLES, ORDER, LIMIT, TREE, toLine, sandEdge, waterEdge, greenEdge, fairwayEdge, rawHeight, land, heightAt, treesOf, groundAt };
})();
