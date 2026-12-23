/* Julekalender «Jul med Lukas» – felles skript for /julekalender, /en/advent-calendar og /es/calendario-de-adviento.
 * Titler og tekster kommer fra leseplanen «Jul med Lukas» (Firestore-id o4mqjq87Ld4e1GYtlMM2).
 * Hver luke åpner på sin dato kl. 08.00 norsk tid på norsk og kl. 18.00 på engelsk og spansk. Videoer og podkast-episoder finnes automatisk ut fra titlene,
 * men kan også legges inn for hånd i VIDEOS under (YouTube-id per dag). */
(function () {
  'use strict';

  var YEAR = 2026;
  var PLAN_ID = 'o4mqjq87Ld4e1GYtlMM2';
  var CHANNEL_ID = 'UCFbX-Mf7NqDm2a07hk6hveg';
  var CHANNEL_URL = 'https://www.youtube.com/@HisKingdomMinistry';
  var SPOTIFY_SHOW = 'https://open.spotify.com/show/3gk4nt7v5hy6yGB4k1QYGU';
  var STORE_KEY = 'hkm_julekalender_' + YEAR;

  // YouTube-videoer som er kjent fra før. Nye finnes automatisk via /api/youtube.
  var VIDEOS = {
    no: { 1: 'FlPEL2vfTIU', 2: 'fnQPaTn_yEY', 3: 'kYuoyBjtcdw', 4: 'dOW01-TsOXo', 5: 'mmDoDdoBV9k', 6: '8HyBTUtWjJI', 7: 'Gqtxsr9sfEk', 8: 'B0oGmxrHYmc', 9: 'c2rrzdNNNKA', 10: 'c8HPRe-3kPU', 11: 'v9ddfvIxwOU', 12: 'xtSH-qF1Dng', 13: '1DTntRWvcAQ', 14: 'JbLzpxXgClU' },
    en: { 1: 'cCD0ClNFyz0', 2: 'VIWBQd1kjMI', 3: 'bTr_8hJ1JwA', 4: 'YWQSclHF_AI', 6: 'mLYYMKwcfyc', 7: 'i39TbLejNrE', 8: 'BJQRhe25g6k', 9: 'qbLYA6WEg7U', 10: 'mRNF7mqBvo0', 11: 'NsnGyKv9DUw', 12: '5RszwICCiUI', 13: 'hCIf0MPL78Q' }
  };

  var DAYS = {
    no: [
      ['Gud holder ord', 'Sakarja og Elisabet hadde ventet i mange år. Maria var en ung jente i en liten by som ingen regnet med. Likevel var det her Gud begynte. Engelen sa til Maria: «For Gud er ingen ting umulig.»'],
      ['Født for deg', 'Det var ikke plass i herberget. Guds Sønn ble lagt i en krybbe, og de første som fikk høre nyheten, var gjetere på nattevakt. Engelen sa: «I dag er det født dere en frelser.»'],
      ['Rydd vei', 'Johannes døperen ropte ut i ødemarken: «Rydd vei for Herren!» Når folk spurte hva de skulle gjøre, var svaret konkret: Del med den som ikke har. Vær ærlig. Ikke utnytt andre.'],
      ['Godt nytt for de fattige', 'I synagogen i Nasaret slo Jesus opp i Jesajas bok og leste: Herrens Ånd er over meg, for å forkynne godt budskap for fattige, frihet for fanger og syn for blinde. Så sa han: «I dag er dette skriftordet oppfylt.»'],
      ['Kast ut garnet igjen', 'Peter hadde fisket hele natten uten å få noe. Så ba Jesus ham kaste ut garnet en gang til. «Men på ditt ord vil jeg gjøre det,» svarte Peter. Garnet ble så fullt at det holdt på å revne.'],
      ['Elsk som han elsker', 'Jesus sier noe som snur alt på hodet: Elsk fiendene deres. Gjør godt mot dem som hater dere. Velsign dem som forbanner dere. Vær barmhjertige, slik deres Far er barmhjertig.'],
      ['Han ser deg', 'En romersk offiser, en enke som skulle begrave sønnen sin, og en kvinne med et dårlig rykte. Alle tre møtte Jesus i dette kapittelet, og alle tre ble sett.'],
      ['Jord som tar imot', 'I lignelsen om såmannen faller det samme frøet på ulik jord. Noe blir tråkket ned, noe vokser i steinete grunn, og noe blir kvalt av bekymringer, rikdom og livets nytelser. Men noe faller i god jord og bærer frukt.'],
      ['Hvem er han for deg?', 'Folk hadde mange meninger om Jesus. Noen trodde han var Johannes døperen, andre at han var en profet. Så spurte Jesus disiplene: «Men dere, hvem sier dere at jeg er?» Peter svarte: «Guds Messias.»'],
      ['Bare én ting er nødvendig', 'Marta hadde det travelt med alt som skulle gjøres. Maria satte seg ved Jesu føtter og lyttet. Jesus sa til Marta: «Du gjør deg strev og uro med mange ting. Men bare én ting er nødvendig.»'],
      ['Lær oss å be', 'Disiplene så Jesus be, og de ba: «Herre, lær oss å be.» Han ga dem Fadervår, og fortalte om en venn som banket på midt på natten.'],
      ['Se på liljene', 'Jesus forteller om en rik bonde som bygde større låver, men glemte Gud. Så peker han på ravnene og liljene: De sår ikke og høster ikke, men Gud gir dem det de trenger.'],
      ['Reist opp', 'En kvinne hadde gått krumbøyd i atten år. Hun klarte ikke å rette seg opp. Jesus så henne, la hendene på henne og sa: «Kvinne, du er løst fra sykdommen din.» Straks rettet hun seg opp og priste Gud.'],
      ['Plass ved bordet', 'Jesus forteller om et stort gjestebud der de inviterte kom med unnskyldninger. Da sendte verten tjeneren ut for å hente fattige, krøplinger, blinde og lamme, «så huset mitt kan bli fullt».'],
      ['Hjem til Far', 'En sau som går seg bort, en mynt som blir borte, og en sønn som reiser hjemmefra. I alle tre fortellingene blir det fest når det tapte blir funnet. Faren så sønnen mens han ennå var langt borte, og løp ham i møte.'],
      ['Trofast i det små', 'Jesus sier: «Den som er tro i lite, er også tro i mye.» Han forteller om en rik mann som levde i overflod, mens den fattige Lasarus lå ved porten hans. Den rike mannen så ham aldri.'],
      ['Den ene som kom tilbake', 'Ti spedalske ropte til Jesus om hjelp, og alle ti ble friske. Men bare én vendte tilbake for å takke, og han var en samaritan.'],
      ['Ikke gi opp', 'Jesus fortalte om en enke som gang på gang gikk til en urettferdig dommer, til hun fikk rett. Han fortalte det for å vise at vi alltid skal be og ikke miste motet.'],
      ['I dag må jeg være i ditt hus', 'Sakkeus var liten av vekst og stor i dårlig rykte. Han klatret opp i et morbærtre for å se Jesus. Jesus stoppet, så opp og sa: «Skynd deg ned, for i dag må jeg være i ditt hus.»'],
      ['Steinen som ble forkastet', 'Lederne i Jerusalem prøvde å fange Jesus i ordene hans. Han svarte med en lignelse om vingårdsmennene som drepte eierens sønn, og siterte Salmene: Steinen bygningsmennene forkastet, er blitt hjørnestein.'],
      ['Løft hodet', 'En fattig enke la to små mynter i tempelkisten. Jesus sa at hun ga mer enn alle de rike, for hun ga alt hun hadde. «Rett dere opp og løft hodet, for forløsningen deres nærmer seg.»'],
      ['Fra krybbe til brød', 'Jesus samlet disiplene til påskemåltid. Han tok brødet, takket, brøt det og sa: «Dette er min kropp, som gis for dere.» Barnet som ble lagt i en krybbe, et fôrtrau, ble selv brødet som gir liv.'],
      ['Krybben og korset', 'Både krybben og korset var laget av tre. Barnet som ble født for oss, døde for oss. På korset ba Jesus for dem som korsfestet ham: «Far, tilgi dem, for de vet ikke hva de gjør.»'],
      ['Han lever! God jul!', 'Kvinnene kom til graven og fant den tom. Englene spurte: «Hvorfor leter dere etter den levende blant de døde?» Barnet i krybben er den samme som stod opp fra de døde. Han lever, og han er med oss i dag.']
    ],
    en: [
      ['God keeps his word', 'Zechariah and Elizabeth had waited for many years. Mary was a young girl in a small town nobody paid attention to. Yet this is where God began. The angel told Mary: "No word from God will ever fail."'],
      ['Born for you', 'There was no room at the inn. God\'s Son was laid in a manger, and the first to hear the news were shepherds keeping watch at night. The angel said: "Today a Saviour has been born to you."'],
      ['Prepare the way', 'John the Baptist cried out in the wilderness: "Prepare the way for the Lord!" When people asked what they should do, his answer was practical: Share with those who have nothing. Be honest. Do not take advantage of others.'],
      ['Good news for the poor', 'In the synagogue in Nazareth, Jesus opened the scroll of Isaiah and read: The Spirit of the Lord is on me, to proclaim good news to the poor, freedom for prisoners and sight for the blind. Then he said: "Today this scripture is fulfilled."'],
      ['Let down the nets again', 'Peter had fished all night and caught nothing. Then Jesus told him to let down the nets once more. "Because you say so, I will," Peter replied. The nets became so full they began to break.'],
      ['Love as he loves', 'Jesus says something that turns everything upside down: Love your enemies. Do good to those who hate you. Bless those who curse you. Be merciful, just as your Father is merciful.'],
      ['He sees you', 'A Roman officer, a widow about to bury her son, and a woman with a bad reputation. All three met Jesus in this chapter, and all three were seen.'],
      ['Soil that receives', 'In the parable of the sower, the same seed falls on different soil. Some is trampled, some grows in rocky ground, and some is choked by worries, riches and pleasures. But some falls on good soil and bears fruit.'],
      ['Who is he to you?', 'People had many opinions about Jesus. Some thought he was John the Baptist, others a prophet. Then Jesus asked the disciples: "But what about you? Who do you say I am?" Peter answered: "God\'s Messiah."'],
      ['Only one thing is needed', 'Martha was busy with everything that had to be done. Mary sat at Jesus\' feet and listened. Jesus said to Martha: "You are worried and upset about many things, but few things are needed – or indeed only one."'],
      ['Teach us to pray', 'The disciples saw Jesus praying and asked: "Lord, teach us to pray." He gave them the Lord\'s Prayer and told of a friend knocking at midnight.'],
      ['Consider the lilies', 'Jesus tells of a rich farmer who built bigger barns but forgot God. Then he points to the ravens and the lilies: They do not sow or reap, yet God gives them what they need.'],
      ['Raised up', 'A woman had been bent over for eighteen years. She could not straighten up. Jesus saw her, laid his hands on her and said: "Woman, you are set free from your infirmity." Immediately she straightened up and praised God.'],
      ['A place at the table', 'Jesus tells of a great banquet where the invited guests made excuses. So the host sent his servant out to bring in the poor, the crippled, the blind and the lame, "so that my house will be full".'],
      ['Home to the Father', 'A sheep that wanders off, a coin that is lost, and a son who leaves home. In all three stories there is a party when the lost is found. The father saw his son while he was still a long way off, and ran to meet him.'],
      ['Faithful in little things', 'Jesus says: "Whoever can be trusted with very little can also be trusted with much." He tells of a rich man who lived in luxury while poor Lazarus lay at his gate. The rich man never saw him.'],
      ['The one who came back', 'Ten men with leprosy cried out to Jesus for help, and all ten were healed. But only one came back to say thank you, and he was a Samaritan.'],
      ['Don\'t give up', 'Jesus told of a widow who kept going to an unjust judge until she got justice. He told it to show that we should always pray and not give up.'],
      ['Today I must stay at your house', 'Zacchaeus was short in stature and had a bad reputation. He climbed a sycamore tree to see Jesus. Jesus stopped, looked up and said: "Come down immediately. I must stay at your house today."'],
      ['The rejected stone', 'The leaders in Jerusalem tried to trap Jesus with his words. He answered with a parable about tenants who killed the owner\'s son, and quoted the Psalms: The stone the builders rejected has become the cornerstone.'],
      ['Lift up your heads', 'A poor widow put two small coins into the temple treasury. Jesus said she gave more than all the rich, because she gave all she had. "Stand up and lift up your heads, because your redemption is drawing near."'],
      ['From manger to bread', 'Jesus gathered his disciples for the Passover meal. He took bread, gave thanks, broke it and said: "This is my body given for you." The child once laid in a manger, a feeding trough, became the bread that gives life.'],
      ['The manger and the cross', 'Both the manger and the cross were made of wood. The child born for us died for us. On the cross Jesus prayed for those who crucified him: "Father, forgive them, for they do not know what they are doing."'],
      ['He is alive! Merry Christmas!', 'The women came to the tomb and found it empty. The angels asked: "Why do you look for the living among the dead?" The child in the manger is the same one who rose from the dead. He is alive, and he is with us today.']
    ],
    es: [
      ['Dios cumple su palabra', 'Zacarías e Isabel habían esperado durante muchos años. María era una joven de un pueblo pequeño en el que nadie se fijaba. Sin embargo, fue allí donde Dios comenzó. El ángel le dijo a María: «Para Dios no hay nada imposible».'],
      ['Nacido para ti', 'No había lugar en el mesón. El Hijo de Dios fue acostado en un pesebre, y los primeros en oír la noticia fueron pastores que vigilaban de noche. El ángel dijo: «Hoy os ha nacido un Salvador».'],
      ['Preparad el camino', 'Juan el Bautista clamaba en el desierto: «¡Preparad el camino del Señor!». Cuando la gente le preguntaba qué debía hacer, su respuesta era concreta: Comparte con el que no tiene. Sé honesto. No te aproveches de los demás.'],
      ['Buenas noticias para los pobres', 'En la sinagoga de Nazaret, Jesús abrió el libro de Isaías y leyó: El Espíritu del Señor está sobre mí para anunciar buenas noticias a los pobres, libertad a los cautivos y vista a los ciegos. Luego dijo: «Hoy se ha cumplido esta Escritura».'],
      ['Echa la red otra vez', 'Pedro había pescado toda la noche sin sacar nada. Entonces Jesús le pidió que echara la red una vez más. «Pero en tu palabra echaré la red», respondió Pedro. La red se llenó tanto que casi se rompía.'],
      ['Ama como él ama', 'Jesús dice algo que lo pone todo al revés: Amad a vuestros enemigos. Haced bien a los que os odian. Bendecid a los que os maldicen. Sed misericordiosos, como vuestro Padre es misericordioso.'],
      ['Él te ve', 'Un oficial romano, una viuda a punto de enterrar a su hijo y una mujer de mala fama. Los tres se encontraron con Jesús en este capítulo, y los tres fueron vistos.'],
      ['Tierra que recibe', 'En la parábola del sembrador, la misma semilla cae en distintas tierras. Una parte es pisoteada, otra crece entre piedras y otra es ahogada por las preocupaciones, las riquezas y los placeres. Pero otra cae en buena tierra y da fruto.'],
      ['¿Quién es él para ti?', 'La gente tenía muchas opiniones sobre Jesús. Algunos pensaban que era Juan el Bautista, otros que era un profeta. Entonces Jesús preguntó a sus discípulos: «Y vosotros, ¿quién decís que soy yo?». Pedro respondió: «El Mesías de Dios».'],
      ['Solo una cosa es necesaria', 'Marta estaba muy ocupada con todo lo que había que hacer. María se sentó a los pies de Jesús y escuchaba. Jesús le dijo a Marta: «Te preocupas y te inquietas por muchas cosas, pero solo una cosa es necesaria».'],
      ['Enséñanos a orar', 'Los discípulos vieron a Jesús orar y le pidieron: «Señor, enséñanos a orar». Él les dio el Padrenuestro y les habló de un amigo que llamaba a la puerta a medianoche.'],
      ['Mirad los lirios', 'Jesús cuenta de un hombre rico que construyó graneros más grandes, pero se olvidó de Dios. Luego señala los cuervos y los lirios: no siembran ni cosechan, pero Dios les da lo que necesitan.'],
      ['Levantada', 'Una mujer llevaba dieciocho años encorvada. No podía enderezarse. Jesús la vio, puso las manos sobre ella y dijo: «Mujer, quedas libre de tu enfermedad». Al instante se enderezó y alabó a Dios.'],
      ['Un lugar en la mesa', 'Jesús cuenta de un gran banquete en el que los invitados pusieron excusas. Entonces el anfitrión envió a su siervo a traer a los pobres, los mancos, los ciegos y los cojos, «para que se llene mi casa».'],
      ['De vuelta al Padre', 'Una oveja que se pierde, una moneda que desaparece y un hijo que se va de casa. En las tres historias hay fiesta cuando lo perdido es hallado. El padre vio a su hijo cuando aún estaba lejos y corrió a su encuentro.'],
      ['Fiel en lo poco', 'Jesús dice: «El que es fiel en lo muy poco, también es fiel en lo mucho». Cuenta de un hombre rico que vivía en abundancia mientras el pobre Lázaro yacía a su puerta. El rico nunca lo vio.'],
      ['El único que volvió', 'Diez leprosos clamaron a Jesús pidiendo ayuda, y los diez fueron sanados. Pero solo uno volvió para dar gracias, y era samaritano.'],
      ['No te rindas', 'Jesús habló de una viuda que acudía una y otra vez a un juez injusto hasta que se le hizo justicia. Lo contó para mostrar que debemos orar siempre y no desanimarnos.'],
      ['Hoy debo quedarme en tu casa', 'Zaqueo era pequeño de estatura y tenía mala fama. Subió a un sicómoro para ver a Jesús. Jesús se detuvo, miró hacia arriba y dijo: «Baja enseguida, porque hoy debo quedarme en tu casa».'],
      ['La piedra desechada', 'Los líderes de Jerusalén intentaron atrapar a Jesús en sus palabras. Él respondió con una parábola sobre unos labradores que mataron al hijo del dueño, y citó los Salmos: La piedra que desecharon los constructores se ha convertido en la piedra angular.'],
      ['Levantad la cabeza', 'Una viuda pobre echó dos pequeñas monedas en el arca del templo. Jesús dijo que ella dio más que todos los ricos, porque dio todo lo que tenía. «Erguíos y levantad la cabeza, porque vuestra redención está cerca».'],
      ['Del pesebre al pan', 'Jesús reunió a sus discípulos para la cena de la Pascua. Tomó el pan, dio gracias, lo partió y dijo: «Esto es mi cuerpo, que por vosotros es dado». El niño acostado en un pesebre llegó a ser el pan que da vida.'],
      ['El pesebre y la cruz', 'Tanto el pesebre como la cruz eran de madera. El niño que nació por nosotros murió por nosotros. En la cruz Jesús oró por los que lo crucificaban: «Padre, perdónalos, porque no saben lo que hacen».'],
      ['¡Él vive! ¡Feliz Navidad!', 'Las mujeres llegaron al sepulcro y lo encontraron vacío. Los ángeles preguntaron: «¿Por qué buscáis entre los muertos al que vive?». El niño del pesebre es el mismo que resucitó. Él vive y está con nosotros hoy.']
    ]
  };

  var TEXT = {
    no: {
      months: 'desember', short: 'des.', chapter: 'Lukas', today: 'I dag', opens: 'Åpner',
      watch: 'Se dagens video', watchSub: 'Hilde Karin leser Lukas {n}', watchYt: 'Se på YouTube', watchYtSub: 'Videoen ligger på YouTube-kanalen vår',
      listen: 'Lytt i podkasten', listenSub: '«Tro og Liv» på Spotify',
      read: 'Les hele andakten', readSub: 'Andakt og bønn i leseplanen',
      share: 'Del luken', shared: 'Lenken er kopiert',
      lockedMsg: 'Denne luken åpner {d}. desember kl. 08.00. Kom tilbake da!',
      before: 'Vi starter om', beforeUnit: ['dag', 'dager'], running: 'Dagens luke', of: 'av 24', after: 'God jul!', afterUnit: 'Alle 24 lukene er åpne',
      close: 'Lukk', open: 'Åpne luke {d}', planUrl: '/leseplan-detaljer?id=' + PLAN_ID,
      back: 'Tilbake til kalenderen', langLabel: 'Språk', prev: 'Forrige luke', next: 'Neste luke', noEnVideo: 'Den engelske videoen publiseres kl. 18.00 (norsk tid). Kom tilbake i kveld!', noVideo: 'Videoen kommer snart. Se etter den på YouTube-kanalen vår.', podcastNo: '«Tro og Liv» på Spotify (norsk)'
    },
    en: {
      months: 'December', short: 'Dec', chapter: 'Luke', today: 'Today', opens: 'Opens',
      watch: "Watch today's video", watchSub: 'Hilde Karin reads Luke {n}', watchYt: 'Watch on YouTube', watchYtSub: 'The video is on our YouTube channel',
      listen: 'Listen to the podcast', listenSub: '"Tro og Liv" on Spotify (Norwegian)',
      read: 'Read the full devotional', readSub: 'Devotional and prayer in the reading plan',
      share: 'Share this door', shared: 'Link copied',
      lockedMsg: 'This door opens on {d} December at 6 pm CET. Come back then!',
      before: 'We start in', beforeUnit: ['day', 'days'], running: "Today's door", of: 'of 24', after: 'Merry Christmas!', afterUnit: 'All 24 doors are open',
      close: 'Close', open: 'Open door {d}', planUrl: '/en/reading-plan-details?id=' + PLAN_ID,
      back: 'Back to the calendar', langLabel: 'Language', prev: 'Previous door', next: 'Next door', noEnVideo: 'The English version is published at 6 pm CET. Check back this evening!', noVideo: 'The video is coming soon. Look for it on our YouTube channel.', podcastNo: '"Tro og Liv" on Spotify (Norwegian)'
    },
    es: {
      months: 'diciembre', short: 'dic.', chapter: 'Lucas', today: 'Hoy', opens: 'Abre el',
      watch: 'Ver el vídeo de hoy', watchSub: 'Hilde Karin lee Lucas {n}', watchYt: 'Ver en YouTube', watchYtSub: 'El vídeo está en nuestro canal de YouTube',
      listen: 'Escuchar el pódcast', listenSub: '«Tro og Liv» en Spotify (en noruego)',
      read: 'Leer el devocional completo', readSub: 'Devocional y oración en el plan de lectura',
      share: 'Compartir', shared: 'Enlace copiado',
      lockedMsg: 'Esta casilla se abre el {d} de diciembre a las 18:00 (CET). ¡Vuelve entonces!',
      before: 'Empezamos en', beforeUnit: ['día', 'días'], running: 'Casilla de hoy', of: 'de 24', after: '¡Feliz Navidad!', afterUnit: 'Las 24 casillas están abiertas',
      close: 'Cerrar', open: 'Abrir casilla {d}', planUrl: '/es/detalles-plan-lectura?id=' + PLAN_ID,
      back: 'Volver al calendario', langLabel: 'Idioma', prev: 'Casilla anterior', next: 'Casilla siguiente', noEnVideo: 'La versión en inglés se publica a las 18:00 (CET). ¡Vuelve esta tarde!', noVideo: 'El vídeo llegará pronto. Búscalo en nuestro canal de YouTube.', podcastNo: '«Tro og Liv» en Spotify (en noruego)'
    }
  };

  var lang = (document.documentElement.lang || 'no').slice(0, 2);
  if (!DAYS[lang]) lang = 'no';
  var t = TEXT[lang];
  var days = DAYS[lang];

  // Dagens dato og time i norsk tid (Europe/Oslo), uansett hvor besøkeren er.
  function osloNow() {
    try {
      var parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Oslo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
      var o = {}; parts.forEach(function (p) { o[p.type] = +p.value; });
      return { y: o.year, m: o.month, d: o.day, h: o.hour };
    } catch (e) {
      var n = new Date(); return { y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate(), h: n.getHours() };
    }
  }
  var now = osloNow();
  // Lukene åpner når dagens video kommer: kl. 08.00 på norsk, kl. 18.00 på engelsk og spansk (engelsk video).
  var OPEN_HOUR = lang === 'no' ? 8 : 18;
  function releasedDay(hour) { return now.y > YEAR ? 99 : now.y < YEAR || now.m < 12 ? 0 : now.d - (now.h < hour ? 1 : 0); }
  var dayNow = releasedDay(OPEN_HOUR);
  // Siste dag som har sin video ute: norsk kl. 08.00, engelsk kl. 18.00 (gjelder også når man bytter språk inne i en luke).
  var videoDay = { no: releasedDay(8), en: releasedDay(18) };
  // Hvor mange luker er åpne (0–24)?
  var openCount = Math.max(0, Math.min(dayNow, 24));
  var todayDoor = dayNow >= 1 && dayNow <= 24 ? dayNow : 0;

  var opened = {};
  try { opened = JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch (e) { opened = {}; }
  function remember(d) { opened[d] = 1; try { localStorage.setItem(STORE_KEY, JSON.stringify(opened)); } catch (e) { /* valgfritt */ } }

  function fmt(s, n) { return s.replace('{n}', n).replace('{d}', n); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var ICON = {
    lock: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    star: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7.1L12 17.3 5.8 21l1.6-7.1L2 9.2l7.1-.6z"/></svg>',
    play: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    audio: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/></svg>',
    book: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
    share: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4"/><path d="m15.4 6.5-6.8 4"/></svg>',
    arrow: '<svg class="jk-arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
    back: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>',
    left: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
    close: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>'
  };

  /* ---------- Videoer og podkast ---------- */
  // Videoer finnes både på norsk og engelsk. Podkasten finnes bare på norsk.
  var media = { no: {}, en: {}, podcast: {} };
  Object.keys(VIDEOS.no).forEach(function (d) { media.no[d] = VIDEOS.no[d]; });
  Object.keys(VIDEOS.en).forEach(function (d) { media.en[d] = VIDEOS.en[d]; });

  function fetchItems(url) {
    return fetch(url).then(function (r) { return r.json(); }).then(function (data) { return (data && data.items) || []; }).catch(function () { return []; });
  }
  function loadVideos() {
    // Kanalens RSS-feed (uten API-nøkkel, alltid fersk) først, så søk via API-et som reserve.
    return Promise.all([
      fetchItems('/api/youtube?action=rss&channelId=' + CHANNEL_ID),
      fetchItems('/api/youtube?action=channel&channelId=' + CHANNEL_ID + '&maxResults=50')
    ]).then(function (lists) {
      var items = lists[0].concat(lists[1]);
      items.slice().reverse().forEach(function (it) {
        var id = it.id && it.id.videoId; var title = (it.snippet && it.snippet.title || '').replace(/&amp;/g, '&');
        if (!id) return;
        var m = title.match(/(?:Advent|Chri\w{0,2}mas)\s*Calendar\s*[:–-]?\s*Luke\s+(\d{1,2})\b/i);
        if (m) { if (!media.en[+m[1]]) media.en[+m[1]] = id; return; }
        if (/^\d+\.\s/.test(title)) return; // nummererte kopier til podkasten hoppes over
        m = title.match(/Julekalender\s*[:–-]?\s*Lukas\s+(\d{1,2})\b/i) || title.match(/^Lukas\s*evangeliet\s+kap(?:ittel)?\.?\s*(\d{1,2})\b/i);
        if (m && !media.no[+m[1]]) media.no[+m[1]] = id;
      });
    }).catch(function () { /* faller tilbake til YouTube-kanalen */ });
  }
  function loadPodcast() {
    return fetch('/api/getPodcast').then(function (r) { return r.json(); }).then(function (data) {
      var items = (data && (data.items || (data.feed && data.feed.items) || (data.rss && data.rss.channel && data.rss.channel.item))) || [];
      items.forEach(function (it) {
        var m = (it.title || '').match(/Julekalender\s*[:–-]?\s*Lukas\s+(\d{1,2})\b/i);
        if (m && it.link && !media.podcast[+m[1]]) media.podcast[+m[1]] = it.link;
      });
    }).catch(function () { /* faller tilbake til showet */ });
  }
  var mediaReady = Promise.all([loadVideos(), loadPodcast()]);

  /* ---------- Nedtelling i toppen ---------- */
  function renderCount() {
    var label = document.getElementById('jk-count-label');
    var num = document.getElementById('jk-count-num');
    var unit = document.getElementById('jk-count-unit');
    var dots = document.getElementById('jk-days');
    if (!label) return;
    if (openCount === 0) {
      var start = new Date(Date.UTC(YEAR, 11, 1)); var today = new Date(Date.UTC(now.y, now.m - 1, now.d));
      var diff = Math.max(1, Math.round((start - today) / 86400000));
      label.textContent = t.before; num.textContent = diff; unit.textContent = diff === 1 ? t.beforeUnit[0] : t.beforeUnit[1];
    } else if (todayDoor) {
      label.textContent = t.running; num.textContent = todayDoor + '.'; unit.textContent = t.months;
    } else {
      label.textContent = t.after; num.textContent = '24'; unit.textContent = t.afterUnit;
    }
    for (var i = 1; i <= 24; i++) {
      var s = document.createElement('span');
      if (i === todayDoor) s.className = 'is-today'; else if (i <= openCount) s.className = 'is-done';
      dots.appendChild(s);
    }
  }

  /* ---------- Lukene ---------- */
  var grid = document.getElementById('jk-grid');
  function stateIcon(d) {
    if (d > openCount) return ICON.lock;
    if (opened[d]) return ICON.check;
    if (d === todayDoor) return ICON.star;
    return '';
  }
  function renderDoors() {
    if (!grid) return;
    grid.innerHTML = '';
    for (var d = 1; d <= 24; d++) {
      var li = document.createElement('li');
      var locked = d > openCount;
      var b = el('button', 'jk-door' + (locked ? ' is-locked' : '') + (d === todayDoor ? ' is-today' : '') + (opened[d] ? ' is-opened' : ''));
      b.type = 'button'; b.dataset.day = d; b.id = 'jk-door-' + d;
      b.setAttribute('aria-label', locked ? fmt(t.lockedMsg, d) : fmt(t.open, d) + ': ' + days[d - 1][0]);
      var icon = stateIcon(d);
      b.innerHTML = '<span class="jk-num">' + d + '</span>' + (icon ? '<span class="jk-state">' + icon + '</span>' : '') +
        '<span class="jk-bottom"><span class="jk-date">' + (d === todayDoor ? t.today + ' · ' : locked ? t.opens + ' ' : '') + d + '. ' + t.short + '</span>' +
        (locked ? '' : '<span class="jk-title">' + esc(days[d - 1][0]) + '</span>') + '</span>';
      li.appendChild(b); grid.appendChild(li);
    }
  }

  /* ---------- Luken som egen side (#luke-N) ---------- */
  var LANG_KEY = 'hkm_julekalender_lang';
  var LANG_NAMES = { no: 'Norsk', en: 'English', es: 'Español' };
  var langChoices = lang === 'es' ? ['es', 'en', 'no'] : ['no', 'en'];
  var readLang = lang === 'es' ? 'es' : lang;
  try { var saved = localStorage.getItem(LANG_KEY); if (saved && langChoices.indexOf(saved) > -1) readLang = saved; } catch (e) { /* valgfritt */ }

  var dayView = document.getElementById('jk-day');
  var calendarParts = document.querySelectorAll('[data-jk-calendar]');
  var currentDay = 0;
  var pushedByUs = false;

  function card(href, icon, title, sub, external) {
    return '<a class="jk-action" href="' + esc(href) + '"' + (external ? ' target="_blank" rel="noopener"' : '') + '>' + icon +
      '<span><strong>' + esc(title) + '</strong>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span></a>';
  }
  function videoBlock(d, tt) {
    var videoLang = readLang === 'no' ? 'no' : 'en';
    var id = d <= videoDay[videoLang] ? media[videoLang][d] : null;
    if (!id && videoLang === 'en') return '<div class="jk-video jk-video-empty"><p>' + esc(tt.noEnVideo) + '</p></div>';
    if (!id) return '<div class="jk-video jk-video-empty"><p>' + esc(tt.noVideo) + '</p><a class="fst-btn fst-btn-primary" href="' + CHANNEL_URL + '" target="_blank" rel="noopener">' + esc(tt.watchYt) + '</a></div>';
    return '<div class="jk-video"><iframe data-privacy-src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?rel=0" title="' + esc(t.chapter + ' ' + d) + '" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div>';
  }
  function renderDay(d) {
    var locked = d > openCount;
    var text = DAYS[readLang][d - 1];
    var tt = TEXT[readLang]; // innholdet følger valgt språk
    var html = '<div class="jk-day-top"><div class="fst-wrap jk-day-wrap">' +
      '<a class="jk-back" href="#luker" id="jk-back">' + ICON.back + '<span>' + esc(t.back) + '</span></a>' +
      '<span class="fst-overline">' + (readLang === 'en' ? TEXT.en.months + ' ' + d : d + '. ' + TEXT[readLang].months) + ' · ' + TEXT[readLang].chapter + ' ' + d + '</span>';
    if (locked) {
      html += '<h1>' + esc(fmt(t.lockedMsg, d)) + '</h1></div></div>';
      dayView.innerHTML = html; return;
    }
    html += '<h1 id="jk-day-title">' + esc(text[0]) + '</h1>';
    html += '<div class="jk-lang" role="group" aria-label="' + esc(t.langLabel) + '">' + langChoices.map(function (l) {
      return '<button type="button" data-lang="' + l + '" aria-pressed="' + (l === readLang) + '">' + LANG_NAMES[l] + '</button>';
    }).join('') + '</div></div></div>';
    html += '<div class="fst-wrap jk-day-wrap jk-day-body"><div class="jk-main">' + videoBlock(d, tt) + '</div>' +
      '<div class="jk-side"><p class="jk-text" lang="' + readLang + '">' + esc(text[1]) + '</p>' +
      '<div class="jk-actions">' +
      card(media.podcast[d] || SPOTIFY_SHOW, ICON.audio, tt.listen, tt.podcastNo, true) +
      card(tt.planUrl, ICON.book, tt.read, tt.readSub, false) +
      '<button type="button" class="jk-action" id="jk-share">' + ICON.share + '<span><strong>' + esc(tt.share) + '</strong><small id="jk-share-msg"></small></span></button>' +
      '</div></div></div>';
    dayView.innerHTML = html;

    dayView.querySelectorAll('.jk-lang button').forEach(function (b) {
      b.addEventListener('click', function () {
        readLang = b.dataset.lang;
        try { localStorage.setItem(LANG_KEY, readLang); } catch (e) { /* valgfritt */ }
        renderDay(d);
        var nb = dayView.querySelector('.jk-lang button[data-lang="' + readLang + '"]'); if (nb) nb.focus();
      });
    });
    var share = document.getElementById('jk-share');
    share.addEventListener('click', function () {
      var url = location.origin + location.pathname + '#luke-' + d;
      if (navigator.share) { navigator.share({ title: text[0], url: url }).catch(function () {}); return; }
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { document.getElementById('jk-share-msg').textContent = tt.shared; });
    });
  }
  function showDay(d) {
    currentDay = d;
    calendarParts.forEach(function (n) { n.hidden = true; });
    dayView.hidden = false;
    document.body.classList.add('jk-day-open');
    renderDay(d);
    window.scrollTo(0, 0);
    var h = document.getElementById('jk-day-title'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    if (d <= openCount) {
      remember(d); renderDoors();
      mediaReady.then(function () { if (currentDay === d && !dayView.hidden) renderDay(d); });
    }
  }
  function showCalendar(scrollToDoor) {
    var last = currentDay; currentDay = 0;
    dayView.hidden = true; dayView.innerHTML = '';
    document.body.classList.remove('jk-day-open');
    calendarParts.forEach(function (n) { n.hidden = false; });
    var door = last && document.getElementById('jk-door-' + last);
    if (scrollToDoor && door) { door.scrollIntoView({ block: 'center' }); door.focus({ preventScroll: true }); }
  }
  function route() {
    var m = location.hash.match(/^#luke-(\d{1,2})$/);
    var d = m ? +m[1] : 0;
    if (d >= 1 && d <= 24) showDay(d); else if (currentDay) showCalendar(true);
  }
  function go(d) {
    pushedByUs = true;
    history.pushState({ jk: d }, '', '#luke-' + d);
    showDay(d);
  }
  window.addEventListener('popstate', route);
  window.addEventListener('hashchange', route);
  if (dayView) dayView.addEventListener('click', function (e) {
    var back = e.target.closest('#jk-back');
    if (back) {
      e.preventDefault();
      if (pushedByUs && history.state && history.state.jk) history.back();
      else { history.pushState(null, '', location.pathname + location.search); showCalendar(true); }
      return;
    }
    var pg = e.target.closest('[data-go]');
    if (pg) { e.preventDefault(); history.replaceState({ jk: +pg.dataset.go }, '', '#luke-' + pg.dataset.go); showDay(+pg.dataset.go); }
  });
  if (grid) grid.addEventListener('click', function (e) {
    var b = e.target.closest('.jk-door'); if (!b) return;
    var d = +b.dataset.day;
    if (d > openCount) return;
    go(d);
  });
  document.querySelectorAll('[data-jk-today]').forEach(function (a) {
    if (!openCount) { a.setAttribute('href', '#luker'); return; }
    a.addEventListener('click', function (e) { e.preventDefault(); go(todayDoor || 24); });
  });

  renderCount();
  renderDoors();
  route();

  // Topp-luft under den faste menyen (samme som faste-siden)
  var page = document.querySelector('.fst-page');
  function setTop() {
    var h = document.getElementById('header') || document.querySelector('header.header');
    if (!h || !page) return;
    var r = h.getBoundingClientRect(); var b = Math.round(Math.max(r.bottom, r.height));
    page.style.setProperty('--fst-header-h', (b > 40 ? b : 88) + 'px');
  }
  setTop(); window.addEventListener('load', setTop); window.addEventListener('resize', setTop);
})();
