// =========================================================================
// HKM Chat – His Kingdom Ministry
// Moderne chat for nettsiden (desember 2026).
//
// Hjem-skjerm med teamet, åpningstid og raske svar, samtalevisning med
// gruppering, dato-skiller, «skriver…», sendt/lest-status, e-post inne i
// samtalen, emoji, vurdering, nedlasting, lyd og ulest-merke på knappen.
// Følger HKM-fargene (terrakotta, onyx, pergament), mørk modus og mobil.
//
// Meldingene går gjennom en «transport», slik at samme grensesnitt kan
// brukes mot Firestore (admin Innboks > Chat), Wix Inbox eller en demo:
//   window.HKM_CHAT_BACKEND = 'firestore' | 'wix' | 'demo'  (før lasting)
// =========================================================================

const DEFAULT_BACKEND = 'firestore';
const RETENTION_DAYS = 7;
const MAX_LENGTH = 4000;
const FIREBASE_CDN = 'https://www.gstatic.com/firebasejs/10.7.1/';
const STORE_KEY = 'hkm_chat_v2';
const PRESENCE_WINDOW_MS = 150000; // admin regnes som pålogget i 2,5 min etter siste livstegn

const TEAM = [
  { key: 'thomas', name: 'Thomas', img: '/img/chat/thomas.webp' },
  { key: 'hilde', name: 'Hilde Karin', img: '/img/chat/hilde-karin.webp' }
];

const PATHS = {
  no: { bible: '/bibel.html', studies: '/bibelstudier.html', events: '/arrangementer.html', podcast: '/podcast.html', give: '/donasjoner.html', regular: '/bli-fast-giver.html', contact: '/kontakt.html', privacy: '/personvern.html' },
  en: { bible: '/en/bibel.html', studies: '/en/bible-studies.html', events: '/en/events.html', podcast: '/en/podcast.html', give: '/en/donations.html', regular: '/en/regular-donors.html', contact: '/en/contact.html', privacy: '/en/privacy.html' },
  es: { bible: '/es/bibel.html', studies: '/es/estudios-biblicos.html', events: '/es/eventos.html', podcast: '/es/podcast.html', give: '/es/donaciones.html', regular: '/es/donantes-regulares.html', contact: '/es/contacto.html', privacy: '/es/privacidad.html' }
};

const T = {
  no: {
    locale: 'nb-NO',
    brand: 'His Kingdom Ministry',
    brandDesigns: 'His Kingdom Designs',
    team: 'Teamet i HKM',
    hello: 'Hei 👋',
    homeTitle: 'Hvordan kan vi hjelpe deg?',
    homeIntro: 'Still et spørsmål eller finn fram på nettsiden. Vi hjelper deg gjerne.',
    sendUs: 'Send oss en melding',
    continueConv: 'Fortsett samtalen',
    you: 'Du',
    onlineNow: 'Vi er her nå',
    replySoon: 'Vi svarer så fort vi kan',
    usuallyReplies: 'Vi svarer vanligvis innen noen timer',
    repliesShort: 'Svarer innen noen timer',
    nobodyOnline: 'Ingen av oss er pålogget akkurat nå. Skriv gjerne, så svarer vi vanligvis innen noen timer.',
    isOnline: (names) => `${names} er pålogget`,
    and: 'og',
    backAt: (day) => `Tilbake ${day} kl. 08`,
    offlineInfo: 'Vi er ikke på kontoret nå, men skriv gjerne. Vi svarer så snart vi er tilbake.',
    days: ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'],
    todayWord: 'i dag', tomorrow: 'i morgen',
    quickTitle: 'Raske svar',
    linksTitle: 'Snarveier',
    links: [
      { key: 'bible', label: 'Les i Bibelen', icon: 'book' },
      { key: 'events', label: 'Arrangementer', icon: 'calendar' },
      { key: 'podcast', label: 'Podkast', icon: 'mic' },
      { key: 'give', label: 'Gi en gave', icon: 'gift' }
    ],
    privacyFirestore: `Samtalen lagres i inntil ${RETENTION_DAYS} dager og leses bare av teamet vårt. Les om [personvern]({privacy}).`,
    privacyWix: 'Det du skriver, brukes bare til å svare deg. Les om [personvern]({privacy}).',
    placeholder: 'Skriv en melding …',
    send: 'Send',
    back: 'Tilbake',
    close: 'Lukk chat',
    open: 'Chat med oss',
    expand: 'Større vindu',
    collapse: 'Mindre vindu',
    more: 'Flere valg',
    newConv: 'Start ny samtale',
    download: 'Last ned samtalen',
    soundOn: 'Slå på lyd',
    soundOff: 'Slå av lyd',
    endChat: 'Avslutt og gi tilbakemelding',
    emoji: 'Emoji',
    typing: (n) => `${n} skriver …`,
    sending: 'Sender …',
    sent: 'Sendt',
    read: 'Lest',
    failed: 'Ikke sendt. Trykk for å prøve igjen.',
    waitingEmail: 'Venter på e-post',
    today: 'I dag',
    yesterday: 'I går',
    contactTitle: 'Hvor kan vi nå deg?',
    contactOptional: 'Legg igjen e-post, så får du svaret selv om du lukker siden.',
    contactRequired: 'Skriv e-posten din, så sender vi meldingen. Svaret kommer her og på e-post.',
    namePh: 'Navn (valgfritt)',
    emailPh: 'din@epost.no',
    save: 'Lagre',
    skip: 'Ikke nå',
    emailInvalid: 'Sjekk e-postadressen.',
    contactSaved: (e) => `Takk! Vi svarer deg her og på ${e}.`,
    rateTitle: 'Hvordan var samtalen?',
    rateGood: 'Bra',
    rateBad: 'Ikke bra',
    rateThanks: 'Takk for tilbakemeldingen! Du kan skrive igjen når som helst.',
    newMessage: 'Ny melding',
    unread: (n) => `${n} ulest${n === 1 ? '' : 'e'}`,
    nudge: 'Hei! Lurer du på noe? Skriv til oss her.',
    dismiss: 'Lukk',
    error: 'Noe gikk galt. Prøv igjen om litt.',
    transcriptTitle: 'Samtale med His Kingdom Ministry',
    topics: [
      { id: 'bible', icon: 'book', label: 'Bibelstudier og leseplaner', q: 'Hvor finner jeg bibelstudiene?' },
      { id: 'events', icon: 'calendar', label: 'Kommende arrangementer', q: 'Hvilke arrangementer kommer?' },
      { id: 'podcast', icon: 'mic', label: 'Podkast og undervisning', q: 'Hvor kan jeg lytte til podkasten?' },
      { id: 'give', icon: 'gift', label: 'Støtt arbeidet', q: 'Hvordan kan jeg gi?' },
      { id: 'contact', icon: 'mail', label: 'Kontakt oss', q: 'Hvordan kontakter jeg dere?' }
    ],
    answers: {
      bible: 'Du finner bibelstudier, undervisning og leseplaner under [Bibelstudier]({studies}). Bibelen kan du lese rett på nettsiden under [Bibelen]({bible}). Leter du etter noe bestemt? Skriv det her, så hjelper vi deg.',
      events: 'Alle møter, seminarer og kurs ligger under [Arrangementer]({events}). Der kan du også melde deg på.',
      podcast: 'Du kan lytte til podkasten og se undervisning under [Podkast]({podcast}).',
      give: 'Tusen takk for at du vil støtte arbeidet! Du kan gi en gave under [Gi en gave]({give}) eller [bli fast giver]({regular}). Med Vipps kan du gi til **938361**.',
      contact: 'Skriv til oss her i chatten, så svarer vi så fort vi kan. Du kan også sende e-post til **post@hiskingdomministry.no** eller bruke [kontaktsiden]({contact}).'
    },
    greeting: 'Hei! Velkommen til His Kingdom Ministry. Hva kan vi hjelpe deg med?',
    greetingDesigns: 'Velkommen til His Kingdom Designs. Hva kan vi hjelpe deg med?'
  },
  en: {
    locale: 'en-GB',
    brand: 'His Kingdom Ministry',
    brandDesigns: 'His Kingdom Designs',
    team: 'The HKM team',
    hello: 'Hi there 👋',
    homeTitle: 'How can we help you?',
    homeIntro: 'Ask a question or find your way around the site. We are happy to help.',
    sendUs: 'Send us a message',
    continueConv: 'Continue the conversation',
    you: 'You',
    onlineNow: 'We are here now',
    replySoon: 'We reply as soon as we can',
    usuallyReplies: 'We usually reply within a few hours',
    repliesShort: 'Replies within a few hours',
    nobodyOnline: 'None of us are online right now. Feel free to write, we usually reply within a few hours.',
    isOnline: (names) => `${names} ${names.includes(' and ') ? 'are' : 'is'} online`,
    and: 'and',
    backAt: (day) => `Back ${day} at 08:00`,
    offlineInfo: 'We are out of the office right now, but feel free to write. We will reply as soon as we are back.',
    days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    todayWord: 'today', tomorrow: 'tomorrow',
    quickTitle: 'Quick answers',
    linksTitle: 'Shortcuts',
    links: [
      { key: 'bible', label: 'Read the Bible', icon: 'book' },
      { key: 'events', label: 'Events', icon: 'calendar' },
      { key: 'podcast', label: 'Podcast', icon: 'mic' },
      { key: 'give', label: 'Give a gift', icon: 'gift' }
    ],
    privacyFirestore: `The conversation is kept for up to ${RETENTION_DAYS} days and only read by our team. Read our [privacy policy]({privacy}).`,
    privacyWix: 'What you write is only used to reply to you. Read our [privacy policy]({privacy}).',
    placeholder: 'Write a message …',
    send: 'Send',
    back: 'Back',
    close: 'Close chat',
    open: 'Chat with us',
    expand: 'Larger window',
    collapse: 'Smaller window',
    more: 'More options',
    newConv: 'Start a new conversation',
    download: 'Download the conversation',
    soundOn: 'Turn sound on',
    soundOff: 'Turn sound off',
    endChat: 'End and give feedback',
    emoji: 'Emoji',
    typing: (n) => `${n} is typing …`,
    sending: 'Sending …',
    sent: 'Sent',
    read: 'Read',
    failed: 'Not sent. Tap to try again.',
    waitingEmail: 'Waiting for email',
    today: 'Today',
    yesterday: 'Yesterday',
    contactTitle: 'Where can we reach you?',
    contactOptional: 'Leave your email and you will get our reply even if you close the page.',
    contactRequired: 'Enter your email and we will send your message. Our reply comes here and by email.',
    namePh: 'Name (optional)',
    emailPh: 'you@email.com',
    save: 'Save',
    skip: 'Not now',
    emailInvalid: 'Please check the email address.',
    contactSaved: (e) => `Thank you! We will reply here and to ${e}.`,
    rateTitle: 'How was the conversation?',
    rateGood: 'Good',
    rateBad: 'Not good',
    rateThanks: 'Thank you for the feedback! You can write again at any time.',
    newMessage: 'New message',
    unread: (n) => `${n} unread`,
    nudge: 'Hi! Anything on your mind? Write to us here.',
    dismiss: 'Close',
    error: 'Something went wrong. Please try again shortly.',
    transcriptTitle: 'Conversation with His Kingdom Ministry',
    topics: [
      { id: 'bible', icon: 'book', label: 'Bible studies and reading plans', q: 'Where can I find Bible studies?' },
      { id: 'events', icon: 'calendar', label: 'Upcoming events', q: 'What events are coming up?' },
      { id: 'podcast', icon: 'mic', label: 'Podcast and teaching', q: 'Where can I listen to the podcast?' },
      { id: 'give', icon: 'gift', label: 'Support the ministry', q: 'How can I give?' },
      { id: 'contact', icon: 'mail', label: 'Contact us', q: 'How do I contact you?' }
    ],
    answers: {
      bible: 'You will find Bible studies, teaching and reading plans under [Bible studies]({studies}). You can read the Bible right on the site under [Bible]({bible}). Looking for something specific? Write it here and we will help.',
      events: 'All meetings, seminars and courses are listed under [Events]({events}), where you can also sign up.',
      podcast: 'You can listen to the podcast and watch teaching under [Podcast]({podcast}).',
      give: 'Thank you so much for wanting to support the work! You can give a gift under [Give]({give}) or [become a regular donor]({regular}).',
      contact: 'Write to us here in the chat and we will reply as soon as we can. You can also email **post@hiskingdomministry.no** or use the [contact page]({contact}).'
    },
    greeting: 'Hi! Welcome to His Kingdom Ministry. How can we help you?',
    greetingDesigns: 'Welcome to His Kingdom Designs. How can we help you?'
  },
  es: {
    locale: 'es-ES',
    brand: 'His Kingdom Ministry',
    brandDesigns: 'His Kingdom Designs',
    team: 'El equipo de HKM',
    hello: '¡Hola! 👋',
    homeTitle: '¿Cómo podemos ayudarte?',
    homeIntro: 'Haz una pregunta o encuentra lo que buscas. Te ayudamos con gusto.',
    sendUs: 'Envíanos un mensaje',
    continueConv: 'Continuar la conversación',
    you: 'Tú',
    onlineNow: 'Estamos aquí ahora',
    replySoon: 'Respondemos lo antes posible',
    usuallyReplies: 'Solemos responder en unas horas',
    repliesShort: 'Responde en unas horas',
    nobodyOnline: 'Ahora no hay nadie conectado. Escríbenos y solemos responder en unas horas.',
    isOnline: (names) => `${names} ${names.includes(' y ') ? 'están' : 'está'} en línea`,
    and: 'y',
    backAt: (day) => `De vuelta ${day} a las 08:00`,
    offlineInfo: 'Ahora no estamos en la oficina, pero puedes escribirnos. Te responderemos en cuanto volvamos.',
    days: ['el domingo', 'el lunes', 'el martes', 'el miércoles', 'el jueves', 'el viernes', 'el sábado'],
    todayWord: 'hoy', tomorrow: 'mañana',
    quickTitle: 'Respuestas rápidas',
    linksTitle: 'Accesos directos',
    links: [
      { key: 'bible', label: 'Leer la Biblia', icon: 'book' },
      { key: 'events', label: 'Eventos', icon: 'calendar' },
      { key: 'podcast', label: 'Pódcast', icon: 'mic' },
      { key: 'give', label: 'Donar', icon: 'gift' }
    ],
    privacyFirestore: `La conversación se guarda hasta ${RETENTION_DAYS} días y solo la lee nuestro equipo. Lee nuestra [política de privacidad]({privacy}).`,
    privacyWix: 'Lo que escribes solo se usa para responderte. Lee nuestra [política de privacidad]({privacy}).',
    placeholder: 'Escribe un mensaje …',
    send: 'Enviar',
    back: 'Atrás',
    close: 'Cerrar chat',
    open: 'Chatea con nosotros',
    expand: 'Ventana más grande',
    collapse: 'Ventana más pequeña',
    more: 'Más opciones',
    newConv: 'Iniciar una conversación nueva',
    download: 'Descargar la conversación',
    soundOn: 'Activar sonido',
    soundOff: 'Silenciar',
    endChat: 'Terminar y valorar',
    emoji: 'Emoji',
    typing: (n) => `${n} está escribiendo …`,
    sending: 'Enviando …',
    sent: 'Enviado',
    read: 'Leído',
    failed: 'No enviado. Toca para intentarlo de nuevo.',
    waitingEmail: 'Esperando el correo',
    today: 'Hoy',
    yesterday: 'Ayer',
    contactTitle: '¿Dónde podemos contactarte?',
    contactOptional: 'Deja tu correo y recibirás la respuesta aunque cierres la página.',
    contactRequired: 'Escribe tu correo y enviaremos tu mensaje. La respuesta llegará aquí y por correo.',
    namePh: 'Nombre (opcional)',
    emailPh: 'tu@correo.com',
    save: 'Guardar',
    skip: 'Ahora no',
    emailInvalid: 'Revisa la dirección de correo.',
    contactSaved: (e) => `¡Gracias! Te responderemos aquí y en ${e}.`,
    rateTitle: '¿Qué tal la conversación?',
    rateGood: 'Bien',
    rateBad: 'No muy bien',
    rateThanks: '¡Gracias por tu opinión! Puedes volver a escribir cuando quieras.',
    newMessage: 'Mensaje nuevo',
    unread: (n) => `${n} sin leer`,
    nudge: '¡Hola! ¿Tienes alguna pregunta? Escríbenos aquí.',
    dismiss: 'Cerrar',
    error: 'Algo salió mal. Inténtalo de nuevo en un momento.',
    transcriptTitle: 'Conversación con His Kingdom Ministry',
    topics: [
      { id: 'bible', icon: 'book', label: 'Estudios bíblicos y planes', q: '¿Dónde encuentro estudios bíblicos?' },
      { id: 'events', icon: 'calendar', label: 'Próximos eventos', q: '¿Qué eventos vienen?' },
      { id: 'podcast', icon: 'mic', label: 'Pódcast y enseñanza', q: '¿Dónde puedo escuchar el pódcast?' },
      { id: 'give', icon: 'gift', label: 'Apoyar el ministerio', q: '¿Cómo puedo donar?' },
      { id: 'contact', icon: 'mail', label: 'Contacto', q: '¿Cómo puedo contactarlos?' }
    ],
    answers: {
      bible: 'Encontrarás estudios bíblicos, enseñanza y planes de lectura en [Estudios bíblicos]({studies}). Puedes leer la Biblia en la web en [Biblia]({bible}). ¿Buscas algo concreto? Escríbelo aquí y te ayudamos.',
      events: 'Todas las reuniones, seminarios y cursos están en [Eventos]({events}), donde también puedes inscribirte.',
      podcast: 'Puedes escuchar el pódcast y ver enseñanzas en [Pódcast]({podcast}).',
      give: '¡Muchas gracias por querer apoyar el trabajo! Puedes donar en [Donar]({give}) o [ser donante regular]({regular}).',
      contact: 'Escríbenos aquí en el chat y te responderemos lo antes posible. También puedes escribir a **post@hiskingdomministry.no** o usar la [página de contacto]({contact}).'
    },
    greeting: '¡Hola! Bienvenido a His Kingdom Ministry. ¿En qué podemos ayudarte?',
    greetingDesigns: 'Bienvenido a His Kingdom Designs. ¿En qué podemos ayudarte?'
  }
};

