# Nuestro universo

Regalo en una galaxia 3D con nueve tarjetas en órbita, tres aros de neón y figuras de partículas. Tus gustos reúne las imágenes y el disco de «Right Here» con la luna de Coraline. Las cartas, los recuerdos y la grabación están preparados para recibir el contenido personal.

## Abrir la página

Abre `index.html` directamente en tu navegador. Para trabajar con un servidor local, con Node.js 18 o superior:

```sh
npm start
```

Abre http://127.0.0.1:3000. Detén el servidor con Ctrl+C. Puedes cambiar el puerto con la variable `PORT`.

## Organización

```text
index.html            Estructura y elementos accesibles
css/styles.css        Estilo visual y adaptación móvil
js/content.js         Todo el contenido personalizable
js/shapes.js          Las cuatro formas originales y sus colores
js/roses.js           Rosas en el mundo 3D, materiales y mezcla 60/40
js/portal.js          Túnel de partículas y aros para viajar entre escenas
js/photo-galaxy.js    Galaxia de recuerdos y fotografías flotantes
js/scene.js           Galaxia WebGL, órbita, transiciones y rosas
js/app.js             Ventanas, galerías y controles de audio
assets/images/        Fotografías nuevas
assets/videos/        Videos nuevos
assets/audio/         Música nueva
assets/gustos/        Imágenes de Tus gustos y portada del disco
assets/rose.svg       Ilustración decorativa original
assets/decor/         Rosa botánica y cielo estrellado de referencia
assets/vendor/        Three.js r128 y su licencia MIT
scripts/              Servidor local y comprobación de archivos
tests/                Pruebas de navegación e interacción
```

## Agregar contenido

Edita únicamente `js/content.js` para agregar contenido. Las rutas parten de `index.html`. Usa nombres de archivo sencillos y formatos compatibles con el navegador: JPG/WebP/PNG para fotos, MP4 para video y MP3 para audio.

| Tarjeta | Campo en `js/content.js` |
| --- | --- |
| Tus gustos | `gustos` (el portal sube al cielo, donde cada par de imágenes flota en lados opuestos) |
| Tu familia | `historia` |
| Disculpas | `detalles` |
| Lo que significas para mí | `palabras` |
| Recuerdos | `fotos` |
| Audio | `audioDedicatoria`, `audioDedicatoria.cancion` y `audioDedicatoria.foto` para el botón «111» |
| Feliz Navidad | `poemas` |
| Razones para amarte | `motivos` (una entrada con `texto` por razón) y `musicaMotivos` |
| Nuestras canciones | Reúne `audioDedicatoria.cancion`, `musicaMotivos` y `disco` |

«Right Here» suena desde `assets/audio/right-here.mp3` al entrar en Tus gustos. Toca el disco para pausar o reanudar la canción. Al volver a la galaxia principal, la música de fondo retoma desde el punto en que se pausó si estaba sonando antes del portal.

Audio abre un cielo a pantalla completa. La onda circular alrededor de la luna marca el avance de la pista y al tocar el cielo aparecen destellos. El mensaje de voz da paso a «Mi Bello Ángel», con una lluvia de estrellas y letra sincronizada que sigue el audio al adelantar o retroceder. Al cerrar Audio, la música principal retoma desde donde quedó si estaba sonando.

Ejemplo de estructura (los archivos de ejemplo no están incluidos):

```js
window.SITE_CONTENT = {
  brand: 'Nombre del espacio',
  title: 'Título de la pestaña',
  heading: 'Título de portada', // null conserva el diseño de dos líneas
  description: 'Presentación de la historia.',
  historia: [
    { titulo: 'El primer capítulo', texto: 'Escribe aquí la historia.\n\nPuedes separar párrafos.' }
  ],
  palabras: [
    { titulo: 'Una dedicatoria', texto: 'Escribe aquí la carta o poema.' }
  ],
  poemas: [],
  motivos: [],
  planes: [],
  detalles: [],
  fotos: [
    { src: 'assets/images/foto.webp', titulo: 'Pie de foto', descripcion: 'Descripción accesible de la foto' }
  ],
  videos: [
    { src: 'assets/videos/momento.mp4', titulo: 'Título del video', descripcion: 'Descripción del momento' }
  ],
  musica: { src: 'assets/audio/cancion.mp3' }
};
```

Conserva `[]` en las secciones pendientes y `musica: null` si no hay canción. No se generan dedicatorias ni recuerdos ficticios. El texto se trata como texto plano, sin interpretar HTML.

## Interacciones y rendimiento

La paleta da protagonismo al morado: estrellas violetas, tarjetas lavanda y aros morados, con bordó como acento. El corazón es morado. La rosa tiene pétalos rojos, tallo y hojas; la fresa sigue roja; el oso de peluche usa café intenso con hocico y almohadillas más claros. La lluvia contiene exactamente un 60 % de rosas moradas y un 40 % bordó en su población total (18/12 en escritorio, 12/8 en móvil); el porcentaje visible en cada instante depende de la perspectiva.

