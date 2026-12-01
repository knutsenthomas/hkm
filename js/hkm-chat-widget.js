// =========================================================================
// HKM Chat Widget - His Kingdom Ministry
// Unified Orange Theme (#d17d39 - #bd4f2a)
// Hybrid AI-svar + Wix Inbox Push Notifications
// =========================================================================

const DESIGNS_GREETINGS = {
  no: 'Velkommen til His Kingdom Designs. Hvordan kan vi hjelpe deg i dag?',
  en: 'Welcome to His Kingdom Designs. How can we help you today?',
  es: '¡Bienvenido a His Kingdom Designs! ¿Cómo podemos ayudarte hoy?'
};

const TRANSLATIONS = {
  no: {
    title: 'His Kingdom Ministry',
    subtitle: 'Aktiv nå',
    greeting: 'Hei! Velkommen til His Kingdom Ministry. Hvordan kan vi hjelpe deg i dag?',
    placeholder: 'Skriv din melding her...',
    send: 'Send',
    sending: 'Sender...',
    error: 'Beklager, en feil oppstod. Prøv igjen.',
    openChat: 'Åpne chat',
    closeChat: 'Lukk chat',
    statusOnline: 'Aktiv nå',
    typing: 'Tenker...',
    offlineTitle: 'Vi er ikke tilstede nå',
    offlineDesc: 'Våre åpningstider for kundeservice er mandag–fredag 08:00–16:00. Du kan fortsatt sende oss meldinger, så svarer vi deg her eller på e-post så fort vi er tilbake! 😊',
    newConversation: 'Start ny samtale',
    emailHeading: 'Hvor skal vi svare deg?',
    emailDescription: 'Oppgi din e-post slik at vi kan svare deg så snart vi kan.',
    namePlaceholder: 'Ditt navn (valgfritt)',
    emailPlaceholder: 'din@epost.no (påkrevd for svar) *',
    replyTo: 'Svar sendes til:',
    changeEmail: 'Endre',
    emailRequired: 'Vennligst oppgi din e-postadresse ovenfor så vi kan svare deg.',
    quick: [
      { text: 'Kan dere be for meg? 🙏', label: '🙏 Bønnebegjær', actionRequired: true },
      { text: 'Hvor finner jeg bibelstudiene? 📖', label: '📖 Bibelstudier', actionRequired: false },
      { text: 'Hvilke arrangementer kommer snart? 🗓️', label: '🗓️ Arrangementer', actionRequired: false },
      { text: 'Hvor kan jeg lytte til podcasten? 🎙️', label: '🎙️ Podkast', actionRequired: false },
      { text: 'Hvordan kan jeg bli fast giver? 💛', label: '💛 Bli fast giver', actionRequired: false },
      { text: 'Hvordan kommer jeg i kontakt med dere? ✉️', label: '✉️ Kontakt oss', actionRequired: false }
    ]
  },
  en: {
    title: 'His Kingdom Ministry',
    subtitle: 'Active now',
    greeting: 'Hello! Welcome to His Kingdom Ministry. How can we help you today?',
    placeholder: 'Type your message here...',
    send: 'Send',
    sending: 'Sending...',
    error: 'Sorry, an error occurred. Please try again.',
    openChat: 'Open chat',
    closeChat: 'Close chat',
    statusOnline: 'Active now',
    typing: 'Thinking...',
    offlineTitle: 'We are currently offline',
    offlineDesc: 'Our support hours are Mon–Fri 08:00–16:00. You can still send a message, and we will reply as soon as we are back! 😊',
    newConversation: 'Start a new conversation',
    emailHeading: 'Where should we reply?',
    emailDescription: 'Enter your email address so we can reply as soon as possible.',
    namePlaceholder: 'Your name (optional)',
    emailPlaceholder: 'your@email.com (required for a reply) *',
    replyTo: 'Replies will be sent to:',
    changeEmail: 'Change',
    emailRequired: 'Please enter your email address above so we can reply.',
    quick: [
      { text: 'Can you pray for me? 🙏', label: '🙏 Prayer request', actionRequired: true },
      { text: 'Where can I find Bible studies? 📖', label: '📖 Bible studies', actionRequired: false },
      { text: 'What events are coming up? 🗓️', label: '🗓️ Events', actionRequired: false },
      { text: 'Where can I listen to the podcast? 🎙️', label: '🎙️ Podcast', actionRequired: false },
      { text: 'How can I support your ministry? 💛', label: '💛 Support ministry', actionRequired: false },
      { text: 'How can I get in touch? ✉️', label: '✉️ Contact us', actionRequired: false }
    ]
  },
  es: {
    title: 'His Kingdom Ministry',
    subtitle: 'En línea',
    greeting: '¡Hola! Bienvenido a His Kingdom Ministry. ¿Cómo podemos ayudarte hoy?',
    placeholder: 'Escribe tu mensaje aquí...',
    send: 'Enviar',
    sending: 'Enviando...',
    error: 'Lo sentimos, ocurrió un error. Intenta de nuevo.',
    openChat: 'Abrir chat',
    closeChat: 'Cerrar chat',
    statusOnline: 'En línea',
    typing: 'Pensando...',
    offlineTitle: 'Estamos fuera de horario',
    offlineDesc: 'Nuestro horario de atención es de lunes a viernes de 08:00 a 16:00. ¡Aún puedes dejarnos un mensaje y te responderemos pronto! 😊',
    newConversation: 'Iniciar una conversación nueva',
    emailHeading: '¿Dónde podemos responderte?',
    emailDescription: 'Indica tu correo electrónico para que podamos responderte lo antes posible.',
    namePlaceholder: 'Tu nombre (opcional)',
    emailPlaceholder: 'tu@correo.com (obligatorio para responder) *',
    replyTo: 'Responderemos a:',
    changeEmail: 'Cambiar',
    emailRequired: 'Indica tu correo electrónico arriba para que podamos responderte.',
    quick: [
      { text: '¿Pueden orar por mí? 🙏', label: '🙏 Petición de oración', actionRequired: true },
      { text: '¿Dónde encuentro estudios bíblicos? 📖', label: '📖 Estudios bíblicos', actionRequired: false },
      { text: '¿Cuáles son los próximos eventos? 🗓️', label: '🗓️ Eventos', actionRequired: false },
      { text: '¿Dónde puedo escuchar el podcast? 🎙️', label: '🎙️ Pódcast', actionRequired: false },
      { text: '¿Cómo puedo apoyar al ministerio? 💛', label: '💛 Donaciones', actionRequired: false },
      { text: '¿Cómo puedo contactarlos? ✉️', label: '✉️ Contáctanos', actionRequired: false }
    ]
  }
};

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

