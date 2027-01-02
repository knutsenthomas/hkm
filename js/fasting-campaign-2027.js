// Published Norwegian campaign, 4–24 January 2027. Spanish translation follows
// the same 21 days and the titles on es/ayuno.html. Keep the existing Firestore
// plan ID, day numbers, Bible references and progress keys unchanged.
export const FASTING_PLAN_ID = '21-dager-bonn-og-faste';
const PRODUCT_ORIGIN = 'https://hiskingdomdesigns.no/produkt/';
const PRODUCT_IDS = {
  no: '77f0ae24-0f07-fc56-99f6-fd8d15e6170a',
  en: 'e90a7224-9379-8d97-cf4b-01e52eb71d46',
  es: '78170401-2353-2a27-e3fb-527b1b2ff6ed'
};
const PDF_COPY = {
  no: { label: 'Kjøp PDF – skriv ut selv', detail: 'Digital PDF til nedlasting etter kjøp. Ingen fysisk vare sendes.' },
  en: { label: 'Buy the print-at-home PDF', detail: 'Digital PDF to download after purchase. No physical item is shipped.' },
  es: { label: 'Comprar el PDF para imprimir en casa', detail: 'PDF digital para descargar tras la compra. No se envía ningún producto físico.' }
};
export function fastingPdf(planId, lang) {
  if (planId !== FASTING_PLAN_ID || !Object.hasOwn(PRODUCT_IDS, lang)) return null;
  return { url: PRODUCT_ORIGIN + PRODUCT_IDS[lang], ...PDF_COPY[lang] };
}