const EMOJIS = ['🙏', '❤️', '😊', '🙌', '👍', '✨', '😀', '😢', '🔥', '🎉', '🕊️', '✝️', '📖', '☀️', '💛', '👋'];

// ---------- Ikoner (Feather-stil, 24px rutenett) ----------
const ICONS = {
  chat: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  send: '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4 20-7z"/>',
  more: '<circle cx="12" cy="5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="19" r="1.2"/>',
  smile: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01M15 9h.01"/>',
  expand: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
  collapse: '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  volume: '<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
  mute: '<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="m23 9-6 6M17 9l6 6"/>',
  star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1L12 2z"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.3l7.8-7.8 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  mic: '<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v4M8 23h8"/>',
  gift: '<path d="M20 12v10H4V12M2 7h20v5H2zM12 22V7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>',
  mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><path d="m22 6-10 7L2 6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  checks: '<path d="M18 6 7 17l-5-5"/><path d="m22 10-7.5 7.5L13 16"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  thumbUp: '<path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.3a2 2 0 0 0 2-1.7l1.4-9a2 2 0 0 0-2-2.3H14zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/>',
  thumbDown: '<path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.7a2 2 0 0 0-2 1.7l-1.4 9a2 2 0 0 0 2 2.3H10zM17 2h2.7A2.3 2.3 0 0 1 22 4v7a2.3 2.3 0 0 1-2.3 2H17"/>',
  alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>'
};

function icon(name, size = 20, extra = '') {
  return `<svg class="hc-i ${extra}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;
}

// ---------- Hjelpere ----------
function getSiteLanguage() {
  if (typeof window === 'undefined') return 'no';
  const path = window.location.pathname.toLowerCase();
  if (path.startsWith('/en/') || path === '/en') return 'en';
  if (path.startsWith('/es/') || path === '/es') return 'es';
  const docLang = document.documentElement.lang?.toLowerCase();
  if (docLang?.startsWith('en')) return 'en';
  if (docLang?.startsWith('es')) return 'es';
  return 'no';
}

function uuid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeUrl(url) {
  const u = String(url || '').trim();
  if (/^\/(?!\/)/.test(u)) return u;
  if (/^https:\/\/[^\s"'<>]+$/i.test(u)) return u;
  if (/^mailto:[^\s"'<>]+$/i.test(u)) return u;
  return '';
}

// Escaper alt først, og legger så på enkel formatering (fet, kursiv, lenker, linjeskift).
function formatText(text) {
  let html = escapeHtml(text || '');
  html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, url) => {
    const href = safeUrl(url.replace(/&amp;/g, '&'));
    if (!href) return label;
    const external = /^https:/i.test(href);
    return `<a href="${escapeHtml(href)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`;
  });
  html = html.replace(/(^|[\s(])(https:\/\/[^\s<]+[^\s<.,!?)])/g, (m, pre, url) => `${pre}<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`);
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  return html.replace(/\n/g, '<br>');
}

function fillPaths(text, lang) {
  const p = PATHS[lang] || PATHS.no;
  return String(text || '').replace(/\{(\w+)\}/g, (m, k) => p[k] || m);
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
}

function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value.toDate === 'function') return value.toDate();
  if (typeof value === 'number' || typeof value === 'string') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value.seconds === 'number') return new Date(value.seconds * 1000);
  return null;
}

// Åpningstid: mandag–fredag 08–16 norsk tid.
function osloClock(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Oslo', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type)?.value;
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return { day, hour: Number(get('hour')), minute: Number(get('minute')) };
}

function openingStatus(t) {
  const { day, hour } = osloClock();
  const weekday = day >= 1 && day <= 5;
  if (weekday && hour >= 8 && hour < 16) return { open: true, label: t.onlineNow };
  let next = day;
  let offset = 0;
  if (weekday && hour < 8) {
    offset = 0;
  } else {
    do { next = (next + 1) % 7; offset += 1; } while (next === 0 || next === 6);
  }
  const dayLabel = offset === 0 ? t.todayWord : offset === 1 ? t.tomorrow : t.days[next];
  return { open: false, label: t.backAt(dayLabel) };
}

function readStore() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) || 'null') || null; } catch (_) { return null; }
}
function writeStore(value) {
  try {
    if (value) localStorage.setItem(STORE_KEY, JSON.stringify(value));
    else localStorage.removeItem(STORE_KEY);
  } catch (_) { /* lagring kan være slått av */ }
}
function sessionGet(key) { try { return sessionStorage.getItem(key); } catch (_) { return null; } }
function sessionSet(key, value) { try { sessionStorage.setItem(key, value); } catch (_) { /* ignorer */ } }

// =========================================================================
// Transporter
// Felles form på meldinger: { id, from: 'visitor'|'agent'|'bot', text, at, name, attachments }
// =========================================================================

function createDemoTransport(t) {
  let listener = () => {};
  const items = [];
  let readAt = null;
  let typingAt = null;
  const emit = () => listener({ items: items.slice(), agentReadAt: readAt, agentTypingAt: typingAt });
  return {
    kind: 'demo',
    requiresEmail: false,
    watchPresence(cb) { setTimeout(() => cb(new Set(window.HKM_DEMO_PRESENCE || ['thomas'])), 300); },
    hasConversation: () => items.length > 0,
    onChange(fn) { listener = fn; },
    async restore() { return false; },
    async send(text) {
      const id = uuid();
      items.push({ id, from: 'visitor', text, at: new Date() });
      emit();
      if (items.filter((m) => m.from === 'visitor').length === 1) {
        setTimeout(() => { readAt = new Date(); emit(); }, 1400);
        setTimeout(() => { typingAt = new Date(); emit(); }, 2000);
        setTimeout(() => {
          typingAt = null;
          items.push({ id: uuid(), from: 'agent', name: 'Thomas', text: t === T.no ? 'Hei, og takk for at du skrev! Jeg ser på det nå og svarer deg straks. 😊' : t === T.es ? '¡Hola, gracias por escribir! Lo estoy mirando y te respondo enseguida. 😊' : 'Hi, and thanks for writing! I am looking at it now and will reply shortly. 😊', at: new Date() });
          emit();
        }, 4600);
      }
      return { id };
    },
    async saveContact() {},
    async setTyping() {},
    async markRead() {},
    async rate() {},
    reset() { items.length = 0; readAt = null; typingAt = null; emit(); },
    stop() {}
  };
}