- Pulsa Entrar al universo. La cámara orbita lentamente alrededor de las figuras y las tarjetas.
- Arrastra con el botón izquierdo para girar horizontal y verticalmente. Clic derecho o Mayús + arrastre desplaza la vista. La rueda acerca o aleja. Tras mover manualmente, la órbita deja de girar sola para respetar la vista elegida.
- Las teclas izquierda/derecha y arriba/abajo controlan los dos ejes. Tab permite acceder a las tarjetas sin mostrar un menú de secciones.
- Al tocar una tarjeta, la cámara recorre un arco exterior y se coloca de frente antes de mostrar su contenido. Al cerrar vuelve a la vista anterior. La trayectoria mantiene una distancia horizontal mínima de 21 unidades al centro; la tarjeta enfocada es opaca y escribe en el búfer de profundidad para que las figuras no se vean a través de ella.
- La figura central rota y cambia automáticamente: corazón, rosa, fresa y oso de peluche. Inicia una transformación cada 5 segundos, con transiciones suaves de 2,2 segundos incluidas dentro de ese intervalo. El oso tiene orejas redondas, ojos, hocico, patas, almohadillas y costuras; usa mezcla normal sin tone mapping para conservar el café saturado.
- Las galerías aceptan botones y teclas izquierda/derecha. Las fotos también aceptan deslizamiento horizontal; los videos tienen controles nativos.
- La tarjeta Recuerdos muestra Entrar en la galaxia. El portal reproduce el audio local de Kirby y espera tres segundos más después de que termine; no tiene barra de carga. Lleva a una segunda escena con la imagen de un jardín de rosas como fondo, sin arbustos, sendero ni rosas modelados en 3D. La galaxia principal conserva su escenario.
- Desde Tus gustos, sube por las nubes hasta «Viaje por tu mente». Arrastra con el mouse o usa las flechas para girar las imágenes, y usa + y − para ajustar el zoom. Toca una imagen para verla a pantalla completa y sal con la X o Escape. El disco gira mientras suena «Right Here».
- Agrega las fotografías a la lista `fotos` de `js/content.js`: la segunda galaxia las carga al entrar. Si la lista está vacía aparecen ocho marcos de espera, sin fotografías inventadas. Toca una foto para que la cámara se acerque a ella y la ponga de frente dentro del espacio. No se abre una ventana. Durante el zoom solo se ven las flechas anterior/siguiente y una X para volver a la vista general. El desplazamiento entre fotografías dura 1,7 segundos y se controla con cada clic. Las teclas izquierda/derecha también cambian la foto; Escape sale del zoom. Volver a nuestro universo, o Escape fuera del zoom, regresa por el portal a la escena original.
- El portal respeta movimiento reducido: en ese caso el cambio de escena es inmediato. La pausa de animaciones también se aplica a las fotos flotantes.
- Escape cierra las ventanas y devuelve el foco al botón de origen.
- Las rosas caen en coordenadas del mundo 3D, con balanceo, perspectiva y pruebas de profundidad. Su geometría se comparte y usan solo dos texturas pequeñas. La transparencia descarta los bordes vacíos para evitar rectángulos que tapen otras figuras. Se atenúan al enfocar una tarjeta y al acercarse demasiado a la cámara.
- Puedes pausar las animaciones. La lluvia no tiene un botón propio. Se respeta la preferencia del sistema de movimiento reducido.
- «I Love You» se reproduce desde `assets/audio/i-love-you.mp3` al pulsar Entrar al universo y se repite en bucle. Su botón permite pausar y reanudar. Se pausa al entrar en Tus gustos o en el jardín de Recuerdos. Al volver a la galaxia principal continúa desde el mismo punto si estaba sonando antes de entrar. También se pausa al reproducir un video y se reanuda al cerrar la galería si estaba activa.
- La escena limita la densidad de píxeles y la animación a 30 FPS, reduce partículas en móvil y se detiene cuando la pestaña está oculta o hay una sección abierta. Las geometrías y texturas se reutilizan.
- Las fotos y los videos se cargan al abrirlos. Los videos anteriores se descargan de memoria al navegar o cerrar.

Para verificar archivos y ejecutar las pruebas:

```sh
npm run check
npm test
```

Las pruebas usan un DOM simulado y las clases reales de Three.js, con el renderizador sustituido para funcionar sin GPU; no verifican el aspecto visual. También conviene revisar el resultado en navegadores de escritorio y móvil antes de compartirlo. Se necesita un navegador con WebGL. Para publicar basta alojar `index.html`, `css/`, `js/` y `assets/` en un hosting estático. Cualquier contenido que agregues a esos archivos será accesible a quienes puedan visitar la página.
