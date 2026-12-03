(() => {
  'use strict';
  const content = window.SITE_CONTENT || {};
  const $ = id => document.getElementById(id);
  const scene = window.Universe;
  const dialog = $('content-dialog'), body = $('dialog-body');
  const controls = $('gallery-controls'), music = $('music');
  const portalAudio = $('portal-audio');
  let resumeMainMusicAfterGarden = false;
  const sections = {
    historia: { title: 'El comienzo', symbol: '✧', empty: 'Una historia por comenzar', detail: 'Aquí habrá espacio para contar cómo empezó todo.' },
    palabras: { title: 'Las palabras', symbol: '♡', empty: 'Las palabras llegarán', detail: 'Este lugar espera sus cartas, poemas y dedicatorias.' },
    poemas: { title: 'Poemas', symbol: '✦', empty: 'Un poema por escribir', detail: 'Este espacio espera sus poemas.' },
    motivos: { title: 'Motivos', symbol: '♡', empty: 'Motivos por compartir', detail: 'Aquí podrán guardar sus razones y dedicatorias.' },
    planes: { title: 'Planes', symbol: '✧', empty: 'Planes por imaginar', detail: 'Este espacio está reservado para sus planes.' },
    detalles: { title: 'Detalles', symbol: '❀', empty: 'Pequeños detalles', detail: 'Aquí tendrán lugar los detalles de su historia.' },
    fotos: { title: 'Los recuerdos', symbol: '▧', empty: 'Los recuerdos tendrán su lugar', detail: 'Las fotografías aparecerán aquí cuando estén listas.' },
    videos: { title: 'En movimiento', symbol: '▷', empty: 'Momentos por compartir', detail: 'Este espacio está reservado para sus videos.' }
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
    if (activeMedia?.tagName === 'VIDEO') {
      activeMedia.pause(); activeMedia.removeAttribute('src'); activeMedia.load();
    }
    activeMedia = null;
    body.replaceChildren();
  }
  function render() {
    disposeMedia();
    controls.hidden = true;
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
      for (const item of items) {
        const article = textElement('article', '', 'reading-entry');
        if (item.titulo) article.append(textElement('h3', item.titulo));
        article.append(textElement('p', item.texto)); body.append(article);
      }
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
      media.addEventListener('play', () => { if (!music.paused) { resumeMusic = true; music.pause(); updateMusic(); } });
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
    $('dialog-title').textContent = sections[name].title;
    $('dialog-kicker').textContent = content.brand || 'Nuestro espacio';
    render(); dialog.showModal(); dialog.scrollTop = 0; scene?.setSuspended?.(true);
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
    if (scene?.focusCard) scene.focusCard(name, () => openSection(name, trigger));
    else openSection(name, trigger);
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
    if (dialog.open || !$('start-overlay').hidden) return;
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
    scene?.setSuspended?.(false);
    if (scene?.mode !== 'photos') scene?.clearFocus?.();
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
