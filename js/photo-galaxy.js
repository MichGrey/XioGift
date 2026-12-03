/* Galaxia de recuerdos independiente, con cielo fotográfico y fotos en el mundo 3D. */
(() => {
  'use strict';
  function create(THREE, mobile, photos) {
    const scene = new THREE.Scene(); scene.name = 'PhotoGalaxy'; scene.background = new THREE.Color(0x080613);
    const camera = new THREE.PerspectiveCamera(58, 1, .1, 1200);
    const group = new THREE.Group(); group.name = 'FloatingPhotos'; scene.add(group);
    let yaw = .1, pitch = .1, distance = 28, elapsed = 0, disposed = false, skyAspect = 16 / 9;
    let focus = null, cameraTween = null, viewportHeight = 900;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const target = new THREE.Vector3(), images = [], textures = new Set(), geometries = new Set(), materials = new Set();
    function source(value) { try { return typeof value === 'string' && ['http:', 'https:', 'file:'].includes(new URL(value, document.baseURI).protocol) ? value : null; } catch { return null; } }
    const entries = (Array.isArray(photos) ? photos : []).filter(photo => photo && source(photo.src));
    function load(src, texture, complete) {
      const image = document.createElement('img'); image.decoding = 'async'; images.push(image);
      if (/^https?:/i.test(src)) image.crossOrigin = 'anonymous';
      image.addEventListener('load', () => { if (disposed) return; texture.image = image; texture.needsUpdate = true; complete?.(image); api.onReady?.(); }, { once: true });
      image.addEventListener('error', () => { if (!disposed) api.onReady?.(); }, { once: true }); image.src = src;
    }
    function placeholder() {
      const canvas = document.createElement('canvas'); canvas.width = 480; canvas.height = 360;
      const ctx = canvas.getContext('2d'); ctx.fillStyle = '#170e2b'; ctx.fillRect(0, 0, 480, 360);
      const glow = ctx.createRadialGradient(240, 160, 0, 240, 160, 280); glow.addColorStop(0, '#58357d'); glow.addColorStop(1, '#170e2b');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, 480, 360); ctx.strokeStyle = '#c49ce466'; ctx.lineWidth = 2; ctx.strokeRect(18, 18, 444, 324);
      ctx.fillStyle = '#d9b7ff'; ctx.textAlign = 'center'; ctx.font = '54px Georgia'; ctx.fillText('✧', 240, 150);
      ctx.fillStyle = '#f1e5ff'; ctx.font = '22px Georgia'; ctx.fillText('Un recuerdo por llegar', 240, 215);
      ctx.fillStyle = '#b8a0cc'; ctx.font = '14px Georgia'; ctx.fillText('Este espacio espera sus fotografías', 240, 253);
      return canvas;
    }
    const skyCanvas = document.createElement('canvas'); skyCanvas.width = 1024; skyCanvas.height = 512;
    const skyContext = skyCanvas.getContext('2d');
    const mist = skyContext.createLinearGradient(0, 0, 1024, 512); mist.addColorStop(0, '#080e27'); mist.addColorStop(.5, '#4c315c'); mist.addColorStop(1, '#0d0b22');
    skyContext.fillStyle = mist; skyContext.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 2400; i++) { skyContext.fillStyle = i % 3 ? '#eadfff99' : '#ffffff'; skyContext.fillRect(Math.random() * 1024, Math.random() * 512, i % 15 ? .7 : 1.6, i % 15 ? .7 : 1.6); }
    const skyTexture = new THREE.CanvasTexture(skyCanvas); textures.add(skyTexture);
    // La referencia no es una panorámica de 360°: una esfera la deformaría en los polos.
    // Este fondo conserva su proporción; las estrellas cercanas aportan el paralaje 3D.
    const skyGeometry = new THREE.PlaneGeometry(1, 1); geometries.add(skyGeometry);
    const skyMaterial = new THREE.MeshBasicMaterial({ map: skyTexture, depthWrite: false, depthTest: false, color: 0xffffff, toneMapped: false, fog: false }); materials.add(skyMaterial);
    const sky = new THREE.Mesh(skyGeometry, skyMaterial); sky.name = 'RoseGardenSky'; sky.renderOrder = -10; sky.frustumCulled = false; sky.position.z = -480; camera.add(sky); scene.add(camera);
    load('assets/decor/rose-garden.png', skyTexture, image => { if (image.naturalWidth && image.naturalHeight) skyAspect = image.naturalWidth / image.naturalHeight; });
    const length = entries.length || 8;
    // Las texturas personales solo se cargan al visitar esta galaxia.
    for (let i = 0; i < length; i++) {
      const texture = new THREE.CanvasTexture(placeholder(i)); textures.add(texture);
      const geometry = new THREE.PlaneGeometry(4.8, 3.6); geometries.add(geometry);
      const material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, toneMapped: false, transparent: true }); materials.add(material);
      const mesh = new THREE.Mesh(geometry, material);
      const angle = i / Math.min(length, 12) * Math.PI * 2 + .35, ring = Math.floor(i / 12), radius = 10 + ring * 6;
      mesh.position.set(Math.sin(angle) * radius, 2 + Math.sin(i * 2.4) * 2.5 + (ring % 2) * 2, Math.cos(angle) * radius);
      mesh.userData = { photoIndex: entries.length ? i : null, baseY: mesh.position.y, phase: i * 1.7 }; group.add(mesh);
      if (entries[i]) load(entries[i].src, texture, image => {
        const ratio = image.naturalWidth / image.naturalHeight;
        if (Number.isFinite(ratio) && ratio > 0) mesh.scale.set(ratio > 4 / 3 ? 1 : ratio / (4 / 3), ratio > 4 / 3 ? (4 / 3) / ratio : 1, 1);
      });
    }
    const ray = new THREE.Raycaster(), pointer = new THREE.Vector2();
    function photoDestination() {
      const mesh = focus.mesh, halfFov = Math.tan(camera.fov * Math.PI / 360);
      const heightFraction = Math.max(.45, Math.min(.72, 1 - 250 / viewportHeight));
      const fit = Math.max(3.6 * mesh.scale.y / (2 * halfFov * heightFraction), 4.8 * mesh.scale.x / (2 * halfFov * camera.aspect * .84)) / focus.zoom;
      const position = mesh.position.clone().addScaledVector(focus.normal, fit);
      const quaternion = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(position, mesh.position, camera.up));
      return { position, quaternion };
    }
    function tweenTo(destination, returning, instant) {
      cameraTween = { elapsed: 0, duration: instant || reduced ? 0 : returning ? 1.2 : 1.7,
        start: camera.position.clone(), startQuaternion: camera.quaternion.clone(), destination, returning, cardQuaternion: focus.mesh.quaternion.clone() };
      api.onFocusChange?.(focus.index, true); api.onReady?.();
    }
    const api = {
      scene, camera, entries, onReady: null, onFocusChange: null,
      get focused() { return focus !== null; }, get animating() { return cameraTween !== null; },
      focusPhoto(index, instant = false) {
        if (cameraTween || !entries[index] || focus?.index === index) return false;
        const mesh = group.children[index];
        const saved = focus?.saved || { position: camera.position.clone(), quaternion: camera.quaternion.clone() };
        focus = { index, mesh, saved, normal: camera.position.clone().sub(mesh.position).normalize(), zoom: 1 };
        tweenTo(photoDestination(), false, instant); return true;
      },
      changePhoto(direction, instant = false) { return focus && !cameraTween ? api.focusPhoto((focus.index + direction + entries.length) % entries.length, instant) : false; },
      leaveFocus(instant = false) { if (!focus || cameraTween?.returning) return false; tweenTo(focus.saved, true, instant); return true; },
      resetFocus() {
        if (focus) { camera.position.copy(focus.saved.position); camera.quaternion.copy(focus.saved.quaternion); }
        focus = null; cameraTween = null; api.onFocusChange?.(null, false);
      },
      update(delta, aspect, height = 900, paused = false) {
        elapsed += paused ? 0 : delta; viewportHeight = height; camera.aspect = aspect; camera.updateProjectionMatrix();
        if (cameraTween) {
          cameraTween.elapsed += delta;
          const progress = cameraTween.duration ? Math.min(1, cameraTween.elapsed / cameraTween.duration) : 1, t = progress * progress * (3 - 2 * progress);
          camera.position.lerpVectors(cameraTween.start, cameraTween.destination.position, t);
          camera.quaternion.slerpQuaternions(cameraTween.startQuaternion, cameraTween.destination.quaternion, t);
          if (!cameraTween.returning) focus.mesh.quaternion.slerpQuaternions(cameraTween.cardQuaternion, cameraTween.destination.quaternion, t);
          if (progress >= 1) {
            if (cameraTween.returning) focus = null;
            cameraTween = null; api.onFocusChange?.(focus?.index ?? null, false);
          }
        } else if (focus) {
          const destination = photoDestination(); camera.position.copy(destination.position); camera.quaternion.copy(destination.quaternion); focus.mesh.quaternion.copy(destination.quaternion);
        } else { camera.position.set(Math.sin(yaw) * Math.cos(pitch) * distance, Math.sin(pitch) * distance, Math.cos(yaw) * Math.cos(pitch) * distance).add(target); camera.lookAt(target); }
        const viewHeight = 2 * 480 * Math.tan(camera.fov * Math.PI / 360), viewWidth = viewHeight * aspect;
        const skyHeight = Math.max(viewHeight, viewWidth / skyAspect) * 1.08, skyWidth = skyHeight * skyAspect;
        sky.scale.set(skyWidth, skyHeight, 1);
        sky.position.x = Math.sin(yaw * .5) * (skyWidth - viewWidth) * .25;
        sky.position.y = Math.sin(pitch) * (skyHeight - viewHeight) * .25;
        group.children.forEach(mesh => {
          const selected = focus?.mesh === mesh;
          if (!selected) { mesh.position.y = mesh.userData.baseY + Math.sin(elapsed * .35 + mesh.userData.phase) * .35; mesh.lookAt(camera.position); mesh.rotateZ(Math.sin(elapsed * .18 + mesh.userData.phase) * .025); }
          const opacity = !focus || selected ? 1 : .08;
          mesh.material.opacity += (opacity - mesh.material.opacity) * (delta ? 1 - Math.exp(-delta * 3) : 1);
          mesh.material.depthWrite = !focus || selected;
        });
      },
      rotate(dx, dy = 0) { if (focus) return; yaw -= dx * .005; pitch = Math.max(-1.15, Math.min(1.15, pitch + dy * .005)); },
      pan(dx, dy, height) {
        if (focus) return;
        const units = 2 * distance * Math.tan(camera.fov * Math.PI / 360) / height;
        target.addScaledVector(new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion), -dx * units);
        target.addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), dy * units);
      },
      zoom(amount) { if (focus) { if (!cameraTween) focus.zoom = Math.max(.7, Math.min(2.2, focus.zoom + amount)); return focus.zoom.toFixed(1) + '×'; } distance = Math.max(6, Math.min(75, distance - amount * 20)); return (28 / distance).toFixed(1) + '×'; },
      pick(x, y, width, height) {
        if (cameraTween) return null;
        pointer.set(x / width * 2 - 1, -y / height * 2 + 1); ray.setFromCamera(pointer, camera);
        return ray.intersectObjects(focus ? [focus.mesh] : group.children)[0]?.object.userData.photoIndex ?? null;
      },
      dispose() {
        disposed = true; images.forEach(image => image.removeAttribute('src'));
        textures.forEach(texture => texture.dispose()); geometries.forEach(geometry => geometry.dispose()); materials.forEach(material => material.dispose());
      }
    };
    return api;
  }
  window.PhotoGalaxy = { create };
})();
