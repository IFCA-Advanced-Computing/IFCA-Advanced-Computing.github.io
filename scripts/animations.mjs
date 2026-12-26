// Draws the Lottie animations in src/lottie. Run with: npm run animations
//
// Every animation is a 350x350 line drawing that loops seamlessly and can be
// recognised in any frame, as only the details move.
import { writeFileSync } from 'node:fs';

const GREEN = [0x72 / 255, 1, 0x92 / 255, 1];
const LENGTH = 240; // frames, at 30 per second

// --- Values -----------------------------------------------------------------
const fixed = (k) => ({ a: 0, k });

/** Animated value: [frame, value] pairs, eased unless `linear`. */
const animated = (frames, linear = false) => ({
  a: 1,
  k: frames.map(([t, value], index) => {
    const s = [value].flat();
    if (index === frames.length - 1) return { t, s };
    const all = (n) => s.map(() => n);
    return linear
      ? { t, s, o: { x: all(0.33), y: all(0.33) }, i: { x: all(0.67), y: all(0.67) } }
      : { t, s, o: { x: all(0.5), y: all(0) }, i: { x: all(0.5), y: all(1) } };
  }),
});

const property = (value) => (value?.k === undefined ? fixed(value) : value);

// --- Shapes -----------------------------------------------------------------
const group = (shapes, { position = [0, 0], anchor = [0, 0], scale = [100, 100], rotation = 0, opacity = 100 } = {}) => ({
  ty: 'gr',
  it: [
    ...shapes,
    {
      ty: 'tr',
      p: property(position),
      a: property(anchor),
      s: property(scale),
      r: property(rotation),
      o: property(opacity),
      sk: fixed(0),
      sa: fixed(0),
    },
  ],
});

const stroke = (width = 3) => ({ ty: 'st', c: fixed(GREEN), o: fixed(100), w: fixed(width), lc: 2, lj: 2 });
const fill = { ty: 'fl', c: fixed(GREEN), o: fixed(100), r: 1 };
const trim = (start, end) => ({ ty: 'tm', s: property(start), e: property(end), o: fixed(0), m: 1 });

/** Path from a start point and segments: [x, y] or [control 1, control 2, end]. */
const path = (start, segments, closed = false) => {
  const v = [start];
  const i = [[0, 0]];
  const o = [[0, 0]];
  const minus = (a, b) => [a[0] - b[0], a[1] - b[1]];
  for (const segment of segments) {
    const curve = Array.isArray(segment[0]);
    const end = curve ? segment[2] : segment;
    if (curve) o[o.length - 1] = minus(segment[0], v.at(-1));
    v.push(end);
    i.push(curve ? minus(segment[1], end) : [0, 0]);
    o.push([0, 0]);
  }
  return { ty: 'sh', ks: fixed({ v, i, o, c: closed }) };
};

const line = (from, to, options, width) => group([path(from, [to]), stroke(width)], options);
const dot = (position, radius, options = {}) =>
  group([{ ty: 'el', d: 1, p: fixed([0, 0]), s: fixed([radius * 2, radius * 2]) }, fill], { position, ...options });
const box = (x, y, width, height, radius = 4, strokeWidth = 3) =>
  group([{ ty: 'rc', d: 1, p: fixed([x, y]), s: fixed([width, height]), r: fixed(radius) }, stroke(strokeWidth)]);

/** Dot that goes from one point to another, once or more in each loop. */
const traveller = (from, to, starts, duration, radius = 5) => {
  const position = [];
  const opacity = [];
  if (starts[0] > 0) {
    position.push([0, from]);
    opacity.push([0, 0]);
  }
  for (const start of starts) {
    position.push([start, from], [start + duration, to], [start + duration + 1, from]);
    opacity.push([start, 0], [start + 5, 100], [start + duration - 5, 100], [start + duration, 0]);
  }
  position.push([LENGTH, from]);
  opacity.push([LENGTH, 0]);
  return dot(animated(position, true), radius, { opacity: animated(opacity, true) });
};