// Firestore: samme samling som admin leser (visitorChats). Egen Firebase-app «hkm-chat»
// med anonym innlogging, slik at chatten ikke blander seg med innlogging ellers på siden.
function createFirestoreTransport(lang) {
  let listener = () => {};
  let fb = null;
  let chatId = null;
  let unsubMsgs = null;
  let unsubChat = null;
  let items = [];
  let meta = {};
  let lastTypingWrite = 0;
  const emit = () => listener({ items, agentReadAt: toDate(meta.agentLastReadAt), agentTypingAt: toDate(meta.agentTypingAt), closed: meta.status === 'closed' });

  async function load() {
    if (fb) return fb;
    const [appM, authM, fsM] = await Promise.all([
      import(/* @vite-ignore */ `${FIREBASE_CDN}firebase-app.js`),
      import(/* @vite-ignore */ `${FIREBASE_CDN}firebase-auth.js`),
      import(/* @vite-ignore */ `${FIREBASE_CDN}firebase-firestore.js`)
    ]);
    if (!window.firebaseConfig) await import('./firebase-config.js');
    const app = appM.getApps().find((a) => a.name === 'hkm-chat') || appM.initializeApp(window.firebaseConfig, 'hkm-chat');
    const auth = authM.getAuth(app);
    if (auth.authStateReady) await auth.authStateReady();
    const db = fsM.getFirestore(app);
    fb = { authM, fsM, auth, db };
    return fb;
  }

  async function ensureUser() {
    const { auth, authM } = await load();
    if (!auth.currentUser) await authM.signInAnonymously(auth);
    return auth.currentUser;
  }

  function listen(id) {
    const { fsM, db } = fb;
    unsubMsgs?.(); unsubChat?.();
    chatId = id;
    const msgQuery = fsM.query(fsM.collection(db, 'visitorChats', id, 'messages'), fsM.orderBy('createdAt', 'asc'));
    unsubMsgs = fsM.onSnapshot(msgQuery, (snap) => {
      items = snap.docs.map((d) => {
        const m = d.data({ serverTimestamps: 'estimate' }) || {};
        const from = m.sender === 'visitor' ? 'visitor' : m.sender === 'agent' ? 'agent' : 'bot';
        return { id: d.id, from, text: m.text || '', at: toDate(m.createdAt) || new Date(), name: m.agentName || m.senderName || '', attachments: Array.isArray(m.attachments) ? m.attachments : [], pending: d.metadata.hasPendingWrites };
      });
      emit();
    }, () => {});
    unsubChat = fsM.onSnapshot(fsM.doc(db, 'visitorChats', id), (snap) => {
      if (!snap.exists()) { meta = {}; return; }
      meta = snap.data({ serverTimestamps: 'estimate' }) || {};
      emit();
    }, () => {});
  }

  // Hvem i teamet som har admin-chatten åpen (chatPresence/{uid}: key, name, lastSeen).
  async function watchPresence(cb) {
    try {
      const { fsM, db } = await load();
      let docs = [];
      const compute = () => {
        const now = Date.now();
        cb(new Set(docs.filter((d) => {
          const seen = toDate(d.lastSeen);
          return seen && now - seen.getTime() < PRESENCE_WINDOW_MS && TEAM.some((m) => m.key === d.key);
        }).map((d) => d.key)));
      };
      fsM.onSnapshot(fsM.collection(db, 'chatPresence'), (snap) => {
        docs = snap.docs.map((d) => d.data({ serverTimestamps: 'estimate' }) || {});
        compute();
      }, () => cb(new Set()));
      setInterval(compute, 30000);
    } catch {
      cb(new Set());
    }
  }

  return {
    kind: 'firestore',
    requiresEmail: false,
    watchPresence,
    hasConversation: () => !!chatId,
    onChange(fn) { listener = fn; },
    async restore(saved) {
      if (!saved?.chatId) return false;
      try {
        const user = await ensureUser();
        const { fsM, db } = fb;
        const snap = await fsM.getDoc(fsM.doc(db, 'visitorChats', saved.chatId));
        if (!snap.exists() || snap.data().visitorUid !== user.uid) return false;
        listen(saved.chatId);
        return true;
      } catch (_) {
        return false;
      }
    },
    async send(text, ctx) {
      const user = await ensureUser();
      const { fsM, db } = fb;
      const now = fsM.serverTimestamp();
      if (!chatId) {
        const ref = fsM.doc(fsM.collection(db, 'visitorChats'));
        const doc = {
          visitorUid: user.uid,
          status: 'open',
          sourcePage: (location.pathname || '/').slice(0, 300),
          language: lang,
          privacyConsent: true,
          privacyConsentAt: now,
          createdAt: now,
          updatedAt: now
        };
        if (ctx.contact?.name) doc.visitorName = ctx.contact.name.slice(0, 120);
        if (ctx.contact?.email) doc.visitorEmail = ctx.contact.email.slice(0, 254);
        await fsM.setDoc(ref, doc);
        listen(ref.id);
        ctx.onConversation?.(ref.id);
      }
      const msgRef = await fsM.addDoc(fsM.collection(db, 'visitorChats', chatId, 'messages'), {
        sender: 'visitor',
        text: text.slice(0, MAX_LENGTH),
        source: 'website_widget',
        pagePath: (location.pathname || '/').slice(0, 300),
        targetMode: 'email',
        createdAt: now
      });
      fsM.updateDoc(fsM.doc(db, 'visitorChats', chatId), {
        updatedAt: now,
        lastVisitorMessageAt: now,
        lastPagePath: (location.pathname || '/').slice(0, 300),
        lastTargetMode: 'email'
      }).catch(() => {});
      return { id: msgRef.id };
    },
    async saveContact(contact) {
      if (!chatId || !fb) return;
      const { fsM, db } = fb;
      const patch = { updatedAt: fsM.serverTimestamp() };
      if (contact.name) patch.visitorName = contact.name.slice(0, 120);
      if (contact.email) patch.visitorEmail = contact.email.slice(0, 254);
      await fsM.updateDoc(fsM.doc(db, 'visitorChats', chatId), patch);
    },
    async setTyping() {
      if (!chatId || !fb || Date.now() - lastTypingWrite < 4000) return;
      lastTypingWrite = Date.now();
      const { fsM, db } = fb;
      fsM.updateDoc(fsM.doc(db, 'visitorChats', chatId), { visitorTypingAt: fsM.serverTimestamp() }).catch(() => {});
    },
    async markRead() {
      if (!chatId || !fb) return;
      const { fsM, db } = fb;
      fsM.updateDoc(fsM.doc(db, 'visitorChats', chatId), { visitorLastReadAt: fsM.serverTimestamp() }).catch(() => {});
    },
    async rate(value) {
      if (!chatId || !fb) return;
      const { fsM, db } = fb;
      fsM.updateDoc(fsM.doc(db, 'visitorChats', chatId), { visitorRating: value, visitorRatedAt: fsM.serverTimestamp() }).catch(() => {});
    },
    reset() {
      unsubMsgs?.(); unsubChat?.();
      unsubMsgs = null; unsubChat = null; chatId = null; items = []; meta = {};
      emit();
    },
    stop() { unsubMsgs?.(); unsubChat?.(); }
  };
}

// Wix Inbox via /api-funksjonene. Svar hentes ved å spørre jevnlig (Wix har ikke sanntid her).
function createWixTransport() {
  let listener = () => {};
  let conversationId = null;
  let items = [];
  let timer = null;
  let fast = false;
  const local = new Map();
  const emit = () => listener({ items: mergeItems() });

  function mergeItems() {
    const remote = items.slice();
    // Lokale meldinger vises til de har kommet tilbake fra Wix.
    local.forEach((m, key) => {
      if (remote.some((r) => r.from === 'visitor' && r.text === m.text)) local.delete(key);
    });
    return remote.concat(Array.from(local.values())).sort((a, b) => a.at - b.at);
  }

  function cleanVisitorText(text) {
    return String(text || '')
      .replace(/^\[His Kingdom Ministry\]\s*/, '')
      .replace(/\n*\[Svar til kunden på e-post:[^\]]*\]\s*$/, '')
      .trim();
  }

  async function poll() {
    if (!conversationId) return;
    try {
      const res = await fetch('/api/list-messages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ conversationId }) });
      if (!res.ok) return;
      const data = await res.json();
      const list = (data.messages || []).map((msg) => {
        const raw = msg.content?.basic?.items?.map((i) => i.text).filter(Boolean).join('\n') || msg.content?.minimal?.text || '';
        const isAgent = msg.direction === 'BUSINESS_TO_PARTICIPANT';
        if (isAgent && (/^### 🛡️/.test(raw) || raw.includes('Her er produkter jeg fant') || raw.includes('Vi ønsker å spre Guds ord') || raw.includes('Hva kan jeg hjelpe deg med?'))) return null;
        return { id: msg._id || msg.id || uuid(), from: isAgent ? 'agent' : 'visitor', text: isAgent ? raw : cleanVisitorText(raw), at: toDate(msg.createdDate || msg._createdDate) || new Date(), name: '' };
      }).filter((m) => m && m.text);
      items = list.sort((a, b) => a.at - b.at);
      emit();
    } catch (_) { /* prøver igjen ved neste runde */ }
  }

  function schedule() {
    clearInterval(timer);
    if (!conversationId) return;
    timer = setInterval(poll, fast ? 4000 : 20000);
  }

  return {
    kind: 'wix',
    requiresEmail: true,
    hasConversation: () => !!conversationId,
    onChange(fn) { listener = fn; },
    setActive(active) { fast = !!active; schedule(); if (active) poll(); },
    async restore(saved) {
      if (!saved?.wixConversationId) return false;
      conversationId = saved.wixConversationId;
      await poll();
      schedule();
      return true;
    },
    async send(text, ctx) {
      const tempId = uuid();
      local.set(tempId, { id: tempId, from: 'visitor', text, at: new Date(), pending: true });
      emit();
      if (!conversationId) {
        const res = await fetch('/api/get-or-create-conversation', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: ctx.contact.email, name: ctx.contact.name || ctx.contact.email.split('@')[0] })
        });
        if (!res.ok) { local.delete(tempId); emit(); throw new Error('conversation'); }
        const data = await res.json();
        conversationId = data.conversation?._id || data.conversation?.id || null;
        if (!conversationId) { local.delete(tempId); emit(); throw new Error('conversation'); }
        ctx.onConversation?.(conversationId);
      }
      const res = await fetch('/api/send-message', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId,
          senderName: ctx.contact.name || 'Besøkende',
          message: { content: { basic: { items: [{ text: `${text}\n\n[Svar til kunden på e-post: ${ctx.contact.email}]` }] } } }
        })
      });
      if (!res.ok) { local.delete(tempId); emit(); throw new Error('send'); }
      const m = local.get(tempId);
      if (m) m.pending = false;
      emit();
      schedule();
      setTimeout(poll, 1500);
      return { id: tempId };
    },
    async saveContact() {},
    async setTyping() {},
    async markRead() {},
    async rate() {},
    reset() { clearInterval(timer); conversationId = null; items = []; local.clear(); emit(); },
    stop() { clearInterval(timer); }
  };
}

