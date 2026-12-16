const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');

function setup(content, withScene = false, viewport = {}) {
  let document;
  const drawing = new Proxy({}, { get: (_, key) => key.startsWith('create') ? () => ({ addColorStop() {} }) : () => {} });
  class Element {
    constructor(tag = 'div') { this.tagName = tag.toUpperCase(); this.children = []; this.attrs = {}; this.listeners = {}; this.style = {}; this.dataset = {}; this.paused = true; this.hidden = false; this.textContent = ''; }
    append(...nodes) { this.children.push(...nodes); }
    replaceChildren(...nodes) { this.children = nodes; }
    setAttribute(key, value) { this.attrs[key] = value; }
    removeAttribute(key) { delete this.attrs[key]; if (key === 'src') this.src = ''; }
    addEventListener(name, callback) { (this.listeners[name] ||= []).push(callback); }
    removeEventListener() {}
    emit(name, extra = {}) { return Promise.all((this.listeners[name] || []).map(fn => fn({ target: this, preventDefault() {}, ...extra }))); }
    querySelector() { return this.icon ||= new Element('path'); }
    closest() { return this.tagName === 'BUTTON' ? this : null; }
    focus() { document.activeElement = this; }
    showModal() { this.open = true; }
    close() { this.open = false; this.emit('close'); }
    getBoundingClientRect() { return { left: 500, top: 100, width: 600, height: 550, right: 1100, bottom: 650 }; }
    getContext() { return drawing; }
    setPointerCapture() {}
    async play() { this.paused = false; this.emit('play'); }
    pause() { this.paused = true; this.emit('pause'); }
    load() { this.loads = (this.loads || 0) + 1; }
  }
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const ids = Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(x => [x[1], new Element()]));
  ids['interests-sky'].hidden = true;
  ids['sky-ascent'].hidden = true;
  ids['apology-letter'].hidden = true;
  ids.music.tagName = 'AUDIO';
  const buttons = [...html.matchAll(/data-section="([^"]+)"/g)].map(([, name]) => {
    const button = new Element('button');
    button.dataset.section = name;
    return button;
  });
  document = { body: new Element('body'), baseURI: viewport.baseURI || 'http://localhost/', activeElement: buttons[0], hidden: false,
    getElementById: id => ids[id], querySelectorAll: () => buttons, createElement: tag => new Element(tag), listeners: {},
    addEventListener(name, callback) { this.listeners[name] = callback; }, removeEventListener() {} };
  let nextFrame = 1;
  const frames = new Map();
  const universe = { paused: false, roses: true, start() {}, setPaused(value) { this.paused = value; }, setRoses(value) { this.roses = value; }, rotate() {} };
  const window = { SITE_CONTENT: content, Universe: universe, innerWidth: viewport.width || 1400, innerHeight: viewport.height || 900, devicePixelRatio: 2, addEventListener() {}, removeEventListener() {} };
  window.localStorage = viewport.storage;
  if (viewport.audioUnlocked) {
    window.localStorage = { getItem: () => JSON.stringify(buttons.map(button => button.dataset.section)) };
  }
  const rendered = {};
  const THREE = { ...require('../assets/vendor/three.min.js'), WebGLRenderer: class { setPixelRatio() {} setSize() {} render(scene, camera) { scene.updateMatrixWorld(); camera.updateMatrixWorld(); rendered.scene = scene; rendered.camera = camera; } dispose() {} } };
  const context = vm.createContext({ window, document, THREE, URL, console, matchMedia: () => ({ matches: false, addEventListener() {} }),
    requestAnimationFrame: fn => { const id = nextFrame++; frames.set(id, fn); return id; }, cancelAnimationFrame: id => frames.delete(id) });
  if (withScene) {
    vm.runInContext(fs.readFileSync(path.join(root, 'js/shapes.js'), 'utf8'), context);
    vm.runInContext(fs.readFileSync(path.join(root, 'js/roses.js'), 'utf8'), context);
    vm.runInContext(fs.readFileSync(path.join(root, 'js/portal.js'), 'utf8'), context);
    vm.runInContext(fs.readFileSync(path.join(root, 'js/photo-galaxy.js'), 'utf8'), context);
    vm.runInContext(fs.readFileSync(path.join(root, 'js/scene.js'), 'utf8'), context);
  }
  vm.runInContext(fs.readFileSync(path.join(root, 'js/app.js'), 'utf8'), context);
  return { ids, buttons, document, window, frames, rendered, THREE };
}
const empty = () => ({ historia: [], palabras: [], fotos: [], videos: [], musica: null });