function generateUUID() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

function isOutsideOpeningHours() {
  const now = new Date();
  const day = now.getDay(); // 0 = Sunday, 6 = Saturday, 1-5 = Mon-Fri
  const hour = now.getHours();
  if (day === 0 || day === 6) return true;
  if (hour < 8 || hour >= 16) return true;
  return false;
}

// Knowledge base and AI response generator for HKM
function generateHkmAiResponse(text, lang = 'no') {
  const lower = text.toLowerCase();

  if (lower.includes('bønn') || lower.includes('be for') || lower.includes('pray') || lower.includes('oraci') || lower.includes('orar')) {
    if (lang === 'en') {
      return '🙏 **We would love to pray for you!**\n\nJesus hears every prayer and cares deeply for your heart. Your prayer request has been forwarded directly to our team so Thomas and our intercessors can lift you up in prayer.\n\n*"Do not be anxious about anything, but in every situation, by prayer and petition, with thanksgiving, present your requests to God."* – Philippians 4:6 ✨';
    }
    if (lang === 'es') {
      return '🙏 **¡Nos encantaría orar por ti!**\n\nJesús escucha cada oración y se preocupa profundamente por tu vida. Tu petición ha sido enviada directamente a nuestro equipo para que Thomas y nuestros intercesores oren por ti.\n\n*"Por nada estéis afanosos, sino sean conocidas vuestras peticiones delante de Dios en toda oración y ruego, con acción de gracias."* – Filipenses 4:6 ✨';
    }
    return '🙏 **Vi vil mer enn gjerne be for deg!**\n\nJesus hører enhver bønn og bryr seg om deg og din situasjon. Bønnebegjæret ditt er overlevert direkte til teamet vårt slik at Thomas og bønnelederne våre kan løfte deg opp i bønn.\n\n*"Vær ikke bekymret for noe, men legg i alle ting deres bønner fram for Gud i påkallelse og bønn med takk."* – Filipperne 4:6 ✨';
  }

  if (lower.includes('bibel') || lower.includes('studie') || lower.includes('undervisning') || lower.includes('reading plan') || lower.includes('leseplan')) {
    if (lang === 'en') {
      return '📖 **Bible Studies & Reading Plans**\n\nYou can explore our rich collection of Bible studies, audio teachings, and daily reading plans under our [Bible & Teaching](/en/bibelstudier.html) section! Feel free to ask if you are looking for teaching on a specific topic.';
    }
    if (lang === 'es') {
      return '📖 **Estudios Bíblicos y Planes de Lectura**\n\nPuedes explorar nuestra colección de estudios bíblicos y enseñanzas en la sección [Estudios Bíblicos](/es/bibelstudier.html). ¡Pregúntanos si buscas enseñanza sobre un tema específico!';
    }
    return '📖 **Bibelstudier og Leseplaner**\n\nDu finner et stort utvalg av bibelstudier, undervisning og daglige leseplaner under [Bibelstudier](/bibelstudier.html) her på nettsiden vår! Lurer du på undervisning om et spesifikt tema eller bibelvers, hjelper vi deg gjerne.';
  }

  if (lower.includes('arrangement') || lower.includes('møte') || lower.includes('event') || lower.includes('kurs') || lower.includes('konferanse')) {
    if (lang === 'en') {
      return '🗓️ **Upcoming Events & Meetings**\n\nCheck out our full event calendar under [Events](/en/arrangementer.html). There you will find info about conferences, webinars, physical meetings, and courses!';
    }
    if (lang === 'es') {
      return '🗓️ **Próximos Eventos y Cursos**\n\nPuedes ver nuestro calendario de actividades en [Eventos](/es/arrangementer.html). ¡Allí encontrarás conferencias, seminarios y reuniones!';
    }
    return '🗓️ **Kommende Arrangementer & Samlinger**\n\nDu finner hele oversikten over våre møter, stevner, nettkurs og samlinger under [Arrangementer](/arrangementer.html). Vi gleder oss til å se deg der!';
  }

  if (lower.includes('podcast') || lower.includes('podkast') || lower.includes('lytte') || lower.includes('spotify') || lower.includes('tale') || lower.includes('taler')) {
    if (lang === 'en') {
      return '🎙️ **His Kingdom Ministry Podcast**\n\nYou can listen to our inspiring podcast episodes directly on Spotify, Apple Podcasts, YouTube, or on our website under [Podcast](/en/podcast.html)!';
    }
    if (lang === 'es') {
      return '🎙️ **Pódcast de His Kingdom Ministry**\n\nPuedes escuchar nuestros episodios en Spotify, Apple Podcasts, YouTube o directamente en [Pódcast](/es/podcast.html).';
    }
    return '🎙️ **His Kingdom Ministry Podkast**\n\nDu kan lytte til inspirerende taler og samtaler på Spotify, Apple Podcasts, YouTube, eller direkte på nettsiden vår under [Podcast](/podcast.html)!';
  }

  if (lower.includes('giver') || lower.includes('støtte') || lower.includes('donasjon') || lower.includes('gave') || lower.includes('give') || lower.includes('donate') || lower.includes('vipps')) {
    if (lang === 'en') {
      return '💛 **Support the Ministry**\n\nThank you so much for your heart to bless this work! You can become a regular partner or give a gift at [Support Us](/en/bli-fast-giver.html). May God richly bless your generosity!';
    }
    if (lang === 'es') {
      return '💛 **Apoya al Ministerio**\n\n¡Muchas gracias por tu generosidad! Puedes convertirte en donante mensual o dar una ofrenda en [Donar](/es/bli-fast-giver.html). ¡Que Dios multiplique tu siembra!';
    }
    return '💛 **Støtt arbeidet / Bli fast giver**\n\nTusen takk for ditt hjerte for å velsigne Guds rike! Du kan enkelt gi en enkeltgave eller bli fast giver via Vipps og kort på siden vår [Bli fast giver](/bli-fast-giver.html). Måtte Herren velsigne deg rikelig tilbake!';
  }

  if (lower.includes('kontakt') || lower.includes('hvem er') || lower.includes('thomas') || lower.includes('e-post') || lower.includes('telefon') || lower.includes('adresse') || lower.includes('contact')) {
    if (lang === 'en') {
      return '✉️ **Contact Us**\n\nHis Kingdom Ministry is led by Thomas and Hilde Karin Knutsen. You can reach us directly here in the chat, or by email at **post@hiskingdomministry.no**. We will reply as soon as possible!';
    }
    if (lang === 'es') {
      return '✉️ **Contacto**\n\nHis Kingdom Ministry es dirigido por Thomas y Hilde Karin Knutsen. Puedes escribirnos directamente aquí en el chat o por correo a **post@hiskingdomministry.no**. ¡Te responderemos pronto!';
    }
    return '✉️ **Kontakt His Kingdom Ministry**\n\nHis Kingdom Ministry ledes av Thomas og Hilde Karin Knutsen. Du kan nå oss direkte her i chatten, eller på e-post til **post@hiskingdomministry.no**.\n\nVi svarer deg så fort vi har anledning!';
  }

  // General helpful faith-filled response
  if (lang === 'en') {
    return '✨ **Thank you for reaching out!**\n\nWe have received your message and notified our team. We will get back to you here shortly.\n\n*"The Lord bless you and keep you; the Lord make his face shine on you and be gracious to you."* – Numbers 6:24-25 🙏';
  }
  if (lang === 'es') {
    return '✨ **¡Gracias por contactarnos!**\n\nHemos recibido tu mensaje y notificado a nuestro equipo. Te responderemos por aquí a la brevedad.\n\n*"Jehová te bendiga, y te guarde; Jehová haga resplandecer su rostro sobre ti, y tenga de ti misericordia."* – Números 6:24-25 🙏';
  }
  return '✨ **Takk for henvendelsen!**\n\nMeldingen din er mottatt og sendt direkte til teamet vårt. Vi svarer deg her så snart vi kan.\n\n*"Herren velsigne deg og bevare deg! Herren la sitt ansikt lyse over deg og være deg nådig!"* – 4. Mosebok 6:24-25 🙏';
}

