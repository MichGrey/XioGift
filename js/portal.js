/* Un túnel WebGL reutilizable; no navega ni interrumpe el audio. */
(() => {
  'use strict';
  function create(THREE, mobile) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x06020d);
    const camera = new THREE.PerspectiveCamera(72, 1, .1, 260);
    const glowCanvas = document.createElement('canvas'); glowCanvas.width = glowCanvas.height = 32;
    const context = glowCanvas.getContext('2d');
    const glow = context.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, '#ffffffff'); glow.addColorStop(.12, '#ffffffff'); glow.addColorStop(.4, '#d9adff88'); glow.addColorStop(1, '#ffffff00');
    context.fillStyle = glow; context.fillRect(0, 0, 32, 32);
    const map = new THREE.CanvasTexture(glowCanvas);
    const count = mobile ? 1800 : 4200, positions = new Float32Array(count * 3), colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const z = -Math.random() * 210, angle = Math.random() * Math.PI * 2 + z * .14;
      const radius = 3.8 + Math.random() ** 2 * 11;
      positions.set([Math.cos(angle) * radius, Math.sin(angle) * radius, z], i * 3);
      colors.set(i % 5 ? [.5 + Math.random() * .4, .18 + Math.random() * .4, 1] : [1, .65, .85], i * 3);
    }
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3)); geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const tunnel = new THREE.Points(geometry, new THREE.PointsMaterial({ map, size: .27, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(tunnel);
    const ringGeometry = new THREE.TorusGeometry(4, .035, 6, 96), rings = [];
    for (let i = 0; i < 14; i++) {
      const material = new THREE.MeshBasicMaterial({ color: i % 4 ? 0xa665ff : 0xbd658b, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false });
      const ring = new THREE.Mesh(ringGeometry, material); ring.position.z = -i * 14; ring.rotation.z = i * .3; scene.add(ring); rings.push(ring);
    }
    const streakPositions = new Float32Array((mobile ? 100 : 220) * 6);
    for (let i = 0; i < streakPositions.length; i += 6) {
      const angle = Math.random() * Math.PI * 2, radius = 4.5 + Math.random() * 14, z = -Math.random() * 210;
      streakPositions.set([Math.cos(angle) * radius, Math.sin(angle) * radius, z, Math.cos(angle) * radius, Math.sin(angle) * radius, z - 2 - Math.random() * 7], i);
    }
    const streakGeometry = new THREE.BufferGeometry(); streakGeometry.setAttribute('position', new THREE.BufferAttribute(streakPositions, 3));
    const streaks = new THREE.LineSegments(streakGeometry, new THREE.LineBasicMaterial({ color: 0xc7a4ff, transparent: true, opacity: .45, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(streaks);
    return {
      scene, camera,
      update(progress, aspect) {
        camera.aspect = aspect; camera.fov = 72 + Math.sin(progress * Math.PI) * 18; camera.updateProjectionMatrix();
        camera.position.set(0, 0, 9 - progress ** 1.45 * 150); camera.rotation.set(0, 0, Math.sin(progress * Math.PI) * .16);
        tunnel.rotation.z = progress * 1.8; streaks.rotation.z = progress * .9;
        rings.forEach((ring, i) => { ring.rotation.z = progress * 2 + i * .3; ring.scale.setScalar(1 + Math.sin(progress * 8 + i) * .035); });
      },
      dispose() { geometry.dispose(); ringGeometry.dispose(); streakGeometry.dispose(); map.dispose(); tunnel.material.dispose(); streaks.material.dispose(); rings.forEach(ring => ring.material.dispose()); }
    };
  }
  window.GalaxyPortal = { create };
})();
