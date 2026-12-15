/* Figuras de partículas de la galaxia. */
(() => {
  'use strict';
  function ellipsoid(cx, cy, cz, rx, ry, rz, tilt = 0) {
    const angle = Math.random() * Math.PI * 2, vertical = Math.random() * 2 - 1;
    const radius = .96 + Math.random() * .06, horizontal = Math.sqrt(1 - vertical * vertical);
    const x = Math.cos(angle) * horizontal * rx * radius, y = vertical * ry * radius;
    return { position: [cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + y * Math.cos(tilt) + x * Math.sin(tilt), cz + Math.sin(angle) * horizontal * rz * radius],
      light: .78 + .22 * Math.max(0, vertical * .45 + Math.sin(angle) * horizontal * .75) };
  }
  const side = () => Math.random() < .5 ? -1 : 1;
  function sampleParts(count, parts) {
    const positions = new Float32Array(count * 3), colors = new Float32Array(count * 3);
    let total = 0;
    const limits = parts.map(([weight]) => (total += weight));
    let part = 0;
    for (let i = 0; i < count; i++) {
      const selection = (i + .5) / count * total;
      while (selection >= limits[part]) part++;
      const [, color, sample] = parts[part];
      const point = sample();
      positions.set(point.position, i * 3);
      colors.set(color.map(channel => channel * point.light), i * 3);
    }
    return { positions, colors };
  }

  function catEar(inner) {
    const s = side(), height = Math.sqrt(Math.random()), across = Math.random();
    const front = inner || Math.random() < .66;
    const tipX = inner ? 1.15 : 1.26, tipY = inner ? 2.9 : 3.23;
    const baseX = (inner ? .82 : .55) + across * (inner ? .49 : .98);
    const baseY = (inner ? 2.22 : 2.03) + across * .13;
    return {
      position: [s * (tipX + (baseX - tipX) * height), tipY + (baseY - tipY) * height,
        (inner ? .57 : front ? .49 : -.24) * height + .14 * (1 - height)],
      light: front ? .98 : .83
    };
  }

  function whiteCat(count) {
    const white = [.98, .99, 1], paws = [1, .99, .98], pink = [1, .56, .69];
    const charcoal = [.16, .19, .27], blue = [.32, .72, .94], whisker = [.72, .76, .89];
    return sampleParts(count, [
      [26, white, () => ellipsoid(0, 1.24, .08, 1.49, 1.18, 1.02)],
      [19, white, () => ellipsoid(0, -.73, -.19, .94, 1.39, .83)],
      [10, white, () => catEar(false)],
      [4, pink, () => catEar(true)],
      [10, white, () => ellipsoid(side() * .87, -1.43, -.1, .65, .66, .71)],
      [9, paws, () => ellipsoid(side() * .43, -1.79, .69, .39, .33, .49)],
      [7, white, () => {
        const t = Math.random(), turn = t * Math.PI * .87, angle = Math.random() * Math.PI * 2;
        const radius = .21 * (1 - t * .75), tangentX = Math.cos(turn) * 4.4, tangentY = 2.77 - Math.cos(t * Math.PI) * 1.28;
        const offset = Math.cos(angle) * radius / Math.hypot(tangentX, tangentY);
        return { position: [.86 + Math.sin(turn) * 1.62 - tangentY * offset,
          -1.49 + t * 2.77 - Math.sin(t * Math.PI) * .41 + tangentX * offset,
          -.36 + Math.sin(angle) * radius], light: .91 + .09 * Math.sin(angle) ** 2 };
      }],
      [4, paws, () => ellipsoid(side() * .24, .96, 1.04, .33, .21, .18)],
      [3, charcoal, () => ellipsoid(side() * .55, 1.48, 1.02, .22, .26, .12)],
      [2.5, blue, () => ellipsoid(side() * .55, 1.48, 1.12, .145, .18, .053)],
      [1.5, charcoal, () => ellipsoid(side() * .55, 1.48, 1.17, .047, .141, .021)],
      [1, paws, () => ellipsoid(side() * .55 - .047, 1.56, 1.19, .038, .041, .013)],
      [1.5, pink, () => ellipsoid(0, 1.08, 1.2, .15, .088, .052)],
      [2.5, whisker, () => {
        const s = side(), t = Math.random(), row = Math.floor(Math.random() * 3) - 1;
        return { position: [s * (.49 + t * 1.3), .94 + row * (.11 + t * .16) + .07 * t,
          1.13 - t * .25], light: .98 };
      }]
    ]);
  }

  function rabbit(count) {
    const fur = [1, .86, .66], cream = [1, .96, .85], pink = [.94, .52, .61];
    const dark = [.28, .15, .24];
    return sampleParts(count, [
      [23, fur, () => ellipsoid(0, 1.04, .18, 1.19, .96, .85)],
      [19, fur, () => ellipsoid(0, -.63, -.19, .93, 1.17, .8)],
      [18, fur, () => { const s = side(); return ellipsoid(s * .58, 2.43, .07, .31, 1.13, .31, -s * .17); }],
      [7, pink, () => { const s = side(); return ellipsoid(s * .61, 2.5, .34, .17, .84, .08, -s * .17); }],
      [7, cream, () => ellipsoid(0, -.55, .52, .59, .74, .24)],
      [10, fur, () => ellipsoid(side() * .65, -1.66, .39, .46, .29, .64)],
      [6, cream, () => ellipsoid(side() * .52, -.68, .65, .24, .47, .27)],
      [5, cream, () => ellipsoid(1.04, -1.2, -.63, .4, .39, .42)],
      [4, cream, () => ellipsoid(side() * .24, .74, .93, .29, .21, .19)],
      [3, dark, () => ellipsoid(side() * .49, 1.18, .94, .139, .182, .074)],
      [1.5, cream, () => ellipsoid(side() * .49 - .035, 1.24, 1, .038, .045, .014)],
      [1.5, pink, () => ellipsoid(0, .88, 1.09, .12, .077, .046)],
      [1, cream, () => ellipsoid(side() * .048, .58, 1.09, .044, .087, .028)]
    ]);
  }

  function axolotl(count) {
    const pink = [1, .58, .76], pale = [1, .77, .86], gill = [.89, .24, .53];
    const dark = [.24, .12, .28], shine = [1, .96, .96];
    return sampleParts(count, [
      [29, pink, () => ellipsoid(0, .9, .34, 1.57, .98, .91)],
      [18, pink, () => ellipsoid(0, -.62, -.12, .99, 1.15, .86)],
      [10, pale, () => ellipsoid(0, -.65, .57, .67, .81, .29)],
      [17, gill, () => {
        const s = side(), branch = Math.floor(Math.random() * 3), t = Math.random();
        const fluff = (Math.random() - .5) * Math.sin(Math.PI * t) * .49;
        return { position: [s * (1.14 + t * (1.53 - branch * .24) + fluff * .36),
          .44 + branch * .49 + t * (.16 + branch * .41) + fluff, .23 + t * .3 + fluff * .37],
        light: .82 + .18 * t };
      }],
      [9, pink, () => ellipsoid(side() * .99, -.7, .22, .39, .61, .38, side() * .18)],
      [7, pale, () => ellipsoid(side() * .68, -1.48, .43, .43, .25, .39)],
      [8, pink, () => {
        const t = Math.random(), fin = (Math.random() * 2 - 1) * Math.sin(t * Math.PI);
        return { position: [.59 + t * 1.99, -1.41 + t * t * 1.19 + fin * .4, -.51 - t * .5 + fin * .26], light: .9 + t * .1 };
      }],
      [3, dark, () => ellipsoid(side() * .58, 1.02, 1.2, .14, .18, .075)],
      [1.5, shine, () => ellipsoid(side() * .58 - .037, 1.08, 1.27, .044, .044, .019)],
      [3, gill, () => ellipsoid(side() * .82, .77, 1.09, .19, .09, .047)],
      [1.5, dark, () => {
        const t = Math.random() * 2 - 1;
        return { position: [t * .22, .69 + t * t * .1, 1.25], light: 1 };
      }]
    ]);
  }

  function teddy(count) {
    const brown = [.72, .36, .15], tan = [.86, .58, .32], dark = [.075, .04, .022];
    return sampleParts(count, [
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
    ]);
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
  function heart(count) {
    const positions = new Float32Array(count * 3), colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const t = Math.random() * Math.PI * 2, radius = .85 + Math.random() * .3;
      const x = (16 * Math.sin(t) ** 3 * .45 + (Math.random() - .5) * .36) * radius;
      const y = ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * .45 + (Math.random() - .5) * .36) * radius;
      positions.set([x, y, (Math.random() - .5) * .8], i * 3);
      colors.set([.58 + Math.random() * .17, .2 + Math.random() * .12, .85 + Math.random() * .15], i * 3);
    }
    return { positions, colors };
  }

  function create(count) {
    const figures = [
      { name: 'Corazón', make: heart, size: .12 },
      { name: 'Rosa', make: rose, size: .12, solid: true },
      { name: 'Gato blanco', make: whiteCat, size: .15, solid: true, facesViewer: true },
      { name: 'Oso de peluche', make: teddy, size: .15, solid: true },
      { name: 'Conejo', make: rabbit, size: .16, solid: true, facesViewer: true },
      { name: 'Ajolote rosa', make: axolotl, size: .16, solid: true, facesViewer: true }
    ];
    const generated = figures.map(figure => figure.make(count));
    return {
      positions: generated.map(figure => figure.positions),
      colors: generated.map(figure => figure.colors),
      names: figures.map(figure => figure.name),
      appearance: figures.map(({ size, solid, facesViewer }) => ({ size, solid, facesViewer }))
    };
  }
  window.GalaxyShapes = { create, rabbit };
})();
