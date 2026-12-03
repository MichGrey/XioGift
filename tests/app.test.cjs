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
    emit(name, extra = {}) { for (const fn of this.listeners[name] || []) fn({ target: this, preventDefault() {}, ...extra }); }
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
  const ids = Object.fromEntries([...fs.readFileSync(path.join(root, 'index.html'), 'utf8').matchAll(/id="([^"]+)"/g)].map(x => [x[1], new Element()]));
  ids.music.tagName = 'AUDIO';
  const buttons = ['historia', 'palabras', 'fotos', 'videos', 'poemas', 'motivos', 'planes', 'detalles'].map(name => { const el = new Element('button'); el.dataset.section = name; return el; });
  document = { body: new Element('body'), baseURI: 'http://localhost/', activeElement: buttons[0], hidden: false,
    getElementById: id => ids[id], querySelectorAll: () => buttons, createElement: tag => new Element(tag), listeners: {},
    addEventListener(name, callback) { this.listeners[name] = callback; }, removeEventListener() {} };
  let nextFrame = 1;
  const frames = new Map();
  const universe = { paused: false, roses: true, start() {}, setPaused(value) { this.paused = value; }, setRoses(value) { this.roses = value; }, rotate() {} };
  const window = { SITE_CONTENT: content, Universe: universe, innerWidth: viewport.width || 1400, innerHeight: viewport.height || 900, devicePixelRatio: 2, addEventListener() {}, removeEventListener() {} };
  const rendered = {};
  const THREE = { ...require('../assets/vendor/three.min.js'), WebGLRenderer: class { setPixelRatio() {} setSize() {} render(scene, camera) { scene.updateMatrixWorld(); camera.updateMatrixWorld(); rendered.scene = scene; rendered.camera = camera; } dispose() {} } };
  const context = vm.createContext({ window, document, THREE, URL, console, matchMedia: () => ({ matches: false, addEventListener() {} }),
    requestAnimationFrame: fn => { const id = nextFrame++; frames.set(id, fn); return id; }, cancelAnimationFrame: id => frames.delete(id) });
  if (withScene) {
    vm.runInContext(fs.readFileSync(path.join(root, 'js/shapes.js'), 'utf8'), context);
    vm.runInContext(fs.readFileSync(path.join(root, 'js/roses.js'), 'utf8'), context);
    vm.runInContext(fs.readFileSync(path.join(root, 'js/scene.js'), 'utf8'), context);
  }
  vm.runInContext(fs.readFileSync(path.join(root, 'js/app.js'), 'utf8'), context);
  return { ids, buttons, document, window, frames, rendered, THREE };
}
const empty = () => ({ historia: [], palabras: [], fotos: [], videos: [], musica: null });