test('Los archivos locales de la música y la dedicatoria están disponibles', () => {
  const context = vm.createContext({ window: {} });
  vm.runInContext(fs.readFileSync(path.join(root, 'js/content.js'), 'utf8'), context);
  for (const key of ['historia', 'planes', 'videos']) assert.equal(context.window.SITE_CONTENT[key].length, 0);
  assert.match(context.window.SITE_CONTENT.detalles[0].texto, /Genuinamente lo siento, mi Xio linda\.$/);
  assert.equal(context.window.SITE_CONTENT.musica.src, 'assets/audio/i-love-you.mp3');
  assert.ok(fs.statSync(path.join(root, context.window.SITE_CONTENT.musica.src)).size > 0);
  assert.equal(context.window.SITE_CONTENT.portalAudio.src, 'assets/audio/kirby-portal.mp3');
  assert.ok(fs.statSync(path.join(root, context.window.SITE_CONTENT.musicaRecuerdos.src)).size > 0);
  const dedication = context.window.SITE_CONTENT.audioDedicatoria;
  for (const track of [dedication, dedication.cancion]) {
    assert.ok(fs.statSync(path.join(root, track.src)).size > 0);
    assert.equal(track.onda.length, 56);
  }
  assert.ok(dedication.cancion.letra.length > 20);
  let previousEnd = 0;
  for (const { inicio, fin, texto } of dedication.cancion.letra) {
    assert.ok(inicio >= previousEnd && fin > inicio && texto.trim());
    previousEnd = fin;
  }
  const videos = fs.readdirSync(path.join(root, 'assets', 'videos'), { recursive: true });
  assert.ok(!videos.some(file => /\.(mp3|mp4|m4a|jpe?g|png|webp)$/i.test(file)));
});
test('Recuerdos crea una tarjeta por cada foto del álbum', () => {
  const context = vm.createContext({ window: {} });
  vm.runInContext(fs.readFileSync(path.join(root, 'js/content.js'), 'utf8'), context);
  const fotos = context.window.SITE_CONTENT.fotos;
  assert.equal(fotos.length, 8);
  for (const photo of fotos) assert.ok(fs.statSync(path.join(root, photo.src)).size > 0);

  const { ids, window, frames, rendered } = setup({ fotos }, true);
  ids['enter-button'].emit('click');
  window.Universe.enterPhotoGalaxy();
  let time = 100;
  for (let i = 0; i < 90; i++) {
    const [id, frame] = frames.entries().next().value;
    frames.delete(id);
    frame(time += 40);
  }
  const cards = rendered.scene.getObjectByName('FloatingPhotos').children;
  assert.equal(cards.length, fotos.length);
  assert.ok(cards.every((card, i) => card.userData.photoIndex === i));
  assert.equal(ids['open-recall'].hidden, false);
  ids['open-recall'].emit('click');
  assert.equal(window.Universe.photoFocused, true);
  assert.equal(ids['photo-focus-count'].textContent, `1 / ${fotos.length}`);
  window.Universe.destroy();
});
test('Recuerdos proyecta imágenes HTML al abrir el sitio desde file://', async () => {
  const fotos = [{ src: 'assets/images/recuerdo-01.jpg', titulo: 'Un ramo de rosas' }];
  const { window, ids, THREE } = setup({ fotos }, true, { baseURI: 'file:///C:/Xio/index.html' });
  const garden = window.PhotoGalaxy.create(THREE, false, fotos);
  const layer = ids['local-photo-layer'];
  const [image] = layer.children;
  const [card] = garden.scene.getObjectByName('FloatingPhotos').children;
  image.naturalWidth = 1280;
  image.naturalHeight = 900;
  await image.emit('load');
  garden.update(0, 16 / 9, 900);
  assert.equal(card.material.map, null);
  assert.equal(card.material.visible, false);
  assert.equal(image.src, fotos[0].src);
  assert.equal(image.hidden, false);
  assert.match(image.style.transform, /^matrix3d\(/);
  const center = card.position.clone().project(garden.camera);
  assert.equal(garden.pick((1 + center.x) * 800, (1 - center.y) * 450, 1600, 900), 0);
  garden.dispose();
  assert.equal(layer.children.length, 0);
  window.Universe.destroy();
});
test('Audio reproduce la voz, cambia a la canción y restaura la música principal', async () => {
  const content = {
    ...empty(),
    musica: { src: 'principal.mp3' },
    audioDedicatoria: {
      titulo: 'Mensaje de voz', src: 'mensaje.ogg', onda: [40, 75],
      cancion: {
        titulo: 'Mi Bello Ángel', src: 'cancion.mp3', onda: [55, 100],
        letra: [{ inicio: 3, fin: 6, texto: 'Primera línea' }, { inicio: 6, fin: 8, texto: 'Segunda línea' }]
      }
    }
  };
  const { ids, buttons } = setup(content, false, { audioUnlocked: true });
  await ids['enter-button'].emit('click');
  ids.music.currentTime = 42;
  await buttons.find(button => button.dataset.section === 'videos').emit('click');
  const [panel] = ids['dialog-body'].children;
  const [, stage, dock] = panel.children;
  const [orb, lyrics, bursts] = stage.children;
  const [, waveform] = orb.children;
  const [title, chapters, audio, , voiceToggle, voiceNote] = dock.children;
  assert.equal(ids['content-dialog'].attrs['data-dedication'], '');
  assert.equal(lyrics.hidden, true);
  await stage.emit('click', { detail: 1, clientX: 520, clientY: 130 });
  assert.equal(bursts.children.length, 1);
  assert.equal(audio.src, 'mensaje.ogg');
  assert.equal(audio.paused, false);
  assert.equal(ids.music.paused, true);
  assert.equal(panel.attrs['data-chapter'], 'voice');
  assert.equal(chapters.children[1].disabled, true);
  assert.equal(audio.controls, false);
  assert.equal(voiceNote.hidden, false);
  await chapters.children[1].emit('click');
  assert.equal(audio.src, 'mensaje.ogg');
  await voiceToggle.emit('click');
  assert.equal(audio.paused, true);
  await voiceToggle.emit('click');
  assert.equal(audio.paused, false);
  audio.currentTime = 4; audio.duration = 8;
  await audio.emit('timeupdate');
  assert.equal(waveform.children[0].attrs['data-passed'], 'true');
  assert.equal(waveform.children[1].attrs['data-passed'], 'false');

  await audio.emit('ended');
  await audio.emit('playing');
  assert.equal(audio.src, 'cancion.mp3');
  assert.equal(audio.paused, false);
  assert.equal(title.textContent, 'Mi Bello Ángel');
  assert.equal(panel.attrs['data-chapter'], 'song');
  assert.equal(panel.attrs['data-playing'], 'true');
  assert.equal(chapters.children[1].attrs['aria-current'], 'step');
  assert.equal(chapters.children[1].disabled, false);
  assert.equal(audio.controls, true);
  assert.equal(voiceToggle.hidden, true);
  assert.equal(voiceNote.hidden, true);
  assert.equal(ids.music.paused, true);
  assert.equal(lyrics.hidden, false);
  audio.currentTime = 6.5;
  await audio.emit('timeupdate');
  assert.equal(lyrics.children[1].textContent, 'Segunda línea');
  audio.currentTime = 4;
  await audio.emit('timeupdate');
  assert.equal(lyrics.children[1].textContent, 'Primera línea');

  await ids['dialog-close'].emit('click');
  assert.equal(ids['content-dialog'].attrs['data-dedication'], undefined);
  assert.equal(audio.paused, true);
  assert.equal(audio.src, '');
  await audio.emit('ended');
  assert.equal(audio.src, '');
  assert.equal(ids.music.paused, false);
  assert.equal(ids.music.currentTime, 42);
});
test('El portal de ascenso abre Tus gustos y cambia de canción sin perder la posición de la música anterior', async () => {
  const context = vm.createContext({ window: {} });
  vm.runInContext(fs.readFileSync(path.join(root, 'js/content.js'), 'utf8'), context);
  const content = context.window.SITE_CONTENT;
  const { ids, buttons, document } = setup(content);
  const shortcut = name => buttons.find(button => button.dataset.section === name);
  await ids['enter-button'].emit('click');
  ids.music.currentTime = 27.5;
  await shortcut('gustos').emit('click');
  assert.equal(ids['sky-ascent'].hidden, false);
  assert.equal(ids['scene-area'].inert, true);
  const skyAudio = ids['sky-audio'], skyDisc = ids['sky-disc'];
  assert.equal(content.disco.titulo, 'nuts');
  assert.equal(content.disco.src, 'assets/audio/nuts.mp3');
  assert.equal(skyAudio.src, content.disco.src);
  assert.equal(ids['sky-disc-cover'].src, content.disco.portada);
  assert.ok(fs.statSync(path.join(root, skyAudio.src)).size > 0);
  assert.equal(skyAudio.paused, false);
  assert.equal(ids.music.paused, true);
  await skyAudio.emit('playing');
  assert.equal(skyDisc.attrs['data-playing'], 'true');
  await ids['sky-ascent'].emit('animationend');
  assert.equal(ids['interests-sky'].hidden, false);
  assert.equal(ids['interests-sky'].inert, false);
  const images = ids['sky-images'].children;
  assert.equal(images.length, 11);
  assert.equal(images[2].children[0].src, 'assets/gustos/kirby-ramo.png');
  assert.deepEqual(images.slice(8).map(photo => photo.children[1].textContent), ['BoJack Horseman', 'Hello Kitty', 'Ositos abrazados']);
  assert.deepEqual(images.slice(0, 2).map(photo => photo.children[1].textContent), ['Alice in Borderland', 'Coraline']);
  for (const photo of images) assert.ok(fs.existsSync(path.join(root, photo.children[0].src)));
  const field = ids['sky-field'];
  field.clientWidth = 1000; field.clientHeight = 700;
  images[0].offsetLeft = 350; images[0].offsetTop = 84;
  await ids['sky-zoom-in'].emit('click');
  assert.equal(ids['sky-zoom-level'].textContent, '110%');
  assert.match(images[0].style.transform, /scale\(1\.1\)$/);
  await ids['sky-zoom-out'].emit('click');
  assert.equal(ids['sky-zoom-level'].textContent, '100%');
  assert.equal(images[0].style.transform, '');
  await field.emit('pointerdown', { isPrimary: true, button: 0, pointerId: 1, clientX: 200, clientY: 180 });
  await field.emit('pointermove', { pointerId: 1, clientX: 282, clientY: 212 });
  await field.emit('pointerup', { pointerId: 1 });
  assert.match(images[0].style.transform, /^translate\(.*\) scale\(/);
  await images[0].emit('click', { detail: 1 });
  assert.notEqual(ids['sky-viewer'].open, true, 'Terminar de arrastrar no abre la imagen');
  await images[0].emit('click');
  assert.equal(ids['sky-viewer'].open, true);
  assert.equal(ids['sky-viewer'].attrs['aria-label'], 'Alice in Borderland');
  assert.equal(ids['sky-viewer-image'].src, images[0].children[0].src);
  assert.notEqual(ids['content-dialog'].open, true);
  await ids['sky-viewer-close'].emit('click');
  assert.equal(ids['sky-viewer'].open, false);
  assert.equal(document.activeElement, images[0]);
  assert.equal(ids['interests-sky'].hidden, false);
  assert.equal(skyAudio.paused, false, 'Ver una foto no interrumpe la canción');
  skyAudio.currentTime = 14;
  await skyDisc.emit('click');
  assert.equal(skyAudio.paused, true);
  assert.equal(skyDisc.attrs['data-playing'], 'false');
  assert.equal(skyDisc.attrs['aria-label'], 'Reproducir canción');
  assert.equal(ids.music.paused, true);
  await skyDisc.emit('click');
  assert.equal(skyAudio.paused, false);
  assert.equal(skyAudio.currentTime, 14);
  await ids['sky-return'].emit('click');
  assert.equal(ids['interests-sky'].hidden, true);
  assert.equal(ids['scene-area'].inert, false);
  assert.equal(skyAudio.paused, true);
  assert.equal(ids.music.paused, false);
  assert.equal(ids.music.currentTime, 27.5);

  ids.music.pause();
  await shortcut('gustos').emit('click');
  assert.equal(skyAudio.currentTime, 0);
  await ids['sky-return'].emit('click');
  assert.equal(ids.music.paused, true, 'La música que ya estaba pausada sigue pausada');
});
test('El disco muestra un error si el MP3 no se puede reproducir', async () => {
  const content = { ...empty(), gustos: [[{ titulo: 'Kirby', src: 'kirby.jpg' }]], disco: { src: 'right-here.mp3' } };
  const { ids, buttons } = setup(content);
  ids['sky-audio'].play = async () => { throw Error('Archivo ausente'); };
  await buttons.find(button => button.dataset.section === 'gustos').emit('click');
  await new Promise(setImmediate);
  assert.equal(ids.status.textContent, 'No se pudo reproducir la canción.');
});
test('La canción empieza al entrar al universo y se puede pausar o reanudar', async () => {
  const context = vm.createContext({ window: {} });
  vm.runInContext(fs.readFileSync(path.join(root, 'js/content.js'), 'utf8'), context);
  const { ids } = setup(context.window.SITE_CONTENT);
  assert.equal(ids.music.paused, true, 'No reproduce sin una interacción del usuario');
  assert.equal(ids.music.src, 'assets/audio/i-love-you.mp3');
  assert.equal(ids['music-toggle'].hidden, false);
  ids['enter-button'].emit('click'); await Promise.resolve();
  assert.equal(ids.music.paused, false);
  assert.equal(ids['music-toggle'].textContent, 'Pausar música');
  ids['music-toggle'].emit('click'); assert.equal(ids.music.paused, true);
  ids['music-toggle'].emit('click'); await Promise.resolve(); assert.equal(ids.music.paused, false);
});
test('Todas las secciones vacías abren, cierran y restauran el foco', () => {
  const { ids, buttons, document } = setup(empty(), false, { audioUnlocked: true });
  for (const button of buttons.filter(button => !['viaje', 'coca'].includes(button.dataset.section))) {
    button.emit('click');
    assert.equal(ids['content-dialog'].open, true);
    assert.equal(ids['dialog-body'].children[0].className, 'empty-state');
    ids['dialog-close'].emit('click');
    assert.equal(ids['content-dialog'].open, false);
    assert.equal(document.activeElement, button);
    assert.equal(document.body.style.overflow, '');
  }
});
test('Audio cuenta cada tarjeta una vez y se desbloquea después de las diez visitas', async () => {
  let saved;
  const storage = { getItem: () => saved, setItem: (_, value) => { saved = value; } };
  const { ids, buttons } = setup(empty(), false, { storage });
  const audio = buttons.find(button => button.dataset.section === 'videos');
  const others = buttons.filter(button => button !== audio);
  await audio.emit('click');
  assert.notEqual(ids['content-dialog'].open, true);
  assert.match(ids['audio-lock-status'].textContent, /0\/10/);

  async function visit(button) {
    await button.emit('click');
    await ids['dialog-close'].emit('click');
  }
  await visit(others[0]);
  await visit(others[0]);
  assert.match(audio.textContent, /1\/10/);
  await audio.emit('click');
  assert.notEqual(ids['content-dialog'].open, true);
  for (const button of others.slice(1)) await visit(button);
  assert.equal(audio.textContent, 'Audio');
  assert.equal(audio.attrs['aria-disabled'], undefined);
  await audio.emit('click');
  assert.equal(ids['dialog-title'].textContent, 'Audio');
  assert.equal(ids['content-dialog'].open, true);

  const reloaded = setup(empty(), false, { storage });
  assert.equal(reloaded.buttons.find(button => button.dataset.section === 'videos').textContent, 'Audio');
});
test('Una Coca pa’l camino alterna entre la lata y el brindis con BoJack', async () => {
  const { ids, buttons, document } = setup(empty());
  const card = buttons.find(button => button.dataset.section === 'coca');
  await card.emit('click');
  assert.equal(ids['dialog-title'].textContent, 'Una Coca pa’l camino');
  assert.equal(ids['content-dialog'].attrs['data-coca'], '');
  const [copy, art] = ids['dialog-body'].children;
  const [message, action] = copy.children;
  const [, can, toast] = art.children;
  assert.equal(message.textContent, 'Tómese una coquita y comparta un shot con BoJack Horseman.');
  assert.ok(fs.statSync(path.join(root, can.src)).size > 0);
  assert.equal(toast.children[0].src, 'assets/decor/brindis-bojack.png');
  assert.ok(fs.statSync(path.join(root, toast.children[0].src)).size > 0);
  assert.equal(toast.hidden, true);
  await action.emit('click');
  assert.equal(can.hidden, true);
  assert.equal(toast.hidden, false);
  assert.equal(message.textContent, '¡Salud, Xio!');
  await action.emit('click');
  assert.equal(can.hidden, false);
  assert.equal(toast.hidden, true);
  await ids['dialog-close'].emit('click');
  assert.equal(ids['content-dialog'].attrs['data-coca'], undefined);
  assert.equal(document.activeElement, card);
});
test('En cualquier universo revela la nota tras recorrer la puerta, el puente y el jardín', async () => {
  const context = vm.createContext({ window: {} });
  vm.runInContext(fs.readFileSync(path.join(root, 'js/content.js'), 'utf8'), context);
  const content = context.window.SITE_CONTENT;
  assert.ok(fs.statSync(path.join(root, content.musicaViaje.src)).size > 0);
  const { ids, buttons, document } = setup(content);
  const card = buttons.find(button => button.dataset.section === 'viaje');
  await ids['enter-button'].emit('click');
  await card.emit('click');
  assert.equal(ids['dialog-title'].textContent, 'En cualquier universo');
  const [stage] = ids['dialog-body'].children;
  const [landscapes, , panel, audio, musicToggle] = stage.children;
  assert.equal(audio.src, content.musicaViaje.src);
  assert.equal(audio.paused, false);
  assert.equal(ids.music.paused, true);
  for (const image of landscapes.children) assert.ok(fs.statSync(path.join(root, image.src)).size > 0);
  const [progress, heading, reference, note, actions] = panel.children;
  const [act, next, back] = actions.children;
  assert.equal(progress.textContent, '1 de 3');
  assert.match(reference.textContent, /Coraline/);
  assert.equal(next.hidden, true);
  assert.equal(back.hidden, true);
  await act.emit('click');
  assert.equal(stage.attrs['data-active'], '');
  assert.equal(document.activeElement, next);
  await next.emit('click');
  assert.equal(heading.textContent, 'El puente de los ositos');
  assert.match(reference.textContent, /Roblox/);
  assert.equal(stage.children[3], audio);
  assert.equal(audio.paused, false);
  assert.equal(next.hidden, true);
  await act.emit('click');
  await next.emit('click');
  assert.equal(heading.textContent, 'El jardín del conejito');
  assert.match(reference.textContent, /Tus gustos/);
  assert.equal(note.hidden, true);
  await act.emit('click');
  assert.equal(note.hidden, false);
  assert.match(note.textContent, /compartimos, Xio\.$/);
  await next.emit('click');
  assert.equal(progress.textContent, '1 de 3');
  assert.equal(note.hidden, true);
  await musicToggle.emit('click');
  assert.equal(audio.paused, true);
  await ids['dialog-close'].emit('click');
  assert.equal(document.activeElement, card);
  assert.equal(audio.src, '');
  assert.equal(ids.music.paused, false);
});
test('El texto personal se muestra literalmente y no se interpreta como HTML', () => {
  const content = empty(); content.palabras = [{ titulo: 'Carta', texto: '<img src=x onerror=alert(1)>\nSegundo párrafo' }];
  const { ids, buttons } = setup(content); buttons.find(button => button.dataset.section === 'palabras').emit('click');
  const [, open, letters] = ids['dialog-body'].children[0].children;
  open.emit('click');
  assert.equal(letters.children[0].children[1].textContent, content.palabras[0].texto);
});
test('Lo que significas para mí abre la carta con Nuestra Felicidad', async () => {
  const context = vm.createContext({ window: {} });
  vm.runInContext(fs.readFileSync(path.join(root, 'js/content.js'), 'utf8'), context);
  const content = context.window.SITE_CONTENT;
  assert.ok(fs.statSync(path.join(root, content.musicaPalabras.src)).size > 0);
  const { ids, buttons, document } = setup(content);
  const card = buttons.find(button => button.dataset.section === 'palabras');
  await ids['enter-button'].emit('click');
  await card.emit('click');
  assert.equal(ids['content-dialog'].attrs['data-meaning'], '');
  const [, open, letters, audio, toggle] = ids['dialog-body'].children[0].children;
  assert.equal(letters.hidden, true);
  assert.equal(audio.paused, true);
  await open.emit('click');
  assert.equal(letters.hidden, false);
  assert.equal(document.activeElement, letters);
  assert.equal(audio.src, content.musicaPalabras.src);
  assert.equal(audio.paused, false);
  assert.equal(ids.music.paused, true);
  assert.equal(toggle.attrs['aria-label'], 'Pausar Nuestra Felicidad');
  await ids['dialog-close'].emit('click');
  assert.equal(audio.src, '');
  assert.equal(audio.paused, true);
  assert.equal(ids.music.paused, false);
  assert.equal(document.activeElement, card);
});
test('Nuestras canciones cambia de pista y restaura la música principal al cerrar', async () => {
  const context = vm.createContext({ window: {} });
  vm.runInContext(fs.readFileSync(path.join(root, 'js/content.js'), 'utf8'), context);
  const content = context.window.SITE_CONTENT;
  const { ids, buttons, document } = setup(content);
  const card = buttons.find(button => button.dataset.section === 'canciones');
  await ids['enter-button'].emit('click');
  await card.emit('click');
  assert.equal(ids['dialog-title'].textContent, 'Te amo como en nuestras canciones');
  const [booth] = ids['dialog-body'].children;
  const [, player] = booth.children;
  const [list, audio] = player.children;
  assert.deepEqual(list.children.map(row => row.children[0].children[1].children[0].textContent), [
    'Right Here', 'Otra Vez Te Soñé', 'Pastel Con Nutella', 'Star Shopping', '¿Hasta Dónde Te Quiero?', 'Æternum',
    'Berlin', 'Por Esos Ojos'
  ]);
  for (const track of content.canciones) assert.ok(fs.statSync(path.join(root, track.src)).size > 0);
  assert.equal(audio.controls, false);
  assert.equal(audio.hidden, true);
  assert.equal(booth.attrs['data-tone'], 'lavanda');
  const [second] = list.children[1].children;
  await second.emit('click');
  assert.equal(audio.src, content.canciones[1].src);
  assert.equal(booth.attrs['data-playing'], 'true');
  assert.equal(booth.attrs['data-tone'], 'rosa');
  assert.equal(ids.music.paused, true);
  await second.emit('click');
  assert.equal(booth.attrs['data-playing'], 'false');
  assert.equal(booth.attrs['data-tone'], 'rosa');
  const [last] = list.children[7].children;
  await last.emit('click');
  assert.equal(audio.src, content.canciones[7].src);
  assert.equal(booth.attrs['data-tone'], 'dorado');
  await ids['dialog-close'].emit('click');
  assert.equal(audio.src, '');
  assert.equal(ids.music.paused, false);
  assert.equal(document.activeElement, card);
});
test('El botón 111 muestra el tatuaje sin pausar el audio', async () => {
  const context = vm.createContext({ window: {} });
  vm.runInContext(fs.readFileSync(path.join(root, 'js/content.js'), 'utf8'), context);
  const content = context.window.SITE_CONTENT;
  const photo = content.audioDedicatoria.foto;
  assert.ok(fs.statSync(path.join(root, photo.src)).size > 0);
  const { ids, buttons, document } = setup(content, false, { audioUnlocked: true });
  await buttons.find(button => button.dataset.section === 'videos').emit('click');
  const [panel] = ids['dialog-body'].children;
  const [, , dock, keepsake] = panel.children;
  const [, , audio, , voiceToggle] = dock.children;
  if (audio.paused) await voiceToggle.emit('click');
  assert.equal(audio.paused, false);
  await keepsake.emit('click');
  assert.equal(ids['sky-viewer'].open, true);
  assert.equal(ids['sky-viewer-image'].src, photo.src);
  assert.equal(audio.paused, false);
  await ids['sky-viewer-close'].emit('click');
  assert.equal(ids['content-dialog'].open, true);
  assert.equal(document.activeElement, keepsake);
  assert.equal(audio.paused, false);
});
test('Tu familia continúa del audio a la canción y restaura la música de la galaxia al salir', async () => {
  const context = vm.createContext({ window: {} });
  vm.runInContext(fs.readFileSync(path.join(root, 'js/content.js'), 'utf8'), context);
  const content = context.window.SITE_CONTENT;
  assert.equal(content.familia.fotos.length, 10);
  for (const source of [content.familia.audio, content.familia.cancion.src, ...content.familia.fotos.map(photo => photo.src)]) {
    assert.ok(fs.statSync(path.join(root, source)).size > 0);
  }
  const { ids, buttons, document } = setup(content);
  const card = buttons.find(button => button.dataset.section === 'historia');
  await ids['enter-button'].emit('click');
  ids.music.currentTime = 13;
  await card.emit('click');

  const [album] = ids['dialog-body'].children;
  const [stage, dock] = album.children;
  const [, , featured] = stage.children;
  const [previous, strip, next, toolbar] = dock.children;
  const [count, toggle, skip, , audio] = toolbar.children;
  assert.equal(ids['content-dialog'].attrs['data-family'], '');
  assert.equal(ids.music.paused, true);
  assert.equal(audio.paused, false);
  assert.equal(audio.src, content.familia.audio);
  assert.equal(skip.hidden, false);
  assert.equal(skip.textContent, 'Saltar audio y escuchar canción');
  assert.equal(featured.children[0].src, content.familia.fotos[0].src);

  await previous.emit('click');
  assert.equal(count.textContent, '10 de 10');
  assert.equal(featured.children[0].src, 'assets/familia/foto-10.jpg');
  assert.equal(featured.attrs['data-turn'], 'previous');
  assert.equal(featured.children[1].attrs['aria-hidden'], 'true');
  await next.emit('click');
  assert.equal(count.textContent, '1 de 10');
  assert.equal(featured.attrs['data-turn'], 'next');
  await strip.children[3].emit('click');
  assert.equal(strip.children[3].attrs['aria-current'], 'true');
  assert.equal(strip.children[0].attrs['aria-current'], undefined);
  await album.emit('keydown', { key: 'ArrowRight' });
  assert.equal(count.textContent, '5 de 10');
  await stage.emit('pointerdown', { pointerType: 'touch', clientX: 140, clientY: 80 });
  await stage.emit('pointerup', { pointerType: 'touch', clientX: 60, clientY: 82 });
  assert.equal(featured.children[0].src, content.familia.fotos[5].src);
  assert.equal(audio.paused, false);
  await toggle.emit('click');
  assert.equal(audio.paused, true);
  await toggle.emit('click');
  assert.equal(audio.paused, false);

  await audio.emit('ended');
  assert.equal(audio.src, content.familia.cancion.src);
  assert.equal(skip.hidden, true);
  assert.equal(audio.paused, false);
  assert.equal(toggle.attrs['aria-label'], 'Pausar Eso Que Tú Me Das');
  assert.equal(ids.music.paused, true);
  assert.equal(featured.children[0].src, content.familia.fotos[5].src);
  await toggle.emit('click');
  assert.equal(audio.paused, true);
  await toggle.emit('click');
  assert.equal(audio.paused, false);

  await ids['dialog-close'].emit('click');
  assert.equal(audio.src, '');
  assert.equal(audio.paused, true);
  assert.equal(ids.music.paused, false);
  assert.equal(ids.music.currentTime, 13);
  assert.equal(document.activeElement, card);
  await audio.emit('ended');
  assert.equal(audio.src, '');

  await card.emit('click');
  const [, reopenedDock] = ids['dialog-body'].children[0].children;
  const [, reopenedToggle, reopenedSkip, , reopenedAudio] = reopenedDock.children[3].children;
  assert.equal(reopenedAudio.src, content.familia.audio);
  reopenedSkip.focus();
  await reopenedSkip.emit('click');
  assert.equal(reopenedAudio.src, content.familia.cancion.src);
  assert.equal(reopenedAudio.paused, false);
  assert.equal(reopenedSkip.hidden, true);
  assert.equal(document.activeElement, reopenedToggle);
});
test('Feliz Navidad abre la carta con Jingle Bell Rock y restaura la música principal', async () => {
  const context = vm.createContext({ window: {} });
  vm.runInContext(fs.readFileSync(path.join(root, 'js/content.js'), 'utf8'), context);
  const content = context.window.SITE_CONTENT;
  const { ids, buttons, document } = setup(content);
  const card = buttons.find(button => button.dataset.section === 'poemas');
  assert.ok(fs.statSync(path.join(root, content.musicaNavidad.src)).size > 0);
  await ids['enter-button'].emit('click');
  ids.music.currentTime = 18;

  await card.emit('click');
  assert.equal(ids['content-dialog'].open, true);
  assert.equal(ids['dialog-title'].textContent, 'Feliz Navidad');
  assert.equal(ids['content-dialog'].attrs['data-christmas'], '');
  const [stage] = ids['dialog-body'].children;
  const [preview, letters, audio, toggle] = stage.children;
  const [open] = preview.children;
  assert.equal(letters.hidden, true);
  assert.equal(open.attrs['aria-expanded'], 'false');
  assert.equal(audio.paused, true);
  assert.equal(toggle.hidden, true);
  assert.equal(ids.music.paused, false);

  await open.emit('click');
  assert.equal(letters.hidden, false);
  assert.equal(preview.inert, true);
  assert.equal(open.attrs['aria-expanded'], 'true');
  assert.equal(document.activeElement, letters);
  assert.equal(audio.src, content.musicaNavidad.src);
  assert.equal(audio.paused, false);
  assert.equal(ids.music.paused, true);
  assert.equal(toggle.hidden, false);
  assert.equal(toggle.attrs['aria-label'], 'Pausar Jingle Bell Rock');
  const [letter] = letters.children;
  const [, title, ...paragraphs] = letter.children;
  assert.equal(title.textContent, 'Para Xiomara');
  assert.equal(paragraphs.map(node => node.textContent).join('\n\n'), content.poemas[0].texto);
  await toggle.emit('click');
  assert.equal(audio.paused, true);
  await toggle.emit('click');
  assert.equal(audio.paused, false);

  await ids['dialog-close'].emit('click');
  assert.equal(ids['content-dialog'].open, false);
  assert.equal(ids['content-dialog'].attrs['data-christmas'], undefined);
  assert.equal(document.activeElement, card);
  assert.equal(audio.paused, true);
  assert.equal(audio.src, '');
  assert.equal(ids.music.paused, false);
  assert.equal(ids.music.currentTime, 18);

  await card.emit('click');
  assert.equal(ids['dialog-body'].children[0].children[1].hidden, true);
});
test('Disculpas espera diez segundos de canción antes de permitir abrir el sobre', async () => {
  const content = empty();
  content.detalles = [{ titulo: 'Disculpas', texto: 'Primer párrafo.\n\nÚltimo párrafo.' }];
  content.musica = { src: 'song.mp3' };
  const { ids, buttons, document } = setup(content);
  const shortcut = buttons.find(button => button.dataset.section === 'detalles');
  const ocean = ids['apology-ocean'], envelope = ids['apology-envelope'];
  const letter = ids['apology-letter'], sound = ids['apology-sound'];
  const countdown = ids['apology-countdown'], preview = ids['apology-preview'];
  const track = ids['apology-music'], trackToggle = ids['apology-music-toggle'];
  await ids['enter-button'].emit('click');
  ids.music.currentTime = 25;
  await shortcut.emit('click');
  assert.equal(ocean.open, true);
  assert.equal(letter.hidden, true);
  assert.equal(document.activeElement, envelope);
  assert.equal(ids.music.paused, true);
  assert.equal(track.paused, false);
  assert.equal(track.currentTime, 0);
  assert.equal(countdown.textContent, '0:10');
  assert.equal(envelope.attrs['aria-disabled'], 'true');
  assert.equal(trackToggle.textContent, 'Pausar música');
  await envelope.emit('click');
  assert.equal(sound.paused, true);
  await trackToggle.emit('click');
  assert.equal(track.paused, true);
  await trackToggle.emit('click');
  assert.equal(track.paused, false);
  track.currentTime = 9.9;
  await track.emit('timeupdate');
  assert.equal(countdown.textContent, '0:01');
  await envelope.emit('click');
  assert.equal(sound.paused, true);
  track.currentTime = 10;
  await track.emit('timeupdate');
  assert.equal(countdown.hidden, true);
  assert.equal(envelope.attrs['aria-disabled'], undefined);
  const normalVolume = track.volume;
  await envelope.emit('click');
  assert.equal(sound.paused, false);
  assert.ok(track.volume < normalVolume);
  assert.equal(letter.hidden, true);
  await sound.emit('ended');
  assert.equal(track.volume, normalVolume);
  await envelope.emit('animationend', { animationName: 'apology-envelope-depart' });
  assert.equal(letter.hidden, false);
  assert.equal(preview.hidden, true);
  assert.equal(document.activeElement, letter);
  assert.deepEqual(letter.children.slice(1).map(node => node.textContent), ['Primer párrafo.', 'Último párrafo.']);
  await ids['apology-return'].emit('click');
  assert.equal(ocean.open, false);
  assert.equal(document.activeElement, shortcut);
  assert.equal(track.paused, true);
  assert.equal(ids.music.paused, false);
  assert.equal(ids.music.currentTime, 25);
  track.currentTime = 14;
  await shortcut.emit('click');
  assert.equal(letter.hidden, true);
  assert.equal(preview.hidden, false);
  assert.equal(countdown.hidden, false);
  assert.equal(track.currentTime, 0);
  await track.emit('error');
  assert.equal(countdown.hidden, true);
  assert.equal(envelope.attrs['aria-disabled'], undefined);
});
test('La galería navega con botones, teclado y deslizamiento horizontal', () => {
  const content = empty(); content.fotos = [{ src: 'assets/images/uno.webp' }, { src: 'assets/images/dos.webp' }];
  const { ids, buttons } = setup(content); buttons.find(button => button.dataset.section === 'fotos').emit('click');
  assert.equal(ids['gallery-count'].textContent, '1 / 2');
  ids['gallery-next'].emit('click'); assert.equal(ids['gallery-count'].textContent, '2 / 2');
  ids['content-dialog'].emit('keydown', { key: 'ArrowRight' }); assert.equal(ids['gallery-count'].textContent, '1 / 2');
  const img = ids['dialog-body'].children[0].children[0];
  ids['dialog-body'].emit('pointerdown', { target: img, clientX: 300, clientY: 100 });
  ids['dialog-body'].emit('pointerup', { target: img, clientX: 100, clientY: 110 });
  assert.equal(ids['gallery-count'].textContent, '2 / 2');
  ids['gallery-prev'].emit('click'); assert.equal(ids['gallery-count'].textContent, '1 / 2');
});
test('Rechaza rutas ejecutables y descarta errores de imágenes anteriores', () => {
  const content = empty(); content.fotos = [{ src: 'javascript:alert(1)' }, { src: 'a.webp' }, { src: 'b.webp' }];
  const { ids, buttons } = setup(content); buttons.find(button => button.dataset.section === 'fotos').emit('click');
  assert.equal(ids['gallery-count'].textContent, '1 / 2');
  const previous = ids['dialog-body'].children[0].children[0];
  ids['gallery-next'].emit('click'); previous.emit('error');
  assert.equal(ids['dialog-body'].children[0].children.length, 1);
});
test('Navegar y cerrar libera videos; la música se pausa durante el video', async () => {
  const content = empty(); content.videos = [{ src: 'a.mp4' }, { src: 'b.mp4' }]; content.musica = { src: 'song.mp3' };
  const { ids, buttons } = setup(content, false, { audioUnlocked: true });
  ids['music-toggle'].emit('click'); await Promise.resolve(); assert.equal(ids.music.paused, false);
  buttons.find(button => button.dataset.section === 'videos').emit('click'); const first = ids['dialog-body'].children[0].children[0];
  await first.play(); assert.equal(ids.music.paused, true);
  ids['gallery-next'].emit('click'); assert.equal(first.paused, true); assert.equal(first.src, ''); assert.equal(first.loads, 1);
  const second = ids['dialog-body'].children[0].children[0];
  ids['dialog-close'].emit('click'); await Promise.resolve();
  assert.equal(second.src, ''); assert.equal(ids.music.paused, false);
});
test('La escena dibuja, permite pausar y se detiene en una pestaña oculta', () => {
  const { window, document, frames, ids } = setup(empty(), true);
  function step(time) { const [id, fn] = frames.entries().next().value; frames.delete(id); fn(time); }
  window.Universe.start(); step(100); assert.equal(frames.size, 1);
  ids['motion-toggle'].emit('click'); step(140); assert.equal(window.Universe.paused, true); assert.equal(frames.size, 0);
  window.Universe.setRoses(false); step(180); assert.equal(window.Universe.roses, false); assert.equal(frames.size, 0);
  ids['motion-toggle'].emit('click'); step(220); assert.equal(frames.size, 1);
  document.hidden = true; document.listeners.visibilitychange(); assert.equal(frames.size, 0);
  document.hidden = false; document.listeners.visibilitychange(); assert.equal(frames.size, 1);
  window.Universe.destroy(); assert.equal(frames.size, 0);
});
test('Las seis figuras tienen coordenadas y colores válidos', () => {
  const context = vm.createContext({ window: {} });
  vm.runInContext(fs.readFileSync(path.join(root, 'js/shapes.js'), 'utf8'), context);
  const shapes = context.window.GalaxyShapes.create(6000);
  assert.equal(shapes.positions.length, 6);
  assert.deepEqual(Array.from(shapes.names), ['Corazón', 'Rosa', 'Gato blanco', 'Oso de peluche', 'Conejo', 'Ajolote rosa']);
  for (let i = 0; i < shapes.names.length; i++) {
    assert.equal(shapes.positions[i].length, 18000);
    assert.ok(shapes.positions[i].every(Number.isFinite));
    assert.ok(shapes.colors[i].every(value => value >= 0 && value <= 1));
  }
});
test('La galaxia cambia de figura automáticamente y se suspende después del acercamiento', () => {
  const { window, frames, ids, buttons, rendered, THREE } = setup(empty(), true);
  let time = 100;
  function step() { const [id, fn] = frames.entries().next().value; frames.delete(id); time += 40; fn(time); }
  ids['enter-button'].emit('click');
  for (let i = 0; i < 190; i++) step();
  assert.equal(window.Universe.targetShape, 1); assert.equal(window.Universe.shape, 1);
  assert.equal(frames.size, 1, 'No hay bucles de animación duplicados después del cambio');
  buttons.find(button => button.dataset.section === 'historia').emit('click');
  assert.notEqual(ids['content-dialog'].open, true, 'El contenido espera a que termine el zoom');
  for (let i = 0; i < 30 && frames.size; i++) step();
  assert.equal(ids['content-dialog'].open, true); assert.equal(frames.size, 0);
  ids['dialog-close'].emit('click'); step(); assert.equal(frames.size, 1);
  let sawTeddy = false;
  const visited = new Set();
  const facedCamera = new Set();
  for (let i = 0; i < 600; i++) {
    step();
    visited.add(window.Universe.shape);
    if (window.Universe.shape === 3 && window.Universe.targetShape === 3) {
      sawTeddy = true;
      assert.equal(rendered.scene.getObjectByName('MorphFigure').material.blending, THREE.NormalBlending, 'El café del oso no se blanquea con mezcla aditiva');
      assert.equal(rendered.scene.getObjectByName('MorphFigure').material.toneMapped, false);
    }
    const shape = window.Universe.shape;
    if ([2, 4, 5].includes(shape) && window.Universe.targetShape === shape && !facedCamera.has(shape)) {
      const figure = rendered.scene.getObjectByName('MorphFigure');
      const front = new THREE.Vector3(0, 0, 1).applyQuaternion(figure.quaternion);
      const towardCamera = rendered.camera.position.clone().sub(figure.position).normalize();
      assert.ok(front.dot(towardCamera) > .95);
      assert.ok(rendered.scene.getObjectByName('UniverseCards').children.some(card => !card.material.depthWrite));
      facedCamera.add(shape);
    }
  }
  assert.equal(sawTeddy, true);
  assert.equal(visited.size, 6, 'El ciclo completo recorre las seis figuras sin botón');
  assert.deepEqual([...facedCamera], [2, 4, 5]);
  window.Universe.destroy();
});
test('Inicia una transformación cada cinco segundos, incluyendo el tiempo de transición', () => {
  const { window, frames, ids } = setup(empty(), true);
  let time = 100;
  const step = () => { const [id, fn] = frames.entries().next().value; frames.delete(id); time += 40; fn(time); };
  ids['enter-button'].emit('click'); step();
  for (let change = 1; change <= 6; change++) {
    for (let i = 0; i < 124; i++) step();
    assert.equal(window.Universe.targetShape, (change - 1) % 6, 'No cambia antes de cinco segundos');
    step(); assert.equal(window.Universe.targetShape, change % 6, 'Cambia a los cinco segundos');
  }
  window.Universe.destroy();
});
test('Arrastrar permite girar en dos ejes y desplazar con clic derecho o Mayús', () => {
  const { window, frames, ids, rendered } = setup(empty(), true);
  let time = 100;
  const step = () => { const [id, fn] = frames.entries().next().value; frames.delete(id); time += 40; fn(time); };
  ids['enter-button'].emit('click'); step();
  const canvas = ids.universe, start = rendered.camera.position.clone();
  const drag = (button, shiftKey, dx, dy) => {
    canvas.emit('pointerdown', { button, shiftKey, pointerId: 1, clientX: 400, clientY: 400 });
    canvas.emit('pointermove', { pointerId: 1, clientX: 400 + dx, clientY: 400 + dy });
    canvas.emit('pointerup', { pointerId: 1, clientX: 400 + dx, clientY: 400 + dy }); step();
  };
  drag(0, false, 90, 80);
  assert.ok(Math.abs(rendered.camera.position.y - start.y) > 5);
  assert.ok(Math.abs(rendered.camera.position.z - start.z) > 5);
  const beforePan = rendered.camera.position.clone(), direction = rendered.camera.getWorldDirection(new (require('../assets/vendor/three.min.js').Vector3)());
  drag(2, false, 50, 30);
  assert.ok(rendered.camera.position.distanceTo(beforePan) > 1);
  assert.ok(rendered.camera.getWorldDirection(direction.clone()).dot(direction) > .999, 'Desplazar conserva la dirección de la vista');
  const beforeShift = rendered.camera.position.clone(); drag(0, true, -60, -20);
  assert.ok(rendered.camera.position.distanceTo(beforeShift) > 1);
  assert.notEqual(ids['content-dialog'].open, true, 'Arrastrar no abre tarjetas');
  window.Universe.destroy();
});
test('El enfoque viaja por fuera del centro, orienta la tarjeta y restaura la vista', () => {
  const { window, frames, ids, rendered, THREE } = setup(empty(), true);
  let time = 100;
  const step = () => { const [id, fn] = frames.entries().next().value; frames.delete(id); time += 40; fn(time); };
  ids['enter-button'].emit('click'); step();
  const saved = rendered.camera.position.clone();
  const cards = rendered.scene.getObjectByName('UniverseCards');
  assert.equal(cards.children.length, 11);
  assert.ok(cards.children.some(card => card.userData.section === 'viaje'));
  assert.ok(cards.children.some(card => card.userData.section === 'coca'));
  assert.ok(cards.children.some(card => card.userData.section === 'canciones'));
  assert.ok(!cards.children.some(card => card.userData.section === 'disco'));
  assert.ok(cards.children.every(card => Math.abs(Math.hypot(card.position.x, card.position.z) - 14) < .001));
  const selected = cards.children[4]; let completed = false;
  assert.equal(window.Universe.focusCard(selected.userData.section, () => { completed = true; }), true);
  for (let i = 0; i < 30; i++) {
    step(); assert.ok(Math.hypot(rendered.camera.position.x, rendered.camera.position.z) >= 20.99, 'La cámara nunca atraviesa el centro ni el anillo de tarjetas');
  }
  assert.equal(completed, true);
  const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(selected.quaternion);
  const toCamera = rendered.camera.position.clone().sub(selected.position).normalize();
  assert.ok(normal.dot(toCamera) > .999, 'La tarjeta queda de frente');
  assert.equal(selected.material.opacity, 1); assert.equal(selected.material.transparent, false); assert.equal(selected.material.depthWrite, true);
  window.Universe.clearFocus();
  for (let i = 0; i < 25; i++) { step(); assert.ok(Math.hypot(rendered.camera.position.x, rendered.camera.position.z) >= 20.99); }
  assert.ok(rendered.camera.position.distanceTo(saved) < .02);
  window.Universe.destroy();
});
test('Tocar una tarjeta con el raycaster inicia el zoom antes de abrir su contenido', () => {
  const { window, frames, ids, rendered } = setup(empty(), true);
  let time = 100;
  const step = () => { const [id, fn] = frames.entries().next().value; frames.delete(id); time += 40; fn(time); };
  ids['enter-button'].emit('click'); step();
  const card = rendered.scene.children.find(object => object.isGroup && object.children[0]?.userData.section === 'gustos').children[0];
  const point = card.position.clone().project(rendered.camera);
  const event = { button: 0, pointerId: 1, clientX: (point.x + 1) * 700, clientY: (1 - point.y) * 450 };
  const halo = card.children[0];
  const idleGlow = halo.material.opacity;
  ids.universe.emit('pointermove', { ...event, pointerType: 'mouse' }); step();
  assert.equal(ids.universe.style.cursor, 'pointer');
  assert.ok(halo.material.opacity > idleGlow);
  assert.ok(card.scale.x > 1);
  ids.universe.emit('pointerleave'); step();
  assert.equal(ids.universe.style.cursor, '');
  assert.equal(card.scale.x, 1);
  ids.universe.emit('pointerdown', event); ids.universe.emit('pointerup', event);
  assert.notEqual(ids['content-dialog'].open, true);
  for (let i = 0; i < 30 && frames.size; i++) step();
  assert.equal(ids['content-dialog'].open, true); assert.equal(ids['dialog-title'].textContent, 'Tus gustos');
  window.Universe.destroy();
});
test('Las rosas forman parte del mundo 3D con profundidad y proporción exacta 60/40', () => {
  for (const width of [1400, 390]) {
    const { window, frames, ids, rendered, THREE } = setup(empty(), true, { width });
    let time = 100;
    const step = () => { const [id, fn] = frames.entries().next().value; frames.delete(id); time += 40; fn(time); };
    ids['enter-button'].emit('click'); step();
    const rain = rendered.scene.getObjectByName('GalaxyRoses');
    assert.ok(rain && rain.isGroup);
    assert.equal(rain.children.length, width < 701 ? 20 : 30);
    assert.equal(rain.children.filter(flower => flower.userData.variant === 0).length / rain.children.length, .6);
    assert.equal(rain.children.filter(flower => flower.userData.variant === 1).length / rain.children.length, .4);
    assert.ok(rain.children.every(flower => flower.isMesh && flower.material.depthTest && flower.material.depthWrite && flower.material.alphaTest > 0));
    assert.equal(new Set(rain.children.map(flower => flower.geometry)).size, 1, 'Comparten geometría');
    const maps = [...new Set(rain.children.map(flower => flower.material.map))];
    assert.equal(maps.length, 2, 'Solo hay dos texturas reutilizadas');
    const flower = rain.children[0], before = flower.position.clone();
    const projectedBefore = before.clone().project(rendered.camera);
    window.Universe.rotate(.7); step();
    assert.ok(flower.position.distanceTo(before) < .1, 'Girar no pega las flores a la cámara');
    assert.ok(before.clone().project(rendered.camera).distanceTo(projectedBefore) > .05, 'La perspectiva cambia al girar');
    assert.ok(new THREE.Vector3(0, 1, 0).distanceTo(flower.scale) > 0);
    for (let i = 0; i < 25; i++) step();
    assert.ok(flower.position.y < before.y, 'Caen en el eje vertical del mundo');
    let disposed = 0; maps.forEach(map => map.addEventListener('dispose', () => disposed++));
    window.Universe.destroy(); assert.equal(disposed, 2, 'Las texturas se liberan una sola vez');
  }
});
test('El ciclo incluye un gato blanco y un oso café', () => {
  const context = vm.createContext({ window: {} });
  vm.runInContext(fs.readFileSync(path.join(root, 'js/shapes.js'), 'utf8'), context);
  const { colors } = context.window.GalaxyShapes.create(100);
  for (let i = 0; i < colors[0].length; i += 3) assert.ok(colors[0][i + 2] > colors[0][i] && colors[0][i] > colors[0][i + 1]);
  assert.ok(colors[1][0] > colors[1][2] && colors[1][2] > colors[1][1], 'Pétalos rojos');
  assert.ok(colors[2][0] > .75 && Math.abs(colors[2][0] - colors[2][2]) < .03, 'Pelaje blanco');
  assert.ok(colors[3][0] > .5 && colors[3][0] > colors[3][1] * 1.8 && colors[3][1] > colors[3][2] * 2, 'Café saturado del oso');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(!html.includes('roses-toggle') && !html.includes('roses-canvas'), 'Sin botón ni capa de lluvia sobre la pantalla');
});
test('El portal lleva al jardín y la canción se pausa allí y retoma al regresar', async () => {
  const content = empty(); content.musica = { src: 'assets/audio/i-love-you.mp3' };
  const { window, frames, ids, buttons, rendered } = setup(content, true);
  let time = 100;
  const step = () => { const entry = frames.entries().next().value; if (!entry) return; const [id, fn] = entry; frames.delete(id); time += 40; fn(time); };
  const advance = count => { for (let i = 0; i < count; i++) step(); };
  ids['enter-button'].emit('click'); await Promise.resolve(); step();
  assert.equal(ids.music.paused, false);
  ids.music.currentTime = 42.5;
  buttons.find(button => button.dataset.section === 'fotos').emit('click'); advance(30);
  assert.equal(ids['content-dialog'].open, true);
  const gate = ids['dialog-body'].children[0]; assert.equal(gate.className, 'photo-gate');
  const enter = gate.children.find(node => node.tagName === 'BUTTON'); assert.equal(enter.textContent, 'Entrar en la galaxia');
  enter.emit('click'); assert.equal(window.Universe.mode, 'portal'); assert.equal(ids['portal-overlay'].hidden, false);
  assert.equal(window.Universe.enterPhotoGalaxy(), false, 'Evita viajes duplicados');
  advance(90);
  assert.equal(window.Universe.mode, 'photos'); assert.equal(ids['photo-hud'].hidden, false);
  assert.equal(ids['open-recall'].hidden, true);
  assert.equal(rendered.scene.name, 'PhotoGalaxy'); assert.equal(ids.universe.attrs['data-world'], 'photos');
  assert.equal(rendered.scene.getObjectByName('RoseGarden3D'), undefined);
  const photos = rendered.scene.getObjectByName('FloatingPhotos'); assert.equal(photos.children.length, 8);
  assert.ok(photos.children.every(photo => photo.userData.photoIndex === null), 'Marcos vacíos sin inventar fotografías');
  assert.equal(ids.music.paused, true); assert.equal(ids.music.currentTime, 42.5);
  const before = rendered.camera.position.clone(); window.Universe.rotate(.5); step(); assert.ok(rendered.camera.position.distanceTo(before) > 1);
  ids['return-galaxy'].emit('click'); assert.equal(window.Universe.mode, 'portal'); advance(120);
  assert.equal(window.Universe.mode, 'main'); assert.equal(ids['photo-hud'].hidden, true); assert.equal(ids['portal-overlay'].hidden, true);
  assert.ok(rendered.scene.getObjectByName('MorphFigure')); assert.equal(ids.music.paused, false);
  assert.equal(ids.music.currentTime, 42.5);
  window.Universe.destroy();
});
test('El portal conserva su audio y Olimpo suena únicamente en Recuerdos', () => {
  const content = empty(); content.musica = { src: 'song.mp3' }; content.portalAudio = { src: 'kirby.mp3', durationSeconds: 1.515102 };
  content.musicaRecuerdos = { src: 'olimpo.mp3', titulo: 'Olimpo' };
  const { window, frames, ids } = setup(content, true);
  let time = 100;
  const step = () => { const entry = frames.entries().next().value; if (!entry) return; const [id, fn] = entry; frames.delete(id); time += 40; fn(time); };
  const advance = count => { for (let i = 0; i < count; i++) step(); };
  ids['enter-button'].emit('click'); step(); ids.music.currentTime = 31.25;
  window.Universe.enterPhotoGalaxy(); advance(140);
  assert.equal(window.Universe.mode, 'portal', 'No sale del portal mientras el audio siga reproduciendo');
  assert.equal(ids['portal-audio'].paused, false); assert.equal(ids.music.paused, true);
  assert.equal(ids['photo-music'].paused, true);
  ids['portal-audio'].emit('ended'); advance(74);
  assert.equal(window.Universe.mode, 'portal', 'Aún no transcurrieron los tres segundos extra');
  advance(2); assert.equal(window.Universe.mode, 'photos'); assert.equal(ids.music.paused, true);
  assert.equal(ids['portal-audio'].paused, true);
  assert.equal(ids['photo-music'].src, 'olimpo.mp3');
  assert.equal(ids['photo-music'].paused, false);
  assert.equal(ids['photo-music-toggle'].textContent, 'Pausar Olimpo');
  ids['photo-music-toggle'].emit('click');
  assert.equal(ids['photo-music'].paused, true);
  assert.equal(ids['photo-music-toggle'].textContent, 'Reproducir Olimpo');
  ids['photo-music-toggle'].emit('click');
  assert.equal(ids['photo-music'].paused, false);
  window.Universe.leavePhotoGalaxy();
  assert.equal(ids['photo-music'].paused, true);
  assert.equal(ids['portal-audio'].paused, false);
  advance(40); ids['portal-audio'].emit('ended'); advance(76);
  assert.equal(window.Universe.mode, 'main'); assert.equal(ids.music.paused, false); assert.equal(ids.music.currentTime, 31.25);
  window.Universe.destroy();
});
test('Tocar una fotografía hace zoom en el espacio, cambia lentamente y vuelve a la vista general', () => {
  const content = empty(); content.fotos = [{ src: 'assets/images/a.webp', titulo: 'Primera' }, { src: 'assets/images/b.webp', titulo: 'Segunda' }];
  const { window, frames, ids, rendered, THREE } = setup(content, true);
  let time = 100;
  const step = () => { const entry = frames.entries().next().value; if (!entry) return; const [id, fn] = entry; frames.delete(id); time += 40; fn(time); };
  const advance = count => { for (let i = 0; i < count; i++) step(); };
  ids['enter-button'].emit('click'); step(); window.Universe.enterPhotoGalaxy(); advance(90);
  const saved = rendered.camera.position.clone(), group = rendered.scene.getObjectByName('FloatingPhotos');
  assert.equal(group.children.length, 2);
  window.Universe.onPhotoSelect(1);
  assert.notEqual(ids['content-dialog'].open, true, 'No abre una ventana');
  assert.equal(window.Universe.photoFocused, true);
  assert.equal(ids['photo-focus-controls'].hidden, false);
  assert.equal(ids['photo-focus-count'].textContent, '2 / 2');
  assert.equal(ids['photo-next'].attrs['aria-disabled'], 'true');
  advance(20);
  assert.equal(ids['photo-next'].attrs['aria-disabled'], 'true', 'El acercamiento sigue en curso a los 800 ms');
  advance(25);
  assert.equal(ids['photo-next'].attrs['aria-disabled'], 'false');
  const selected = group.children[1], normal = new THREE.Vector3(0, 0, 1).applyQuaternion(selected.quaternion);
  assert.ok(normal.dot(rendered.camera.position.clone().sub(selected.position).normalize()) > .999);
  assert.ok(selected.position.clone().project(rendered.camera).length() < 1.1);
  assert.ok(rendered.camera.position.distanceTo(selected.position) < 7, 'La cámara se acerca a la fotografía real');
  ids['photo-next'].emit('click'); assert.equal(ids['photo-focus-count'].textContent, '1 / 2');
  const requested = ids['photo-focus-count'].textContent;
  ids['photo-next'].emit('click'); assert.equal(ids['photo-focus-count'].textContent, requested, 'No acumula clics durante el viaje');
  advance(45); assert.equal(ids['photo-focus-caption'].textContent, 'Primera');
  ids['photo-unfocus'].emit('click'); advance(35);
  assert.equal(window.Universe.photoFocused, false); assert.equal(ids['photo-focus-controls'].hidden, true);
  assert.ok(rendered.camera.position.distanceTo(saved) < .02); assert.equal(window.Universe.mode, 'photos');
  window.Universe.destroy();
});
test('El jardín es únicamente una imagen de fondo y la galaxia principal conserva su escenario', () => {
  const { window, frames, ids, rendered } = setup(empty(), true);
  let time = 100;
  const step = () => { const entry = frames.entries().next().value; if (!entry) return; const [id, fn] = entry; frames.delete(id); time += 40; fn(time); };
  ids['enter-button'].emit('click'); step();
  assert.equal(rendered.scene.getObjectByName('RoseGarden3D'), undefined, 'La galaxia principal conserva su escenario');
  window.Universe.enterPhotoGalaxy(); for (let i = 0; i < 90; i++) step();
  assert.equal(rendered.scene.getObjectByName('RoseGarden3D'), undefined);
  assert.equal(rendered.scene.background, null);
  assert.equal(ids.universe.attrs['data-world'], 'photos');
  const css = fs.readFileSync(path.join(root, 'css/styles.css'), 'utf8');
  assert.match(css, /#universe\[data-world="photos"\]\s*\{[^}]*rose-garden\.png/);
  assert.equal(rendered.scene.getObjectByName('GardenPath'), undefined);
  window.Universe.leavePhotoGalaxy(); for (let i = 0; i < 120; i++) step();
  assert.equal(ids.universe.attrs['data-world'], 'main');
  window.Universe.destroy();
});