// =========================================================================
// Stil
// =========================================================================
const CSS = `
#hkm-chat-widget-root{
  --hc-accent:#cc712b;--hc-accent-strong:#b5601f;--hc-accent-tint:#fbf1e8;--hc-link:#a3531a;
  --hc-onyx:#151a21;--hc-parchment:#f5f5ed;
  --hc-bg:#f7f6f1;--hc-surface:#ffffff;--hc-surface-2:#f5f5ed;--hc-text:#151a21;--hc-muted:#5b6470;
  --hc-border:#e8e5dc;--hc-shadow:0 24px 60px -18px rgba(21,26,33,.35),0 6px 18px rgba(21,26,33,.10);
  --hc-bubble-agent:#ffffff;--hc-bubble-visitor:#b5601f;--hc-online:#1f9d55;
  --hc-font:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  font-family:var(--hc-font);color:var(--hc-text);
}
html.dark #hkm-chat-widget-root,body.dark #hkm-chat-widget-root,#hkm-chat-widget-root.hc-dark{
  --hc-bg:#11151b;--hc-surface:#1b2129;--hc-surface-2:#222933;--hc-text:#f5f5ed;--hc-muted:#a9b0ba;
  --hc-border:rgba(245,245,237,.10);--hc-accent-tint:rgba(204,113,43,.16);--hc-link:#eea66a;
  --hc-bubble-agent:#222933;--hc-shadow:0 24px 60px -12px rgba(0,0,0,.65),0 6px 18px rgba(0,0,0,.35);--hc-online:#3ccf7e;
}
#hkm-chat-widget-root *,#hkm-chat-widget-root *::before,#hkm-chat-widget-root *::after{box-sizing:border-box}
#hkm-chat-widget-root button{font:inherit;color:inherit;background:none;border:0;margin:0;padding:0;cursor:pointer;text-transform:none;letter-spacing:normal;line-height:inherit;box-shadow:none;min-height:0;min-width:0;width:auto;height:auto;border-radius:0}
#hkm-chat-widget-root a{color:var(--hc-link);text-decoration:underline;text-underline-offset:2px;font-weight:600}
#hkm-chat-widget-root .hc-i{display:block;flex-shrink:0}
#hkm-chat-widget-root .hc-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
#hkm-chat-widget-root :focus-visible{outline:2px solid var(--hc-accent);outline-offset:2px}

/* Knapp nede i hjørnet */
#hkm-chat-widget-root .hkm-chat-launcher{position:fixed;right:max(20px,env(safe-area-inset-right,20px));bottom:max(22px,env(safe-area-inset-bottom,22px));z-index:9999;width:60px;height:60px;border-radius:50%;background:var(--hc-accent-strong);color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 12px 28px -8px rgba(181,96,31,.6),0 3px 8px rgba(21,26,33,.18);transition:transform .25s cubic-bezier(.34,1.56,.64,1),box-shadow .2s ease,background .2s ease}
#hkm-chat-widget-root .hkm-chat-launcher:hover{transform:translateY(-2px) scale(1.04);background:#a3531a}
#hkm-chat-widget-root .hkm-chat-launcher:active{transform:scale(.94)}
#hkm-chat-widget-root .hkm-chat-launcher .hc-ico-wrap{position:relative;width:28px;height:28px}
#hkm-chat-widget-root .hkm-chat-launcher .hc-ico-wrap .hc-i{position:absolute;inset:0;margin:auto;transition:transform .3s cubic-bezier(.34,1.56,.64,1),opacity .2s ease}
#hkm-chat-widget-root .hkm-chat-launcher .hc-ico-close{opacity:0;transform:rotate(-90deg) scale(.6)}
#hkm-chat-widget-root.hc-open .hkm-chat-launcher .hc-ico-chat{opacity:0;transform:rotate(90deg) scale(.6)}
#hkm-chat-widget-root.hc-open .hkm-chat-launcher .hc-ico-close{opacity:1;transform:none}
#hkm-chat-widget-root .hc-badge{position:absolute;top:-2px;right:-2px;min-width:14px;height:22px;padding:0 4px;border-radius:11px;background:#c93636;color:#fff;font-size:12px;font-weight:700;box-sizing:content-box;display:inline-flex;align-items:center;justify-content:center;line-height:1;border:2px solid #fff;font-variant-numeric:tabular-nums;animation:hcPop .35s cubic-bezier(.34,1.56,.64,1)}
#hkm-chat-widget-root .hc-badge[hidden]{display:none}
@keyframes hcPop{from{transform:scale(.4);opacity:0}to{transform:none;opacity:1}}

/* Liten hilsen ved knappen */
#hkm-chat-widget-root .hc-nudge{position:fixed;right:max(20px,env(safe-area-inset-right,20px));bottom:calc(max(22px,env(safe-area-inset-bottom,22px)) + 74px);z-index:9999;max-width:280px;background:var(--hc-surface);color:var(--hc-text);border:1px solid var(--hc-border);border-radius:16px 16px 4px 16px;box-shadow:var(--hc-shadow);padding:14px 38px 14px 14px;display:flex;gap:10px;align-items:center;font-size:14px;line-height:1.4;cursor:pointer;animation:hcRise .4s cubic-bezier(.16,1,.3,1)}
#hkm-chat-widget-root .hc-nudge[hidden]{display:none}
#hkm-chat-widget-root .hc-nudge .hc-nudge-x{position:absolute;top:6px;right:6px;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:var(--hc-muted)}
#hkm-chat-widget-root .hc-nudge .hc-nudge-x:hover{background:var(--hc-surface-2)}
@keyframes hcRise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}

/* Vinduet */
#hkm-chat-widget-root .hkm-chat-box{position:fixed;right:max(20px,env(safe-area-inset-right,20px));bottom:calc(max(22px,env(safe-area-inset-bottom,22px)) + 76px);z-index:30000;width:392px;height:min(700px,calc(100vh - 128px));max-height:calc(100dvh - 128px);background:var(--hc-bg);border-radius:20px;box-shadow:var(--hc-shadow);border:1px solid var(--hc-border);display:flex;flex-direction:column;overflow:hidden;opacity:0;pointer-events:none;transform:translateY(16px) scale(.97);transform-origin:bottom right;transition:opacity .28s cubic-bezier(.16,1,.3,1),transform .28s cubic-bezier(.16,1,.3,1),width .3s ease,height .3s ease;visibility:hidden}
#hkm-chat-widget-root.hc-open .hkm-chat-box{opacity:1;pointer-events:auto;transform:none;visibility:visible}
#hkm-chat-widget-root.hc-expanded .hkm-chat-box{width:min(640px,calc(100vw - 40px));height:calc(100vh - 128px)}

/* Visninger */
#hkm-chat-widget-root .hc-view{position:absolute;inset:0;display:flex;flex-direction:column;transition:transform .32s cubic-bezier(.16,1,.3,1),opacity .25s ease}
#hkm-chat-widget-root .hc-view[data-view="home"]{transform:translateX(-24%);opacity:0;pointer-events:none}
#hkm-chat-widget-root .hc-view[data-view="conv"]{transform:translateX(24%);opacity:0;pointer-events:none}
#hkm-chat-widget-root[data-view="home"] .hc-view[data-view="home"],#hkm-chat-widget-root[data-view="conv"] .hc-view[data-view="conv"]{transform:none;opacity:1;pointer-events:auto}

/* Hjem */
#hkm-chat-widget-root .hc-home-scroll{flex:1;overflow-y:auto;overscroll-behavior:contain}
#hkm-chat-widget-root .hc-hero{position:relative;background:var(--hc-onyx);color:#f5f5ed;padding:22px 22px 64px;overflow:hidden}
#hkm-chat-widget-root .hc-hero::before{content:"";position:absolute;width:340px;height:340px;right:-120px;top:-170px;border-radius:50%;background:radial-gradient(closest-side,rgba(204,113,43,.55),rgba(204,113,43,0));pointer-events:none}
#hkm-chat-widget-root .hc-hero-top{position:relative;display:flex;align-items:center;justify-content:space-between;margin-bottom:26px}
#hkm-chat-widget-root .hc-logo{width:40px;height:40px;border-radius:12px;background:#f5f5ed;display:flex;align-items:center;justify-content:center;overflow:hidden}
#hkm-chat-widget-root .hc-logo img{width:30px;height:30px;object-fit:contain}
#hkm-chat-widget-root .hc-hero-actions{display:flex;align-items:center;gap:10px}
#hkm-chat-widget-root .hc-avatars{display:flex}
#hkm-chat-widget-root .hc-avatars img,#hkm-chat-widget-root .hc-avatars span{width:36px;height:36px;border-radius:50%;border:2px solid var(--hc-onyx);object-fit:cover;background:#3a3f47;margin-left:-10px}
#hkm-chat-widget-root .hc-avatars>:first-child{margin-left:0}
#hkm-chat-widget-root .hc-avatars i.hc-av{position:relative;display:block;margin-left:0;font-style:normal;flex-shrink:0}
#hkm-chat-widget-root .hc-avatars i.hc-av[hidden]{display:none}
#hkm-chat-widget-root .hc-avatars i.hc-av:not([hidden]) ~ i.hc-av:not([hidden]){margin-left:-10px}
#hkm-chat-widget-root .hc-avatars i.hc-av-logo img{background:#fff;object-fit:contain;padding:3px}
#hkm-chat-widget-root .hc-avatars i.hc-av img{margin-left:0;display:block}
#hkm-chat-widget-root .hc-avatars i.hc-av.on::after{content:'';position:absolute;right:-1px;bottom:0;width:11px;height:11px;border-radius:50%;background:var(--hc-online);border:2px solid var(--hc-onyx)}
#hkm-chat-widget-root .hc-conv-head .hc-avatars i.hc-av.on::after{border-color:var(--hc-surface)}
#hkm-chat-widget-root .hc-icon-btn{width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center;color:inherit;transition:background .15s ease}
#hkm-chat-widget-root .hc-hero .hc-icon-btn:hover{background:rgba(245,245,237,.12)}
#hkm-chat-widget-root .hc-hello{position:relative;font-size:26px;line-height:1.15;font-weight:700;letter-spacing:-.02em;margin:0;color:rgba(245,245,237,.72)}
#hkm-chat-widget-root .hc-title{position:relative;font-size:26px;line-height:1.15;font-weight:700;letter-spacing:-.02em;margin:2px 0 8px;color:#fff}
#hkm-chat-widget-root .hc-intro{position:relative;font-size:14px;line-height:1.5;color:rgba(245,245,237,.78);margin:0}
#hkm-chat-widget-root .hc-home-cards{position:relative;margin:-44px 14px 0;display:flex;flex-direction:column;gap:12px;padding-bottom:14px}
#hkm-chat-widget-root .hc-card{background:var(--hc-surface);border:1px solid var(--hc-border);border-radius:16px;box-shadow:0 1px 2px rgba(21,26,33,.04),0 6px 16px -10px rgba(21,26,33,.18)}
#hkm-chat-widget-root .hc-start{display:flex;align-items:center;gap:12px;width:100%;padding:16px;text-align:left;border-radius:16px;transition:background .15s ease}
#hkm-chat-widget-root .hc-start:hover{background:var(--hc-surface-2)}
#hkm-chat-widget-root .hc-start-txt{flex:1;min-width:0}
#hkm-chat-widget-root .hc-start-title{display:block;font-size:15px;font-weight:700;color:var(--hc-text)}
#hkm-chat-widget-root .hc-start-sub{display:flex;align-items:center;gap:6px;font-size:13px;color:var(--hc-muted);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#hkm-chat-widget-root .hc-dot{width:8px;height:8px;border-radius:50%;background:var(--hc-online);flex-shrink:0;box-shadow:0 0 0 3px rgba(31,157,85,.18)}
#hkm-chat-widget-root .hc-dot.off{background:#9aa1ab;box-shadow:none}
#hkm-chat-widget-root .hc-go{width:36px;height:36px;border-radius:50%;background:var(--hc-accent-strong);color:#fff;display:flex;align-items:center;justify-content:center;flex-shrink:0}
#hkm-chat-widget-root .hc-sec-title{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--hc-muted);padding:14px 16px 6px;margin:0}
#hkm-chat-widget-root .hc-list{list-style:none;margin:0;padding:0 6px 6px}
#hkm-chat-widget-root .hc-list button,#hkm-chat-widget-root .hc-list a{display:flex;align-items:center;gap:12px;width:100%;padding:11px 10px;border-radius:12px;text-align:left;font-size:14px;font-weight:600;color:var(--hc-text);text-decoration:none;transition:background .15s ease}
#hkm-chat-widget-root .hc-list button:hover,#hkm-chat-widget-root .hc-list a:hover{background:var(--hc-surface-2)}
#hkm-chat-widget-root .hc-list .hc-li-ico{width:34px;height:34px;border-radius:10px;background:var(--hc-accent-tint);color:var(--hc-accent-strong);display:flex;align-items:center;justify-content:center;flex-shrink:0}
html.dark #hkm-chat-widget-root .hc-list .hc-li-ico,body.dark #hkm-chat-widget-root .hc-list .hc-li-ico,#hkm-chat-widget-root.hc-dark .hc-list .hc-li-ico{color:#eea66a}
#hkm-chat-widget-root .hc-list .hc-li-txt{flex:1}
#hkm-chat-widget-root .hc-list .hc-li-arrow{color:var(--hc-muted)}
#hkm-chat-widget-root .hc-links{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:0 10px 12px}
#hkm-chat-widget-root .hc-links a{display:flex;align-items:center;gap:8px;padding:10px;border-radius:12px;background:var(--hc-surface-2);color:var(--hc-text);font-size:13px;font-weight:600;text-decoration:none;transition:background .15s ease}
#hkm-chat-widget-root .hc-links a:hover{background:var(--hc-accent-tint)}
#hkm-chat-widget-root .hc-links a .hc-i{color:var(--hc-accent-strong)}
html.dark #hkm-chat-widget-root .hc-links a .hc-i,body.dark #hkm-chat-widget-root .hc-links a .hc-i,#hkm-chat-widget-root.hc-dark .hc-links a .hc-i{color:#eea66a}
#hkm-chat-widget-root .hc-privacy{display:flex;gap:8px;align-items:flex-start;font-size:12px;line-height:1.45;color:var(--hc-muted);padding:4px 18px 18px}
#hkm-chat-widget-root .hc-privacy .hc-i{margin-top:1px}

/* Samtale */
#hkm-chat-widget-root .hc-conv-head{display:flex;align-items:center;gap:10px;padding:12px 10px;background:var(--hc-surface);border-bottom:1px solid var(--hc-border);flex-shrink:0}
#hkm-chat-widget-root .hc-conv-head .hc-icon-btn{color:var(--hc-text)}
#hkm-chat-widget-root .hc-conv-head .hc-icon-btn:hover{background:var(--hc-surface-2)}
#hkm-chat-widget-root .hc-conv-head .hc-avatars img,#hkm-chat-widget-root .hc-conv-head .hc-avatars span{width:34px;height:34px;border-color:var(--hc-surface)}
#hkm-chat-widget-root .hc-conv-who{flex:1;min-width:0}
#hkm-chat-widget-root .hc-conv-name{font-size:15px;font-weight:700;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#hkm-chat-widget-root .hc-conv-status{display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--hc-muted);margin-top:2px}
#hkm-chat-widget-root .hc-menu-wrap{position:relative}
#hkm-chat-widget-root .hc-menu{position:absolute;right:0;top:calc(100% + 6px);min-width:250px;background:var(--hc-surface);border:1px solid var(--hc-border);border-radius:14px;box-shadow:var(--hc-shadow);padding:6px;z-index:5;animation:hcRise .2s ease}
#hkm-chat-widget-root .hc-menu[hidden]{display:none}
#hkm-chat-widget-root .hc-menu button{display:flex;align-items:center;gap:10px;width:100%;padding:10px 12px;border-radius:10px;font-size:14px;font-weight:500;text-align:left}
#hkm-chat-widget-root .hc-menu button:hover{background:var(--hc-surface-2)}
#hkm-chat-widget-root .hc-menu .hc-i{color:var(--hc-muted)}

#hkm-chat-widget-root .hc-thread{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:16px 14px 8px;display:flex;flex-direction:column}
#hkm-chat-widget-root .hc-notice{display:flex;gap:10px;align-items:flex-start;background:var(--hc-surface);border:1px solid var(--hc-border);border-radius:14px;padding:11px 12px;font-size:12.5px;line-height:1.45;color:var(--hc-muted);margin-bottom:12px}
#hkm-chat-widget-root .hc-notice .hc-i{color:var(--hc-accent-strong);margin-top:1px}
#hkm-chat-widget-root .hc-day{align-self:center;font-size:11.5px;font-weight:600;color:var(--hc-muted);background:var(--hc-surface);border:1px solid var(--hc-border);border-radius:999px;padding:3px 10px;margin:6px 0 10px}
#hkm-chat-widget-root .hc-group{display:flex;gap:8px;margin:4px 0 10px;max-width:88%}
#hkm-chat-widget-root .hc-group.me{align-self:flex-end;flex-direction:row-reverse}
#hkm-chat-widget-root .hc-group-av{width:28px;height:28px;border-radius:50%;flex-shrink:0;align-self:flex-end;object-fit:cover;background:var(--hc-surface-2);display:flex;align-items:center;justify-content:center;overflow:hidden}
#hkm-chat-widget-root .hc-group-av img{width:100%;height:100%;object-fit:cover}
#hkm-chat-widget-root .hc-group-av.logo img{width:20px;height:20px;object-fit:contain}
#hkm-chat-widget-root .hc-group-body{display:flex;flex-direction:column;gap:3px;min-width:0}
#hkm-chat-widget-root .hc-group.me .hc-group-body{align-items:flex-end}
#hkm-chat-widget-root .hc-group-name{font-size:12px;font-weight:600;color:var(--hc-muted);padding:0 4px 2px}
#hkm-chat-widget-root .hc-bubble{padding:10px 14px;border-radius:18px;font-size:14.5px;line-height:1.5;word-wrap:break-word;overflow-wrap:anywhere;background:var(--hc-bubble-agent);border:1px solid var(--hc-border);color:var(--hc-text)}
#hkm-chat-widget-root .hc-bubble.hc-anim{animation:hcMsg .28s cubic-bezier(.16,1,.3,1)}
#hkm-chat-widget-root .hc-group:not(.me) .hc-bubble{border-bottom-left-radius:6px}
#hkm-chat-widget-root .hc-group:not(.me) .hc-bubble+.hc-bubble{border-top-left-radius:6px}
#hkm-chat-widget-root .hc-group.me .hc-bubble{background:var(--hc-bubble-visitor);color:#fff;border-color:transparent;border-bottom-right-radius:6px}
#hkm-chat-widget-root .hc-group.me .hc-bubble+.hc-bubble{border-top-right-radius:6px}
#hkm-chat-widget-root .hc-group.me .hc-bubble a{color:#fff}
#hkm-chat-widget-root .hc-group.bot .hc-bubble{background:var(--hc-surface)}
#hkm-chat-widget-root .hc-bubble.pending{opacity:.75}
#hkm-chat-widget-root .hc-bubble.failed{background:#fdecec;color:#8f1f1f;border-color:#f3c4c4;cursor:pointer}
#hkm-chat-widget-root .hc-bubble img{display:block;max-width:100%;border-radius:10px;margin-top:6px}
@keyframes hcMsg{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
#hkm-chat-widget-root .hc-meta{display:flex;align-items:center;gap:4px;font-size:11.5px;color:var(--hc-muted);padding:1px 4px 0;font-variant-numeric:tabular-nums}
#hkm-chat-widget-root .hc-meta .hc-read{color:var(--hc-accent-strong)}
html.dark #hkm-chat-widget-root .hc-meta .hc-read,body.dark #hkm-chat-widget-root .hc-meta .hc-read,#hkm-chat-widget-root.hc-dark .hc-meta .hc-read{color:#eea66a}
#hkm-chat-widget-root .hc-meta.err{color:#c93636}
#hkm-chat-widget-root .hc-typing{display:inline-flex;align-items:center;gap:4px;padding:13px 14px;border-radius:18px;border-bottom-left-radius:6px;background:var(--hc-bubble-agent);border:1px solid var(--hc-border)}
#hkm-chat-widget-root .hc-typing i{width:7px;height:7px;border-radius:50%;background:var(--hc-muted);display:block;animation:hcBounce 1.2s infinite ease-in-out}
#hkm-chat-widget-root .hc-typing i:nth-child(2){animation-delay:.15s}
#hkm-chat-widget-root .hc-typing i:nth-child(3){animation-delay:.3s}
@keyframes hcBounce{0%,60%,100%{transform:translateY(0);opacity:.45}30%{transform:translateY(-4px);opacity:1}}

#hkm-chat-widget-root .hc-chips{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 12px 36px}
#hkm-chat-widget-root .hc-chip{padding:7px 12px;border-radius:999px;border:1px solid var(--hc-border);background:var(--hc-surface);font-size:13px;font-weight:600;color:var(--hc-text);transition:border-color .15s ease,background .15s ease}
#hkm-chat-widget-root .hc-chip:hover{border-color:var(--hc-accent);background:var(--hc-accent-tint)}

#hkm-chat-widget-root .hc-form-card{align-self:stretch;margin:4px 0 12px 36px;padding:14px;background:var(--hc-surface);border:1px solid var(--hc-border);border-radius:16px}
#hkm-chat-widget-root .hc-form-card.hc-anim{animation:hcMsg .28s ease}
#hkm-chat-widget-root .hc-typing-row{padding-left:38px}
#hkm-chat-widget-root .hc-form-card h4{margin:0 0 4px;font-size:14px;font-weight:700;color:var(--hc-text)}
#hkm-chat-widget-root .hc-form-card p{margin:0 0 10px;font-size:13px;line-height:1.45;color:var(--hc-muted)}
#hkm-chat-widget-root .hc-field{width:100%;display:block;margin:0 0 8px;padding:10px 12px;border-radius:10px;border:1px solid var(--hc-border);background:var(--hc-bg);color:var(--hc-text);font:inherit;font-size:14px;outline:none;box-shadow:none;height:auto}
#hkm-chat-widget-root .hc-field:focus{border-color:var(--hc-accent);box-shadow:0 0 0 3px rgba(204,113,43,.18)}
#hkm-chat-widget-root .hc-field.err{border-color:#c93636}
#hkm-chat-widget-root .hc-form-err{font-size:12.5px;color:#c93636;margin:-2px 0 8px}
#hkm-chat-widget-root .hc-form-actions{display:flex;gap:8px;justify-content:flex-end}
#hkm-chat-widget-root .hc-btn{padding:9px 16px;border-radius:10px;font-size:14px;font-weight:700;background:var(--hc-accent-strong);color:#fff;transition:background .15s ease}
#hkm-chat-widget-root .hc-btn:hover{background:#a3531a}
#hkm-chat-widget-root .hc-btn.ghost{background:transparent;color:var(--hc-muted);font-weight:600}
#hkm-chat-widget-root .hc-btn.ghost:hover{background:var(--hc-surface-2)}
#hkm-chat-widget-root .hc-rate{display:flex;gap:8px}
#hkm-chat-widget-root .hc-rate button{flex:1;display:flex;align-items:center;justify-content:center;gap:8px;padding:10px;border-radius:12px;border:1px solid var(--hc-border);font-size:14px;font-weight:600;background:var(--hc-bg)}
#hkm-chat-widget-root .hc-rate button:hover{border-color:var(--hc-accent);background:var(--hc-accent-tint)}

#hkm-chat-widget-root .hc-composer{flex-shrink:0;padding:10px 12px max(12px,env(safe-area-inset-bottom,0px));background:var(--hc-surface);border-top:1px solid var(--hc-border);position:relative}
#hkm-chat-widget-root .hc-compose-box{display:flex;align-items:flex-end;gap:6px;background:var(--hc-bg);border:1px solid var(--hc-border);border-radius:16px;padding:6px 6px 6px 12px;transition:border-color .15s ease,box-shadow .15s ease}
#hkm-chat-widget-root .hc-compose-box:focus-within{border-color:var(--hc-accent);box-shadow:0 0 0 3px rgba(204,113,43,.15)}
#hkm-chat-widget-root .hc-input{flex:1;min-height:24px;max-height:140px;resize:none;border:0;outline:none;background:transparent;color:var(--hc-text);font:inherit;font-size:15px;line-height:1.45;padding:6px 0;box-shadow:none;margin:0;height:auto}
#hkm-chat-widget-root .hc-input::placeholder{color:var(--hc-muted);opacity:1}
#hkm-chat-widget-root .hc-tool{width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center;color:var(--hc-muted);flex-shrink:0}
#hkm-chat-widget-root .hc-tool:hover{background:var(--hc-surface-2);color:var(--hc-text)}
#hkm-chat-widget-root .hc-send{width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center;background:var(--hc-accent-strong);color:#fff;flex-shrink:0;transition:background .15s ease,opacity .15s ease,transform .15s ease}
#hkm-chat-widget-root .hc-send:hover{background:#a3531a}
#hkm-chat-widget-root .hc-send:disabled{opacity:.35;cursor:default}
#hkm-chat-widget-root .hc-count{font-size:11px;color:var(--hc-muted);text-align:right;padding:4px 4px 0}
#hkm-chat-widget-root .hc-count[hidden]{display:none}
#hkm-chat-widget-root .hc-emoji{position:absolute;left:12px;bottom:calc(100% - 4px);display:grid;grid-template-columns:repeat(8,1fr);gap:2px;padding:8px;background:var(--hc-surface);border:1px solid var(--hc-border);border-radius:14px;box-shadow:var(--hc-shadow);animation:hcRise .2s ease}
#hkm-chat-widget-root .hc-emoji[hidden]{display:none}
#hkm-chat-widget-root .hc-emoji button{width:34px;height:34px;border-radius:8px;font-size:20px;line-height:34px;text-align:center}
#hkm-chat-widget-root .hc-emoji button:hover{background:var(--hc-surface-2)}

/* 2026: moderne samtalevindu */
#hkm-chat-widget-root .hc-conv-head{gap:6px;padding:10px 8px;background:color-mix(in srgb,var(--hc-surface) 86%,transparent);-webkit-backdrop-filter:saturate(1.6) blur(14px);backdrop-filter:saturate(1.6) blur(14px);border-bottom:1px solid color-mix(in srgb,var(--hc-border) 70%,transparent);position:relative;z-index:3}
#hkm-chat-widget-root .hc-conv-head .hc-avatars{margin:0 4px 0 2px}
#hkm-chat-widget-root .hc-conv-head .hc-avatars img,#hkm-chat-widget-root .hc-conv-head .hc-avatars span{width:40px;height:40px}
#hkm-chat-widget-root .hc-conv-head .hc-avatars i.hc-av.on::after{width:12px;height:12px;right:-1px;bottom:-1px}
#hkm-chat-widget-root .hc-conv-name{font-size:15.5px;letter-spacing:-.01em}
#hkm-chat-widget-root .hc-conv-status{display:block;font-size:12.5px;line-height:1.3;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#hkm-chat-widget-root .hc-conv-status.is-on{color:var(--hc-online);font-weight:600}
#hkm-chat-widget-root .hc-conv-head .hc-icon-btn{width:38px;height:38px;border-radius:12px;display:flex;align-items:center;justify-content:center;flex-shrink:0}

#hkm-chat-widget-root .hc-view[data-view="conv"]{background:radial-gradient(120% 60% at 100% 0%,var(--hc-accent-tint) 0%,transparent 60%),var(--hc-bg)}
#hkm-chat-widget-root .hc-thread{padding:18px 14px 12px;scroll-behavior:smooth}
#hkm-chat-widget-root .hc-notice{border:0;background:color-mix(in srgb,var(--hc-surface) 75%,transparent);box-shadow:0 1px 2px rgba(21,26,33,.04)}
#hkm-chat-widget-root .hc-day{background:none;border:0;padding:0;font-size:11px;letter-spacing:.06em;text-transform:uppercase;margin:8px 0 12px}
#hkm-chat-widget-root .hc-group{max-width:84%;margin:2px 0 14px}
#hkm-chat-widget-root .hc-group-av{width:30px;height:30px}
#hkm-chat-widget-root .hc-group-name{font-size:11.5px;padding:0 6px 3px}
#hkm-chat-widget-root .hc-bubble{border:0;border-radius:22px;padding:10px 15px;font-size:15px;line-height:1.45;box-shadow:0 1px 2px rgba(21,26,33,.06),0 4px 14px -6px rgba(21,26,33,.10)}
#hkm-chat-widget-root .hc-group:not(.me) .hc-bubble{border-bottom-left-radius:8px}
#hkm-chat-widget-root .hc-group:not(.me) .hc-bubble+.hc-bubble{border-top-left-radius:8px}
#hkm-chat-widget-root .hc-group.me .hc-bubble{background:linear-gradient(160deg,#d27b36 0%,var(--hc-accent-strong) 55%,#a3531a 100%);border-bottom-right-radius:8px;box-shadow:0 6px 16px -8px rgba(181,96,31,.55)}
#hkm-chat-widget-root .hc-group.me .hc-bubble+.hc-bubble{border-top-right-radius:8px}
#hkm-chat-widget-root .hc-meta{font-size:11px;padding:3px 6px 0;opacity:.85}
#hkm-chat-widget-root .hc-typing{border:0;border-radius:22px;border-bottom-left-radius:8px;box-shadow:0 1px 2px rgba(21,26,33,.06),0 4px 14px -6px rgba(21,26,33,.10)}
#hkm-chat-widget-root .hc-chip{border-radius:999px;box-shadow:0 1px 2px rgba(21,26,33,.05)}
#hkm-chat-widget-root .hc-form-card{border:0;border-radius:20px;padding:16px;box-shadow:0 1px 2px rgba(21,26,33,.06),0 10px 28px -12px rgba(21,26,33,.18)}
#hkm-chat-widget-root .hc-field{border-radius:12px;background:var(--hc-surface-2);border-color:transparent}
#hkm-chat-widget-root .hc-btn{border-radius:12px}

#hkm-chat-widget-root .hc-composer{background:transparent;border-top:0;padding:6px 12px max(12px,env(safe-area-inset-bottom,0px))}
#hkm-chat-widget-root .hc-compose-box{align-items:center;background:var(--hc-surface);border:1px solid var(--hc-border);border-radius:999px;padding:5px 5px 5px 18px;box-shadow:0 8px 24px -12px rgba(21,26,33,.25),0 1px 2px rgba(21,26,33,.05)}
#hkm-chat-widget-root .hc-compose-box:focus-within{box-shadow:0 0 0 3px rgba(204,113,43,.16),0 8px 24px -12px rgba(21,26,33,.25)}
#hkm-chat-widget-root .hc-input{padding:8px 0}
#hkm-chat-widget-root .hc-tool{border-radius:50%}
#hkm-chat-widget-root .hc-send{width:40px;height:40px;border-radius:50%;background:linear-gradient(160deg,#d27b36,var(--hc-accent-strong));box-shadow:0 4px 12px -4px rgba(181,96,31,.6)}
#hkm-chat-widget-root .hc-send:not(:disabled):active{transform:scale(.92)}
#hkm-chat-widget-root .hc-send:disabled{opacity:1;background:var(--hc-surface-2);color:var(--hc-muted);box-shadow:none}
html.dark #hkm-chat-widget-root .hc-bubble,body.dark #hkm-chat-widget-root .hc-bubble,#hkm-chat-widget-root.hc-dark .hc-bubble,html.dark #hkm-chat-widget-root .hc-form-card,body.dark #hkm-chat-widget-root .hc-form-card,#hkm-chat-widget-root.hc-dark .hc-form-card{box-shadow:0 1px 0 rgba(255,255,255,.04) inset,0 6px 18px -10px rgba(0,0,0,.6)}

/* Mobil: hele skjermen */
@media (max-width:640px){
  #hkm-chat-widget-root .hkm-chat-box,#hkm-chat-widget-root.hc-expanded .hkm-chat-box{top:var(--hkm-chat-vv-top,0px);bottom:auto;right:0;left:0;width:100%;max-width:100%;height:var(--hkm-chat-vv-height,100dvh);max-height:none;border-radius:0;border:0;transform:translateY(24px)}
  #hkm-chat-widget-root .hc-hero{padding-top:max(18px,env(safe-area-inset-top,0px))}
  #hkm-chat-widget-root .hc-conv-head{padding-top:max(12px,env(safe-area-inset-top,0px))}
  #hkm-chat-widget-root .hc-input,#hkm-chat-widget-root .hc-field{font-size:16px}
  #hkm-chat-widget-root .hc-menu .hc-expand-btn{display:none}
  #hkm-chat-widget-root .hc-nudge{max-width:calc(100vw - 110px)}
  html.hkm-chat-mobile-open #hkm-chat-widget-root .hkm-chat-launcher{visibility:hidden}
  html.hkm-chat-mobile-open,html.hkm-chat-mobile-open body{overflow:hidden!important;overscroll-behavior:none}
}
html.hkm-chat-keyboard-open #hkm-chat-widget-root .hc-chips{display:none}
@media (prefers-reduced-motion:reduce){
  #hkm-chat-widget-root *,#hkm-chat-widget-root *::before{animation:none!important;transition:none!important}
}
@media print{#hkm-chat-widget-root{display:none!important}}
`;