const esRows = [
  [
    "Primero el reino de Dios",
    "A menudo vivimos con una lista en la que Dios queda en algún lugar del medio. Jesús cambia el orden: búscalo primero a él, y todo lo demás encuentra su lugar. El ayuno es una forma práctica de volver a ponerlo en primer lugar.",
    "Repasa tu día y elige una cosa que quieras dejar a un lado para darle a Dios la primera parte de tu tiempo.",
    [
      "Que Dios tenga el primer lugar en tus pensamientos, tu tiempo y tus decisiones",
      "Que tu anhelo por él sea más fuerte que tus hábitos",
      "Que notes que él es suficiente cuando sueltas"
    ]
  ],
  [
    "El Espíritu y el cuerpo",
    "Jesús sabe que la voluntad puede ser fuerte mientras el cuerpo es débil. Cuando sientas hambre, no es una derrota, sino un recordatorio de apoyarte en el Espíritu. Quien sigue al Espíritu recibe fuerzas que no provienen de sí mismo.",
    "Cada vez que sientas hambre o un antojo hoy, haz una oración breve: «Espíritu, fortaléceme».",
    [
      "Fuerza para resistir lo que te aleja de Dios",
      "Que tus pensamientos se llenen de lo que da vida",
      "Descanso y perseverancia para el cuerpo"
    ]
  ],
  [
    "La mirada en Jesús",
    "Lo que más miramos nos va formando. Las pantallas, las preocupaciones y las opiniones de los demás nos roban fácilmente la atención. El ayuno nos ayuda a levantar la mirada y a mirar primero a Jesús cada mañana.",
    "Empieza el día sin teléfono durante los primeros 20 minutos y dedica ese tiempo a la oración y a la Palabra.",
    [
      "Un corazón indiviso que mira a Jesús",
      "Libertad de las distracciones que te hacen perder el enfoque",
      "Claridad para avanzar por el camino que él te muestra"
    ]
  ],
  [
    "Un corazón abierto",
    "Hace falta valentía para pedirle a Dios que examine nuestro corazón. No lo hace para buscar faltas que castigar, sino para abrir espacio a algo mejor. Lo que él te muestre, también te ayudará a dejarlo atrás.",
    "Dedica diez minutos de silencio y pregunta: «Señor, ¿hay algo en mí que no te agrada?». Escribe lo que percibas.",
    [
      "Valentía para ser sincero delante de Dios",
      "Que los motivos ocultos y las viejas heridas salgan a la luz",
      "Una vida santa que nazca del amor y no del miedo"
    ]
  ],
  [
    "Cuando el corazón vuelve a arder",
    "A los discípulos que iban camino a Emaús les ardía el corazón cuando Jesús les explicaba las Escrituras. Ese mismo fuego puede encenderse hoy. Rara vez nace de grandes experiencias, sino del tiempo que pasamos con él.",
    "Lee despacio dos veces los versículos de hoy y detente en la palabra que más te toque.",
    [
      "Un nuevo anhelo por la Palabra de Dios",
      "Que lo que se ha enfriado vuelva a calentarse",
      "Que el Espíritu Santo te llene de nuevo"
    ]
  ],
  [
    "Amor que cubre",
    "El ayuno no se trata solo de ti y de Dios, sino también de las personas que te rodean. La amargura y los conflictos del pasado ocupan espacio en el corazón. Dios sana los corazones quebrantados y da fuerzas para perdonar y amar.",
    "Piensa en una persona con la que tienes una relación difícil y ora hoy por bendición sobre ella.",
    [
      "Sanidad en las relaciones que han sufrido heridas",
      "Gracia para perdonar y ser perdonado",
      "Que el amor sea más fuerte que el orgullo"
    ]
  ],
  [
    "Volver a casa",
    "Arrepentirse no es hundirse en la vergüenza, sino dar la vuelta y volver a casa, al Padre. Él promete escuchar, perdonar y sanar. El ayuno que le agrada también nos hace más atentos a las necesidades de los demás.",
    "Arregla las cosas con Dios en oración y da un paso concreto para reparar algo con una persona.",
    [
      "Un corazón humilde y sincero",
      "Que Dios perdone y limpie lo que está mal",
      "Sanidad para tu país, tu ciudad y tu iglesia"
    ]
  ],
  [
    "Dios no llega tarde",
    "Los trabajadores contratados a la undécima hora recibieron el salario completo. Dios ve a quienes llevan mucho tiempo esperando. Él puede devolver lo que se ha perdido y sacarnos del lodo cuando llegue el momento.",
    "Escribe una oración cuya respuesta llevas mucho tiempo esperando y entrégasela de nuevo a Dios.",
    [
      "Fe y paciencia mientras esperas",
      "Que el desánimo se transforme en esperanza",
      "Que Dios intervenga en lo que lleva tiempo estancado"
    ]
  ],
  [
    "Honra en lugar de vergüenza",
    "Dios promete que su pueblo recibirá honra donde antes llevaba vergüenza. Él no desperdicia nada de lo que hemos vivido. Puede usarlo todo para el bien de quienes lo aman.",
    "Menciona ante Dios un área en la que hayas sentido vergüenza y dale gracias porque él puede transformar esa situación.",
    [
      "Que la vergüenza sea reemplazada por gozo y honra",
      "Que Dios use también lo doloroso para algo bueno",
      "Que tu vida se convierta en un testimonio de su bondad"
    ]
  ],
  [
    "Derribar y construir de nuevo",
    "Gedeón tuvo que derribar el altar de su padre antes de poder construir un altar para el Señor. A veces hay que derribar algo antiguo antes de que llegue lo nuevo. Jesús ya ganó la victoria en la cruz, y permanecemos en ella.",
    "¿Hay algo en lo que hayas confiado en lugar de Dios? Dilo en voz alta y entrégaselo a Jesús.",
    [
      "Que puedas dejar ir todo lo que ha ocupado el lugar de Dios",
      "Libertad de los patrones que se repiten en tu familia",
      "Vivir en la victoria que Jesús ha ganado"
    ]
  ],
  [
    "Quédate quieto y mira",
    "Israel tenía el mar delante y al enemigo detrás. Moisés les pidió que se quedaran quietos y vieran cómo el Señor los salvaría. Dios abrió un camino donde no lo había. Él sigue siendo el mismo hoy.",
    "Escribe lo que ahora parece imposible y coloca ese papel dentro de tu Biblia como una oración.",
    [
      "Paz en medio de la presión y el miedo",
      "Que Dios abra un camino donde todo parece cerrado",
      "Que puedas ver su poder y contar lo que ha hecho"
    ]
  ],
  [
    "La unción que libera",
    "Jesús pasó haciendo el bien y sanando a todos los que estaban bajo el poder del diablo, porque Dios estaba con él. El mismo Espíritu está con nosotros. Lo que nos ha mantenido atados durante mucho tiempo debe ceder ante su presencia.",
    "Ora hoy específicamente por una atadura en tu vida y, si puedes, pide a un amigo que ore contigo.",
    [
      "Que las adicciones y el miedo pierdan su dominio",
      "Sanidad de las heridas que han dejado las ataduras",
      "Que tu libertad también inspire a otros"
    ]
  ],
  [
    "Paz cuando llega la oscuridad",
    "La noche puede ser la parte más difícil. Los pensamientos y las preocupaciones ocupan más espacio cuando todo queda en silencio. Dios promete paz a quien confía en él y nos da la seguridad de acostarnos y dormir.",
    "Antes de dormir esta noche, lee en voz alta el versículo de Salmo 4 que habla de acostarse en paz y entrega la noche a Dios.",
    [
      "Buen descanso y noches seguras",
      "Que la ansiedad y la inquietud pierdan su dominio",
      "Que tu hogar se llene de la paz de Dios"
    ]
  ],
  [
    "Tu casa",
    "Pablo le prometió al carcelero de Filipos que tanto él como toda su casa podían ser salvos. Dios tiene un corazón para toda la familia. Tus oraciones por las personas que amas no son en vano, aunque todavía no veas respuestas.",
    "Escribe los nombres de tu familia y ora por cada persona por su nombre.",
    [
      "Salvación y cercanía a Jesús para toda la familia",
      "Protección y bendición sobre los niños y los jóvenes",
      "Que el hogar sea un lugar donde Dios sea bienvenido"
    ]
  ],
  [
    "Lo que Dios devuelve",
    "Job perdió casi todo, pero Dios le devolvió el doble cuando oró por sus amigos. Los que regresaron del cautiverio sintieron tanta alegría que les parecía estar soñando. Dios restaura.",
    "Ora por otra persona que haya perdido algo antes de orar por ti mismo.",
    [
      "Que se restauren los años y las oportunidades perdidas",
      "Gozo que sustituya al dolor",
      "Un corazón que se alegre de las bendiciones de otros"
    ]
  ],
  [
    "Cuando Dios se apresura",
    "José pasó años en prisión, pero en un solo día fue llevado ante el rey. Dios tiene su tiempo, y cuando llega, las cosas pueden avanzar deprisa. Él mismo promete actuar rápidamente en el momento oportuno.",
    "Da gracias hoy a Dios por lo que todavía no ves, como si la respuesta ya estuviera en camino.",
    [
      "Confianza en que Dios tiene el control del tiempo",
      "Que estés preparado cuando se abra la puerta",
      "Sabiduría para esperar sin tomar atajos"
    ]
  ],
  [
    "Puertas que solo él puede abrir",
    "Jesús tiene la llave. Lo que él abre nadie puede cerrarlo, y lo que él cierra nadie puede abrirlo. No necesitamos abrirnos paso a la fuerza. Podemos buscarlo y dejar que nos guíe al lugar correcto.",
    "Presenta a Dios una oportunidad o una decisión que tengas por delante y pídele que abra o cierre claramente la puerta.",
    [
      "Que Dios te guíe por las puertas correctas",
      "Favor delante de Dios y de las personas",
      "Valentía para avanzar cuando él abre"
    ]
  ],
  [
    "Todo le pertenece",
    "La plata y el oro pertenecen al Señor. Él nos da fuerzas para conseguir lo que necesitamos y puede darnos en abundancia para que tengamos suficiente y podamos compartir con los demás. El dinero se convierte en una herramienta cuando dejamos que Dios nos guíe.",
    "Revisa tus finanzas en oración y decide una manera de ser generoso con otras personas esta semana.",
    [
      "Libertad del miedo y la preocupación por el dinero",
      "Sabiduría para administrar lo que Dios te ha dado",
      "Un corazón más generoso"
    ]
  ],
  [
    "Orar por otros",
    "Pablo oraba constantemente por las iglesias que amaba. Pedía que comprendieran la voluntad de Dios y vivieran de manera digna de su llamado. El ayuno abre el corazón al mundo que hay más allá de nosotros mismos.",
    "Escoge una persona, un lugar y una causa, y ora por ellos durante diez minutos hoy.",
    [
      "Los líderes de tu país, municipio e iglesia",
      "Las personas que todavía no conocen a Jesús",
      "Que tú mismo llegues a ser un intercesor fiel"
    ]
  ],
  [
    "Luz que no se esconde",
    "Jeremías sentía la Palabra de Dios como un fuego en su corazón que no podía contener. Jesús nos llama luz del mundo. Lo que Dios ha encendido en nosotros durante el ayuno debe brillar en la vida cotidiana.",
    "Haz hoy una buena obra que señale a Jesús, sin que nadie tenga que saber que fuiste tú.",
    [
      "Un nuevo fervor en la fe y el servicio",
      "Que tu luz brille en el hogar y en el trabajo",
      "Valentía para contar lo que Dios hace"
    ]
  ],
  [
    "Él lo completará",
    "Quien siembra con lágrimas cosechará con alegría. El ayuno ha terminado, pero Dios aún no ha terminado su obra. Quien comenzó una buena obra en ti la llevará a término.",
    "Escribe cinco cosas que Dios haya hecho o te haya mostrado durante estas tres semanas y comparte una de ellas con alguien.",
    [
      "Gratitud por todo lo que Dios ha hecho en estos días",
      "Que lo nuevo eche raíces y crezca",
      "Que sigas buscándolo cada día"
    ]
  ]
];
const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const fastingSpanishDays = esRows.map(([title, body, step, prayers], i) => ({
  dayNumber: i + 1,
  title,
  prayerFocus: '<p><strong>Día ' + (i + 1) + ': ' + escapeHtml(title) + '</strong></p>'
    + '<p>' + escapeHtml(body) + '</p><p><strong>Paso de hoy:</strong> ' + escapeHtml(step) + '</p>'
    + '<p><strong>Ora por</strong></p><ul>' + prayers.map(p => '<li>' + escapeHtml(p) + '</li>').join('') + '</ul>'
}));
const weekTitles = ['De vuelta a la fuente', 'Libres para seguir', 'Enviados con esperanza'];
const weekDescriptions = [
  'Vuelve tu corazón a Dios y dale el primer lugar.',
  'Ora por libertad donde algo te ha frenado, y por tu familia.',
  'Recibe lo que Dios devuelve y levanta la mirada hacia los demás.'
];
export const fastingSpanishMetadata = {
  title: '21 días de oración y ayuno',
  description: 'Tres semanas en las que dejamos algo a un lado para dar más espacio a Dios, por nosotros mismos, por nuestras familias y por nuestra ciudad. Cada día incluye versículos bíblicos, una breve reflexión, un paso concreto y motivos de oración.',
  introduction: {
    description: 'El plan abarca tres semanas, cada una con su propio tema. Cada día lees algunos versículos bíblicos, das un paso concreto y oras por tres motivos. Te animamos a leer la enseñanza sobre el ayuno antes de comenzar.',
    themes: weekTitles.map((title,i) => ({
      title,
      description: 'Semana ' + (i + 1) + ': ' + fastingSpanishDays.slice(i * 7, i * 7 + 7).map(d => d.title).join(', ') + '.'
    })),
    structure: weekTitles.map((title,i) => ({range:'Días ' + (i*7+1) + '–' + (i*7+7), title, description: weekDescriptions[i]}))
  }
};

// Apply after existing localizations (including older Firestore day text). This is
// scoped to the fixed 2027 campaign on the website, not a general CMS fallback.
// Refuse a changed day structure rather than attaching a translation to the wrong day.
export function alignFastingSpanish(plan, raw, lang) {
  if (lang !== 'es' || plan?.id !== FASTING_PLAN_ID) return plan;
  const original = raw?.days;
  const localized = plan.days;
  if (!Array.isArray(original) || !Array.isArray(localized) || original.length !== 21 || localized.length !== 21) return plan;
  const expected = fastingSpanishDays.map(d => d.dayNumber).join(',');
  const dayNumbers = days => days.map(d => Number(d.dayNumber)).sort((a,b) => a-b).join(',');
  if (dayNumbers(original) !== expected || dayNumbers(localized) !== expected) return plan;
  const byDay = new Map(original.map(d => [Number(d.dayNumber), d]));
  return {
    ...plan,
    ...fastingSpanishMetadata,
    days: localized.map(d => {
      const n = Number(d.dayNumber);
      const tr = fastingSpanishDays[n - 1];
      const base = byDay.get(n);
      return { ...d, verses: base.verses, title: tr.title, prayerFocus: tr.prayerFocus };
    })
  };
}
