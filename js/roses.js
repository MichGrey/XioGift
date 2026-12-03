/* Rosas en coordenadas del mundo: perspectiva, paralaje y profundidad reales. */
(() => {
  'use strict';
  function create(THREE, mobile) {
    const group = new THREE.Group(); group.name = 'GalaxyRoses';
    const geometry = new THREE.PlaneGeometry(1, 1);
    const count = mobile ? 20 : 30;
    let aspect = 1.4, disposed = false, focusOpacity = 1;
    const source = document.createElement('canvas'); source.width = 100; source.height = 140;
    const ctx = source.getContext('2d');
    // Una flor pequeña de respaldo permite mostrar la escena antes de cargar el PNG.
    ctx.strokeStyle = '#66855a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(50, 40); ctx.bezierCurveTo(43, 80, 60, 110, 45, 138); ctx.stroke();
    ctx.fillStyle = '#66855a'; ctx.beginPath(); ctx.moveTo(50, 100); ctx.quadraticCurveTo(78, 100, 76, 80); ctx.quadraticCurveTo(55, 80, 50, 100); ctx.fill();
    for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 6 - ring; i++) {
      const angle = i / (6 - ring) * Math.PI * 2 + ring * .65, radius = 17 - ring * 6;
      ctx.save(); ctx.translate(50 + Math.cos(angle) * radius, 35 + Math.sin(angle) * radius * .7); ctx.rotate(angle);
      const gradient = ctx.createLinearGradient(-16, -15, 16, 18); gradient.addColorStop(0, '#c99ce7'); gradient.addColorStop(.5, '#7b3a9d'); gradient.addColorStop(1, '#35113e'); ctx.fillStyle = gradient;
      ctx.beginPath(); ctx.moveTo(-14, -8); ctx.bezierCurveTo(-24, -29, 23, -26, 20, -3); ctx.bezierCurveTo(18, 14, -4, 20, -14, -8); ctx.fill(); ctx.restore();
    }
    function tinted(color) {
      const sprite = document.createElement('canvas'); sprite.width = source.width; sprite.height = source.height;
      const context = sprite.getContext('2d'); context.drawImage(source, 0, 0);
      const tint = context.createLinearGradient(0, 0, 0, sprite.height);
      tint.addColorStop(0, color); tint.addColorStop(.55, color); tint.addColorStop(.64, color + '00'); tint.addColorStop(1, color + '00');
      context.globalCompositeOperation = 'color'; context.fillStyle = tint; context.fillRect(0, 0, sprite.width, sprite.height);
      context.globalCompositeOperation = 'destination-in'; context.drawImage(source, 0, 0);
      context.globalCompositeOperation = 'source-over'; return sprite;
    }
    const palette = ['#8540b9', '#721b3b'];
    const textures = palette.map(color => new THREE.CanvasTexture(tinted(color)));
    function place(flower, initial) {
      const angle = Math.random() * Math.PI * 2, radius = Math.sqrt(25 + Math.random() * (24 * 24 - 25));
      flower.userData.baseX = Math.cos(angle) * radius; flower.userData.baseZ = Math.sin(angle) * radius;
      flower.position.set(flower.userData.baseX, initial ? -14 + Math.random() * 32 : 18 + Math.random() * 3, flower.userData.baseZ);
    }
    for (let i = 0; i < count; i++) {
      // Tres moradas y dos bordó por cada cinco; la proporción no depende del azar.
      const variant = i % 5 < 3 ? 0 : 1;
      const material = new THREE.MeshBasicMaterial({ map: textures[variant], transparent: true, alphaTest: .08,
        depthTest: true, depthWrite: true, side: THREE.DoubleSide, toneMapped: false });
      const flower = new THREE.Mesh(geometry, material);
      flower.name = variant === 0 ? 'Rosa morada' : 'Rosa bordó';
      const size = .55 + Math.random() * .65;
      flower.userData = { variant, size, speed: .55 + Math.random() * .45, phase: Math.random() * Math.PI * 2, lean: (Math.random() - .5) * .65 };
      flower.scale.set(size, size * aspect, 1); place(flower, true); group.add(flower);
    }
    const image = document.createElement('img'); image.decoding = 'async';
    function onLoad() {
      if (disposed || !image.naturalWidth || !image.naturalHeight) return;
      aspect = image.naturalHeight / image.naturalWidth;
      source.width = 256; source.height = Math.round(256 * aspect);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(image, 0, 0, source.width, source.height);
      textures.forEach((texture, i) => { texture.image = tinted(palette[i]); texture.needsUpdate = true; });
      group.children.forEach(flower => flower.scale.set(flower.userData.size, flower.userData.size * aspect, 1));
      api.onReady?.();
    }
    image.addEventListener('load', onLoad, { once: true }); image.src = 'assets/decor/rose-crimson.png';
    const api = {
      group, onReady: null,
      update(delta, elapsed, camera, focused) {
        if (disposed) return;
        const targetOpacity = focused ? .15 : 1;
        focusOpacity += (targetOpacity - focusOpacity) * (delta > 0 ? 1 - Math.exp(-delta * 4) : 0);
        for (const flower of group.children) {
          const data = flower.userData;
          flower.position.y -= data.speed * delta;
          if (flower.position.y < -15) place(flower, false);
          flower.position.x = data.baseX + Math.sin(elapsed * .25 + data.phase) * .8;
          flower.position.z = data.baseZ + Math.cos(elapsed * .2 + data.phase) * .7;
          flower.quaternion.copy(camera.quaternion);
          flower.rotateZ(data.lean + Math.sin(elapsed * .4 + data.phase) * .25);
          flower.rotateY(Math.sin(elapsed * .3 + data.phase) * .16);
          // Evita que una flor cercana tape toda la cámara durante un acercamiento.
          const distance = camera.position.distanceTo(flower.position);
          flower.material.opacity = Math.min(1, Math.max(0, (distance - 2) / 4)) * focusOpacity;
        }
      },
      dispose() {
        disposed = true; image.removeEventListener('load', onLoad); image.removeAttribute('src');
        geometry.dispose(); textures.forEach(texture => texture.dispose());
        group.children.forEach(flower => flower.material.dispose());
      }
    };
    return api;
  }
  window.GalaxyRoses = { create };
})();
