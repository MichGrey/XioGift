/* Figuras de partículas: corazón, rosa, fresa y oso de peluche. */
(() => {
  'use strict';
  function ellipsoid(cx, cy, cz, rx, ry, rz, tilt = 0) {
    const angle = Math.random() * Math.PI * 2, vertical = Math.random() * 2 - 1;
    const radius = .96 + Math.random() * .06, horizontal = Math.sqrt(1 - vertical * vertical);
    const x = Math.cos(angle) * horizontal * rx * radius, y = vertical * ry * radius;
    return { position: [cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + y * Math.cos(tilt) + x * Math.sin(tilt), cz + Math.sin(angle) * horizontal * rz * radius],
      light: .78 + .22 * Math.max(0, vertical * .45 + Math.sin(angle) * horizontal * .75) };
  }
  function teddy(count) {
    const positions = new Float32Array(count * 3), colors = new Float32Array(count * 3);
    const brown = [.72, .36, .15], tan = [.86, .58, .32], dark = [.075, .04, .022];
    const side = () => Math.random() < .5 ? -1 : 1;
    const parts = [
      [27, brown, () => ellipsoid(0, 1.65, 0, 1.17, 1.12, .88)],
      [24, brown, () => ellipsoid(0, -.45, 0, 1.02, 1.38, .78)],
      [10, brown, () => ellipsoid(side() * 1.05, 2.53, 0, .48, .49, .39)],
      [10, brown, () => { const s = side(); return ellipsoid(s * 1.14, -.25, 0, .46, .88, .46, s * .32); }],
      [12, brown, () => ellipsoid(side() * .74, -1.55, .57, .67, .52, .7)],
      [6, tan, () => ellipsoid(0, 1.35, .88, .57, .42, .32)],
      [3, tan, () => ellipsoid(side() * 1.05, 2.54, .34, .28, .3, .065)],
      [3, tan, () => ellipsoid(side() * .74, -1.56, 1.22, .37, .32, .085)],
      [2, dark, () => ellipsoid(side() * .43, 1.95, .84, .105, .13, .08)],
      [1.5, dark, () => ellipsoid(0, 1.48, 1.19, .17, .12, .075)],
      [.75, dark, () => {
        const t = Math.random(), s = side();
        return { position: [s * t * .23, 1.3 - Math.sin(t * Math.PI) * .1, 1.2], light: 1 };
      }],
      [.75, [.3, .13, .055], () => {
        const y = -1.25 + Math.floor(Math.random() * 8) * .17 + Math.random() * .075;
        return { position: [(Math.random() - .5) * .035, y, .78 * Math.sqrt(1 - ((y + .45) / 1.38) ** 2) + .025], light: 1 };
      }]
    ];
    for (let i = 0; i < count; i++) {
      const selection = (i + .5) / count * 100; let cumulative = 0;
      for (const [weight, color, sample] of parts) {
        cumulative += weight;
        if (selection < cumulative) {
          const point = sample(); positions.set(point.position, i * 3);
          colors.set(color.map(channel => channel * point.light), i * 3); break;
        }
      }
    }
    return { positions, colors };
  }
  function rose(count) {
    const positions = new Float32Array(count * 3), colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const part = (i + .5) / count, angle = Math.random() * Math.PI * 2;
      let x, y, z, color;
      if (part < .78) {
        // Pétalos cóncavos superpuestos, con borde enrollado y giro en espiral.
        const pick = Math.random(), ring = pick < .34 ? 0 : pick < .62 ? 1 : pick < .82 ? 2 : pick < .94 ? 3 : 4;
        const petals = [7, 6, 5, 4, 3][ring], petal = Math.floor(Math.random() * petals);
        const t = Math.sqrt(Math.random()), u = (Math.random() * 2 - 1);
        const radius = [2.25, 1.8, 1.33, .91, .55][ring] * (.22 + .78 * t);
        const a = petal / petals * Math.PI * 2 + ring * .7 + t * .38 + u * Math.PI / petals * Math.sin(Math.PI * t * .7) ** .45 * 1.25;
        x = Math.cos(a) * radius; y = 1.15 + Math.sin(a) * radius;
        z = .15 + ring * .23 + (1 - t) * .9 + Math.sin(t * Math.PI) * .2 - Math.max(0, (t - .8) / .2) ** 2 * .22 - Math.abs(u) ** 3 * .16;
        const edge = t ** 8, fold = Math.abs(u) ** 6;
        const light = .3 + t * .5 + .12 * (Math.sin(a) * .5 + .5);
        color = [Math.min(1, .93 * light + edge * .15), .035 + edge * .13 + fold * .05, .11 + edge * .15 + fold * .07];
      } else if (part < .86) {
        const t = Math.random(), a = t * Math.PI * 5, radius = .06 + t * .4;
        x = Math.cos(a) * radius; y = 1.15 + Math.sin(a) * radius; z = 1.42 - t * .22 + (Math.random() - .5) * .06;
        color = [.63 + t * .2, .055, .14];
      } else if (part < .92) {
        const t = Math.random(); y = -3.45 + t * 4.15;
        x = Math.sin(t * 3) * .14 + Math.cos(angle) * .075; z = -.15 + Math.sin(angle) * .075;
        color = [.12, .38 + Math.random() * .17, .17];
      } else if (part < .98) {
        const s = Math.random() < .5 ? -1 : 1, t = Math.random(), w = (Math.random() * 2 - 1) * Math.sin(t * Math.PI) * .42;
        x = s * t * 1.4; y = (s > 0 ? -1.6 : -2.4) + t * .75 + w; z = -.15 + Math.sin(t * Math.PI) * .2 + w * .3;
        color = [.13, .35 + Math.random() * .22, .19];
      } else {
        const t = Math.random(), a = Math.floor(Math.random() * 5) / 5 * Math.PI * 2;
        x = Math.cos(a) * t * 1.1; y = .4 + Math.sin(a) * t * .45; z = -.16 - t * .2;
        color = [.13, .4, .18];
      }
      positions.set([x, y, z], i * 3); colors.set(color, i * 3);
    }
    return { positions, colors };
  }
  function create(count) {
    const shapes = [], colors = [];
    for (let shape = 0; shape < 4; shape++) {
      if (shape === 1 || shape === 3) {
        const result = shape === 1 ? rose(count) : teddy(count); shapes.push(result.positions); colors.push(result.colors); continue;
      }
      const p = new Float32Array(count * 3), c = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        let x, y, z, r, g, b;
        const t = Math.random() * Math.PI * 2;
        if (shape === 0) {
          const radius = .85 + Math.random() * .3;
          x = (16 * Math.sin(t) ** 3 * .45 + (Math.random() - .5) * .36) * radius;
          y = ((13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t)) * .45 + (Math.random() - .5) * .36) * radius;
          z = (Math.random() - .5) * .8; r = .58 + Math.random() * .17; g = .2 + Math.random() * .12; b = .85 + Math.random() * .15;
        } else {
          if (i < count * .12) {
            const angle = Math.floor(Math.random() * 6) / 6 * Math.PI * 2 + (Math.random() - .5) * .4;
            const u = Math.random(), radius = (.15 + Math.random() * .25) * u, w = (Math.random() - .5) * .12 * (1 - u * .5);
            x = Math.cos(angle) * radius - Math.sin(angle) * w; z = Math.sin(angle) * radius + Math.cos(angle) * w;
            y = 1.02 + Math.random() * .08 - u * .04; r = .1; g = .6; b = .15;
          } else {
            const h = .08 + Math.random() * .84, u = h + .08, radius = Math.sin(u * Math.PI) ** .55 * (1 - u * .45);
            const seed = i >= count * .95, rr = seed ? radius * 1.06 : Math.sqrt(Math.random()) * radius;
            x = rr * Math.cos(t); z = rr * Math.sin(t); y = 1 - h; r = seed ? 1 : .9; g = seed ? .8 : .05; b = seed ? .4 : .1;
          }
          x *= 3; y = y * 3 + .3; z *= 3;
        }
        p.set([x, y, z], i * 3); c.set([r, g, b], i * 3);
      }
      shapes.push(p); colors.push(c);
    }
    return { positions: shapes, colors, names: ['Corazón', 'Rosa', 'Fresa', 'Oso de peluche'] };
  }
  window.GalaxyShapes = { create };
})();
