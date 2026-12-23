import { initAmbientAudio } from './src/ambientAudio.js';
/**
 * CAN TRENCADIS — Legal Documents Controller
 * Multi-language (CA, ES, EN), tab navigation & URL deep linking
 */


import { getMadridDateIso, isHolidayDate } from './src/config/restaurant.js';
import { initFooterBrand } from './src/footerBrand.js';
import { initCookieConsent } from './src/consentManager.js';
import { initLayoutHydrator } from './src/layoutHydrator.js';

  const FLAG_SVGS = {
    ca: '<svg class="lang-flag" viewBox="0 0 16 12" width="18" height="13" aria-hidden="true"><rect width="16" height="12" rx="2" fill="#f4d03f"/><rect y="1.7" width="16" height="1.7" fill="#c0392b"/><rect y="5.1" width="16" height="1.7" fill="#c0392b"/><rect y="8.5" width="16" height="1.7" fill="#c0392b"/></svg>',
    es: '<svg class="lang-flag" viewBox="0 0 16 12" width="18" height="13" aria-hidden="true"><rect width="16" height="12" rx="2" fill="#aa151b"/><rect y="3" width="16" height="6" fill="#f1bf00"/></svg>',
    en: '<svg class="lang-flag" viewBox="0 0 16 12" width="18" height="13" aria-hidden="true"><rect width="16" height="12" rx="2" fill="#012169"/><path d="M0 0 L16 12 M16 0 L0 12" stroke="#fff" stroke-width="2.5"/><path d="M0 0 L16 12 M16 0 L0 12" stroke="#C8102E" stroke-width="1.2"/><path d="M8 0 V12 M0 6 H16" stroke="#fff" stroke-width="4"/><path d="M8 0 V12 M0 6 H16" stroke="#C8102E" stroke-width="2"/></svg>'
  };

  const LEGAL_CONTENT = {
    ca: {
      metaTitle: 'Informació Legal, Can Trencadis, Barcelona',
      metaDesc: 'Avís legal, política de privacitat i cookies del restaurant Can Trencadis a la Rambla del Poblenou, 88, Barcelona.',
      kicker: 'Marc Normatiu i Transparència',
      pageTitle: 'Informació Legal',
      backToHome: 'Tornar al restaurant',
      splashSubtitle: 'Rambla del Poblenou, 88 · Cuina de mercat',
      languageLabel: 'Idioma',
      navOpenMenu: 'Obrir menú',
      navCloseMenu: 'Tancar menú',
      navHome: 'Inici',
      navMenu: 'La Carta',
      navHistory: 'Història',
      navVisit: 'Visita i Reserves',
      navContact: 'Contacte',
      navLocationLabel: 'Adreça a Barcelona',
      navDirections: 'Obrir a Google Maps',
      navDrawerNote: 'Sala i terrassa a la Rambla del Poblenou',
      footerLegal: 'Avís Legal',
      footerPrivacy: 'Privacitat',
      footerCookies: 'Cookies',
      footerBooking: 'Condicions de Reserva',
      footerAccess: 'Accessibilitat',
      creditPrefix: 'Disseny i desenvolupament:',
      footerAddress: 'Rambla del Poblenou, 88, Sant Martí, 08005 Barcelona',
      footerRights: 'Can Trencadis. Rambla del Poblenou, 88. Barcelona.',
      vatNote: 'Preus amb IVA inclòs · Reserves directes sense intermediaris',
      footerClaim: 'Cuina mediterrània de mercat a la Rambla del Poblenou, 88. Arrossos a la brasa, peix de llotja i celler català.',
      googleRatingBadge: '4,9 / 5 · 550+ ressenyes a Google',
      colJourney: 'Navegació',
      colLocation: 'Ubicació i Contacte',
      colHours: 'Horaris',
      reservations: 'Reserves',
      theBar: 'El bar',
      theCellar: 'La bodega',
      hoursTueSun: 'Dimarts – Diumenge',
      hoursLunch: 'Dinar: 13:00 – 16:00',
      hoursDinner: 'Sopar: 20:00 – 23:30',
      hoursClosed: 'Dilluns: Tancat per descans',
      shareBtn: 'Compartir',
      shareAria: 'Compartir Can Trencadis',
      shareSuccess: 'Enllaç copiat al portapapers',
      statusOpen: 'Obert ara',
      statusClosed: 'Tancat ara',
      docs: {
        legal: {
          navLabel: 'Avís Legal',
          title: 'Avís Legal i Condicions d’Ús',
          updated: 'Actualització: Novembre 2026',
          sections: [
            {
              heading: '1. Dades identificatives del titular',
              paragraphs: [
                'En compliment del deure d’informació establert a la Llei 34/2002, d’11 de juliol, de Serveis de la Societat de la Informació i de Comerç Electrònic (LSSI-CE), s’informa que el present lloc web correspon a l’establiment CAN TRENCADIS.',
                'Raó social, NIF/CIF i dades registrals: PENDIENTE DE DATOS DEL TITULAR (pendent de confirmació expressa de la propietat). Establiment físic: Rambla del Poblenou, 88, districte de Sant Martí, 08005 Barcelona, Espanya. Fulls oficials de reclamació disponibles a l’establiment i atenció directa a hola@cantrencadis.com.',
              ],
            },
            {
              heading: '2. Objecte i condicions d’ús',
              paragraphs: [
                'Aquest portal té caràcter informatiu i facilita la consulta de la carta de cuina i celler, la ubicació de l’establiment i la tramitació de sol·licituds directes de reserva de taula en sala o terrassa.',
                'L’usuari es compromet a fer un ús adequat dels continguts i dels formularis habilitats, abstenint-se d’introduir dades falses o realitzar accions que puguin alterar el funcionament normal del servei.',
              ],
            },
            {
              heading: '3. Propietat intel·lectual i industrial',
              paragraphs: [
                'Tots els textos, fotografies gastronòmiques, composicions gràfiques, logotips i el disseny editorial de CAN TRENCADIS són titularitat del restaurant o s’empren amb la llicència corresponent. En queda prohibida la reproducció total o parcial sense autorització expressa.',
              ],
            },
            {
              heading: '4. Preus, servei i legislació aplicable',
              paragraphs: [
                'Tots els imports indicats a la carta inclouen l’IVA vigent a Espanya i poden variar segons disponibilitat de mercat i temporada. Les reserves es gaudeixen exclusivament en sala o terrassa al nostre restaurant. Aquest avís es regeix per la legislació espanyola i pels jutjats i tribunals de Barcelona.',
              ],
            },
          ],
        },
        privacy: {
          navLabel: 'Privacitat',
          title: 'Política de Privacitat',
          updated: 'RGPD (UE) 2016/679 i LOPDGDD 3/2018',
          sections: [
            {
              heading: '1. Responsable del tractament',
              paragraphs: [
                'El responsable del tractament de les dades personals recollides a través dels formularis de sol·licitud d’aquest lloc web és Restaurant CAN TRENCADIS (titular fiscal i NIF: PENDIENTE DE DATOS DEL TITULAR), situat a Rambla del Poblenou, 88, Sant Martí, 08005 Barcelona, Espanya · Correu de privacitat: privacidad@cantrencadis.com.',
              ],
            },
            {
              heading: '2. Finalitat, encarregat del tractament i legitimació',
              paragraphs: [
                'Les dades facilitades per l’usuari (nom, telèfon, correu electrònic, data, torn i notes d’al·lèrgies o preferències) es tracten exclusivament amb la finalitat de tramitar, confirmar o respondre sol·licituds de reserva de taula, consultes generals o peticions de grup.',
                'Els formularis envien la sol·licitud a la bústia del restaurant mitjançant el proveïdor tècnic Formbase (formbase.dev), que actua com a encarregat del tractament. La base jurídica és l’aplicació de mesures precontractuals (art. 6.1.b RGPD) i el consentiment exprés en marcar les caselles d’acceptació o la casella opcional de novetats (art. 6.1.a RGPD), revocable en qualsevol moment.',
              ],
            },
            {
              heading: '3. Conservació i cessió de dades',
              paragraphs: [
                'Les dades es conservaran durant el temps estrictament necessari per gestionar el servei sol·licitat, respondre la consulta o mantenir la subscripció voluntària fins a la seva baixa, així com per complir les obligacions legals aplicables. No es venen ni se cedeixen dades a tercers amb finalitats publicitàries.',
              ],
            },
            {
              heading: '4. Drets de les persones usuàries',
              paragraphs: [
                'Podeu exercir els vostres drets d’accés, rectificació, supressió, limitació, portabilitat i oposició escrivint a privacidad@cantrencadis.com o mitjançant petició escrita presencialment a Rambla del Poblenou, 88, 08005 Barcelona. També teniu dret a reclamar davant l’Agència Espanyola de Protecció de Dades (aepd.es).',
              ],
            },
          ],
        },
        cookies: {
          navLabel: 'Cookies',
          title: 'Política de Cookies',
          updated: 'Directiva ePrivacy i LSSI-CE',
          sections: [
            {
              heading: '1. Què són les galetes (cookies)?',
              paragraphs: [
                'Les galetes són petits fitxers que es descarreguen al vostre navegador en accedir a determinades pàgines web per permetre el funcionament bàsic de la interfície i recordar preferències estrictament tècniques de visualització.',
              ],
            },
            {
              heading: '2. Categories i control consentit',
              paragraphs: [
                'CAN TRENCADIS utilitza emmagatzematge tècnic necessari (idioma, safata de selecció per a taula i preferència de privacitat). La mesura anònima mitjançant Plausible Analytics només s’activa si accepteu explícitament les galetes analítiques al bàner de configuració.',
                'No s’utilitzen galetes publicitàries, ni píxels de perfilat de tercers, ni eines d’analítica invasiva que rastregin la vostra navegació fora d’aquest domini.',
              ],
            },
            {
              heading: '3. Gestió i revocació en qualsevol moment',
              paragraphs: [
                'Podeu configurar o revocar el consentiment des de la icona de preferències de galetes al peu de pàgina o des del panell d’ajustaments de Chrome, Safari, Firefox o Edge.',
              ],
            },
          ],
        },
        booking: {
          navLabel: 'Condicions de Reserva',
          title: 'Condicions de Reserva i Al·lèrgens',
          updated: 'Actualització: Desembre 2026',
          sections: [
            {
              heading: '1. Cortesia de 15 minuts i confirmació',
              paragraphs: [
                'Les sol·licituds de taula es confirmen sense intermediaris. Mantenim la reserva fins a 15 minuts passats l’hora indicada; passat aquest termini sense avís al 93 450 89 70, la taula queda alliberada.',
              ],
            },
            {
              heading: '2. Avís d’al·lèrgens (Reglament UE 1169/2011)',
              paragraphs: [
                'Tots els plats principals mostren els 14 al·lèrgens obligatoris a la carta. La cuina comparteix espais de brasa i fregidora; en cas d’al·lèrgia greu o celiaquia, aviseu sempre el personal de sala abans de demanar.',
              ],
            },
          ],
        },
        accessibility: {
          navLabel: 'Accessibilitat',
          title: 'Declaració d’Accessibilitat',
          updated: 'WCAG 2.1 Nivell AA',
          sections: [
            {
              heading: '1. Compromís i mesures tècniques',
              paragraphs: [
                'El lloc web implementa navegació completa per teclat, enllaç «Salta al contingut», contrast mínim AA, suport per a prefers-reduced-motion i equivalents textuals en totes les imatges i gràfics.',
                'Incidències o suggeriments: privacidad@cantrencadis.com, 93 450 89 70.',
              ],
            },
          ],
        },
      },
    },
    es: {
      metaTitle: 'Información Legal, Can Trencadis, Barcelona',
      metaDesc: 'Aviso legal, política de privacidad y cookies del restaurante Can Trencadis en Rambla del Poblenou, 88, Barcelona.',
      kicker: 'Marco Normativo y Transparencia',
      pageTitle: 'Información Legal',
      backToHome: 'Volver al restaurante',
      splashSubtitle: 'Rambla del Poblenou, 88 · Cocina de mercado',
      languageLabel: 'Idioma',
      navOpenMenu: 'Abrir menú',
      navCloseMenu: 'Cerrar menú',
      navHome: 'Inicio',
      navMenu: 'La Carta',
      navHistory: 'Historia',
      navVisit: 'Visita y Reservas',
      navContact: 'Contacto',
      navLocationLabel: 'Dirección en Barcelona',
      navDirections: 'Abrir en Google Maps',
      navDrawerNote: 'Sala y terraza en la Rambla del Poblenou',
      footerLegal: 'Aviso Legal',
      footerPrivacy: 'Privacidad',
      footerCookies: 'Cookies',
      footerBooking: 'Condiciones de Reserva',
      footerAccess: 'Accesibilidad',
      creditPrefix: 'Diseño y desarrollo:',
      footerAddress: 'Rambla del Poblenou, 88, Sant Martí, 08005 Barcelona',
      footerRights: 'Can Trencadis. Rambla del Poblenou, 88. Barcelona.',
      vatNote: 'Precios con IVA incluido · Reservas directas sin intermediarios',
      footerClaim: 'Cocina mediterránea de mercado en Rambla del Poblenou, 88. Arroces a la brasa, pescado de lonja y bodega catalana.',
      googleRatingBadge: '4,9 / 5 · 550+ reseñas en Google',
      colJourney: 'Navegación',
      colLocation: 'Ubicación y Contacto',
      colHours: 'Horarios',
      reservations: 'Reservas',
      theBar: 'El bar',
      theCellar: 'La bodega',
      hoursTueSun: 'Martes – Domingo',
      hoursLunch: 'Almuerzo: 13:00 – 16:00',
      hoursDinner: 'Cena: 20:00 – 23:30',
      hoursClosed: 'Lunes: Cerrado por descanso',
      shareBtn: 'Compartir',
      shareAria: 'Compartir Can Trencadis',
      shareSuccess: 'Enlace copiado al portapapeles',
      statusOpen: 'Abierto ahora',
      statusClosed: 'Cerrado ahora',
      docs: {
        legal: {
          navLabel: 'Aviso Legal',
          title: 'Aviso Legal y Condiciones de Uso',
          updated: 'Actualización: Noviembre 2026',
          sections: [
            {
              heading: '1. Datos identificativos del titular',
              paragraphs: [
                'En cumplimiento del deber de información previsto en la Ley 34/2002, de 11 de julio, de Servicios de la Sociedad de la Información y de Comercio Electrónico (LSSI-CE), se informa que este sitio web corresponde al restaurante CAN TRENCADIS.',
                'Razón social, NIF/CIF y datos registrales: PENDIENTE DE DATOS DEL TITULAR (pendiente de confirmación expresa de la propiedad). Establecimiento físico: Rambla del Poblenou, 88, distrito de Sant Martí, 08005 Barcelona, España. Hojas oficiales de reclamación disponibles en el establecimiento y atención directa en hola@cantrencadis.com.',
              ],
            },
            {
              heading: '2. Objeto y condiciones de uso',
              paragraphs: [
                'Este portal tiene carácter informativo y facilita la consulta de la carta de cocina y bodega, la localización del restaurante y la tramitación de solicitudes directas de reserva de mesa.',
                'El usuario se compromete a realizar un uso lícito y diligente de los contenidos y formularios, evitando aportar datos falsos o alterar el normal funcionamiento de la plataforma.',
              ],
            },
            {
              heading: '3. Propiedad intelectual e industrial',
              paragraphs: [
                'Todos los textos, imágenes gastronómicas, logotipos, grafismos y el diseño editorial de CAN TRENCADIS son titularidad del restaurante o se usan con autorización. Queda prohibida su reproducción o distribución sin permiso expreso por escrito.',
              ],
            },
            {
              heading: '4. Precios, servicio y fuero',
              paragraphs: [
                'Todos los precios indicados en carta llevan incluido el IVA vigente. Las reservas son exclusivamente para disfrutar en sala o terraza en nuestro restaurante. Cualquier controversia se someterá a la legislación española y a los tribunales de Barcelona.',
              ],
            },
          ],
        },
        privacy: {
          navLabel: 'Privacidad',
          title: 'Política de Privacidad',
          updated: 'RGPD (UE) 2016/679 y LOPDGDD 3/2018',
          sections: [
            {
              heading: '1. Responsable del tratamiento',
              paragraphs: [
                'El responsable del tratamiento de los datos recabados en los formularios de contacto, grupos y reservas de este sitio web es Restaurante CAN TRENCADIS (titular fiscal y NIF: PENDIENTE DE DATOS DEL TITULAR), con domicilio en Rambla del Poblenou, 88, Sant Martí, 08005 Barcelona, España · Correo de privacidad: privacidad@cantrencadis.com.',
              ],
            },
            {
              heading: '2. Finalidad, encargado del tratamiento y legitimación',
              paragraphs: [
                'Los datos personales suministrados (nombre, teléfono, correo electrónico, fecha, turno y notas de alergias o preferencia) se emplean únicamente para gestionar, responder o tramitar solicitudes de reserva de mesa, consultas generales o eventos de grupo.',
                'Los formularios remiten la solicitud al buzón del restaurante mediante el proveedor técnico Formbase (formbase.dev), que actúa como encargado del tratamiento. La base legal es la ejecución de medidas precontractuales (art. 6.1.b RGPD) y el consentimiento expreso al marcar la aceptación de privacidad o la casilla opcional de novedades (art. 6.1.a RGPD), revocable en cualquier momento.',
              ],
            },
            {
              heading: '3. Conservación y cesiones',
              paragraphs: [
                'Los datos se conservarán durante el tiempo indispensable para coordinar la solicitud o mantener la suscripción voluntaria hasta tu baja, y atender las responsabilidades legales aplicables. No se venden ni ceden datos a terceros con fines publicitarios.',
              ],
            },
            {
              heading: '4. Ejercicio de derechos',
              paragraphs: [
                'Puede ejercer sus derechos de acceso, rectificación, supresión, limitación, portabilidad y oposición escribiendo a privacidad@cantrencadis.com o en Rambla del Poblenou, 88, 08005 Barcelona. Reclamaciones ante la AEPD (aepd.es).',
              ],
            },
          ],
        },
        cookies: {
          navLabel: 'Cookies',
          title: 'Política de Cookies',
          updated: 'Directiva ePrivacy y LSSI-CE',
          sections: [
            {
              heading: '1. ¿Qué son las cookies?',
              paragraphs: [
                'Las cookies son pequeños ficheros que se descargan en el navegador para registrar parámetros de navegación y garantizar el funcionamiento de la interfaz técnica del sitio web.',
              ],
            },
            {
              heading: '2. Categorías y control consentido',
              paragraphs: [
                'CAN TRENCADIS emplea almacenamiento técnico necesario (idioma, bandeja de selección para mesa y preferencia de cookies). La medición anónima mediante Plausible Analytics solo se activa si aceptas las cookies analíticas en el banner.',
                'No utilizamos cookies de seguimiento publicitario, redes de afiliación ni herramientas de rastreo entre dominios.',
              ],
            },
            {
              heading: '3. Control y revocación',
              paragraphs: [
                'Puedes modificar o revocar el consentimiento en cualquier momento desde el enlace de preferencias en el pie de página o en los ajustes de tu navegador.',
              ],
            },
          ],
        },
        booking: {
          navLabel: 'Condiciones de Reserva',
          title: 'Condiciones de Reserva y Alérgenos',
          updated: 'Actualización: Diciembre 2026',
          sections: [
            {
              heading: '1. Cortesía de 15 minutos y confirmación',
              paragraphs: [
                'Las solicitudes de mesa se confirman directamente sin intermediarios. Mantenemos la reserva hasta 15 minutos tras la hora acordada; pasado ese plazo sin aviso al 93 450 89 70, la mesa podrá reasignarse.',
              ],
            },
            {
              heading: '2. Información de alérgenos (Reglamento UE 1169/2011)',
              paragraphs: [
                'Nuestra cocina manipula crustáceos, moluscos, pescado, gluten, lácteos y frutos secos. Si sufres una alergia grave o celiaquía, infórmalo siempre al equipo de sala.',
              ],
            },
          ],
        },
        accessibility: {
          navLabel: 'Accesibilidad',
          title: 'Declaración de Accesibilidad',
          updated: 'WCAG 2.1 Nivel AA',
          sections: [
            {
              heading: '1. Compromiso de accesibilidad',
              paragraphs: [
                'El sitio cumple los criterios WCAG 2.1 AA con navegación por teclado, alternativas textuales en todas las imágenes y gráficos, contraste mínimo y soporte para prefers-reduced-motion. Contacto: privacidad@cantrencadis.com.',
              ],
            },
          ],
        },
      },
    },
    en: {
      metaTitle: 'Legal Information, Can Trencadis, Barcelona',
      metaDesc: 'Legal notice, privacy policy and cookie information for Can Trencadis restaurant at Rambla del Poblenou, 88, Barcelona.',
      kicker: 'Compliance & Transparency',
      pageTitle: 'Legal Information',
      backToHome: 'Back to restaurant',
      splashSubtitle: 'Rambla del Poblenou, 88 · Market kitchen',
      languageLabel: 'Language',
      navOpenMenu: 'Open menu',
      navCloseMenu: 'Close menu',
      navHome: 'Home',
      navMenu: 'The Menu',
      navHistory: 'Story',
      navVisit: 'Visit & Bookings',
      navContact: 'Contact',
      navLocationLabel: 'Barcelona Address',
      navDirections: 'Open in Google Maps',
      navDrawerNote: 'Dining room and terrace on Rambla del Poblenou',
      footerLegal: 'Legal Notice',
      footerPrivacy: 'Privacy',
      footerCookies: 'Cookies',
      footerBooking: 'Booking Terms',
      footerAccess: 'Accessibility',
      creditPrefix: 'Design & development:',
      footerAddress: 'Rambla del Poblenou, 88, Sant Martí, 08005 Barcelona',
      footerRights: 'Can Trencadis. Rambla del Poblenou, 88. Barcelona.',
      vatNote: 'Prices include VAT · Direct table bookings without intermediaries',
      footerClaim: 'Mediterranean market cuisine at Rambla del Poblenou, 88. Ember-finished rice, line-caught fish & Catalan cellar.',
      googleRatingBadge: '4.9 / 5 · 550+ Google reviews',
      colJourney: 'Navigation',
      colLocation: 'Location & Contact',
      colHours: 'Hours',
      reservations: 'Bookings',
      theBar: 'The bar',
      theCellar: 'The wine cellar',
      hoursTueSun: 'Tuesday – Sunday',
      hoursLunch: 'Lunch: 13:00 – 16:00',
      hoursDinner: 'Dinner: 20:00 – 23:30',
      hoursClosed: 'Monday: Closed',
      shareBtn: 'Share',
      shareAria: 'Share Can Trencadis',
      shareSuccess: 'Link copied to clipboard',
      statusOpen: 'Open now',
      statusClosed: 'Closed now',
      docs: {
        legal: {
          navLabel: 'Legal Notice',
          title: 'Legal Notice & Terms of Use',
          updated: 'Updated: November 2026',
          sections: [
            {
              heading: '1. Owner Identification',
              paragraphs: [
                'In compliance with Spanish Law 34/2002 of 11 July on Information Society Services and Electronic Commerce (LSSI-CE), this website corresponds to CAN TRENCADIS restaurant.',
                'Corporate legal name, tax ID (NIF/CIF), and Mercantile Registry details: PENDIENTE DE DATOS DEL TITULAR (awaiting owner confirmation prior to final handover). Physical establishment: Rambla del Poblenou, 88, Sant Martí district, 08005 Barcelona, Spain. Official consumer complaint forms are available on premises and direct inquiries are answered at hola@cantrencadis.com.',
              ],
            },
            {
              heading: '2. Purpose and Website Use',
              paragraphs: [
                'This digital space provides informative access to our dining and cellar menus, restaurant location, and direct table reservation requests.',
                'Users agree to use all published contents and interactive forms responsibly, refraining from entering fraudulent information or interfering with website integrity.',
              ],
            },
            {
              heading: '3. Intellectual and Industrial Property',
              paragraphs: [
                'All texts, culinary photography, brand assets, logos, and editorial styling for CAN TRENCADIS are property of the restaurant or utilized under valid authorization. Unauthorized reproduction or redistribution is prohibited.',
              ],
            },
            {
              heading: '4. Menu Prices and Jurisdiction',
              paragraphs: [
                'All menu prices include applicable Spanish VAT. Reservations are strictly for dining in our indoor dining room or outdoor terrace. Applicable law is Spanish legislation under Barcelona jurisdiction.',
              ],
            },
          ],
        },
        privacy: {
          navLabel: 'Privacy',
          title: 'Privacy Policy',
          updated: 'GDPR (EU) 2016/679 & Spanish LOPDGDD 3/2018',
          sections: [
            {
              heading: '1. Data Controller',
              paragraphs: [
                'The controller responsible for personal information submitted through website request forms is Restaurant CAN TRENCADIS (legal entity & tax ID: PENDIENTE DE DATOS DEL TITULAR), located at Rambla del Poblenou, 88, Sant Martí, 08005 Barcelona, Spain · Privacy contact: privacidad@cantrencadis.com.',
              ],
            },
            {
              heading: '2. Purpose, Form Processor and Lawful Basis',
              paragraphs: [
                'Contact details (name, phone number, email address, requested date/time slot, allergies, and guest notes) are processed solely to confirm, coordinate, or respond to table bookings, general inquiries, or group events.',
                'Web forms transmit requests to the restaurant inbox through Formbase (formbase.dev), acting as technical data processor. The lawful basis is pre-contractual hospitality management (Art. 6(1)(b) GDPR) and explicit consent when ticking privacy acceptance or optional seasonal updates (Art. 6(1)(a) GDPR), which may be withdrawn at any time.',
              ],
            },
            {
              heading: '3. Data Retention and Sharing',
              paragraphs: [
                'Personal records are retained only for the duration necessary to deliver the requested service or maintain voluntary updates until opt-out, and comply with legal requirements. We never sell or share guest data with third-party advertisers.',
              ],
            },
            {
              heading: '4. Data Subject Rights',
              paragraphs: [
                'You may exercise rights of access, rectification, erasure, restriction, portability, and objection by emailing privacidad@cantrencadis.com or writing to Rambla del Poblenou, 88, 08005 Barcelona. Supervisory authority: aepd.es.',
              ],
            },
          ],
        },
        cookies: {
          navLabel: 'Cookies',
          title: 'Cookie Policy',
          updated: 'ePrivacy Directive & LSSI-CE',
          sections: [
            {
              heading: '1. What Are Cookies?',
              paragraphs: [
                'Cookies are small text records stored by your web browser to preserve user preferences and ensure smooth interface functionality.',
              ],
            },
            {
              heading: '2. Categories & Consent Control',
              paragraphs: [
                'CAN TRENCADIS uses strictly necessary technical storage (language, active order tray, consent record). Privacy-first Plausible analytics only loads if you explicitly accept analytics in the cookie banner.',
                'We do not operate third-party tracking pixels, advertising cookies, or cross-domain behavioral monitoring tools.',
              ],
            },
            {
              heading: '3. Managing Consent',
              paragraphs: [
                'You may update or withdraw consent anytime via the cookie preferences link in the footer or in your browser settings.',
              ],
            },
          ],
        },
        booking: {
          navLabel: 'Booking Terms',
          title: 'Reservation Terms & Allergen Notice',
          updated: 'Updated: December 2026',
          sections: [
            {
              heading: '1. 15-Minute Table Hold & Confirmation',
              paragraphs: [
                'Table requests are confirmed directly with no third-party fees. Tables are held for 15 minutes past reservation time unless guests notify +34 93 450 89 70.',
              ],
            },
            {
              heading: '2. Allergen Disclosure (EU Regulation 1169/2011)',
              paragraphs: [
                'Signature dishes display EU 14 allergens. Because our kitchen shares grilling and frying equipment, guests with severe allergies should always inform our dining staff.',
              ],
            },
          ],
        },
        accessibility: {
          navLabel: 'Accessibility',
          title: 'Accessibility Statement',
          updated: 'WCAG 2.1 Level AA',
          sections: [
            {
              heading: '1. Commitment & Measures',
              paragraphs: [
                'Can Trencadis implements keyboard navigation, skip links, AA contrast ratios, prefers-reduced-motion support, and accessible text equivalents for all visual media. Contact: privacidad@cantrencadis.com.',
              ],
            },
          ],
        },
      },
    },
  };

  let currentLang = 'ca';
  let activeDoc = 'legal';

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function detectNavigatorLang() {
    const navLang = String((typeof navigator !== 'undefined' && navigator.language) || '').toLowerCase();
    if (navLang.startsWith('ca')) return 'ca';
    if (navLang.startsWith('en')) return 'en';
    if (navLang.startsWith('es')) return 'es';
    return 'es';
  }

  function getQueryOrHashParams() {
    const path = (window.location.pathname || '').toLowerCase();
    if (/^\/en(\/|$)/.test(path)) {
      currentLang = 'en';
    } else if (/^\/es(\/|$)/.test(path)) {
      currentLang = 'es';
    } else {
      let foundStored = false;
      try {
        const stored =
          localStorage.getItem('ct-lang') || localStorage.getItem('cantrencadis_lang');
        if (stored && LEGAL_CONTENT[stored]) {
          currentLang = stored;
          foundStored = true;
        }
      } catch (_) {}
      if (!foundStored) {
        currentLang = detectNavigatorLang();
      }
    }

    const params = new URLSearchParams(window.location.search);
    const langParam = params.get('lang');
    if (langParam && LEGAL_CONTENT[langParam]) {
      currentLang = langParam;
    }
    const docParam = params.get('doc');
    const hash = window.location.hash.replace('#', '');
    const candidate = hash || docParam;
    if (candidate && ['legal', 'privacy', 'cookies', 'booking', 'accessibility'].includes(candidate)) {
      activeDoc = candidate;
    }
  }

  function renderContent() {
    const data = LEGAL_CONTENT[currentLang] || LEGAL_CONTENT.ca;
    const docData = data.docs[activeDoc] || data.docs.legal;

    document.documentElement.lang = currentLang;
    document.documentElement.removeAttribute('data-lang');
    document.documentElement.setAttribute('data-active-lang', currentLang);
    document.title = `${docData.title}, Can Trencadis`;

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', data.metaDesc);

    // Update active flag / code slot
    const flagSlot = document.getElementById('legal-active-flag');
    if (flagSlot && FLAG_SVGS[currentLang]) {
      flagSlot.innerHTML = FLAG_SVGS[currentLang];
    }
    document.querySelectorAll('[data-active-lang-code]').forEach((codeEl) => {
      codeEl.textContent = String(currentLang || 'ca').toUpperCase();
    });

    // Update texts with data-legal-i18n
    document.querySelectorAll('[data-legal-i18n]').forEach((el) => {
      const key = el.getAttribute('data-legal-i18n');
      if (key && data[key]) {
        el.textContent = data[key];
      }
    });

    // Update aria labels with data-legal-aria
    document.querySelectorAll('[data-legal-aria]').forEach((el) => {
      const key = el.getAttribute('data-legal-aria');
      if (key && data[key]) {
        el.setAttribute('aria-label', data[key]);
      }
    });

    // Update tabs
    const tabsContainer = document.getElementById('legal-nav-tabs');
    if (tabsContainer) {
      tabsContainer.innerHTML = ['legal', 'privacy', 'cookies', 'booking', 'accessibility']
        .map((docKey) => {
          const doc = data.docs[docKey];
          const isActive = docKey === activeDoc;
          return `
            <a
              href="#${docKey}"
              class="legal-page-tab ${isActive ? 'is-active' : ''}"
              data-doc-key="${docKey}"
              role="tab"
              aria-selected="${isActive ? 'true' : 'false'}"
            >
              ${escapeHtml(doc.navLabel)}
            </a>
          `;
        })
        .join('');

      tabsContainer.querySelectorAll('[data-doc-key]').forEach((tab) => {
        tab.addEventListener('click', (e) => {
          e.preventDefault();
          const targetKey = tab.getAttribute('data-doc-key');
          if (targetKey && targetKey !== activeDoc) {
            activeDoc = targetKey;
            window.history.replaceState(null, '', `#${targetKey}`);
            renderContent();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        });
      });
    }

    // Render body
    const bodyEl = document.getElementById('legal-content-body');
    if (bodyEl) {
      bodyEl.innerHTML = `
        <article class="legal-page-article">
          <header class="legal-article-header">
            <span class="section-kicker">${escapeHtml(data.kicker)}</span>
            <h1 class="legal-article-title">${escapeHtml(docData.title)}</h1>
            <p class="legal-article-updated">${escapeHtml(docData.updated)}</p>
          </header>
          <div class="legal-article-prose">
            ${docData.sections
              .map(
                (sec) => `
                <section class="legal-page-section">
                  <h2>${escapeHtml(sec.heading)}</h2>
                  <div class="legal-page-paragraphs">
                    ${sec.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
                  </div>
                </section>
              `
              )
              .join('')}
          </div>
        </article>
      `;
    }

    // Update active status on all language controls
    document.querySelectorAll('button[data-lang], a[data-lang]').forEach((item) => {
      const lang = item.getAttribute('data-lang');
      const active = lang === currentLang;
      item.classList.toggle('is-active', active);
      if (item.tagName === 'BUTTON' && item.getAttribute('role') !== 'menuitem') {
        item.setAttribute('aria-pressed', String(active));
      }
    });

    document.querySelectorAll('[data-active-flag]').forEach((slot) => {
      if (FLAG_SVGS[currentLang]) slot.innerHTML = FLAG_SVGS[currentLang];
    });
    document.querySelectorAll('[data-active-lang-code]').forEach((codeEl) => {
      codeEl.textContent = String(currentLang || 'ca').toUpperCase();
    });

    const footerYearEl = document.getElementById('footer-year');
    if (footerYearEl) footerYearEl.textContent = String(new Date().getFullYear());

    try {
      const madridNow = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Madrid' }));
      const day = madridNow.getDay();
      const mins = madridNow.getHours() * 60 + madridNow.getMinutes();
      const isHoliday = isHolidayDate(getMadridDateIso());
      const isOpen =
        !isHoliday &&
        day !== 1 &&
        ((mins >= 13 * 60 && mins < 16 * 60) || (mins >= 20 * 60 && mins < 23 * 60 + 30));
      document.querySelectorAll('[data-live-status]').forEach((pill) => {
        pill.classList.toggle('is-open', isOpen);
        pill.classList.toggle('is-closed', !isOpen);
        const textNode = pill.querySelector('.live-status-text');
        if (textNode) textNode.textContent = isOpen ? data.statusOpen : data.statusClosed;
      });
    } catch (_) {}

    window.dispatchEvent(new CustomEvent('ct:lang-changed', { detail: { lang: currentLang } }));
  }

  function applyLanguage(nextLang) {
    if (!nextLang || !LEGAL_CONTENT[nextLang]) return;
    currentLang = nextLang;
    try {
      localStorage.setItem('ct-lang', nextLang);
      localStorage.setItem('cantrencadis_lang', nextLang);
    } catch (_) {}
    renderContent();
  }

  function waitLegalStylesheets(maxMs = 900) {
    const links = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).filter((link) => {
      const href = (link.getAttribute('href') || '').trim();
      return href && !/^https?:\/\/fonts\.googleapis\.com/i.test(href);
    });
    if (!links.length) return Promise.resolve();
    return Promise.all(
      links.map((link) => {
        if (link.sheet) return Promise.resolve();
        return new Promise((resolve) => {
          const done = () => {
            window.clearTimeout(timer);
            resolve();
          };
          const timer = window.setTimeout(done, maxMs);
          link.addEventListener('load', done, { once: true });
          link.addEventListener('error', done, { once: true });
        });
      })
    );
  }

  let legalSplashHandled = false;
  let legalSplashEnded = false;
  let legalIsNavigatingAway = false;
  let legalNavTimer = 0;
  let legalHideTimer = 0;

  let legalEnterTimer = 0;
  let legalCleanupTimer = 0;
  const LEGAL_TRANSITION_ENTER_HOLD_MS = 140;
  const LEGAL_TRANSITION_LEAVE_MS = 240;

  function getLegalPageTransition(createIfMissing = false) {
    let curtain = document.getElementById('ct-page-transition');
    if (!curtain && createIfMissing && document.body) {
      curtain = document.createElement('div');
      curtain.id = 'ct-page-transition';
      curtain.className = 'ct-page-transition';
      curtain.setAttribute('aria-hidden', 'true');
      curtain.hidden = true;
      const logo = document.createElement('img');
      logo.src = './isotipo.webp';
      logo.alt = '';
      logo.className = 'ct-page-transition__logo';
      logo.width = 96;
      logo.height = 96;
      logo.decoding = 'async';
      curtain.appendChild(logo);
      document.body.appendChild(curtain);
    }
    return curtain;
  }

  function hideLegalPageTransitionImmediately() {
    window.clearTimeout(legalEnterTimer);
    window.clearTimeout(legalCleanupTimer);
    document.documentElement.classList.remove('ct-nav-entering');
    const curtain = getLegalPageTransition(false);
    if (curtain) {
      curtain.classList.remove('is-active', 'is-leaving');
      curtain.hidden = true;
    }
    const veil = document.getElementById('ct-nav-veil');
    if (veil) {
      veil.classList.remove('is-active');
      veil.style.pointerEvents = 'none';
    }
  }

  function hideLegalSplashElementOnly() {
    const r = document.documentElement;
    const splash = document.getElementById('ct-splash') || document.getElementById('splash');
    legalSplashEnded = true;
    r.classList.remove('ct-preloading', 'is-preloading');
    r.removeAttribute('data-ct-splash-cooldown');
    r.setAttribute('data-ct-splash-done', '1');
    if (document.body) {
      document.body.classList.remove('is-splashing');
      document.body.style.overflow = '';
    }
    if (splash) {
      splash.classList.remove('is-entering', 'is-active');
      splash.classList.add('is-hiding', 'is-hidden');
      splash.setAttribute('aria-hidden', 'true');
      splash.style.pointerEvents = 'none';
      splash.style.display = 'none';
      splash.hidden = true;
    }
  }

  function hideLegalSplashImmediately() {
    window.clearTimeout(legalNavTimer);
    window.clearTimeout(legalHideTimer);
    legalIsNavigatingAway = false;
    hideLegalPageTransitionImmediately();
    hideLegalSplashElementOnly();
  }

  function dismissLegalEntryTransition(reduced = false) {
    const r = document.documentElement;
    const curtain = getLegalPageTransition(false);
    if (reduced || !curtain) {
      hideLegalPageTransitionImmediately();
      return;
    }
    curtain.hidden = false;
    curtain.classList.remove('is-leaving');
    curtain.classList.add('is-active');
    const settleWait = new Promise((resolve) => {
      legalEnterTimer = window.setTimeout(resolve, LEGAL_TRANSITION_ENTER_HOLD_MS);
    });
    Promise.all([waitLegalStylesheets(500), settleWait]).then(() => {
      if (legalIsNavigatingAway) return;
      void curtain.offsetWidth;
      r.classList.remove('ct-nav-entering');
      curtain.classList.remove('is-active');
      curtain.classList.add('is-leaving');
      window.clearTimeout(legalCleanupTimer);
      legalCleanupTimer = window.setTimeout(() => {
        if (legalIsNavigatingAway) return;
        curtain.classList.remove('is-leaving');
        curtain.hidden = true;
      }, LEGAL_TRANSITION_LEAVE_MS + 20);
    });
  }

  function navigateWithLegalSplashTransition(targetUrl) {
    if (!targetUrl || legalIsNavigatingAway) return;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    legalIsNavigatingAway = true;

    window.clearTimeout(legalHideTimer);
    window.clearTimeout(legalNavTimer);
    window.clearTimeout(legalEnterTimer);
    window.clearTimeout(legalCleanupTimer);

    if (reduced) {
      try {
        sessionStorage.removeItem('ct_nav_transition');
      } catch (_) {}
      window.location.href = targetUrl;
      return;
    }

    try {
      sessionStorage.setItem('ct_nav_transition', '1');
      sessionStorage.setItem('ct_splash_seen', String(Date.now()));
    } catch (_) {}

    const curtain = getLegalPageTransition(true);
    if (!curtain) {
      window.location.href = targetUrl;
      return;
    }

    curtain.classList.remove('is-active', 'is-leaving');
    curtain.hidden = false;
    void curtain.offsetWidth;
    curtain.classList.add('is-active');

    legalNavTimer = window.setTimeout(() => {
      window.location.href = targetUrl;
      legalHideTimer = window.setTimeout(() => {
        hideLegalSplashImmediately();
      }, 2200);
    }, 180);
  }

  const LEGAL_SPLASH_MIN_MS = 1200;
  const LEGAL_SPLASH_DURATION_MS = 2000;
  const LEGAL_SPLASH_MOBILE_MAX_MS = 1500;
  const LEGAL_SPLASH_MAX_WAIT_MS = 2800;
  const LEGAL_SPLASH_COOLDOWN_MS = 30000;
  const LEGAL_SPLASH_FADE_MS = 320;

  function isLegalReloadNavigation() {
    try {
      const navEntries =
        typeof performance !== 'undefined' && typeof performance.getEntriesByType === 'function'
          ? performance.getEntriesByType('navigation')
          : null;
      if (navEntries && navEntries.length > 0 && navEntries[0].type) {
        return navEntries[0].type === 'reload';
      }
      if (typeof performance !== 'undefined' && performance.navigation) {
        return performance.navigation.type === 1;
      }
    } catch (_) {}
    return false;
  }

  function shouldUseLegalSplashCooldown() {
    if (isLegalReloadNavigation()) {
      try {
        sessionStorage.removeItem('ct_splash_seen');
      } catch (_) {}
      return false;
    }
    try {
      const raw = sessionStorage.getItem('ct_splash_seen');
      const seenTs = raw ? Number(raw) : 0;
      if (!Number.isFinite(seenTs) || seenTs <= 0) return false;
      const elapsed = Date.now() - seenTs;
      if (elapsed < 0 || elapsed >= LEGAL_SPLASH_COOLDOWN_MS) return false;
      if (document.referrer) {
        try {
          if (new URL(document.referrer).origin !== window.location.origin) {
            return false;
          }
        } catch (_) {
          return false;
        }
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function dismissLegalSplash(forceImmediate = false) {
    if (!forceImmediate && window.__ctSplashInitialized) return;
    if (!forceImmediate) window.__ctSplashInitialized = true;

    const r = document.documentElement;
    const splash = document.getElementById('ct-splash') || document.getElementById('splash');
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.matchMedia && window.matchMedia('(max-width: 767px)').matches;

    r.removeAttribute('data-ct-splash-cooldown');

    const isNavEntering = r.classList.contains('ct-nav-entering');
    const useCooldown = !forceImmediate && shouldUseLegalSplashCooldown();
    if (forceImmediate || isNavEntering || !splash || reduced || useCooldown) {
      legalSplashHandled = true;
      if (isNavEntering || (reduced && !useCooldown)) {
        try {
          sessionStorage.setItem('ct_splash_seen', String(Date.now()));
        } catch (_) {}
      }
      if (!forceImmediate && isNavEntering && !reduced) {
        hideLegalSplashElementOnly();
        dismissLegalEntryTransition(false);
      } else {
        hideLegalSplashImmediately();
      }
      window.dispatchEvent(new CustomEvent('ct:splash-ended'));
      return;
    }

    if (legalSplashHandled) return;
    legalSplashHandled = true;

    splash.setAttribute('aria-hidden', 'false');

    // Clamp strictly to [1200 ms, 2800 ms] (default: 2000 desktop / 1500 mobile).
    let targetDuration = isMobile ? LEGAL_SPLASH_MOBILE_MAX_MS : LEGAL_SPLASH_DURATION_MS;
    const attrMs = parseInt(splash.getAttribute('data-splash-ms') || '0', 10);
    if (Number.isFinite(attrMs) && attrMs > 0) {
      targetDuration = Math.min(LEGAL_SPLASH_MAX_WAIT_MS, Math.max(LEGAL_SPLASH_MIN_MS, attrMs));
    }
    if (typeof window.SPLASH_MS === 'number' && Number.isFinite(window.SPLASH_MS) && window.SPLASH_MS > 0) {
      targetDuration = Math.min(LEGAL_SPLASH_MAX_WAIT_MS, Math.max(LEGAL_SPLASH_MIN_MS, window.SPLASH_MS));
    }
    const failsafeCap = LEGAL_SPLASH_MAX_WAIT_MS;
    let dismissed = false;

    const finishDismiss = () => {
      if (dismissed || legalIsNavigatingAway) return;
      dismissed = true;
      try {
        sessionStorage.setItem('ct_splash_seen', String(Date.now()));
      } catch (_) {}
      splash.style.setProperty('--splash-progress', '1');
      splash.style.pointerEvents = 'none';
      splash.classList.remove('is-entering', 'is-active');
      splash.classList.add('is-hiding');
      r.classList.remove('ct-preloading', 'is-preloading');
      r.removeAttribute('data-ct-splash-cooldown');
      document.body.classList.remove('is-splashing');
      legalSplashEnded = true;
      legalHideTimer = window.setTimeout(() => {
        if (legalIsNavigatingAway) return;
        splash.classList.add('is-hidden');
        splash.setAttribute('aria-hidden', 'true');
        splash.style.pointerEvents = 'none';
        splash.style.display = 'none';
        splash.hidden = true;
        r.setAttribute('data-ct-splash-done', '1');
        window.dispatchEvent(new CustomEvent('ct:splash-ended'));
      }, LEGAL_SPLASH_FADE_MS);
    };

    splash.style.setProperty('--splash-progress', '0.35');
    const minWait = new Promise((resolve) => window.setTimeout(resolve, targetDuration));
    const fontsWait =
      document.fonts && document.fonts.ready
        ? Promise.race([
            document.fonts.ready.catch(() => {}),
            new Promise((resolve) => window.setTimeout(resolve, isMobile ? 650 : 800)),
          ])
        : Promise.resolve();

    const hardFailsafeTimer = window.setTimeout(finishDismiss, failsafeCap);

    Promise.race([
      Promise.all([minWait, waitLegalStylesheets(isMobile ? 700 : 850), fontsWait]),
      new Promise((resolve) => window.setTimeout(resolve, failsafeCap)),
    ]).then(() => {
      window.clearTimeout(hardFailsafeTimer);
      splash.style.setProperty('--splash-progress', '0.92');
      finishDismiss();
    });
  }

  function setupTopProgress() {
    const progress = document.getElementById('scroll-progress');
    let rafId = 0;
    let navTimer = 0;

    const updateScroll = () => {
      if (!progress || rafId) return;
      rafId = window.requestAnimationFrame(() => {
        const y = window.scrollY;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
        progress.style.transform = `scaleX(${ratio})`;
        progress.classList.toggle('is-complete', max > 100 && ratio >= 0.995);
        rafId = 0;
      });
    };

    document.addEventListener('click', (ev) => {
      if (ev.defaultPrevented || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      if (typeof ev.button === 'number' && ev.button !== 0) return;
      const anchor = ev.target instanceof Element ? ev.target.closest('a[href]') : null;
      if (!anchor) return;
      if (anchor.hasAttribute('download')) return;
      const targetAttr = (anchor.getAttribute('target') || '').trim().toLowerCase();
      if (targetAttr && targetAttr !== '_self') return;
      const raw = (anchor.getAttribute('href') || '').trim();
      if (
        !raw ||
        raw.startsWith('#') ||
        raw.startsWith('mailto:') ||
        raw.startsWith('tel:') ||
        raw.startsWith('javascript:') ||
        /wa\.me|whatsapp\.com/i.test(raw)
      ) {
        return;
      }
      try {
        const nextUrl = new URL(raw, window.location.href);
        if (nextUrl.origin !== window.location.origin) return;
        const isSamePage =
          nextUrl.pathname === window.location.pathname &&
          nextUrl.search === window.location.search;
        if (isSamePage) return;
        if (/^\/admin(?:\/|\.html|$)/i.test(nextUrl.pathname)) return;
        if (/\.(pdf|ics|png|jpe?g|webp|avif|svg|zip)$/i.test(nextUrl.pathname)) return;

        ev.preventDefault();
        if (progress) {
          progress.classList.remove('is-complete');
          progress.classList.add('is-navigating');
          progress.style.opacity = '1';
          progress.style.transform = 'scaleX(0.72)';
          window.clearTimeout(navTimer);
          navTimer = window.setTimeout(() => {
            progress.classList.remove('is-navigating');
            updateScroll();
          }, 2400);
        }
        navigateWithLegalSplashTransition(nextUrl.href);
      } catch (_) {}
    });

    if (progress) {
      window.addEventListener('scroll', updateScroll, { passive: true });
      updateScroll();
    }
    window.addEventListener('pageshow', (ev) => {
      window.clearTimeout(navTimer);
      if (progress) {
        progress.classList.remove('is-navigating');
        updateScroll();
      }
      if ((ev && ev.persisted) || legalIsNavigatingAway) {
        hideLegalSplashImmediately();
      }
    });
  }

  let closeAllLegalMenusFn = () => {};

  function setupLangDropdown() {
    try {
      const syncHeaderLangClass = () => {
        const header = document.getElementById('site-header');
        if (!header) return;
        const anyHeaderOpen = Boolean(header.querySelector('[data-lang-dropdown].is-open'));
        header.classList.toggle('has-lang-open', anyHeaderOpen);
      };

      const closeAllMenus = (exceptWrap) => {
        try {
          document.querySelectorAll('[data-lang-dropdown]').forEach((wrap) => {
            if (exceptWrap && wrap === exceptWrap) return;
            wrap.classList.remove('is-open');
            const toggle = wrap.querySelector('[data-lang-toggle]');
            const menu = wrap.querySelector('[data-lang-menu]');
            if (toggle) toggle.setAttribute('aria-expanded', 'false');
            if (menu) {
              menu.hidden = true;
              menu.setAttribute('hidden', '');
              menu.style.display = '';
            }
          });
          syncHeaderLangClass();
        } catch (_) {}
      };
      closeAllLegalMenusFn = closeAllMenus;

      const openWrapMenu = (wrap, focusTarget = 'none') => {
        if (!wrap) return;
        const toggle = wrap.querySelector('[data-lang-toggle]');
        const menu = wrap.querySelector('[data-lang-menu]');
        closeAllMenus(wrap);
        wrap.classList.add('is-open');
        if (toggle) toggle.setAttribute('aria-expanded', 'true');
        if (menu) {
          menu.style.display = '';
          menu.hidden = false;
          menu.removeAttribute('hidden');
          const items = Array.from(menu.querySelectorAll('button[data-lang], a[data-lang]'));
          if (items.length && focusTarget !== 'none') {
            const targetEl =
              focusTarget === 'last'
                ? items[items.length - 1]
                : focusTarget === 'active'
                  ? menu.querySelector('.is-active') || items[0]
                  : items[0];
            window.requestAnimationFrame(() => {
              try { targetEl.focus({ preventScroll: true }); } catch (_) { targetEl.focus(); }
            });
          }
        }
        syncHeaderLangClass();
      };

      document.querySelectorAll('[data-lang-dropdown]').forEach((wrap) => {
        const toggle = wrap.querySelector('[data-lang-toggle]');
        const menu = wrap.querySelector('[data-lang-menu]');
        if (!toggle || !menu) return;

        toggle.addEventListener('click', (e) => {
          try {
            e.preventDefault();
            e.stopPropagation();
            const willOpen = !wrap.classList.contains('is-open');
            if (willOpen) {
              openWrapMenu(wrap, 'none');
            } else {
              closeAllMenus();
            }
          } catch (_) {}
        });
      });

      document.addEventListener('click', (e) => {
        try {
          if (!(e.target instanceof Element) || !e.target.closest('[data-lang-dropdown]')) {
            closeAllMenus();
          }
        } catch (_) {}
      });

      document.addEventListener('keydown', (e) => {
        try {
          const target = e.target instanceof Element ? e.target : null;
          const toggle = target ? target.closest('[data-lang-toggle]') : null;
          const menu = target ? target.closest('[data-lang-menu]') : null;

          if (toggle) {
            const wrap = toggle.closest('[data-lang-dropdown]');
            if (!wrap) return;
            const isOpen = wrap.classList.contains('is-open');
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              openWrapMenu(wrap, e.key === 'ArrowUp' ? 'last' : 'first');
              return;
            }
            if ((e.key === 'Enter' || e.key === ' ') && !isOpen) {
              e.preventDefault();
              openWrapMenu(wrap, 'active');
              return;
            }
            if (e.key === 'Escape' && isOpen) {
              e.preventDefault();
              e.stopPropagation();
              closeAllMenus();
              if (toggle instanceof HTMLElement) {
                try { toggle.focus({ preventScroll: true }); } catch (_) { toggle.focus(); }
              }
              return;
            }
          }

          if (menu) {
            const wrap = menu.closest('[data-lang-dropdown]');
            const ownerToggle = wrap ? wrap.querySelector('[data-lang-toggle]') : null;
            const items = Array.from(menu.querySelectorAll('button[data-lang], a[data-lang]'));
            if (items.length) {
              const curIdx = items.indexOf(document.activeElement);
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                const next = items[(curIdx + 1) % items.length];
                try { next.focus({ preventScroll: true }); } catch (_) { next.focus(); }
                return;
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                const prev = items[(curIdx - 1 + items.length) % items.length];
                try { prev.focus({ preventScroll: true }); } catch (_) { prev.focus(); }
                return;
              }
              if (e.key === 'Home') {
                e.preventDefault();
                try { items[0].focus({ preventScroll: true }); } catch (_) { items[0].focus(); }
                return;
              }
              if (e.key === 'End') {
                e.preventDefault();
                try { items[items.length - 1].focus({ preventScroll: true }); } catch (_) { items[items.length - 1].focus(); }
                return;
              }
            }
            if (e.key === 'Escape') {
              e.preventDefault();
              e.stopPropagation();
              closeAllMenus();
              if (ownerToggle instanceof HTMLElement) {
                try { ownerToggle.focus({ preventScroll: true }); } catch (_) { ownerToggle.focus(); }
              }
              return;
            }
          }

          if (e.key === 'Escape' && document.querySelector('[data-lang-dropdown].is-open')) {
            e.preventDefault();
            e.stopPropagation();
            closeAllMenus();
          }
        } catch (_) {}
      });

      document.querySelectorAll('button[data-lang], a[data-lang]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          try {
            e.preventDefault();
            e.stopPropagation();
            const ownerWrap = btn.closest('[data-lang-dropdown]');
            const ownerToggle = ownerWrap ? ownerWrap.querySelector('[data-lang-toggle]') : null;
            const nextLang = btn.getAttribute('data-lang');
            closeAllMenus();
            applyLanguage(nextLang);
            if (e.detail === 0 && ownerToggle instanceof HTMLElement) {
              try { ownerToggle.focus({ preventScroll: true }); } catch (_) { ownerToggle.focus(); }
            }
          } catch (_) {}
        });
      });
    } catch (err) {
      console.error('[Can Trencadis] legal setupLangDropdown error:', err);
    }
  }

  function setupUniversalDrawer() {
    try {
      const burgerBtn = document.getElementById('burger-btn');
      const drawer = document.getElementById('universal-nav-drawer');
      const closeBtn = document.getElementById('drawer-close-btn');
      if (!burgerBtn || !drawer) return;

      const header = document.getElementById('site-header');
      if (drawer.hidden || drawer.hasAttribute('hidden')) {
        drawer.inert = true;
      }

      const setOpen = (open, restoreFocus = true) => {
        try {
          closeAllLegalMenusFn();
          const scrollbarWidth = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
          burgerBtn.setAttribute('aria-expanded', String(open));
          drawer.style.display = '';
          drawer.hidden = !open;
          if (open) {
            drawer.removeAttribute('hidden');
            drawer.inert = false;
          } else {
            drawer.setAttribute('hidden', '');
            drawer.inert = true;
          }
          drawer.classList.toggle('is-open', open);
          drawer.setAttribute('aria-hidden', String(!open));
          document.body.classList.toggle('drawer-open', open);
          document.documentElement.style.overflow = open ? 'hidden' : '';
          document.body.style.overflow = open ? 'hidden' : '';
          document.body.style.paddingRight = open && scrollbarWidth > 0 ? `${scrollbarWidth}px` : '';
          if (header) {
            header.style.paddingRight = open && scrollbarWidth > 0 ? `${scrollbarWidth}px` : '';
          }
          if (open && closeBtn) {
            window.requestAnimationFrame(() => {
              if (!drawer.classList.contains('is-open')) return;
              try { closeBtn.focus({ preventScroll: true }); } catch (_) { closeBtn.focus(); }
            });
          }
          if (!open && restoreFocus) {
            try { burgerBtn.focus({ preventScroll: true }); } catch (_) { burgerBtn.focus(); }
          }
        } catch (_) {}
      };

      burgerBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const isOpen = drawer.classList.contains('is-open');
        setOpen(!isOpen, true);
      });

      if (closeBtn) {
        closeBtn.addEventListener('click', (e) => {
          e.preventDefault();
          setOpen(false, true);
        });
      }

      drawer.addEventListener('click', (e) => {
        if (e.target === drawer) {
          setOpen(false, true);
        }
      });

      drawer.querySelectorAll('[data-drawer-link], [data-drawer-cat-link]').forEach((link) => {
        link.addEventListener('click', () => setOpen(false, false));
      });

      document.addEventListener('keydown', (e) => {
        if (!drawer.classList.contains('is-open')) return;
        if (e.key === 'Escape') {
          if (e.defaultPrevented || document.querySelector('[data-lang-dropdown].is-open')) {
            return;
          }
          e.preventDefault();
          setOpen(false, true);
          return;
        }
        if (e.key === 'Tab') {
          const focusables = Array.from(
            drawer.querySelectorAll(
              'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )
          ).filter((el) => el instanceof HTMLElement && el.offsetParent !== null);
          if (!focusables.length) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (!drawer.contains(document.activeElement)) {
            e.preventDefault();
            try { first.focus({ preventScroll: true }); } catch (_) { first.focus(); }
          } else if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            try { last.focus({ preventScroll: true }); } catch (_) { last.focus(); }
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            try { first.focus({ preventScroll: true }); } catch (_) { first.focus(); }
          }
        }
      });

      window.addEventListener('pageshow', (ev) => {
        if (ev && ev.persisted) {
          dismissLegalSplash(true);
        }
        setOpen(false, false);
      });
    } catch (err) {
      console.error('[Can Trencadis] legal setupUniversalDrawer error:', err);
    }
  }

  function setupShareBtn() {
    const shareBtn = document.getElementById('share-site-btn');
    if (!shareBtn) return;
    shareBtn.addEventListener('click', async () => {
      const data = LEGAL_CONTENT[currentLang] || LEGAL_CONTENT.ca;
      const url = window.location.href;
      if (navigator.share) {
        try {
          await navigator.share({ title: 'Can Trencadis', url });
          return;
        } catch (_) {}
      }
      try {
        await navigator.clipboard.writeText(url);
      } catch (_) {}
      const toast = document.getElementById('site-toast');
      if (toast) {
        toast.textContent = data.shareSuccess;
        toast.hidden = false;
        clearTimeout(shareBtn._toastTimer);
        shareBtn._toastTimer = setTimeout(() => {
          toast.hidden = true;
        }, 2800);
      }
    });
  }

  function init() {
    getQueryOrHashParams();
    setupTopProgress();
    setupLangDropdown();
    setupUniversalDrawer();
    setupShareBtn();
    initCookieConsent();
    initLayoutHydrator(document);
    renderContent();
    initFooterBrand(document);
    dismissLegalSplash();

    try {
      initAmbientAudio();
    } catch (_) {}

    try {
      const scrollTopBtn = document.querySelector('[data-scroll-top]');
      if (scrollTopBtn) {
        window.addEventListener('scroll', () => {
          if (window.scrollY > 400) {
            scrollTopBtn.removeAttribute('hidden');
          } else {
            scrollTopBtn.setAttribute('hidden', '');
          }
        }, { passive: true });
        scrollTopBtn.addEventListener('click', (e) => {
          e.preventDefault();
          const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
          const focusTarget = document.getElementById('skip-link') || document.querySelector('header a, h1, main');
          if (focusTarget instanceof HTMLElement) {
            try { focusTarget.focus({ preventScroll: true }); } catch (_) { focusTarget.focus(); }
          }
        });
      }
    } catch (_) {}

    window.addEventListener('hashchange', () => {
      const hash = window.location.hash.replace('#', '');
      if (hash && ['legal', 'privacy', 'cookies', 'booking', 'accessibility'].includes(hash)) {
        activeDoc = hash;
        renderContent();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