test('La base conserva las secciones vacías y solo la canción de fondo autorizada', () => {
  const context = vm.createContext({ window: {} });
  vm.runInContext(fs.readFileSync(path.join(root, 'js/content.js'), 'utf8'), context);
  for (const key of ['historia', 'palabras', 'poemas', 'motivos', 'planes', 'detalles', 'fotos', 'videos']) assert.equal(context.window.SITE_CONTENT[key].length, 0);
  assert.equal(context.window.SITE_CONTENT.musica.src, 'assets/audio/junior-h-piensalo.mp3');
  assert.ok(fs.statSync(path.join(root, context.window.SITE_CONTENT.musica.src)).size > 0);
  const audioFiles = fs.readdirSync(path.join(root, 'assets/audio')).filter(file => file !== '.gitkeep');
  assert.deepEqual(audioFiles, ['junior-h-piensalo.mp3']);
  for (const folder of ['images', 'videos']) {
    const files = fs.readdirSync(path.join(root, 'assets', folder), { recursive: true });
    assert.ok(!files.some(file => /\.(mp3|mp4|m4a|jpe?g|png|webp)$/i.test(file)));
  }
});
test('La canción empieza al entrar al universo y se puede pausar o reanudar', async () => {
  const context = vm.createContext({ window: {} });
  vm.runInContext(fs.readFileSync(path.join(root, 'js/content.js'), 'utf8'), context);
  const { ids } = setup(context.window.SITE_CONTENT);
  assert.equal(ids.music.paused, true, 'No reproduce sin una interacción del usuario');
  assert.equal(ids.music.src, 'assets/audio/junior-h-piensalo.mp3');
  assert.equal(ids['music-toggle'].hidden, false);
  ids['enter-button'].emit('click'); await Promise.resolve();
  assert.equal(ids.music.paused, false);
  assert.equal(ids['music-toggle'].textContent, 'Pausar música');
  ids['music-toggle'].emit('click'); assert.equal(ids.music.paused, true);
  ids['music-toggle'].emit('click'); await Promise.resolve(); assert.equal(ids.music.paused, false);
});
test('Todas las secciones vacías abren, cierran y restauran el foco', () => {
  const { ids, buttons, document } = setup(empty());
  for (const button of buttons) {
    button.emit('click');
    assert.equal(ids['content-dialog'].open, true);
    assert.equal(ids['dialog-body'].children[0].className, 'empty-state');
    ids['dialog-close'].emit('click');
    assert.equal(ids['content-dialog'].open, false);
    assert.equal(document.activeElement, button);
    assert.equal(document.body.style.overflow, '');
  }
});
test('El texto personal se muestra literalmente y no se interpreta como HTML', () => {
  const content = empty(); content.palabras = [{ titulo: 'Carta', texto: '<img src=x onerror=alert(1)>\nSegundo párrafo' }];
  const { ids, buttons } = setup(content); buttons[1].emit('click');
  assert.equal(ids['dialog-body'].children[0].children[1].textContent, content.palabras[0].texto);
});
test('La galería navega con botones, teclado y deslizamiento horizontal', () => {
  const content = empty(); content.fotos = [{ src: 'assets/images/uno.webp' }, { src: 'assets/images/dos.webp' }];
  const { ids, buttons } = setup(content); buttons[2].emit('click');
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
  const { ids, buttons } = setup(content); buttons[2].emit('click');
  assert.equal(ids['gallery-count'].textContent, '1 / 2');
  const previous = ids['dialog-body'].children[0].children[0];
  ids['gallery-next'].emit('click'); previous.emit('error');
  assert.equal(ids['dialog-body'].children[0].children.length, 1);
});
test('Navegar y cerrar libera videos; la música se pausa durante el video', async () => {
  const content = empty(); content.videos = [{ src: 'a.mp4' }, { src: 'b.mp4' }]; content.musica = { src: 'song.mp3' };
  const { ids, buttons } = setup(content);
  ids['music-toggle'].emit('click'); await Promise.resolve(); assert.equal(ids.music.paused, false);
  buttons[3].emit('click'); const first = ids['dialog-body'].children[0].children[0];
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
test('Las cuatro figuras de la base tienen coordenadas y colores válidos', () => {
  const context = vm.createContext({ window: {} });
  vm.runInContext(fs.readFileSync(path.join(root, 'js/shapes.js'), 'utf8'), context);
  const shapes = context.window.GalaxyShapes.create(6000);
  assert.equal(shapes.positions.length, 4);
  assert.deepEqual(Array.from(shapes.names), ['Corazón', 'Lirio', 'Fresa', 'Snoopy']);
  for (let i = 0; i < 4; i++) {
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
  buttons[0].emit('click');
  assert.notEqual(ids['content-dialog'].open, true, 'El contenido espera a que termine el zoom');
  for (let i = 0; i < 30 && frames.size; i++) step();
  assert.equal(ids['content-dialog'].open, true); assert.equal(frames.size, 0);
  ids['dialog-close'].emit('click'); step(); assert.equal(frames.size, 1);
  let sawSnoopy = false;
  const visited = new Set();
  for (let i = 0; i < 600; i++) {
    step();
    visited.add(window.Universe.shape);
    if (window.Universe.shape === 3 && window.Universe.targetShape === 3) {
      sawSnoopy = true;
      assert.equal(rendered.scene.getObjectByName('MorphFigure').material.blending, THREE.NormalBlending, 'Los rasgos negros de Snoopy no usan mezcla de luz aditiva');
    }
  }
  assert.equal(sawSnoopy, true);
  assert.equal(visited.size, 4, 'El ciclo completo recorre las cuatro figuras sin botón');
  window.Universe.destroy();
});
test('Inicia una transformación cada cinco segundos, incluyendo el tiempo de transición', () => {
  const { window, frames, ids } = setup(empty(), true);
  let time = 100;
  const step = () => { const [id, fn] = frames.entries().next().value; frames.delete(id); time += 40; fn(time); };
  ids['enter-button'].emit('click'); step();
  for (let change = 1; change <= 4; change++) {
    for (let i = 0; i < 124; i++) step();
    assert.equal(window.Universe.targetShape, (change - 1) % 4, 'No cambia antes de cinco segundos');
    step(); assert.equal(window.Universe.targetShape, change % 4, 'Cambia a los cinco segundos');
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
  const cards = rendered.scene.children.find(object => object.isGroup && object.children.length === 8);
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
  const card = rendered.scene.children.find(object => object.isGroup && object.children.length === 8).children[0];
  const point = card.position.clone().project(rendered.camera);
  const event = { button: 0, pointerId: 1, clientX: (point.x + 1) * 700, clientY: (1 - point.y) * 450 };
  ids.universe.emit('pointerdown', event); ids.universe.emit('pointerup', event);
  assert.notEqual(ids['content-dialog'].open, true);
  for (let i = 0; i < 30 && frames.size; i++) step();
  assert.equal(ids['content-dialog'].open, true); assert.equal(ids['dialog-title'].textContent, 'El comienzo');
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
test('El corazón es morado y las otras figuras conservan sus colores originales', () => {
  const context = vm.createContext({ window: {} });
  vm.runInContext(fs.readFileSync(path.join(root, 'js/shapes.js'), 'utf8'), context);
  const { colors } = context.window.GalaxyShapes.create(100);
  for (let i = 0; i < colors[0].length; i += 3) assert.ok(colors[0][i + 2] > colors[0][i] && colors[0][i] > colors[0][i + 1]);
  assert.ok(colors[1][0] > .9 && colors[1][1] > .7 && colors[1][2] < .1, 'Centro dorado del lirio');
  assert.ok(colors[1][90] > .9 && colors[1][91] > .85 && colors[1][92] > .8, 'Pétalos claros');
  assert.ok(colors[2][90] > .8 && colors[2][91] < .1 && colors[2][92] < .2, 'Fresa roja');
  assert.ok(colors[3][0] > .9 && colors[3][1] > .9 && colors[3][2] > .9, 'Snoopy blanco');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(!html.includes('roses-toggle') && !html.includes('roses-canvas'), 'Sin botón ni capa de lluvia sobre la pantalla');
});