// --- Drawings ---------------------------------------------------------------
/** Signals that cross a neural network, layer by layer. */
const artificialIntelligence = () => {
  const layers = [
    [75, [105, 175, 245]],
    [175, [70, 140, 210, 280]],
    [275, [140, 210]],
  ].map(([x, ys]) => ys.map((y) => [x, y]));

  const nodes = layers.flatMap((layer, index) =>
    layer.map((position) => {
      const beats = [0, 120].flatMap((start) => {
        const t = start + 8 + index * 40;
        return [[t, [100, 100]], [t + 8, [145, 145]], [t + 24, [100, 100]]];
      });
      return dot(position, 10, { scale: animated([[0, [100, 100]], ...beats, [LENGTH, [100, 100]]]) });
    }),
  );
  const pairs = [0, 1].flatMap((index) =>
    layers[index].flatMap((from) => layers[index + 1].map((to) => [from, to, index])),
  );
  return [
    ...nodes,
    ...pairs.map(([from, to, index]) => traveller(from, to, [16 + index * 40, 136 + index * 40], 32, 4)),
    ...pairs.map(([from, to]) => line(from, to, { opacity: 45 }, 2)),
  ];
};

/** Servers that exchange data with a cloud. */
const cloudComputing = () => {
  const cloud = path(
    [112, 175],
    [
      [240, 175],
      [[262, 175], [280, 160], [280, 139]],
      [[280, 118], [263, 103], [241, 104]],
      [[235, 78], [213, 60], [184, 60]],
      [[156, 60], [135, 76], [127, 101]],
      [[95, 96], [70, 114], [70, 139]],
      [[70, 160], [90, 175], [112, 175]],
    ],
    true,
  );
  const servers = [105, 175, 245];
  return [
    ...servers.flatMap((x, index) => [
      traveller([x, 238], [x, 182], [index * 25, index * 25 + 120], 40),
      traveller([x, 182], [x, 238], [index * 25 + 60], 40),
      line([x, 182], [x, 238], { opacity: 45 }, 2),
      box(x, 262, 50, 40),
      line([x - 12, 262], [x + 2, 262]),
      dot([x + 13, 262], 3),
    ]),
    group([cloud, stroke()]),
  ];
};

/** Data stored in a database, behind a shield. */
const dataPreservation = () => {
  const [left, right] = [65, 185];
  const half = (y, side) => path([left, y], [[[left, y + side * 26], [right, y + side * 26], [right, y]]]);
  const shield = path(
    [245, 145],
    [
      [285, 160],
      [[285, 205], [274, 230], [245, 246]],
      [[216, 230], [205, 205], [205, 160]],
      [245, 145],
    ],
    true,
  );
  return [
    ...[100, 125, 150].map((x, index) => traveller([x, 45], [x, 112], [index * 26, index * 26 + 120], 40)),
    group([
      path([226, 194], [[240, 209], [265, 180]]),
      trim(0, animated([[0, 0], [30, 0], [60, 100], [215, 100], [LENGTH, 0]])),
      stroke(5),
    ]),
    group([shield, stroke()], {
      position: [245, 195],
      anchor: [245, 195],
      scale: animated([[0, [100, 100]], [50, [100, 100]], [64, [110, 110]], [82, [100, 100]], [LENGTH, [100, 100]]]),
    }),
    group([half(112, -1), stroke()]),
    ...[112, 160, 208, 256].map((y) => group([half(y, 1), stroke()])),
    line([left, 112], [left, 256]),
    line([right, 112], [right, 256]),
  ];
};