// =========================================================================
// Widget
// =========================================================================
export function initHkmChatWidget() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('hkm-chat-widget-root')) return;

  const lang = getSiteLanguage();
  const t = T[lang] || T.no;
  const host = (location.hostname || '').toLowerCase();
  const path = (location.pathname || '').toLowerCase();
  const isDesigns = host.includes('hiskingdomdesigns') || path.includes('/butikk') || path.includes('/shop');
  const brand = isDesigns ? t.brandDesigns : t.brand;
  const greeting = isDesigns ? t.greetingDesigns : t.greeting;
  const backendName = (typeof window !== 'undefined' && window.HKM_CHAT_BACKEND) || DEFAULT_BACKEND;
  const transport = backendName === 'demo' ? createDemoTransport(t)
    : backendName === 'firestore' ? createFirestoreTransport(lang)
      : createWixTransport();
  const privacyText = fillPaths(transport.kind === 'firestore' || transport.kind === 'demo' ? t.privacyFirestore : t.privacyWix, lang);

  const style = document.createElement('style');
  style.id = 'hkm-chat-widget-style';
  style.textContent = CSS;
  document.head.appendChild(style);

  const avatarsHtml = TEAM.map((m) => `<i class="hc-av" data-key="${m.key}" hidden><img src="${m.img}" alt="${escapeHtml(m.name)}" width="36" height="36" loading="lazy" decoding="async"></i>`).join('');
  const headAvatarsHtml = `<i class="hc-av hc-av-logo"><img src="/img/logo-hkm.png" alt="" width="36" height="36"></i>${avatarsHtml}`;

  const root = document.createElement('div');
  root.id = 'hkm-chat-widget-root';
  root.dataset.view = 'home';
  root.innerHTML = `
    <div class="hc-nudge" id="hc-nudge" hidden role="status">
      <div class="hc-avatars" aria-hidden="true"><img src="/img/logo-hkm.png" alt="" width="32" height="32" style="width:32px;height:32px;border:0;background:#fff;object-fit:contain;padding:3px"></div>
      <span>${escapeHtml(t.nudge)}</span>
      <button type="button" class="hc-nudge-x" id="hc-nudge-x" aria-label="${escapeHtml(t.dismiss)}">${icon('close', 16)}</button>
    </div>

    <button type="button" class="hkm-chat-launcher" id="hkm-chat-launcher" aria-label="${escapeHtml(t.open)}" aria-expanded="false" aria-controls="hkm-chat-box">
      <span class="hc-ico-wrap">${icon('chat', 28, 'hc-ico-chat')}${icon('chevronDown', 28, 'hc-ico-close')}</span>
      <span class="hc-badge" id="hc-badge" hidden></span>
    </button>

    <section class="hkm-chat-box" id="hkm-chat-box" role="dialog" aria-label="${escapeHtml(brand)}">
      <div class="hc-view" data-view="home" aria-hidden="false">
        <div class="hc-home-scroll">
          <div class="hc-hero">
            <div class="hc-hero-top">
              <div class="hc-logo"><img src="/img/logo-hkm.png" alt="${escapeHtml(brand)}" width="30" height="30"></div>
              <div class="hc-hero-actions">
                <div class="hc-avatars" aria-label="${escapeHtml(t.team)}">${avatarsHtml}</div>
                <button type="button" class="hc-icon-btn" data-act="close" aria-label="${escapeHtml(t.close)}">${icon('close', 20)}</button>
              </div>
            </div>
            <p class="hc-hello">${escapeHtml(t.hello)}</p>
            <h2 class="hc-title">${escapeHtml(t.homeTitle)}</h2>
            <p class="hc-intro">${escapeHtml(t.homeIntro)}</p>
          </div>
          <div class="hc-home-cards">
            <div class="hc-card">
              <button type="button" class="hc-start" data-act="start">
                <span class="hc-start-txt">
                  <span class="hc-start-title" id="hc-start-title">${escapeHtml(t.sendUs)}</span>
                  <span class="hc-start-sub" id="hc-start-sub"></span>
                </span>
                <span class="hc-go">${icon('send', 17)}</span>
              </button>
            </div>
            <div class="hc-card">
              <h3 class="hc-sec-title">${escapeHtml(t.quickTitle)}</h3>
              <ul class="hc-list">
                ${t.topics.map((tp) => `<li><button type="button" data-topic="${tp.id}"><span class="hc-li-ico">${icon(tp.icon, 18)}</span><span class="hc-li-txt">${escapeHtml(tp.label)}</span><span class="hc-li-arrow">${icon('arrowRight', 16)}</span></button></li>`).join('')}
              </ul>
            </div>
            <div class="hc-card">
              <h3 class="hc-sec-title">${escapeHtml(t.linksTitle)}</h3>
              <div class="hc-links">
                ${t.links.map((l) => `<a href="${escapeHtml((PATHS[lang] || PATHS.no)[l.key])}">${icon(l.icon, 17)}<span>${escapeHtml(l.label)}</span></a>`).join('')}
              </div>
            </div>
          </div>
          <div class="hc-privacy">${icon('shield', 15)}<span>${formatText(privacyText)}</span></div>
        </div>
      </div>

      <div class="hc-view" data-view="conv" aria-hidden="true">
        <div class="hc-conv-head">
          <button type="button" class="hc-icon-btn" data-act="home" aria-label="${escapeHtml(t.back)}">${icon('back', 22)}</button>
          <div class="hc-avatars" aria-hidden="true">${headAvatarsHtml}</div>
          <div class="hc-conv-who">
            <div class="hc-conv-name">${escapeHtml(brand)}</div>
            <div class="hc-conv-status" id="hc-conv-status"></div>
          </div>
          <div class="hc-menu-wrap">
            <button type="button" class="hc-icon-btn" data-act="menu" aria-label="${escapeHtml(t.more)}" aria-haspopup="true" aria-expanded="false">${icon('more', 20)}</button>
            <div class="hc-menu" id="hc-menu" hidden role="menu">
              <button type="button" role="menuitem" class="hc-expand-btn" data-act="expand"><span id="hc-expand-ico">${icon('expand', 18)}</span><span id="hc-expand-label">${escapeHtml(t.expand)}</span></button>
              <button type="button" role="menuitem" data-act="new">${icon('plus', 18)}<span>${escapeHtml(t.newConv)}</span></button>
              <button type="button" role="menuitem" data-act="download">${icon('download', 18)}<span>${escapeHtml(t.download)}</span></button>
              <button type="button" role="menuitem" data-act="sound"><span id="hc-sound-ico">${icon('mute', 18)}</span><span id="hc-sound-label">${escapeHtml(t.soundOff)}</span></button>
              <button type="button" role="menuitem" data-act="end">${icon('star', 18)}<span>${escapeHtml(t.endChat)}</span></button>
            </div>
          </div>
          <button type="button" class="hc-icon-btn" data-act="close" aria-label="${escapeHtml(t.close)}">${icon('close', 20)}</button>
        </div>
        <div class="hc-thread" id="hc-thread" role="log" aria-live="polite" aria-relevant="additions"></div>
        <form class="hc-composer" id="hc-composer" autocomplete="off">
          <div class="hc-emoji" id="hc-emoji" hidden>${EMOJIS.map((e) => `<button type="button" data-emoji="${e}">${e}</button>`).join('')}</div>
          <div class="hc-compose-box">
            <label class="hc-sr" for="hc-input">${escapeHtml(t.placeholder)}</label>
            <textarea class="hc-input" id="hc-input" rows="1" maxlength="${MAX_LENGTH}" placeholder="${escapeHtml(t.placeholder)}"></textarea>
            <button type="button" class="hc-tool" data-act="emoji" aria-label="${escapeHtml(t.emoji)}" aria-expanded="false">${icon('smile', 20)}</button>
            <button type="submit" class="hc-send" id="hc-send" aria-label="${escapeHtml(t.send)}" disabled>${icon('send', 17)}</button>
          </div>
          <div class="hc-count" id="hc-count" hidden></div>
        </form>
      </div>
    </section>
  `;
  document.body.appendChild(root);

  const $ = (id) => document.getElementById(id);
  const launcher = $('hkm-chat-launcher');
  const box = $('hkm-chat-box');
  const thread = $('hc-thread');
  const input = $('hc-input');
  const sendBtn = $('hc-send');
  const badge = $('hc-badge');
  const menu = $('hc-menu');
  const emojiPanel = $('hc-emoji');
  const nudge = $('hc-nudge');

  const saved = readStore() || {};
  const state = {
    open: false,
    presence: new Set(),
    presenceKnown: false,
    presenceStarted: false,
    view: 'home',
    expanded: false,
    remote: [],
    local: [],
    agentReadAt: null,
    agentTypingAt: null,
    contact: { name: saved.name || '', email: saved.email || '' },
    contactCard: null, // null | 'ask' | 'saved'
    contactSkipped: false,
    queue: [],
    rating: null,
    sound: saved.sound !== false,
    seenIds: new Set(),
    unread: 0,
    started: false,
    failed: new Map()
  };

  // ---------- Vising ----------
  function setView(view) {
    state.view = view;
    root.dataset.view = view;
    root.querySelector('.hc-view[data-view="home"]').setAttribute('aria-hidden', view === 'home' ? 'false' : 'true');
    root.querySelector('.hc-view[data-view="conv"]').setAttribute('aria-hidden', view === 'conv' ? 'false' : 'true');
    closeMenus();
    if (view === 'conv') {
      renderThread(true);
      markSeen();
      if (!matchMedia('(pointer: coarse)').matches) setTimeout(() => input.focus(), 200);
    }
  }

  function presenceLabel() {
    const names = TEAM.filter((m) => state.presence.has(m.key)).map((m) => m.name);
    if (!names.length) return '';
    return t.isOnline(names.length > 1 ? `${names.slice(0, -1).join(', ')} ${t.and} ${names[names.length - 1]}` : names[0]);
  }

  function renderStatus() {
    const s = openingStatus(t);
    const online = presenceLabel();
    root.querySelectorAll('.hc-av[data-key]').forEach((el) => {
      const on = state.presence.has(el.dataset.key);
      el.classList.toggle('on', on);
      el.hidden = !on;
    });
    root.querySelectorAll('.hc-av-logo').forEach((el) => { el.hidden = state.presence.size > 0; });
    const dot = `<span class="hc-dot${online ? '' : ' off'}"></span>`;
    const statusText = online || (s.open ? (state.presenceKnown ? t.repliesShort : t.onlineNow) : s.label);
    const headStatus = $('hc-conv-status');
    headStatus.innerHTML = `<span>${escapeHtml(statusText)}</span>`;
    headStatus.title = statusText;
    headStatus.classList.toggle('is-on', !!online);
    const hasConv = allItems().some((m) => m.from === 'visitor' || m.from === 'agent');
    $('hc-start-title').textContent = hasConv ? t.continueConv : t.sendUs;
    const last = [...allItems()].reverse().find((m) => m.from !== 'system');
    $('hc-start-sub').innerHTML = hasConv && last
      ? `<span>${escapeHtml((last.from === 'visitor' ? `${t.you}: ` : '') + last.text.replace(/\s+/g, ' ').slice(0, 60))}</span>`
      : `${dot}<span>${escapeHtml(online || (s.open ? (state.presenceKnown ? t.usuallyReplies : t.replySoon) : s.label))}</span>`;
  }

  function allItems() {
    return state.remote.concat(state.local).sort((a, b) => a.at - b.at);
  }

  function teamMember(name) {
    const n = String(name || '').toLowerCase();
    return TEAM.find((m) => n.includes(m.key) || (m.key === 'hilde' && n.includes('hilde'))) || null;
  }

  function dayLabel(date) {
    const d = new Date(date); d.setHours(0, 0, 0, 0);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const diff = Math.round((today - d) / 86400000);
    if (diff === 0) return t.today;
    if (diff === 1) return t.yesterday;
    return new Date(date).toLocaleDateString(t.locale, { weekday: 'long', day: 'numeric', month: 'long' });
  }

  function timeLabel(date) {
    return new Date(date).toLocaleTimeString(t.locale, { hour: '2-digit', minute: '2-digit' });
  }

  function attachmentsHtml(list) {
    return (list || []).map((a) => {
      const url = safeUrl(a.url);
      if (!url) return '';
      if (a.type === 'image') return `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer"><img src="${escapeHtml(url)}" alt="${escapeHtml(a.name || '')}" loading="lazy"></a>`;
      return `<div><a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(a.name || url)}</a></div>`;
    }).join('');
  }

  let lastThreadHtml = '';
  // Bare nye meldinger og kort får inn-animasjon, så tråden ikke blinker når den tegnes på nytt.
  const animatedIds = new Set();
  const animOnce = (key) => { if (animatedIds.has(key)) return ''; animatedIds.add(key); return ' hc-anim'; };
  function renderThread(forceBottom = false) {
    const nearBottom = thread.scrollHeight - thread.scrollTop - thread.clientHeight < 80;
    const items = allItems();
    const parts = [];
    parts.push(`<div class="hc-notice">${icon('shield', 16)}<span>${formatText(privacyText)}</span></div>`);
    const s = openingStatus(t);
    if (!s.open) parts.push(`<div class="hc-notice">${icon('clock', 16)}<span>${escapeHtml(t.offlineInfo)} <strong>${escapeHtml(s.label)}.</strong></span></div>`);
    else if (state.presenceKnown && !state.presence.size) parts.push(`<div class="hc-notice">${icon('clock', 16)}<span>${escapeHtml(t.nobodyOnline)}</span></div>`);

    // Hilsen først i samtalen, raske svar under den til den besøkende har skrevet.
    const greetAt = new Date((items[0]?.at || new Date()).getTime() - 1);
    items.unshift({ id: 'greet', from: 'bot', name: brand, text: greeting, at: greetAt });
    const showChips = !items.some((m) => m.from === 'visitor');

    let lastDay = '';
    let group = null;
    const groups = [];
    items.forEach((m) => {
      const dl = dayLabel(m.at);
      if (dl !== lastDay) {
        if (group) groups.push(group);
        group = null;
        groups.push({ day: dl });
        lastDay = dl;
      }
      const key = m.from === 'agent' ? `agent:${m.name || ''}` : m.from;
      if (group && group.key === key && m.at - group.list[group.list.length - 1].at < 5 * 60000) {
        group.list.push(m);
      } else {
        if (group) groups.push(group);
        group = { key, from: m.from, name: m.name, list: [m] };
      }
    });
    if (group) groups.push(group);

    const lastVisitor = [...items].reverse().find((m) => m.from === 'visitor' && !m.localOnly);
    groups.forEach((g) => {
      if (g.day) { parts.push(`<div class="hc-day">${escapeHtml(g.day)}</div>`); return; }
      parts.push(groupHtml(g, g.list.includes(lastVisitor) ? lastVisitor : null));
      if (showChips && g.list[0]?.id === 'greet') {
        parts.push(`<div class="hc-chips">${t.topics.map((tp) => `<button type="button" class="hc-chip" data-topic="${tp.id}">${escapeHtml(tp.label)}</button>`).join('')}</div>`);
      }
    });

    if (state.contactCard === 'ask') parts.push(contactCardHtml());
    if (state.rating === 'ask') parts.push(`<div class="hc-form-card${animOnce('card:rating')}"><h4>${escapeHtml(t.rateTitle)}</h4><div class="hc-rate"><button type="button" data-rate="good">${icon('thumbUp', 18)}${escapeHtml(t.rateGood)}</button><button type="button" data-rate="bad">${icon('thumbDown', 18)}${escapeHtml(t.rateBad)}</button></div></div>`);

    const typingFresh = state.agentTypingAt && Date.now() - state.agentTypingAt.getTime() < 8000;
    if (typingFresh) {
      parts.push(`<div class="hc-group hc-typing-row"><div class="hc-group-body"><div class="hc-typing" aria-label="${escapeHtml(t.typing(t.team))}"><i></i><i></i><i></i></div></div></div>`);
    }

    // Tråden tegnes på nytt ved hver oppdatering (presence/polling). Ikke rør
    // DOM-en når ingenting er endret, og ta vare på tekst og markør i
    // skjemafeltene, så den besøkende ikke mister det de skriver.
    const html = parts.join('');
    if (html === lastThreadHtml) {
      if (forceBottom) thread.scrollTop = thread.scrollHeight;
      renderStatus();
      return;
    }
    const drafts = {};
    thread.querySelectorAll('input.hc-field').forEach((el) => { if (el.id) drafts[el.id] = el.value; });
    const active = document.activeElement;
    const focusId = active && thread.contains(active) && active.id ? active.id : null;
    let sel = null;
    try { if (focusId) sel = [active.selectionStart, active.selectionEnd]; } catch (_) { sel = null; }
    thread.innerHTML = html;
    lastThreadHtml = html;
    Object.keys(drafts).forEach((id) => { const el = $(id); if (el) el.value = drafts[id]; });
    if (focusId) {
      const el = $(focusId);
      if (el) {
        el.focus({ preventScroll: true });
        try { if (sel && sel[0] != null) el.setSelectionRange(sel[0], sel[1]); } catch (_) { /* e-postfelt støtter ikke markør */ }
      }
    }
    if (forceBottom || nearBottom) thread.scrollTop = thread.scrollHeight;
    renderStatus();
  }

  function groupHtml(g, lastVisitor) {
    const me = g.from === 'visitor';
    const member = g.from === 'agent' ? teamMember(g.name) : null;
    let av = '';
    if (!me) {
      av = member
        ? `<span class="hc-group-av"><img src="${member.img}" alt=""></span>`
        : '<span class="hc-group-av logo"><img src="/img/logo-hkm.png" alt=""></span>';
    }
    const name = me ? '' : (g.from === 'agent' ? (member?.name || g.name || t.team) : (g.name || brand));
    const bubbles = g.list.map((m) => {
      const failed = state.failed.has(m.id);
      const fresh = !animatedIds.has(m.id);
      if (fresh) animatedIds.add(m.id);
      const cls = `hc-bubble${fresh ? ' hc-anim' : ''}${m.pending ? ' pending' : ''}${failed ? ' failed' : ''}`;
      return `<div class="${cls}"${failed ? ` data-retry="${escapeHtml(m.id)}" role="button" tabindex="0"` : ''}>${formatText(m.text)}${attachmentsHtml(m.attachments)}</div>`;
    }).join('');
    const lastMsg = g.list[g.list.length - 1];
    let meta = `<span>${escapeHtml(timeLabel(lastMsg.at))}</span>`;
    let metaCls = 'hc-meta';
    if (me && lastVisitor) {
      if (state.failed.has(lastVisitor.id)) { meta = `${icon('alert', 13)}<span>${escapeHtml(t.failed)}</span>`; metaCls += ' err'; }
      else if (lastVisitor.queued) meta += `<span>· ${escapeHtml(t.waitingEmail)}</span>`;
      else if (lastVisitor.pending) meta += `<span>· ${escapeHtml(t.sending)}</span>`;
      else if (state.agentReadAt && state.agentReadAt >= lastVisitor.at) meta += `<span class="hc-read">${icon('checks', 14)}</span><span>${escapeHtml(t.read)}</span>`;
      else meta += `<span>${icon('check', 14)}</span><span>${escapeHtml(t.sent)}</span>`;
    }
    return `<div class="hc-group${me ? ' me' : ''}${g.from === 'bot' ? ' bot' : ''}">${av}<div class="hc-group-body">${name ? `<div class="hc-group-name">${escapeHtml(name)}</div>` : ''}${bubbles}<div class="${metaCls}">${meta}</div></div></div>`;
  }

  function contactCardHtml() {
    const required = transport.requiresEmail;
    return `<div class="hc-form-card${animOnce('card:contact')}" id="hc-contact">
      <h4>${escapeHtml(t.contactTitle)}</h4>
      <p>${escapeHtml(required ? t.contactRequired : t.contactOptional)}</p>
      <input class="hc-field" id="hc-name" type="text" autocomplete="name" placeholder="${escapeHtml(t.namePh)}" value="${escapeHtml(state.contact.name)}" maxlength="120">
      <input class="hc-field" id="hc-email" type="email" inputmode="email" autocomplete="email" placeholder="${escapeHtml(t.emailPh)}" value="${escapeHtml(state.contact.email)}" maxlength="254">
      <div class="hc-form-err" id="hc-email-err" hidden>${escapeHtml(t.emailInvalid)}</div>
      <div class="hc-form-actions">
        ${required ? '' : `<button type="button" class="hc-btn ghost" data-act="skip-contact">${escapeHtml(t.skip)}</button>`}
        <button type="button" class="hc-btn" data-act="save-contact">${escapeHtml(t.save)}</button>
      </div>
    </div>`;
  }

  function persist(extra = {}) {
    const current = readStore() || {};
    writeStore({ ...current, name: state.contact.name, email: state.contact.email, sound: state.sound, ...extra, savedAt: Date.now() });
  }

  // ---------- Ulest, lyd og tittel ----------
  const baseTitle = document.title;
  let titleTimer = null;
  function setUnread(n) {
    state.unread = n;
    badge.hidden = n <= 0;
    badge.textContent = n > 9 ? '9+' : String(n);
    launcher.setAttribute('aria-label', n > 0 ? `${t.open} (${t.unread(n)})` : t.open);
    clearInterval(titleTimer);
    if (n > 0 && (document.hidden || !state.open)) {
      let flip = false;
      titleTimer = setInterval(() => { flip = !flip; document.title = flip ? `(${n}) ${t.newMessage}` : baseTitle; }, 1600);
    } else {
      document.title = baseTitle;
    }
  }

  let audioCtx = null;
  function ping() {
    if (!state.sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const now = audioCtx.currentTime;
      [[880, 0], [1320, 0.09]].forEach(([freq, delay]) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, now + delay);
        gain.gain.exponentialRampToValueAtTime(0.08, now + delay + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.22);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + 0.25);
      });
    } catch (_) { /* lyd er ikke viktig */ }
  }

  function markSeen() {
    allItems().forEach((m) => state.seenIds.add(m.id));
    setUnread(0);
    if (state.open && state.view === 'conv' && !document.hidden) transport.markRead();
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state.open && state.view === 'conv') markSeen();
  });

  // ---------- Data fra transporten ----------
  let firstSnapshot = true;
  transport.onChange((data) => {
    const prevIds = new Set(state.remote.map((m) => m.id));
    state.remote = data.items || [];
    state.agentReadAt = data.agentReadAt || null;
    state.agentTypingAt = data.agentTypingAt || null;
    const fresh = state.remote.filter((m) => m.from === 'agent' && !prevIds.has(m.id) && !state.seenIds.has(m.id));
    if (firstSnapshot) {
      firstSnapshot = false;
      // Ved gjenoppretting: bare svar som kom etter forrige besøk regnes som nye.
      const lastSeen = Number(saved.seenAt || 0);
      fresh.forEach((m) => { if (m.at.getTime() <= lastSeen) state.seenIds.add(m.id); });
    }
    const unseen = fresh.filter((m) => !state.seenIds.has(m.id));
    if (unseen.length) {
      if (state.open && state.view === 'conv' && !document.hidden) {
        markSeen();
        if (document.hasFocus && !document.hasFocus()) ping();
      } else {
        setUnread(state.unread + unseen.length);
        unseen.forEach((m) => state.seenIds.add(m.id));
        ping();
      }
    }
    if (state.open && state.view === 'conv') renderThread();
    else renderStatus();
    if (state.agentTypingAt) setTimeout(() => { if (state.open && state.view === 'conv') renderThread(); }, 8200);
  });

  // ---------- Sending ----------
  function addLocal(m) {
    state.local.push(m);
    renderThread(true);
  }

  async function deliver(text, localId) {
    try {
      const local = state.local.find((m) => m.id === localId);
      if (local) { local.pending = true; local.queued = false; }
      state.failed.delete(localId);
      renderThread(true);
      await transport.send(text, {
        contact: state.contact,
        onConversation: (id) => persist(transport.kind === 'wix' ? { wixConversationId: id } : { chatId: id })
      });
      state.local = state.local.filter((m) => m.id !== localId);
      persist({ seenAt: Date.now() });
    } catch (err) {
      console.warn('[HKM Chat]', err);
      state.failed.set(localId, text);
      const local = state.local.find((m) => m.id === localId);
      if (local) local.pending = false;
    }
    renderThread(true);
  }

  async function sendText(raw) {
    const text = String(raw || '').trim().slice(0, MAX_LENGTH);
    if (!text) return;
    const id = uuid();
    const needsEmail = transport.requiresEmail && !isValidEmail(state.contact.email);
    addLocal({ id, from: 'visitor', text, at: new Date(), pending: !needsEmail, queued: needsEmail });
    if (needsEmail) {
      state.queue.push({ id, text });
      state.contactCard = 'ask';
      renderThread(true);
      setTimeout(() => $('hc-email')?.focus(), 60);
      return;
    }
    if (!state.contact.email && !state.contactSkipped && state.contactCard !== 'saved') {
      state.contactCard = 'ask';
    }
    await deliver(text, id);
  }

  function answerTopic(id) {
    const topic = t.topics.find((tp) => tp.id === id);
    if (!topic) return;
    if (state.view !== 'conv') setView('conv');
    const now = Date.now();
    state.local.push({ id: uuid(), from: 'visitor', text: topic.q, at: new Date(now), localOnly: true });
    renderThread(true);
    state.agentTypingAt = new Date();
    renderThread(true);
    setTimeout(() => {
      state.agentTypingAt = null;
      state.local.push({ id: uuid(), from: 'bot', name: brand, text: fillPaths(t.answers[id], lang), at: new Date() });
      renderThread(true);
      if (id === 'contact') input.focus();
    }, 650);
  }

  function saveContact() {
    const nameEl = $('hc-name');
    const emailEl = $('hc-email');
    const email = (emailEl?.value || '').trim().toLowerCase();
    if (!isValidEmail(email)) {
      emailEl?.classList.add('err');
      const err = $('hc-email-err'); if (err) err.hidden = false;
      emailEl?.focus();
      return;
    }
    state.contact = { name: (nameEl?.value || '').trim().slice(0, 120), email };
    state.contactCard = 'saved';
    persist();
    transport.saveContact(state.contact).catch(() => {});
    state.local.push({ id: uuid(), from: 'bot', name: brand, text: t.contactSaved(email), at: new Date() });
    const queued = state.queue.splice(0);
    renderThread(true);
    queued.forEach((q) => deliver(q.text, q.id));
  }

  function download() {
    const lines = [t.transcriptTitle, new Date().toLocaleString(t.locale), ''];
    allItems().forEach((m) => {
      const who = m.from === 'visitor' ? t.you : m.from === 'agent' ? (teamMember(m.name)?.name || m.name || t.team) : brand;
      lines.push(`[${new Date(m.at).toLocaleString(t.locale)}] ${who}:`);
      lines.push(m.text.replace(/\*\*/g, ''));
      lines.push('');
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `hkm-chat-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function newConversation() {
    transport.reset();
    state.local = [];
    state.queue = [];
    state.failed.clear();
    state.rating = null;
    state.contactCard = null;
    state.contactSkipped = false;
    const current = readStore() || {};
    delete current.chatId; delete current.wixConversationId;
    writeStore({ ...current });
    renderThread(true);
  }

  function updateSoundItem() {
    $('hc-sound-ico').innerHTML = icon(state.sound ? 'mute' : 'volume', 18);
    $('hc-sound-label').textContent = state.sound ? t.soundOff : t.soundOn;
  }

  function closeMenus() {
    menu.hidden = true;
    emojiPanel.hidden = true;
    root.querySelector('[data-act="menu"]')?.setAttribute('aria-expanded', 'false');
    root.querySelector('[data-act="emoji"]')?.setAttribute('aria-expanded', 'false');
  }

  // ---------- Åpne og lukke ----------
  const mobileQuery = matchMedia('(max-width: 640px)');
  const htmlEl = document.documentElement;
  let lockedScrollY = 0;

  function syncViewport() {
    const vv = window.visualViewport;
    if (!state.open || !mobileQuery.matches || !vv) {
      box.style.removeProperty('--hkm-chat-vv-height');
      box.style.removeProperty('--hkm-chat-vv-top');
      htmlEl.classList.remove('hkm-chat-keyboard-open');
      return;
    }
    box.style.setProperty('--hkm-chat-vv-height', `${Math.round(vv.height)}px`);
    box.style.setProperty('--hkm-chat-vv-top', `${Math.round(vv.offsetTop)}px`);
    const keyboard = window.innerHeight - vv.height > 120;
    if (keyboard && !htmlEl.classList.contains('hkm-chat-keyboard-open')) thread.scrollTop = thread.scrollHeight;
    htmlEl.classList.toggle('hkm-chat-keyboard-open', keyboard);
  }
  let vvFrame = 0;
  const scheduleViewport = () => { if (!vvFrame) vvFrame = requestAnimationFrame(() => { vvFrame = 0; syncViewport(); }); };
  window.visualViewport?.addEventListener('resize', scheduleViewport);
  window.visualViewport?.addEventListener('scroll', scheduleViewport);

  function applyMobile() {
    if (state.open && mobileQuery.matches) {
      if (!htmlEl.classList.contains('hkm-chat-mobile-open')) {
        lockedScrollY = window.scrollY || 0;
        htmlEl.classList.add('hkm-chat-mobile-open');
        Object.assign(document.body.style, { position: 'fixed', top: `-${lockedScrollY}px`, left: '0', right: '0', width: '100%' });
      }
    } else if (htmlEl.classList.contains('hkm-chat-mobile-open')) {
      htmlEl.classList.remove('hkm-chat-mobile-open');
      ['position', 'top', 'left', 'right', 'width'].forEach((p) => document.body.style.removeProperty(p));
      window.scrollTo(0, lockedScrollY);
    }
    syncViewport();
  }
  mobileQuery.addEventListener?.('change', applyMobile);

  function toggle(open) {
    state.open = typeof open === 'boolean' ? open : !state.open;
    root.classList.toggle('hc-open', state.open);
    launcher.setAttribute('aria-expanded', String(state.open));
    launcher.setAttribute('aria-label', state.open ? t.close : t.open);
    hideNudge(true);
    transport.setActive?.(state.open);
    if (state.open && !state.presenceStarted && transport.watchPresence) {
      state.presenceStarted = true;
      transport.watchPresence((keys) => { state.presence = keys; state.presenceKnown = true; renderStatus(); if (state.view === 'conv') renderThread(false); });
    }
    if (state.open) {
      const hasConv = allItems().some((m) => m.from === 'visitor' || m.from === 'agent');
      setView(state.unread > 0 || (hasConv && state.view === 'conv') ? 'conv' : state.view);
      if (state.view === 'conv') markSeen();
      renderStatus();
    } else {
      closeMenus();
      if (box.contains(document.activeElement)) launcher.focus();
      persist({ seenAt: Date.now() });
    }
    applyMobile();
  }

  // ---------- Hilsen ved knappen ----------
  function hideNudge(remember) {
    nudge.hidden = true;
    if (remember) sessionSet('hkm_chat_nudged', '1');
  }
  if (!sessionGet('hkm_chat_nudged') && !mobileQuery.matches) {
    setTimeout(() => {
      if (!state.open && !sessionGet('hkm_chat_nudged') && !transport.hasConversation()) {
        nudge.hidden = false;
        sessionSet('hkm_chat_nudged', '1');
        setTimeout(() => hideNudge(false), 12000);
      }
    }, 15000);
  }

  // ---------- Hendelser ----------
  launcher.addEventListener('click', () => toggle());
  nudge.addEventListener('click', (e) => {
    if (e.target.closest('#hc-nudge-x')) { hideNudge(true); return; }
    toggle(true);
    setView('conv');
  });

  root.addEventListener('click', (e) => {
    const topicBtn = e.target.closest('[data-topic]');
    if (topicBtn) { answerTopic(topicBtn.dataset.topic); return; }
    const rateBtn = e.target.closest('[data-rate]');
    if (rateBtn) {
      transport.rate(rateBtn.dataset.rate);
      state.rating = 'done';
      state.local.push({ id: uuid(), from: 'bot', name: brand, text: t.rateThanks, at: new Date() });
      renderThread(true);
      return;
    }
    const retry = e.target.closest('[data-retry]');
    if (retry) { deliver(state.failed.get(retry.dataset.retry), retry.dataset.retry); return; }
    const emojiBtn = e.target.closest('[data-emoji]');
    if (emojiBtn) {
      const pos = input.selectionStart ?? input.value.length;
      input.value = input.value.slice(0, pos) + emojiBtn.dataset.emoji + input.value.slice(input.selectionEnd ?? pos);
      input.focus();
      input.selectionStart = input.selectionEnd = pos + emojiBtn.dataset.emoji.length;
      onInput();
      return;
    }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!act) {
      if (!e.target.closest('.hc-menu-wrap') && !e.target.closest('.hc-emoji')) closeMenus();
      return;
    }
    switch (act) {
      case 'close': toggle(false); break;
      case 'home': setView('home'); break;
      case 'start': setView('conv'); break;
      case 'expand':
        state.expanded = !state.expanded;
        root.classList.toggle('hc-expanded', state.expanded);
        closeMenus();
        $('hc-expand-ico').innerHTML = icon(state.expanded ? 'collapse' : 'expand', 18);
        $('hc-expand-label').textContent = state.expanded ? t.collapse : t.expand;
        setTimeout(() => { thread.scrollTop = thread.scrollHeight; }, 320);
        break;
      case 'menu': {
        const willOpen = menu.hidden;
        closeMenus();
        menu.hidden = !willOpen;
        e.target.closest('[data-act]').setAttribute('aria-expanded', String(willOpen));
        break;
      }
      case 'emoji': {
        const willOpen = emojiPanel.hidden;
        closeMenus();
        emojiPanel.hidden = !willOpen;
        e.target.closest('[data-act]').setAttribute('aria-expanded', String(willOpen));
        break;
      }
      case 'new': closeMenus(); newConversation(); break;
      case 'download': closeMenus(); download(); break;
      case 'sound': state.sound = !state.sound; updateSoundItem(); persist(); break;
      case 'end': closeMenus(); state.rating = 'ask'; renderThread(true); break;
      case 'save-contact': saveContact(); break;
      case 'skip-contact': state.contactCard = null; state.contactSkipped = true; renderThread(); break;
      default: break;
    }
  });

  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!menu.hidden || !emojiPanel.hidden) { closeMenus(); return; }
      if (state.open) toggle(false);
    }
    if (e.key === 'Enter' && e.target.id === 'hc-email') { e.preventDefault(); saveContact(); }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.retry) { e.preventDefault(); e.target.click(); }
  });

  root.addEventListener('input', (e) => {
    if (e.target.id === 'hc-email') {
      e.target.classList.remove('err');
      const err = $('hc-email-err'); if (err) err.hidden = true;
    }
  });

  function autoSize() {
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 140)}px`;
  }

  function onInput() {
    autoSize();
    const len = input.value.length;
    sendBtn.disabled = !input.value.trim();
    const count = $('hc-count');
    count.hidden = len < MAX_LENGTH - 400;
    count.textContent = `${len} / ${MAX_LENGTH}`;
    if (input.value.trim()) transport.setTyping();
  }
  input.addEventListener('input', onInput);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      $('hc-composer').requestSubmit ? $('hc-composer').requestSubmit() : $('hc-composer').dispatchEvent(new Event('submit', { cancelable: true }));
    }
  });
  $('hc-composer').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value;
    if (!text.trim()) return;
    input.value = '';
    onInput();
    closeMenus();
    sendText(text);
  });

  updateSoundItem();
  renderStatus();
  setInterval(() => { if (state.open) renderStatus(); }, 60000);

  // Fortsett en tidligere samtale (bare hvis den besøkende har skrevet før).
  const maxAge = RETENTION_DAYS * 86400000;
  if ((saved.chatId || saved.wixConversationId) && Date.now() - Number(saved.savedAt || 0) < maxAge) {
    transport.restore(saved).then((ok) => {
      if (!ok) {
        const current = readStore() || {};
        delete current.chatId; delete current.wixConversationId;
        writeStore(current);
      }
      if (ok && state.contact.email) state.contactCard = 'saved';
    });
  }

  window.hkmChat = {
    open: (view) => { toggle(true); if (view) setView(view); },
    close: () => toggle(false),
    topic: (id) => { toggle(true); answerTopic(id); }
  };
}
