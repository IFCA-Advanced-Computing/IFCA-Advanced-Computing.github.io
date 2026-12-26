/**
 * Drawings made of moving points in 3D. Each scene works in a box that goes from -1 to 1
 * on every axis, with y pointing up, and is a function of the time in seconds.
 */

export interface Pen {
  dot(x: number, y: number, z: number, size?: number, alpha?: number, white?: boolean): void;
  line(from: Point, to: Point, alpha?: number, width?: number): void;
}

type Point = readonly [x: number, y: number, z: number];

export interface Scene {
  /** Turning speed in radians per second. When `sway` is set, it swings by that angle instead. */
  spin: number;
  sway?: number;
  /** How far the scene is seen from above, in radians. */
  tilt: number;
  draw(pen: Pen, time: number): void;
}

const { PI, sin, cos, exp, floor, hypot, max, min, sqrt } = Math;

/** Always the same numbers, so that a drawing looks the same on every visit. */
function randomizer(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

const list = <T>(length: number, make: (index: number) => T) => Array.from({ length }, (_, i) => make(i));
const mix = (a: number, b: number, amount: number) => a + (b - a) * amount;
const smooth = (from: number, to: number, value: number) => {
  const t = min(1, max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Evenly spread directions on a sphere. */
const sphere = (count: number) =>
  list(count, (i): Point => {
    const y = 1 - (2 * (i + 0.5)) / count;
    const r = sqrt(1 - y * y);
    const angle = i * PI * (3 - sqrt(5));
    return [r * cos(angle), y, r * sin(angle)];
  });

/** Training a model: paths go down the loss landscape until they reach a minimum. */
function artificialIntelligence(): Scene {
  const height = (x: number, z: number) =>
    0.3 * (x * x + z * z) -
    0.62 * exp(-7 * ((x - 0.2) ** 2 + (z + 0.1) ** 2)) +
    0.34 * exp(-14 * ((x + 0.35) ** 2 + (z - 0.3) ** 2)) +
    0.3 * exp(-14 * ((x - 0.45) ** 2 + (z - 0.55) ** 2)) +
    0.07 * sin(6 * x + 1) * cos(5 * z) -
    0.1;

  const side = 38;
  const ground = list(side * side, (i): Point => {
    const x = ((i % side) / (side - 1)) * 2 - 1;
    const z = (floor(i / side) / (side - 1)) * 2 - 1;
    return [x, height(x, z), z];
  }).filter(([x, , z]) => hypot(x, z) < 1);

  const steps = 90;
  const paths = [0.4, 1.5, 2.5, 3.6, 4.6, 5.6].map((angle) => {
    let x = 0.92 * cos(angle);
    let z = 0.92 * sin(angle);
    return list(steps, (): Point => {
      const point: Point = [x, height(x, z) + 0.025, z];
      const e = 0.001;
      const dx = (height(x + e, z) - height(x - e, z)) / (2 * e);
      const dz = (height(x, z + e) - height(x, z - e)) / (2 * e);
      const pace = 0.022 / max(0.6, hypot(dx, dz));
      x -= dx * pace;
      z -= dz * pace;
      return point;
    });
  });

  return {
    spin: 0.12,
    tilt: 0.68,
    draw(pen, time) {
      for (const [x, y, z] of ground) pen.dot(x, y, z, 1.1, 0.4 + 0.6 * smooth(0.35, -0.55, y));
      paths.forEach((path, index) => {
        const phase = ((time + index * 1.7) % 9) / 9;
        const head = min(steps - 1, phase * 1.3 * steps);
        const fade = 1 - smooth(0.85, 1, phase);
        for (let i = 1; i <= head; i++) {
          pen.line(path[i - 1], path[i], fade * (0.25 + 0.75 * exp((i - head) / 25)), 1.6);
        }
        const [x, y, z] = path[floor(head)];
        pen.dot(x, y, z, 3, fade, true);
      });
    },
  };
}

/** A cloud and the machines connected to it, with data going both ways. */
function cloudComputing(): Scene {
  const random = randomizer(7);
  const puffs = [
    [0, 0.3, 0, 0.44],
    [-0.42, 0.12, 0.06, 0.33],
    [0.44, 0.14, -0.04, 0.35],
    [-0.74, 0, 0, 0.2],
    [0.78, 0, 0, 0.21],
    [0.08, 0.1, 0.3, 0.3],
    [-0.05, 0.1, -0.3, 0.3],
  ];
  const base = -0.12;
  const cloud = puffs.flatMap(([cx, cy, cz, r], index) =>
    sphere(floor(1500 * r * r))
      .map(([x, y, z]): Point => [cx + x * r, max(base, cy + y * r), cz + z * r])
      .filter(([x, y, z]) =>
        puffs.every(([px, py, pz, pr], other) => other === index || hypot(x - px, y - py, z - pz) > pr * 0.97),
      ),
  );
  const floorLevel = -0.62;
  const machines = list(15, (i) => ({
    x: ((i % 5) - 2) * 0.32,
    z: (floor(i / 5) - 1) * 0.32,
    up: random() < 0.5,
    speed: 0.22 + 0.16 * random(),
    offset: random(),
  }));
  const plate = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [x * 0.08, z * 0.08]);

  return {
    spin: 0.5,
    sway: 0.6,
    tilt: 0.3,
    draw(pen, time) {
      for (const [x, y, z] of cloud) {
        const wave = 0.5 + 0.5 * sin(time * 1.1 + x * 4 + z * 3);
        const swell = 1 + 0.018 * sin(time * 0.9 + x * 3);
        pen.dot(x * swell, 0.12 + y * swell, z * swell, 1 + 0.6 * wave, 0.45 + 0.55 * wave);
      }
      for (const { x, z, up, speed, offset } of machines) {
        const phase = (time * speed + offset) % 1;
        const y = mix(floorLevel, base + 0.1, up ? phase : 1 - phase);
        plate.forEach(([dx, dz], index) => {
          const [nextX, nextZ] = plate[(index + 1) % 4];
          pen.line([x + dx, floorLevel, z + dz], [x + nextX, floorLevel, z + nextZ], 0.8, 1.2);
        });
        pen.line([x, floorLevel, z], [x, base + 0.1, z], 0.28);
        pen.dot(x, y, z, 2.4, smooth(0, 0.1, phase) * (1 - smooth(0.9, 1, phase)), true);
      }
    },
  };
}

/** A block of data: bits get lost, and a sweep checks them and puts them back. */
function dataPreservation(): Scene {
  const random = randomizer(21);
  const side = 9;
  const size = 0.62;
  const period = 7;
  const bits = list(side ** 3, (i) => {
    const at = (n: number) => ((n / (side - 1)) * 2 - 1) * size;
    return {
      x: at(i % side),
      y: at(floor(i / side) % side),
      z: at(floor(i / side ** 2)),
      loss: random(),
      drift: [random() - 0.5, random() - 0.5, random() - 0.5],
    };
  });
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [x * size * 1.12, z * size * 1.12]);

  return {
    spin: 0.16,
    tilt: 0.42,
    draw(pen, time) {
      const phase = (time % period) / period;
      const sweep = mix(-1, 1, smooth(0.5, 0.95, phase)) * size * 1.15;
      const visible = smooth(0.47, 0.52, phase) * (1 - smooth(0.94, 0.99, phase));
      for (const { x, y, z, loss, drift } of bits) {
        const restored = phase > 0.5 && y < sweep;
        const lost = loss < 0.42 && !restored ? smooth(loss, loss + 0.12, phase * 1.15) : 0;
        const glow = visible * exp(-(((y - sweep) / 0.09) ** 2));
        const away = lost * 0.5;
        pen.dot(
          x + drift[0] * away,
          y + drift[1] * away,
          z + drift[2] * away,
          1.3 + 1.5 * glow,
          mix(0.8, 0.12, lost) + 0.4 * glow,
          glow > 0.4,
        );
      }
      corners.forEach(([x, z], index) => {
        const [nextX, nextZ] = corners[(index + 1) % 4];
        pen.line([x, sweep, z], [nextX, sweep, nextZ], visible, 1.4);
      });
    },
  };
}

/** Scattered data that turns out to have a structure. */
function dataScience(): Scene {
  const random = randomizer(4);
  const normal = () => sqrt(-2 * Math.log(1 - random())) * cos(2 * PI * random());
  const centres: Point[] = [
    [-0.55, 0.3, 0.1],
    [0.5, 0.42, -0.25],
    [0.25, -0.5, 0.35],
    [-0.35, -0.42, -0.45],
  ];
  const period = 10;
  const points = sphere(720).map((direction, i) => {
    const group = i % centres.length;
    const r = 0.95 * Math.cbrt(random());
    return {
      group,
      start: direction.map((value) => value * r),
      end: centres[group].map((value) => value + normal() * 0.105),
      delay: random() * 0.12,
      linked: i < centres.length * 16,
    };
  });

  return {
    spin: 0.2,
    tilt: 0.3,
    draw(pen, time) {
      const phase = (time % period) / period;
      for (const { group, start, end, delay, linked } of points) {
        const order = smooth(0.12 + delay, 0.4 + delay, phase) * (1 - smooth(0.86, 1, phase));
        const at = (axis: number) =>
          mix(start[axis] + 0.03 * sin(time + start[(axis + 1) % 3] * 9), end[axis], order);
        const point: Point = [at(0), at(1), at(2)];
        const links = smooth(0.85, 1, order);
        if (linked && links) pen.line(centres[group], point, 0.4 * links);
        pen.dot(...point, mix(1.3, 1.5, order), mix(0.6, 0.85, order), group === 1 && order > 0.5);
      }
    },
  };
}

/** Thousands of cores working at the same time. */
function hpc(): Scene {
  const side = 13;
  const cores = list(side * side, (i) => {
    const x = ((i % side) / (side - 1)) * 2 - 1;
    const z = (floor(i / side) / (side - 1)) * 2 - 1;
    return { x: x * 0.72, z: z * 0.72, r: hypot(x, z), odd: (i * 7919) % 11 };
  });

  return {
    spin: 0.1,
    tilt: 0.6,
    draw(pen, time) {
      for (const { x, z, r, odd } of cores) {
        const wave = 0.5 + 0.5 * sin(r * 4.2 - time * 1.7);
        const own = 0.5 + 0.5 * sin(time * (0.8 + odd * 0.12) + odd);
        const load = wave * wave * 0.75 + own * 0.25;
        const bottom = -0.45;
        const top = bottom + 0.06 + load * 0.85;
        pen.line([x, bottom, z], [x, top, z], 0.12 + 0.5 * load, 2.2);
        pen.dot(x, bottom, z, 0.8, 0.35);
        pen.dot(x, top, z, 1.4 + 1.6 * load, 0.45 + 0.55 * load, load > 0.8);
      }
    },
  };
}

/** Knowledge that spreads: a dandelion lets its seeds go. */
function openScience(): Scene {
  const random = randomizer(12);
  const period = 14;
  const radius = 0.5;
  const centre = 0.12;
  const seeds = sphere(150).map((direction) => ({
    direction,
    /** The wind blows to the right, so those seeds go first. */
    leaves: 0.12 + 0.34 * (0.5 - direction[0] / 2) + 0.14 * random(),
    free: random() < 0.6,
    lift: 0.1 + 0.4 * random(),
    side: random() - 0.5,
  }));
  const rays = sphere(9);
  const stem = list(24, (i): Point => {
    const t = i / 23;
    return [-0.1 * sin(t * PI), mix(-1, centre, t), 0];
  });

  return {
    spin: 0.25,
    sway: 0.3,
    tilt: 0.08,
    draw(pen, time) {
      const phase = (time % period) / period;
      const breeze = 0.03 * sin(time * 0.8);
      for (let i = 1; i < stem.length; i++) pen.line(stem[i - 1], stem[i], 0.6, 1.6);
      for (const [x, y, z] of rays) pen.dot(x * 0.05, centre + y * 0.05, z * 0.05, 2.2, 0.8);

      for (const { direction, leaves, free, lift, side } of seeds) {
        const [dx, dy, dz] = direction;
        const flight = free ? max(0, phase - leaves) / 0.4 : 0;
        const grown = free ? smooth(0, 0.1, phase) : 1;
        const attached = flight === 0;
        const r = radius * mix(0.6, 1, grown);
        const x = dx * r + breeze * (1 + dy) + 0.8 * flight ** 1.3;
        const y = centre + dy * r + lift * flight + 0.04 * sin(flight * 12 + dx * 5) * min(1, flight * 4);
        const z = dz * r + side * flight;
        // Seeds vanish before they reach the edge of the drawing.
        const alpha = grown * (1 - smooth(0.55, 1, flight)) * (attached ? 1 : 1 - smooth(0.65, 0.85, max(x, y)));
        if (!alpha) continue;
        const root: Point = attached
          ? [dx * 0.06, centre + dy * 0.06, dz * 0.06]
          : [x - dx * 0.16, y - dy * 0.16, z - dz * 0.16];
        pen.line(root, [x, y, z], alpha * (attached ? 0.22 : 0.6));
        for (const [rx, ry, rz] of rays) {
          pen.dot(x + (rx + dx) * 0.05, y + (ry + dy) * 0.05, z + (rz + dz) * 0.05, 0.8, alpha * 0.75);
        }
        pen.dot(...(attached ? ([x, y, z] as const) : root), 1.3, alpha, !attached);
      }
    },
  };
}

export const scenes = {
  'artificial-intelligence': artificialIntelligence,
  'cloud-computing': cloudComputing,
  'data-preservation': dataPreservation,
  'data-science': dataScience,
  hpc,
  'open-science': openScience,
};

export type SceneName = keyof typeof scenes;
