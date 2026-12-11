(() => {
  'use strict';
  const content = window.SITE_CONTENT || {};
  const $ = id => document.getElementById(id);
  const scene = window.Universe;
  const dialog = $('content-dialog'), body = $('dialog-body');
  const controls = $('gallery-controls'), music = $('music');
  const portalAudio = $('portal-audio');
  const apology = $('apology-ocean'), envelope = $('apology-envelope');
  const letter = $('apology-letter'), envelopeSound = $('apology-sound');
  const apologyReturn = $('apology-return');
  const apologyMusic = $('apology-music'), apologyMusicToggle = $('apology-music-toggle');
  const apologyPreview = $('apology-preview'), apologyPrompt = $('apology-prompt');
  const apologyCountdown = $('apology-countdown');
  const apologyListenSeconds = 10;
  const apologyListeningPrompt = 'Antes de leer la carta, tomate un momento para escuchar esta canción.';
  const apologyMusicVolume = .38;
  let apologyOrigin = null, resumeMusicAfterApology = false;
  const sky = $('interests-sky'), ascent = $('sky-ascent');
  const skyField = $('sky-field'), skyImages = $('sky-images');
  const skyReturn = $('sky-return'), skyDisc = $('sky-disc'), skyAudio = $('sky-audio');
  const skyViewer = $('sky-viewer'), viewerImage = $('sky-viewer-image'), viewerClose = $('sky-viewer-close');
  const skyZoomOut = $('sky-zoom-out'), skyZoomIn = $('sky-zoom-in');
  const minSkyZoom = 70, maxSkyZoom = 120;
  let skyOrigin = null, skyDrag = null, skyDragged = false;
  let skyYaw = 0, skyPitch = 0, skyZoom = 100, viewerOrigin = null;
  let resumeMainMusicAfterGarden = false, resumeMainMusicAfterSky = false;
  const sections = {
    gustos: { title: 'Tus gustos', symbol: '✧', empty: 'Tus gustos', detail: 'Las imágenes estarán aquí.' },
    historia: { title: 'Tu familia', symbol: '♡', empty: 'Tu familia', detail: 'Aquí va el mensaje para tu familia.' },
    palabras: { title: 'Lo que significas para mí', symbol: '✎', empty: 'Una carta para ti', detail: 'La carta estará aquí.' },
    poemas: { title: 'Feliz Navidad', symbol: '✦', empty: 'Una carta de Navidad', detail: 'La carta estará aquí.' },
    motivos: { title: '50 razones por las que me enamoré de ti', symbol: '♡', empty: '50 razones', detail: 'Las razones estarán aquí.' },
    planes: { title: 'Planes', symbol: '✧', empty: 'Planes por imaginar', detail: 'Este espacio está reservado para sus planes.' },
    detalles: { title: 'Disculpas', symbol: '❀', empty: 'Disculpas', detail: 'El mensaje estará aquí.' },
    fotos: { title: 'Recuerdos', symbol: '▧', empty: 'Los recuerdos tendrán su lugar', detail: 'Las fotografías aparecerán aquí cuando estén listas.' },
    videos: { title: 'Audio', symbol: '♬', empty: 'Un audio para ti', detail: 'La grabación estará aquí.' }
  };
  let currentSection = null, index = 0, items = [], returnFocus = null;
  let resumeMusic = false, touch = null, activeMedia = null, loadToken = 0;
  let photoPreview = false, openingPortal = false;
  function textElement(tag, text, className) {
    const node = document.createElement(tag); node.textContent = String(text || '');
    if (className) node.className = className;
    return node;
  }
  function safeSource(value) {
    if (typeof value !== 'string' || !value.trim()) return null;
    try { return ['http:', 'https:', 'file:'].includes(new URL(value, document.baseURI).protocol) ? value : null; }
    catch { return null; }
  }
  if (content.brand) $('brand-name').textContent = content.brand;
  if (content.title) document.title = content.title;
  if (content.heading) $('hero-title').textContent = content.heading;
  if (content.description) $('hero-description').textContent = content.description;

  function disposeMedia() {
    loadToken++;
    if (activeMedia && ['AUDIO', 'VIDEO'].includes(activeMedia.tagName)) {
      activeMedia.pause(); activeMedia.removeAttribute('src'); activeMedia.load();
    }
    activeMedia = null;
    body.replaceChildren();
  }
  function pauseBackgroundMusic() {
    if (music.paused) return;
    resumeMusic = true;
    music.pause();
  }
  function openApology(trigger, message) {
    if (apology.open) return;
    const title = textElement('h3', message.titulo || 'Disculpas');
    title.id = 'apology-letter-title';
    letter.replaceChildren(title, ...message.texto.split(/\n\s*\n/).map(paragraph => textElement('p', paragraph)));
    apologyOrigin = trigger || document.activeElement;
    resumeMusicAfterApology = !music.paused;
    if (resumeMusicAfterApology) music.pause();
    apology.dataset.motion = scene?.paused ? 'paused' : 'playing';
    envelopeSound.preload = 'auto';
    apologyPrompt.textContent = apologyListeningPrompt;
    apologyCountdown.textContent = '0:' + apologyListenSeconds;
    apologyCountdown.hidden = false;
    envelope.setAttribute('aria-disabled', 'true');
    apologyMusic.currentTime = 0;
    apology.showModal();
    scene?.setSuspended?.(true);
    envelope.focus({ preventScroll: true });
    restoreApologyMusicVolume();
    playApologyMusic();
  }
  function unlockApologyEnvelope(message = 'Ya podés abrir el sobre.') {
    if (!apology.open || apologyCountdown.hidden) return;
    apologyCountdown.hidden = true;
    envelope.removeAttribute('aria-disabled');
    apologyPrompt.textContent = message;
  }
  apologyMusic.addEventListener('timeupdate', () => {
    if (!apology.open || apologyCountdown.hidden) return;
    const remaining = Math.ceil(apologyListenSeconds - apologyMusic.currentTime);
    if (remaining <= 0) unlockApologyEnvelope();
    else {
      const display = '0:' + String(remaining).padStart(2, '0');
      if (apologyCountdown.textContent !== display) apologyCountdown.textContent = display;
    }
  });
  function updateApologyMusicToggle() {
    apologyMusicToggle.textContent = apologyMusic.paused ? 'Reproducir música' : 'Pausar música';
  }
  function allowApologyWithoutMusic() {
    unlockApologyEnvelope('La canción no se pudo reproducir. Ya podés abrir el sobre.');
  }
  function playApologyMusic(fromButton = false) {
    apologyMusic.play().catch(error => {
      if (!apology.open || error.name === 'AbortError') return;
      updateApologyMusicToggle();
      if (error.name === 'NotAllowedError' && !fromButton) {
        if (!apologyCountdown.hidden) apologyPrompt.textContent = 'Tocá «Reproducir música» para empezar la cuenta.';
      } else allowApologyWithoutMusic();
    });
  }
  function restoreApologyMusicVolume() {
    apologyMusic.volume = apologyMusicVolume;
  }
  for (const event of ['play', 'pause', 'error']) apologyMusic.addEventListener(event, updateApologyMusicToggle);
  apologyMusic.addEventListener('error', allowApologyWithoutMusic);
  apologyMusic.addEventListener('playing', () => {
    if (apology.open && !apologyCountdown.hidden) apologyPrompt.textContent = apologyListeningPrompt;
  });
  for (const event of ['ended', 'error']) envelopeSound.addEventListener(event, restoreApologyMusicVolume);
  apologyMusicToggle.addEventListener('click', () => {
    if (apologyMusic.paused) playApologyMusic(true);
    else apologyMusic.pause();
  });
  function revealApologyLetter() {
    apologyPreview.hidden = true;
    letter.hidden = false;
    letter.scrollTop = 0;
    letter.focus({ preventScroll: true });
  }
  envelope.addEventListener('click', () => {
    if (!apology.open || !apologyCountdown.hidden || apology.dataset.opening === 'true') return;
    apology.dataset.opening = 'true';
    envelope.setAttribute('aria-disabled', 'true');
    envelopeSound.currentTime = 0;
    apologyMusic.volume = .12;
    envelopeSound.play().catch(restoreApologyMusicVolume);
    if (reducedMotion.matches || apology.dataset.motion === 'paused') revealApologyLetter();
  });
  envelope.addEventListener('animationend', event => {
    if (event.animationName === 'apology-envelope-depart' && apology.open) revealApologyLetter();
  });
  apologyReturn.addEventListener('click', () => apology.close());
  apology.addEventListener('close', () => {
    letter.hidden = true;
    apologyPreview.hidden = false;
    delete apology.dataset.opening;
    envelopeSound.pause();
    apologyMusic.pause();
    restoreApologyMusicVolume();
    scene?.setSuspended?.(false);
    scene?.clearFocus?.();
    apologyOrigin?.focus({ preventScroll: true });
    if (resumeMusicAfterApology) playMusic();
    resumeMusicAfterApology = false;
  });
  function createAudio(source, label) {
    const audio = document.createElement('audio');
    audio.controls = true;
    audio.preload = 'none';
    audio.setAttribute('aria-label', label);
    audio.addEventListener('play', pauseBackgroundMusic);
    audio.src = source;
    activeMedia = audio;
    return audio;
  }
  function bindRecordMotion(disc, audio) {
    audio.addEventListener('playing', () => disc.setAttribute('data-playing', 'true'));
    for (const event of ['pause', 'ended', 'waiting', 'error']) {
      audio.addEventListener(event, () => disc.setAttribute('data-playing', 'false'));
    }
  }
  const skyTrackSource = safeSource(content.disco?.src);
  if (skyTrackSource) {
    skyAudio.src = skyTrackSource;
    const cover = safeSource(content.disco.portada);
    if (cover) $('sky-disc-cover').src = cover;
    bindRecordMotion(skyDisc, skyAudio);
    const updateDisc = () => {
      skyDisc.setAttribute('aria-label', skyAudio.paused || skyAudio.ended ? 'Reproducir canción' : 'Pausar canción');
    };
    for (const event of ['play', 'pause', 'ended', 'error']) skyAudio.addEventListener(event, updateDisc);
  }
  async function playSkyTrack() {
    try {
      await skyAudio.play();
    } catch (error) {
      if (!sky.hidden && !['AbortError', 'NotAllowedError'].includes(error.name)) {
        $('status').textContent = 'No se pudo reproducir la canción.';
      }
    }
  }
  function finishAscent() {
    ascent.hidden = true;
    sky.inert = false;
    skyReturn.focus();
  }
  function projectSkyImages() {
    const halfWidth = skyField.clientWidth / 2, halfHeight = skyField.clientHeight / 2;
    if (!halfWidth || !halfHeight) return;
    const sinYaw = Math.sin(skyYaw), cosYaw = Math.cos(skyYaw);
    const sinPitch = Math.sin(skyPitch), cosPitch = Math.cos(skyPitch);
    const depth = Math.min(halfWidth, halfHeight) * .8;
    const zoom = skyZoom / 100;
    const spread = 1 + (zoom - 1) * .55;
    for (const photo of skyImages.children) {
      if (!skyYaw && !skyPitch && skyZoom === 100) {
        photo.style.transform = '';
        photo.style.zIndex = '';
        continue;
      }
      // Conserva las posiciones de inicio de CSS y gira las imágenes en el espacio.
      const x = photo.offsetLeft - halfWidth, y = photo.offsetTop - halfHeight;
      const z = depth * Math.sqrt(Math.max(0, 1 - (x / halfWidth) ** 2 - (y / halfHeight) ** 2));
      const rotatedX = x * cosYaw + z * sinYaw;
      const yawDepth = z * cosYaw - x * sinYaw;
      const rotatedY = y * cosPitch - yawDepth * sinPitch;
      const rotatedZ = y * sinPitch + yawDepth * cosPitch;
      const scale = zoom * Math.max(.65, Math.min(1.22, 1 + (rotatedZ - z) / (halfWidth * 3)));
      const horizontalLimit = Math.max(0, halfWidth - (photo.offsetWidth || 0) * scale / 2 - 3);
      const projectedX = Math.max(-horizontalLimit, Math.min(horizontalLimit, rotatedX * spread));
      photo.style.transform = `translate(${projectedX - x}px, ${rotatedY * spread - y}px) scale(${scale})`;
      photo.style.zIndex = String(Math.round(rotatedZ));
    }
  }
  function rotateSky(yaw, pitch) {
    skyYaw = (skyYaw + yaw) % (2 * Math.PI);
    skyPitch = Math.max(-.52, Math.min(.52, skyPitch + pitch));
    projectSkyImages();
  }
  function setSkyZoom(percentage) {
    skyZoom = Math.max(minSkyZoom, Math.min(maxSkyZoom, percentage));
    $('sky-zoom-level').textContent = skyZoom + '%';
    skyZoomOut.disabled = skyZoom === minSkyZoom;
    skyZoomIn.disabled = skyZoom === maxSkyZoom;
    projectSkyImages();
  }
  skyZoomOut.addEventListener('click', () => setSkyZoom(skyZoom - 10));
  skyZoomIn.addEventListener('click', () => setSkyZoom(skyZoom + 10));
  viewerClose.addEventListener('click', () => skyViewer.close());
  skyViewer.addEventListener('close', () => {
    viewerImage.removeAttribute('src');
    viewerOrigin?.focus({ preventScroll: true });
    viewerOrigin = null;
  });
  skyField.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    skyDragged = false;
    if (event.target.closest('#sky-disc')) return;
    skyDrag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  skyField.addEventListener('pointermove', event => {
    if (skyDrag?.id !== event.pointerId) return;
    const dx = event.clientX - skyDrag.x, dy = event.clientY - skyDrag.y;
    if (!skyDragged) {
      if (Math.hypot(dx, dy) < 6) return;
      skyDragged = true;
      skyField.setPointerCapture(event.pointerId);
    }
    skyDrag.x = event.clientX; skyDrag.y = event.clientY;
    rotateSky(dx * .006, dy * -.0045);
  });
  function endSkyDrag(event) {
    if (skyDrag?.id === event.pointerId) skyDrag = null;
  }
  skyField.addEventListener('pointerup', endSkyDrag);
  skyField.addEventListener('pointercancel', endSkyDrag);
  skyField.addEventListener('lostpointercapture', endSkyDrag);
  skyField.addEventListener('pointerleave', event => { if (!skyDragged) endSkyDrag(event); });
  window.addEventListener('resize', () => { if (!sky.hidden) projectSkyImages(); });
  function openSky(trigger) {
    if (!sky.hidden) return;
    skyYaw = skyPitch = 0;
    skyDrag = null; skyDragged = false;
    skyImages.replaceChildren();
    for (const pair of content.gustos) {
      for (const item of pair) {
        const source = safeSource(item.src);
        if (!source) continue;
        const button = textElement('button', '', 'sky-image');
        button.type = 'button';
        const photo = document.createElement('img');
        photo.src = source;
        photo.alt = '';
        photo.decoding = 'async';
        photo.draggable = false;
        button.append(photo, textElement('span', item.titulo));
        button.addEventListener('click', event => {
          if (skyDragged && event.detail > 0) return;
          viewerOrigin = button;
          skyViewer.setAttribute('aria-label', item.titulo);
          viewerImage.src = source;
          viewerImage.alt = item.descripcion || item.titulo;
          skyViewer.showModal();
          viewerClose.focus();
        });
        skyImages.append(button);
      }
    }
    skyOrigin = trigger || document.activeElement;
    skyDisc.hidden = !skyTrackSource;
    $('scene-area').inert = true;
    $('universe').inert = true;
    scene?.setSuspended?.(true);
    sky.hidden = false;
    sky.scrollTop = 0;
    setSkyZoom(100);
    sky.inert = !reducedMotion.matches;
    if (reducedMotion.matches) finishAscent();
    else ascent.hidden = false;
    if (skyTrackSource) {
      resumeMainMusicAfterSky = !music.paused;
      music.pause();
      skyAudio.currentTime = 0;
      playSkyTrack();
    }
  }
  function leaveSky() {
    if (sky.hidden) return;
    sky.hidden = true; ascent.hidden = true;
    skyDrag = null;
    $('scene-area').inert = false;
    $('universe').inert = false;
    scene?.setSuspended?.(false);
    scene?.clearFocus?.();
    skyOrigin?.focus();
    if (skyTrackSource) skyAudio.pause();
    if (resumeMainMusicAfterSky) {
      resumeMainMusicAfterSky = false;
      playMusic();
    }
  }
  ascent.addEventListener('animationend', event => { if (event.target === ascent && !ascent.hidden) finishAscent(); });
  skyReturn.addEventListener('click', leaveSky);
  skyDisc.addEventListener('click', () => {
    if (skyAudio.paused || skyAudio.ended) playSkyTrack();
    else skyAudio.pause();
  });
  function render() {
    disposeMedia();
    controls.hidden = true;
    if (currentSection === 'videos' && safeSource(content.audioDedicatoria?.src)) {
      const audio = createAudio(content.audioDedicatoria.src, 'Audio de la dedicatoria');
      audio.addEventListener('error', () => {
        body.append(textElement('p', 'No se pudo cargar la grabación.', 'media-error'));
      }, { once: true });
      body.append(audio); return;
    }
    if (currentSection === 'fotos' && !photoPreview && scene?.enterPhotoGalaxy) {
      const gate = textElement('div', '', 'photo-gate');
      const preview = textElement('div', '', 'portal-preview'); preview.setAttribute('aria-hidden', 'true');
      preview.append(textElement('span', '✦'));
      gate.append(preview, textElement('h3', 'Un jardín de recuerdos'), textElement('p', 'Cruza el portal y descubre sus fotografías flotando en un jardín de rosas.'));
      const enter = textElement('button', 'Entrar en la galaxia', 'primary-button portal-button'); enter.type = 'button';
      enter.addEventListener('click', () => { openingPortal = true; dialog.close(); scene.enterPhotoGalaxy(); });
      gate.append(enter); body.append(gate); return;
    }
    if (!items.length) {
      const section = sections[currentSection], empty = textElement('div', '', 'empty-state');
      const symbol = textElement('span', section.symbol, 'empty-symbol'); symbol.setAttribute('aria-hidden', 'true');
      empty.append(symbol, textElement('h3', section.empty), textElement('p', section.detail)); body.append(empty);
      return;
    }
    if (!['fotos', 'videos'].includes(currentSection)) {
      const reasons = currentSection === 'motivos' ? textElement('ol', '', 'reasons-list') : null;
      const list = reasons || body;
      for (const item of items) {
        const article = textElement(reasons ? 'li' : 'article', '', 'reading-entry');
        if (item.titulo) article.append(textElement('h3', item.titulo));
        article.append(textElement('p', item.texto)); list.append(article);
      }
      if (reasons) body.append(reasons);
      return;
    }
    const item = items[index], video = currentSection === 'videos';
    const figure = document.createElement('figure'); figure.className = 'media-frame';
    const media = document.createElement(video ? 'video' : 'img');
    const token = loadToken;
    activeMedia = media;
    if (video) {
      media.controls = true; media.playsInline = true; media.preload = 'metadata';
      media.setAttribute('aria-label', item.descripcion || item.titulo || 'Video');
      media.addEventListener('play', pauseBackgroundMusic);
    } else { media.alt = item.descripcion || item.titulo || 'Recuerdo'; media.decoding = 'async'; media.draggable = false; }
    media.addEventListener('error', () => {
      if (token !== loadToken) return;
      media.hidden = true;
      figure.append(textElement('p', 'No se pudo cargar este archivo. Puedes pasar al siguiente.', 'media-error'));
    }, { once: true });
    media.src = safeSource(item.src);
    figure.append(media);
    if (item.titulo) figure.append(textElement('figcaption', item.titulo));
    body.append(figure);
    controls.hidden = items.length < 2;
    $('gallery-count').textContent = `${index + 1} / ${items.length}`;
  }
  function openSection(name, trigger, selectedIndex = 0, preview = false) {
    if (!sections[name]) return;
    currentSection = name; index = selectedIndex; photoPreview = preview;
    items = (Array.isArray(content[name]) ? content[name] : []).filter(item => item && typeof item === 'object' &&
      ((name === 'fotos' || name === 'videos') ? safeSource(item.src) : typeof item.texto === 'string' && item.texto.trim()));
    returnFocus = trigger || document.activeElement;
    $('gallery-prev').textContent = name === 'fotos' ? 'Anterior foto' : 'Anterior';
    $('gallery-next').textContent = name === 'fotos' ? 'Siguiente foto' : 'Siguiente';
    render(); showDialog(sections[name].title);
  }
  function showDialog(title) {
    $('dialog-title').textContent = title;
    $('dialog-kicker').textContent = content.brand || 'Nuestro espacio';
    dialog.showModal(); dialog.scrollTop = 0; scene?.setSuspended?.(true);
    document.body.style.overflow = 'hidden'; $('dialog-close').focus();
  }
  function changeItem(direction) { if (items.length < 2) return; index = (index + direction + items.length) % items.length; render(); }
  function updateMusic() {
    $('music-toggle').textContent = music.paused ? 'Activar música' : 'Pausar música';
    $('music-toggle').setAttribute('aria-pressed', String(!music.paused));
  }
  async function playMusic() {
    try { await music.play(); } catch { $('status').textContent = 'No se pudo reproducir la música. Revisa el archivo e inténtalo de nuevo.'; }
    updateMusic();
  }
  function requestOpen(name, trigger) {
    // Inicia el portal en el mismo gesto que autoriza reproducir la canción.
    if (name === 'gustos' && content.gustos?.length) { openSky(trigger); return; }
    const message = name === 'detalles' && Array.isArray(content.detalles)
      ? content.detalles.find(item => typeof item?.texto === 'string' && item.texto.trim())
      : null;
    const show = () => message ? openApology(trigger, message) : openSection(name, trigger);
    if (scene?.focusCard) scene.focusCard(name, show);
    else show();
  }
  document.querySelectorAll('[data-section]').forEach(button => button.addEventListener('click', () => requestOpen(button.dataset.section, button)));
  $('enter-button').addEventListener('click', () => {
    $('start-overlay').hidden = true; scene?.start();
    if (musicSource && music.paused) playMusic();
  });
  if (scene) scene.onSelect = name => requestOpen(name, [...document.querySelectorAll('[data-section]')].find(button => button.dataset.section === name));
  if (scene) {
    scene.onWorldChange = (mode, destination) => {
      const photos = mode === 'photos', portal = mode === 'portal';
      if (portal) {
        if (destination === 'photos') resumeMainMusicAfterGarden = !music.paused;
        music.pause(); updateMusic();
        if (portalSource && !reducedMotion.matches) {
          portalAudio.currentTime = 0;
          portalAudio.play().catch(() => scene.portalAudioFinished?.(false));
        } else scene.portalAudioFinished?.(false);
      } else {
        portalAudio.pause();
        if (photos) music.pause();
        if (mode === 'main' && resumeMainMusicAfterGarden) { resumeMainMusicAfterGarden = false; playMusic(); }
      }
      $('music-toggle').hidden = !musicSource || mode !== 'main';
      $('photo-hud').hidden = !photos; $('portal-overlay').hidden = !portal;
      $('figure-name').hidden = mode !== 'main'; $('card-shortcuts').hidden = mode !== 'main';
      $('orbit-controls').hidden = portal; $('scene-hint').hidden = portal;
      $('motion-toggle').disabled = portal;
      $('brand-name').textContent = photos ? 'Jardín de recuerdos' : content.brand || 'Nuestro universo';
      $('portal-label').textContent = destination === 'main' ? 'Volviendo a nuestro universo' : 'Cruzando hacia los recuerdos';
      $('photo-galaxy-caption').textContent = (content.fotos || []).some(item => item && safeSource(item.src)) ? 'Toca una fotografía para verla de cerca' : 'Las fotografías aparecerán aquí cuando estén listas';
      if (photos) $('return-galaxy').focus();
      if (mode === 'main') returnFocus?.focus();
    };
    scene.onPhotoSelect = selectedIndex => scene.focusPhoto(selectedIndex);
    scene.onPhotoFocusChange = (index, busy) => {
      const bar = $('photo-focus-controls'), wasHidden = bar.hidden;
      bar.hidden = index === null;
      $('scene-area').setAttribute('data-photo-focus', String(index !== null));
      const photos = (content.fotos || []).filter(photo => photo && safeSource(photo.src));
      $('photo-focus-count').textContent = index === null ? '' : (index + 1) + ' / ' + photos.length;
      $('photo-focus-caption').textContent = index === null ? '' : photos[index]?.titulo || 'Fotografía ' + (index + 1);
      $('photo-previous').setAttribute('aria-disabled', String(busy || photos.length < 2));
      $('photo-next').setAttribute('aria-disabled', String(busy || photos.length < 2));
      $('scene-hint').hidden = index !== null;
      if (index !== null && wasHidden) $('photo-unfocus').focus();
      if (index === null && scene.mode === 'photos') $('return-galaxy').focus();
    };
  }
  $('return-galaxy').addEventListener('click', () => scene?.leavePhotoGalaxy());
  $('photo-previous').addEventListener('click', () => scene?.changePhoto(-1));
  $('photo-next').addEventListener('click', () => scene?.changePhoto(1));
  $('photo-unfocus').addEventListener('click', () => scene?.leavePhotoFocus());
  $('orbit-left').addEventListener('click', () => scene?.rotate(-.3));
  $('orbit-right').addEventListener('click', () => scene?.rotate(.3));
  $('zoom-in').addEventListener('click', () => scene?.setZoom(.15));
  $('zoom-out').addEventListener('click', () => scene?.setZoom(-.15));
  document.addEventListener('keydown', event => {
    if (dialog.open || apology.open || skyViewer.open || !$('start-overlay').hidden) return;
    if (!sky.hidden) {
      if (event.key === 'Escape') leaveSky();
      if (!sky.inert && event.key.startsWith('Arrow')) {
        event.preventDefault();
        if (event.key === 'ArrowLeft') rotateSky(-.24, 0);
        if (event.key === 'ArrowRight') rotateSky(.24, 0);
        if (event.key === 'ArrowUp') rotateSky(0, -.13);
        if (event.key === 'ArrowDown') rotateSky(0, .13);
      }
      return;
    }
    if (event.key === 'Escape' && scene?.mode === 'photos') { if (scene.photoFocused) scene.leavePhotoFocus(); else scene.leavePhotoGalaxy(); return; }
    if (scene?.mode === 'photos' && scene.photoFocused && ['ArrowLeft', 'ArrowRight'].includes(event.key)) { event.preventDefault(); scene.changePhoto(event.key === 'ArrowRight' ? 1 : -1); return; }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); scene?.rotate(event.key === 'ArrowLeft' ? -.3 : .3); }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') { event.preventDefault(); scene?.tilt(event.key === 'ArrowUp' ? -.15 : .15); }
  });
  $('dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close(); } });
  dialog.addEventListener('close', () => {
    disposeMedia(); document.body.style.overflow = ''; currentSection = null; items = []; photoPreview = false;
    if (openingPortal) { openingPortal = false; return; }
    if (sky.hidden) {
      scene?.setSuspended?.(false);
      if (scene?.mode !== 'photos') scene?.clearFocus?.();
    }
    returnFocus?.focus();
    if (resumeMusic) { resumeMusic = false; playMusic(); }
  });
  $('gallery-prev').addEventListener('click', () => changeItem(-1));
  $('gallery-next').addEventListener('click', () => changeItem(1));
  dialog.addEventListener('keydown', event => {
    if (controls.hidden || event.target.tagName === 'VIDEO') return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); changeItem(event.key === 'ArrowRight' ? 1 : -1); }
  });
  body.addEventListener('pointerdown', event => { touch = event.target.tagName === 'IMG' ? { x: event.clientX, y: event.clientY } : null; });
  body.addEventListener('pointerup', event => {
    if (!touch) return;
    const dx = event.clientX - touch.x, dy = event.clientY - touch.y; touch = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) changeItem(dx < 0 ? 1 : -1);
  });
  body.addEventListener('pointercancel', () => { touch = null; });
  function updateMotion() {
    const paused = scene?.paused ?? true;
    $('motion-toggle').setAttribute('aria-pressed', String(paused));
    const label = paused ? 'Reanudar animaciones' : 'Pausar animaciones';
    $('motion-toggle').setAttribute('aria-label', label); $('motion-toggle').title = label;
    $('motion-toggle').querySelector('path').setAttribute('d', paused ? 'M8 5l11 7-11 7Z' : 'M8 5v14M16 5v14');
  }
  $('motion-toggle').addEventListener('click', () => { scene?.setPaused(!scene.paused); updateMotion(); });
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  reducedMotion.addEventListener('change', event => { scene?.setPaused(event.matches); scene?.setRoses(!event.matches); updateMotion(); });
  updateMotion();
  const musicSource = safeSource(content.musica?.src);
  const portalSource = safeSource(content.portalAudio?.src);
  if (portalSource) {
    portalAudio.src = portalSource; portalAudio.volume = .8;
    portalAudio.addEventListener('ended', () => scene?.portalAudioFinished?.(true));
    portalAudio.addEventListener('error', () => scene?.portalAudioFinished?.(false));
  }
  if (musicSource) {
    music.src = musicSource; music.volume = .45; $('music-toggle').hidden = false;
    if (content.musica.titulo) $('music-toggle').title = content.musica.titulo;
    $('music-toggle').addEventListener('click', () => { resumeMusic = false; if (music.paused) playMusic(); else music.pause(); updateMusic(); });
    music.addEventListener('pause', updateMusic); music.addEventListener('play', updateMusic);
    music.addEventListener('error', () => { $('status').textContent = 'La música no está disponible. Revisa el archivo configurado.'; updateMusic(); });
    updateMusic();
  }
})();
