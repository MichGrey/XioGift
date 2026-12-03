/* Formas de partículas de la escena original, separadas del renderizado. */
(() => {
  'use strict';
  function snoopy(count) {
    const positions = new Float32Array(count * 3), colors = new Float32Array(count * 3);
    const white = [.97, .96, .98], black = [.1, .085, .14];
    function ellipsoid(cx, cy, cz, rx, ry, rz, tilt = 0) {
      const angle = Math.random() * Math.PI * 2, vertical = Math.random() * 2 - 1;
      const radius = .92 + Math.random() * .08, horizontal = Math.sqrt(1 - vertical * vertical);
      const x = Math.cos(angle) * horizontal * rx * radius, y = vertical * ry * radius;
      return [cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + y * Math.cos(tilt) + x * Math.sin(tilt), cz + Math.sin(angle) * horizontal * rz * radius];
    }
    const side = () => Math.random() < .5 ? -1 : 1;
    // Silueta sentada: hocico largo, cabeza redondeada, orejas caídas y patas.
    const parts = [
      [26, white, () => ellipsoid(0, 2.75, 0, 1.25, 1.05, .84)],
      [22, white, () => ellipsoid(-1.25, 2.55, 0, 1.45, .72, .78)],
      [17, white, () => ellipsoid(.38, .2, 0, .77, 1.35, .67, -.08)],
      [12, black, () => ellipsoid(.69, 2.05, side() * .76, .34, .88, .17, -.2)],
      [4, black, () => ellipsoid(-2.72, 2.65, 0, .27, .23, .36, -.15)],
      [2, black, () => ellipsoid(-.56, 3.07, side() * .8, .07, .14, .05, -.2)],
      [2, black, () => {
        const t = Math.random(); return [-2.32 + t * 1.5, 2.19 - Math.sin(t * Math.PI) * .075 + (Math.random() - .5) * .025, side() * (.52 + Math.sin(t * Math.PI) * .2)];
      }],
      [1, black, () => { const t = Math.random(); return [-.78 + t * .38, 3.34 + Math.sin(t * Math.PI) * .065, side() * .72]; }],
      [5, white, () => ellipsoid(-.22, -.05, side() * .53, .24, .87, .25, -.15)],
      [5, white, () => ellipsoid(-.38, -1.15, side() * .48, .8, .28, .32)],
      [2, white, () => {
        const t = Math.random(), angle = Math.random() * Math.PI * 2;
        return [1 + t * .9, -.65 + Math.sin(t * Math.PI / 2) * .55 + Math.cos(angle) * .07, Math.sin(angle) * .09];
      }],
      [2, [.7, .055, .16], () => {
        const angle = Math.random() * Math.PI * 2; return [.18 + Math.cos(angle) * .61, 1.26 + (Math.random() - .5) * .12, Math.sin(angle) * .57];
      }]
    ];
    for (let i = 0; i < count; i++) {
      const selection = (i + .5) / count * 100; let cumulative = 0;
      for (const [weight, color, sample] of parts) {
        cumulative += weight;
        if (selection < cumulative) { positions.set(sample(), i * 3); colors.set(color, i * 3); break; }
      }
    }
    return { positions, colors };
  }
  function create(count) {
    const shapes = [], colors = [];
    for (let shape = 0; shape < 4; shape++) {
      if (shape === 3) { const dog = snoopy(count); shapes.push(dog.positions); colors.push(dog.colors); continue; }
      const p = new Float32Array(count * 3), c = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        let x = 0, y = 0, z = 0, r = 1, g = .1, b = .2;
        const t = Math.random() * Math.PI * 2;
        if (shape === 0) {
          const radius = .85 + Math.random() * .3;
          x = (16 * Math.sin(t) ** 3 * .45 + (Math.random() - .5) * .36) * radius;
          y = ((13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t)) * .45 + (Math.random() - .5) * .36) * radius;
          z = (Math.random() - .5) * .8;
          r = .58 + Math.random() * .17; g = .2 + Math.random() * .12; b = .85 + Math.random() * .15;
        } else if (shape === 1) {
          if (i < count * .06) {
            const radius = Math.random() * .4;
            x = radius * Math.cos(t); y = (.5 + Math.random() * 1.2) * .3 + .3; z = radius * Math.sin(t);
            r = 1; g = .8; b = .08;
          } else {
            const petal = Math.floor(Math.random() * 6), u = Math.random();
            const angle = petal / 6 * Math.PI * 2 + (Math.random() - .5) * .7 * (1 - u * .5);
            x = u * 2.8 * Math.cos(angle); z = u * 2.8 * Math.sin(angle);
            y = (Math.sin(u * Math.PI * .7) * .7 - u * u * .6) * .4 + .3;
            r = .95; g = .9; b = .85;
          }
        } else if (shape === 2) {
          if (i < count * .12) {
            const angle = Math.floor(Math.random() * 6) / 6 * Math.PI * 2 + (Math.random() - .5) * .4;
            const u = Math.random(), radius = (.15 + Math.random() * .25) * u, w = (Math.random() - .5) * .12 * (1 - u * .5);
            x = Math.cos(angle) * radius - Math.sin(angle) * w; z = Math.sin(angle) * radius + Math.cos(angle) * w;
            y = 1.02 + Math.random() * .08 - u * .04; r = .1; g = .6; b = .15;
          } else {
            const h = .08 + Math.random() * .84, u = (h + .08);
            const radius = Math.sin(u * Math.PI) ** .55 * (1 - u * .45);
            const seed = i >= count * .95, rr = seed ? radius * 1.06 : Math.sqrt(Math.random()) * radius;
            x = rr * Math.cos(t); z = rr * Math.sin(t); y = 1 - h;
            r = seed ? 1 : .9; g = seed ? .8 : .05; b = seed ? .4 : .1;
          }
          x *= 3; y = y * 3 + .3; z *= 3;
        }
        p.set([x, y, z], i * 3); c.set([r, g, b], i * 3);
      }
      shapes.push(p); colors.push(c);
    }
    return { positions: shapes, colors, names: ['Corazón', 'Lirio', 'Fresa', 'Snoopy'] };
  }
  window.GalaxyShapes = { create };
})();