/** Scattered points that settle on the curve fitted to them. */
const dataScience = () => {
  const curve = [[90, 250], [170, 245], [160, 110], [275, 90]];
  const at = (t) =>
    [0, 1].map(
      (axis) =>
        (1 - t) ** 3 * curve[0][axis] +
        3 * (1 - t) ** 2 * t * curve[1][axis] +
        3 * (1 - t) * t ** 2 * curve[2][axis] +
        t ** 3 * curve[3][axis],
    );
  const noise = [-34, 26, -42, 38, -28, 44, -36, 30, 40];
  return [
    ...noise.map((offset, index) => {
      const [x, y] = at((index + 0.5) / noise.length);
      const away = [x, y + offset];
      const near = [x, y + offset / 5];
      const t = index * 3;
      return dot(animated([[0, away], [20 + t, away], [70 + t, near], [185, near], [225, away], [LENGTH, away]]), 6);
    }),
    group([
      path(curve[0], [curve.slice(1)]),
      trim(
        animated([[0, 0], [185, 0], [225, 100], [LENGTH, 100]]),
        animated([[0, 0], [45, 0], [110, 100], [LENGTH, 100]]),
      ),
      stroke(4),
    ]),
    group([path([65, 65], [[65, 280], [290, 280]]), stroke()]),
    ...[115, 165, 215].map((y) => line([58, y], [65, y])),
    ...[115, 165, 215, 265].map((x) => line([x, 280], [x, 287])),
  ];
};

/** Racks of a supercomputer with their lights and load. */
const hpc = () =>
  [95, 175, 255].flatMap((x, rack) => [
    ...[0, 1, 2, 3, 4].flatMap((unit) => {
      const y = 98 + unit * 38;
      const phase = ((rack * 5 + unit) * 7) % 15;
      const blink = Array.from({ length: 9 }, (_, n) => [n * 30, (n + phase) % 3 === 0 ? 20 : 100]);
      blink[8][1] = blink[0][1];
      const load = Array.from({ length: 7 }, (_, n) => [n * 40, 25 + ((phase * 11 + n * 37) % 75)]);
      load[6][1] = load[0][1];
      return [
        dot([x - 18, y], 3.5, { opacity: animated(blink) }),
        group([path([x - 7, y], [[x + 19, y]]), trim(0, animated(load)), stroke(4)]),
        box(x, y, 52, 24, 3, 2),
      ];
    }),
    box(x, 174, 68, 208, 6),
    line([x - 22, 278], [x - 22, 288]),
    line([x + 22, 278], [x + 22, 288]),
  ]);

/** Padlock that opens. */
const openScience = () => {
  const center = [175, 185];
  const rays = [-150, -110, -70, -30, 10, 170].map((angle) => {
    const point = (radius) =>
      [Math.cos, Math.sin].map((f, axis) => center[axis] + radius * f((angle * Math.PI) / 180));
    return group([
      path(point(118), [point(142)]),
      trim(
        animated([[0, 0], [75, 0], [105, 0], [LENGTH, 0]]),
        animated([[0, 0], [62, 0], [90, 100], [175, 100], [195, 0], [LENGTH, 0]]),
      ),
      stroke(),
    ]);
  });
  return [
    ...rays,
    dot([175, 213], 9),
    line([175, 213], [175, 236], {}, 5),
    box(175, 222, 124, 98, 10),
    group([path([137, 173], [[137, 136], [[137, 84], [213, 84], [213, 136]], [213, 173]]), stroke(5)], {
      position: [137, 173],
      anchor: [137, 173],
      rotation: animated([[0, 0], [35, 0], [65, -32], [185, -32], [215, 0], [LENGTH, 0]]),
    }),
  ];
};

// --- Output -----------------------------------------------------------------
const drawings = {
  'artificial-intelligence': artificialIntelligence,
  'cloud-computing': cloudComputing,
  'data-preservation': dataPreservation,
  'data-science': dataScience,
  hpc,
  'open-science': openScience,
};

const round = (_, value) => (typeof value === 'number' ? Math.round(value * 1000) / 1000 : value);

for (const [name, draw] of Object.entries(drawings)) {
  const layer = {
    ddd: 0,
    ind: 1,
    ty: 4,
    nm: name,
    sr: 1,
    ks: { o: fixed(100), r: fixed(0), p: fixed([0, 0, 0]), a: fixed([0, 0, 0]), s: fixed([100, 100, 100]) },
    ao: 0,
    shapes: draw(),
    ip: 0,
    op: LENGTH,
    st: 0,
    bm: 0,
  };
  const animation = { v: '5.7.0', fr: 30, ip: 0, op: LENGTH, w: 350, h: 350, nm: name, ddd: 0, assets: [], layers: [layer] };
  writeFileSync(new URL(`../src/lottie/${name}.json`, import.meta.url), JSON.stringify(animation, round));
}