function formatMarkdown(text) {
  if (!text) return '';
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" class="hkm-chat-link" target="_blank" rel="noopener">$1</a>')
    .replace(/\n/g, '<br>');
}

export function initHkmChatWidget() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('hkm-chat-widget-root')) return;

  const lang = getSiteLanguage();
  const host = typeof window !== 'undefined' ? (window.location.hostname || '').toLowerCase() : '';
  const path = typeof window !== 'undefined' ? (window.location.pathname || '').toLowerCase() : '';
  const isDesigns = host.includes('hiskingdomdesigns') || host.includes('designs') || path.includes('/butikk') || path.includes('/shop');

  const baseT = TRANSLATIONS[lang] || TRANSLATIONS.no;
  const t = {
    ...baseT,
    title: isDesigns ? 'His Kingdom Designs' : baseT.title,
    greeting: isDesigns ? (DESIGNS_GREETINGS[lang] || DESIGNS_GREETINGS.no) : baseT.greeting
  };

  // Sørg for at Material Symbols bruker &display=block for å forhindre råtekst-flash
  if (!document.querySelector('link[href*="fonts.googleapis.com/css2?family=Material+Symbols+Outlined"]')) {
    const iconFont = document.createElement('link');
    iconFont.rel = 'stylesheet';
    iconFont.href = 'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0&display=block';
    document.head.appendChild(iconFont);
  }

  // Inject Styles matching His Kingdom Designs warm orange palette (#d17d39 - #bd4f2a)
  const styleEl = document.createElement('style');
  styleEl.textContent = `
    .hkm-chat-launcher {
      position: fixed;
      bottom: max(24px, env(safe-area-inset-bottom, 24px));
      right: max(20px, env(safe-area-inset-right, 20px));
      z-index: 9999;
      width: 58px;
      height: 58px;
      min-width: 44px;
      min-height: 44px;
      border-radius: 50%;
      background: #d17d39 !important;
      background-image: linear-gradient(160deg, #e0904a 0%, #c75f30 100%) !important;
      color: #ffffff !important;
      border: 0;
      box-shadow: inset 0 1px 0 rgba(255,255,255,.28), 0 10px 26px -6px rgba(199,95,48,.55), 0 2px 6px rgba(0,0,0,.12);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 220ms cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 220ms ease;
    }
    .hkm-chat-launcher:hover {
      transform: translateY(-2px) scale(1.04);
      box-shadow: inset 0 1px 0 rgba(255,255,255,.28), 0 14px 30px -6px rgba(199,95,48,.6), 0 3px 8px rgba(0,0,0,.14);
    }
    .hkm-chat-launcher:active {
      transform: scale(0.94);
    }
    .hkm-chat-launcher .hkm-ico {
      display: block;
      color: #ffffff;
      animation: hkmIcoIn 260ms cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    @keyframes hkmIcoIn { from { opacity: 0; transform: rotate(-30deg) scale(.6); } to { opacity: 1; transform: none; } }
    @media (prefers-reduced-motion: reduce) { .hkm-chat-launcher, .hkm-chat-launcher .hkm-ico { transition: none; animation: none; } }

    .hkm-chat-box {
      position: fixed;
      bottom: max(90px, calc(env(safe-area-inset-bottom, 24px) + 68px));
      right: max(20px, env(safe-area-inset-right, 20px));
      width: 360px;
      max-width: calc(100vw - 32px);
      height: 520px;
      max-height: calc(100vh - 120px);
      background: #ffffff;
      color: #1e293b;
      border-radius: 16px;
      border: 1px solid rgba(0, 0, 0, 0.08);
      box-shadow: 0 20px 40px -10px rgba(0, 0, 0, 0.25), 0 8px 16px rgba(0, 0, 0, 0.08);
      z-index: 30000;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      opacity: 0;
      pointer-events: none;
      transform: translateY(16px) scale(0.96);
      transition: opacity 250ms cubic-bezier(0.16, 1, 0.3, 1), transform 250ms cubic-bezier(0.16, 1, 0.3, 1);
    }

    @media (max-width: 640px) {
      .hkm-chat-box {
        top: var(--hkm-chat-vv-top, 0px) !important;
        bottom: auto !important;
        right: 0 !important;
        left: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        height: var(--hkm-chat-vv-height, 100dvh) !important;
        max-height: none !important;
        border-radius: 0 !important;
        border: none !important;
        transform: translateY(24px);
      }
      .hkm-chat-box .hkm-chat-header {
        padding-top: max(14px, env(safe-area-inset-top, 0px));
      }
      .hkm-chat-box .hkm-chat-footer {
        padding-bottom: max(10px, env(safe-area-inset-bottom, 0px));
      }
      /* Inputs under 16px make iOS Safari zoom the whole page on focus. */
      .hkm-chat-box .hkm-chat-input,
      .hkm-chat-box .hkm-prechat-input {
        font-size: 16px !important;
      }
      .hkm-chat-box .hkm-chip-btn {
        font-size: 13px;
        padding: 8px 14px;
      }
      /* While the open chat covers the screen, the launcher sits hidden behind it. */
      html.hkm-chat-mobile-open .hkm-chat-launcher {
        visibility: hidden;
      }
      html.hkm-chat-mobile-open,
      html.hkm-chat-mobile-open body {
        overflow: hidden !important;
        overscroll-behavior: none;
      }
    }
    /* Short visible area (typically the phone keyboard is open): give the conversation the room. */
    @media (max-width: 640px) and (max-height: 560px) {
      .hkm-chat-box .hkm-prechat-desc,
      .hkm-chat-box .hkm-chips-bar {
        display: none;
      }
      .hkm-chat-box .hkm-chat-header {
        padding-top: 8px;
        padding-bottom: 8px;
      }
      .hkm-chat-box .hkm-prechat-box {
        padding: 8px 10px;
      }
    }
    html.hkm-chat-keyboard-open .hkm-chat-box .hkm-prechat-desc,
    html.hkm-chat-keyboard-open .hkm-chat-box .hkm-chips-bar {
      display: none;
    }

    .dark .hkm-chat-box {
      background: #0f172a;
      color: #f8fafc;
      border: 1px solid rgba(255, 255, 255, 0.12);
      box-shadow: 0 20px 40px -10px rgba(0, 0, 0, 0.5), 0 8px 16px rgba(0, 0, 0, 0.3);
    }

    .hkm-chat-box.open {
      opacity: 1;
      pointer-events: auto;
      transform: translateY(0) scale(1);
    }

    .hkm-chat-header {
      padding: 14px 18px;
      background: linear-gradient(135deg, #d17d39 0%, #bd4f2a 100%) !important;
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-shrink: 0;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
    }
    .hkm-chat-header-brand {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .hkm-chat-header-logo {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: #ffffff;
      padding: 3px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      flex-shrink: 0;
      box-shadow: 0 1px 3px rgba(0,0,0,0.1);
    }
    .hkm-chat-header-logo img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    .hkm-chat-header-title {
      font-size: 14px;
      font-weight: 700;
      line-height: 1.2;
      color: #ffffff;
    }
    .hkm-chat-header-subtitle {
      font-size: 11px;
      color: rgba(255, 255, 255, 0.9);
      display: flex;
      align-items: center;
      gap: 5px;
    }
    .hkm-chat-status-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #34d399;
      display: inline-block;
      animation: hkmPulseDot 2s infinite ease-in-out;
    }
    @keyframes hkmPulseDot {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.5; transform: scale(0.85); }
    }
    .hkm-chat-header-actions {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .hkm-chat-refresh-btn,
    .hkm-chat-close-btn {
      background: transparent;
      border: none;
      color: #ffffff;
      cursor: pointer;
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      transition: background 150ms ease;
    }
    .hkm-chat-refresh-btn:hover,
    .hkm-chat-close-btn:hover {
      background: rgba(255, 255, 255, 0.18);
    }
    .hkm-chat-refresh-btn .material-symbols-outlined,
    .hkm-chat-close-btn .material-symbols-outlined {
      font-size: 19px;
      line-height: 1;
    }

    /* Pre-chat Form */
    .hkm-prechat-box {
      margin-bottom: 10px;
      padding: 10px 12px;
      background: linear-gradient(135deg, rgba(255, 247, 237, 0.95) 0%, rgba(254, 243, 199, 0.9) 100%);
      border: 1px solid rgba(209, 125, 57, 0.25);
      border-radius: 14px;
      text-align: left;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
    }
    .dark .hkm-prechat-box {
      background: rgba(30, 41, 59, 0.85);
      border-color: rgba(209, 125, 57, 0.35);
    }
    .hkm-prechat-header {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      font-weight: 700;
      color: #bd4f2a;
      margin-bottom: 3px;
    }
    .hkm-prechat-header .material-symbols-outlined {
      font-size: 15px;
    }
    .hkm-prechat-desc {
      font-size: 11px;
      color: #475569;
      line-height: 1.4;
      margin-bottom: 8px;
    }
    .dark .hkm-prechat-desc {
      color: #cbd5e1;
    }
    .hkm-prechat-fields {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    @media (min-width: 480px) {
      .hkm-prechat-fields {
        flex-direction: row;
      }
    }
    .hkm-prechat-input {
      flex: 1;
      background: #ffffff;
      border: 1px solid rgba(0, 0, 0, 0.12);
      border-radius: 10px;
      padding: 7px 10px;
      font-size: 12px;
      color: #1e293b;
      font-family: inherit;
      outline: none;
      transition: border-color 150ms ease, box-shadow 150ms ease;
    }
    .dark .hkm-prechat-input {
      background: #0f172a;
      border-color: rgba(255, 255, 255, 0.15);
      color: #f1f5f9;
    }
    .hkm-prechat-input:focus {
      border-color: #d17d39 !important;
    }
    .hkm-prechat-input.error {
      border-color: #ef4444 !important;
      box-shadow: 0 0 0 1px #ef4444 !important;
    }
    .hkm-prechat-error {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 11px;
      font-weight: 600;
      color: #dc2626;
      margin-top: 6px;
    }
    .hkm-prechat-error .material-symbols-outlined {
      font-size: 13px;
    }

    /* Verified Contact Status */
    .hkm-verified-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 2px 8px 2px;
      font-size: 11px;
      color: #64748b;
      user-select: none;
    }
    .dark .hkm-verified-bar {
      color: #94a3b8;
    }
    .hkm-verified-left {
      display: flex;
      align-items: center;
      gap: 6px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .hkm-verified-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #10b981;
      flex-shrink: 0;
    }
    .hkm-change-email-btn {
      background: transparent;
      border: none;
      color: #d17d39;
      font-size: 10px;
      font-weight: 600;
      text-decoration: underline;
      cursor: pointer;
      padding: 0 4px;
      flex-shrink: 0;
    }
    .hkm-change-email-btn:hover {
      color: #bd4f2a;
    }

    .hkm-chat-body {
      flex: 1;
      min-height: 0;
      padding: 16px;
      overflow-y: auto;
      overscroll-behavior: contain;
      -webkit-overflow-scrolling: touch;
      display: flex;
      flex-direction: column;
      gap: 12px;
      background: #f8fafc;
    }
    .dark .hkm-chat-body {
      background: #090d16;
    }

    .hkm-offline-banner {
      background: rgba(255, 247, 237, 0.95);
      border: 1px solid rgba(254, 215, 170, 0.7);
      border-radius: 12px;
      padding: 10px 12px;
      font-size: 11px;
      color: #bd4f2a;
      line-height: 1.45;
      display: flex;
      gap: 8px;
      align-items: flex-start;
      box-shadow: 0 1px 2px rgba(0,0,0,0.02);
    }
    .hkm-offline-banner .material-symbols-outlined {
      font-size: 16px;
      color: #d17d39;
      flex-shrink: 0;
      margin-top: 1px;
    }

    .hkm-msg-row {
      display: flex;
      gap: 8px;
      max-width: 85%;
    }
    .hkm-msg-row-user {
      margin-left: auto;
      justify-content: flex-end;
    }
    .hkm-msg-row-bot {
      margin-right: auto;
      justify-content: flex-start;
    }

    .hkm-msg-avatar {
      font-size: 18px;
      color: #d17d39;
      margin-top: 2px;
      flex-shrink: 0;
    }

    .hkm-msg-bubble {
      padding: 10px 14px;
      border-radius: 16px;
      font-size: 13.5px;
      line-height: 1.45;
      word-break: break-word;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
    }
    .hkm-msg-bubble-bot {
      background: #ffffff;
      color: #1e293b;
      border: 1px solid rgba(0, 0, 0, 0.08);
      border-top-left-radius: 2px;
    }
    .dark .hkm-msg-bubble-bot {
      background: #1e293b;
      color: #f1f5f9;
      border: 1px solid rgba(255, 255, 255, 0.08);
    }
    .hkm-msg-bubble-owner {
      background: rgba(254, 243, 199, 0.85);
      color: #1e293b;
      border: 1px solid rgba(251, 191, 36, 0.6);
      border-top-left-radius: 2px;
    }
    .hkm-msg-bubble-user {
      background: linear-gradient(135deg, #d17d39 0%, #bd4f2a 100%) !important;
      color: #ffffff !important;
      border-top-right-radius: 2px;
      box-shadow: 0 2px 8px rgba(209, 125, 57, 0.25);
    }

    .hkm-msg-time {
      font-size: 10px;
      color: #94a3b8;
      margin-top: 3px;
      padding: 0 4px;
      font-family: monospace;
    }
    .hkm-msg-row-user .hkm-msg-time {
      text-align: right;
    }

    .hkm-chat-link {
      color: #bd4f2a;
      text-decoration: underline;
      font-weight: 600;
    }
    .dark .hkm-chat-link {
      color: #fb923c;
    }

    .hkm-chips-bar {
      padding: 8px 12px 4px 12px;
      background: #f8fafc;
      display: flex;
      gap: 8px;
      overflow-x: auto;
      border-top: 1px solid rgba(0, 0, 0, 0.05);
      flex-shrink: 0;
      scrollbar-width: none;
    }
    .hkm-chips-bar::-webkit-scrollbar {
      display: none;
    }
    .dark .hkm-chips-bar {
      background: #0f172a;
      border-top: 1px solid rgba(255, 255, 255, 0.05);
    }

    .hkm-chip-btn {
      flex-shrink: 0;
      background: #ffffff;
      border: 1px solid rgba(209, 125, 57, 0.35);
      color: #bd4f2a;
      font-size: 11px;
      font-weight: 600;
      padding: 6px 12px;
      border-radius: 9999px;
      cursor: pointer;
      box-shadow: 0 1px 2px rgba(0,0,0,0.03);
      transition: all 150ms ease;
      white-space: nowrap;
    }
    .dark .hkm-chip-btn {
      background: #1e293b;
      color: #fb923c;
      border-color: rgba(251, 146, 60, 0.35);
    }
    .hkm-chip-btn:hover {
      background: #fff7ed;
      border-color: #bd4f2a;
      transform: scale(1.03);
    }
    .hkm-chip-btn:active {
      transform: scale(0.96);
    }

    .hkm-typing-indicator {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 14px;
      background: #ffffff;
      border-radius: 16px;
      border-top-left-radius: 2px;
      border: 1px solid rgba(0, 0, 0, 0.08);
      font-size: 12px;
      color: #64748b;
      box-shadow: 0 1px 2px rgba(0,0,0,0.02);
    }
    .dark .hkm-typing-indicator {
      background: #1e293b;
      color: #94a3b8;
    }
    .hkm-typing-dot {
      width: 5px;
      height: 5px;
      background: #d17d39;
      border-radius: 50%;
      animation: hkmBlink 1.4s infinite ease-in-out both;
    }
    .hkm-typing-dot:nth-child(2) { animation-delay: 0.2s; }
    .hkm-typing-dot:nth-child(3) { animation-delay: 0.4s; }
    @keyframes hkmBlink {
      0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
      40% { transform: scale(1); opacity: 1; }
    }

    .hkm-chat-footer {
      padding: 10px 12px;
      background: #ffffff;
      border-top: 1px solid rgba(0, 0, 0, 0.08);
      flex-shrink: 0;
      position: relative;
    }
    .dark .hkm-chat-footer {
      background: #0f172a;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
    }

    .hkm-chat-input-wrap {
      position: relative;
      width: 100%;
      display: flex;
      align-items: center;
    }
    .hkm-chat-input {
      width: 100%;
      background: #f8fafc;
      border: 1px solid rgba(0, 0, 0, 0.1);
      border-radius: 12px;
      padding: 11px 44px 11px 14px;
      font-size: 13.5px;
      font-family: inherit;
      color: #1e293b;
      outline: none;
      transition: border-color 150ms ease, box-shadow 150ms ease;
    }
    .dark .hkm-chat-input {
      background: #1e293b;
      border-color: rgba(255, 255, 255, 0.12);
      color: #f1f5f9;
    }
    .hkm-chat-input:focus,
    .hkm-chat-input:focus-visible {
      outline: none !important;
      outline-offset: 0 !important;
      box-shadow: none !important;
      border-color: #d17d39 !important;
    }

    .hkm-chat-send-btn:focus,
    .hkm-chat-send-btn:focus-visible,
    .hkm-chip-btn:focus,
    .hkm-chip-btn:focus-visible,
    .hkm-chat-launcher:focus,
    .hkm-chat-launcher:focus-visible,
    .hkm-chat-close-btn:focus,
    .hkm-chat-close-btn:focus-visible {
      outline: none !important;
      outline-offset: 0 !important;
      box-shadow: none !important;
    }

    .hkm-chat-send-btn {
      position: absolute;
      right: 6px;
      top: 50%;
      transform: translateY(-50%);
      background: transparent;
      border: none;
      color: #d17d39;
      cursor: pointer;
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 8px;
      transition: color 150ms ease, transform 150ms ease;
    }
    .hkm-chat-send-btn:hover {
      color: #bd4f2a;
      transform: translateY(-50%) scale(1.08);
    }
    .hkm-chat-send-btn:disabled {
      color: #94a3b8;
      cursor: not-allowed;
      transform: translateY(-50%);
      opacity: 0.5;
    }
    .hkm-chat-send-btn .material-symbols-outlined {
      font-size: 18px;
    }
  `;
  document.head.appendChild(styleEl);

  // Create DOM
  const root = document.createElement('div');
  root.id = 'hkm-chat-widget-root';
  root.innerHTML = `
    <button class="hkm-chat-launcher" id="hkm-chat-launcher" aria-label="${t.openChat}">
      <svg class="hkm-ico" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><circle cx="8" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="16" cy="12" r="1.1" fill="currentColor" stroke="none"/></svg>
    </button>

    <div class="hkm-chat-box" id="hkm-chat-box" role="dialog" aria-modal="false" aria-label="${t.title}">
      <div class="hkm-chat-header">
        <div class="hkm-chat-header-brand">
          <div class="hkm-chat-header-logo">
            <img src="/img/logo-hkm.png" alt="His Kingdom Ministry Logo" onerror="this.src='/logo-hkm.png'">
          </div>
          <div>
            <div class="hkm-chat-header-title">${t.title}</div>
            <div class="hkm-chat-header-subtitle">
              <span class="hkm-chat-status-dot"></span>
              <span>${t.statusOnline}</span>
            </div>
          </div>
        </div>
        <div class="hkm-chat-header-actions">
          <button class="hkm-chat-refresh-btn" id="hkm-chat-refresh-btn" aria-label="${t.newConversation}" title="${t.newConversation}">
            <span class="material-symbols-outlined">refresh</span>
          </button>
          <button class="hkm-chat-close-btn" id="hkm-chat-close-btn" aria-label="${t.closeChat}">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>
      </div>

      <div class="hkm-chat-body" id="hkm-chat-messages">
        ${isOutsideOpeningHours() ? `
          <div class="hkm-offline-banner">
            <span class="material-symbols-outlined">schedule</span>
            <div>
              <strong>${t.offlineTitle}</strong><br>
              ${t.offlineDesc}
            </div>
          </div>
        ` : ''}

        <div class="hkm-msg-row hkm-msg-row-bot">
          <span class="material-symbols-outlined hkm-msg-avatar">support_agent</span>
          <div>
            <div class="hkm-msg-bubble hkm-msg-bubble-bot">
              ${formatMarkdown(t.greeting)}
            </div>
            <div class="hkm-msg-time">${new Date().toLocaleTimeString('no-NO', { hour: '2-digit', minute: '2-digit' })}</div>
          </div>
        </div>
      </div>

      <div class="hkm-chips-bar" id="hkm-chips-bar">
        ${t.quick.map(q => `<button type="button" class="hkm-chip-btn" data-text="${q.text}" data-action="${q.actionRequired ? 'true' : 'false'}">${q.label}</button>`).join('')}
      </div>

      <div class="hkm-chat-footer">
        <div id="hkm-prechat-container"></div>
        <form id="hkm-chat-form" class="hkm-chat-input-wrap">
          <input type="text" class="hkm-chat-input" id="hkm-chat-input" placeholder="${t.placeholder}" autocomplete="off">
          <button type="submit" class="hkm-chat-send-btn" id="hkm-chat-send-btn" aria-label="${t.send}">
            <span class="material-symbols-outlined">send</span>
          </button>
        </form>
      </div>
    </div>
  `;
  document.body.appendChild(root);

  // Elements
  const launcher = document.getElementById('hkm-chat-launcher');
  const box = document.getElementById('hkm-chat-box');
  const closeBtn = document.getElementById('hkm-chat-close-btn');
  const refreshBtn = document.getElementById('hkm-chat-refresh-btn');
  const messagesContainer = document.getElementById('hkm-chat-messages');
  const chatForm = document.getElementById('hkm-chat-form');
  const inputEl = document.getElementById('hkm-chat-input');
  const sendBtn = document.getElementById('hkm-chat-send-btn');
  const chipsBar = document.getElementById('hkm-chips-bar');

  // Storage can be disabled by the browser; chat still works in memory for this visit.
  const volatileChatState = new Map();
  const chatStorage = {
    getItem(key) { try { return sessionStorage.getItem(key) || volatileChatState.get(key) || null; } catch (_) { return volatileChatState.get(key) || null; } },
    setItem(key, value) { volatileChatState.set(key, value); try { sessionStorage.setItem(key, value); } catch (_) {} },
    removeItem(key) { volatileChatState.delete(key); try { sessionStorage.removeItem(key); } catch (_) {} }
  };

  // State
  let isOpen = false;
  let isSending = false;
  let pollInterval = null;
  const renderedMessageIds = new Set();

  let conversationId = null;
  let anonVisitorId = null;
  let userEmail = '';
  let userName = '';
  let chatInitialized = false;
  function initializeChatSession() {
    if (chatInitialized) return;
    chatInitialized = true;
    conversationId = chatStorage.getItem('hkm_wix_conv_id') || null;
    anonVisitorId = chatStorage.getItem('hkm_chat_anon_id') || generateUUID();
    chatStorage.setItem('hkm_chat_anon_id', anonVisitorId);
    userEmail = chatStorage.getItem('hkm_chat_user_email') || '';
    userName = chatStorage.getItem('hkm_chat_user_name') || '';
    // Discard the old persistent chat identifiers/contact details; new conversations use this tab only.
    ['hkm_chat_anon_id', 'hkm_chat_user_email', 'hkm_chat_user_name', 'hkm_chat_is_contact_conv'].forEach(key => { try { localStorage.removeItem(key); } catch (_) {} });
    if (chatStorage.getItem('hkm_chat_is_contact_conv') !== 'true' && !userEmail) {
      chatStorage.removeItem('hkm_wix_conv_id');
      conversationId = null;
    }
    renderPrechatUI();
  }

  function renderPrechatUI() {
    const container = document.getElementById('hkm-prechat-container');
    if (!container) return;

    if (!userEmail) {
      container.innerHTML = `
        <div class="hkm-prechat-box" id="hkm-prechat-box">
          <div class="hkm-prechat-header">
            <span class="material-symbols-outlined">mail</span>
            <span>${t.emailHeading}</span>
          </div>
          <div class="hkm-prechat-desc">
            ${t.emailDescription}
          </div>
          <div class="hkm-prechat-fields">
            <input type="text" id="hkm-name-input" class="hkm-prechat-input" placeholder="${t.namePlaceholder}" value="${userName || ''}">
            <input type="email" id="hkm-email-input" class="hkm-prechat-input" placeholder="${t.emailPlaceholder}">
          </div>
          <div id="hkm-email-error" class="hkm-prechat-error" style="display: none;"></div>
        </div>
      `;
      const emailIn = document.getElementById('hkm-email-input');
      if (emailIn) {
        emailIn.addEventListener('input', () => {
          emailIn.classList.remove('error');
          const err = document.getElementById('hkm-email-error');
          if (err) err.style.display = 'none';
        });
        emailIn.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            if (inputEl.value.trim()) {
              handleSendMessage();
            } else {
              inputEl.focus();
            }
          }
        });
      }
    } else {
      container.innerHTML = `
        <div class="hkm-verified-bar">
          <div class="hkm-verified-left">
            <span class="hkm-verified-dot"></span>
            <span>${t.replyTo} <strong>${userEmail}</strong></span>
          </div>
          <button type="button" id="hkm-change-email-btn" class="hkm-change-email-btn">${t.changeEmail}</button>
        </div>
      `;

      const changeBtn = document.getElementById('hkm-change-email-btn');
      if (changeBtn) {
        changeBtn.addEventListener('click', () => {
          userEmail = '';
          chatStorage.removeItem('hkm_chat_user_email');
          chatStorage.removeItem('hkm_chat_is_contact_conv');
          renderPrechatUI();
          const emailIn = document.getElementById('hkm-email-input');
          if (emailIn) emailIn.focus();
        });
      }
    }
  }

  renderPrechatUI();

  // On phones the open chat fills the screen. Keep it sized to the part of the screen
  // the keyboard leaves visible, and stop the page behind it from scrolling.
  const mobileQuery = window.matchMedia('(max-width: 640px)');
  const touchQuery = window.matchMedia('(pointer: coarse)');
  const htmlEl = document.documentElement;
  let lockedScrollY = 0;
  let viewportFrame = 0;

  function syncChatToVisualViewport() {
    viewportFrame = 0;
    const vv = window.visualViewport;
    if (!isOpen || !mobileQuery.matches || !vv) {
      box.style.removeProperty('--hkm-chat-vv-height');
      box.style.removeProperty('--hkm-chat-vv-top');
      htmlEl.classList.remove('hkm-chat-keyboard-open');
      return;
    }
    box.style.setProperty('--hkm-chat-vv-height', `${Math.round(vv.height)}px`);
    box.style.setProperty('--hkm-chat-vv-top', `${Math.round(vv.offsetTop)}px`);
    const keyboardOpen = window.innerHeight - vv.height > 120;
    const wasOpen = htmlEl.classList.contains('hkm-chat-keyboard-open');
    htmlEl.classList.toggle('hkm-chat-keyboard-open', keyboardOpen);
    if (keyboardOpen && !wasOpen) {
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
  }

  function scheduleViewportSync() {
    if (!viewportFrame) viewportFrame = requestAnimationFrame(syncChatToVisualViewport);
  }

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', scheduleViewportSync);
    window.visualViewport.addEventListener('scroll', scheduleViewportSync);
  }

  function lockPageScroll() {
    if (htmlEl.classList.contains('hkm-chat-mobile-open')) return;
    lockedScrollY = window.scrollY || 0;
    htmlEl.classList.add('hkm-chat-mobile-open');
    // iOS Safari ignores overflow:hidden on body, so pin the body in place as well.
    Object.assign(document.body.style, {
      position: 'fixed',
      top: `-${lockedScrollY}px`,
      left: '0',
      right: '0',
      width: '100%'
    });
  }

  function unlockPageScroll() {
    if (!htmlEl.classList.contains('hkm-chat-mobile-open')) return;
    htmlEl.classList.remove('hkm-chat-mobile-open');
    ['position', 'top', 'left', 'right', 'width'].forEach(prop => document.body.style.removeProperty(prop));
    window.scrollTo(0, lockedScrollY);
  }

  function applyMobileLayout() {
    if (isOpen && mobileQuery.matches) lockPageScroll();
    else unlockPageScroll();
    syncChatToVisualViewport();
  }

  if (mobileQuery.addEventListener) mobileQuery.addEventListener('change', applyMobileLayout);

  function toggleChat(open) {
    isOpen = typeof open === 'boolean' ? open : !isOpen;
    if (isOpen) {
      initializeChatSession();
      box.classList.add('open');
      applyMobileLayout();
      launcher.innerHTML = '<svg class="hkm-ico" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
      // On touch screens, opening the keyboard straight away hides most of the chat.
      // Let the visitor read first and tap the field when they are ready.
      if (!touchQuery.matches) setTimeout(() => inputEl.focus(), 150);
      startPolling();
    } else {
      box.classList.remove('open');
      if (box.contains(document.activeElement)) document.activeElement.blur();
      applyMobileLayout();
      launcher.innerHTML = '<svg class="hkm-ico" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><circle cx="8" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="16" cy="12" r="1.1" fill="currentColor" stroke="none"/></svg>';
      stopPolling();
    }
  }

  launcher.addEventListener('click', () => toggleChat());
  closeBtn.addEventListener('click', () => toggleChat(false));

  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      chatStorage.removeItem('hkm_wix_conv_id');
      chatStorage.removeItem('hkm_chat_is_contact_conv');
      conversationId = null;
      renderedMessageIds.clear();
      messagesContainer.innerHTML = `
        <div class="hkm-msg-row hkm-msg-row-bot">
          <span class="material-symbols-outlined hkm-msg-avatar">support_agent</span>
          <div>
            <div class="hkm-msg-bubble hkm-msg-bubble-bot">
              ${formatMarkdown(t.greeting)}
            </div>
            <div class="hkm-msg-time">${new Date().toLocaleTimeString('no-NO', { hour: '2-digit', minute: '2-digit' })}</div>
          </div>
        </div>
      `;
    });
  }

  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    handleSendMessage();
  });

  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  });

  function appendMessage(text, isUser, senderLabel) {
    const msgEl = document.createElement('div');
    msgEl.className = `hkm-msg-row ${isUser ? 'user' : 'bot'}`;
    
    const timeStr = new Date().toLocaleTimeString('no-NO', { hour: '2-digit', minute: '2-digit' });
    const isOwner = !!senderLabel;

    msgEl.innerHTML = `
      ${!isUser ? `
        <div class="hkm-avatar ${isOwner ? 'hkm-avatar-owner' : ''}">
          <span class="material-symbols-outlined">${isOwner ? 'person' : 'support_agent'}</span>
        </div>
      ` : ''}
      <div class="hkm-msg-content">
        ${isOwner ? `<div class="hkm-owner-tag">👤 ${senderLabel}</div>` : ''}
        <div class="hkm-msg-bubble ${isUser ? 'hkm-msg-bubble-user' : (isOwner ? 'hkm-msg-bubble-owner' : 'hkm-msg-bubble-bot')}">
          ${formatMarkdown(text)}
        </div>
        <div class="hkm-msg-time">${timeStr}</div>
      </div>
    `;

    messagesContainer.appendChild(msgEl);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  function showTypingIndicator() {
    removeTypingIndicator();
    const ind = document.createElement('div');
    ind.id = 'hkm-active-typing';
    ind.className = 'hkm-msg-row bot';
    ind.innerHTML = `
      <div class="hkm-avatar">
        <span class="material-symbols-outlined">support_agent</span>
      </div>
      <div class="hkm-msg-content">
        <div class="hkm-typing-indicator">
          <span class="hkm-typing-text">${t.typing}</span>
          <div class="hkm-typing-dot"></div>
          <div class="hkm-typing-dot"></div>
          <div class="hkm-typing-dot"></div>
        </div>
      </div>
    `;
    messagesContainer.appendChild(ind);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  function removeTypingIndicator() {
    const el = document.getElementById('hkm-active-typing');
    if (el) el.remove();
  }

  // Quick reply chips click
  chipsBar.addEventListener('click', (e) => {
    const chip = e.target.closest('.hkm-chip-btn');
    if (chip && chip.dataset.text) {
      const isActionRequired = chip.dataset.action === 'true';
      handleSendMessage(chip.dataset.text, { skipWixPush: !isActionRequired, isQuickReply: true });
    }
  });

  async function ensureConversation(explicitEmail = null, explicitName = null) {
    const emailToUse = explicitEmail || userEmail;
    const nameToUse = explicitName || userName || (emailToUse ? emailToUse.split('@')[0] : null);

    const hasContactConv = chatStorage.getItem('hkm_chat_is_contact_conv') === 'true';
    if (conversationId && hasContactConv && !explicitEmail) {
      return conversationId;
    }

    try {
      const payload = {};
      if (emailToUse) {
        payload.email = emailToUse;
        if (nameToUse) payload.name = nameToUse;
      } else {
        payload.anonymousVisitorId = anonVisitorId;
      }

      const res = await fetch('/api/get-or-create-conversation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const data = await res.json();
        const convId = data.conversation?._id || data.conversation?.id;
        if (convId) {
          conversationId = convId;
          chatStorage.setItem('hkm_wix_conv_id', convId);
          if (emailToUse) {
            chatStorage.setItem('hkm_chat_is_contact_conv', 'true');
          }
          return convId;
        }
      }
    } catch (e) {
      console.warn('[HKM Chat] Conversation error:', e);
    }
    return null;
  }

  async function handleSendMessage(customText, options = {}) {
    initializeChatSession();
    const text = (typeof customText === 'string' ? customText : inputEl.value).trim();
    if (!text || isSending) return;

    const skipWixPush = options.skipWixPush === true;
    const isQuickReply = options.isQuickReply === true;

    // Check pre-chat email requirement when message is pushed to Wix
    let senderEmail = userEmail;
    let senderName = userName;

    if (!skipWixPush && !senderEmail) {
      const emailEl = document.getElementById('hkm-email-input');
      const nameEl = document.getElementById('hkm-name-input');
      const errorEl = document.getElementById('hkm-email-error');

      const inputMail = emailEl ? emailEl.value.trim().toLowerCase() : '';
      if (!inputMail || !inputMail.includes('@') || !inputMail.includes('.')) {
        if (errorEl) {
          errorEl.innerHTML = `<span class="material-symbols-outlined">error</span><span>${t.emailRequired}</span>`;
          errorEl.style.display = 'flex';
        }
        if (emailEl) {
          emailEl.classList.add('error');
          emailEl.focus();
        }
        return;
      }

      senderEmail = inputMail;
      senderName = (nameEl ? nameEl.value.trim() : '') || senderEmail.split('@')[0];
      chatStorage.setItem('hkm_chat_user_email', senderEmail);
      if (senderName) chatStorage.setItem('hkm_chat_user_name', senderName);
      userEmail = senderEmail;
      userName = senderName;
      renderPrechatUI();
    }

    // 1. Render user message immediately
    appendMessage(text, true);
    inputEl.value = '';
    isSending = true;
    sendBtn.disabled = true;

    try {
      // 2. Forward to Wix Inbox
      if (!skipWixPush) {
        const activeConvId = await ensureConversation(senderEmail, senderName);
        if (activeConvId) {
          fetch('/api/send-message', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              conversationId: activeConvId,
              senderName: senderName || 'Besøkende',
              message: {
                direction: 'PARTICIPANT_TO_BUSINESS',
                visibility: 'BUSINESS_AND_PARTICIPANT',
                content: {
                  basic: {
                    items: [
                      {
                        text: senderEmail
                          ? `${text}\n\n[Svar til kunden på e-post: ${senderEmail}]`
                          : text
                      }
                    ]
                  }
                }
              }
            })
          }).catch(err => console.warn('[HKM Chat] Wix dispatch warning:', err));
        }
      }

      // 3. ONLY provide auto-answer if user clicked a quick-reply FAQ chip!
      // Free-text messages typed by visitors go directly to Thomas without ANY automated bot reply.
      if (isQuickReply) {
        showTypingIndicator();
        setTimeout(() => {
          removeTypingIndicator();
          const aiReply = generateHkmAiResponse(text, lang);
          appendMessage(aiReply, false);
        }, 500);
      }

    } catch (err) {
      console.error('[HKM Chat] Send error:', err);
      removeTypingIndicator();
      appendMessage(t.error, false);
    } finally {
      isSending = false;
      sendBtn.disabled = false;
    }
  }

  // Poll for replies from owner in Wix Inbox
  async function pollOwnerReplies() {
    if (!conversationId || !isOpen) return;
    try {
      const res = await fetch('/api/list-messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId })
      });
      if (!res.ok) return;
      const data = await res.json();
      const messages = data.messages || [];

      messages.forEach(msg => {
        if (msg.direction === 'BUSINESS_TO_PARTICIPANT' && !renderedMessageIds.has(msg._id)) {
          renderedMessageIds.add(msg._id);
          const replyText = msg.content?.basic?.items?.map(i => i.text).join('\n') || msg.content?.minimal?.text;
          if (replyText) {
            const isBotArtifact = 
              replyText.includes('Her er produkter jeg fant') ||
              replyText.includes('Vi ønsker å spre Guds ord') ||
              replyText.includes('Hva kan jeg hjelpe deg med?') ||
              replyText.startsWith('### 🛡️');

            if (!isBotArtifact) {
              appendMessage(replyText, false, 'Thomas (His Kingdom Ministry)');
            }
          }
        }
      });
    } catch (e) {
      // Non-blocking
    }
  }

  function startPolling() {
    if (pollInterval) clearInterval(pollInterval);
    pollInterval = setInterval(pollOwnerReplies, 5000);
  }

  function stopPolling() {
    if (pollInterval) {
      clearInterval(pollInterval);
      pollInterval = null;
    }
  }
}
