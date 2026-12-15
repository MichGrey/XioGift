/* Edita este archivo para actualizar el contenido.
 * Rutas relativas a index.html; las listas vacías muestran un estado de espera.
 * Consulta README.md para ver ejemplos de cada tipo de contenido.
 */
window.SITE_CONTENT = {
  brand: 'Nuestro universo',
  title: 'Nuestro universo',
  // null conserva el texto neutro de la entrada.
  heading: null,
  description: null,
  historia: [],
  familia: {
    audio: 'assets/familia/audio.ogg',
    cancion: {
      titulo: 'Eso Que Tú Me Das',
      src: 'assets/familia/eso-que-tu-me-das.mp3'
    },
    fotos: [
      ...['01', '02', '03', '04', '05', '06', '07', '08', '09'].map(numero => ({
        src: `assets/familia/foto-${numero}.jpg`
      })),
      { src: 'assets/familia/foto-10.jpg', descripcion: 'Perrito acostado en el césped, mirando a la cámara.' }
    ]
  },
  palabras: [{ titulo: 'Para Xiomara', texto: `Espero que te guste este detalle. Aquí te quiero expresar todo lo que significás para mí, Yamilett Xiomara Rozas. Conocerte ha sido lo que más me ha gustado del año y lo que más feliz me ha hecho. Significás tanto que trato de ponerlo en palabras y me cuesta.

Quería decirte que me importás más que nada en el mundo. Sos mi persona favorita, la persona de la que me enamoré y la tercera persona que he amado. Sos con quien siempre quiero pasar rato y a cuyo lado quiero estar en cualquier momento. Sos quien me llena, quien me vuelve loco. Sos mi prioridad. Me encantaría conocerte en persona algún día, por más difícil que sea.

También sos mi mejor amiga, en quien más confío y, sobre todo, mi lugar seguro. Te he confiado mis peores lados y te has aguantado el dolor de cabeza que soy. Quiero que sepás que te quiero muchísimo. Sinceramente, me encantaría abrazarte, estar a tu lado y acompañarte siempre. Sos la persona que temo que me haga falta.

Muchas gracias por toda la paciencia que me has tenido. Para mí sos una gran persona y quiero darte las gracias por hacerme tan feliz. Pasar rato con vos siempre me hace feliz. Me encanta todo de vos y significás demasiado para mí, en serio. Espero haberte hecho tan feliz como vos me has hecho a mí.

Sos una persona hermosa de la que me enamoré y siempre hago todo para hacerte feliz. Espero que disfrutés este detallazo que me mandé. Va con mucho cariño y con un abrazo incluido. Ojalá lo sintás.

Te quiero mucho y te amo, mi Xio hermosa.` }],
  musicaPalabras: {
    titulo: 'Nuestra Felicidad',
    src: 'assets/audio/nuestra-felicidad.mp3'
  },
  poemas: [{ titulo: 'Para Xiomara', texto: `Quería desearte una muy feliz Navidad. Sos una chica increíble que se merece todo lo bueno que pueda existir. Deseo que disfrute este bonito día y que le llenen de regalos.

Espero que le guste este detalle que le hice por Navidad. Quería decirle que usted es mi regalo de Navidad, así que estoy feliz de haberla conocido, Xio. Pásala lindo y disfruta mucho. No te sobrepases tomando, que me debés cuidar vos a mí JAJAJA.

Espero que pase una muy feliz Navidad y que haya sido un año lleno de felicidad, por más que haya habido altibajos. Disfrute este gran día con su familia, que le quiere tanto y da tanto por ella. Usted se merece todo, así que siéntase feliz.

Te deseo una muy feliz Navidad, Xiomara.` }],
  musicaNavidad: {
    titulo: 'Jingle Bell Rock',
    src: 'assets/audio/jingle-bell-rock.mp3'
  },
  musicaMotivos: {
    titulo: 'Pensando en Ti',
    artista: 'La Santa Grifa',
    src: 'assets/audio/pensando-en-ti.mp3'
  },
  canciones: [
    { titulo: 'Right Here', src: 'assets/audio/canciones/right-here.mp3', tono: 'lavanda' },
    { titulo: 'Otra Vez Te Soñé', src: 'assets/audio/canciones/otra-vez-te-sone.mp3', tono: 'rosa' },
    { titulo: 'Pastel Con Nutella', src: 'assets/audio/canciones/pastel-con-nutella.mp3', tono: 'cobre' },
    { titulo: 'Star Shopping', src: 'assets/audio/canciones/star-shopping.mp3', tono: 'azul' },
    { titulo: '¿Hasta Dónde Te Quiero?', src: 'assets/audio/canciones/hasta-donde-te-quiero.mp3', tono: 'coral' },
    { titulo: 'Æternum', src: 'assets/audio/canciones/aeternum.mp3', tono: 'verde' },
    { titulo: 'Berlin', src: 'assets/audio/canciones/berlin.mp3', tono: 'turquesa' },
    { titulo: 'Por Esos Ojos', src: 'assets/audio/canciones/por-esos-ojos.mp3', tono: 'dorado' }
  ],
  motivos: [
    'Tu gran corazón',
    'Tu risa',
    'Tu voz',
    'Tu empatía',
    'Tus ojitos',
    'Tu gran personalidad',
    'Porque disfruto pasar rato contigo',
    'Porque puedo ser yo mismo sin fingir',
    'Por tu lealtad',
    'Por lo increíble que eres',
    'Porque me das confianza',
    'Porque me haces mejorar',
    'Por quien sos',
    'Porque disfruto cada momento a tu lado',
    'Porque puedo confiarte mis pensamientos',
    'Porque me interesa lo que sientes',
    'Porque quiero apoyarte en todo',
    'Por tu gran inteligencia',
    'Por lo mensa que eres',
    'Porque te admiro',
    'Porque me haces reír',
    'Porque me gusta lo curiosa que sos',
    'Porque me das paz',
    'Porque eres mi hogar',
    'Porque disfruto pasar tiempo contigo',
    'Porque me entiendes y me haces sentir comprendido',
    'Porque no me juzgas',
    'Porque me nace todo contigo',
    'Porque te quiero',
    'Porque te amo',
    'Porque te elijo cada vez',
    'Porque quiero conocer cada parte de ti',
    'Porque me gusta cómo te emocionas',
    'Me gusta hacerte feliz y verte feliz',
    'Por lo divertida que eres',
    'Porque me haces mejor persona',
    'Porque me emociona hablar contigo',
    'Por tu gran forma de ser',
    'Por tu humildad',
    'Por tu valentía',
    'Por tu esencia',
    'Por tus rarezas',
    'Por tu amabilidad',
    'Por tu humor',
    'Por tu perseverancia',
    'Por tu forma de hablar',
    'Por tus pequeñitas manías',
    'Por tus gustos',
    'Por tus valores',
    'Por tu imaginación',
    'Por tu madurez',
    'Por tu inmadurez',
    'Por tu paciencia',
    'Por tu encanto',
    'Por tu seguridad',
    'Por tu confianza',
    'Por tu entusiasmo',
    'Por lo pasional que sos',
    'Por tu sinceridad',
    'Por tu afecto',
    'Por todo lo que te hace única',
    'Por tus peculiaridades',
    'Por la tranquilidad que transmites',
    'Por tus buenos avatares',
    'Por tu originalidad',
    'Por tu independencia',
    'Por lo sencilla que sos'
  ].map(texto => ({ texto })),
  planes: [],
  detalles: [{ titulo: 'Disculpas', texto: `Hola, en esta sección te pido disculpas por mis cagadas, por las que me has perdonado y por las que no.

Sé que muchas veces soy difícil de tratar, que me dejo llevar por mis inseguridades y que actúo por impulso. Quería pedirte disculpas por cada vez que te he tratado mal, por cada vez que pude haber actuado de forma distinta, por las veces que te hice sentir mal y por las veces que dije cosas sin cuidar cómo te podías sentir vos. Lo que sentís es súper importante para mí.

También te pido perdón por todas las veces que te hice renegar, por las veces que asumí cosas sabiendo que eso te enojaba, por las actitudes que te enojaron y por las veces que asumí cosas por creerme el centro del mundo, sin pensar en vos.

Te pido disculpas por no haberte dado una mejor versión de mí y por no haberte demostrado el cariño que te tengo de la mejor manera. Muchas veces me avergüenzo de mis actos y no me doy cuenta de lo que hice hasta después, así que perdón.

También te pido perdón por todo el acoso que te causó tanta intranquilidad y te agotó y cansó mentalmente. Fui egoísta al pensar solo en mí cuando te querías alejar y yo no te dejaba. Te sentías forzada a convivir conmigo.

Nunca fue mi intención ser tan difícil de tratar y nunca me había aferrado tanto a alguien. Así que te pido mis más sinceras disculpas por todas esas malas actitudes que te hirieron y te hicieron sentir mal, por todas las veces que actué impulsivamente y enojado, y por las cosas que dije, que te lastimaron y de las que tanto me arrepiento.

Ojalá algún día perdonés mi egoísta forma de ser. Lamento todo el desgaste que te he generado. Genuinamente lo siento, mi Xio linda.` }],
  fotos: [
    { titulo: 'Un ramo de rosas', src: 'assets/images/recuerdo-01.jpg', descripcion: 'Dos avatares junto a un ramo de rosas rojas.' },
    { titulo: 'Juntos en AFK World', src: 'assets/images/recuerdo-02.jpg', descripcion: 'Dos avatares de pelo blanco posan juntos en AFK World.' },
    { titulo: 'Bajo los árboles rosados', src: 'assets/images/recuerdo-03.jpg', descripcion: 'Dos avatares con gorros de osito frente a un puente.' },
    { titulo: 'En rojo y negro', src: 'assets/images/recuerdo-04.jpg', descripcion: 'Dos avatares vestidos de rojo y negro junto a una puerta verde.' },
    { titulo: 'En morado', src: 'assets/images/recuerdo-05.jpg', descripcion: 'Dos avatares con atuendos morados y negros junto a una puerta verde.' },
    { titulo: 'Entre luces y regalos', src: 'assets/images/recuerdo-06.jpg', descripcion: 'Dos avatares posan entre globos, regalos y destellos morados.' },
    { titulo: 'Con gorros de osito', src: 'assets/images/recuerdo-07.jpg', descripcion: 'Dos avatares con gorros de osito a juego y un resplandor dorado.' },
    { titulo: 'Una partida de 21', src: 'assets/images/recuerdo-08.jpg', descripcion: 'Un avatar al otro lado de una mesa de juego, con pantallas y marcadores de puntaje.' }
  ],
  videos: [],
  audioDedicatoria: {
    titulo: 'Mensaje de voz',
    src: 'assets/audio/mensaje-de-voz.ogg',
    foto: {
      src: 'assets/dedicatoria/tatuaje-111.jpg',
      descripcion: 'Tatuaje de una balanza rodeada de estrellas y una luna, con el número 111.'
    },
    onda: [
      95, 81, 73, 76, 87, 91, 77, 75, 95, 70, 73, 88, 77, 92,
      81, 88, 71, 79, 85, 100, 76, 75, 69, 86, 76, 81, 90, 80,
      93, 73, 90, 95, 66, 95, 81, 87, 98, 85, 94, 84, 78, 73,
      99, 89, 77, 74, 90, 84, 63, 80, 81, 83, 93, 94, 81, 88
    ],
    cancion: {
      titulo: 'Mi Bello Ángel',
      src: 'assets/audio/mi-bello-angel.mp3',
      onda: [
        65, 73, 72, 72, 68, 77, 70, 88, 92, 74, 82, 90, 90, 81,
        92, 100, 91, 91, 99, 97, 90, 72, 74, 71, 72, 75, 67, 81,
        91, 75, 71, 90, 91, 84, 91, 100, 97, 88, 97, 98, 92, 66,
        75, 76, 79, 93, 98, 88, 96, 97, 90, 67, 68, 66, 27, 5
      ],
      letra: [
        { inicio: 24, fin: 27, texto: 'Miras con tanta dulzura, hermosa criatura' },
        { inicio: 27, fin: 31, texto: 'Tú, mi bello ángel, que cayó del cielo' },
        { inicio: 35, fin: 37, texto: 'Soy un simple pobre diablo' },
        { inicio: 37, fin: 39, texto: 'Que corrió con suerte, que logró' },
        { inicio: 39, fin: 42, texto: 'Tenerte por obra divina' },
        { inicio: 42, fin: 46, texto: 'Es que en cada esquina te busqué' },
        { inicio: 46, fin: 48, texto: 'Solo a ti, tú eres la persona' },
        { inicio: 48, fin: 51, texto: 'La que me ilusiona, la que me emociona' },
        { inicio: 51, fin: 54, texto: 'Por ti pierdo el rumbo y en cada segundo' },
        { inicio: 54, fin: 57, texto: 'Me voy de este mundo con sentirte a ti' },
        { inicio: 57, fin: 59, texto: 'Entre el cielo y el infierno' },
        { inicio: 59, fin: 62, texto: 'Solo hay un espacio, solo hay un abismo' },
        { inicio: 62, fin: 64, texto: 'Es que yo pierdo el ritmo' },
        { inicio: 64, fin: 67, texto: 'Cuando me abandonas y me quedo solo' },
        { inicio: 67, fin: 70, texto: 'Solo sin ti' },
        { inicio: 90.16, fin: 94.93, texto: 'Viniste a reconfortarme, a rehabilitarme' },
        { inicio: 94.93, fin: 98, texto: 'Tú, mi bello ángel, yo estaba perdido' },
        { inicio: 98.16, fin: 106.13, texto: 'Siento que después de ti yo soy otra persona' },
        { inicio: 106.13, fin: 109, texto: 'Ya no me conozco, ¿qué pasó conmigo?' },
        { inicio: 109, fin: 113, texto: 'Por eso te digo que tú' },
        { inicio: 113, fin: 115, texto: 'Solo a ti, tú eres la persona' },
        { inicio: 115, fin: 118, texto: 'La que me ilusiona, la que me emociona' },
        { inicio: 118, fin: 121, texto: 'Por ti pierdo el rumbo y en cada segundo' },
        { inicio: 121, fin: 124, texto: 'Me voy de este mundo con sentirte a ti' },
        { inicio: 124, fin: 127, texto: 'Entre el cielo y el infierno' },
        { inicio: 127, fin: 129, texto: 'Solo hay un espacio, solo hay un abismo' },
        { inicio: 129, fin: 131, texto: 'Es que yo pierdo el ritmo' },
        { inicio: 131, fin: 134, texto: 'Cuando me abandonas y me quedo solo' },
        { inicio: 134, fin: 138, texto: 'Solo sin ti' },
        { inicio: 147, fin: 149, texto: 'Solo a ti, tú eres la persona' },
        { inicio: 149, fin: 152, texto: 'La que me ilusiona, la que me emociona' },
        { inicio: 152, fin: 155, texto: 'Por ti pierdo el rumbo y en cada segundo' },
        { inicio: 155, fin: 158, texto: 'Me voy de este mundo con sentirte a ti' },
        { inicio: 158, fin: 160, texto: 'Entre el cielo y el infierno' },
        { inicio: 160, fin: 163, texto: 'Solo hay un espacio, solo hay un abismo' },
        { inicio: 163, fin: 165, texto: 'Es que yo pierdo el ritmo' },
        { inicio: 165, fin: 168, texto: 'Cuando me abandonas y me quedo solo' },
        { inicio: 168, fin: 171, texto: 'Solo sin ti' }
      ]
    }
  },
  gustos: [
    [
      { titulo: 'Alice in Borderland', src: 'assets/gustos/alice-in-borderland.jpg', descripcion: 'Arisu y Usagi en el juego del siete de corazones.' },
      { titulo: 'Coraline', src: 'assets/gustos/coraline.jpg', descripcion: 'Coraline y el gato sobre una luna con forma de botón.' }
    ],
    [
      { titulo: 'Kirby', src: 'assets/gustos/kirby-ramo.png', descripcion: 'Peluche de Kirby en un ramo rosa con flores de peluche y un lazo.' },
      { titulo: 'Conejito', src: 'assets/gustos/conejito.jpg', descripcion: 'Conejito blanco que guiña un ojo y levanta una patita.' }
    ],
    [
      { titulo: 'Danganronpa', src: 'assets/gustos/danganronpa.jpg', descripcion: 'Collage de personajes de Danganronpa con Monokuma.' },
      { titulo: 'The Amazing Digital Circus', src: 'assets/gustos/digital-circus.jpg', descripcion: 'Cartel de The Amazing Digital Circus con los personajes del circo.' }
    ],
    [
      { titulo: 'Gatito', src: 'assets/gustos/gatito.jpg', descripcion: 'Dibujo de un gatito abrazando un corazón rosa.' },
      { titulo: 'Lil Peep', src: 'assets/gustos/lil-peep.jpg', descripcion: 'Lil Peep cantando bajo luces moradas.' }
    ],
    [
      { titulo: 'BoJack Horseman', src: 'assets/gustos/bojack-horseman.jpg', descripcion: 'BoJack cae frente a una silueta de caballo llena de estrellas sobre Hollywoo.' },
      { titulo: 'Hello Kitty', src: 'assets/gustos/hello-kitty.jpg', descripcion: 'Hello Kitty vestida de rosa y sosteniendo un lirio rosado.' }
    ],
    [
      { titulo: 'Ositos abrazados', src: 'assets/gustos/ositos.png', descripcion: 'Un osito blanco y otro café se abrazan.' }
    ]
  ],
  disco: {
    titulo: 'nuts',
    artista: 'Lil Peep, rainy bear',
    portada: 'assets/gustos/coraline.jpg',
    src: 'assets/audio/nuts.mp3'
  },
  musica: {
    src: 'assets/audio/i-love-you.mp3',
    titulo: 'I Love You'
  },
  portalAudio: {
    src: 'assets/audio/kirby-portal.mp3',
    durationSeconds: 1.515102
  },
  musicaRecuerdos: {
    titulo: 'Olimpo',
    src: 'assets/audio/olimpo.mp3'
  },
  musicaViaje: {
    titulo: 'Space Song',
    src: 'assets/audio/space-song.mp3'
  }
};
