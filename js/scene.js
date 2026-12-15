/* Galaxia 3D: tarjetas en órbita, aros y figuras de partículas. */
(() => {
  'use strict';
  const canvas = document.getElementById('universe');
  const $ = id => document.getElementById(id), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' }); }
  catch (error) { console.error('No se pudo crear la galaxia:', error); $('scene-error').hidden = false; return; }
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x090411);
  const camera = new THREE.PerspectiveCamera(50, 1, .1, 1000);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.ReinhardToneMapping; renderer.toneMappingExposure = 1.2;
  const mobile = window.innerWidth < 701, count = mobile ? 2800 : 6000;
  const shapes = window.GalaxyShapes.create(count);
  const positions = new Float32Array(shapes.positions[0]), colors = new Float32Array(shapes.colors[0]);
  const fromPositions = new Float32Array(positions), fromColors = new Float32Array(colors);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3).setUsage(THREE.DynamicDrawUsage));
  // Las formas cambian de tamaño: evita descartar la nube por su límite inicial.
  const pointCanvas = document.createElement('canvas'); pointCanvas.width = pointCanvas.height = 32;
  const pointContext = pointCanvas.getContext('2d');
  const pointGlow = pointContext.createRadialGradient(16, 16, 0, 16, 16, 16);
  pointGlow.addColorStop(0, '#ffffffff'); pointGlow.addColorStop(.5, '#ffffffee'); pointGlow.addColorStop(1, '#ffffff00');
  pointContext.fillStyle = pointGlow; pointContext.fillRect(0, 0, 32, 32);
  const pointTexture = new THREE.CanvasTexture(pointCanvas);
  const figure = new THREE.Points(geometry, new THREE.PointsMaterial({ size: .12, map: pointTexture, alphaTest: .08, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthTest: true, depthWrite: true }));
  figure.name = 'MorphFigure'; figure.frustumCulled = false; figure.position.y = .3; figure.rotation.y = 1.2; scene.add(figure);
  const starCount = mobile ? 3500 : 10000, starP = new Float32Array(starCount * 3), starC = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const radius = 30 + Math.sqrt(Math.random()) * 500, theta = Math.random() * Math.PI * 2, phi = Math.acos(2 * Math.random() - 1);
    starP.set([radius * Math.sin(phi) * Math.cos(theta), radius * Math.cos(phi) * .4, radius * Math.sin(phi) * Math.sin(theta)], i * 3);
    const violet = Math.random() < .8;
    starC.set(violet ? [.48 + Math.random() * .3, .2 + Math.random() * .2, .75 + Math.random() * .25] : [.6 + Math.random() * .2, .08 + Math.random() * .1, .23 + Math.random() * .15], i * 3);
  }
  const starGeometry = new THREE.BufferGeometry(); starGeometry.setAttribute('position', new THREE.BufferAttribute(starP, 3)); starGeometry.setAttribute('color', new THREE.BufferAttribute(starC, 3));
  const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ size: .4, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(stars);
  const rings = new THREE.Group(); rings.position.y = .2;
  [5, 5.5, 6].forEach((radius, index) => {
    const points = [];
    for (let i = 0; i <= 100; i++) { const a = i / 100 * Math.PI * 2; points.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a * 3) * .3 + .2, Math.sin(a) * radius)); }
    rings.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: [0xa855f7, 0x8a244b, 0xc084fc][index], transparent: true, opacity: .4 + index * .05 })));
  }); scene.add(rings);
  const cardSpecs = [
    ['gustos', 'Tus gustos', '✧', '#ffc196'],
    ['historia', 'Tu familia', '♡', '#c4a0f4'],
    ['detalles', 'Disculpas', '❀', '#ffa9c8'],
    ['palabras', 'Lo que significas', '✎', '#bbacff'],
    ['fotos', 'Recuerdos', '▧', '#d3a5ff'],
    ['videos', 'Audio', '♬', '#9cddff'],
    ['poemas', 'Feliz Navidad', '✦', '#ffdda6'],
    ['motivos', 'Razones para amarte', '♡', '#ff6a6a'],
    ['canciones', 'Nuestras canciones', '♫', '#ffc581'],
    ['viaje', 'En cualquier universo', '✧', '#a5e4ff'],
    ['coca', 'Una Coca', '○', '#ff837b']
  ];
  function cardTexture(title, symbol, accent, progress) {
    const c = document.createElement('canvas'); c.width = 432; c.height = 820;
    const ctx = c.getContext('2d');
    const w = c.width, h = c.height, center = w / 2;
    const base = ctx.createLinearGradient(0, 0, w, h);
    base.addColorStop(0, '#4b2866'); base.addColorStop(.49, '#241439'); base.addColorStop(1, '#160e26');
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    const light = ctx.createRadialGradient(center, 273, 9, center, 273, 290);
    light.addColorStop(0, accent + '66'); light.addColorStop(.56, accent + '25'); light.addColorStop(1, accent + '00');
    ctx.fillStyle = light; ctx.fillRect(0, 0, w, h);
    const sheen = ctx.createLinearGradient(26, 5, w - 35, h - 80);
    sheen.addColorStop(0, '#ffffff0a'); sheen.addColorStop(.35, '#ffffff00');
    sheen.addColorStop(.46, accent + '28'); sheen.addColorStop(.54, '#ffffff00');
    ctx.fillStyle = sheen; ctx.fillRect(0, 0, w, h);

    ctx.shadowColor = accent; ctx.shadowBlur = 21;
    ctx.strokeStyle = accent; ctx.lineWidth = 6; ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = accent + '8c'; ctx.lineWidth = 2; ctx.strokeRect(30, 30, w - 60, h - 60);
    for (const radius of [80, 102]) {
      ctx.beginPath(); ctx.arc(center, 273, radius, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = accent; ctx.shadowBlur = 24;
    ctx.fillStyle = '#fff6ff';
    if (progress) {
      ctx.strokeStyle = '#fff6ff';
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(center, 263, 28, Math.PI, 0); ctx.stroke();
      ctx.strokeRect(center - 41, 263, 82, 58);
      ctx.fillRect(center - 4, 283, 8, 17);
    } else {
      ctx.font = '104px Georgia'; ctx.fillText(symbol, center, 281);
    }
    ctx.shadowColor = '#120a21'; ctx.shadowBlur = 9;
    ctx.font = 'bold 55px Georgia'; ctx.fillText(title, center, 477, w - 84);
    ctx.shadowBlur = 0;
    ctx.fillStyle = accent;
    if (progress) { ctx.font = 'bold 40px Georgia'; ctx.fillText(progress, center, 585); }
    ctx.font = '22px Georgia'; ctx.fillText('✦', center, 55);
    ctx.font = '26px Georgia'; ctx.fillText('✧', center, 746);
    return new THREE.CanvasTexture(c);
  }
  function cardHaloTexture() {
    const c = document.createElement('canvas'); c.width = 300; c.height = 500;
    const ctx = c.getContext('2d');
    ctx.shadowColor = '#fff'; ctx.shadowBlur = 28;
    ctx.strokeStyle = '#ffffffbb'; ctx.lineWidth = 6; ctx.strokeRect(30, 36, 240, 428);
    return new THREE.CanvasTexture(c);
  }
  const CARD_RADIUS = 14, MIN_DISTANCE = CARD_RADIUS + 7, CARD_WIDTH = 2.65, CARD_HEIGHT = 5.2;
  const cards = new THREE.Group(); cards.name = 'UniverseCards'; scene.add(cards);
  const cardGeometry = new THREE.PlaneGeometry(CARD_WIDTH, CARD_HEIGHT);
  const haloGeometry = new THREE.PlaneGeometry(CARD_WIDTH * 1.25, CARD_HEIGHT * 1.17);
  const haloTexture = cardHaloTexture();
  cardSpecs.forEach(([section, title, symbol, accent], i) => {
    const angle = i / cardSpecs.length * Math.PI * 2, baseY = Math.sin(angle * 3) * .8 + .8;
    const mesh = new THREE.Mesh(cardGeometry, new THREE.MeshBasicMaterial({
      map: cardTexture(title, symbol, accent), toneMapped: false, side: THREE.DoubleSide
    }));
    const halo = new THREE.Mesh(haloGeometry, new THREE.MeshBasicMaterial({
      map: haloTexture, color: accent, transparent: true, opacity: .34,
      depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending
    }));
    halo.position.z = -.025;
    mesh.add(halo);
    mesh.position.set(Math.cos(angle) * CARD_RADIUS, baseY, Math.sin(angle) * CARD_RADIUS);
    mesh.userData = { section, baseY, phase: i * 1.2 }; cards.add(mesh);
  });

  const flowerRain = window.GalaxyRoses.create(THREE, mobile);
  scene.add(flowerRain.group);
  const SHAPE_INTERVAL = 5;
  let width, height, frame = 0, last = 0, elapsed = 0, shapeTime = 0;
  let paused = reduced, roses = !reduced, started = false, suspended = false, destroyed = false;
  let orbit = .35, elevation = .12, zoom = 1, shapeIndex = 0, targetShape = 0, morph = -1, drag = null;
  let faceTurn = null;
  let focus = null, transition = null, hoveredCard = null;
  let mode = 'main', portalState = null, portalWorld = null, photoWorld = null;
  const pan = new THREE.Vector3(), savedPosition = new THREE.Vector3(), savedQuaternion = new THREE.Quaternion();
  const ray = new THREE.Raycaster(), pointer = new THREE.Vector2(), lookAt = new THREE.Vector3(0, .3, 0);
  function resize() {
    width = window.innerWidth; height = window.innerHeight; camera.aspect = width / height; camera.updateProjectionMatrix(); renderer.setSize(width, height);
    requestDraw();
  }
  function nextShape() {
    fromPositions.set(positions); fromColors.set(colors); targetShape = (targetShape + 1) % shapes.positions.length;
    const appearance = shapes.appearance[targetShape];
    setFigureColors(appearance.solid || shapes.appearance[shapeIndex].solid);
    figure.material.size = appearance.size;
    faceTurn = null;
    if (appearance.facesViewer) {
      const start = figure.rotation.y;
      const towardCamera = Math.atan2(camera.position.x - figure.position.x, camera.position.z - figure.position.z);
      const turn = towardCamera - .18 - start;
      faceTurn = { start, angle: Math.atan2(Math.sin(turn), Math.cos(turn)) };
    }
    if (paused || reduced) {
      positions.set(shapes.positions[targetShape]); colors.set(shapes.colors[targetShape]);
      shapeIndex = targetShape; morph = -1;
      geometry.attributes.position.needsUpdate = true; geometry.attributes.color.needsUpdate = true;
      if (faceTurn) figure.rotation.y = faceTurn.start + faceTurn.angle;
      faceTurn = null;
      setFigureColors(appearance.solid);
    }
    else morph = 0;
    $('figure-name').textContent = shapes.names[targetShape]; requestDraw();
  }
  function setFigureColors(solid) {
    figure.material.blending = solid ? THREE.NormalBlending : THREE.AdditiveBlending;
    figure.material.toneMapped = !solid;
  }
  function beginCameraTransition(destination, quaternion, complete, returning = false) {
    const startAngle = Math.atan2(camera.position.z, camera.position.x), endAngle = Math.atan2(destination.z, destination.x);
    transition = { elapsed: 0, duration: paused || reduced ? 0 : .95, start: camera.position.clone(), end: destination.clone(),
      startAngle, angleDelta: Math.atan2(Math.sin(endAngle - startAngle), Math.cos(endAngle - startAngle)),
      fromQuaternion: camera.quaternion.clone(), toQuaternion: quaternion.clone(), complete, returning };
    last = 0; requestDraw();
  }
  function focusCard(section, complete) {
    if (focus || transition) return false;
    const card = cards.children.find(item => item.userData.section === section);
    if (!card) return false;
    savedPosition.copy(camera.position); savedQuaternion.copy(camera.quaternion);
    const outward = new THREE.Vector3(card.position.x, 0, card.position.z).normalize();
    const distance = Math.max(CARD_HEIGHT, CARD_WIDTH / camera.aspect) / (2 * Math.tan(camera.fov * Math.PI / 360) * .8);
    const destination = card.position.clone().addScaledVector(outward, distance);
    const quaternion = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(destination, card.position, camera.up));
    focus = { card, fromQuaternion: card.quaternion.clone(), toQuaternion: quaternion.clone() };
    clearHover();
    beginCameraTransition(destination, quaternion, complete);
    return true;
  }
  function clearFocus() {
    if (!focus || transition) return;
    beginCameraTransition(savedPosition, savedQuaternion, () => { focus = null; }, true);
  }
  function travel(destination) {
    if (!started || portalState || mode === destination) return false;
    if (!photoWorld) {
      photoWorld = window.PhotoGalaxy.create(THREE, mobile, window.SITE_CONTENT?.fotos);
      photoWorld.onReady = requestDraw;
      photoWorld.onFocusChange = (index, busy) => api.onPhotoFocusChange?.(index, busy);
    }
    if (!portalWorld) portalWorld = window.GalaxyPortal.create(THREE, mobile);
    if (destination === 'main') photoWorld.resetFocus();
    const clip = window.SITE_CONTENT?.portalAudio;
    portalState = { destination, elapsed: 0, duration: reduced ? 0 : clip?.src ? (Number(clip.durationSeconds) || 1.515102) + 3 : 3.4,
      waitingForAudio: Boolean(clip?.src) && !reduced };
    clearHover();
    mode = 'portal'; suspended = false; drag = null; last = 0;
    canvas.setAttribute('data-world', mode);
    api.onWorldChange?.('portal', destination); requestDraw(); return true;
  }
  function draw(delta) {
    if (mode === 'portal') {
      portalState.elapsed += delta;
      const rawProgress = portalState.duration ? Math.min(1, portalState.elapsed / portalState.duration) : 1;
      const progress = portalState.waitingForAudio ? Math.min(.96, rawProgress) : rawProgress;
      portalWorld.update(progress, width / height); renderer.render(portalWorld.scene, portalWorld.camera);
      if (progress >= 1) {
        mode = portalState.destination; portalState = null;
        canvas.setAttribute('data-world', mode);
        $('zoom-label').textContent = mode === 'photos' ? photoWorld.zoom(0) : zoom.toFixed(1) + '×';
        if (mode === 'main') clearFocus();
        api.onWorldChange?.(mode);
      }
      return;
    }
    if (mode === 'photos') { photoWorld.update(delta, width / height, height, paused); renderer.render(photoWorld.scene, photoWorld.camera); return; }
    let afterRender = null;
    elapsed += delta;
    shapeTime += delta;
    if (shapeTime + 1e-9 >= SHAPE_INTERVAL) {
      shapeTime = Math.max(0, shapeTime - SHAPE_INTERVAL); nextShape();
    }
    if (morph >= 0) {
      morph = Math.min(1, morph + delta / 2.2); const t = morph * morph * (3 - 2 * morph);
      for (let i = 0; i < positions.length; i++) { positions[i] = fromPositions[i] + (shapes.positions[targetShape][i] - fromPositions[i]) * t; colors[i] = fromColors[i] + (shapes.colors[targetShape][i] - fromColors[i]) * t; }
      geometry.attributes.position.needsUpdate = true; geometry.attributes.color.needsUpdate = true;
      if (faceTurn) figure.rotation.y = faceTurn.start + faceTurn.angle * t;
      if (morph >= 1) {
        shapeIndex = targetShape; morph = -1; faceTurn = null;
        setFigureColors(shapes.appearance[shapeIndex].solid);
      }
    }
    figure.rotation.x = Math.sin(elapsed * 2.5) * .08;
    if (!faceTurn) figure.rotation.y += delta * .24;
    figure.rotation.z = Math.sin(elapsed * 1.6) * .04;
    stars.rotation.y += delta * .0039;
    rings.children.forEach((ring, i) => { ring.rotation.y += delta * .048 * (1.5 + i * .05); ring.rotation.x = Math.sin(elapsed * .33 + i * .5) * .03; });
    if (transition) {
      transition.elapsed += delta;
      const progress = transition.duration ? Math.min(1, transition.elapsed / transition.duration) : 1;
      const t = progress * progress * (3 - 2 * progress);
      // La trayectoria recorre un arco exterior: nunca corta por el centro o por las tarjetas.
      const startRadius = Math.hypot(transition.start.x, transition.start.z), endRadius = Math.hypot(transition.end.x, transition.end.z);
      const radius = Math.max(MIN_DISTANCE, startRadius + (endRadius - startRadius) * t);
      const angle = transition.startAngle + transition.angleDelta * t;
      camera.position.set(Math.cos(angle) * radius, transition.start.y + (transition.end.y - transition.start.y) * t, Math.sin(angle) * radius);
      camera.quaternion.slerpQuaternions(transition.fromQuaternion, transition.toQuaternion, t);
      if (!transition.returning) focus.card.quaternion.slerpQuaternions(focus.fromQuaternion, focus.toQuaternion, t);
      if (progress >= 1) { afterRender = transition.complete; transition = null; }
    } else if (!focus) {
      if (!drag && !manualNavigation) orbit += delta * .018;
      const radius = (width < 701 ? 42 : 30) / zoom;
      camera.position.set(Math.cos(orbit) * radius * Math.cos(elevation), radius * Math.sin(elevation), Math.sin(orbit) * radius * Math.cos(elevation)).add(pan);
      const horizontal = Math.hypot(camera.position.x, camera.position.z);
      if (horizontal < MIN_DISTANCE) { const angle = horizontal > .001 ? Math.atan2(camera.position.z, camera.position.x) : orbit; camera.position.x = Math.cos(angle) * MIN_DISTANCE; camera.position.z = Math.sin(angle) * MIN_DISTANCE; }
      camera.lookAt(lookAt.clone().add(pan));
    }
    // Atenúa solo las tarjetas que pasan delante de las figuras con rostro.
    const currentReveal = Number(Boolean(shapes.appearance[shapeIndex].facesViewer));
    const targetReveal = Number(Boolean(shapes.appearance[targetShape].facesViewer));
    const reveal = morph < 0 ? currentReveal : THREE.MathUtils.lerp(currentReveal, targetReveal, morph);
    const viewAngle = Math.atan2(camera.position.z - figure.position.z, camera.position.x - figure.position.x);
    const viewX = Math.cos(viewAngle), viewZ = Math.sin(viewAngle);
    cards.children.forEach(card => {
      const active = card === hoveredCard || card === focus?.card;
      const shimmer = paused ? 0 : .10 * Math.sin(elapsed * 1.7 + card.userData.phase);
      const depth = card.position.x * viewX + card.position.z * viewZ;
      const offset = Math.abs(card.position.x * viewZ - card.position.z * viewX);
      const cover = depth > 0 && !active && !focus ? 1 - THREE.MathUtils.smoothstep(offset, 2, 6) : 0;
      const opacity = 1 - .82 * reveal * cover;
      card.material.opacity = opacity;
      card.material.transparent = opacity < .999;
      card.material.depthWrite = !card.material.transparent;
      card.children[0].material.opacity = (active ? .92 : .44 + shimmer) * opacity;
      card.scale.setScalar(card === hoveredCard ? 1.06 : 1);
      if (focus?.card === card) return;
      card.position.y = card.userData.baseY + Math.sin(elapsed * .12 + card.userData.phase) * .3; card.lookAt(camera.position);
    });
    flowerRain.group.visible = roses;
    if (roses) flowerRain.update(delta, elapsed, camera, Boolean(focus));
    renderer.render(scene, camera);
    afterRender?.();
  }

  function tick(time) {
    frame = 0; if (destroyed || document.hidden) return;
    if ((paused && !transition && mode !== 'portal' && !(mode === 'photos' && photoWorld.animating)) || !started || suspended) { draw(0); last = 0; return; }
    if (!last || time - last >= 1000 / 30) { draw(last ? Math.min((time - last) / 1000, .08) : 0); last = time; }
    if (!frame) frame = requestAnimationFrame(tick);
  }
  function requestDraw() { if (!frame && !document.hidden && !destroyed) frame = requestAnimationFrame(tick); }
  let manualNavigation = false;
  function rotate(amount = .3) { if (mode === 'photos') { photoWorld.rotate(-amount / .005); requestDraw(); return; } if (focus || mode === 'portal') return; manualNavigation = true; orbit += amount; requestDraw(); }
  function tilt(amount) { if (mode === 'photos') { photoWorld.rotate(0, amount / .005); requestDraw(); return; } if (focus || mode === 'portal') return; manualNavigation = true; elevation = Math.max(-1.35, Math.min(1.35, elevation + amount)); requestDraw(); }
  function setZoom(amount) { if (mode === 'photos') { $('zoom-label').textContent = photoWorld.zoom(amount); requestDraw(); return; } if (focus || mode === 'portal') return; zoom = Math.max(.45, Math.min((width < 701 ? 42 : 30) / MIN_DISTANCE, zoom + amount)); $('zoom-label').textContent = zoom.toFixed(1) + '×'; requestDraw(); }
  function cardAt(x, y) {
    pointer.set(x / width * 2 - 1, -y / height * 2 + 1);
    ray.setFromCamera(pointer, camera);
    return ray.intersectObjects(cards.children, false)[0]?.object ?? null;
  }
  function setHover(card) {
    if (card === hoveredCard) return;
    hoveredCard = card;
    canvas.style.cursor = card ? 'pointer' : '';
    requestDraw();
  }
  function clearHover() { setHover(null); }
  function startDrag(event) {
    if (!started || suspended || mode === 'portal' || (mode === 'main' && focus) || drag || ![0, 2].includes(event.button)) return;
    clearHover();
    drag = { x: event.clientX, lastX: event.clientX, y: event.clientY, lastY: event.clientY, moved: 0, pointer: event.pointerId, pan: event.button === 2 || event.shiftKey };
    canvas.setPointerCapture(event.pointerId);
  }
  function moveDrag(event) {
    if (!drag) {
      if (mode === 'main' && started && !suspended && !focus && event.pointerType === 'mouse') setHover(cardAt(event.clientX, event.clientY));
      return;
    }
    if (drag.pointer !== event.pointerId) return;
    drag.moved = Math.max(drag.moved, Math.hypot(event.clientX - drag.x, event.clientY - drag.y));
    const dx = event.clientX - drag.lastX, dy = event.clientY - drag.lastY;
    if (mode === 'photos') {
      if (drag.pan) photoWorld.pan(dx, dy, height); else photoWorld.rotate(dx, dy);
      drag.lastX = event.clientX; drag.lastY = event.clientY; requestDraw(); return;
    }
    if (drag.moved > 6) manualNavigation = true;
    if (drag.pan) {
      const units = 2 * camera.position.distanceTo(lookAt.clone().add(pan)) * Math.tan(camera.fov * Math.PI / 360) / height;
      pan.addScaledVector(new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion), -dx * units);
      pan.addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), dy * units);
    } else { orbit -= dx * .005; elevation = Math.max(-1.35, Math.min(1.35, elevation + dy * .005)); }
    drag.lastX = event.clientX; drag.lastY = event.clientY; requestDraw();
  }
  function endDrag(event) {
    if (!drag || drag.pointer !== event.pointerId) return;
    const click = drag.moved < 7 && !drag.pan; drag = null;
    if (click && event.type !== 'pointercancel') {
      if (mode === 'photos') { const index = photoWorld.pick(event.clientX, event.clientY, width, height); if (index !== null) api.onPhotoSelect?.(index); return; }
      const card = cardAt(event.clientX, event.clientY); if (card) api.onSelect?.(card.userData.section);
    }
  }
  function wheel(event) { if (!started || suspended) return; event.preventDefault(); setZoom(event.deltaY * -.001); }
  function preventContextMenu(event) { event.preventDefault(); }
  function visibility() { cancelAnimationFrame(frame); frame = 0; last = 0; requestDraw(); }
  canvas.addEventListener('pointerdown', startDrag); canvas.addEventListener('pointermove', moveDrag); canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag); canvas.addEventListener('wheel', wheel, { passive: false });
  canvas.addEventListener('pointerleave', clearHover);
  canvas.addEventListener('contextmenu', preventContextMenu);
  window.addEventListener('resize', resize); document.addEventListener('visibilitychange', visibility);
  const api = window.Universe = {
    get paused() { return paused; }, get roses() { return roses; }, get shape() { return shapeIndex; }, get targetShape() { return targetShape; },
    get mode() { return mode; },
    setAudioProgress(visited, total) {
      const card = cards.children.find(item => item.userData.section === 'videos');
      const [, title, symbol, accent] = cardSpecs.find(([section]) => section === 'videos');
      card.material.map.dispose();
      card.material.map = cardTexture(title, symbol, accent, visited < total ? `${visited}/${total}` : null);
      requestDraw();
    },
    portalAudioFinished(played = true) {
      if (!portalState || reduced) return;
      portalState.waitingForAudio = false;
      if (played) portalState.duration = portalState.elapsed + 3;
      requestDraw();
    },
    get photoFocused() { return photoWorld?.focused ?? false; },
    focusPhoto(index) { const changed = mode === 'photos' && photoWorld.focusPhoto(index, paused || reduced); requestDraw(); return changed; },
    changePhoto(direction) { const changed = mode === 'photos' && photoWorld.changePhoto(direction, paused || reduced); requestDraw(); return changed; },
    leavePhotoFocus() { const changed = mode === 'photos' && photoWorld.leaveFocus(paused || reduced); requestDraw(); return changed; }, onPhotoFocusChange: null,
    start() { started = true; last = 0; requestDraw(); },
    setPaused(value) { paused = Boolean(value); last = 0; requestDraw(); }, setRoses(value) { roses = Boolean(value); requestDraw(); },
    setSuspended(value) { suspended = Boolean(value); if (suspended) clearHover(); last = 0; requestDraw(); }, rotate, tilt, setZoom, focusCard, clearFocus, onSelect: null,
    enterPhotoGalaxy() { return travel('photos'); }, leavePhotoGalaxy() { return travel('main'); }, onWorldChange: null, onPhotoSelect: null,
    destroy() {
      destroyed = true; cancelAnimationFrame(frame); window.removeEventListener('resize', resize); document.removeEventListener('visibilitychange', visibility);
      canvas.removeEventListener('pointerdown', startDrag); canvas.removeEventListener('pointermove', moveDrag); canvas.removeEventListener('pointerup', endDrag); canvas.removeEventListener('pointercancel', endDrag); canvas.removeEventListener('wheel', wheel);
      canvas.removeEventListener('pointerleave', clearHover);
      canvas.removeEventListener('contextmenu', preventContextMenu);
      flowerRain.dispose(); scene.remove(flowerRain.group);
      photoWorld?.dispose(); portalWorld?.dispose();
      const resources = new Set();
      scene.traverse(object => {
        if (object.geometry) resources.add(object.geometry);
        if (object.material) {
          resources.add(object.material);
          if (object.material.map) resources.add(object.material.map);
        }
      });
      resources.forEach(resource => resource.dispose());
      renderer.dispose();
    }
  };
  flowerRain.onReady = requestDraw;
  resize();
})();
