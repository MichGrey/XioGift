/* Galaxia de recuerdos con fotos en el mundo 3D, sobre el fondo del canvas. */
(() => {
  'use strict';
  function create(THREE, mobile, photos) {
    const scene = new THREE.Scene(); scene.name = 'PhotoGalaxy';
    const camera = new THREE.PerspectiveCamera(58, 1, .1, 1200);
    const group = new THREE.Group(); group.name = 'FloatingPhotos'; scene.add(group);
    let yaw = .1, pitch = .1, distance = 28, elapsed = 0, disposed = false;
    let focus = null, cameraTween = null, viewportHeight = 900;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const target = new THREE.Vector3(), images = [], textures = new Set(), geometries = new Set(), materials = new Set();
    function source(value) { try { return typeof value === 'string' && ['http:', 'https:', 'file:'].includes(new URL(value, document.baseURI).protocol) ? value : null; } catch { return null; } }
    const entries = (Array.isArray(photos) ? photos : []).filter(photo => photo && source(photo.src));
    // Al abrir un archivo local, WebGL puede rechazar las imágenes aunque HTML pueda mostrarlas.
    const localLayer = document.baseURI.startsWith('file:') && entries.length ? document.getElementById('local-photo-layer') : null;
    function load(src, complete) {
      const image = document.createElement('img'); image.decoding = 'async'; images.push(image);
      if (!localLayer && /^https?:/i.test(src)) image.crossOrigin = 'anonymous';
      image.addEventListener('load', () => { if (disposed) return; complete(image); api.onReady?.(); }, { once: true });
      image.addEventListener('error', () => { if (!disposed) api.onReady?.(); }, { once: true });
      image.src = src;
      return image;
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
    const length = entries.length || 8;
    const planeWidth = 4.8, planeHeight = 3.6;
    // Las texturas personales solo se cargan al visitar esta galaxia.
    for (let i = 0; i < length; i++) {
      const texture = localLayer ? null : new THREE.CanvasTexture(placeholder());
      if (texture) textures.add(texture);
      const geometry = new THREE.PlaneGeometry(planeWidth, planeHeight); geometries.add(geometry);
      const material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, toneMapped: false, transparent: true, visible: !localLayer }); materials.add(material);
      const mesh = new THREE.Mesh(geometry, material);
      const angle = i / Math.min(length, 12) * Math.PI * 2 + .35, ring = Math.floor(i / 12), radius = 10 + ring * 6;
      mesh.position.set(Math.sin(angle) * radius, 2 + Math.sin(i * 2.4) * 2.5 + (ring % 2) * 2, Math.cos(angle) * radius);
      mesh.userData = { photoIndex: entries.length ? i : null, baseY: mesh.position.y, phase: i * 1.7 }; group.add(mesh);
      if (!entries[i]) continue;
      const image = load(entries[i].src, image => {
        if (texture) { texture.image = image; texture.needsUpdate = true; }
        const ratio = image.naturalWidth / image.naturalHeight;
        if (Number.isFinite(ratio) && ratio > 0) mesh.scale.set(ratio > 4 / 3 ? 1 : ratio / (4 / 3), ratio > 4 / 3 ? (4 / 3) / ratio : 1, 1);
      });
      if (localLayer) {
        image.alt = entries[i].descripcion || entries[i].titulo || '';
        image.hidden = true;
        localLayer.append(image);
      }
    }
    // Convierte los píxeles de cada imagen al plano de Three.js y de ahí a la pantalla.
    const photoToWorld = new THREE.Matrix4().makeScale(planeWidth / 480, -planeHeight / 360, 1);
    photoToWorld.setPosition(-planeWidth / 2, planeHeight / 2, 0);
    const toScreen = new THREE.Matrix4(), transform = new THREE.Matrix4(), center = new THREE.Vector3();
    function projectLocalPhotos(aspect, height) {
      scene.updateMatrixWorld();
      camera.updateMatrixWorld();
      const halfWidth = aspect * height / 2, halfHeight = height / 2;
      toScreen.set(halfWidth, 0, 0, halfWidth, 0, -halfHeight, 0, halfHeight, 0, 0, 1, 0, 0, 0, 0, 1)
        .multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);
      group.children.forEach((mesh, i) => {
        const image = images[i];
        const depth = -center.setFromMatrixPosition(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse).z;
        image.hidden = depth <= camera.near;
        if (image.hidden) return;
        transform.multiplyMatrices(toScreen, mesh.matrixWorld).multiply(photoToWorld);
        image.style.transform = `matrix3d(${transform.elements.map(value => value / depth).join(',')})`;
        image.style.zIndex = String(Math.round((camera.far - depth) * 1000));
        image.style.opacity = String(mesh.material.opacity);
      });
    }
    const ray = new THREE.Raycaster(), pointer = new THREE.Vector2();
    function photoDestination() {
      const mesh = focus.mesh, halfFov = Math.tan(camera.fov * Math.PI / 360);
      const heightFraction = Math.max(.45, Math.min(.72, 1 - 250 / viewportHeight));
      const fit = Math.max(planeHeight * mesh.scale.y / (2 * halfFov * heightFraction), planeWidth * mesh.scale.x / (2 * halfFov * camera.aspect * .84)) / focus.zoom;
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
        group.children.forEach(mesh => {
          const selected = focus?.mesh === mesh;
          if (!selected) { mesh.position.y = mesh.userData.baseY + Math.sin(elapsed * .35 + mesh.userData.phase) * .35; mesh.lookAt(camera.position); mesh.rotateZ(Math.sin(elapsed * .18 + mesh.userData.phase) * .025); }
          const opacity = !focus || selected ? 1 : .08;
          mesh.material.opacity += (opacity - mesh.material.opacity) * (delta ? 1 - Math.exp(-delta * 3) : 1);
          mesh.material.depthWrite = !focus || selected;
        });
        if (localLayer) projectLocalPhotos(aspect, height);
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
        localLayer?.replaceChildren();
        textures.forEach(texture => texture.dispose()); geometries.forEach(geometry => geometry.dispose()); materials.forEach(material => material.dispose());
      }
    };
    return api;
  }
  window.PhotoGalaxy = { create };
})();
