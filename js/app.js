(() => {
  'use strict';
  const content = window.SITE_CONTENT || {};
  const $ = id => document.getElementById(id);
  const scene = window.Universe;
  const shortcuts = [...document.querySelectorAll('[data-section]')];
  const audioShortcut = shortcuts.find(button => button.dataset.section === 'videos');
  const requiredVisits = new Set(shortcuts.map(button => button.dataset.section).filter(name => name !== 'videos'));
  const visitedSections = new Set();
  const progressKey = 'xio-gift:visited-sections';
  const audioLockStatus = $('audio-lock-status');
  try {
    const saved = JSON.parse(window.localStorage?.getItem(progressKey) || '[]');
    if (Array.isArray(saved)) saved.filter(name => requiredVisits.has(name)).forEach(name => visitedSections.add(name));
  } catch { /* En modo privado el progreso puede quedar solo en esta visita. */ }
  const dialog = $('content-dialog'), body = $('dialog-body');
  const controls = $('gallery-controls'), music = $('music');
  const portalAudio = $('portal-audio');
  const photoMusic = $('photo-music'), photoMusicToggle = $('photo-music-toggle');
  const openRecall = $('open-recall');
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
    motivos: { title: 'Razones para amarte', symbol: '♡', empty: 'Razones para amarte', detail: 'Las razones estarán aquí.' },
    canciones: { title: 'Te amo como en nuestras canciones', symbol: '♫', empty: 'Nuestras canciones', detail: 'Las canciones estarán aquí.' },
    viaje: { title: 'En cualquier universo' },
    coca: { title: 'Una Coca pa’l camino' },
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
  function updateAudioLock() {
    const count = visitedSections.size, total = requiredVisits.size;
    const locked = count < total;
    audioShortcut.textContent = locked ? `🔒 Audio ${count}/${total}` : 'Audio';
    if (locked) {
      audioShortcut.setAttribute('aria-disabled', 'true');
      audioShortcut.setAttribute('aria-label', `Audio bloqueado. ${count} de ${total} tarjetas vistas`);
    } else {
      audioShortcut.removeAttribute('aria-disabled');
      audioShortcut.removeAttribute('aria-label');
    }
    scene?.setAudioProgress?.(count, total);
  }
  function recordSectionVisit(name) {
    if (!requiredVisits.has(name) || visitedSections.has(name)) return;
    visitedSections.add(name);
    try { window.localStorage?.setItem(progressKey, JSON.stringify([...visitedSections])); }
    catch { /* La visita ya quedó registrada en memoria. */ }
    updateAudioLock();
  }
  if (content.brand) $('brand-name').textContent = content.brand;
  if (content.title) document.title = content.title;
  if (content.heading) $('hero-title').textContent = content.heading;
  if (content.description) $('hero-description').textContent = content.description;

  function disposeMedia() {
    loadToken++;
    dialog.removeAttribute('data-dedication');
    dialog.removeAttribute('data-serenade');
    dialog.removeAttribute('data-christmas');
    dialog.removeAttribute('data-meaning');
    dialog.removeAttribute('data-journey');
    dialog.removeAttribute('data-coca');
    dialog.removeAttribute('data-family');
    dialog.removeAttribute('data-songs');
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
    recordSectionVisit('detalles');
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
  const dedication = content.audioDedicatoria;
  const dedicationTracks = [dedication, dedication?.cancion].filter(track => safeSource(track?.src));
  const songTracks = (Array.isArray(content.canciones) ? content.canciones : [])
    .filter(track => safeSource(track?.src));
  function renderDedication() {
    dialog.setAttribute('data-dedication', '');
    const panel = textElement('section', '', 'dedication-listening');
    const stars = textElement('div', '', 'dedication-stars');
    stars.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 30; i++) {
      const star = document.createElement('span');
      star.style.left = 3 + (i * 37 % 94) + '%';
      star.style.animationDelay = -.42 * i + 's';
      star.style.animationDuration = 4 + (i % 7) * .88 + 's';
      stars.append(star);
    }
    const stage = textElement('div', '', 'dedication-stage');
    const orb = textElement('button', '', 'dedication-orb');
    orb.type = 'button';
    orb.setAttribute('aria-label', 'Encender una estrella');
    const moon = textElement('span', '', 'dedication-moon');
    const bursts = textElement('div', '', 'dedication-bursts');
    bursts.setAttribute('aria-hidden', 'true');
    const hint = textElement('p', 'Tocá el cielo para encender estrellas', 'dedication-hint');
    const title = textElement('h3', '', 'dedication-title');
    title.setAttribute('aria-live', 'polite');
    const waveform = textElement('span', '', 'dedication-waveform');
    waveform.setAttribute('aria-hidden', 'true');
    const lyrics = textElement('div', '', 'dedication-lyrics');
    lyrics.setAttribute('aria-label', 'Letra sincronizada');
    lyrics.hidden = true;
    const previousLine = textElement('p', '', 'dedication-lyric-nearby');
    const currentLine = textElement('p', '', 'dedication-lyric-current');
    const nextLine = textElement('p', '', 'dedication-lyric-nearby');
    lyrics.append(previousLine, currentLine, nextLine);
    orb.append(moon, waveform);
    stage.append(orb, lyrics, bursts, hint);
    stage.addEventListener('click', event => {
      const bounds = stage.getBoundingClientRect();
      const burst = textElement('div', '', 'dedication-burst');
      const byPointer = event.detail > 0;
      burst.style.left = (byPointer ? event.clientX - bounds.left : bounds.width / 2) + 'px';
      burst.style.top = (byPointer ? event.clientY - bounds.top : bounds.height * .46) + 'px';
      for (let i = 0; i < 8; i++) {
        const ray = document.createElement('span');
        ray.style.transform = `rotate(${i * 45}deg)`;
        burst.append(ray);
      }
      burst.addEventListener('animationend', event => {
        if (event.target === burst) bursts.replaceChildren();
      });
      bursts.replaceChildren(burst);
    });
    const chapters = textElement('div', '', 'dedication-chapters');
    const status = textElement('p', '', 'dedication-status');
    status.setAttribute('role', 'status');
    status.hidden = true;
    const token = loadToken;
    const audio = createAudio(dedicationTracks[0].src, 'Mensaje de voz');
    audio.className = 'dedication-player';
    let trackIndex = 0, bars = [], timedLyrics = [], lyricIndex = -2;
    let songLocked = dedicationTracks.length > 1;
    const voiceToggle = textElement('button', 'Reproducir mensaje', 'dedication-chapter dedication-voice-toggle');
    voiceToggle.type = 'button';
    const voiceNote = textElement('p', 'La canción empieza al terminar el mensaje.', 'dedication-status');
    voiceToggle.addEventListener('click', () => {
      if (!songLocked) return;
      if (audio.paused) playTrack(0);
      else audio.pause();
    });
    const buttons = dedicationTracks.map((track, index) => {
      const button = textElement('button', track.titulo || 'Mensaje de voz', 'dedication-chapter');
      button.type = 'button';
      button.disabled = index > 0 && songLocked;
      button.addEventListener('click', () => listen(index));
      return button;
    });
    chapters.append(...buttons);
    chapters.hidden = buttons.length < 2;
    const dock = textElement('div', '', 'dedication-dock');
    dock.append(title, chapters, audio, status, voiceToggle, voiceNote);
    audio.controls = !songLocked;
    audio.hidden = !audio.controls;
    voiceToggle.hidden = voiceNote.hidden = !songLocked;
    panel.append(stars, stage, dock);
    const photo = safeSource(dedication.foto?.src);
    if (photo) {
      const button = textElement('button', '', 'dedication-keepsake');
      button.type = 'button';
      button.setAttribute('aria-label', 'Ver foto del tatuaje 111');
      button.setAttribute('aria-haspopup', 'dialog');
      const thumbnail = textElement('img', '');
      thumbnail.src = photo;
      thumbnail.alt = '';
      button.append(thumbnail, textElement('span', '111'));
      button.addEventListener('click', () => showPhoto(photo, 'Tatuaje 111', dedication.foto.descripcion, button));
      panel.append(button);
    }
    body.append(panel);

    function showStatus(text) {
      if (token !== loadToken) return;
      status.textContent = text;
      status.hidden = !text;
    }
    function paintProgress(ratio) {
      bars.forEach((bar, index) => bar.setAttribute('data-passed', String(index < ratio * bars.length)));
    }
    function showLyric(time) {
      const position = timedLyrics.findIndex(line => time >= line.inicio && time < line.fin);
      if (position === lyricIndex) return;
      lyricIndex = position;
      currentLine.textContent = timedLyrics[position]?.texto || '';
      previousLine.textContent = position < 0 ? '' : timedLyrics[position - 1]?.texto || '';
      nextLine.textContent = position < 0 ? '' : timedLyrics[position + 1]?.texto || '';
    }
    function playTrack(index) {
      audio.play().catch(error => {
        if (trackIndex !== index || error.name === 'AbortError') return;
        showStatus(error.name === 'NotAllowedError'
          ? 'Tocá Reproducir para continuar.'
          : 'No se pudo reproducir este audio.');
      });
    }
    function listen(index) {
      if (token !== loadToken || (index > 0 && songLocked)) return;
      const changed = trackIndex !== index;
      trackIndex = index;
      const track = dedicationTracks[index];
      timedLyrics = track.letra || [];
      lyricIndex = -2;
      lyrics.hidden = !timedLyrics.length;
      const name = track.titulo || 'Mensaje de voz';
      title.textContent = name;
      panel.setAttribute('data-chapter', track === dedication?.cancion ? 'song' : 'voice');
      audio.setAttribute('aria-label', name);
      buttons.forEach((button, chapter) => button.setAttribute('aria-current', chapter === index ? 'step' : 'false'));
      const amplitudes = track.onda || [];
      bars = amplitudes.map((amplitude, barIndex) => {
        const bar = document.createElement('span');
        bar.style.transform = `rotate(${barIndex * 360 / amplitudes.length}deg)`;
        const line = document.createElement('span');
        line.style.height = `calc(var(--meter-depth) * ${amplitude / 100})`;
        bar.append(line);
        return bar;
      });
      waveform.replaceChildren(...bars);
      waveform.hidden = !bars.length;
      showStatus('');
      if (changed) audio.src = track.src;
      showLyric(changed ? 0 : audio.currentTime);
      paintProgress(audio.duration > 0 && Number.isFinite(audio.duration) ? audio.currentTime / audio.duration : 0);
      playTrack(index);
    }

    audio.addEventListener('play', () => { voiceToggle.textContent = 'Pausar mensaje'; });
    audio.addEventListener('pause', () => { voiceToggle.textContent = 'Reproducir mensaje'; });
    audio.addEventListener('playing', () => {
      panel.setAttribute('data-playing', 'true');
      showStatus('');
    });
    for (const event of ['pause', 'waiting', 'ended', 'error']) {
      audio.addEventListener(event, () => panel.setAttribute('data-playing', 'false'));
    }
    function updatePosition() {
      if (audio.duration > 0 && Number.isFinite(audio.duration)) paintProgress(audio.currentTime / audio.duration);
      if (timedLyrics.length) showLyric(audio.currentTime);
    }
    audio.addEventListener('timeupdate', updatePosition);
    audio.addEventListener('seeked', updatePosition);
    audio.addEventListener('ended', () => {
      if (token !== loadToken || !dedicationTracks[trackIndex + 1]) return;
      if (songLocked) {
        songLocked = false;
        buttons[1].disabled = false;
        audio.controls = true;
        audio.hidden = false;
        if (document.activeElement === voiceToggle) buttons[1].focus();
        voiceToggle.hidden = voiceNote.hidden = true;
      }
      listen(trackIndex + 1);
    });
    audio.addEventListener('error', () => showStatus('No se pudo cargar este audio.'));
    pauseBackgroundMusic();
    listen(0);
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
    recordSectionVisit('gustos');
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
  function showPhoto(source, title, description, trigger) {
    viewerOrigin = trigger;
    skyViewer.setAttribute('aria-label', title);
    viewerImage.src = source;
    viewerImage.alt = description || title;
    skyViewer.showModal();
    viewerClose.focus();
  }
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
          showPhoto(source, item.titulo, item.descripcion, button);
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
  function renderSerenade() {
    dialog.setAttribute('data-serenade', '');
    const layout = textElement('div', '', 'serenade-layout');
    const cover = textElement('div', '', 'serenade-cover');
    const rose = textElement('img', '', 'serenade-rose');
    rose.src = 'assets/decor/rose-crimson.png';
    rose.alt = '';
    cover.append(rose);

    const reader = textElement('div', '', 'serenade-reader');
    const note = textElement('div', '', 'serenade-note');
    note.setAttribute('aria-live', 'polite');
    note.setAttribute('aria-atomic', 'true');
    const number = textElement('span', '', 'serenade-number');
    const reason = textElement('p', '', 'serenade-reason');
    note.append(number, reason);

    const navigation = textElement('div', '', 'serenade-navigation');
    const previous = textElement('button', '← Anterior');
    const next = textElement('button', 'Siguiente →');
    previous.type = next.type = 'button';
    navigation.append(previous, next);
    navigation.hidden = items.length < 2;
    function showReason(position) {
      index = (position + items.length) % items.length;
      number.textContent = `Razón ${index + 1} de ${items.length}`;
      reason.textContent = items[index].texto;
    }
    previous.addEventListener('click', () => showReason(index - 1));
    next.addEventListener('click', () => showReason(index + 1));
    navigation.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      showReason(index + (event.key === 'ArrowLeft' ? -1 : 1));
    });
    showReason(0);
    reader.append(note, navigation);
    layout.append(cover, reader);

    const collection = textElement('details', '', 'serenade-collection');
    const list = textElement('ol', '', 'serenade-list');
    for (const item of items) list.append(textElement('li', item.texto));
    collection.append(textElement('summary', `Leer las ${items.length} razones`), list);
    body.append(layout);
    const track = content.musicaMotivos;
    const source = safeSource(track?.src);
    if (source) {
      const title = track.titulo || 'Música';
      const player = textElement('div', '', 'serenade-player');
      const credits = textElement('div', '', 'serenade-credits');
      credits.append(textElement('p', title));
      if (track.artista) credits.append(textElement('span', track.artista));
      player.append(credits, createAudio(source, title));
      body.append(player);
    }
    body.append(collection);
  }
  function renderSongs() {
    dialog.setAttribute('data-songs', '');
    const booth = textElement('section', '', 'songs-booth');
    const turntable = textElement('div', '', 'songs-turntable');
    turntable.setAttribute('aria-hidden', 'true');
    const record = textElement('div', '', 'songs-record');
    const label = textElement('span', '♡', 'songs-record-label');
    record.append(label);
    turntable.append(record, textElement('div', '', 'songs-tonearm'));

    const player = textElement('div', '', 'songs-player');
    const list = textElement('ul', '', 'songs-tracks');
    const status = textElement('p', '', 'songs-status');
    status.setAttribute('role', 'status');
    const audio = createAudio(songTracks[0].src, songTracks[0].titulo || 'Canción');
    audio.controls = false;
    audio.hidden = true;
    let selected = 0;
    let playRequest = 0;

    const buttons = songTracks.map((track, trackIndex) => {
      const row = textElement('li', '');
      const button = textElement('button', '', 'songs-track');
      button.type = 'button';
      const icon = textElement('span', '', 'songs-track-icon');
      icon.setAttribute('aria-hidden', 'true');
      const credits = textElement('span', '', 'songs-credits');
      credits.append(textElement('span', track.titulo || 'Canción'));
      if (track.artista) credits.append(textElement('span', track.artista, 'songs-artist'));
      button.append(icon, credits);
      button.addEventListener('click', () => playTrack(trackIndex));
      row.append(button);
      list.append(row);
      return button;
    });

    function syncPlayback() {
      const playing = !audio.paused && !audio.ended;
      booth.setAttribute('data-playing', String(playing));
      booth.setAttribute('data-tone', songTracks[selected].tono || '');
      buttons.forEach((button, trackIndex) => {
        const current = selected === trackIndex;
        const pause = current && playing;
        if (current) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
        button.setAttribute('aria-label', `${pause ? 'Pausar' : 'Reproducir'} ${songTracks[trackIndex].titulo || 'canción'}`);
      });
    }

    function playTrack(trackIndex) {
      const request = ++playRequest;
      status.textContent = '';
      if (trackIndex === selected && !audio.paused && !audio.ended) {
        audio.pause();
        return;
      }
      if (trackIndex !== selected) {
        selected = trackIndex;
        audio.src = songTracks[selected].src;
        audio.setAttribute('aria-label', songTracks[selected].titulo || 'Canción');
      }
      syncPlayback();
      audio.play().catch(error => {
        if (activeMedia === audio && request === playRequest && error.name !== 'AbortError') {
          status.textContent = 'No se pudo reproducir la canción.';
        }
      });
    }

    for (const event of ['play', 'pause', 'ended', 'emptied']) audio.addEventListener(event, syncPlayback);
    audio.addEventListener('error', () => {
      if (activeMedia === audio) status.textContent = 'No se pudo reproducir la canción.';
    });
    syncPlayback();
    player.append(list, audio, status);
    booth.append(turntable, player);
    body.append(booth);
  }
  function renderChristmas() {
    dialog.setAttribute('data-christmas', '');
    const stage = textElement('div', '', 'christmas-stage');
    const preview = textElement('div', '', 'christmas-preview');
    const open = textElement('button', '', 'christmas-open');
    open.type = 'button';
    open.setAttribute('aria-controls', 'christmas-letters');
    open.setAttribute('aria-expanded', 'false');

    const envelope = textElement('span', '', 'christmas-envelope');
    envelope.setAttribute('aria-hidden', 'true');
    const flap = textElement('span', '', 'christmas-flap');
    flap.append(textElement('span', '✦', 'christmas-seal'));
    envelope.append(textElement('span', '', 'christmas-pocket'), flap);
    open.append(envelope, textElement('span', 'Abrir la carta', 'christmas-open-label'));
    preview.append(open);

    const letters = textElement('div', '', 'christmas-letters');
    letters.id = 'christmas-letters';
    letters.setAttribute('role', 'region');
    letters.setAttribute('aria-label', 'Carta de Navidad');
    letters.hidden = true;
    letters.tabIndex = -1;
    for (const item of items) {
      const letter = textElement('article', '', 'christmas-letter');
      const ornament = textElement('span', '✦', 'christmas-ornament');
      ornament.setAttribute('aria-hidden', 'true');
      letter.append(ornament);
      if (item.titulo) letter.append(textElement('h3', item.titulo));
      for (const paragraph of item.texto.trim().split(/\n\s*\n/)) {
        letter.append(textElement('p', paragraph));
      }
      letters.append(letter);
    }

    open.addEventListener('click', () => {
      open.setAttribute('aria-expanded', 'true');
      stage.setAttribute('data-opened', '');
      letters.hidden = false;
      letters.focus({ preventScroll: true });
      preview.inert = true;
      dialog.scrollTop = 0;
    });
    stage.append(preview, letters);
    attachSectionMusic(stage, content.musicaNavidad, 'christmas-music', open);
    body.append(stage);
  }
  function attachSectionMusic(container, track, className, startButton) {
    const source = safeSource(track?.src);
    if (!source) return;
    const title = track.titulo || 'Música de fondo';
    const audio = createAudio(source, title);
    audio.controls = false;
    audio.hidden = true;
    audio.loop = true;
    audio.volume = .35;

    const toggle = textElement('button', '', `text-button ${className}`);
    toggle.type = 'button';
    toggle.hidden = Boolean(startButton);
    toggle.title = title;
    const status = textElement('span', '', 'sr-only');
    status.setAttribute('role', 'status');
    function updateToggle() {
      const action = audio.paused ? 'Reproducir' : 'Pausar';
      toggle.textContent = `${action} música`;
      toggle.setAttribute('aria-label', `${action} ${title}`);
    }
    function playTrack(requested = false) {
      status.textContent = '';
      audio.play().catch(error => {
        if (requested && activeMedia === audio && error.name !== 'AbortError') {
          status.textContent = `No se pudo reproducir ${title}.`;
        }
      });
    }
    for (const event of ['play', 'pause', 'error']) audio.addEventListener(event, updateToggle);
    toggle.addEventListener('click', () => {
      if (audio.paused) playTrack(true);
      else audio.pause();
    });
    updateToggle();
    container.append(audio, toggle, status);
    if (startButton) {
      startButton.addEventListener('click', () => {
        toggle.hidden = false;
        playTrack();
      }, { once: true });
    } else playTrack();
  }
  function renderMeaningLetter() {
    dialog.setAttribute('data-meaning', '');
    const stage = textElement('div', '', 'meaning-stage');
    const lights = textElement('div', '', 'meaning-fireflies');
    lights.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 9; i++) lights.append(textElement('span', ''));

    const open = textElement('button', 'Leer la carta', 'meaning-open');
    open.type = 'button';
    open.setAttribute('aria-controls', 'meaning-letters');
    const letters = textElement('div', '', 'meaning-letters');
    letters.id = 'meaning-letters';
    letters.setAttribute('role', 'region');
    letters.setAttribute('aria-label', 'Carta para Xiomara');
    letters.tabIndex = -1;
    letters.hidden = true;
    for (const item of items) {
      const letter = textElement('article', '', 'meaning-letter');
      if (item.titulo) letter.append(textElement('h3', item.titulo));
      for (const paragraph of item.texto.trim().split(/\n\s*\n/)) {
        letter.append(textElement('p', paragraph));
      }
      letters.append(letter);
    }
    open.addEventListener('click', () => {
      stage.setAttribute('data-opened', '');
      open.hidden = true;
      letters.hidden = false;
      letters.focus({ preventScroll: true });
    });
    stage.append(lights, open, letters);
    attachSectionMusic(stage, content.musicaPalabras, 'meaning-music', open);
    body.append(stage);
  }
  function drawJourneyRabbit(canvas) {
    const figure = window.GalaxyShapes?.rabbit(1300);
    if (!figure) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff3cc';
    ctx.shadowColor = '#e9cbff';
    ctx.shadowBlur = 4;
    const { positions, colors } = figure;
    for (let i = 0; i < positions.length; i += 3) {
      ctx.globalAlpha = .25 + colors[i] * .65;
      const radius = .55 + colors[i + 2] * .65;
      ctx.beginPath();
      ctx.arc(140 + positions[i] * 60, 173 - positions[i + 1] * 42, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  function renderJourney() {
    dialog.setAttribute('data-journey', '');
    const stops = [
      {
        key: 'door', title: 'La puerta azul', image: 'universo-puerta.jpg',
        reference: 'Por Coraline. Quise hacerte una puerta que también escondiera un mundo del otro lado.',
        action: 'Abrir la puerta', next: 'Ir al puente'
      },
      {
        key: 'bridge', title: 'El puente de los ositos', image: 'universo-puente.jpg',
        reference: 'Como en nuestra foto de Roblox, bajo los árboles rosados y con los gorritos de osito.',
        action: 'Encender los faroles', next: 'Ir al jardín'
      },
      {
        key: 'garden', title: 'El jardín del conejito', image: 'universo-conejito.jpg',
        reference: '¿Te acordás del conejito de Tus gustos? Él te lleva hasta una nota para vos.',
        action: 'Seguir al conejito', next: 'Volver al comienzo'
      }
    ];
    const stage = textElement('section', '', 'journey-stage');
    const landscapes = textElement('div', '', 'journey-landscapes');
    landscapes.setAttribute('aria-hidden', 'true');
    for (const stop of stops) {
      const image = textElement('img', '', `journey-landscape journey-landscape-${stop.key}`);
      image.src = `assets/decor/${stop.image}`;
      image.alt = '';
      landscapes.append(image);
    }

    const art = textElement('div', '', 'journey-art');
    art.setAttribute('aria-hidden', 'true');
    const doorway = textElement('div', '', 'journey-doorway');
    doorway.append(textElement('div', '', 'journey-door'));
    const lanterns = textElement('div', '', 'journey-lanterns');
    const trail = textElement('div', '', 'journey-trail');
    for (let i = 0; i < 6; i++) {
      lanterns.append(textElement('span', ''));
      trail.append(textElement('span', ''));
    }
    const rabbit = textElement('canvas', '', 'journey-rabbit');
    rabbit.width = 280;
    rabbit.height = 270;
    drawJourneyRabbit(rabbit);
    art.append(doorway, lanterns, trail, rabbit);

    const panel = textElement('div', '', 'journey-panel');
    const progress = textElement('p', '', 'journey-progress');
    const heading = textElement('h3', '', 'journey-heading');
    heading.tabIndex = -1;
    const reference = textElement('p', '', 'journey-reference');
    reference.id = 'journey-reference';
    heading.setAttribute('aria-describedby', reference.id);
    const note = textElement('blockquote', 'Gracias por hacer tan bonitos los ratos que compartimos, Xio.', 'journey-note');
    const actions = textElement('div', '', 'journey-actions');
    const back = textElement('button', 'Volver', 'journey-back');
    const act = textElement('button', '', 'journey-button');
    const next = textElement('button', '', 'journey-button');
    back.type = act.type = next.type = 'button';
    actions.append(act, next, back);
    panel.append(progress, heading, reference, note, actions);
    stage.append(landscapes, art, panel);
    let current = 0;

    function showStop(index, focusHeading = false) {
      current = index;
      const stop = stops[current];
      stage.setAttribute('data-stop', stop.key);
      stage.removeAttribute('data-active');
      progress.textContent = `${current + 1} de ${stops.length}`;
      heading.textContent = stop.title;
      reference.textContent = stop.reference;
      act.textContent = stop.action;
      next.textContent = stop.next;
      act.hidden = false;
      next.hidden = note.hidden = true;
      back.hidden = current === 0;
      if (focusHeading) heading.focus({ preventScroll: true });
    }
    act.addEventListener('click', () => {
      stage.setAttribute('data-active', '');
      next.hidden = false;
      if (current === stops.length - 1) {
        note.hidden = false;
        note.tabIndex = -1;
        note.focus({ preventScroll: true });
      } else next.focus({ preventScroll: true });
      act.hidden = true;
    });
    next.addEventListener('click', () => showStop((current + 1) % stops.length, true));
    back.addEventListener('click', () => showStop(current - 1, true));
    showStop(0);
    body.append(stage);
    attachSectionMusic(stage, content.musicaViaje, 'journey-music');
  }
  const familyPhotos = (Array.isArray(content.familia?.fotos) ? content.familia.fotos : [])
    .filter(photo => safeSource(photo?.src));
  const familyAudioSource = safeSource(content.familia?.audio);
  const familySong = content.familia?.cancion;
  const familySongSource = safeSource(familySong?.src);

  function renderFamily() {
    dialog.setAttribute('data-family', '');
    const view = textElement('div', '', 'family-view');
    const stage = textElement('div', '', 'family-stage');
    const featured = textElement('figure', '', 'family-featured');
    const leftPrint = textElement('img', '', 'family-side family-side-left');
    const rightPrint = textElement('img', '', 'family-side family-side-right');
    leftPrint.alt = rightPrint.alt = '';
    leftPrint.hidden = rightPrint.hidden = familyPhotos.length < 3;
    stage.append(leftPrint, rightPrint, featured);

    const makeButton = (label, className) => {
      const button = textElement('button', '', className);
      button.type = 'button';
      button.setAttribute('aria-label', label);
      return button;
    };
    const dock = textElement('div', '', 'family-dock');
    const strip = textElement('div', '', 'family-strip');
    strip.setAttribute('role', 'group');
    strip.setAttribute('aria-label', 'Fotos de familia');
    const previous = makeButton('Foto anterior', 'family-arrow family-prev');
    const next = makeButton('Siguiente foto', 'family-arrow family-next');
    previous.hidden = next.hidden = familyPhotos.length < 2;
    const toolbar = textElement('div', '', 'family-toolbar');
    const count = textElement('span', '', 'family-count');
    count.setAttribute('aria-live', 'polite');
    toolbar.append(count);

    let selected = 0;
    let currentPrint = null;
    const thumbs = familyPhotos.map((photo, photoIndex) => {
      const thumb = makeButton(`Ver foto ${photoIndex + 1}`, 'family-thumb');
      const image = textElement('img', '');
      image.alt = '';
      image.src = photo.src;
      image.decoding = 'async';
      thumb.append(image);
      thumb.addEventListener('click', () => selectPhoto(photoIndex));
      return thumb;
    });
    strip.append(...thumbs);

    const wrap = photoIndex => (photoIndex + familyPhotos.length) % familyPhotos.length;
    function selectPhoto(photoIndex) {
      const nextIndex = wrap(photoIndex);
      if (currentPrint && nextIndex === selected) return;
      featured.setAttribute('data-turn', photoIndex < selected ? 'previous' : 'next');
      selected = nextIndex;
      const photo = familyPhotos[selected];
      const previousPrint = currentPrint;
      const image = textElement('img', '', 'family-print-current');
      image.alt = photo.descripcion || `Foto familiar ${selected + 1}`;
      image.src = photo.src;
      image.draggable = false;
      currentPrint = image;
      if (previousPrint && !reducedMotion.matches) {
        previousPrint.className = 'family-print-leaving';
        previousPrint.alt = '';
        previousPrint.setAttribute('aria-hidden', 'true');
        previousPrint.addEventListener('animationend', () => previousPrint.remove(), { once: true });
        featured.replaceChildren(image, previousPrint);
      } else {
        featured.replaceChildren(image);
      }
      if (!leftPrint.hidden) {
        leftPrint.src = familyPhotos[wrap(selected - 1)].src;
        rightPrint.src = familyPhotos[wrap(selected + 1)].src;
      }
      count.textContent = `${selected + 1} de ${familyPhotos.length}`;
      thumbs.forEach((thumb, thumbIndex) => {
        if (thumbIndex === selected) thumb.setAttribute('aria-current', 'true');
        else thumb.removeAttribute('aria-current');
      });
      const activeThumb = thumbs[selected];
      if (strip.scrollWidth > strip.clientWidth) {
        strip.scrollLeft = activeThumb.offsetLeft - (strip.clientWidth - activeThumb.offsetWidth) / 2;
      }
    }

    previous.addEventListener('click', () => selectPhoto(selected - 1));
    next.addEventListener('click', () => selectPhoto(selected + 1));
    view.addEventListener('keydown', event => {
      if (familyPhotos.length < 2 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      selectPhoto(selected + (event.key === 'ArrowRight' ? 1 : -1));
    });

    let swipeStart = null;
    stage.addEventListener('pointerdown', event => {
      if (event.pointerType === 'touch') swipeStart = { x: event.clientX, y: event.clientY };
    });
    stage.addEventListener('pointercancel', () => { swipeStart = null; });
    stage.addEventListener('pointerup', event => {
      if (!swipeStart) return;
      const x = event.clientX - swipeStart.x, y = event.clientY - swipeStart.y;
      swipeStart = null;
      if (familyPhotos.length > 1 && Math.abs(x) > 45 && Math.abs(x) > Math.abs(y)) {
        selectPhoto(selected + (x < 0 ? 1 : -1));
      }
    });

    dock.append(previous, strip, next, toolbar);
    view.append(stage, dock);
    body.append(view);
    selectPhoto(0);

    const familySongTitle = familySong?.titulo || 'Canción de familia';
    const tracks = [
      { src: familyAudioSource, title: 'Audio de familia', label: 'audio' },
      { src: familySongSource, title: familySongTitle, label: 'canción' }
    ].filter(track => track.src);
    if (!tracks.length) return;
    let trackIndex = 0;
    const audio = createAudio(tracks[0].src, tracks[0].title);
    audio.controls = false;
    const toggle = textElement('button', 'Reproducir audio', 'family-audio');
    toggle.type = 'button';
    const skip = textElement('button', 'Saltar audio y escuchar canción', 'family-skip-audio');
    skip.type = 'button';
    const status = textElement('span', '', 'family-audio-status');
    status.setAttribute('role', 'status');
    toolbar.append(toggle, skip, status, audio);
    const updateAudio = () => {
      const track = tracks[trackIndex];
      const playing = !audio.paused && !audio.ended;
      const action = playing ? 'Pausar' : 'Reproducir';
      toggle.textContent = `${action} ${track.label}`;
      toggle.title = track.title;
      toggle.setAttribute('aria-label', `${action} ${track.title}`);
      toggle.setAttribute('data-playing', String(playing));
      skip.hidden = trackIndex + 1 >= tracks.length;
    };
    const playAudio = (requested = false) => {
      status.textContent = '';
      audio.play().catch(error => {
        if (requested && activeMedia === audio && error.name !== 'AbortError') {
          status.textContent = 'No se pudo reproducir el audio.';
        }
      });
    };
    function playNextTrack(requested = false) {
      if (activeMedia !== audio || !dialog.open || trackIndex + 1 >= tracks.length) return;
      const track = tracks[++trackIndex];
      audio.src = track.src;
      audio.setAttribute('aria-label', track.title);
      if (document.activeElement === skip) toggle.focus({ preventScroll: true });
      updateAudio();
      playAudio(requested);
    }
    for (const event of ['play', 'pause', 'ended']) audio.addEventListener(event, updateAudio);
    audio.addEventListener('ended', () => playNextTrack());
    skip.addEventListener('click', () => playNextTrack(true));
    toggle.addEventListener('click', () => { if (audio.paused || audio.ended) playAudio(true); else audio.pause(); });
    updateAudio();
    playAudio();
  }
  function renderCoca() {
    dialog.setAttribute('data-coca', '');
    const art = textElement('div', '', 'coca-art');
    art.id = 'coca-art';
    const can = textElement('img', '', 'coca-can');
    can.src = 'assets/decor/coca-cola.png';
    can.alt = 'Una lata roja de Coca-Cola cubierta de gotitas.';
    const bubbles = textElement('div', '', 'coca-bubbles');
    bubbles.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 7; i++) bubbles.append(textElement('span', ''));
    const toast = textElement('div', '', 'coca-toast');
    toast.hidden = true;
    const portrait = textElement('img', '', 'coca-bojack');
    portrait.src = 'assets/decor/brindis-bojack.png';
    portrait.alt = 'Silueta de BoJack Horseman tomando de una botella bajo un cielo estrellado.';
    const shot = textElement('span', '', 'coca-shot');
    shot.setAttribute('aria-hidden', 'true');
    toast.append(portrait, shot);
    art.append(bubbles, can, toast);

    const copy = textElement('div', '', 'coca-copy');
    const invitation = 'Tómese una coquita y comparta un shot con BoJack Horseman.';
    const message = textElement('p', invitation, 'coca-message');
    message.setAttribute('aria-live', 'polite');
    const action = textElement('button', 'Brindar con BoJack', 'coca-action');
    action.type = 'button';
    action.setAttribute('aria-controls', art.id);
    action.addEventListener('click', () => {
      const showToast = toast.hidden;
      toast.hidden = !showToast;
      can.hidden = bubbles.hidden = showToast;
      if (showToast) art.setAttribute('data-toast', '');
      else art.removeAttribute('data-toast');
      message.textContent = showToast ? '¡Salud, Xio!' : invitation;
      action.textContent = showToast ? 'Volver a la Coca' : 'Brindar con BoJack';
    });
    copy.append(message, action);
    body.append(copy, art);
  }
  function render() {
    disposeMedia();
    controls.hidden = true;
    if (currentSection === 'viaje') { renderJourney(); return; }
    if (currentSection === 'coca') { renderCoca(); return; }
    if (currentSection === 'videos' && dedicationTracks.length) {
      renderDedication(); return;
    }
    if (currentSection === 'canciones' && songTracks.length) {
      renderSongs(); return;
    }
    if (currentSection === 'historia' && familyPhotos.length) {
      renderFamily();
      if (!items.length) return;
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
    if (currentSection === 'motivos') { renderSerenade(); return; }
    if (currentSection === 'poemas') { renderChristmas(); return; }
    if (currentSection === 'palabras') { renderMeaningLetter(); return; }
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
    if (name !== 'fotos' || preview || !scene?.enterPhotoGalaxy) recordSectionVisit(name);
  }
  function showDialog(title) {
    $('dialog-title').textContent = title;
    $('dialog-kicker').textContent = (currentSection === 'motivos' && items.length) || currentSection === 'canciones'
      ? 'Para Xio' : content.brand || 'Nuestro espacio';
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
  function updatePhotoMusic() {
    photoMusicToggle.textContent = `${photoMusic.paused ? 'Reproducir' : 'Pausar'} ${photoMusicTitle}`;
  }
  async function playPhotoMusic(requested = false) {
    try { await photoMusic.play(); }
    catch (error) {
      if (requested && scene?.mode === 'photos' && error.name !== 'AbortError') {
        $('status').textContent = `No se pudo reproducir ${photoMusicTitle}.`;
      }
    }
    updatePhotoMusic();
  }
  function requestOpen(name, trigger) {
    if (name === 'videos' && visitedSections.size < requiredVisits.size) {
      audioLockStatus.hidden = false;
      audioLockStatus.textContent = `🔒 Audio · ${visitedSections.size}/${requiredVisits.size} tarjetas vistas. Visitá las demás para abrirlo.`;
      return;
    }
    audioLockStatus.hidden = true;
    // Inicia el portal en el mismo gesto que autoriza reproducir la canción.
    if (name === 'gustos' && content.gustos?.length) { openSky(trigger); return; }
    if (name === 'videos' && dedicationTracks.length) { openSection(name, trigger); return; }
    if (name === 'historia' && familyPhotos.length) { openSection(name, trigger); return; }
    const message = name === 'detalles' && Array.isArray(content.detalles)
      ? content.detalles.find(item => typeof item?.texto === 'string' && item.texto.trim())
      : null;
    const show = () => message ? openApology(trigger, message) : openSection(name, trigger);
    if (scene?.focusCard) scene.focusCard(name, show);
    else show();
  }
  updateAudioLock();
  shortcuts.forEach(button => button.addEventListener('click', () => requestOpen(button.dataset.section, button)));
  $('enter-button').addEventListener('click', () => {
    $('start-overlay').hidden = true; scene?.start();
    if (musicSource && music.paused) playMusic();
  });
  if (scene) scene.onSelect = name => requestOpen(name, shortcuts.find(button => button.dataset.section === name));
  if (scene) {
    scene.onWorldChange = (mode, destination) => {
      const photos = mode === 'photos', portal = mode === 'portal';
      if (!photos && photoMusicSource) photoMusic.pause();
      if (portal) {
        if (destination === 'photos') resumeMainMusicAfterGarden = !music.paused;
        music.pause(); updateMusic();
        if (portalSource && !reducedMotion.matches) {
          portalAudio.currentTime = 0;
          portalAudio.play().catch(() => scene.portalAudioFinished?.(false));
        } else scene.portalAudioFinished?.(false);
      } else {
        portalAudio.pause();
        if (photos) {
          recordSectionVisit('fotos');
          music.pause();
          if (photoMusicSource) {
            photoMusic.currentTime = 0;
            playPhotoMusic();
          }
        }
        if (mode === 'main' && resumeMainMusicAfterGarden) { resumeMainMusicAfterGarden = false; playMusic(); }
      }
      $('music-toggle').hidden = !musicSource || mode !== 'main';
      $('photo-hud').hidden = !photos; $('portal-overlay').hidden = !portal;
      $('figure-name').hidden = mode !== 'main'; $('card-shortcuts').hidden = mode !== 'main';
      $('orbit-controls').hidden = portal; $('scene-hint').hidden = portal;
      $('motion-toggle').disabled = portal;
      $('brand-name').textContent = photos ? 'Jardín de recuerdos' : content.brand || 'Nuestro universo';
      $('portal-label').textContent = destination === 'main' ? 'Volviendo a nuestro universo' : 'Cruzando hacia los recuerdos';
      const hasPhotos = Array.isArray(content.fotos) && content.fotos.some(item => item && safeSource(item.src));
      openRecall.hidden = !hasPhotos;
      $('photo-galaxy-caption').textContent = hasPhotos ? 'Toca una fotografía para verla de cerca' : 'Las fotografías aparecerán aquí cuando estén listas';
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
  openRecall.addEventListener('click', () => scene?.focusPhoto(0));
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
  body.addEventListener('pointerdown', event => {
    touch = event.target.tagName === 'IMG' && !(currentSection === 'historia' && familyPhotos.length)
      ? { x: event.clientX, y: event.clientY } : null;
  });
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
  const photoMusicSource = safeSource(content.musicaRecuerdos?.src);
  const photoMusicTitle = content.musicaRecuerdos?.titulo || 'música de Recuerdos';
  if (portalSource) {
    portalAudio.src = portalSource; portalAudio.volume = .8;
    portalAudio.addEventListener('ended', () => scene?.portalAudioFinished?.(true));
    portalAudio.addEventListener('error', () => scene?.portalAudioFinished?.(false));
  }
  if (photoMusicSource) {
    photoMusic.src = photoMusicSource;
    photoMusic.volume = .4;
    photoMusicToggle.hidden = false;
    photoMusicToggle.addEventListener('click', () => {
      if (photoMusic.paused) playPhotoMusic(true);
      else photoMusic.pause();
    });
    for (const event of ['play', 'pause', 'error']) photoMusic.addEventListener(event, updatePhotoMusic);
    updatePhotoMusic();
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
