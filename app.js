import { initAmbientAudio } from './src/ambientAudio.js';
import { initCartaProShowcase } from './src/cartaPro.js';

import {
  trackAnalyticsEvent,
  ANALYTICS_EVENTS,
  trackBookingSubmit,
  trackEventsSubmit,
  trackPhoneClick,
  trackWhatsAppClick,
  trackTheForkClick,
  trackGiftCardClick,
} from './src/analytics.js';
import { initCookieConsent, hasFunctionalConsent } from './src/consentManager.js';
import { initResponsiveCapabilities } from './src/responsive.js';
import { initFooterBrand } from './src/footerBrand.js';
import { FORMBASE_ENDPOINT, RESTAURANT_CONFIG, getMadridDateIso, isHolidayDate } from './src/config/restaurant.js';
import { initGalleryLightbox } from './src/galleryLightbox.js';
import { initFaqAccordion } from './src/faqAccordion.js';
import { initMobileActions } from './src/mobileActions.js';
import { initLayoutHydrator } from './src/layoutHydrator.js';
import { submitReservationRequest, downloadReservationIcs } from './src/bookingClient.js';
import { initAllCanTrencadisMaps } from './src/map/canTrencadisMap.js';


  function resolveAssetUrl(raw) {
    const val = String(raw || '').trim();
    if (!val) return '';
    if (/^(https?:|data:|blob:|mailto:|tel:|#)/i.test(val)) return val;
    if (val.startsWith('./') || val.startsWith('../')) return val;
    if (val.startsWith('/')) return `.${val}`;
    return `./${val}`;
  }

  function resolveAssetSrcset(raw) {
    if (typeof raw !== 'string') return '';
    return raw
      .split(',')
      .map((part) => {
        const trimmed = part.trim();
        if (!trimmed) return '';
        const spaceIdx = trimmed.search(/\s+/);
        if (spaceIdx === -1) return resolveAssetUrl(trimmed);
        const urlPart = trimmed.slice(0, spaceIdx);
        const descPart = trimmed.slice(spaceIdx);
        return `${resolveAssetUrl(urlPart)}${descPart}`;
      })
      .filter(Boolean)
      .join(', ');
  }

  function fetchJsonWithFallback(relPath) {
    const relUrl = resolveAssetUrl(relPath);
    const rootUrl = relUrl.startsWith('./') ? relUrl.slice(1) : relUrl;
    const bust = `_t=${Date.now()}`;
    const withBust = (u) => (u.includes('?') ? `${u}&${bust}` : `${u}?${bust}`);
    return fetch(withBust(relUrl), { cache: 'no-store' })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .catch(() => {
        if (!rootUrl || rootUrl === relUrl) throw new Error('Asset JSON fetch failed');
        return fetch(withBust(rootUrl), { cache: 'no-store' }).then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        });
      });
  }

  const RESTAURANT_INFO = {
    brandLogo: RESTAURANT_CONFIG.brandLogo,
    name: RESTAURANT_CONFIG.name,
    street: RESTAURANT_CONFIG.address.street,
    district: RESTAURANT_CONFIG.address.district,
    neighborhood: RESTAURANT_CONFIG.address.neighborhood,
    phone: RESTAURANT_CONFIG.contact.phone,
    whatsapp: RESTAURANT_CONFIG.contact.whatsapp,
    email: RESTAURANT_CONFIG.contact.email,
    coordinates: RESTAURANT_CONFIG.address.coordinatesText,
    mapsUrl: RESTAURANT_CONFIG.links.mapsUrl,
    images: {
      heroRoom: './assets/aistudio/3fdfa2b7-5612-46ae-b441-137f44f5a013_65b97984.webp',
      seafoodRice: './assets/img/plato-estrella.webp',
      chefKitchen: './assets/img/cocina.webp',
      octopusDish: './assets/img/espai/sala.webp',
      cremaDessert: './assets/img/espai/sobretaula.webp',
      croquetasDish: './assets/img/platos/croquetas-ibericas.webp',
      cocaAnchoasDish: './assets/img/platos/coca-anchoas.webp',
      cheesecakeDish: './assets/img/platos/cheesecake-artesano.webp',
      cellarWineVermut: './assets/img/platos/cellar-wine-vermut.webp',
      panTomate: './assets/img/platos/pan-tomate-coca.webp',
      pimientosPadron: './assets/img/platos/pimientos-padron.webp',
      ensaladaHorta: './assets/img/platos/ensalada-horta.webp',
      calamares: './assets/img/platos/calamares-andalusa.webp',
      fideua: './assets/img/platos/fideua-palamos.webp',
      lubina: './assets/img/platos/lubina-brasa.webp',
      bacalao: './assets/img/platos/bacalao-llauna.webp',
      canelones: './assets/img/platos/canelones-rostits.webp',
      mato: './assets/img/platos/mato-montserrat.webp',
      garnatxa: './assets/img/platos/garnatxa-negra.webp',
      cava: './assets/img/platos/cava-brut-nature.webp',
      vermut: './assets/img/platos/vermut-artesano.webp',
      cafe: './assets/img/platos/cafe-especialitat.webp',
      carajillo: './assets/img/platos/carajillo-barra.webp',
    },
  };

  const DEFAULT_IMAGE_URLS = Object.assign({}, RESTAURANT_INFO.images);

  const TRANSLATIONS = {
    ca: {
      meta: {
        title: 'Can Trencadis · Arrossos i peix de llotja al Poblenou',
        description:
          'Arrossos a la brasa d’alzina, peix de llotja i celler català a la Rambla del Poblenou, 88, Barcelona. Reserva taula!',
        skipToContent: 'Salta al contingut',
        shortcutsHint:
          'Dreceres de teclat: R per anar a la carta, V per anar a ubicació i reserves, T per tornar a dalt, Escape per tancar menús.',
        backToTopLabel: 'Tornar a dalt',
      },
      splash: {
        subtitle: 'Rambla del Poblenou, 88 · Cuina de mercat',
      },
      nav: {
        menu: 'La Carta',
        tabMenu: 'La Carta',
        philosophy: 'Filosofia',
        space: 'L’Espai',
        testimonials: 'Ressenyes',
        visit: 'Visita',
        contact: 'Contacte',
        reserve: 'Reservar',
        openMenu: 'Obrir menú',
        closeMenu: 'Tancar menú',
        drawerLabel: 'Menú principal',
        directions: 'Obrir a Google Maps',
        languageLabel: 'Idioma',
        locationLabel: 'Adreça a Barcelona',
        drawerNote: 'Sala i terrassa a la Rambla del Poblenou',
        home: 'Inici',
        history: 'Història',
        eventsPage: 'Esdeveniments i Grups',
        eventsShort: 'Grups',
        visitPage: 'Visita i Reserves',
        contactPage: 'Contacte',
        menuSectionsTitle: 'Seccions de la Carta',
        catShare: 'Per Compartir',
        catGarden: 'De l’Hort',
        catEggs: 'Ous',
        catRice: 'Arrossos i Pasta',
        catMeat: 'Carns',
        catSea: 'Del Mar',
        catDesserts: 'Postres i Celler',
      },
      order: {
        addBtn: 'Afegir',
        addedBadge: 'Afegit',
        decreaseAria: 'Restar una unitat',
        increaseAria: 'Sumar una unitat',
        trayTitle: 'La Meva Selecció',
        traySubtitle: 'Preselecció de plats per a la teva taula',
        floatingBtn: 'Veure selecció',
        singleItem: '1 plat',
        itemsCount: '{n} plats',
        emptyTitle: 'Cap plat seleccionat',
        emptyDesc: 'Explora les 7 seccions de la carta i afegeix plats per preparar la teva taula.',
        clearBtn: 'Buidar selecció',
        sendWhatsApp: 'Enviar per WhatsApp',
        transferToBooking: 'Portar a la reserva',
        totalLabel: 'Total estimat',
        closeTray: 'Tancar selecció',
        toastAdded: 'Plat afegit a la selecció',
        toastCleared: 'Selecció buidada',
        removeAria: 'Eliminar plat',
        bookingTransferredToast: 'Selecció afegida a la reserva',
      },
      hero: {
        brandTitle: 'CAN TRENCADIS',
        metaLine: 'Rambla del Poblenou, 88, Barcelona · Dimarts a Diumenge 13:00–16:00 / 20:00–23:30',
        ctaReserve: 'Reservar taula',
        ctaMenu: 'Veure la carta',
      },
      philosophy: {
        heading: 'Filosofia',
        kicker: 'Filosofia',
        titleStart: 'Producte de llotja,',
        titleItalic: 'temps i zero presses.',
        p1: 'El nostre nom ret homenatge al trencadís: peces senzilles ajuntades amb ofici fins a crear harmonia. Seleccionem peix d’ham diari i horta del Baix Llobregat perquè cada plat tingui sabor net, sense artificis ni esperes innecessàries.',
        p2: 'Si reserves l’arròs de gamba vermella amb antelació, encenem el fons de roca abans que arribis: la paella surt a taula en el seu punt exacte de socarrat tant per a un dinar de feina puntual com per a una sobretaula familiar.',
        quote:
          '«Cuinar al Poblenou és respectar el ritme pausat de la rambla: foc pacient, bona sobretaula i cap estridència.»',
        captionChef: 'Foc viu d’alzina i coure antic al passi de cuina',
      },
      showcase: {
        heading: 'El plat insígnia',
        kicker: 'Plat Estrella · Cuina de Mar',
        titleStart: 'Paella de marisc,',
        titleItalic: 'al seu punt exacte de socarrat.',
        desc: 'Arròs bomba cuit en fumet intens de roca amb gambes fresques, musclos i calamar de costa, acabat a la brasa viva abans de sortir a taula.',
        staticCaption: 'Paella de marisc amb arròs bomba, gamba fresca i socarrat a la brasa d’alzina.',
        price: '21,00 €',
        ctaCarta: 'Veure a Arrossos i Pasta',
      },
      localZones: {
        kicker: 'Zones del Local',
        title: 'Tria el teu ambient a Can Trencadis',
        zones: ['Sala interior', 'Terrassa a la Rambla', 'Barra'],
        captions: [
          'Sala interior càlida amb acústica cuidada per a grups i sobretaules.',
          'Terrassa assolellada sota els plàtans de la Rambla del Poblenou.',
          'Barra directa al passi de cuina per a vermut artesà i tapes al moment.',
        ],
      },
      menu: {
        kicker: 'La Carta',
        fullPageKicker: 'Carta Oficial, Rambla del Poblenou, 88',
        pageTitle: 'La Carta · Can Trencadis, Rambla del Poblenou, 88',
        pageDescription:
          'Descobreix la carta de Can Trencadis al Poblenou: tapes, arrossos a la brasa, peix fresc i celler català. Reserva taula ara!',
        backToHome: 'Tornar al restaurant',
        hoursText: 'Dimarts a Diumenge, 13:00–16:00 / 20:00–23:30',
        titleStart: 'Cuina de temporada,',
        titleItalic: 'arrossos i celler.',
        intro:
          'Cuinats al moment a la Rambla del Poblenou. Preus amb IVA inclòs i opcions adaptables per a celíacs i vegetarians.',
        featuredLabel: 'Plats destacats',
        signatureTitle: 'Selecció de la Casa',
        signatureSubtitle: 'Cinc imprescindibles de la nostra cuina de mar i brasa',
        photoPending: 'Foto en preparació',
        viewFullBtn: 'Veure carta completa',
        viewFullArrowBtn: 'Veure la Carta Completa →',
        fullMenuModalTitle: 'Carta de Cuina i Celler',
        fullMenuModalSubtitle: 'Rambla del Poblenou, 88 · Servei en sala, terrassa i barra',
        pdfEditorialBtn: 'PDF Editorial A4',
        downloadPdfBtn: 'Descarregar Carta en PDF',
        downloadingPdfBtn: 'Generant PDF...',
        downloadedPdfBtn: 'Carta PDF descarregada',
        printBtn: 'Imprimir',
        serviceNoteTitle: 'Sala, Terrassa i Barra',
        serviceNoteBody:
          'Tots els plats es cuinen al moment per gaudir a la sala, a la nostra terrassa de la Rambla o a la barra.',
        serviceNoteCta: 'Reservar taula',
        importantLabel: 'Condicions importants',
        importantBody:
          'Tots els preus inclouen IVA. Els arrossos per persona requereixen un mínim de 2 comensals i es cuinen al moment.',
        stats: {
          sections: 'Seccions',
          dishes: 'Plats i tapes',
          glutenFree: 'Sense gluten',
          allergens: 'Al·lèrgens controlats',
        },
        sectionsAria: 'Seccions de la carta',
        specialsAria: 'Menús especials',
        specialMenus: [
          {
            title: 'Menú del Dia',
            price: '14,95 €',
            description:
              'De dimarts a divendres al migdia: entrant de temporada, plat principal a escollir, postres artesanals o cafè i beguda.',
          },
        ],
        categories: [
          {
            id: 'pica',
            label: 'Per Compartir',
            subtitle: 'Tapes d’ofici, producte fresc i racions per obrir taula',
            dishes: [
              {
                id: 'patates-braves',
                name: 'Patates Braves Can Trencadis',
                price: '6,80 €',
                description:
                  'Patata àgria seleccionadíssima amb doble cocció, salsa brava fumada de la casa i allioli suau d’all rostit.',
                tags: ['Especialitat de la casa', 'Vegetarià', 'Sense gluten', 'Ous'],
                imageKey: 'octopusDish',
                image: RESTAURANT_INFO.images.octopusDish,
                featured: true,
              },
              {
                id: 'amanida-russa',
                name: 'Amanida Russa de la Casa',
                price: '6,50 €',
                description:
                  'Hortalisses tendres al vapor, ventresca de tonyina, maionesa lleugera i bitxos en vinagre.',
                tags: ['Sense gluten', 'Peix', 'Ous'],
                imageKey: 'ensaladaHorta',
                image: RESTAURANT_INFO.images.ensaladaHorta,
              },
              {
                id: 'pebrots-padron',
                name: 'Pebrots de Padrón a la Planxa',
                price: '6,90 €',
                description:
                  'Saltejats al ferro viu amb oli d’oliva verge extra i escates de sal marina.',
                tags: ['Vegà', 'Vegetarià', 'Sense gluten'],
                imageKey: 'pimientosPadron',
                image: RESTAURANT_INFO.images.pimientosPadron,
              },
              {
                id: 'torrezno-soria',
                name: 'Torrezno de Soria Cruixent',
                price: '8,95 €',
                description:
                  'Cansalada curada cuita a baixa temperatura i acabada al cop de foc per aconseguir escorça suflada i cor melós.',
                tags: ['Sense gluten'],
                imageKey: 'chefKitchen',
                image: RESTAURANT_INFO.images.chefKitchen,
                featured: true,
              },
              {
                id: 'croquetes-calcots',
                name: 'Croquetes Artesanes de Calçots (4 u.)',
                price: '8,00 €',
                description:
                  'Beixamel sedosa de calçots escalivats a la brasa i toc subtil de romesco tradicional.',
                tags: ['Especialitat de la casa', 'Vegetarià', 'Gluten', 'Làctics', 'Fruits de closca'],
                imageKey: 'croquetasDish',
                image: RESTAURANT_INFO.images.croquetasDish,
              },
              {
                id: 'croquetes-cocido',
                name: 'Croquetes Meloses de Cocido (4 u.)',
                price: '7,50 €',
                description:
                  'Guisat lent de carns i brou reduït en un arrebossat fi i cruixent.',
                tags: ['Especialitat de la casa', 'Gluten', 'Làctics'],
                imageKey: 'canelones',
                image: RESTAURANT_INFO.images.canelones,
              },
              {
                id: 'pernil-iberic',
                name: 'Pernil Ibèric de Gla',
                price: '18,20 €',
                description:
                  'Tallat fi al moment, servit a temperatura òptima per fondre’s al paladar.',
                tags: ['Sense gluten'],
                imageKey: 'chefKitchen',
                image: RESTAURANT_INFO.images.chefKitchen,
              },
              {
                id: 'assortiment-iberics',
                name: 'Assortiment d’Ibèrics',
                price: '17,20 €',
                description:
                  'Selecció de xoriço, llonganissa ibèrica de gla, llom i pernil curat.',
                tags: ['Sense gluten'],
                imageKey: 'canelones',
                image: RESTAURANT_INFO.images.canelones,
              },
              {
                id: 'formatge-curat',
                name: 'Formatge Curat',
                price: '7,50 €',
                description:
                  'Tascó de formatge curat d’ovella servit a temperatura de celler.',
                tags: ['Vegetarià', 'Sense gluten', 'Làctics'],
                imageKey: 'cheesecakeDish',
                image: RESTAURANT_INFO.images.cheesecakeDish,
              },
              {
                id: 'taula-formatges',
                name: 'Assortiment de Formatges',
                price: '17,50 €',
                description:
                  'Degustació de formatges curats, semicurats i tendres per compartir al centre.',
                tags: ['Vegetarià', 'Sense gluten', 'Làctics'],
                imageKey: 'cheesecakeDish',
                image: RESTAURANT_INFO.images.cheesecakeDish,
              },
              {
                id: 'musclos-vinagreta',
                name: 'Musclos amb Vinagreta',
                price: '8,95 €',
                description:
                  'Musclos frescos oberts al vapor amb picada fina d’horta i vinagreta suau.',
                tags: ['Sense gluten', 'Mol·luscs'],
                imageKey: 'seafoodRice',
                image: RESTAURANT_INFO.images.seafoodRice,
              },
              {
                id: 'anxoves-cantabric',
                name: 'Anxoves del Cantàbric',
                price: '11,50 €',
                description:
                  'Filets d’anxova en oli d’oliva verge extra amb torradetes cruixents.',
                tags: ['Peix', 'Gluten'],
                imageKey: 'cocaAnchoasDish',
                image: RESTAURANT_INFO.images.cocaAnchoasDish,
              },
              {
                id: 'seitons-vinagre',
                name: 'Seitons en Vinagre',
                price: '8,00 €',
                description:
                  'Marinats a casa en vinagre suau, oli verge extra, all laminat i julivert fresc.',
                tags: ['Sense gluten', 'Peix'],
                imageKey: 'cocaAnchoasDish',
                image: RESTAURANT_INFO.images.cocaAnchoasDish,
              },
              {
                id: 'calamars-andalusa',
                name: 'Calamars a l’Andalusa',
                price: '10,95 €',
                description:
                  'Anelles fresques enfarinades amb fregit net i llimona escalivada.',
                tags: ['Gluten', 'Mol·luscs'],
                imageKey: 'calamares',
                image: RESTAURANT_INFO.images.calamares,
              },
              {
                id: 'gambes-allet',
                name: 'Gambes a l’Allet',
                price: '13,95 €',
                description:
                  'Saltejades a l’instant en oli calent amb all daurat i un toc subtil de bitxo.',
                tags: ['Sense gluten', 'Crustacis'],
                imageKey: 'fideua',
                image: RESTAURANT_INFO.images.fideua,
                featured: true,
              },
              {
                id: 'pepito-vedella',
                name: 'Pepito de Vedella',
                price: '9,80 €',
                description:
                  'Entrepà calent de vedella tendra a la planxa amb mostassa i formatge mascarpone.',
                tags: ['Gluten', 'Làctics', 'Mostassa'],
                imageKey: 'panTomate',
                image: RESTAURANT_INFO.images.panTomate,
              },
              {
                id: 'ravioli-cua-bou',
                name: 'Ravioli Cruixent de Cua de Bou (6 u.)',
                price: '12,95 €',
                description:
                  'Sis peces farcides de guisat de cua de bou amb melmelada casolana de tomàquet.',
                tags: ['Gluten', 'Ous'],
                imageKey: 'canelones',
                image: RESTAURANT_INFO.images.canelones,
              },
              {
                id: 'tires-pollastre',
                name: 'Tires de Pollastre Arrebossades',
                price: '9,95 €',
                description:
                  'Tires cruixents de pit de pollastre en arrebossat daurat i lleuger.',
                tags: ['Gluten'],
                imageKey: 'croquetasDish',
                image: RESTAURANT_INFO.images.croquetasDish,
              },
              {
                id: 'pa-amb-tomaquet',
                name: 'Pa amb Tomàquet',
                price: '3,50 €',
                description:
                  'Pa cruixent sucat amb tomàquet madur de penjar, oli d’oliva verge extra i sal.',
                tags: ['Vegà', 'Vegetarià', 'Gluten'],
                imageKey: 'panTomate',
                image: RESTAURANT_INFO.images.panTomate,
              },
            ],
          },
          {
            id: 'horta',
            label: 'De l’Hort',
            subtitle: 'Amanides de temporada i verdures a la brasa amb salsa romesco',
            dishes: [
              {
                id: 'amanida-tomaquet',
                name: 'Amanida de Tomàquet amb Ventresca',
                price: '12,95 €',
                description:
                  'Tomàquet de temporada a talls gruixuts amb ventresca de tonyina, ceba tendra i oli verge.',
                tags: ['Sense gluten', 'Peix'],
                imageKey: 'ensaladaHorta',
                image: RESTAURANT_INFO.images.ensaladaHorta,
              },
              {
                id: 'amanida-burrata',
                name: 'Burrata amb Rúcula, Nous i Mel',
                price: '11,90 €',
                description:
                  'Burrata fresca sobre rúcula, tomàquet cherry sec, nous i vinagreta de mel i mostassa.',
                tags: ['Especialitat de la casa', 'Vegetarià', 'Sense gluten', 'Làctics', 'Fruits de closca', 'Mostassa'],
                imageKey: 'ensaladaHorta',
                image: RESTAURANT_INFO.images.ensaladaHorta,
                featured: true,
              },
              {
                id: 'parrillada-verdures',
                name: 'Graellada de Verdures amb Romesco',
                price: '13,90 €',
                description:
                  'Hortalisses fresques marcades a la brasa servides amb salsa romesco casolana.',
                tags: ['Vegà', 'Vegetarià', 'Sense gluten', 'Fruits de closca'],
                imageKey: 'pimientosPadron',
                image: RESTAURANT_INFO.images.pimientosPadron,
              },
            ],
          },
          {
            id: 'ous',
            label: 'Ous',
            subtitle: 'Ous estrellats de corral sobre patata tallada a mà',
            dishes: [
              {
                id: 'ous-estrellats',
                name: 'Ous Estrellats Clàssics',
                price: '10,90 €',
                description:
                  'Ous de corral de rovell melós sobre patata fregida tallada a mà al moment.',
                tags: ['Vegetarià', 'Sense gluten', 'Ous'],
                imageKey: 'chefKitchen',
                image: RESTAURANT_INFO.images.chefKitchen,
              },
              {
                id: 'ous-xistorra',
                name: 'Ous Estrellats amb Xistorra',
                price: '13,50 €',
                description:
                  'Ous de corral amb xistorra artesanal torrada i patates fregides cruixents.',
                tags: ['Sense gluten', 'Ous'],
                imageKey: 'chefKitchen',
                image: RESTAURANT_INFO.images.chefKitchen,
              },
              {
                id: 'ous-pernil',
                name: 'Ous Estrellats amb Pernil Ibèric',
                price: '17,90 €',
                description:
                  'Ous estrellats sobre patata natural coronats amb làmines de pernil ibèric de gla.',
                tags: ['Especialitat de la casa', 'Sense gluten', 'Ous'],
                imageKey: 'chefKitchen',
                image: RESTAURANT_INFO.images.chefKitchen,
                featured: true,
              },
              {
                id: 'ous-foie',
                name: 'Ous Estrellats amb Foie',
                price: '16,95 €',
                description:
                  'Ous de corral sobre llit de patata amb daus de foie marcat a la plantxa.',
                tags: ['Sense gluten', 'Ous'],
                imageKey: 'chefKitchen',
                image: RESTAURANT_INFO.images.chefKitchen,
              },
            ],
          },
          {
            id: 'arrossos',
            label: 'Arrossos i Pasta',
            subtitle: 'Gra bomba en fumet de roca, risottos mantecats i pasta fresca al moment',
            dishes: [
              {
                id: 'arros-gamba-vermella',
                name: 'Arròs Sec de Gamba Vermella i Cranc Blau',
                price: '23 €',
                condition: 'Condicions: Preu per persona · Mínim 2 persones (46 € paella completa)',
                description:
                  'Arròs bomba cuit en fumet intens de roca amb gamba vermella de Palamós, cranc blau i socarrat a la brasa d’alzina.',
                tags: ['Especialitat de la casa', 'Sense gluten', 'Crustacis', 'Mol·luscs', 'Peix'],
                imageKey: 'seafoodRice',
                image: RESTAURANT_INFO.images.seafoodRice,
                featured: true,
              },
              {
                id: 'paella-marisc',
                name: 'Paella de Marisc',
                price: '21,00 €',
                description:
                  'Arròs bomba cuit en fumet intens de roca amb gambes, musclos i calamar de costa.',
                tags: ['Especialitat de la casa', 'Sense gluten', 'Crustacis', 'Mol·luscs', 'Peix'],
                imageKey: 'seafoodRice',
                image: RESTAURANT_INFO.images.seafoodRice,
                featured: true,
              },
              {
                id: 'arros-negre',
                name: 'Arròs Negre de Calamar',
                price: '17,90 €',
                description:
                  'Sofregit pausat de ceba caramel·litzada, tinta natural de calamar i allioli suau.',
                tags: ['Especialitat de la casa', 'Sense gluten', 'Mol·luscs', 'Peix'],
                imageKey: 'fideua',
                image: RESTAURANT_INFO.images.fideua,
                featured: true,
              },
              {
                id: 'risotto-boletus',
                name: 'Risotto de Boletus i Foie',
                price: '14,90 €',
                description:
                  'Arròs cremós mantecat amb bolets de temporada, làmines de foie micuit i parmesà curat.',
                tags: ['Sense gluten', 'Làctics'],
                imageKey: 'bacalao',
                image: RESTAURANT_INFO.images.bacalao,
              },
              {
                id: 'espaguetis-frutti',
                name: 'Espaguetis Frutti di Mare',
                price: '13,90 €',
                description:
                  'Pasta al dente saltejada al moment amb marisc fresc, all tendre, julivert i vi blanc.',
                tags: ['Gluten', 'Crustacis', 'Mol·luscs'],
                imageKey: 'lubina',
                image: RESTAURANT_INFO.images.lubina,
              },
            ],
          },
          {
            id: 'carns',
            label: 'Carns',
            subtitle: 'Talls seleccionats a la brasa d’alzina, xai de pastura i foie a la plantxa',
            dishes: [
              {
                id: 'entrecot-vedella',
                name: 'Entrecot de Vedella a la Brasa (250 g)',
                price: '20,50 €',
                description:
                  'Tall seleccionat marcat a la brasa d’alzina amb guarnició de temporada.',
                tags: ['Sense gluten'],
                imageKey: 'chefKitchen',
                image: RESTAURANT_INFO.images.chefKitchen,
                featured: true,
              },
              {
                id: 'mitjana-vedella',
                name: 'Mitjana de Vedella a la Brasa (1 kg)',
                price: '52,00 €',
                description:
                  'Peça madurada d’un quilo a la brasa viva per compartir al centre de la taula.',
                tags: ['Especialitat de la casa', 'Sense gluten'],
                imageKey: 'chefKitchen',
                image: RESTAURANT_INFO.images.chefKitchen,
              },
              {
                id: 'filet-bou',
                name: 'Filet de Bou a la Brasa',
                price: '22,90 €',
                description:
                  'Peça magra i tendra rostida al punt desitjat sobre brasa d’alzina.',
                tags: ['Sense gluten'],
                imageKey: 'chefKitchen',
                image: RESTAURANT_INFO.images.chefKitchen,
              },
              {
                id: 'filet-bou-foie',
                name: 'Filet de Bou amb Foie i Ceba Caramel·litzada',
                price: '32,90 €',
                description:
                  'Filet de bou filetejat, coronat amb medalló de foie a la plantxa i ceba confitada.',
                tags: ['Especialitat de la casa', 'Sense gluten'],
                imageKey: 'chefKitchen',
                image: RESTAURANT_INFO.images.chefKitchen,
              },
              {
                id: 'costelles-xai',
                name: 'Costelles i Mitjanes de Xai a la Brasa',
                price: '20,90 €',
                description:
                  'Tall tendre de xai marcat a la graella amb all i julivert i sal marina.',
                tags: ['Sense gluten'],
                imageKey: 'chefKitchen',
                image: RESTAURANT_INFO.images.chefKitchen,
                featured: true,
              },
              {
                id: 'hamburguesa-trencadis',
                name: 'Hamburguesa Can Trencadis',
                price: '14,80 €',
                description:
                  'Vedella seleccionada amb formatge de cabra, pebrot del piquillo, ceba caramel·litzada i mel.',
                tags: ['Gluten', 'Làctics'],
                imageKey: 'chefKitchen',
                image: RESTAURANT_INFO.images.chefKitchen,
              },
              {
                id: 'foie-planxa',
                name: 'Foie a la Plantxa amb Ceba Caramel·litzada',
                price: '16,80 €',
                description:
                  'Escalop de foie fresc marcat al ferro viu amb reducció dolça de ceba.',
                tags: ['Sense gluten'],
                imageKey: 'chefKitchen',
                image: RESTAURANT_INFO.images.chefKitchen,
              },
            ],
          },
          {
            id: 'mar',
            label: 'Del Mar',
            subtitle: 'Peix de llotja a la planxa, pop gallec i marisc de costa',
            dishes: [
              {
                id: 'llobarro-planxa',
                name: 'Llobarro a la Planxa amb Verdures',
                price: '17,95 €',
                description:
                  'Filets de llobarro de llotja marcats al ferro amb verdures escalivades a la brasa.',
                tags: ['Sense gluten', 'Peix'],
                imageKey: 'lubina',
                image: RESTAURANT_INFO.images.lubina,
              },
              {
                id: 'bacalla-gratinat',
                name: 'Bacallà Gratinat amb Allioli de Taronja',
                price: '19,00 €',
                description:
                  'Llom de bacallà dessalat al punt, gratinat amb allioli suau de taronja amarga.',
                tags: ['Especialitat de la casa', 'Sense gluten', 'Peix', 'Ous'],
                imageKey: 'bacalao',
                image: RESTAURANT_INFO.images.bacalao,
              },
              {
                id: 'pop-allet',
                name: 'Pop Gallec a l’Allet amb Patata',
                price: '19,90 €',
                description:
                  'Tentacle de pop cuit al punt i saltejat amb all daurat sobre parmentier de patata.',
                tags: ['Especialitat de la casa', 'Sense gluten', 'Mol·luscs', 'Làctics'],
                imageKey: 'octopusDish',
                image: RESTAURANT_INFO.images.octopusDish,
                featured: true,
              },
              {
                id: 'gambes-planxa',
                name: 'Gambes a la Planxa',
                price: '21,95 €',
                description:
                  'Gambes fresques marcades al ferro amb escates de sal marina i oli d’oliva.',
                tags: ['Sense gluten', 'Crustacis'],
                imageKey: 'seafoodRice',
                image: RESTAURANT_INFO.images.seafoodRice,
                featured: true,
              },
              {
                id: 'tellines-allet',
                name: 'Tellines a l’Allet',
                price: '13,90 €',
                description:
                  'Tellines fresques saltejades ràpidament amb all laminat, julivert i vi blanc.',
                tags: ['Sense gluten', 'Mol·luscs'],
                imageKey: 'seafoodRice',
                image: RESTAURANT_INFO.images.seafoodRice,
              },
              {
                id: 'calamar-planxa',
                name: 'Calamar a la Planxa amb Ceba Caramel·litzada',
                price: '11,95 €',
                description:
                  'Calamar sencer fresc marcat al ferro sobre llit dolç de ceba confitada.',
                tags: ['Sense gluten', 'Mol·luscs'],
                imageKey: 'calamares',
                image: RESTAURANT_INFO.images.calamares,
              },
              {
                id: 'musclos-vapor',
                name: 'Musclos al Vapor',
                price: '9,95 €',
                description:
                  'Musclos de roca oberts al vapor al moment amb llimona fresca i llorer.',
                tags: ['Sense gluten', 'Mol·luscs'],
                imageKey: 'seafoodRice',
                image: RESTAURANT_INFO.images.seafoodRice,
              },
            ],
          },
          {
            id: 'postres-celler',
            label: 'Postres i Celler',
            subtitle: 'Rebosteria casolana, vermut mediterrani i vins DO catalans',
            dishes: [
              {
                id: 'mel-i-mato',
                name: 'Mel i Mató',
                price: '5,10 €',
                description:
                  'Mató artesà de Montserrat servit amb mel natural de romaní i nous.',
                tags: ['Vegetarià', 'Sense gluten', 'Làctics'],
                imageKey: 'mato',
                image: RESTAURANT_INFO.images.mato,
              },
              {
                id: 'brownie-gelat',
                name: 'Brownie de Xocolata amb Gelat de Vainilla',
                price: '7,50 €',
                description:
                  'Brownie càlid de cacau pur servit amb bola cremosa de gelat de vainilla.',
                tags: ['Vegetarià', 'Gluten', 'Làctics', 'Ous'],
                imageKey: 'cremaDessert',
                image: RESTAURANT_INFO.images.cremaDessert,
              },
              {
                id: 'pastis-formatge',
                name: 'Pastís de Formatge Artesà',
                price: '7,20 €',
                description:
                  'Pastís cremós enfornat al punt sobre base cruixent.',
                tags: ['Vegetarià', 'Gluten', 'Làctics', 'Ous'],
                imageKey: 'cheesecakeDish',
                image: RESTAURANT_INFO.images.cheesecakeDish,
                featured: true,
              },
              {
                id: 'crema-catalana',
                name: 'Crema Catalana Cremada',
                price: '6,95 €',
                description:
                  'Recepta tradicional perfumada amb pell de llimona i canyella, caramel·litzada a l’instant.',
                tags: ['Especialitat de la casa', 'Sense gluten', 'Làctics', 'Ous'],
                imageKey: 'cremaDessert',
                image: RESTAURANT_INFO.images.cremaDessert,
                featured: true,
              },
              {
                id: 'gelat-variat',
                name: 'Gelat Sabors Variats (2 boles)',
                price: '5,95 €',
                description:
                  'Dues boles a escollir entre xocolata, maduixa, vainilla o llimona.',
                tags: ['Vegetarià', 'Làctics'],
                imageKey: 'mato',
                image: RESTAURANT_INFO.images.mato,
              },
              {
                id: 'vermut-negre',
                name: 'Vermut Negre de la Casa',
                price: '4,50 €',
                description:
                  'Maceració mediterrània servida amb pell de taronja i oliva.',
                tags: ['Sulfits'],
                imageKey: 'vermut',
                image: RESTAURANT_INFO.images.vermut,
              },
              {
                id: 'vins-do',
                name: 'Vins DO Penedès / DO Montsant',
                price: '5,50 €',
                condition: 'Format: 5,50 € copa · 24,00 € ampolla',
                description:
                  'Selecció de vins catalans blancs, negres i Cava Brut Nature.',
                tags: ['Sulfits'],
                imageKey: 'cellarWineVermut',
                image: RESTAURANT_INFO.images.cellarWineVermut,
              },
            ],
          },
        ],
      },
      space: {
        heading: 'L’Espai i Barra',
        kicker: 'L’Espai',
        titleStart: 'Terrassa a la rambla,',
        titleItalic: 'sala càlida i barra viva.',
        description:
          'A la Rambla del Poblenou, tria l’ambient que encaixa amb el teu moment: calma acústica a la sala per a reunions, sol i plàtans a la terrassa o barra directa a la cuina vista.',
        captionOctopus: 'Sala interior mediterrània de Can Trencadis amb taules de fusta i llum càlida',
        captionDessert: 'Crema catalana cremada al ferro, celler i cafè de sobretaula',
        barKicker: 'Vermut i Barra',
        barTitle: 'El bar',
        barDesc: 'Vermut negre macerat a casa, sifó artesà i tapes acabades de sortir del passi davant la rambla.',
        barCta: 'Veure a La Carta',
        cellarKicker: 'Vins i Caves DO',
        cellarTitle: 'La bodega',
        cellarDesc: 'Selecció de petits cellers del Penedès, Montsant, Priorat i Cava Brut Nature per maridar el teu arròs.',
        cellarCta: 'Explorar celler',
      },
      testimonials: {
        heading: 'Ressenyes Reals',
        kicker: 'Ressenyes Verificades a Google',
        titleStart: 'Ressenyes reals',
        titleItalic: 'a la Rambla del Poblenou.',
        googleLabel: 'Ressenyes a Google',
        summaryCaption: 'Més de 550 ressenyes verificades a Google',
        googleLink: 'Llegir totes o deixar una opinió a Google Maps',
        ctaNote: 'Reserva taula en menys d’un minut i indica si vols deixar el teu arròs preparat.',
        ctaBtn: 'Reservar la meva experiència',
        items: [
          {
            id: 'david-ruiz',
            author: 'David Ruiz Marco',
            initial: 'D',
            avatarBg: '#1A73E8',
            isLocalGuide: true,
            subtitle: 'Local Guide, 52 ressenyes, Fa 3 mesos',
            originalLangLabel: 'Original en català',
            quote:
              '«Hem menjat molt bé! Per menys de 20 € el menú ofereix una relació qualitat-preu excel·lent. Tot el que vam demanar estava molt bo, des de l’amanida i les gambes arrebossades fins a les costelles amb puré.»',
          },
          {
            id: 'ximena-arriaga',
            author: 'Ximena Arriaga Rubio',
            initial: 'X',
            avatarBg: '#A84A2E',
            isLocalGuide: true,
            subtitle: 'Local Guide, 15 ressenyes, Fa 2 mesos',
            originalLangLabel: 'Original en castellà',
            quote:
              '«Experiència increïble! Molt bon servei i el menjar deliciós. El personal és excel·lent, sobretot en Santi, en Shan i en Patrick :) recomano 10/10.»',
          },
          {
            id: 'estefania-jaldo',
            author: 'Estefanía Jaldo',
            initial: 'E',
            avatarBg: '#4E5D4B',
            isLocalGuide: false,
            subtitle: '7 ressenyes, Fa 2 setmanes',
            originalLangLabel: 'Original en castellà',
            quote:
              '«Ha estat una experiència boníssima! El menjar espectacular, molt bo, l’atenció del nostre cambrer Santi, immillorable, i molt bon ambient. Recomanable 100%, ens hi van portar uns familiars d’aquí en la nostra visita a Barcelona i ha estat un gran encert.»',
          },
          {
            id: 'maria-kanevskaya',
            author: 'Maria Kanevskaya',
            initial: 'M',
            avatarBg: '#7B5E57',
            isLocalGuide: false,
            subtitle: '5 ressenyes, Fa 3 mesos',
            originalLangLabel: 'Original en anglès',
            quote:
              '«Tot estava absolutament deliciós! Vam demanar el menú del dia i vam gaudir moltíssim de cada plat: la sopa era excel·lent, el principal estava preparat a la perfecció i les postres van ser un final meravellós. Gran qualitat, racions generoses i una relació qualitat-preu fantàstica!»',
          },
        ],
      },
      visit: {
        heading: 'Vine a veure’ns',
        hoursInline: "41°23'56\"N, 02°12'13\"E · Dimarts a Diumenge 13:00–16:00 / 20:00–23:30",
        kicker: 'Ubicació i Reserves',
        titleStart: 'Reserva la teva taula',
        titleItalic: 'a la Rambla del Poblenou.',
        poeticLead:
          'Taula a sala o sota els plàtans de la Rambla del Poblenou, 88. Sense comissions ni intermediaris: reserva directe i aparta el teu arròs perquè surti a taula puntualment.',
        mapsCta: 'Obrir ubicació a Google Maps',
        formKicker: 'Reserva directa de taula',
        formTitle: 'Prepara la teva visita',
        copyAddressBtn: 'Copiar',
        copyAddressAria: 'Copiar adreça al portapapers',
        copyAddressDone: 'Adreça copiada: Rambla del Poblenou, 88',
        statusOpen: 'Obert ara',
        statusClosed: 'Tancat ara',
        statusTooltip: 'Dimarts a Diumenge, 13:00–16:00 i 20:00–23:30. Dilluns tancat.',
        weekdays: {
          lunes: 'Dilluns',
          martes: 'Dimarts',
          miercoles: 'Dimecres',
          jueves: 'Dijous',
          viernes: 'Divendres',
          sabado: 'Dissabte',
          domingo: 'Diumenge',
        },
      },
      booking: {
        heading: 'Reserva la teva taula',
        modalTitle: 'Reserva la teva taula',
        closeModal: 'Tancar finestra de reserva',
        tabTable: 'Reservar taula',
        guestsLabel: 'Comensals',
        dateLabel: 'Data',
        shiftTableLabel: 'Servei',
        zoneLabel: 'Ubicació preferida',
        zones: ['Sala interior', 'Terrassa a la Rambla', 'Barra'],
        preOrderRiceTitle: 'Pre-encarregar Arròs sec de gamba vermella (46 € · mín. 2 pers.)',
        preOrderRiceDesc:
          'Si ho desitges, encenem el fons de roca amb antelació perquè l’arròs surti al punt en arribar.',
        nameLabel: 'Nom',
        namePlaceholder: 'El teu nom',
        phoneLabel: 'Telèfon',
        phonePlaceholder: 'Número de telèfon',
        phoneHint: 'Tria el teu país i escriu el número sense prefix. El prefix s’afegeix automàticament. Mínim 6 dígits, màxim 15.',
        notesLabel: 'Al·lèrgies o comentaris',
        notesOptional: '(opcional)',
        notesPlaceholder: 'Intoleràncies, cotxet o preferència de taula...',
        submitTable: 'Sol·licitar taula',
        submittingBtn: 'Enviant...',
        trustNote: 'Reserva directa sense pagament previ ni intermediaris. Cancel·lació gratuïta.',
        errDate: 'Tria una data vàlida a partir d’avui.',
        errName: 'Indica un nom de contacte per preparar la sol·licitud.',
        errPhone: 'Introdueix un telèfon vàlid (6 a 15 dígits; inclou + o 00 si tries prefix manual).',
        confirmBadge: 'Sol·licitud registrada · Ref.',
        confirmTitleTable: 'Sol·licitud preparada per a la teva taula',
        confirmBody:
          'Recorda que la reserva queda confirmada quan el restaurant respongui per WhatsApp o telèfon.',
        summaryGuest: 'Titular',
        summaryDate: 'Data i torn',
        summaryAddress: 'Adreça del local',
        summaryRiceAddon: 'Arròs pre-encarregat',
        summaryNotes: 'Observacions',
        riceReservedValue: 'Arròs sec de gamba vermella (46 € · mín. 2 pers.)',
        guestsLabelSummary: 'Comensals',
        openMapsBtn: 'Obrir ruta a Google Maps',
        addReminderBtn: 'Afegir recordatori (.ics)',
        reminderSavedBtn: 'Recordatori descarregat',
        reminderTitleTable: 'Taula a Can Trencadis',
        modifyBtn: 'Modificar dades',
        guestsUnit: 'persones',
        shiftLunch: 'Dinar',
        shiftDinner: 'Sopar',
        timeLabel: 'Hora',
        guestsSelectLabel: 'Comensals',
        largeGroupOption: 'Més de 12 persones',
        largeGroupHint: 'Per a grups de més de 12 persones, truca directament al',
        whatsappBtn: 'Confirmar per WhatsApp',
        callBtn: 'Trucar 934 50 89 78',
        confirmNotice: 'La reserva queda confirmada en rebre resposta del restaurant per WhatsApp o telèfon. Si és per avui, truca al 934 50 89 78.',
        confirmFallback: 'També ens pots contactar al',
        privacyPrefix: 'Accepto la',
        privacyLink: 'política de privacitat',
        termsPrefix: 'i les',
        termsLink: 'condicions de reserva',
        marketingOptIn: 'Vull rebre novetats de temporada (opcional).',
        cancelPolicy: 'Temps de cortesia de 15 minuts. Cancel·lació o modificació gratuïta avisant com a mínim 3 hores abans.',
        emailLabel: 'Correu electrònic',
        errEmailReq: 'Introdueix un correu electrònic vàlid.',
        errMondayClosed: 'Can Trencadís tanca els dilluns per descans del personal. Tria de dimarts a diumenge.',
        errHolidayClosed: 'Aquesta data correspon a un festiu tancat. Tria un altre dia o truca al 934 50 89 78.',
        errPhoneReq: 'Introdueix un telèfon vàlid (6 a 15 dígits; inclou + o 00 si tries prefix manual).',
        errDateRange: 'Tria una data entre avui i d’aquí a 60 dies.',
        errPrivacy: 'Cal acceptar la política de privacitat abans d’enviar.',
        errLargeGroup: 'Per a més de 12 persones truca directament al 934 50 89 78.',
        errTime: 'Tria una hora vàlida dins del torn.',
        errRateLimit: 'Espera uns segons abans d’enviar una nova sol·licitud.',
        errSubmit: 'No s’ha pogut registrar al servidor ara mateix. Pots confirmar directament per WhatsApp o trucant al 934 50 89 78.',
        rgpdSummary: 'Responsable: Can Trencadis · Finalitat: gestió de la reserva i comunicacions associades · Més informació:',
      },
      contactForm: {
        errName: 'Indica el teu nom complet.',
        errEmail: 'Introdueix un correu electrònic vàlid.',
        errPhone: 'Introdueix un telèfon vàlid (6 a 15 dígits; inclou + o 00 si tries prefix manual).',
        errMsg: 'Escriu breument el motiu de la consulta.',
        errPrivacy: 'Cal acceptar la política de privacitat.',
        errRateLimit: 'Espera uns segons abans d’enviar un altre missatge.',
        toastSent: 'Consulta enviada correctament al nostre equip.',
        confirmBody: 'Hem rebut la teva consulta al correu de recepció. Et respondrem al més aviat possible.',
        errSubmit: 'No s’ha pogut enviar la consulta ara mateix. Pots contactar directament per WhatsApp o trucant al 934 50 89 78.',
        waName: 'Nom',
        waMsg: 'Missatge',
      },
      visitPage: {
        pageTitle: 'Visita i Reserves · Can Trencadis, Poblenou',
        pageDescription:
          'Horaris, com arribar a Rambla del Poblenou, 88, Barcelona i reserva directa sense comissions a Can Trencadis. Reserva taula!',
        hoursTitle: 'Horaris de cuina i sala',
        transportTitle: 'Com arribar en transport públic',
        transportBefore: 'Som a cinc minuts a peu de les parades de metro',
        transportAnd: 'i',
        transportAfter:
          ', i a dues illes de la platja del Bogatell. Línies d’autobús H14, V27 i 192 amb parada a Rambla del Poblenou, i estacions de Bicing a l’altura del carrer Pujades i Pere IV.',
        mapTitle: 'Mapa d’ubicació de Can Trencadis a la Rambla del Poblenou, 88',
        mapConsentKicker: 'Privacitat · Google Maps',
        mapConsentTitle: 'Rambla del Poblenou, 88 · 08005 Barcelona',
        mapConsentDesc: 'Per protegir la teva privacitat, el mapa interactiu de Google només es carrega quan el sol·licitis.',
        mapConsentBtn: 'Carregar mapa interactiu',
        mapExternalBtn: 'Obrir a Google Maps',
      },
      gallery: {
        kicker: 'Sala, Brasa i Plat',
        title: 'Galeria del local i cuina',
        lead: 'Fotografies reals de la nostra sala a la Rambla del Poblenou, els arrossos a la paella i el peix de llotja. Toca qualsevol imatge per ampliar-la.',
        cta: 'Veure història i equip',
        capFish: 'Llobarro de llotja a la planxa',
      },
      faq: {
        kicker: 'Respostes Ràpides',
        title: 'Preguntes freqüents',
        q1: 'Com arribar a Can Trencadis en metro o on aparcar a prop de Rambla del Poblenou, 88?',
        a1: 'Estem a cinc minuts a peu de les parades de metro L4 Poblenou i Llacuna, amb estacions de Bicing al carrer Pujades i pàrquings públics propers a Pallars i Rambla del Poblenou.',
        q2: 'Teniu opcions sense gluten, vegetarianes i carta d\'al·lèrgens oficial?',
        a2: 'Sí. Els nostres arrossos en paella, peixos de llotja i carns a la brasa s\'elaboren sense gluten i disposem de filtre interactiu amb els 14 al·lèrgens oficials (Reglament UE 1169/2011) a La Carta.',
        q3: 'Quin és el temps de cortesia de la reserva i feu entrega a domicili?',
        a3: 'Mantenim la taula reservada fins a 15 minuts de cortesia. No fem entrega a domicili ni servei per emportar: tots els arrossos i brases se serveixen al moment a sala o terrassa.',
        q4: 'Organitzeu dinars d\'empresa del 22@ o celebracions familiars en grup?',
        a4: 'Sí. Disposem de taules llargues en sala interior per a celebracions i grups. Pots escriure\'ns des de la secció Contacte o trucar-nos al 934 50 89 78.',
      },
      eventsPage: {
        pageTitle: 'Esdeveniments i Grups · Can Trencadis, Poblenou',
        pageDescription: 'Dinars d’empresa al 22@, celebracions familiars i menús de grup des de 37,50 € a Can Trencadis, Barcelona. Demana pressupost!',
        kicker: 'Grups, Celebracions i Empreses',
        title: 'Taules llargues i menús a mida al Poblenou',
        subtitle:
          'Organitzem dinars d’equip del districte 22@, aniversaris familiars i sopars amb menú tancat d’arrossos i brasa d’alzina. Tracte directe amb cuina i sala.',
        requestBtn: 'Sol·licitar pressupost',
        callBtn: 'Trucar 934 50 89 78',
        spacesHeading: 'Tres ambients per al vostre grup',
        space1Kicker: 'Sala Interior',
        space1Title: 'Menjador principal amb acústica cuidada',
        space1Desc:
          'Taules configurables per a dinars d’empresa, presentacions discretes i trobades familiars sense presses.',
        space1Cap:
          'Aforament orientatiu en sala interior: fins a 36 comensals en taula configurable (confirmació directa segons data).',
        space2Kicker: 'Terrassa a la Rambla',
        space2Title: 'Sota els plàtans del passeig',
        space2Desc: 'Taules exteriors per a grups de migdia i capvespres d’aperitiu o sopar a l’aire lliure.',
        space2Cap:
          'Terrassa exterior sota els plàtans: agrupació subjecta a disponibilitat del passeig (truca al 934 50 89 78).',
        space3Kicker: 'Barra i Vermut',
        space3Title: 'Recepcions de peu i aperitiu previ',
        space3Desc:
          'Trobada inicial amb vermut negre de la casa, cava Brut Nature i racions fredes abans de passar a taula.',
        space3Cap: 'Recepció prèvia a barra: pica-pica i vermut artesà abans de seure, sota reserva prèvia.',
        groupMenuKicker: 'Proposta orientativa per a grups',
        groupMenuTitle: 'Menú de Grup Can Trencadis',
        groupMenuPrice: '37,50 € / persona (IVA inclòs)',
        groupMenuDesc:
          'Inclou selecció d’entrants per compartir al centre de taula, arròs o plat principal de mar/brasa a escollir, postres casolanes i maridatge bàsic. Adaptem qualsevol plat a al·lèrgens (14 al·lèrgens UE) o opcions vegetarianes/veganes amb avís previ.',
        conditionsHeading: 'Condicions transparents per a grups',
        cond1:
          'A partir de 8–12 persones confirmem disponibilitat i proposta tancada amb el mateix restaurant, sense intermediaris.',
        cond2: 'Avís de canvis o intoleràncies: fins a 48 hores abans del servei.',
        cond3:
          'Per a grups de més de 12 comensals acordem el menú tancat, la selecció de begudes i les condicions de reserva directament per telèfon.',
        directHelpTitle: 'Coordinació directa amb sala',
        directHelpBody:
          'Explica’ns el tipus de trobada, la data i les necessitats d’al·lèrgies del vostre grup. En horari d’obertura també t’atenem immediatament per telèfon.',
        formKicker: 'Sol·licitud per a grups',
        formTitle: 'Demana disponibilitat i proposta',
        formHelp:
          'Envia la sol·licitud directament al correu del nostre equip per coordinar disponibilitat i proposta de grup. També pots contactar per WhatsApp o telèfon.',
        labelGuests: 'Nombre aproximat de persones',
        labelType: 'Tipus d’esdeveniment',
        typeCorp: 'Empresa / Districte 22@',
        typeFamily: 'Celebració familiar / Aniversari',
        typeFriends: 'Grup d’amics / Menú d’arrossos',
        typeBar: 'Aperitiu i vermut a barra',
        labelNotes: 'Al·lèrgens, espai preferit i comentaris',
        phNotes: 'Sala o terrassa, menús sense gluten o vegetarians, pressupost...',
        submitBtn: 'Enviar sol·licitud',
        errGuests: 'Indica un nombre de comensals vàlid (mínim 8 per a grups).',
        depositAlert:
          'Grups de més de 12 persones: acordem disponibilitat i condicions directament amb el restaurant. Truca al 934 50 89 78 per confirmar-ho.',
        confirmBadge: 'Sol·licitud de grup · Ref.',
        confirmTitle: 'Sol·licitud enviada per al teu esdeveniment',
        confirmBody:
          'Hem rebut la teva sol·licitud de grup al correu del restaurant. Si prefereixes atenció immediata, truca al 934 50 89 78.',
        resetBtn: 'Nova sol·licitud',
      },
      historyPage: {
        pageTitle: 'Història i Cuina · Can Trencadis, Poblenou',
        pageDescription:
          'Coneix la història de Can Trencadis a la Rambla del Poblenou, 88: brasa d’alzina, peix de llotja i equip de sala. Reserva taula!',
        kicker: 'Història, Ofici i Territori',
        title: 'Can Trencadís: ofici i barri',
        subtitle:
          'A la Rambla del Poblenou, 88 cuidem una cuina de proximitat que respecta les estacions del mar català, els productors del Baix Llobregat i el ritme pausat de barri.',
        reserveBtn: 'Reservar taula',
        menuBtn: 'Veure La Carta',
        captionKitchen: 'Brasa viva d’alzina i fons de roca al passi de cuina.',
        subhead1: 'Del trencadís artesanal a la taula del Poblenou',
        p1: 'El nom de Can Trencadís neix de la tradició arquitectònica catalana: unir fragments autèntics i aparentment modests fins a donar forma a una peça sòlida, càlida i duradora. A la nostra cuina passa exactament el mateix: cada plat parteix d’un sofregit lent de ceba i nyora, d’un fons de peix de roca bullit durant hores i de verdures collides al punt òptim.',
        p2: 'No busquem focs artificials ni menús interminables. Treballem amb peix d’ham de la llotja de Barcelona i Palamós, carns seleccionades i arròs bomba del Delta de l’Ebre que cuinem a la paella perquè mantingui el gra solt i el socarrat cruixent.',
        quote:
          '«Cuinar al Poblenou és respectar el ritme pausat de la rambla: foc pacient, bona sobretaula i cap estridència.»',
        subhead2: 'La cuina i el servei de sala',
        p3: 'Cada servei comença hores abans d’obrir les portes de la sala. En Santi, en Shan, en Patrick i tot l’equip de sala i cuina vetllen perquè l’ambient sigui proper, àgil per a un dinar de feina i serè per a un sopar sense presses sota els plàtans de la rambla.',
        p4: 'Per preservar la textura exacta dels nostres arrossos i fregits, els cuinem únicament al moment perquè els gaudeixis a la nostra sala o a la terrassa de la rambla.',
        galleryAria: 'Galeria del restaurant',
        gallerySubhead: 'Detalls de sala, brasa i sobretaula',
        galleryAlt1: 'Arròs sec de gamba vermella i cranc blau',
        galleryCap1: 'Arròs sec de gamba vermella de Palamós i cranc blau.',
        galleryAlt2: 'Sala interior de Can Trencadis',
        galleryCap2: 'Sala interior mediterrània amb taules de fusta i acústica cuidada.',
        galleryAlt3: 'Crema catalana cremada al ferro i celler',
        galleryCap3: 'Crema catalana cremada al ferro calent i vins DO.',
        teamPendingNote: 'Equip de cuina i sala de Can Trencadis · Rambla del Poblenou, 88.',
      },
      contactPage: {
        pageTitle: 'Contacte i Premsa · Can Trencadis, Poblenou',
        pageDescription:
          'Contacte directe amb Can Trencadis a la Rambla del Poblenou, 88: telèfon 934 50 89 78, WhatsApp i grups privats. Escriu-nos!',
        kicker: 'Atenció directa, Grups i Premsa',
        title: 'Parlem de la teva visita o esdeveniment',
        subtitle:
          'Resolem dubtes d’al·lèrgies alimentàries, menús tancats per a empreses i celebracions familiars, i sol·licituds de premsa o reportatges gastronòmics a Poblenou.',
        reserveBtn: 'Reservar taula',
        callBtn: 'Trucar 934 50 89 78',
        channelsTitle: 'Canals oficials del restaurant',
        channelsLead:
          'A Can Trencadis preferim el tracte directe sense centraletes automatitzades. Per a reserves del mateix dia o grups de més de 12 comensals, la via més ràpida és trucar-nos en horari d’obertura.',
        labelPhone: 'Telèfon directe:',
        labelWhatsapp: 'WhatsApp reserves:',
        labelEmail: 'Correu i premsa:',
        labelAddress: 'Adreça:',
        addressValue: 'Rambla del Poblenou, 88, 08005 Barcelona',
        groupsTitle: 'Celebracions, menús de grup i premsa',
        groupsBody:
          'El nostre menjador interior permet disposar taules llargues per a dinars d’empresa del districte tecnològic 22@, aniversaris familiars i sopars de cap de setmana amb menú d’arrossos acordat prèviament. Per a sol·licituds de fotografia o premsa gastronòmica, indica la publicació i la franja horària preferida al formulari.',
        formKicker: 'Consulta directa',
        formTitle: 'Escriu al nostre equip',
        formHelp:
          'Envia la consulta directament al correu del restaurant. Si necessites resposta immediata, també pots escriure per WhatsApp o trucar al 934 50 89 78.',
        labelName: 'Nom complet',
        phName: 'El teu nom',
        phoneOptionalLabel: 'Telèfon (opcional)',
        labelEmailField: 'Correu electrònic',
        phEmail: 'nom@exemple.cat',
        labelTopic: 'Motiu',
        topicGroup: 'Grup o esdeveniment',
        topicAllergy: 'Dubtes d’al·lèrgies',
        topicPress: 'Premsa i comunicació',
        topicGeneral: 'Consulta general',
        labelMessage: 'Missatge',
        phMessage: 'Indica data orientativa, nombre de persones o consulta...',
        privacyPrefix: 'Accepto la',
        privacyLink: 'política de privacitat',
        privacySuffix: 'per tramitar aquesta consulta.',
        marketingOptIn: 'Vull rebre novetats de temporada i esdeveniments de Can Trencadis (opcional).',
        marketingPending: 'Subscripció a novetats temporalment desactivada.',
        submitBtn: 'Enviar consulta',
        whatsappBtn: 'Obrir WhatsApp',
        emailBtn: 'Obrir correu',
        rgpdSummary: 'Responsable: Can Trencadis · Finalitat: resposta a la teva consulta i comunicacions associades · Més informació:',
      },
      legalPages: {
        aviso: {
          pageTitle: 'Avís Legal · Can Trencadis, Poblenou, Barcelona',
          pageDescription:
            'Avís legal i dades de Can Trencadis (LSSI-CE): titularitat, condicions d’ús i legislació. Consulta els detalls o reserva taula!',
          kicker: 'Informació Legal, LSSI-CE',
          title: 'Avís Legal',
          subtitle:
            'En compliment de l’article 10 de la Llei 34/2002, d’11 de juliol, de Serveis de la Societat de la Informació i de Comerç Electrònic (LSSI-CE).',
          btnPrivacy: 'Privacitat',
          btnCookies: 'Cookies',
          h1: '1. Titular del lloc web',
          liCompanyLabel: 'Denominació comercial:',
          liCompanyVal:
            'Restaurant Can Trencadis · Rambla del Poblenou, 88, Barcelona · Atenció titular i fulls de reclamació oficials disponibles a l’establiment o a través de hola@cantrencadis.com.',
          liNifLabel: 'Raó social, NIF i Registre Mercantil:',
          liNifVal:
            'PENDIENTE DE DATOS DEL TITULAR (pendent de confirmació expressa per part de la propietat abans de la publicació definitiva).',
          liAddressLabel: 'Establiment físic:',
          liAddressVal: 'Rambla del Poblenou, 88, 08005 Barcelona (Sant Martí)',
          liPhoneLabel: 'Telèfon d’atenció:',
          liEmailLabel: 'Correu electrònic:',
          liDomainLabel: 'Domini oficial:',
          h2: '2. Objecte i condicions d’accés',
          p2: 'Aquest lloc web té finalitat informativa i de gestió directa de reserves de taula al restaurant Can Trencadis. Els preus de la carta inclouen l’IVA vigent i poden estar subjectes a disponibilitat de llotja i temporada. Les reserves enviades per formulari o WhatsApp no queden confirmades automàticament fins a la resposta del nostre equip de sala.',
          h3: '3. Propietat intel·lectual i industrial',
          p3: 'Tots els textos, fotografies, disseny gràfic, codi font, logotips i estructura editorial són propietat de Can Trencadis o dels seus respectius titulars amb llicència d’ús. Queda prohibida la reproducció o distribució comercial sense autorització expressa.',
          h4: '4. Enllaços externs i responsabilitat',
          p4: 'El lloc inclou enllaços externs únicament cap a Google Maps i WhatsApp per facilitar la localització del local i la comunicació directa amb el restaurant. Can Trencadis no es responsabilitza de les polítiques de serveis externs un cop l’usuari surt d’aquest domini.',
          h5: '5. Legislació aplicable i jurisdicció',
          p5: 'Aquest Avís Legal es regeix per la normativa espanyola vigent. Per a qualsevol controvèrsia derivada de l’ús del lloc web, les parts se sotmeten als jutjats i tribunals de la ciutat de Barcelona.',
        },
        privacidad: {
          pageTitle: 'Política de Privacitat · Can Trencadis, Barcelona',
          pageDescription:
            'Política de privacitat RGPD de Can Trencadis: tractament de dades per a reserves i consultes. Consulta la informació o reserva!',
          kicker: 'RGPD (UE) 2016/679 i LOPDGDD 3/2018',
          title: 'Política de Privacitat',
          subtitle:
            'Can Trencadis tracta les teves dades exclusivament per gestionar sol·licituds de taula i consultes enviades directament per l’usuari.',
          btnLegal: 'Avís Legal',
          btnCookies: 'Cookies',
          h1: '1. Responsable del tractament',
          p1Prefix: 'Restaurant Can Trencadis (titular fiscal i NIF: PENDIENTE DE DATOS DEL TITULAR), situat a Rambla del Poblenou, 88, 08005 Barcelona · Telèfon:',
          p1Mid: '· Correu de privacitat:',
          h2: '2. Finalitat del tractament i gestió de formularis',
          p2Prefix:
            'Tractem les dades facilitades (nom, telèfon, correu electrònic, data, torn i notes d’al·lèrgies) per gestionar reserves de taula, consultes i peticions de grup. Els formularis envien la sol·licitud a la bústia del restaurant mitjançant Formbase (formbase.dev) com a encarregat del tractament; opcionalment pots confirmar via WhatsApp o desar un recordatori local al teu calendari (',
          p2End: '). No venem ni cedim dades a tercers publicitaris.',
          h3: '3. Base jurídica, comunicacions i conservació',
          p3: 'La base legal és l’aplicació de mesures precontractuals per gestionar la reserva o consulta (art. 6.1.b RGPD) i el consentiment exprés en acceptar la privacitat o la casella opcional de novetats comercials (art. 6.1.a RGPD), revocable en qualsevol moment. Les dades es conserven només el temps necessari per atendre el servei i complir les obligacions legals aplicables.',
          h4: '4. Drets de les persones usuàries',
          p4Prefix:
            'Pots exercir en qualsevol moment els drets d’accés, rectificació, supressió, limitació, oposició i portabilitat escrivint a',
          p4End: ', així com presentar una reclamació davant l’Agència Espanyola de Protecció de Dades (aepd.es).',
        },
        cookies: {
          pageTitle: 'Política de Cookies · Can Trencadis, Barcelona',
          pageDescription:
            'Política de cookies de Can Trencadis: preferències tècniques i analítica opcional. Configura el consentiment o reserva taula!',
          kicker: 'Transparència digital, sense rastreig',
          title: 'Política de Cookies',
          subtitle:
            'Aquest lloc web prioritza la privacitat i només fa servir emmagatzematge tècnic imprescindible. Pots consultar i gestionar en qualsevol moment les teves preferències per categories des del nostre tauler de configuració.',
          btnLegal: 'Avís Legal',
          btnPrivacy: 'Privacitat',
          h1: '1. Emmagatzematge tècnic imprescindible',
          p1Before:
            'Per recordar únicament l’idioma escollit (Català, Español o English) i desar la teva elecció de consentiment, el web fa servir l’emmagatzematge local del navegador (',
          p1Mid: 'amb les claus',
          p1After: '). Aquestes dades no s’envien a servidors de tercers ni identifiquen la persona usuària.',
          h2: '2. Categories de consentiment i analítica opcional',
          p2Before: 'El nostre bàner i gestor de cookies et permet configurar quatre categories independents (Necessàries, Preferències, Analítica i Màrqueting). Les mètriques agregades d’ús (',
          p2After:
            ') només s’activen respectant el teu consentiment sense crear perfils comercials.',
          h3: '3. Contingut incrustat de tercers',
          p3Before: 'A la pàgina',
          p3Link: 'Visita i Reserves',
          p3After:
            'es mostra un mapa incrustat de Google Maps perquè puguis consultar la ubicació exacta del restaurant. En interactuar amb aquest mapa o en prémer els enllaços de Google Maps i WhatsApp, s’apliquen les polítiques pròpies d’aquests serveis externs.',
          prefsKicker: 'Control en temps real',
          prefsTitle: 'Estat actual de les teves preferències',
          prefsDesc: 'Pots revisar, modificar o revocar en un sol clic qualsevol consentiment opcional.',
          statusLabel: 'Estat actual:',
          openPrefsBtn: 'Configurar preferències',
          revokeBtn: 'Revocar consentiment',
        },
      },
      footer: {
        claim:
          'Cuina mediterrània de mercat a la Rambla del Poblenou, 88. Arrossos a la brasa, peix de llotja i celler català.',
        colJourney: 'Navegació',
        colLocation: 'Ubicació i Contacte',
        colHours: 'Horaris',
        googleRatingBadge: '4,9 / 5 · 550+ ressenyes a Google',
        reservations: 'Reserves',
        theBar: 'El bar',
        theCellar: 'La bodega',
        hoursTueSun: 'Dimarts – Diumenge',
        hoursLunch: 'Dinar: 13:00 – 16:00',
        hoursDinner: 'Sopar: 20:00 – 23:30',
        hoursClosed: 'Dilluns: Tancat per descans',
        legalNotice: 'Avís Legal',
        privacyNotice: 'Política de Privacitat',
        cookiesNotice: 'Política de Cookies',
        bookingTermsNotice: 'Condicions de Reserva',
        accessibilityNotice: 'Accessibilitat',
        cookiePrefsBtn: 'Galetes',
        vatNote: 'Preus amb IVA inclòs · Reserves directes sense intermediaris',
        rights: 'Can Trencadis · Rambla del Poblenou, 88 · Barcelona',
        creditPrefix: 'Disseny i desenvolupament:',
        shareBtn: 'Compartir',
        shareAria: 'Compartir Can Trencadis',
        shareDone: 'Enllaç de Can Trencadis copiat al portapapers',
        reviewsTitle: 'Qualificacions i Reconeixements',
        googleReviews: '4,9 / 5 · Més de 550 ressenyes',
        tripAdvisorBadge: "4,5 / 5 · Travellers' Choice",
        theForkBadge: '9/10 · 117 ressenyes a TheFork',
      },
      notFound: {
        title: 'Pàgina no trobada · Can Trencadis, Barcelona',
        description:
          'No hem trobat aquesta pàgina a Can Trencadis. Torna a l’inici, consulta la nostra carta o reserva taula ara!',
        kicker: 'Error 404, Rambla del Poblenou, 88',
        heading: 'Aquesta taula no és aquí',
        subtitle:
          'L’adreça que cerques ha canviat o no existeix. T’esperem a l’inici o directament a la nostra carta d’arrossos i tapes.',
        btnHome: 'Tornar a l’inici',
        btnMenu: 'Veure La Carta',
        btnReserve: 'Reservar taula',
      },
      offline: {
        kicker: 'Sense connexió a Internet',
        heading: 'Sembla que has perdut la connexió',
        subtitle: 'Comprova la xarxa Wi-Fi o les dades mòbils i torna a provar. Mentrestant, aquí tens les nostres dades directes.',
        retryBtn: 'Tornar a carregar',
        infoTitle: 'Dades essencials de Can Trencadis',
      },
      reservarPage: {
        pageTitle: 'Reservar taula · Can Trencadis, Rambla del Poblenou, 88',
        pageDescription:
          'Reserva taula en línia a Can Trencadis (Rambla del Poblenou, 88, Barcelona): sala interior, terrassa o barra sense comissions.',
        kicker: 'Reserva Online · Sense comissions',
        h1: 'Reservar taula',
        subtitle:
          'Tria dia, torn, nombre de comensals i zona preferida (sala, terrassa o barra) en menys d’un minut.',
        policyNote:
          'Cortesia de 15 minuts, cancel·lació gratuïta avisant 3 h abans i encàrrec previ opcional d’arròs de gamba vermella.',
      },
      graciasPage: {
        pageTitle: 'Gràcies. La vostra taula us espera · Can Trencadis, Barcelona',
        pageDescription: 'Hem rebut la teva sol·licitud de reserva a Can Trencadis, Rambla del Poblenou, 88.',
        kicker: 'Rambla del Poblenou, 88 · Barcelona',
        h1: 'Gràcies. La vostra taula us espera.',
        subtitle: 'Hem rebut la vostra sol·licitud. En breu us confirmem per telèfon o WhatsApp.',
        greetingNamed: 'Gràcies, {name}.',
        subtitleNamed:
          'La vostra taula ja està apuntada. Encenem la brasa d’alzina amb calma i us esperem a la Rambla del Poblenou.',
        policyNotice: 'Cortesia de 15 minuts i cancel·lació gratuïta avisant amb un mínim de 3 hores.',
        btnHome: 'Tornar a l’inici',
        btnMenu: 'Veure la carta',
        summaryTitle: 'Resum de la sol·licitud',
        directHeading: 'Atenció directa · Rambla del Poblenou, 88',
        btnCall: 'Trucar al 934 50 89 78',
        btnMaps: 'Obrir a Google Maps',
      },
      floating: {
        cookieSettings: 'Configuració de galetes',
        orderOpen: 'Veure selecció de comanda',
        audioMute: 'Silenciar ambient sonor',
        audioUnmute: 'Activar ambient sonor',
        scrollTop: 'Tornar amunt',
        actionsLabel: 'Accions ràpides',
        leftLabel: 'Ajustos i comanda',
        cookieClose: 'Tancar configuració de galetes',
      },
      map: {
        title: 'On som · Rambla del Poblenou, 88',
        ariaLabel: 'Mapa interactiu de Can Trencadis a la Rambla del Poblenou, 88, Barcelona',
        markerLabel: 'Veure adreça i horari de Can Trencadis',
        openCard: 'Obrir targeta del local',
        closeCard: 'Tancar targeta del local',
        address: 'Rambla del Poblenou, 88, 08005 Barcelona',
        phone: '934 50 89 78',
        hours: 'Dimarts – Diumenge · 13:00–16:00 i 20:00–23:30 · Dilluns tancat',
        directions: 'Com arribar',
        call: 'Trucar',
        reserve: 'Reservar',
        fallbackNote: 'Mostrant la vista estàtica d’ubicació (mode estalvi de dades, WebGL no disponible o error de connexió).',
        attribution: 'Dades cartogràfiques © OpenStreetMap contributors · OpenFreeMap',
      },
    },
  };

  /* State */
  const state = {
    lang: 'ca',
    activeCategory: 'pica',
    isDownloadingPdf: false,
    splashActive: false,
    lastFocusedElement: null,
    orderCart: {},
    orderTrayOpen: false,
  };

  const bookingControllers = [];
  let HORARIOS_CMS = null;
  let CMS_CONTENT = null;
  const SUPPORTED_LANGS = new Set(['ca', 'es', 'en']);
  const loadedI18nLangs = {};

  /* Helpers */
  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getByPath(obj, path) {
    return path.split('.').reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : ''), obj);
  }

  function getTodayISO() {
    return getMadridDateIso();
  }

  function getDateOffsetISO(daysAhead) {
    const baseIso = getMadridDateIso();
    const parts = baseIso.split('-').map(Number);
    const utcDate = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + (Number(daysAhead) || 0)));
    return utcDate.toISOString().slice(0, 10);
  }

  function isMadridMonday(isoDate) {
    const parts = String(isoDate || '').split('-').map(Number);
    if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return false;
    return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2])).getUTCDay() === 1;
  }

  function getNextOpenBookingDateIso(startDateIso = getTodayISO()) {
    let curIso = startDateIso;
    for (let i = 0; i < 14; i++) {
      const closedHolidays = Array.isArray(RESTAURANT_CONFIG.booking.festivosCerrados)
        ? RESTAURANT_CONFIG.booking.festivosCerrados
        : [];
      if (!isMadridMonday(curIso) && !closedHolidays.includes(curIso)) {
        return curIso;
      }
      const parts = curIso.split('-').map(Number);
      const utcDate = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + 1));
      curIso = utcDate.toISOString().slice(0, 10);
    }
    return startDateIso;
  }

  const INTERNATIONAL_COUNTRIES = [
    { code: 'ES', name: 'España', prefix: '+34', placeholder: '612 345 678', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#aa151b"/><rect y="4.5" width="24" height="9" fill="#f1bf00"/></svg>' },
    { code: 'FR', name: 'Francia', prefix: '+33', placeholder: '6 12 34 56 78', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="8" height="18" fill="#0055a5"/><rect x="8" width="8" height="18" fill="#ffffff"/><rect x="16" width="8" height="18" fill="#ef4135"/></svg>' },
    { code: 'GB', name: 'Reino Unido', prefix: '+44', placeholder: '7400 123456', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#012169"/><path d="M0 0l24 18m0-18L0 18" stroke="#fff" stroke-width="3"/><path d="M0 0l24 18m0-18L0 18" stroke="#C8102E" stroke-width="1.5"/><path d="M12 0v18M0 9h24" stroke="#fff" stroke-width="5"/><path d="M12 0v18M0 9h24" stroke="#C8102E" stroke-width="3"/></svg>' },
    { code: 'DE', name: 'Alemania', prefix: '+49', placeholder: '151 23456789', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="6" fill="#000"/><rect y="6" width="24" height="6" fill="#d00"/><rect y="12" width="24" height="6" fill="#ffce00"/></svg>' },
    { code: 'IT', name: 'Italia', prefix: '+39', placeholder: '320 123 4567', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="8" height="18" fill="#009246"/><rect x="8" width="8" height="18" fill="#ffffff"/><rect x="16" width="8" height="18" fill="#ce2b37"/></svg>' },
    { code: 'PT', name: 'Portugal', prefix: '+351', placeholder: '912 345 678', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="9.6" height="18" fill="#006600"/><rect x="9.6" width="14.4" height="18" fill="#ff0000"/><circle cx="9.6" cy="9" r="4" fill="#ffcc00"/></svg>' },
    { code: 'NL', name: 'Países Bajos', prefix: '+31', placeholder: '6 12345678', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="6" fill="#ae1c28"/><rect y="6" width="24" height="6" fill="#ffffff"/><rect y="12" width="24" height="6" fill="#21468b"/></svg>' },
    { code: 'BE', name: 'Bélgica', prefix: '+32', placeholder: '470 12 34 56', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="8" height="18" fill="#000"/><rect x="8" width="8" height="18" fill="#fdda24"/><rect x="16" width="8" height="18" fill="#ef3340"/></svg>' },
    { code: 'CH', name: 'Suiza', prefix: '+41', placeholder: '79 123 45 67', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#ff0000"/><path d="M10 5h4v4h4v4h-4v4h-4v-4H6V9h4z" fill="#ffffff"/></svg>' },
    { code: 'AT', name: 'Austria', prefix: '+43', placeholder: '664 1234567', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="6" fill="#ed2939"/><rect y="6" width="24" height="6" fill="#ffffff"/><rect y="12" width="24" height="6" fill="#ed2939"/></svg>' },
    { code: 'IE', name: 'Irlanda', prefix: '+353', placeholder: '87 123 4567', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="8" height="18" fill="#169b62"/><rect x="8" width="8" height="18" fill="#ffffff"/><rect x="16" width="8" height="18" fill="#ff883e"/></svg>' },
    { code: 'DK', name: 'Dinamarca', prefix: '+45', placeholder: '20 12 34 56', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#c8102e"/><rect x="7" width="3" height="18" fill="#ffffff"/><rect y="7.5" width="24" height="3" fill="#ffffff"/></svg>' },
    { code: 'SE', name: 'Suecia', prefix: '+46', placeholder: '70 123 45 67', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#006aa7"/><rect x="7" width="3" height="18" fill="#fecc00"/><rect y="7.5" width="24" height="3" fill="#fecc00"/></svg>' },
    { code: 'NO', name: 'Noruega', prefix: '+47', placeholder: '412 34 567', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#ba0c2f"/><rect x="7" width="5" height="18" fill="#ffffff"/><rect y="6.5" width="24" height="5" fill="#ffffff"/><rect x="8.5" width="2" height="18" fill="#00205b"/><rect y="8" width="24" height="2" fill="#00205b"/></svg>' },
    { code: 'FI', name: 'Finlandia', prefix: '+358', placeholder: '40 1234567', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#ffffff"/><rect x="7" width="4" height="18" fill="#003580"/><rect y="7" width="24" height="4" fill="#003580"/></svg>' },
    { code: 'PL', name: 'Polonia', prefix: '+48', placeholder: '500 123 456', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="9" fill="#ffffff"/><rect y="9" width="24" height="9" fill="#dc143c"/></svg>' },
    { code: 'US', name: 'Estados Unidos', prefix: '+1', placeholder: '555 123 4567', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#bf0a30"/><path d="M0 2.3h24M0 6.8h24M0 11.3h24M0 15.8h24" stroke="#fff" stroke-width="1.4"/><rect width="10" height="9.8" fill="#002868"/></svg>' },
    { code: 'CA', name: 'Canadá', prefix: '+1', placeholder: '416 555 1234', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="6" height="18" fill="#ff0000"/><rect x="18" width="6" height="18" fill="#ff0000"/><rect x="6" width="12" height="18" fill="#ffffff"/><path d="M12 4l1 3h3l-2.5 2 1 3L12 10.5l-2.5 1.5 1-3L8 7h3z" fill="#ff0000"/></svg>' },
    { code: 'MX', name: 'México', prefix: '+52', placeholder: '55 1234 5678', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="8" height="18" fill="#006341"/><rect x="8" width="8" height="18" fill="#ffffff"/><rect x="16" width="8" height="18" fill="#ce1126"/></svg>' },
    { code: 'AR', name: 'Argentina', prefix: '+54', placeholder: '11 2345 6789', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="6" fill="#74acdf"/><rect y="6" width="24" height="6" fill="#ffffff"/><rect y="12" width="24" height="6" fill="#74acdf"/><circle cx="12" cy="9" r="1.5" fill="#fbd116"/></svg>' },
    { code: 'CO', name: 'Colombia', prefix: '+57', placeholder: '300 1234567', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="9" fill="#fcd116"/><rect y="9" width="24" height="4.5" fill="#003893"/><rect y="13.5" width="24" height="4.5" fill="#ce1126"/></svg>' },
    { code: 'CL', name: 'Chile', prefix: '+56', placeholder: '9 1234 5678', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="9" fill="#ffffff"/><rect y="9" width="24" height="9" fill="#d52b1e"/><rect width="9" height="9" fill="#0039a6"/><polygon points="4.5,2.5 5.2,4.2 7,4.3 5.5,5.5 6,7.2 4.5,6.2 3,7.2 3.5,5.5 2,4.3 3.8,4.2" fill="#fff"/></svg>' },
    { code: 'PE', name: 'Perú', prefix: '+51', placeholder: '912 345 678', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="8" height="18" fill="#d91023"/><rect x="8" width="8" height="18" fill="#ffffff"/><rect x="16" width="8" height="18" fill="#d91023"/></svg>' },
    { code: 'VE', name: 'Venezuela', prefix: '+58', placeholder: '412 1234567', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="6" fill="#ffcc00"/><rect y="6" width="24" height="6" fill="#00247d"/><rect y="12" width="24" height="6" fill="#cf142b"/></svg>' },
    { code: 'MA', name: 'Marruecos', prefix: '+212', placeholder: '612 345678', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#c1272d"/><path d="M12 6l1.5 4h4l-3 2.5 1.2 4L12 13l-3.7 3.5 1.2-4-3-2.5h4z" fill="none" stroke="#006233" stroke-width="0.8"/></svg>' },
    { code: 'DZ', name: 'Argelia', prefix: '+213', placeholder: '55 12 34 56', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="12" height="18" fill="#006233"/><rect x="12" width="12" height="18" fill="#ffffff"/><circle cx="12" cy="9" r="3.5" fill="#d52b1e"/></svg>' },
    { code: 'EG', name: 'Egipto', prefix: '+20', placeholder: '100 123 4567', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="6" fill="#ce1126"/><rect y="6" width="24" height="6" fill="#ffffff"/><rect y="12" width="24" height="6" fill="#000000"/></svg>' },
    { code: 'JP', name: 'Japón', prefix: '+81', placeholder: '90 1234 5678', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#ffffff"/><circle cx="12" cy="9" r="4.5" fill="#bc002d"/></svg>' },
    { code: 'KR', name: 'Corea del Sur', prefix: '+82', placeholder: '10 1234 5678', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#ffffff"/><circle cx="12" cy="9" r="4" fill="#cd2e3a"/></svg>' },
    { code: 'CN', name: 'China', prefix: '+86', placeholder: '138 0013 8000', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#de2910"/><path d="M4 4l1 3 3 1-2.5 2 1 3L4 11l-2.5 2 1-3L0 8l3-1z" fill="#ffde00" transform="scale(0.8)"/></svg>' },
    { code: 'IN', name: 'India', prefix: '+91', placeholder: '98765 43210', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="6" fill="#ff9933"/><rect y="6" width="24" height="6" fill="#ffffff"/><rect y="12" width="24" height="6" fill="#138808"/><circle cx="12" cy="9" r="2" fill="none" stroke="#000080" stroke-width="0.5"/></svg>' },
    { code: 'AU', name: 'Australia', prefix: '+61', placeholder: '412 345 678', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#012169"/><path d="M0 0l12 9m0-9L0 9" stroke="#fff" stroke-width="1.5"/><rect width="10" height="9" fill="#012169"/></svg>' },
    { code: 'NZ', name: 'Nueva Zelanda', prefix: '+64', placeholder: '21 123 4567', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#00247d"/><path d="M0 0l10 7.5m0-7.5L0 7.5" stroke="#fff" stroke-width="1.2"/></svg>' },
    { code: 'BR', name: 'Brasil', prefix: '+55', placeholder: '11 98765 4321', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#009b3a"/><polygon points="12,2 22,9 12,16 2,9" fill="#fedf00"/><circle cx="12" cy="9" r="3.5" fill="#002776"/></svg>' },
    { code: 'ZA', name: 'Sudáfrica', prefix: '+27', placeholder: '82 123 4567', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#007749"/><path d="M0 0l9 9L0 18z" fill="#ffb612"/><path d="M0 2l8 7L0 16z" fill="#000"/></svg>' },
    { code: 'RU', name: 'Rusia', prefix: '+7', placeholder: '912 345-67-89', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="6" fill="#ffffff"/><rect y="6" width="24" height="6" fill="#0039a6"/><rect y="12" width="24" height="6" fill="#d52b1e"/></svg>' },
    { code: 'OTHER', name: 'Otro país / prefijo manual', prefix: '__otro__', placeholder: '+... o 00...', svg: '<svg class="phone-flag-svg" viewBox="0 0 24 18" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="18" fill="#222"/><circle cx="12" cy="9" r="5" fill="none" stroke="#d4af37" stroke-width="1.5"/></svg>' },
  ];

  function detectCountryFromBrowserLang() {
    try {
      const nav = String((typeof navigator !== 'undefined' && navigator.language) || '').toLowerCase();
      if (!nav) return 'ES';
      if (nav.startsWith('en-gb')) return 'GB';
      if (nav.startsWith('en-au')) return 'AU';
      if (nav.startsWith('en-nz')) return 'NZ';
      if (nav.startsWith('en-ie')) return 'IE';
      if (nav.startsWith('en-ca')) return 'CA';
      if (nav.startsWith('en')) return 'US';
      if (nav.startsWith('fr')) return 'FR';
      if (nav.startsWith('de-ch')) return 'CH';
      if (nav.startsWith('de-at')) return 'AT';
      if (nav.startsWith('de')) return 'DE';
      if (nav.startsWith('it')) return 'IT';
      if (nav.startsWith('pt-br')) return 'BR';
      if (nav.startsWith('pt')) return 'PT';
      if (nav.startsWith('nl-be')) return 'BE';
      if (nav.startsWith('nl')) return 'NL';
      if (nav.startsWith('da')) return 'DK';
      if (nav.startsWith('sv')) return 'SE';
      if (nav.startsWith('nb') || nav.startsWith('nn') || nav.startsWith('no')) return 'NO';
      if (nav.startsWith('fi')) return 'FI';
      if (nav.startsWith('pl')) return 'PL';
      if (nav.startsWith('ja')) return 'JP';
      if (nav.startsWith('ko')) return 'KR';
      if (nav.startsWith('zh')) return 'CN';
      if (nav.startsWith('ru')) return 'RU';
      if (nav.startsWith('es-mx')) return 'MX';
      if (nav.startsWith('es-ar')) return 'AR';
      if (nav.startsWith('es-co')) return 'CO';
      if (nav.startsWith('es-cl')) return 'CL';
      if (nav.startsWith('es-pe')) return 'PE';
      if (nav.startsWith('es-ve')) return 'VE';
    } catch (_) {}
    return 'ES';
  }

  function getCountryMeta(prefix, code) {
    return (
      (code && INTERNATIONAL_COUNTRIES.find((c) => c.code === code && (!prefix || c.prefix === prefix))) ||
      (prefix && INTERNATIONAL_COUNTRIES.find((c) => c.prefix === prefix)) ||
      (code && INTERNATIONAL_COUNTRIES.find((c) => c.code === code)) ||
      INTERNATIONAL_COUNTRIES[0]
    );
  }

  function renderPhoneCountryCombobox(selectedPrefix, selectedCode, suffix) {
    const found = getCountryMeta(selectedPrefix || '+34', selectedCode);
    const prefDisplay = found.prefix === '__otro__' ? '+… / 00…' : found.prefix;
    return `
      <div class="phone-country phone-combobox" id="res-country-wrap-${suffix}">
        <input type="hidden" name="telefono_prefijo" id="res-pref-val-${suffix}" value="${escapeHtml(found.prefix)}" />
        <input type="hidden" name="telefono_pais" id="res-pais-val-${suffix}" value="${escapeHtml(found.code)}" />
        <button type="button" class="phone-country__trigger phone-combobox-trigger" aria-haspopup="listbox" aria-expanded="false" id="res-country-trigger-${suffix}">
          <span class="phone-country__selected phone-combobox-selected">
            <span class="phone-country__flag">${found.svg}</span>
            <span class="phone-country__name">${escapeHtml(found.name)}</span>
            <span class="phone-country__code">(${escapeHtml(prefDisplay)})</span>
          </span>
          <span class="phone-country__chevron" aria-hidden="true">▾</span>
        </button>
        <ul class="phone-country__list phone-combobox-listbox" role="listbox" id="res-country-list-${suffix}" hidden>
          ${INTERNATIONAL_COUNTRIES.map((c) => {
            const isSel = c.code === found.code && c.prefix === found.prefix;
            const optPref = c.prefix === '__otro__' ? '+… / 00…' : c.prefix;
            return `
            <li role="option" tabindex="-1" data-prefix="${escapeHtml(c.prefix)}" data-code="${escapeHtml(c.code)}" data-name="${escapeHtml(c.name)}" data-placeholder="${escapeHtml(c.placeholder)}" aria-selected="${isSel ? 'true' : 'false'}" class="phone-combobox-option${isSel ? ' is-active' : ''}">
              <span class="phone-combobox-option-info">
                <span class="phone-country__flag">${c.svg}</span>
                <span class="phone-country__name">${escapeHtml(c.name)}</span>
              </span>
              <span class="phone-country__code phone-combobox-option-prefix">${escapeHtml(optPref)}</span>
            </li>
          `;
          }).join('')}
        </ul>
      </div>
    `;
  }

  function wirePhoneCountryCombobox(container, onSelect) {
    if (!container) return;

    try {
      if (typeof onSelect === 'function' && container.dataset.ctOnSelectBound !== '1') {
        container.dataset.ctOnSelectBound = '1';
        container.addEventListener('ct:phone-country-change', (ev) => {
          try {
            if (ev && ev.detail) {
              onSelect(ev.detail.code, ev.detail.prefix, ev.detail.placeholder);
            }
          } catch (_) {}
        });
      }

      if (container.__wired || container.dataset.ctPhoneWired === '1') {
        const hiddenPref = container.querySelector('input[name="telefono_prefijo"]');
        const hiddenPais = container.querySelector('input[name="telefono_pais"]');
        const meta = getCountryMeta(hiddenPref ? hiddenPref.value : '', hiddenPais ? hiddenPais.value : '');
        if (typeof onSelect === 'function') {
          onSelect(meta.code, meta.prefix, meta.placeholder);
        }
        return;
      }

      container.__wired = true;
      container.dataset.ctPhoneWired = '1';
      const trigger = container.querySelector('.phone-country__trigger, .phone-combobox-trigger');
      const listbox = container.querySelector('.phone-country__list, .phone-combobox-listbox');
      const hiddenPref = container.querySelector('input[name="telefono_prefijo"]');
      const hiddenPais = container.querySelector('input[name="telefono_pais"]');
      const selectedEl = container.querySelector('.phone-country__selected, .phone-combobox-selected');
      if (!trigger || !listbox) return;

      const currentMeta = getCountryMeta(hiddenPref ? hiddenPref.value : '+34', hiddenPais ? hiddenPais.value : 'ES');
      if (listbox.children.length === 0) {
        listbox.innerHTML = INTERNATIONAL_COUNTRIES.map((c) => {
          const isSel = c.code === currentMeta.code && c.prefix === currentMeta.prefix;
          const optPref = c.prefix === '__otro__' ? '+… / 00…' : c.prefix;
          return `
            <li role="option" tabindex="-1" data-prefix="${escapeHtml(c.prefix)}" data-code="${escapeHtml(c.code)}" data-name="${escapeHtml(c.name)}" data-placeholder="${escapeHtml(c.placeholder)}" aria-selected="${isSel ? 'true' : 'false'}" class="phone-combobox-option${isSel ? ' is-active' : ''}">
              <span class="phone-combobox-option-info">
                <span class="phone-country__flag">${c.svg}</span>
                <span class="phone-country__name">${escapeHtml(c.name)}</span>
              </span>
              <span class="phone-country__code phone-combobox-option-prefix">${escapeHtml(optPref)}</span>
            </li>
          `;
        }).join('');
      }

      function close(restoreFocus) {
        try {
          listbox.hidden = true;
          listbox.setAttribute('hidden', '');
          listbox.style.display = 'none';
          trigger.setAttribute('aria-expanded', 'false');
          container.classList.remove('is-open');
          if (restoreFocus && typeof trigger.focus === 'function') trigger.focus();
        } catch (_) {}
      }

      function open(focusSelected) {
        try {
          document.querySelectorAll('.phone-country.is-open, .phone-combobox.is-open').forEach((other) => {
            if (other === container) return;
            other.classList.remove('is-open');
            const ot = other.querySelector('.phone-country__trigger, .phone-combobox-trigger');
            const ol = other.querySelector('.phone-country__list, .phone-combobox-listbox');
            if (ot) ot.setAttribute('aria-expanded', 'false');
            if (ol) {
              ol.hidden = true;
              ol.setAttribute('hidden', '');
              ol.style.display = 'none';
            }
          });
          listbox.hidden = false;
          listbox.removeAttribute('hidden');
          listbox.style.display = 'block';
          trigger.setAttribute('aria-expanded', 'true');
          container.classList.add('is-open');
          const selectedOpt = listbox.querySelector('[aria-selected="true"]') || listbox.firstElementChild;
          listbox.querySelectorAll('[role="option"]').forEach((o) => {
            o.classList.toggle('is-active', o === selectedOpt);
          });
          if (selectedOpt) {
            selectedOpt.scrollIntoView({ block: 'nearest' });
            if (focusSelected && typeof selectedOpt.focus === 'function') {
              selectedOpt.focus({ preventScroll: true });
            }
          }
        } catch (err) {
          console.error('[Can Trencadis] Phone combobox open error:', err);
        }
      }

      function selectOption(opt) {
        try {
          if (!opt) return;
          const pref = opt.getAttribute('data-prefix') || '+34';
          const code = opt.getAttribute('data-code') || 'ES';
          const name = opt.getAttribute('data-name') || 'España';
          const placeholder = opt.getAttribute('data-placeholder') || '612 345 678';
          const prefDisplay = pref === '__otro__' ? '+… / 00…' : pref;
          const flagEl = opt.querySelector('.phone-country__flag');
          const flagHtml = flagEl ? flagEl.innerHTML : '';

          listbox.querySelectorAll('[role="option"]').forEach((o) => {
            const isMatch = o === opt;
            o.setAttribute('aria-selected', isMatch ? 'true' : 'false');
            o.classList.toggle('is-active', isMatch);
          });

          if (hiddenPref) hiddenPref.value = pref;
          if (hiddenPais) hiddenPais.value = code;
          if (selectedEl) {
            selectedEl.innerHTML = `
              <span class="phone-country__flag">${flagHtml}</span>
              <span class="phone-country__name">${escapeHtml(name)}</span>
              <span class="phone-country__code phone-combobox-option-prefix">(${escapeHtml(prefDisplay)})</span>
            `;
          }
          close(true);
          container.dispatchEvent(
            new CustomEvent('ct:phone-country-change', {
              bubbles: true,
              detail: { code, prefix: pref, placeholder },
            })
          );
        } catch (err) {
          console.error('[Can Trencadis] Phone combobox select error:', err);
        }
      }

      trigger.addEventListener('click', (e) => {
        try {
          e.preventDefault();
          e.stopPropagation();
          const isOpen = container.classList.contains('is-open') && !listbox.hidden && !listbox.hasAttribute('hidden');
          if (!isOpen) {
            open(false);
          } else {
            close(false);
          }
        } catch (_) {}
      });

      listbox.querySelectorAll('[role="option"]').forEach((opt) => {
        if (!opt.hasAttribute('tabindex')) opt.setAttribute('tabindex', '-1');
        opt.addEventListener('click', (e) => {
          e.stopPropagation();
          selectOption(opt);
        });
      });

      trigger.addEventListener('keydown', (e) => {
        try {
          const isOpen = container.classList.contains('is-open') && !listbox.hidden;
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (!isOpen) {
              open(true);
            } else {
              close(false);
            }
          } else if (e.key === 'Escape' && isOpen) {
            e.preventDefault();
            close(true);
          }
        } catch (_) {}
      });

      listbox.addEventListener('keydown', (e) => {
        try {
          const items = Array.from(listbox.querySelectorAll('[role="option"]'));
          if (!items.length) return;
          const currentIndex = items.indexOf(document.activeElement);
          const setActive = (idx) => {
            const target = items[Math.max(0, Math.min(items.length - 1, idx))];
            if (!target) return;
            items.forEach((o) => o.classList.toggle('is-active', o === target));
            target.scrollIntoView({ block: 'nearest' });
            target.focus({ preventScroll: true });
          };

          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive(currentIndex >= 0 ? (currentIndex + 1) % items.length : 0);
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive(currentIndex > 0 ? currentIndex - 1 : items.length - 1);
          } else if (e.key === 'Home') {
            e.preventDefault();
            setActive(0);
          } else if (e.key === 'End') {
            e.preventDefault();
            setActive(items.length - 1);
          } else if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            selectOption(items[currentIndex] || listbox.querySelector('.is-active') || items[0]);
          } else if (e.key === 'Escape') {
            e.preventDefault();
            close(true);
          } else if (e.key.length === 1 && /^[a-zA-ZÀ-ÿ]$/.test(e.key)) {
            const ch = e.key.toLowerCase();
            const start = currentIndex >= 0 ? currentIndex + 1 : 0;
            const ordered = items.slice(start).concat(items.slice(0, start));
            const match = ordered.find((o) =>
              String(o.getAttribute('data-name') || o.textContent || '').trim().toLowerCase().startsWith(ch)
            );
            if (match) setActive(items.indexOf(match));
          }
        } catch (_) {}
      });

      document.addEventListener('click', (e) => {
        try {
          if (!(e.target instanceof Node) || !container.contains(e.target)) {
            close(false);
          }
        } catch (_) {}
      });
    } catch (err) {
      console.error('[Can Trencadis] wirePhoneCountryCombobox error:', err);
    }
  }

  function normalizeInternationalPhone(prefix, rawNumber) {
    let numClean = String(rawNumber || '').trim().replace(/[\s().-]+/g, '');
    numClean = numClean.replace(/[^\d+]/g, '');
    if (!numClean) return '';
    if (numClean.startsWith('00')) {
      numClean = `+${numClean.slice(2)}`;
    }
    if (numClean.startsWith('+')) {
      const digits = numClean.slice(1).replace(/\D/g, '');
      return digits.length >= 6 && digits.length <= 15 ? `+${digits}` : '';
    }
    const pref = String(prefix || '').trim();
    if (pref === '__otro__') {
      return '';
    }
    if (pref && pref.startsWith('+')) {
      const pDigits = pref.slice(1).replace(/\D/g, '');
      const nDigits = numClean.replace(/\D/g, '');
      if (!nDigits) return '';
      const combined = `${pDigits}${nDigits}`;
      return combined.length >= 6 && combined.length <= 15 ? `+${combined}` : '';
    }
    const digitsOnly = numClean.replace(/\D/g, '');
    return digitsOnly.length >= 6 && digitsOnly.length <= 15 ? `+${digitsOnly}` : '';
  }

  function isValidInternationalPhone(prefix, rawNumber) {
    const norm = normalizeInternationalPhone(prefix, rawNumber);
    if (!norm) return false;
    const digits = norm.replace(/\D/g, '');
    return digits.length >= 6 && digits.length <= 15;
  }

  function formatPhoneReadable(raw, prefix = '+34') {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return '';
    const hasExplicitIntl = /^(?:\+|00)/.test(trimmed);
    const activePref = prefix || '+34';
    const norm = normalizeInternationalPhone(activePref, trimmed);
    if (!norm) return trimmed;
    if (/^\+34\d{9}$/.test(norm)) {
      const local = `${norm.slice(3, 6)} ${norm.slice(6, 9)} ${norm.slice(9, 12)}`;
      return hasExplicitIntl ? `+34 ${local}` : local;
    }
    if (!hasExplicitIntl && activePref !== '__otro__' && activePref.startsWith('+') && norm.startsWith(activePref)) {
      const rest = norm.slice(activePref.length);
      return rest.replace(/(\d{3})(?=\d{2,})/g, '$1 ').trim();
    }
    if (norm.startsWith('+') && norm.length > 5) {
      return `${norm.slice(0, 3)} ${norm.slice(3).replace(/(\d{3})(?=\d{2,})/g, '$1 ').trim()}`;
    }
    return trimmed;
  }

  function isValidPhone(raw) {
    return isValidInternationalPhone('+34', raw);
  }

  async function ensureImageDecoded(img) {
    if (!img) return;
    try {
      if (img.complete && typeof img.naturalWidth === 'number' && img.naturalWidth > 0) {
        if (typeof img.decode === 'function') {
          await Promise.race([
            img.decode().catch(() => {}),
            new Promise((r) => window.setTimeout(r, 700)),
          ]);
        }
      } else {
        await new Promise((resolve) => {
          const timer = window.setTimeout(resolve, 700);
          img.addEventListener(
            'load',
            () => {
              window.clearTimeout(timer);
              if (typeof img.decode === 'function') {
                Promise.race([
                  img.decode().catch(() => {}),
                  new Promise((r) => window.setTimeout(r, 300)),
                ]).then(resolve, resolve);
              } else {
                resolve();
              }
            },
            { once: true }
          );
          img.addEventListener(
            'error',
            () => {
              window.clearTimeout(timer);
              resolve();
            },
            { once: true }
          );
        });
      }
    } catch (_) {}
  }

  function initImagePreloadIntelligence() {
    if (typeof window === 'undefined') return;
    let started = false;
    const runPrefetch = () => {
      if (started) return;
      started = true;
      try {
        const urls = [
          './assets/img/hero.webp',
          './assets/img/cocina.webp',
          './assets/img/plato-estrella.webp',
          './assets/img/espai/sala.webp',
          './assets/img/platos/lubina-brasa.webp',
          './assets/img/espai/sobretaula.webp',
          './assets/aistudio/3fdfa2b7-5612-46ae-b441-137f44f5a013_65b97984.webp',
        ];
        document.querySelectorAll('[data-gallery-item]').forEach((item) => {
          const src = item.getAttribute('data-gallery-src');
          if (src && !urls.includes(src)) urls.push(src);
        });
        urls.forEach((url) => {
          const im = new Image();
          im.decoding = 'async';
          im.src = url;
          if (typeof im.decode === 'function') {
            im.decode().catch(() => {});
          }
        });
      } catch (_) {}
    };

    window.addEventListener('ct:splash-ended', runPrefetch, { once: true });

    const scheduleIdle = () => {
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(runPrefetch, { timeout: 900 });
      } else {
        window.setTimeout(runPrefetch, 250);
      }
    };

    if (document.readyState === 'complete') {
      scheduleIdle();
    } else {
      window.addEventListener('load', scheduleIdle, { once: true });
    }
  }

  function normalizeDigitsPhone(raw) {
    return String(raw || '').replace(/\D/g, '');
  }

  function getFormOriginPage() {
    try {
      const raw = String(window.location.pathname || '/');
      const base = raw.split('/').filter(Boolean).pop() || 'index.html';
      return base.endsWith('.html') ? base : `${base}.html`;
    } catch (_) {
      return 'index.html';
    }
  }

  function getFormbaseEndpoint() {
    return (
      FORMBASE_ENDPOINT ||
      (RESTAURANT_CONFIG.links && RESTAURANT_CONFIG.links.formbaseEndpoint) ||
      'https://formbase.dev/s/tDTnYqaWX07xmEk'
    );
  }

  async function submitToFormbase(formData) {
    const res = await fetch(getFormbaseEndpoint(), {
      method: 'POST',
      body: formData,
      redirect: 'manual',
    });

    const isSuccess =
      res.type === 'opaqueredirect' ||
      res.status === 0 ||
      res.ok ||
      (res.status >= 200 && res.status < 400);

    if (!isSuccess) {
      throw new Error(`HTTP ${res.status}`);
    }
    return res;
  }

  function deepMergeObjects(target, source) {
    if (!source || typeof source !== 'object') return target;
    Object.keys(source).forEach((key) => {
      const val = source[key];
      if (Array.isArray(val)) {
        target[key] = val.slice();
      } else if (val && typeof val === 'object') {
        if (!target[key] || typeof target[key] !== 'object' || Array.isArray(target[key])) {
          target[key] = {};
        }
        deepMergeObjects(target[key], val);
      } else if (val !== undefined) {
        target[key] = val;
      }
    });
    return target;
  }

  /* Phase 7: Cookie-Free Analytics Dispatcher (Plausible) */
  const ANALYTICS_LOCALHOST_RE = /^(localhost|127\.0\.0\.1|\[::1\])$/i;
  const trackedViewsThisLoad = new Set();

  function isAnalyticsEnabled() {
    try {
      const host = window.location.hostname || '';
      return !(ANALYTICS_LOCALHOST_RE.test(host) || window.location.protocol === 'file:');
    } catch (_) {
      return false;
    }
  }

  function trackEvent(eventName, props) {
    if (!eventName || !isAnalyticsEnabled()) return;
    trackAnalyticsEvent(eventName, props);
  }

  function trackViewOnce(eventName, props) {
    if (!eventName || trackedViewsThisLoad.has(eventName)) return;
    try {
      if (window.sessionStorage && window.sessionStorage.getItem(`ct_ev_${eventName}`) === '1') {
        trackedViewsThisLoad.add(eventName);
        return;
      }
      trackedViewsThisLoad.add(eventName);
      if (window.sessionStorage) {
        window.sessionStorage.setItem(`ct_ev_${eventName}`, '1');
      }
    } catch (_) {
      trackedViewsThisLoad.add(eventName);
    }
    trackEvent(eventName, props);
  }

  function inferClickSource(el) {
    if (!(el instanceof Element)) return (document.body && document.body.dataset.page) || 'index';
    const explicit = el.getAttribute('data-track-source');
    if (explicit) return explicit;
    if (el.closest('.site-header')) return 'header';
    if (el.closest('#universal-nav-drawer')) return 'drawer';
    if (el.closest('.hero-section, .subpage-hero')) return 'hero';
    if (el.closest('.booking-confirm-card')) return 'confirmacion';
    if (el.closest('#carta-specials-grid, #menu-dia')) return 'menu_dia';
    if (el.closest('#carta, #full-menu-body, .service-footnote, .carta-shell')) return 'carta';
    if (el.closest('footer')) return 'footer';
    if (el.closest('#visita, .booking-card')) return 'visita';
    return (document.body && document.body.dataset.page) || 'index';
  }

  function parseSpecialMenuPrice() {
    try {
      const t = TRANSLATIONS[state.lang] || TRANSLATIONS.ca;
      const first = t && t.menu && Array.isArray(t.menu.specialMenus) ? t.menu.specialMenus[0] : null;
      if (!first || !first.price) return 14.95;
      const num = parseFloat(String(first.price).replace(',', '.').replace(/[^\d.]/g, ''));
      return Number.isFinite(num) ? num : 14.95;
    } catch (_) {
      return 14.95;
    }
  }

  function initAnalyticsTracking() {
    document.addEventListener('click', (e) => {
      const targetEl = e.target instanceof Element ? e.target : null;
      if (!targetEl) return;

      const trackedEl = targetEl.closest('[data-track-event]');
      const linkEl = targetEl.closest('a[href]');

      if (trackedEl) {
        const ev = trackedEl.getAttribute('data-track-event');
        if (ev === 'carta_view') return; // carta_view fires once on viewport entry
        if (ev === 'reserva_click' && trackedEl.matches('button[type="submit"]')) return;
        if (ev) {
          const src = inferClickSource(trackedEl);
          trackEvent(ev, { source: src });
          if (ev === 'telefono_click') trackPhoneClick({ source: src });
          if (ev === 'whatsapp_click') trackWhatsAppClick({ source: src });
          return;
        }
      }

      if (!linkEl) return;
      const rawHref = (linkEl.getAttribute('href') || '').trim();
      if (!rawHref) return;

      const clickSource = inferClickSource(linkEl);

      if (linkEl.hasAttribute('data-gift-card-link')) {
        trackGiftCardClick({ source: clickSource });
      }

      if (rawHref.startsWith('tel:')) {
        trackPhoneClick({ source: clickSource });
        return;
      }

      if (rawHref.includes('wa.me')) {
        if (isPreHandoverPreview()) {
          e.preventDefault();
          handlePreHandoverWaPreview(rawHref, false);
          return;
        }
        trackWhatsAppClick({ source: clickSource });
        return;
      }

      if (/thefork\.(es|com)/i.test(rawHref)) {
        trackTheForkClick({ source: clickSource });
        return;
      }

      if (/^https?:\/\//i.test(rawHref)) {
        try {
          const parsed = new URL(linkEl.href);
          const curHost = (window.location.hostname || '').replace(/^www\./, '');
          const linkHost = (parsed.hostname || '').replace(/^www\./, '');
          if (linkHost && linkHost !== curHost && linkHost !== 'cantrencadis.com') {
            trackEvent('outbound_click', { url: parsed.origin + parsed.pathname });
          }
        } catch (_) {}
      }
    });

    if (typeof IntersectionObserver === 'function') {
      const cartaTarget = document.getElementById('full-menu-body') || document.getElementById('carta');
      if (cartaTarget) {
        const cartaObs = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                trackViewOnce('carta_view', { lang: state.lang });
                cartaObs.disconnect();
              }
            });
          },
          { threshold: 0.15 }
        );
        cartaObs.observe(cartaTarget);
      }

      const menuDiaEl = document.getElementById('menu-dia') || document.getElementById('carta-specials-grid');
      if (menuDiaEl) {
        const menuDiaObs = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                trackViewOnce('menu_dia_view', { price: parseSpecialMenuPrice() });
                menuDiaObs.disconnect();
              }
            });
          },
          { threshold: 0.25 }
        );
        menuDiaObs.observe(menuDiaEl);
      }
    }
  }

  function isReducedMotion() {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function syncNoMotionClass() {
    if (typeof document === 'undefined' || !document.documentElement) return;
    document.documentElement.classList.toggle('no-motion', isReducedMotion());
  }

  syncNoMotionClass();

  function canUseHoverFx() {
    return (
      window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
      !isReducedMotion()
    );
  }

  /* Intro */
  function syncBodyScrollLock() {
    const drawer = document.getElementById('universal-nav-drawer');
    const drawerOpen =
      Boolean(
        drawer &&
        drawer.classList.contains('is-open') &&
        !drawer.hidden &&
        drawer.getAttribute('aria-hidden') !== 'true'
      );
    const shouldLock = state.splashActive || drawerOpen || state.orderTrayOpen;
    const scrollbarWidth = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
    const header = document.getElementById('site-header');
    document.body.classList.toggle('is-splashing', state.splashActive);
    document.body.classList.toggle('drawer-open', drawerOpen);
    document.documentElement.style.overflow = shouldLock ? 'hidden' : '';
    document.body.style.overflow = shouldLock ? 'hidden' : '';
    document.body.style.paddingRight = shouldLock && scrollbarWidth > 0 ? `${scrollbarWidth}px` : '';
    if (header) {
      header.style.paddingRight = shouldLock && scrollbarWidth > 0 ? `${scrollbarWidth}px` : '';
    }
  }

  const SPLASH_MIN_MS = 650;
  const SPLASH_DURATION_MS = 650;
  const SPLASH_MOBILE_MAX_MS = 650;
  const SPLASH_MAX_WAIT_MS = 1400;
  const SPLASH_MOBILE_FAILSAFE_MS = 1400;
  const SPLASH_COOLDOWN_MS = 0;
  const SPLASH_FADE_MS = 320;
  const SPLASH_NAV_EXIT_MS = 240;
  const PAGE_TRANSITION_ENTER_HOLD_MS = 120;
  const PAGE_TRANSITION_LEAVE_MS = 240;

  let splashFadeTimer = 0;
  let splashRemoveTimer = 0;
  let splashSafetyTimer = 0;
  let splashNavTimer = 0;
  let splashNavFallbackTimer = 0;
  let pageTransitionEnterTimer = 0;
  let pageTransitionCleanupTimer = 0;
  let isNavigatingAway = false;
  let splashProgressValue = 0.24;

  function getSplashElement() {
    return document.getElementById('ct-splash') || document.getElementById('splash');
  }

  function setSplashProgress(ratio) {
    const clamped = Math.max(splashProgressValue, Math.min(1, Number(ratio) || 0));
    splashProgressValue = clamped;
    const splash = getSplashElement();
    if (splash) {
      splash.style.setProperty('--splash-progress', clamped.toFixed(3));
    }
  }

  function activateNonBlockingFonts() {
    document.querySelectorAll('link[data-nonblocking-font]').forEach((link) => {
      if (link.media === 'all') return;
      if (link.sheet) {
        link.media = 'all';
      } else {
        link.addEventListener('load', () => {
          link.media = 'all';
        }, { once: true });
      }
    });
  }

  function waitLocalStylesheets(maxMs = 450) {
    activateNonBlockingFonts();
    const links = Array.from(document.querySelectorAll('link[rel="stylesheet"]:not([data-nonblocking-font])')).filter((link) => {
      const href = (link.getAttribute('href') || '').trim();
      return href && !/^https?:\/\/fonts\.googleapis\.com/i.test(href);
    });
    if (!links.length) return Promise.resolve();
    return Promise.all(
      links.map((link) => {
        if (link.sheet) {
          if (link.media !== 'all') link.media = 'all';
          return Promise.resolve();
        }
        return new Promise((resolve) => {
          const done = () => {
            window.clearTimeout(timer);
            if (link.media !== 'all') link.media = 'all';
            resolve();
          };
          const timer = window.setTimeout(done, maxMs);
          link.addEventListener('load', done, { once: true });
          link.addEventListener('error', done, { once: true });
        });
      })
    );
  }

  function unlockBodyScrollAfterSplash() {
    state.splashActive = false;
    document.documentElement.classList.remove('ct-preloading', 'is-preloading');
    document.body.classList.remove('is-splashing');
    document.body.classList.add('hero-revealed');
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
    document.body.style.overflowY = '';
    syncBodyScrollLock();
  }

  function ensurePageTransitionJungleMarkup(curtain) {
    if (!curtain || curtain.querySelector('.ct-page-transition__bg')) return;
    curtain.innerHTML = '';
    const bg = document.createElement('div');
    bg.className = 'ct-page-transition__bg';
    bg.setAttribute('aria-hidden', 'true');

    const pic = document.createElement('picture');
    const srcMobAvif = document.createElement('source');
    srcMobAvif.media = '(max-width: 767px)';
    srcMobAvif.type = 'image/avif';
    srcMobAvif.srcset = './assets/aistudio/vertical-Splash-screen_8274c543.avif';
    const srcDeskAvif = document.createElement('source');
    srcDeskAvif.media = '(min-width: 768px)';
    srcDeskAvif.type = 'image/avif';
    srcDeskAvif.srcset = './assets/aistudio/horizontal-Splash-screen_a9ec3b42.avif';
    const srcMobWebp = document.createElement('source');
    srcMobWebp.media = '(max-width: 767px)';
    srcMobWebp.type = 'image/webp';
    srcMobWebp.srcset = './assets/aistudio/vertical-Splash-screen_8274c543.webp';
    const bgImg = document.createElement('img');
    bgImg.src = './assets/aistudio/horizontal-Splash-screen_a9ec3b42.webp';
    bgImg.alt = '';
    bgImg.width = 1920;
    bgImg.height = 1080;
    bgImg.decoding = 'async';
    pic.appendChild(srcMobAvif);
    pic.appendChild(srcDeskAvif);
    pic.appendChild(srcMobWebp);
    pic.appendChild(bgImg);

    const scrim = document.createElement('div');
    scrim.className = 'ct-page-transition__scrim';

    bg.appendChild(pic);
    bg.appendChild(scrim);

    const inner = document.createElement('div');
    inner.className = 'ct-page-transition__inner';
    const logos = document.createElement('div');
    logos.className = 'ct-page-transition__logos';

    const iso = document.createElement('img');
    iso.src = './isotipo.webp';
    iso.alt = '';
    iso.className = 'ct-page-transition__logo ct-page-transition__isotipo';
    iso.width = 128;
    iso.height = 128;
    iso.decoding = 'async';

    const wordmark = document.createElement('img');
    wordmark.src = './logotipo.webp';
    wordmark.alt = '';
    wordmark.className = 'ct-page-transition__wordmark';
    wordmark.width = 440;
    wordmark.height = 50;
    wordmark.decoding = 'async';

    logos.appendChild(iso);
    logos.appendChild(wordmark);
    inner.appendChild(logos);

    curtain.appendChild(bg);
    curtain.appendChild(inner);
  }

  function getPageTransition(createIfMissing = false) {
    let curtain = document.getElementById('ct-page-transition');
    if (!curtain && createIfMissing && document.body) {
      curtain = document.createElement('div');
      curtain.id = 'ct-page-transition';
      curtain.className = 'ct-page-transition';
      curtain.setAttribute('aria-hidden', 'true');
      curtain.hidden = true;
      document.body.appendChild(curtain);
    }
    if (curtain) {
      ensurePageTransitionJungleMarkup(curtain);
    }
    return curtain;
  }

  function hidePageTransitionImmediately() {
    window.clearTimeout(pageTransitionEnterTimer);
    window.clearTimeout(pageTransitionCleanupTimer);
    document.documentElement.classList.remove('ct-nav-entering');
    const curtain = getPageTransition(false);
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

  function restartSplashAnimations(splash) {
    if (!splash) return;
    splash.querySelectorAll('.ct-splash__bg img, .ct-splash__isotipo, .ct-splash__wordmark').forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      el.style.animation = 'none';
      void el.offsetWidth;
      el.style.animation = '';
    });
  }

  function hideSplashElementOnly() {
    const splash = getSplashElement();
    const root = document.documentElement;
    root.removeAttribute('data-ct-splash-cooldown');
    root.setAttribute('data-ct-splash-done', '1');
    if (splash) {
      splash.classList.remove('is-entering', 'is-active');
      splash.classList.add('is-hiding', 'is-hidden');
      splash.setAttribute('aria-hidden', 'true');
      splash.hidden = true;
      splash.style.display = 'none';
      splash.style.pointerEvents = 'none';
    }
    unlockBodyScrollAfterSplash();
  }

  function hideSplashImmediately() {
    window.clearTimeout(splashSafetyTimer);
    window.clearTimeout(splashFadeTimer);
    window.clearTimeout(splashRemoveTimer);
    window.clearTimeout(splashNavTimer);
    window.clearTimeout(splashNavFallbackTimer);
    isNavigatingAway = false;
    hidePageTransitionImmediately();
    hideSplashElementOnly();
  }

  function dismissEntryTransition(prefersReduced = false) {
    const root = document.documentElement;
    const curtain = getPageTransition(false);
    if (prefersReduced || !curtain) {
      hidePageTransitionImmediately();
      return;
    }
    curtain.hidden = false;
    curtain.classList.remove('is-leaving');
    curtain.classList.add('is-active');
    const domWait = waitDomContentLoaded();
    const cssWait = waitLocalStylesheets(500);
    const settleWait = new Promise((resolve) => {
      pageTransitionEnterTimer = window.setTimeout(resolve, PAGE_TRANSITION_ENTER_HOLD_MS);
    });
    Promise.all([domWait, cssWait, settleWait]).then(() => {
      if (isNavigatingAway) return;
      void curtain.offsetWidth;
      root.classList.remove('ct-nav-entering');
      curtain.classList.remove('is-active');
      curtain.classList.add('is-leaving');
      window.clearTimeout(pageTransitionCleanupTimer);
      pageTransitionCleanupTimer = window.setTimeout(() => {
        if (isNavigatingAway) return;
        curtain.classList.remove('is-leaving');
        curtain.hidden = true;
      }, PAGE_TRANSITION_LEAVE_MS + 20);
    });
  }

  function navigateWithSplashTransition(targetUrl) {
    if (!targetUrl) return;
    if (isNavigatingAway) return;
    isNavigatingAway = true;

    window.clearTimeout(splashSafetyTimer);
    window.clearTimeout(splashFadeTimer);
    window.clearTimeout(splashRemoveTimer);
    window.clearTimeout(splashNavTimer);
    window.clearTimeout(splashNavFallbackTimer);
    window.clearTimeout(pageTransitionEnterTimer);
    window.clearTimeout(pageTransitionCleanupTimer);

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isMobileViewport =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(max-width: 767px)').matches;

    try {
      sessionStorage.removeItem('ct_nav_transition');
      sessionStorage.removeItem('ct_splash_seen');
    } catch (_) {}

    if (prefersReduced) {
      window.location.href = targetUrl;
      return;
    }

    const curtain = getPageTransition(true);
    if (!curtain) {
      window.location.href = targetUrl;
      return;
    }

    curtain.classList.remove('is-active', 'is-leaving');
    curtain.hidden = false;
    void curtain.offsetWidth;
    curtain.classList.add('is-active');

    splashNavTimer = window.setTimeout(() => {
      window.location.href = targetUrl;
    }, SPLASH_NAV_EXIT_MS);

    splashNavFallbackTimer = window.setTimeout(() => {
      hideSplashImmediately();
    }, 1200);
  }

  
  function waitSplashImageDecode(splash, maxMs = 700) {
    if (!splash) return Promise.resolve();
    const img = splash.querySelector('.ct-splash__bg img');
    if (!img) return Promise.resolve();
    if (typeof img.decode === 'function') {
      return new Promise((resolve) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          resolve();
        };
        const timer = window.setTimeout(done, maxMs);
        img.decode().then(done, done);
      });
    }
    if (img.complete) return Promise.resolve();
    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        resolve();
      };
      const timer = window.setTimeout(done, maxMs);
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
    });
  }

  function waitDocumentFontsReady(maxMs = 800) {
    if (!document.fonts || !document.fonts.ready) return Promise.resolve();
    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        resolve();
      };
      const timer = window.setTimeout(done, maxMs);
      document.fonts.ready.then(done, done);
    });
  }

  function waitDomContentLoaded() {
    if (document.readyState !== 'loading') return Promise.resolve();
    return new Promise((resolve) => {
      document.addEventListener('DOMContentLoaded', resolve, { once: true });
    });
  }

  function isReloadNavigation() {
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

  function shouldUseSplashCooldown() {
    try {
      sessionStorage.removeItem('ct_splash_seen');
      sessionStorage.removeItem('ct_nav_transition');
    } catch (_) {}
    return false;
  }

  function initSplashScreen(readyPromise) {
    if (window.__ctSplashInitialized) return;
    window.__ctSplashInitialized = true;

    const splash = getSplashElement();
    if (!splash) {
      unlockBodyScrollAfterSplash();
      window.dispatchEvent(new CustomEvent('ct:splash-ended'));
      return;
    }

    try {
      const root = document.documentElement;
      const conn = navigator && navigator.connection;
      if (conn && conn.saveData) root.classList.add('ct-save-data');
      if (
        (navigator && navigator.deviceMemory && navigator.deviceMemory <= 2) ||
        (navigator && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)
      ) {
        root.classList.add('ct-low-end');
      }

      const prefersReduced =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const isMobileViewport =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(max-width: 767px)').matches;

      // Always show agile splash on every section entry; reduced-motion closes at 0 ms.
      if (prefersReduced) {
        hideSplashImmediately();
        window.dispatchEvent(new CustomEvent('ct:splash-ended'));
        return;
      }

      root.removeAttribute('data-ct-splash-cooldown');
      root.removeAttribute('data-ct-splash-done');
      splash.setAttribute('aria-hidden', 'false');
      splash.hidden = false;
      splash.style.display = 'flex';
      splash.style.pointerEvents = 'auto';
      splash.classList.remove('is-hiding', 'is-hidden', 'hidden', 'is-entering', 'is-active');

      state.splashActive = true;
      document.body.classList.add('is-splashing');
      setSplashProgress(0.24);

      // Unified editorial splash: 650 ms visible + 320 ms fade (hard failsafe 1400 ms).
      let splashMs = isMobileViewport ? SPLASH_MOBILE_MAX_MS : SPLASH_DURATION_MS;
      const attrMs = parseInt(splash.getAttribute('data-splash-ms') || '0', 10);
      if (Number.isFinite(attrMs) && attrMs > 0) {
        splashMs = Math.min(SPLASH_MAX_WAIT_MS, Math.max(SPLASH_MIN_MS, attrMs));
      }
      if (typeof window.SPLASH_MS === 'number' && Number.isFinite(window.SPLASH_MS) && window.SPLASH_MS > 0) {
        splashMs = Math.min(SPLASH_MAX_WAIT_MS, Math.max(SPLASH_MIN_MS, window.SPLASH_MS));
      }

      const maxWaitMs = isMobileViewport ? SPLASH_MOBILE_FAILSAFE_MS : SPLASH_MAX_WAIT_MS;
      const minDuration = Math.min(maxWaitMs, Math.max(SPLASH_MIN_MS, splashMs));
      const startTime = Date.now();
      let dismissed = false;

      const dismissSplash = () => {
        if (dismissed || isNavigatingAway) return;
        dismissed = true;
        window.clearTimeout(splashSafetyTimer);
        window.clearTimeout(splashFadeTimer);
        setSplashProgress(1);

        splash.style.pointerEvents = 'none';
        splash.classList.add('is-hiding');
        unlockBodyScrollAfterSplash();

        splashRemoveTimer = window.setTimeout(() => {
          if (isNavigatingAway) return;
          splash.classList.add('is-hidden');
          splash.setAttribute('aria-hidden', 'true');
          splash.hidden = true;
          splash.style.display = 'none';
          splash.style.pointerEvents = 'none';
          root.setAttribute('data-ct-splash-done', '1');
          window.dispatchEvent(new CustomEvent('ct:splash-ended'));
        }, SPLASH_FADE_MS);
      };

      const cssReady = waitLocalStylesheets(200).then(() => setSplashProgress(0.45));
      const domReady = waitDomContentLoaded().then(() => setSplashProgress(0.62));
      const imgReady = waitSplashImageDecode(splash, 180).then(() => setSplashProgress(0.8));
      const moduleReady = Promise.resolve(readyPromise).then(() => setSplashProgress(0.95));

      const minTimerPromise = new Promise((resolve) => {
        const elapsed = Date.now() - startTime;
        const waitMs = Math.max(0, minDuration - elapsed);
        splashFadeTimer = window.setTimeout(resolve, waitMs);
      });

      splash.addEventListener('pointerdown', dismissSplash, { once: true, passive: true });

      Promise.all([cssReady, domReady, imgReady, moduleReady, minTimerPromise])
        .then(dismissSplash)
        .catch(dismissSplash);

      // Hard failsafe (1400 ms)
      splashSafetyTimer = window.setTimeout(dismissSplash, maxWaitMs);
    } catch (err) {
      console.error('[Can Trencadis] Splash error:', err);
      hideSplashImmediately();
      window.dispatchEvent(new CustomEvent('ct:splash-ended'));
    }
  }

  /* Secondary scroll-triggered splash disabled to guarantee a single splash screen per page load */
  function initHistoriaScrollSplash() {
    return;
  }

  /* Navigation & 3px Top Progress Bar */
  function initHeaderAndDrawer() {
    let closeDrawer = () => {};
    try {
      const header = document.getElementById('site-header');
      const progress = document.getElementById('scroll-progress');
      const heroIndicator = document.getElementById('hero-scroll-indicator');
      let rafId = 0;
      let drawerCloseTimer = 0;
      let isNavigatingProgress = false;
      let navProgressTimer = 0;

      const finishNavProgress = () => {
        if (!progress) return;
        isNavigatingProgress = false;
        window.clearTimeout(navProgressTimer);
        progress.classList.remove('is-navigating');
        const y = window.scrollY;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
        progress.style.transform = `scaleX(${ratio})`;
        progress.classList.toggle('is-complete', max > 100 && ratio >= 0.995);
      };

      const startNavProgress = () => {
        if (!progress) return;
        isNavigatingProgress = true;
        window.clearTimeout(navProgressTimer);
        progress.classList.remove('is-complete');
        progress.classList.add('is-navigating');
        progress.style.opacity = '1';
        progress.style.transform = 'scaleX(0.72)';
        navProgressTimer = window.setTimeout(finishNavProgress, 2400);
      };

      document.addEventListener('click', (ev) => {
        if (ev.defaultPrevented || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
        if (typeof ev.button === 'number' && ev.button !== 0) return;
        const anchor = ev.target instanceof Element ? ev.target.closest('a[href]') : null;
        if (!anchor) return;
        if (anchor.hasAttribute('download')) return;
        const targetAttr = (anchor.getAttribute('target') || '').trim().toLowerCase();
        if (targetAttr && targetAttr !== '_self') return;
        const rawHref = (anchor.getAttribute('href') || '').trim();
        if (
          !rawHref ||
          rawHref.startsWith('#') ||
          /^(?:mailto:|tel:|sms:|javascript:|blob:|data:)/i.test(rawHref) ||
          /wa\.me\//i.test(rawHref)
        ) {
          return;
        }
        try {
          const nextUrl = new URL(rawHref, window.location.href);
          if (nextUrl.origin !== window.location.origin) return;
          if (/\/admin(?:\/|$|\.html)/i.test(nextUrl.pathname)) return;
          if (/\.(?:pdf|ics|json|zip|png|jpe?g|webp|svg)$/i.test(nextUrl.pathname)) return;
          if (nextUrl.pathname === window.location.pathname && nextUrl.search === window.location.search) {
            return;
          }
          ev.preventDefault();
          closeDrawer(false);
          startNavProgress();
          navigateWithSplashTransition(nextUrl.href);
        } catch (_) {}
      });

      const onScroll = () => {
        if (rafId || isNavigatingProgress) return;
        rafId = window.requestAnimationFrame(() => {
          try {
            const y = window.scrollY;
            const max = document.documentElement.scrollHeight - window.innerHeight;
            const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
            if (header && !document.body.classList.contains('carta-page-body')) {
              header.classList.toggle('is-scrolled', y > 40);
            }
            if (progress) {
              progress.style.transform = `scaleX(${ratio})`;
              progress.classList.toggle('is-complete', max > 100 && ratio >= 0.995);
            }
            if (heroIndicator) {
              heroIndicator.classList.toggle('is-hidden', y > 200);
            }
          } catch (_) {}
          rafId = 0;
        });
      };

      window.addEventListener('scroll', onScroll, { passive: true });
      const replaySplashOnPageShow = () => {
        const prefersReduced =
          typeof window.matchMedia === 'function' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const splash = getSplashElement();
        if (prefersReduced || !splash) {
          hideSplashImmediately();
          return;
        }
        window.clearTimeout(splashSafetyTimer);
        window.clearTimeout(splashFadeTimer);
        window.clearTimeout(splashRemoveTimer);
        hidePageTransitionImmediately();
        isNavigatingAway = false;
        const root = document.documentElement;
        root.removeAttribute('data-ct-splash-cooldown');
        root.removeAttribute('data-ct-splash-done');
        root.classList.add('ct-preloading');
        splash.hidden = false;
        splash.style.display = 'flex';
        splash.style.pointerEvents = 'auto';
        splash.setAttribute('aria-hidden', 'false');
        splash.classList.remove('is-hiding', 'is-hidden', 'hidden');
        restartSplashAnimations(splash);
        splashProgressValue = 0.24;
        setSplashProgress(0.24);
        state.splashActive = true;
        document.body.classList.add('is-splashing');
        let dismissed = false;
        const dismissReplay = () => {
          if (dismissed || isNavigatingAway) return;
          dismissed = true;
          window.clearTimeout(splashSafetyTimer);
          window.clearTimeout(splashFadeTimer);
          setSplashProgress(1);
          splash.style.pointerEvents = 'none';
          splash.classList.add('is-hiding');
          unlockBodyScrollAfterSplash();
          splashRemoveTimer = window.setTimeout(() => {
            if (isNavigatingAway) return;
            splash.classList.add('is-hidden');
            splash.setAttribute('aria-hidden', 'true');
            splash.hidden = true;
            splash.style.display = 'none';
            splash.style.pointerEvents = 'none';
            root.setAttribute('data-ct-splash-done', '1');
            window.dispatchEvent(new CustomEvent('ct:splash-ended'));
          }, SPLASH_FADE_MS);
        };
        splashFadeTimer = window.setTimeout(dismissReplay, SPLASH_DURATION_MS);
        splashSafetyTimer = window.setTimeout(dismissReplay, SPLASH_MAX_WAIT_MS);
      };

      window.addEventListener('pageshow', (ev) => {
        finishNavProgress();
        if (ev && ev.persisted) {
          replaySplashOnPageShow();
        } else if (isNavigatingAway) {
          hideSplashImmediately();
        } else if (!state.splashActive) {
          unlockBodyScrollAfterSplash();
        }
        closeDrawer(false);
        onScroll();
      });
      onScroll();

      const getDrawer = () => document.getElementById('universal-nav-drawer');
      const getBurger = () => document.getElementById('burger-btn');

      const drawer = getDrawer();
      if (drawer && (drawer.hidden || drawer.hasAttribute('hidden'))) {
        drawer.inert = true;
      }

      function openDrawer() {
        try {
          const dr = getDrawer();
          const bg = getBurger();
          if (!dr) return;
          window.clearTimeout(drawerCloseTimer);
          closeAllLangDropdowns();
          state.lastFocusedElement = document.activeElement;
          dr.inert = false;
          dr.hidden = false;
          dr.removeAttribute('hidden');
          dr.style.display = '';
          dr.setAttribute('aria-hidden', 'false');
          if (bg) {
            bg.setAttribute('aria-expanded', 'true');
            const closeLabel =
              (TRANSLATIONS[state.lang] && TRANSLATIONS[state.lang].nav && TRANSLATIONS[state.lang].nav.closeMenu) ||
              'Tancar menú';
            bg.setAttribute('aria-label', closeLabel);
          }
          dr.classList.add('is-open');
          window.requestAnimationFrame(() => {
            if (!dr.classList.contains('is-open')) return;
            const drawerCloseBtn = document.getElementById('drawer-close-btn');
            if (drawerCloseBtn) {
              try {
                drawerCloseBtn.focus({ preventScroll: true });
              } catch (_) {
                drawerCloseBtn.focus();
              }
            }
          });
          syncBodyScrollLock();
        } catch (err) {
          console.error('[Can Trencadis] openDrawer error:', err);
        }
      }

      closeDrawer = function closeDrawerImpl(restoreFocus) {
        try {
          const dr = getDrawer();
          const bg = getBurger();
          if (!dr) return;
          window.clearTimeout(drawerCloseTimer);
          closeAllLangDropdowns();
          dr.classList.remove('is-open');
          dr.setAttribute('aria-hidden', 'true');
          dr.inert = true;
          if (bg) {
            bg.setAttribute('aria-expanded', 'false');
            const openLabel =
              (TRANSLATIONS[state.lang] && TRANSLATIONS[state.lang].nav && TRANSLATIONS[state.lang].nav.openMenu) ||
              'Obrir menú';
            bg.setAttribute('aria-label', openLabel);
          }
          syncBodyScrollLock();
          drawerCloseTimer = window.setTimeout(() => {
            try {
              if (!dr.classList.contains('is-open')) {
                dr.hidden = true;
                dr.setAttribute('hidden', '');
                syncBodyScrollLock();
                if (restoreFocus && bg) {
                  try {
                    bg.focus({ preventScroll: true });
                  } catch (_) {
                    bg.focus();
                  }
                }
              }
            } catch (_) {}
          }, 300);
        } catch (err) {
          console.error('[Can Trencadis] closeDrawer error:', err);
        }
      };

      // Document-level event delegation for burger and drawer actions
      document.addEventListener('click', (e) => {
        try {
          if (!(e.target instanceof Element)) return;
          const burger = e.target.closest('#burger-btn');
          if (burger) {
            e.preventDefault();
            e.stopPropagation();
            const dr = getDrawer();
            const isOpen = Boolean(dr && dr.classList.contains('is-open'));
            if (isOpen) {
              closeDrawer(true);
            } else {
              openDrawer();
            }
            return;
          }

          const closeBtn = e.target.closest('#drawer-close-btn');
          if (closeBtn) {
            e.preventDefault();
            e.stopPropagation();
            closeDrawer(true);
            return;
          }

          const dr = getDrawer();
          if (dr && e.target === dr) {
            closeDrawer(true);
            return;
          }

          const drawerLink = e.target.closest('[data-drawer-link]');
          if (drawerLink) {
            const href = drawerLink.getAttribute('href');
            closeDrawer(false);
            if (href && href.startsWith('#')) {
              const target = document.querySelector(href);
              if (target) {
                e.preventDefault();
                window.requestAnimationFrame(() => {
                  if (href === '#visita') {
                    scrollToBookingSection();
                  } else {
                    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                });
              }
            }
            return;
          }

          const catLink = e.target.closest('[data-drawer-cat-link]');
          if (catLink) {
            const catId = catLink.getAttribute('data-drawer-cat-link');
            if (!catId) return;

            const menuTabs = document.getElementById('menu-tabs');
            const menuSection = document.getElementById('carta');
            const fullMenuTarget = document.getElementById(`carta-cat-${catId}`);

            if (fullMenuTarget) {
              e.preventDefault();
              closeDrawer(false);
              window.setTimeout(() => {
                fullMenuTarget.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 180);
              return;
            }

            if (menuTabs && menuSection) {
              e.preventDefault();
              closeDrawer(false);
              state.activeCategory = catId;
              renderMenuTabs();
              renderMenuContent();
              window.setTimeout(() => {
                menuTabs.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 180);
              return;
            }

            closeDrawer(false);
            const targetHref = `./carta.html#carta-cat-${encodeURIComponent(catId)}`;
            catLink.setAttribute('href', targetHref);
          }
        } catch (err) {
          console.error('[Can Trencadis] Drawer delegation click error:', err);
        }
      });

      // Highlight active drawer links
      const normPath = (p) => {
        const clean = String(p || '').split('#')[0].split('?')[0].replace(/\/index\.html$/, '/');
        return clean || '/';
      };
      const curPath = normPath(window.location.pathname);
      const dr = getDrawer();
      if (dr) {
        dr.querySelectorAll('[data-drawer-link]').forEach((link) => {
          const rawHref = link.getAttribute('href') || '';
          if (rawHref && !rawHref.startsWith('#') && !rawHref.startsWith('http') && !rawHref.startsWith('tel:') && !rawHref.startsWith('mailto:')) {
            try {
              const linkPath = normPath(new URL(rawHref, window.location.href).pathname);
              const isMatch = linkPath === curPath;
              link.classList.toggle('is-active', isMatch);
              if (isMatch) {
                link.setAttribute('aria-current', 'page');
              } else {
                link.removeAttribute('aria-current');
              }
            } catch (_) {}
          }
        });
      }

      return { closeDrawer };
    } catch (err) {
      console.error('[Can Trencadis] initHeaderAndDrawer error:', err);
      return { closeDrawer: () => {} };
    }
  }

  /* Drawer keyboard trap & booking CTAs */
  function initNavigationActions(closeDrawer) {
    function trapFocusInContainer(e, container) {
      try {
        if (!container) return;
        const focusables = Array.from(
          container.querySelectorAll(
            'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el instanceof HTMLElement && el.offsetParent !== null);
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (!container.contains(document.activeElement)) {
          e.preventDefault();
          try { first.focus({ preventScroll: true }); } catch (_) { first.focus(); }
          return;
        }
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          try { last.focus({ preventScroll: true }); } catch (_) { last.focus(); }
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          try { first.focus({ preventScroll: true }); } catch (_) { first.focus(); }
        }
      } catch (_) {}
    }

    window.addEventListener('keydown', (e) => {
      try {
        const drawer = document.getElementById('universal-nav-drawer');
        const drawerOpen =
          drawer &&
          drawer.classList.contains('is-open') &&
          !drawer.hidden &&
          drawer.getAttribute('aria-hidden') !== 'true';

        if (e.key === 'Tab') {
          if (state.orderTrayOpen) {
            const trayDialog = document.querySelector('#order-tray-root .order-tray-dialog');
            if (trayDialog) trapFocusInContainer(e, trayDialog);
            return;
          }
          if (drawerOpen) {
            trapFocusInContainer(e, drawer);
          }
          return;
        }

        if (e.key !== 'Escape' || e.defaultPrevented) return;
        if (document.querySelector('[data-lang-dropdown].is-open')) {
          closeAllLangDropdowns();
          return;
        }
        if (state.orderTrayOpen) {
          closeOrderTray(true);
          return;
        }
        if (drawerOpen && typeof closeDrawer === 'function') {
          closeDrawer(true);
        }
      } catch (_) {}
    });

    /* Fixed 5-icon Mobile Bottom Navigation Bar */
    try {
      initMobileActions();
    } catch (err) {
      console.error('[Can Trencadis] initMobileActions error:', err);
    }
    try {
      initAmbientAudio(); } catch (e) { console.error(e); }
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
    } catch (err) {
      console.error('[Can Trencadis] Scroll top error:', err);
    }

    ['menu-reserve-btn', 'testimonials-reserve-btn', 'carta-reserve-btn'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('click', (e) => {
        if (el.getAttribute('href') === '#visita' && document.getElementById('visita')) {
          e.preventDefault();
          scrollToBookingSection();
        }
      });
    });

    const printBtn = document.getElementById('print-menu-btn');
    if (printBtn) printBtn.addEventListener('click', () => window.print());
  }

  /* Testimonials */
  function renderTestimonials() {
    const root = document.getElementById('testimonials-grid');
    if (!root) return;
    const items = TRANSLATIONS[state.lang].testimonials.items || [];

    const googleGIcon =
      '<svg class="google-g-logo" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"/><path fill="#34A853" d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.23 1.18-3.26 0-6.02-2.2-7-5.16H1.01v3.14C3.05 21.2 7.21 24 12 24Z"/><path fill="#FBBC05" d="M5 14.01c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.15H1.01C.37 7.43 0 8.88 0 10.41c0 1.53.37 2.98 1.01 4.26l3.99-3.09Z" transform="translate(0 1.24)"/><path fill="#EA4335" d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.29 0 12 0 7.21 0 3.05 2.8 1.01 6.85l3.99 3.1C5.98 6.95 8.74 4.75 12 4.75Z"/></svg>';

    const starSvg =
      '<svg class="google-star-svg" viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.957a1 1 0 0 0 .95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.368 2.447a1 1 0 0 0-.364 1.118l1.287 3.957c.3.921-.755 1.688-1.54 1.118l-3.367-2.447a1 1 0 0 0-1.175 0l-3.368 2.447c-.784.57-1.838-.197-1.539-1.118l1.286-3.957a1 1 0 0 0-.364-1.118L2.07 9.384c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 0 0 .95-.69l1.28-3.957Z"/></svg>';

    root.innerHTML = items
      .map((item, idx) => {
        const avatarToneClass = `google-avatar--${idx % 4}`;
        return `
          <article class="google-review-card" data-reveal>
            <header class="google-review-head">
              <div class="google-review-author-wrap">
                <div class="google-avatar ${avatarToneClass}" aria-hidden="true">
                  <span>${escapeHtml(item.initial)}</span>
                </div>
                <div class="google-review-meta">
                  <p class="google-review-author">${escapeHtml(item.author)}</p>
                </div>
              </div>
              <span class="google-review-quote-mark" aria-hidden="true">“</span>
              ${googleGIcon}
            </header>

            <div class="google-review-rating-bar">
              <div class="google-stars-row" aria-label="5 / 5">
                ${starSvg.repeat(5)}
              </div>
              <span class="google-review-orig">${escapeHtml(item.originalLangLabel)}</span>
            </div>

            <blockquote class="google-review-body">${escapeHtml(item.quote)}</blockquote>
          </article>
        `;
      })
      .join('');

    applyStaggerReveals(root.querySelectorAll('.google-review-card'), 28);
  }

  /* Menu */
  function renderDishPictureHtml(src, alt, imgClass, sizes) {
    if (!src) return '';
    const normSrc = resolveAssetUrl(src);
    const classAttr = imgClass ? ` class="${escapeHtml(imgClass)}"` : '';
    const imgTag = `<img src="${escapeHtml(normSrc)}" alt="${escapeHtml(
      alt
    )}" width="640" height="480" loading="lazy" decoding="async" referrerpolicy="no-referrer"${classAttr} data-fallback-alt="${escapeHtml(
      alt
    )}" />`;

    if (normSrc && normSrc.startsWith('./assets/img/') && (normSrc.endsWith('.webp') || normSrc.endsWith('.jpg'))) {
      const base = normSrc.replace(/\.(webp|jpg)$/i, '');
      const hasResponsiveVariants =
        normSrc.startsWith('./assets/img/platos/') ||
        base === './assets/img/cocina' ||
        base === './assets/img/plato-estrella' ||
        base === './assets/img/hero' ||
        base === './assets/img/espai/sala' ||
        base === './assets/img/espai/sobretaula';

      const webpImgTag = `<img src="${escapeHtml(`${base}.webp`)}" alt="${escapeHtml(
        alt
      )}" width="640" height="480" loading="lazy" decoding="async" referrerpolicy="no-referrer"${classAttr} data-fallback-alt="${escapeHtml(
        alt
      )}" />`;

      if (hasResponsiveVariants) {
        const sizesAttr = sizes || '(max-width: 719px) 92vw, 440px';
        return `<picture><source type="image/avif" srcset="${escapeHtml(
          `${base}-400.avif 400w, ${base}-800.avif 800w`
        )}" sizes="${escapeHtml(sizesAttr)}" /><source type="image/webp" srcset="${escapeHtml(
          `${base}-400.webp 400w, ${base}-800.webp 800w`
        )}" sizes="${escapeHtml(sizesAttr)}" />${webpImgTag}</picture>`;
      }

      return `<picture><source type="image/avif" srcset="${escapeHtml(
        `${base}.avif`
      )}" /><source type="image/webp" srcset="${escapeHtml(`${base}.webp`)}" />${webpImgTag}</picture>`;
    }
    return imgTag;
  }

  const MISMATCHED_DISH_STOCK_PHOTOS = {
    'patates-braves': '/assets/img/espai/sala.webp',
    'brownie-gelat': '/assets/img/espai/sobretaula.webp',
    'arros-negre': '/assets/img/platos/fideua-palamos.webp',
    'amanida-russa': '/assets/img/platos/ensalada-horta.webp',
    'formatge-curat': '/assets/img/platos/cheesecake-artesano.webp',
    'taula-formatges': '/assets/img/platos/cheesecake-artesano.webp',
    'musclos-vinagreta': '/assets/img/plato-estrella.webp',
    'gambes-planxa': '/assets/img/plato-estrella.webp',
    'tellines-allet': '/assets/img/plato-estrella.webp',
    'musclos-vapor': '/assets/img/plato-estrella.webp',
    'seitons-vinagre': '/assets/img/platos/coca-anchoas.webp',
    'gambes-allet': '/assets/img/platos/calamares-andalusa.webp',
    'calamar-planxa': '/assets/img/platos/calamares-andalusa.webp',
    'pepito-vedella': '/assets/img/platos/pan-tomate-coca.webp',
    'tires-pollastre': '/assets/img/platos/croquetas-ibericas.webp',
    'parrillada-verdures': '/assets/img/platos/pimientos-padron.webp',
    'risotto-boletus': '/assets/img/platos/bacalao-llauna.webp',
    'espaguetis-frutti': '/assets/img/platos/lubina-brasa.webp',
    'gelat-variat': '/assets/img/platos/mato-montserrat.webp',
  };

  function isDishGenericAmbientFallback(dish) {
    if (!dish || !dish.image || dish.hasPhoto === false) return true;
    const imgPath = String(dish.image).replace(/^\.\//, '/');
    if (imgPath === '/assets/img/cocina.webp' || imgPath === '/assets/img/cocina.jpg') return true;
    if (MISMATCHED_DISH_STOCK_PHOTOS[dish.id] === imgPath) return true;
    return false;
  }

  function buildDishNoPhotoHtml() {
    const t = TRANSLATIONS[state.lang] || TRANSLATIONS.ca;
    const label = (t.menu && t.menu.photoPending) || 'Foto en preparació';
    return `
      <div class="dish-no-photo" role="img" aria-label="${escapeHtml(label)}">
        <svg class="dish-no-photo-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M3 17h18"></path>
          <path d="M5 17a7 7 0 0 1 14 0"></path>
          <path d="M12 7V5"></path>
          <circle cx="12" cy="4" r="1"></circle>
        </svg>
        <span class="dish-no-photo-label" data-i18n="menu.photoPending">${escapeHtml(label)}</span>
      </div>
    `;
  }

  function buildDishImageHtml(src, alt, sizes, dish) {
    const inner =
      dish && isDishGenericAmbientFallback(dish)
        ? buildDishNoPhotoHtml()
        : src
          ? renderDishPictureHtml(src, alt, 'editorial-img', sizes)
          : '';
    if (!inner) return '';
    return `
      <div class="editorial-frame aspect-4-3">
        ${inner}
      </div>
    `;
  }

  /* ==========================================================================
     Interactive Digital Menu Order (Comanda rápida)
     ========================================================================== */
  const LEGACY_ORDER_STORAGE_KEY = 'ct_order_cart';
  const ORDER_STORAGE_KEY = 'ct_order_cart_v2';
  const PENDING_BOOKING_ORDER_KEY = 'ct_pending_booking_order';

  function getOrderStrings() {
    return (TRANSLATIONS[state.lang] && TRANSLATIONS[state.lang].order) || TRANSLATIONS.ca.order;
  }

  function parseDishPrice(priceStr) {
    if (!priceStr) return 0;
    const match = String(priceStr).match(/(\d+(?:[.,]\d+)?)/);
    if (!match) return 0;
    const parsed = parseFloat(match[1].replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function formatEuroPrice(num) {
    const val = Number.isFinite(num) ? num : 0;
    return `${val.toFixed(2).replace('.', ',')} €`;
  }

  function findDishInCatalog(dishId) {
    const t = TRANSLATIONS[state.lang] || TRANSLATIONS.ca;
    const cats = (t && t.menu && Array.isArray(t.menu.categories)) ? t.menu.categories : [];
    for (let i = 0; i < cats.length; i++) {
      const cat = cats[i];
      const dishes = Array.isArray(cat.dishes) ? cat.dishes : [];
      for (let j = 0; j < dishes.length; j++) {
        if (dishes[j].id === dishId) {
          return { dish: dishes[j], cat };
        }
      }
    }
    return null;
  }

  function syncOrderCartWithCurrentLang() {
    Object.keys(state.orderCart).forEach((id) => {
      const entry = state.orderCart[id];
      if (!entry || entry.baseId) return;
      const found = findDishInCatalog(id);
      if (found) {
        entry.name = found.dish.name;
        entry.priceStr = found.dish.price;
        entry.priceNum = parseDishPrice(found.dish.price);
        entry.catId = found.cat.id;
        entry.catLabel = found.cat.label;
      }
    });
  }

  function sanitizeOrderCart(rawCart) {
    if (!rawCart || typeof rawCart !== 'object' || Array.isArray(rawCart)) {
      return {};
    }
    const clean = {};
    Object.keys(rawCart).forEach((key) => {
      const entry = rawCart[key];
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return;
      if (entry.isSeed || entry.demo) return;
      const qty = Number(entry.qty);
      if (!Number.isFinite(qty) || qty <= 0) return;
      clean[key] = { ...entry, qty: Math.floor(qty) };
    });
    return clean;
  }

  function saveOrderCart() {
    try {
      const hasItems = Object.keys(state.orderCart).some(
        (key) => state.orderCart[key] && Number(state.orderCart[key].qty) > 0
      );
      if (!hasItems) {
        sessionStorage.removeItem(ORDER_STORAGE_KEY);
        localStorage.removeItem(ORDER_STORAGE_KEY);
      } else {
        const serialized = JSON.stringify(state.orderCart);
        sessionStorage.setItem(ORDER_STORAGE_KEY, serialized);
        localStorage.setItem(ORDER_STORAGE_KEY, serialized);
      }
    } catch (_) {}
    window.dispatchEvent(new CustomEvent('order:updated', { detail: { cart: state.orderCart } }));
  }

  function loadOrderCart() {
    // One-shot cleanup of legacy pre-launch storage key that could retain test items (e.g., 6,80 € dish)
    try {
      if (sessionStorage.getItem(LEGACY_ORDER_STORAGE_KEY) !== null) {
        sessionStorage.removeItem(LEGACY_ORDER_STORAGE_KEY);
      }
      if (localStorage.getItem(LEGACY_ORDER_STORAGE_KEY) !== null) {
        localStorage.removeItem(LEGACY_ORDER_STORAGE_KEY);
      }
    } catch (_) {}

    try {
      const raw = sessionStorage.getItem(ORDER_STORAGE_KEY) || localStorage.getItem(ORDER_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const clean = sanitizeOrderCart(parsed);
        if (Object.keys(clean).length > 0) {
          state.orderCart = clean;
          syncOrderCartWithCurrentLang();
          return;
        }
        sessionStorage.removeItem(ORDER_STORAGE_KEY);
        localStorage.removeItem(ORDER_STORAGE_KEY);
      }
    } catch (_) {}
    state.orderCart = {};
  }

  function getOrderItemsList() {
    return Object.values(state.orderCart).filter((item) => item && item.qty > 0);
  }

  function getOrderSummaryMetrics() {
    const items = getOrderItemsList();
    let totalCount = 0;
    let totalAmount = 0;
    items.forEach((item) => {
      totalCount += item.qty;
      totalAmount += (item.priceNum || 0) * item.qty;
    });
    return { items, totalCount, totalAmount };
  }

  function buildDishOrderControlHtml(dish, cat) {
    if (!dish || !dish.id) return '';
    const o = getOrderStrings();
    const existing = state.orderCart[dish.id];
    const qty = existing && existing.qty > 0 ? existing.qty : 0;
    const dishIdEsc = escapeHtml(dish.id);

    if (qty > 0) {
      return `<div class="dish-order-ctrl" data-order-ctrl="${dishIdEsc}" role="group" aria-label="${escapeHtml(
        dish.name || ''
      )}"><button type="button" class="order-btn-minus" data-order-dec="${dishIdEsc}" aria-label="${escapeHtml(
        o.decreaseAria || 'Restar'
      )}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"></line></svg></button><span class="order-qty-val" aria-live="polite">${qty}</span><button type="button" class="order-btn-plus" data-order-inc="${dishIdEsc}" aria-label="${escapeHtml(
        o.increaseAria || 'Sumar'
      )}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg></button></div>`;
    }

    return `<button type="button" class="dish-order-btn" data-order-add="${dishIdEsc}" aria-label="${escapeHtml(
      `${o.addBtn || 'Afegir'}: ${dish.name || ''}`
    )}"><svg class="dish-order-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg><span>${escapeHtml(
      o.addBtn || 'Afegir'
    )}</span></button>`;
  }

  function refreshDishControlsInDom(dishId) {
    const found = findDishInCatalog(dishId);
    if (!found) return;
    const html = buildDishOrderControlHtml(found.dish, found.cat);
    document
      .querySelectorAll(`[data-order-add="${CSS.escape(dishId)}"], [data-order-ctrl="${CSS.escape(dishId)}"]`)
      .forEach((node) => {
        if (node.closest('#order-tray-root')) return;
        const wrap = document.createElement('div');
        wrap.innerHTML = html.trim();
        const nextEl = wrap.firstElementChild;
        if (nextEl && node.parentNode) {
          node.parentNode.replaceChild(nextEl, node);
        }
      });
  }

  function ensureOrderRoots() {
    let floatRoot = document.getElementById('order-floating-root');
    if (!floatRoot) {
      const leftGroup = document.querySelector('.floating-left');
      floatRoot = document.createElement('div');
      floatRoot.id = 'order-floating-root';
      if (leftGroup) {
        leftGroup.appendChild(floatRoot);
      } else {
        document.body.appendChild(floatRoot);
      }
    }
    let trayRoot = document.getElementById('order-tray-root');
    if (!trayRoot) {
      trayRoot = document.createElement('div');
      trayRoot.id = 'order-tray-root';
      document.body.appendChild(trayRoot);
    }
    return { floatRoot, trayRoot };
  }

  function renderOrderFloatingBar() {
    const { floatRoot } = ensureOrderRoots();
    const { totalCount, totalAmount } = getOrderSummaryMetrics();
    document.body.classList.toggle('has-order-items', totalCount > 0);

    if (totalCount === 0) {
      floatRoot.innerHTML = '';
      return;
    }

    const o = getOrderStrings();
    const countLabel =
      totalCount === 1
        ? o.singleItem || '1 plato'
        : String(o.itemsCount || '{n} platos').replace('{n}', String(totalCount));

    floatRoot.innerHTML = `
      <div class="order-floating-bar">
        <button type="button" id="order-open-tray-btn" class="order-floating-btn" data-i18n-aria="floating.orderOpen" aria-label="${escapeHtml(o.floatingBtn)}">
          <span class="order-floating-left">
            <span class="order-floating-badge">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path>
                <path d="M3 6h18"></path>
                <path d="M16 10a4 4 0 0 1-8 0"></path>
              </svg>
              <span class="order-count-num" aria-live="polite" data-count="${totalCount}"${totalCount === 0 ? ' hidden' : ''}>${totalCount}</span>
            </span>
            <span class="order-floating-info">
              <span class="order-floating-count">${escapeHtml(countLabel)}</span>
              <span class="order-floating-total">${escapeHtml(formatEuroPrice(totalAmount))}</span>
            </span>
          </span>
          <span class="order-floating-right">
            <span>${escapeHtml(o.floatingBtn)}</span>
            <svg class="order-floating-arrow" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"></polyline></svg>
          </span>
        </button>
      </div>
    `;
  }

  function buildOrderSummaryText() {
    const { items, totalAmount } = getOrderSummaryMetrics();
    const o = getOrderStrings();
    if (items.length === 0) return '';
    const lines = items.map(
      (item) => `- ${item.qty}x ${item.name} (${formatEuroPrice((item.priceNum || 0) * item.qty)})`
    );
    lines.push(`${o.totalLabel}: ${formatEuroPrice(totalAmount)}`);
    return lines.join('\n');
  }

  function buildOrderWhatsAppUrl() {
    const o = getOrderStrings();
    const header = `CAN TRENCADIS: ${o.trayTitle}`;
    const summary = buildOrderSummaryText();
    const msg = `${header}\n\n${summary}`;
    const waNumber = normalizeDigitsPhone(RESTAURANT_INFO.whatsapp || RESTAURANT_INFO.phone) || '34934508978';
    return `https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`;
  }

  function renderOrderTrayModal() {
    const { trayRoot } = ensureOrderRoots();
    if (!state.orderTrayOpen) {
      trayRoot.innerHTML = '';
      syncBodyScrollLock();
      return;
    }

    const o = getOrderStrings();
    const { items, totalAmount } = getOrderSummaryMetrics();

    const bodyHtml =
      items.length === 0
        ? `
          <div class="order-tray-empty">
            <svg class="order-tray-empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path>
              <path d="M3 6h18"></path>
              <path d="M16 10a4 4 0 0 1-8 0"></path>
            </svg>
            <h3 class="order-tray-empty-title">${escapeHtml(o.emptyTitle)}</h3>
            <p class="order-tray-empty-desc">${escapeHtml(o.emptyDesc)}</p>
          </div>
        `
        : `
          <ul class="order-tray-list">
            ${items
              .map(
                (item) => `
                  <li class="order-tray-item">
                    <div class="order-tray-item-info">
                      <div class="order-tray-item-name">${escapeHtml(item.name)}</div>
                      <div class="order-tray-item-cat">${escapeHtml(item.catLabel || '')}</div>
                      <div class="order-tray-item-unit">${escapeHtml(item.priceStr || formatEuroPrice(item.priceNum))}</div>
                    </div>
                    <div class="order-tray-item-ctrl">
                      <div class="dish-order-ctrl">
                        <button type="button" class="order-btn-minus" data-order-dec="${escapeHtml(item.id)}" aria-label="${escapeHtml(o.decreaseAria || 'Restar')}">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                        </button>
                        <span class="order-qty-val">${item.qty}</span>
                        <button type="button" class="order-btn-plus" data-order-inc="${escapeHtml(item.id)}" aria-label="${escapeHtml(o.increaseAria || 'Sumar')}">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                        </button>
                      </div>
                      <span class="order-tray-item-subtotal">${escapeHtml(formatEuroPrice((item.priceNum || 0) * item.qty))}</span>
                    </div>
                  </li>
                `
              )
              .join('')}
          </ul>
        `;

    const footHtml =
      items.length > 0
        ? `
          <footer class="order-tray-foot">
            <div class="order-tray-total-row">
              <span class="order-tray-total-label">${escapeHtml(o.totalLabel)}</span>
              <span class="order-tray-total-val tabular-nums">${escapeHtml(formatEuroPrice(totalAmount))}</span>
            </div>
            <div class="order-tray-actions">
              <a href="${escapeHtml(buildOrderWhatsAppUrl())}" target="_blank" rel="noopener noreferrer" id="order-tray-wa-btn" class="order-action-wa">
                <span>${escapeHtml(o.sendWhatsApp)}</span>
              </a>
              <button type="button" id="order-tray-booking-btn" class="order-action-booking btn-gold-metallic">
                <span>${escapeHtml(o.transferToBooking)}</span>
              </button>
              <button type="button" id="order-tray-clear-btn" class="order-action-clear">
                <span>${escapeHtml(o.clearBtn)}</span>
              </button>
            </div>
          </footer>
        `
        : '';

    trayRoot.innerHTML = `
      <div class="order-tray-overlay" role="dialog" aria-modal="true" aria-labelledby="order-tray-title-id">
        <div class="order-tray-dialog">
          <header class="order-tray-head">
            <div>
              <h2 id="order-tray-title-id" class="order-tray-title">${escapeHtml(o.trayTitle)}</h2>
              <p class="order-tray-sub">${escapeHtml(o.traySubtitle)}</p>
            </div>
            <button type="button" id="order-tray-close-btn" class="order-tray-close" aria-label="${escapeHtml(o.closeTray)}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </header>
          <div class="order-tray-body">${bodyHtml}</div>
          ${footHtml}
        </div>
      </div>
    `;
    syncBodyScrollLock();
  }

  function openOrderTray() {
    state.lastFocusedElement = document.activeElement;
    state.orderTrayOpen = true;
    renderOrderTrayModal();
    window.requestAnimationFrame(() => {
      const closeBtn = document.getElementById('order-tray-close-btn');
      if (closeBtn instanceof HTMLElement) {
        try {
          closeBtn.focus({ preventScroll: true });
        } catch (_) {
          closeBtn.focus();
        }
      }
    });
  }

  function closeOrderTray(restoreFocus) {
    if (!state.orderTrayOpen) return;
    state.orderTrayOpen = false;
    renderOrderTrayModal();
    if (restoreFocus && state.lastFocusedElement instanceof HTMLElement) {
      try {
        state.lastFocusedElement.focus({ preventScroll: true });
      } catch (_) {}
    }
  }

  function setDishOrderQty(dishId, delta) {
    if (!dishId) return;
    const found = findDishInCatalog(dishId);
    const existing = state.orderCart[dishId];
    const prevQty = existing ? existing.qty : 0;
    const nextQty = Math.max(0, prevQty + delta);

    if (nextQty === 0) {
      delete state.orderCart[dishId];
    } else if (existing) {
      existing.qty = nextQty;
      if (found) {
        existing.name = found.dish.name;
        existing.priceStr = found.dish.price;
        existing.priceNum = parseDishPrice(found.dish.price);
        existing.catId = found.cat.id;
        existing.catLabel = found.cat.label;
      }
    } else if (found) {
      state.orderCart[dishId] = {
        id: found.dish.id,
        name: found.dish.name,
        priceStr: found.dish.price,
        priceNum: parseDishPrice(found.dish.price),
        catId: found.cat.id,
        catLabel: found.cat.label,
        qty: nextQty,
      };
    }

    saveOrderCart();
    refreshDishControlsInDom(dishId);
    renderOrderFloatingBar();
    if (state.orderTrayOpen) renderOrderTrayModal();

    if (prevQty === 0 && nextQty > 0) {
      const o = getOrderStrings();
      showToast(o.toastAdded || 'Plat afegit');
    }
  }

  function clearOrderCart() {
    const oldIds = Object.keys(state.orderCart);
    state.orderCart = {};
    saveOrderCart();
    oldIds.forEach((id) => refreshDishControlsInDom(id));
    renderOrderFloatingBar();
    if (state.orderTrayOpen) {
      renderOrderTrayModal();
    }
    const o = getOrderStrings();
    showToast(o.toastCleared || 'Comanda buidada');
  }

  function transferOrderToBooking() {
    const summary = buildOrderSummaryText();
    if (!summary) return;
    try {
      sessionStorage.setItem(PENDING_BOOKING_ORDER_KEY, summary);
    } catch (_) {}

    closeOrderTray(false);

    const inlineRoot = document.getElementById('inline-booking-root');
    if (inlineRoot) {
      window.dispatchEvent(new CustomEvent('ct:order-transfer', { detail: { text: summary } }));
      const o = getOrderStrings();
      showToast(o.bookingTransferredToast || 'Selecció afegida a la reserva');
      scrollToBookingSection();
    } else {
      window.location.href = './reservar.html';
    }
  }

  let orderEventsBound = false;
  function initInteractiveOrder() {
    loadOrderCart();
    renderOrderFloatingBar();

    if (orderEventsBound) return;
    orderEventsBound = true;

    window.addEventListener('ct:add-custom-dish', (ev) => {
      const detail = ev && ev.detail;
      if (!detail || !detail.id) return;
      const id = String(detail.id);
      const existing = state.orderCart[id];
      if (existing) {
        existing.qty = (existing.qty || 0) + 1;
      } else {
        const unitPrice = Number(detail.unitPrice) || 0;
        state.orderCart[id] = {
          id,
          baseId: detail.baseId || id,
          name: String(detail.name || id),
          priceStr: formatEuroPrice(unitPrice),
          priceNum: unitPrice,
          catId: 'carta-pro',
          catLabel: 'Carta',
          qty: 1,
        };
      }
      saveOrderCart();
      renderOrderFloatingBar();
      if (state.orderTrayOpen) renderOrderTrayModal();
      const o = getOrderStrings();
      showToast(o.toastAdded || 'Plat afegit');
    });

    document.addEventListener('click', (e) => {
      const target = e.target instanceof Element ? e.target : null;
      if (!target) return;

      const addBtn = target.closest('[data-order-add]');
      if (addBtn) {
        const dishId = addBtn.getAttribute('data-order-add');
        setDishOrderQty(dishId, 1);
        return;
      }

      const incBtn = target.closest('[data-order-inc]');
      if (incBtn) {
        const dishId = incBtn.getAttribute('data-order-inc');
        setDishOrderQty(dishId, 1);
        return;
      }

      const decBtn = target.closest('[data-order-dec]');
      if (decBtn) {
        const dishId = decBtn.getAttribute('data-order-dec');
        setDishOrderQty(dishId, -1);
        return;
      }

      if (target.closest('#order-open-tray-btn')) {
        openOrderTray();
        return;
      }

      if (target.closest('#order-tray-close-btn')) {
        closeOrderTray(true);
        return;
      }

      if (target.closest('#order-tray-clear-btn')) {
        clearOrderCart();
        return;
      }

      if (target.closest('#order-tray-booking-btn')) {
        transferOrderToBooking();
        return;
      }

      const overlay = target.classList.contains('order-tray-overlay') ? target : null;
      if (overlay) {
        closeOrderTray(true);
      }
    });
  }

  function activateWoodSlotFallback(slot, fallbackText) {
    if (!slot) return;
    if (slot.hasAttribute('data-decorative-bg')) {
      slot.innerHTML = '';
      slot.style.display = 'none';
      return;
    }
    const label =
      fallbackText ||
      slot.getAttribute('data-fallback-alt') ||
      'Can Trencadis';
    slot.classList.add('is-img-fallback');
    slot.innerHTML = '';
    const span = document.createElement('span');
    span.className = 'img-fallback';
    if (slot.hasAttribute('data-i18n-alt')) {
      span.setAttribute('data-i18n', slot.getAttribute('data-i18n-alt'));
    }
    span.textContent = label;
    slot.appendChild(span);
  }

  function applyImageFallback(img) {
    if (!img || img.dataset.fallbackApplied === '1') return;
    img.dataset.fallbackApplied = '1';

    const slot = img.closest('[data-img-key]');
    const alt =
      img.getAttribute('data-label') ||
      img.getAttribute('data-fallback-alt') ||
      img.getAttribute('alt') ||
      'Can Trencadis';

    if (slot) {
      activateWoodSlotFallback(slot, alt);
      return;
    }

    if (img.hasAttribute('data-decorative-bg')) {
      img.style.display = 'none';
      return;
    }

    const targetNode =
      img.parentElement && img.parentElement.tagName === 'PICTURE' ? img.parentElement : img;
    const parent = targetNode.parentElement;
    if (!parent) return;
    const kind = img.getAttribute('data-fallback-kind');

    if (kind === 'hero') {
      const box = document.createElement('div');
      box.className = 'hero-fallback-box';
      box.textContent = alt;
      targetNode.replaceWith(box);
      return;
    }

    const box = document.createElement('div');
    box.className = 'img-fallback-box';
    const span = document.createElement('span');
    span.textContent = alt;
    box.appendChild(span);
    targetNode.replaceWith(box);
  }

  const SLOT_IMAGE_FALLBACKS = {
    hero: {
      src: './bg-brasas.webp',
      webp: './bg-brasas.webp',
      width: 1672,
      height: 941,
      alt: 'Can Trencadis · Brasa viva d’alzina i cuina mediterrània',
      eager: true,
    },
    cocina: {
      src: './assets/img/cocina',
      webp: './assets/img/cocina.webp',
      width: 900,
      height: 1125,
      alt: 'Foc viu d’alzina i coure antic al passi de cuina',
    },
    'plato-estrella': {
      src: './assets/img/plato-estrella',
      webp: './assets/img/plato-estrella.webp',
      width: 1000,
      height: 1250,
      alt: 'Arròs sec de gamba vermella i cranc blau en paella a la brasa',
    },
    'espai-sala': {
      src: './assets/img/espai/sala',
      webp: './assets/img/espai/sala.webp',
      width: 900,
      height: 1125,
      alt: 'Sala interior mediterrània de Can Trencadis amb taules de fusta i llum càlida',
    },
    'espai-sobretaula': {
      src: './assets/img/espai/sobretaula',
      webp: './assets/img/espai/sobretaula.webp',
      width: 1000,
      height: 750,
      alt: 'Crema catalana cremada al ferro, celler i cafè de sobretaula',
    },
    'backdrop-carta': {
      src: './assets/img/backdrops/carta',
      webp: './assets/img/backdrops/carta.webp',
      width: 1400,
      height: 1050,
      alt: '',
      decorative: true,
    },
    'backdrop-ressenyes': {
      src: './assets/img/backdrops/ressenyes',
      webp: './assets/img/backdrops/ressenyes.webp',
      width: 1400,
      height: 1050,
      alt: '',
      decorative: true,
    },
    'backdrop-visita': {
      src: './assets/aistudio/39b7cc45-ef8b-4d78-9bec-e6ac5ac11aed_3b7286bd',
      webp: './assets/aistudio/39b7cc45-ef8b-4d78-9bec-e6ac5ac11aed_3b7286bd.webp',
      width: 1600,
      height: 900,
      alt: '',
      decorative: true,
    },
  };

  /* ===== IMAGES (FASE 1) ===== */
  function syncTranslatedDishImages(platosMap) {
    if (!platosMap || typeof platosMap !== 'object') return false;
    let changed = false;
    const reverseKeyByDefault = {};
    Object.keys(DEFAULT_IMAGE_URLS).forEach((k) => {
      const defUrl = DEFAULT_IMAGE_URLS[k];
      reverseKeyByDefault[defUrl] = k;
      reverseKeyByDefault[defUrl.replace(/^\.\//, '/')] = k;
    });

    Object.keys(platosMap).forEach((k) => {
      if (typeof platosMap[k] === 'string' && platosMap[k].trim()) {
        RESTAURANT_INFO.images[k] = resolveAssetUrl(platosMap[k].trim());
      }
    });

    Object.keys(TRANSLATIONS).forEach((langKey) => {
      const menuCats =
        TRANSLATIONS[langKey] &&
        TRANSLATIONS[langKey].menu &&
        TRANSLATIONS[langKey].menu.categories;
      if (!Array.isArray(menuCats)) return;
      menuCats.forEach((cat) => {
        if (!Array.isArray(cat.dishes)) return;
        cat.dishes.forEach((dish) => {
          const matchedKey =
            dish.imageKey ||
            reverseKeyByDefault[dish.image] ||
            reverseKeyByDefault[resolveAssetUrl(dish.image)];
          if (matchedKey && RESTAURANT_INFO.images[matchedKey]) {
            const nextUrl = resolveAssetUrl(RESTAURANT_INFO.images[matchedKey]);
            if (dish.image !== nextUrl) changed = true;
            dish.imageKey = matchedKey;
            dish.image = nextUrl;
          }
        });
      });
    });

    return changed;
  }

  function renderImageSlot(slot, entry) {
    if (!slot) return;
    if (!entry || (!entry.webp && !entry.jpg && !entry.src)) {
      activateWoodSlotFallback(slot);
      return;
    }

    const isDecorative = Boolean(entry.decorative || slot.hasAttribute('data-decorative-bg'));
    const isEager = Boolean(entry.eager || slot.getAttribute('data-img-eager') === 'true');
    const i18nAltKey = slot.getAttribute('data-i18n-alt');
    const translatedAlt = i18nAltKey ? getByPath(TRANSLATIONS[state.lang], i18nAltKey) : '';
    const altText = isDecorative
      ? ''
      : (typeof translatedAlt === 'string' && translatedAlt) ||
        entry.alt ||
        slot.getAttribute('data-fallback-alt') ||
        'Can Trencadis';

    const picture = document.createElement('picture');

    const avifSrcset = resolveAssetSrcset(entry.avifSrcset || entry.avif || '');
    if (avifSrcset) {
      const sourceAvif = document.createElement('source');
      sourceAvif.type = 'image/avif';
      sourceAvif.srcset = avifSrcset;
      if (entry.sizes) sourceAvif.sizes = entry.sizes;
      picture.appendChild(sourceAvif);
    }

    const webpSrcset = resolveAssetSrcset(entry.webpSrcset || entry.webp || (entry.src && !/\.(webp|jpg|jpeg|png|avif)$/i.test(entry.src) ? `${entry.src}.webp` : ''));
    if (webpSrcset) {
      const sourceWebp = document.createElement('source');
      sourceWebp.type = 'image/webp';
      sourceWebp.srcset = webpSrcset;
      if (entry.sizes) sourceWebp.sizes = entry.sizes;
      picture.appendChild(sourceWebp);
    }

    const fallbackImgSrc = resolveAssetUrl(
      entry.webp ||
        entry.jpg ||
        (entry.src && /\.(webp|jpg|jpeg|png|avif)$/i.test(entry.src) ? entry.src : entry.src ? `${entry.src}.webp` : '')
    );
    const img = document.createElement('img');
    img.src = fallbackImgSrc;
    img.alt = altText;
    img.decoding = 'async';
    img.loading = isEager ? 'eager' : 'lazy';
    if (isEager) {
      img.setAttribute('fetchpriority', 'high');
    }
    if (entry.width) img.width = Number(entry.width);
    if (entry.height) img.height = Number(entry.height);
    if (slot.hasAttribute('data-img-class')) {
      img.className = slot.getAttribute('data-img-class') || '';
    }
    if (i18nAltKey) {
      img.setAttribute('data-i18n-alt', i18nAltKey);
    }
    if (slot.hasAttribute('data-fallback-alt')) {
      img.setAttribute('data-fallback-alt', slot.getAttribute('data-fallback-alt') || altText);
    }
    if (slot.hasAttribute('data-fallback-kind')) {
      img.setAttribute('data-fallback-kind', slot.getAttribute('data-fallback-kind') || '');
    }
    if (isDecorative) {
      img.setAttribute('data-decorative-bg', 'true');
    }

    img.addEventListener('error', () => {
      activateWoodSlotFallback(slot, altText);
    });

    picture.appendChild(img);
    slot.classList.remove('is-img-fallback');
    slot.style.display = '';
    slot.innerHTML = '';
    slot.appendChild(picture);
  }

  function renderImages() {
    const slots = Array.from(document.querySelectorAll('[data-img-key]'));
    return fetchJsonWithFallback('./assets/data/imagenes.json')
      .then((manifest) => {
        const slotMap = (manifest && manifest.slots) || manifest || {};
        slots.forEach((slot) => {
          const key = slot.getAttribute('data-img-key');
          renderImageSlot(slot, (key && (slotMap[key] || SLOT_IMAGE_FALLBACKS[key])) || null);
        });

        if (manifest && manifest.platos && syncTranslatedDishImages(manifest.platos)) {
          renderMenuContent();
          renderFullMenuPage();
        }

        initParallaxLayers();
      })
      .catch(() => {
        slots.forEach((slot) => {
          const key = slot.getAttribute('data-img-key');
          if (key && SLOT_IMAGE_FALLBACKS[key]) {
            renderImageSlot(slot, SLOT_IMAGE_FALLBACKS[key]);
            return;
          }
          const i18nAltKey = slot.getAttribute('data-i18n-alt');
          const translatedAlt = i18nAltKey ? getByPath(TRANSLATIONS[state.lang], i18nAltKey) : '';
          activateWoodSlotFallback(
            slot,
            (typeof translatedAlt === 'string' && translatedAlt) || slot.getAttribute('data-fallback-alt')
          );
        });
      });
  }

  function wireImageFallbacks(root) {
    try {
      const scope = root || document;
      scope.querySelectorAll('img[data-fallback-alt], img[data-decorative-bg]').forEach((img) => {
        if (img.dataset.fallbackBound === '1') return;
        img.dataset.fallbackBound = '1';
        if (img.complete && img.naturalWidth === 0) {
          applyImageFallback(img);
          return;
        }
        img.addEventListener('error', () => applyImageFallback(img));
      });
    } catch (_) {}
  }

  function centerElementInHorizontalTrack(container, child, smooth) {
    if (!container || !child) return;
    if (container.scrollWidth <= container.clientWidth + 2) return;
    const targetLeft = child.offsetLeft - (container.clientWidth - child.offsetWidth) / 2;
    try {
      container.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: smooth && !isReducedMotion() ? 'smooth' : 'auto',
      });
    } catch (_) {
      container.scrollLeft = Math.max(0, targetLeft);
    }
  }

  function renderMenuTabs() {
    const t = TRANSLATIONS[state.lang];
    const tabsRoot = document.getElementById('menu-tabs');
    if (!tabsRoot) return;

    tabsRoot.innerHTML = t.menu.categories
      .map((cat) => {
        const active = cat.id === state.activeCategory;
        return `
          <button
            type="button"
            role="tab"
            class="menu-tab-btn${active ? ' is-active' : ''}"
            data-cat-id="${escapeHtml(cat.id)}"
            aria-selected="${active}"
          >
            ${escapeHtml(cat.label)}
          </button>
        `;
      })
      .join('');

    tabsRoot.querySelectorAll('[data-cat-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextId = btn.getAttribute('data-cat-id');
        if (!nextId || nextId === state.activeCategory) return;
        state.activeCategory = nextId;
        renderMenuTabs();
        renderMenuContent(true);
        const activeTab = tabsRoot.querySelector('.menu-tab-btn.is-active');
        centerElementInHorizontalTrack(tabsRoot, activeTab, true);
      });
    });
  }

  function formatAnimatedNumberTemplate(template, progress) {
    const raw = String(template || '').trim();
    if (!raw) return raw;
    return raw.replace(/\d+(?:[.,]\d+)?/g, (token) => {
      const hasComma = token.includes(',');
      const hasDot = !hasComma && token.includes('.');
      const decPart = hasComma ? token.split(',')[1] : hasDot ? token.split('.')[1] : '';
      const decimals = decPart ? decPart.length : 0;
      const target = parseFloat(token.replace(',', '.'));
      if (!Number.isFinite(target)) return token;
      const val = target * progress;
      const fixed = val.toFixed(decimals);
      return hasComma ? fixed.replace('.', ',') : fixed;
    });
  }

  function animateNumericLabel(el, duration, fromRatio) {
    if (!el) return;
    const raw = el.getAttribute('data-count-template') || String(el.textContent || '').trim();
    if (!raw || !/\d/.test(raw)) return;
    el.setAttribute('data-count-template', raw);
    const startRatio = typeof fromRatio === 'number' ? fromRatio : 0;

    if (isReducedMotion() || duration <= 0) {
      el.textContent = raw;
      return;
    }

    countUp(el, startRatio, 1, duration, (ratio) => formatAnimatedNumberTemplate(raw, ratio));
  }

  function renderMenuStatsStrip(targetId) {
    const root = document.getElementById(targetId);
    if (!root) return;
    const t = TRANSLATIONS[state.lang] || TRANSLATIONS.ca;
    const menu = (t && t.menu) || TRANSLATIONS.ca.menu;
    const cats = Array.isArray(menu.categories) ? menu.categories : [];

    const canonicalCatMap = {
      pica: 'pica',
      horta: 'horta',
      ous: 'pica',
      arrossos: 'arrossos',
      carns: 'carns',
      mar: 'mar',
      postres: 'postres-celler',
      'postres-celler': 'postres-celler',
    };
    const distinctCats = new Set();
    let totalDishes = 0;
    let glutenFreeCount = 0;

    cats.forEach((cat) => {
      const mapped = canonicalCatMap[String(cat.id || '').toLowerCase()] || cat.id || '';
      if (mapped) distinctCats.add(mapped);
      const dishes = Array.isArray(cat.dishes) ? cat.dishes : [];
      totalDishes += dishes.length;
      dishes.forEach((dish) => {
        const tags = Array.isArray(dish.tags) ? dish.tags : [];
        if (tags.some((tag) => /^(sense gluten|sin gluten|gluten-free)$/i.test(String(tag).trim()))) {
          glutenFreeCount += 1;
        }
      });
    });
    const totalSections = distinctCats.size || cats.length;

    const statsLabels = menu.stats || {
      sections: 'Seccions',
      dishes: 'Plats i tapes',
      glutenFree: 'Sense gluten',
      allergens: 'Al·lèrgens controlats',
    };

    const metrics = [
      { key: 'sections', from: 1, to: totalSections, label: statsLabels.sections },
      { key: 'dishes', from: 0, to: totalDishes, label: statsLabels.dishes },
      { key: 'glutenFree', from: 0, to: glutenFreeCount, label: statsLabels.glutenFree },
      { key: 'allergens', from: 0, to: 14, label: statsLabels.allergens },
    ];

    const alreadyAnimated = root.dataset.statsAnimated === '1';

    root.setAttribute('aria-live', 'off');
    root.innerHTML = metrics
      .map(
        (m) => `
          <div class="menu-stat-item" aria-label="${escapeHtml(`${m.to} ${m.label}`)}">
            <span
              class="menu-stat-value tabular-nums"
              data-stat-from="${m.from}"
              data-stat-to="${m.to}"
              aria-hidden="true"
            >${alreadyAnimated || isReducedMotion() ? m.to : m.from}</span>
            <span class="menu-stat-label">${escapeHtml(m.label)}</span>
          </div>
        `
      )
      .join('');

    if (alreadyAnimated || isReducedMotion()) return;

    whenVisible(
      root,
      (stripEl) => {
        if (stripEl.dataset.statsAnimated === '1') return;
        stripEl.dataset.statsAnimated = '1';
        stripEl.querySelectorAll('.menu-stat-value').forEach((valEl, idx) => {
          const from = Number(valEl.getAttribute('data-stat-from')) || 0;
          const to = Number(valEl.getAttribute('data-stat-to')) || 0;
          countUp(valEl, from, to, 1200 + idx * 160, (v) => String(Math.round(v)));
        });
      },
      { threshold: 0.35, rootMargin: '0px' }
    );
  }

  function animateMenuPrices(scope, immediate) {
    const root = scope || document;
    const priceEls = Array.from(root.querySelectorAll('.dish-price[data-price-raw]'));
    if (!priceEls.length) return;

    if (isReducedMotion()) {
      priceEls.forEach((el) => {
        el.textContent = el.getAttribute('data-price-raw') || el.textContent;
      });
      return;
    }

    priceEls.forEach((el, idx) => {
      if (el.dataset.priceAnimated === '1' && !immediate) return;
      const raw = el.getAttribute('data-price-raw') || String(el.textContent || '').trim();
      el.setAttribute('data-count-template', raw);

      const trigger = (target) => {
        if (target.dataset.priceAnimated === '1' && !immediate) return;
        target.dataset.priceAnimated = '1';
        animateNumericLabel(target, 440 + Math.min(idx, 6) * 28, 0);
      };

      if (immediate) {
        el.textContent = formatAnimatedNumberTemplate(raw, 0);
        trigger(el);
      } else {
        whenVisible(el, trigger);
      }
    });
  }

  function buildImportantMenuNoteHtml(t) {
    const menu = (t && t.menu) || TRANSLATIONS.ca.menu;
    if (!menu || !menu.importantBody) return '';
    return `
      <aside class="menu-important-note" data-reveal>
        <p class="menu-important-label">${escapeHtml(menu.importantLabel || 'Condicions importants')}</p>
        <p class="menu-important-body">${escapeHtml(menu.importantBody)}</p>
      </aside>
    `;
  }

  function renderMenuContent(isTabSwitch) {
    const t = TRANSLATIONS[state.lang];
    const container = document.getElementById('menu-content');
    if (!container) return;

    renderMenuStatsStrip('menu-stats-strip');

    const isHomePage =
      ((document.body && document.body.dataset.page) || 'index') === 'index' &&
      !document.getElementById('full-menu-body');

    const currentCat =
      t.menu.categories.find((c) => c.id === state.activeCategory) || t.menu.categories[0];

    const featured = currentCat.dishes.filter((d) => Boolean(d.featured));
    const regular = currentCat.dishes.filter((d) => !d.featured);

    let html = `
      <div class="category-head">
        <h3 class="category-title">${escapeHtml(currentCat.label)}</h3>
        <p class="category-subtitle">${escapeHtml(currentCat.subtitle)}</p>
      </div>
    `;

    if (featured.length > 0) {
      html += `<div class="featured-block"><p class="featured-label">${escapeHtml(
        t.menu.featuredLabel
      )}</p>`;

      if (featured.length === 1) {
        const dish = featured[0];
        const imgHtml = buildDishImageHtml(dish.image, dish.name, undefined, dish);
        const conditionHtml = dish.condition
          ? `<p class="dish-condition">${escapeHtml(dish.condition)}</p>`
          : '';
        const tagsHtml =
          dish.tags && dish.tags.length > 0
            ? `<p class="dish-tags dish-tags--ruled">${escapeHtml(dish.tags.join(', '))}</p>`
            : '';
        html += `
          <div class="dish-card dish-card--single dish-hover-card" data-reveal>
            <article class="dish-single-grid">
              ${imgHtml ? `<div>${imgHtml}</div>` : ''}
              <div>
                <div class="dish-row-top dish-row-top--ruled">
                  <h4 class="dish-name dish-name--featured">${escapeHtml(dish.name)}</h4>
                  <div class="dish-price-action">
                    <span class="dish-price dish-price--featured" data-price-raw="${escapeHtml(dish.price)}">${escapeHtml(dish.price)}</span>
                    ${buildDishOrderControlHtml(dish, currentCat)}
                  </div>
                </div>
                <p class="dish-desc">${escapeHtml(dish.description)}</p>
                ${conditionHtml}
                ${tagsHtml}
              </div>
            </article>
          </div>
        `;
      } else {
        html += `<div class="featured-grid">`;
        featured.forEach((dish) => {
          const conditionHtml = dish.condition
            ? `<p class="dish-condition">${escapeHtml(dish.condition)}</p>`
            : '';
          const tagsHtml =
            dish.tags && dish.tags.length > 0
              ? `<p class="dish-tags dish-tags--ruled">${escapeHtml(dish.tags.join(', '))}</p>`
              : '';
          html += `
            <div class="dish-card dish-hover-card" data-reveal>
              <article class="dish-card--featured">
                ${buildDishImageHtml(dish.image, dish.name, undefined, dish)}
                <div class="dish-featured-body">
                  <div>
                    <div class="dish-row-top">
                      <h4 class="dish-name dish-name--featured">${escapeHtml(dish.name)}</h4>
                      <div class="dish-price-action">
                        <span class="dish-price dish-price--featured" data-price-raw="${escapeHtml(dish.price)}">${escapeHtml(dish.price)}</span>
                        ${buildDishOrderControlHtml(dish, currentCat)}
                      </div>
                    </div>
                    <p class="dish-desc">${escapeHtml(dish.description)}</p>
                    ${conditionHtml}
                  </div>
                  ${tagsHtml}
                </div>
              </article>
            </div>
          `;
        });
        html += `</div>`;
      }

      html += `</div>`;
    }

    if (regular.length > 0) {
      html += `<div class="regular-grid">`;
      regular.forEach((dish) => {
        const imgHtml = buildDishImageHtml(dish.image, dish.name, '(max-width: 719px) 112px, 140px', dish);
        const conditionHtml = dish.condition
          ? `<p class="dish-condition">${escapeHtml(dish.condition)}</p>`
          : '';
        const tagsHtml =
          dish.tags && dish.tags.length > 0
            ? `<p class="dish-tags">${escapeHtml(dish.tags.join(', '))}</p>`
            : '';
        html += `
          <div class="dish-card dish-hover-card" data-reveal>
            <article class="dish-card--regular">
              ${imgHtml ? `<div class="dish-thumb-wrap">${imgHtml}</div>` : ''}
              <div class="dish-regular-body">
                <div>
                  <div class="dish-row-top dish-row-top--ruled">
                    <h4 class="dish-name dish-name--regular">${escapeHtml(dish.name)}</h4>
                    <div class="dish-price-action">
                      <span class="dish-price dish-price--regular" data-price-raw="${escapeHtml(dish.price)}">${escapeHtml(dish.price)}</span>
                      ${buildDishOrderControlHtml(dish, currentCat)}
                    </div>
                  </div>
                  <p class="dish-desc">${escapeHtml(dish.description)}</p>
                  ${conditionHtml}
                </div>
                ${tagsHtml}
              </div>
            </article>
          </div>
        `;
      });
      html += `</div>`;
    }

    html += buildImportantMenuNoteHtml(t);

    if (isHomePage) {
      const viewFullLabel = t.menu.viewFullArrowBtn || t.menu.viewFullBtn || 'Veure la Carta Completa →';
      html += `
        <div class="menu-full-cta-wrap" data-reveal>
          <a href="./carta.html" id="view-full-menu-btn" class="btn-gold btn-gold-metallic btn-gold--cta magnetic-btn" data-track-event="carta_view">
            <span>${escapeHtml(viewFullLabel)}</span>
          </a>
        </div>
      `;
    }

    const prevScrollY = window.scrollY || window.pageYOffset || 0;
    if (!isTabSwitch && prevScrollY > 0 && container.offsetHeight > 0) {
      container.style.minHeight = `${container.offsetHeight}px`;
    }

    container.style.animation = 'none';
    void container.offsetWidth;
    container.style.animation = '';
    container.innerHTML = html;

    if (!isTabSwitch && prevScrollY > 0) {
      if (Math.abs((window.scrollY || window.pageYOffset || 0) - prevScrollY) > 2) {
        window.scrollTo({ top: prevScrollY, behavior: 'auto' });
      }
      window.requestAnimationFrame(() => {
        container.style.minHeight = '';
      });
    } else {
      container.style.minHeight = '';
    }

    wireImageFallbacks(container);
    initTiltCards(container);
    applyStaggerReveals(container.querySelectorAll('.dish-card, .menu-important-note, .menu-full-cta-wrap'), 28);
    animateMenuPrices(container, Boolean(isTabSwitch));
  }

  function renderFullMenuPage() {
    const t = TRANSLATIONS[state.lang];
    const body = document.getElementById('full-menu-body');
    const catNav = document.getElementById('carta-cat-nav');
    const specialsGrid = document.getElementById('carta-specials-grid');
    let skipSpyUntil = 0;

    renderMenuStatsStrip('carta-stats-strip');

    try {
      if (document.getElementById('carta-pro-root')) {
        initCartaProShowcase('#carta-pro-root', { defaultView: 'full' });
      }
    } catch (_) {}

    if (catNav) {
      catNav.innerHTML = t.menu.categories
        .map(
          (cat, idx) =>
            `<a href="#carta-cat-${escapeHtml(cat.id)}" class="menu-tab-btn carta-cat-link${idx === 0 ? ' is-active' : ''}">${escapeHtml(
              cat.label
            )}</a>`
        )
        .join('');

      catNav.querySelectorAll('.carta-cat-link').forEach((link) => {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          const target = document.querySelector(link.getAttribute('href'));
          if (target) {
            skipSpyUntil = Date.now() + 750;
            target.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth', block: 'start' });
            catNav.querySelectorAll('.carta-cat-link').forEach((l) => l.classList.remove('is-active'));
            link.classList.add('is-active');
            centerElementInHorizontalTrack(catNav, link, true);
          }
        });
      });
    }

    if (body) {
      const hasInteractiveCartaPro = Boolean(document.getElementById('carta-pro-root'));
      const mountFullFallback = () => {
        if (!body || body.dataset.ctFallbackRendered === state.lang) return;
        const activeT = TRANSLATIONS[state.lang] || t;
        const sectionsHtml = activeT.menu.categories
          .map((cat) => {
            const dishesHtml = cat.dishes
              .map((dish) => {
                const imgHtml = buildDishImageHtml(dish.image, dish.name, '(max-width: 719px) 112px, 140px', dish);
                const conditionHtml = dish.condition
                  ? `<p class="dish-condition">${escapeHtml(dish.condition)}</p>`
                  : '';
                const tagsHtml =
                  dish.tags && dish.tags.length > 0
                    ? `<p class="dish-tags">${escapeHtml(dish.tags.join(', '))}</p>`
                    : '';
                return `
                  <div class="dish-card dish-hover-card" data-reveal>
                    <article class="dish-card--regular">
                      ${imgHtml ? `<div class="dish-thumb-wrap">${imgHtml}</div>` : ''}
                      <div class="dish-regular-body">
                        <div>
                          <div class="dish-row-top dish-row-top--ruled">
                            <h3 class="dish-name dish-name--regular">${escapeHtml(dish.name)}</h3>
                            <div class="dish-price-action">
                              <span class="dish-price dish-price--regular" data-price-raw="${escapeHtml(dish.price)}">${escapeHtml(dish.price)}</span>
                              ${buildDishOrderControlHtml(dish, cat)}
                            </div>
                          </div>
                          <p class="dish-desc">${escapeHtml(dish.description)}</p>
                          ${conditionHtml}
                        </div>
                        ${tagsHtml}
                      </div>
                    </article>
                  </div>
                `;
              })
              .join('');

            return `
              <section id="carta-cat-${escapeHtml(cat.id)}" class="fullmenu-cat-section">
                <div class="category-head">
                  <h2 class="category-title">${escapeHtml(cat.label)}</h2>
                  <p class="category-subtitle">${escapeHtml(cat.subtitle)}</p>
                </div>
                <div class="regular-grid">${dishesHtml}</div>
              </section>
            `;
          })
          .join('');

        const prevScrollY = window.scrollY || window.pageYOffset || 0;
        if (prevScrollY > 0 && body.offsetHeight > 0) {
          body.style.minHeight = `${body.offsetHeight}px`;
        }

        body.innerHTML = sectionsHtml + buildImportantMenuNoteHtml(activeT);
        body.dataset.ctFallbackRendered = state.lang;

        if (prevScrollY > 0) {
          if (Math.abs((window.scrollY || window.pageYOffset || 0) - prevScrollY) > 2) {
            window.scrollTo({ top: prevScrollY, behavior: 'auto' });
          }
          window.requestAnimationFrame(() => {
            body.style.minHeight = '';
          });
        } else {
          body.style.minHeight = '';
        }

        wireImageFallbacks(body);
        initTiltCards(body);
        body.querySelectorAll('.regular-grid').forEach((grid) => {
          applyStaggerReveals(grid.querySelectorAll('.dish-card'), 28);
        });
        applyStaggerReveals(body.querySelectorAll('.menu-important-note'), 28);
        animateMenuPrices(body, false);
      };

      window.__ctMountFullMenuFallback = mountFullFallback;
      if (!window.__ctBeforePrintFallbackBound) {
        window.__ctBeforePrintFallbackBound = true;
        window.addEventListener('beforeprint', () => {
          if (typeof window.__ctMountFullMenuFallback === 'function') {
            window.__ctMountFullMenuFallback();
          }
        });
      }

      if (!hasInteractiveCartaPro || body.classList.contains('is-fallback-visible')) {
        mountFullFallback();
      } else {
        body.innerHTML = '';
        delete body.dataset.ctFallbackRendered;
      }

      if (catNav && 'IntersectionObserver' in window) {
        if (window.__ctCartaScrollSpy) {
          window.__ctCartaScrollSpy.disconnect();
        }
        const catSections = Array.from(body.querySelectorAll('.fullmenu-cat-section'));
        const setActiveCartaLink = (secId) => {
          const activeHref = `#${secId}`;
          let activeLink = null;
          catNav.querySelectorAll('.carta-cat-link').forEach((link) => {
            const isMatch = link.getAttribute('href') === activeHref;
            link.classList.toggle('is-active', isMatch);
            if (isMatch) activeLink = link;
          });
          if (activeLink) {
            centerElementInHorizontalTrack(catNav, activeLink, false);
          }
        };
        const spy = new IntersectionObserver(
          (entries) => {
            if (Date.now() < skipSpyUntil) return;
            const visible = entries
              .filter((e) => e.isIntersecting)
              .sort((a, b) => Math.abs(a.boundingClientRect.top) - Math.abs(b.boundingClientRect.top));
            if (visible[0] && visible[0].target && visible[0].target.id) {
              setActiveCartaLink(visible[0].target.id);
            }
          },
          { rootMargin: '-25% 0px -60% 0px', threshold: 0.01 }
        );
        catSections.forEach((sec) => spy.observe(sec));
        window.__ctCartaScrollSpy = spy;
      }
    }

    if (specialsGrid && Array.isArray(t.menu.specialMenus)) {
      specialsGrid.innerHTML = t.menu.specialMenus
        .map((sp) => {
          const parsedPrice = parseFloat(String(sp.price).replace(',', '.').replace(/[^\d.]/g, ''));
          const priceAttr = Number.isFinite(parsedPrice)
            ? ` data-price-value="${parsedPrice.toFixed(2)}"`
            : '';
          return `
            <article class="carta-special-card" data-reveal>
              <div class="carta-special-head">
                <h3 class="carta-special-title">${escapeHtml(sp.title)}</h3>
                <span class="carta-special-price tabular-nums"${priceAttr}>${escapeHtml(sp.price)}</span>
              </div>
              <p class="carta-special-desc">${escapeHtml(sp.description)}</p>
            </article>
          `;
        })
        .join('');

      applyStaggerReveals(specialsGrid.querySelectorAll('.carta-special-card'), 40);
      initSpecialPriceCounters(specialsGrid);
    }
  }

  /* Booking & calendar (Phase 3: No-commission WhatsApp + ICS structured flow) */
  const SHIFT_TIMES = {
    comida: ['13:00', '13:30', '14:00', '14:30', '15:00', '15:30'],
    cena: ['20:00', '20:30', '21:00', '21:30', '22:00', '22:30'],
  };
  const GUEST_OPTIONS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '>12'];

  function formatIcsTimestamp(dateStr, timeStr, addMinutes) {
    const partsDate = dateStr.split('-').map(Number);
    const partsTime = timeStr.split(':').map(Number);
    const local = new Date(
      partsDate[0] || 2026,
      (partsDate[1] || 1) - 1,
      partsDate[2] || 1,
      partsTime[0] || 20,
      partsTime[1] || 30,
      0
    );
    if (addMinutes) {
      local.setMinutes(local.getMinutes() + addMinutes);
    }
    const pad = (n) => String(n).padStart(2, '0');
    return `${local.getFullYear()}${pad(local.getMonth() + 1)}${pad(local.getDate())}T${pad(
      local.getHours()
    )}${pad(local.getMinutes())}00`;
  }

  function escapeIcsText(val) {
    return String(val)
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\n/g, '\\n');
  }

  function isPreHandoverPreview() {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('live') === '1') return false;
    } catch (_) {}
    return Boolean(RESTAURANT_CONFIG.preHandoverPreview);
  }

  function handlePreHandoverWaPreview(url, isAutoSubmit) {
    try {
      const parsed = new URL(url, window.location.href);
      const rawMsg = parsed.searchParams.get('text') || '';
      if (rawMsg && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(rawMsg).catch(() => {});
      }
    } catch (_) {}

    const msgs = {
      ca: isAutoSubmit
        ? "Vista prèvia: missatge copiat al portapapers sense enviar-lo al local fins a l'activació."
        : "Web en demostració: l'enviament directe per WhatsApp s'activarà en lliurar-la al local.",
      es: isAutoSubmit
        ? 'Vista previa: mensaje copiado al portapapeles sin enviarlo al local hasta su activación.'
        : 'Web en demostración: el envío directo por WhatsApp se activará al entregarla al local.',
      en: isAutoSubmit
        ? 'Preview mode: message copied to clipboard without sending to the restaurant until launch.'
        : 'Demo preview: live WhatsApp dispatch activates once handed over to the restaurant.',
    };
    showToast(msgs[state.lang] || msgs.es);
  }

  function openExternalLinkSafe(url) {
    if (String(url || '').includes('wa.me') && isPreHandoverPreview()) {
      handlePreHandoverWaPreview(url, true);
      return;
    }
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function mountBookingForm(containerId, options) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const compact = Boolean(options && options.compact);
    let pendingOrder = '';
    try {
      pendingOrder = sessionStorage.getItem(PENDING_BOOKING_ORDER_KEY) || '';
      if (pendingOrder) {
        sessionStorage.removeItem(PENDING_BOOKING_ORDER_KEY);
      }
    } catch (_) {}

    const detectedCountry = getCountryMeta('', detectCountryFromBrowserLang());
    const formState = {
      party: '2',
      shift: 'cena',
      date: getNextOpenBookingDateIso(getTodayISO()),
      time: '21:00',
      zoneIndex: 0,
      reserveRice: false,
      name: '',
      email: '',
      phoneCountry: detectedCountry.code,
      phonePrefix: detectedCountry.prefix,
      phonePlaceholder: detectedCountry.placeholder,
      phone: '',
      hp: '',
      notes: pendingOrder,
      privacyAccepted: false,
      marketingAccepted: false,
      errors: {},
      submitError: null,
      isSubmitting: false,
      submittedRef: null,
      waUrl: '',
      reminderSaved: false,
    };

    function buildWhatsAppBookingUrl() {
      const b = TRANSLATIONS[state.lang].booking;
      const selectedZone = b.zones[formState.zoneIndex] || b.zones[0];
      const shiftLabel = formState.shift === 'comida' ? b.shiftLunch : b.shiftDinner;
      const lines = [
        `CAN TRENCADIS, ${b.tabTable}`,
        `Ref: ${formState.submittedRef || 'WEB'}`,
        `${b.summaryGuest}: ${formState.name.trim()} (${formState.phone.trim()})`,
        `${b.dateLabel}: ${formState.date}, ${shiftLabel} (${formState.time} h)`,
        `${b.guestsLabelSummary}: ${formState.party} ${b.guestsUnit}, ${selectedZone}`,
      ];
      if (formState.reserveRice) lines.push(b.riceReservedValue);
      if (formState.notes.trim()) {
        lines.push(`${b.summaryNotes}: ${formState.notes.trim()}`);
      }
      const waNumber = normalizeDigitsPhone(RESTAURANT_INFO.whatsapp || RESTAURANT_INFO.phone) || '34934508978';
      return `https://wa.me/${waNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
    }

    function downloadCalendarIcs() {
      if (!formState.submittedRef) return;
      const b = TRANSLATIONS[state.lang].booking;
      const selectedZone = b.zones[formState.zoneIndex] || b.zones[0];
      const summaryTitle = `${b.reminderTitleTable} (${formState.party} ${b.guestsUnit})`;
      const details = `${b.confirmBadge} ${formState.submittedRef}, ${formState.party} ${b.guestsUnit}, ${selectedZone}${
        formState.reserveRice ? `, ${b.riceReservedValue}` : ''
      }`;

      downloadReservationIcs({
        reference: formState.submittedRef,
        date: formState.date,
        time: formState.time,
        durationMinutes: 90,
        summary: summaryTitle,
        location: `${RESTAURANT_INFO.street}, ${RESTAURANT_INFO.district}`,
        description: `${details}. ${b.confirmBody}`,
        alarmMinutes: 120,
      });
      trackEvent('booking_ics_download', { source: 'confirmacion' });
      formState.reminderSaved = true;
      render();
    }

    function render() {
      const b = TRANSLATIONS[state.lang].booking;
      const selectedZone = b.zones[formState.zoneIndex] || b.zones[0];
      const suffix = compact ? 'm' : 'p';
      const todayIso = getTodayISO();
      const maxDateIso = getDateOffsetISO(60);
      const telHref = `tel:+${normalizeDigitsPhone(RESTAURANT_INFO.whatsapp || '34934508978')}`;
      const slots = SHIFT_TIMES[formState.shift] || SHIFT_TIMES.cena;
      if (!slots.includes(formState.time)) {
        formState.time = slots[0];
      }

      if (formState.submittedRef) {
        const waUrl = formState.waUrl || buildWhatsAppBookingUrl();
        container.innerHTML = `
          <div class="booking-confirm-card">
            <div class="paper-cotton-grain" aria-hidden="true"></div>
            <div class="confirm-inner">
              <div class="confirm-head">
                <svg class="icon-svg confirm-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10"></circle>
                  <path d="m9 12 2 2 4-4"></path>
                </svg>
                <div class="confirm-head-copy">
                  <p class="section-kicker tabular-nums">
                    ${escapeHtml(b.confirmBadge)} ${escapeHtml(formState.submittedRef)}
                  </p>
                  <h4 class="confirm-title" tabindex="-1">
                    ${escapeHtml(b.confirmTitleTable)}
                  </h4>
                  <p class="confirm-body">${escapeHtml(b.confirmNotice || b.confirmBody)}</p>
                </div>
              </div>

              <dl class="confirm-summary">
                <div>
                  <dt>${escapeHtml(b.summaryGuest)}</dt>
                  <dd>${escapeHtml(formState.name)}, ${escapeHtml(formState.phone.trim())}</dd>
                </div>
                <div>
                  <dt>${escapeHtml(b.summaryDate)}</dt>
                  <dd class="tabular-nums">${escapeHtml(formState.date)}, ${escapeHtml(
          formState.time
        )} h</dd>
                </div>
                <div>
                  <dt>${escapeHtml(b.guestsLabelSummary)}</dt>
                  <dd>${escapeHtml(formState.party)} ${escapeHtml(b.guestsUnit)}, ${escapeHtml(
          selectedZone
        )}</dd>
                </div>
                ${
                  formState.reserveRice
                    ? `<div class="confirm-span-3">
                        <dt>${escapeHtml(b.summaryRiceAddon)}</dt>
                        <dd class="accent-terracotta">${escapeHtml(b.riceReservedValue)}</dd>
                      </div>`
                    : ''
                }
                ${
                  formState.notes.trim()
                    ? `<div class="confirm-span-3">
                        <dt>${escapeHtml(b.summaryNotes)}</dt>
                        <dd class="confirm-notes-dd">${escapeHtml(formState.notes.trim())}</dd>
                      </div>`
                    : ''
                }
                <div class="confirm-span-3">
                  <dt>${escapeHtml(b.summaryAddress)}</dt>
                  <dd>${escapeHtml(RESTAURANT_INFO.street)}, ${escapeHtml(
          RESTAURANT_INFO.district
        )}</dd>
                </div>
              </dl>

              <div class="confirm-actions">
                <a
                  href="${escapeHtml(waUrl)}"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="btn-primary btn-gold-metallic magnetic-btn"
                  data-track-event="whatsapp_click"
                >
                  <span>${escapeHtml(b.whatsappBtn || 'WhatsApp')}</span>
                </a>

                <button type="button" class="btn-secondary btn-gold-metallic magnetic-btn" data-action="ics">
                  <svg class="icon-sm ${
                    formState.reminderSaved ? '' : 'accent-terracotta'
                  }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    ${
                      formState.reminderSaved
                        ? '<polyline points="20 6 9 17 4 12"></polyline>'
                        : '<path d="M8 2v4"></path><path d="M16 2v4"></path><rect width="18" height="18" x="3" y="4" rx="2"></rect><path d="M3 10h18"></path><path d="M12 14v4"></path><path d="M10 16h4"></path>'
                    }
                  </svg>
                  <span>${escapeHtml(
                    formState.reminderSaved ? b.reminderSavedBtn : b.addReminderBtn
                  )}</span>
                </button>
              </div>

              <p class="confirm-fallback-links">
                ${escapeHtml(b.confirmFallback || '')}
                <a href="${escapeHtml(telHref)}" data-track-event="telefono_click">934 50 89 78</a>
                ·
                <a href="mailto:${escapeHtml(RESTAURANT_INFO.email)}">${escapeHtml(RESTAURANT_INFO.email)}</a>
              </p>

              <button type="button" class="confirm-modify-btn" data-action="modify">
                ${escapeHtml(b.modifyBtn)}
              </button>
            </div>
          </div>
        `;

        const icsBtn = container.querySelector('[data-action="ics"]');
        const modBtn = container.querySelector('[data-action="modify"]');
        if (icsBtn) icsBtn.addEventListener('click', downloadCalendarIcs);
        if (modBtn) {
          modBtn.addEventListener('click', () => {
            formState.submittedRef = null;
            render();
          });
        }
        initMagneticButtons(container);
        return;
      }

      const noticeId = `res-notice-${suffix}`;
      const isLargeGroup = formState.party === '>12';

      container.innerHTML = `
        <form id="form-reservas" class="booking-form" action="${escapeHtml(getFormbaseEndpoint())}" method="POST" aria-describedby="${escapeHtml(noticeId)}" novalidate>
          <input type="hidden" name="tipo" value="reserva" />
          <input type="hidden" name="origen" value="${escapeHtml(getFormOriginPage())}" />
          <input type="hidden" name="idioma" value="${escapeHtml(state.lang)}" data-form-lang />
          <div class="datetime-grid${compact ? '' : ' datetime-grid--wide'}">
            <div>
              <label for="res-date-${suffix}" class="field-label">
                <svg class="icon-xs accent-terracotta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M8 2v4"></path><path d="M16 2v4"></path>
                  <rect width="18" height="18" x="3" y="4" rx="2"></rect>
                  <path d="M3 10h18"></path>
                </svg>
                ${escapeHtml(b.dateLabel)}
              </label>
              <span class="field-underline-wrap">
                <input
                  id="res-date-${suffix}"
                  name="fecha"
                  type="date"
                  min="${escapeHtml(todayIso)}"
                  max="${escapeHtml(maxDateIso)}"
                  value="${escapeHtml(formState.date)}"
                  aria-invalid="${Boolean(formState.errors.date)}"
                  ${formState.errors.date ? `aria-describedby="err-date-${suffix}"` : ''}
                  class="field-input tabular-nums"
                  data-field="date"
                  required
                />
              </span>
              <p id="res-date-human-${suffix}" class="field-hint reservar-date-human" aria-live="polite"></p>
              ${
                formState.errors.date
                  ? `<p id="err-date-${suffix}" role="alert" aria-live="polite" class="field-error">
                      ${escapeHtml(b[formState.errors.date] || formState.errors.date)}
                    </p>`
                  : ''
              }
            </div>

            <div>
              <span class="field-label">
                ${escapeHtml(b.shiftTableLabel)}
              </span>
              <div class="turno-radio-group" role="radiogroup" aria-label="${escapeHtml(b.shiftTableLabel)}">
                <label class="turno-radio-pill${formState.shift === 'comida' ? ' is-active' : ''}">
                  <input type="radio" name="servicio" value="comida" data-shift="comida" ${
        formState.shift === 'comida' ? 'checked' : ''
      } />
                  <span>${escapeHtml(b.shiftLunch || 'Comida')}</span>
                </label>
                <label class="turno-radio-pill${formState.shift === 'cena' ? ' is-active' : ''}">
                  <input type="radio" name="servicio" value="cena" data-shift="cena" ${
        formState.shift === 'cena' ? 'checked' : ''
      } />
                  <span>${escapeHtml(b.shiftDinner || 'Cena')}</span>
                </label>
              </div>
            </div>
          </div>

          <div class="two-col-grid">
            <div>
              <label for="res-time-${suffix}" class="field-label">${escapeHtml(b.timeLabel || 'Hora')}</label>
              <select
                id="res-time-${suffix}"
                name="hora"
                class="field-input tabular-nums"
                data-field="time"
                aria-invalid="${Boolean(formState.errors.time)}"
                ${formState.errors.time ? `aria-describedby="err-time-${suffix}"` : ''}
              >
                ${slots
                  .map(
                    (slot) =>
                      `<option value="${escapeHtml(slot)}"${
                        formState.time === slot ? ' selected' : ''
                      }>${escapeHtml(slot)} h</option>`
                  )
                  .join('')}
              </select>
              ${
                formState.errors.time
                  ? `<p id="err-time-${suffix}" role="alert" aria-live="polite" class="field-error">${escapeHtml(b[formState.errors.time] || formState.errors.time)}</p>`
                  : ''
              }
            </div>

            <div>
              <label for="res-party-${suffix}" class="field-label">${escapeHtml(
              b.guestsSelectLabel || b.guestsLabel
            )}</label>
              <select id="res-party-${suffix}" name="comensales" class="field-input tabular-nums" data-field="party">
                ${GUEST_OPTIONS.map((opt) => {
                  const label =
                    opt === '>12'
                      ? b.largeGroupOption || '> 12'
                      : `${opt} ${escapeHtml(b.guestsUnit)}`;
                  return `<option value="${escapeHtml(opt)}"${
                    formState.party === opt ? ' selected' : ''
                  }>${label}</option>`;
                }).join('')}
              </select>
            </div>
          </div>

          ${
            isLargeGroup
              ? `<div class="booking-large-group" role="note">
                  ${escapeHtml(b.largeGroupHint)}
                  <a href="${escapeHtml(telHref)}" data-track-event="telefono_click">934 50 89 78</a>
                </div>`
              : ''
          }

          <div class="booking-fields-stack">
            <div>
              <span class="field-label">${escapeHtml(b.zoneLabel)}</span>
              <input type="hidden" name="zona" value="${escapeHtml((b.zones && b.zones[formState.zoneIndex]) || 'Sala interior')}" />
              <div class="choice-grid-3">
                ${b.zones
                  .map(
                    (z, idx) => `
                    <button
                      type="button"
                      class="choice-btn${formState.zoneIndex === idx ? ' is-active' : ''}"
                      data-zone="${idx}"
                    >${escapeHtml(z)}</button>
                  `
                  )
                  .join('')}
              </div>
            </div>
            <label class="rice-checkbox-card">
              <input
                type="checkbox"
                name="reservar_arroz"
                value="Sí"
                data-field="reserveRice"
                ${formState.reserveRice ? 'checked' : ''}
              />
              <span>
                <strong class="rice-strong">${escapeHtml(
                  b.preOrderRiceTitle
                )}</strong>: ${escapeHtml(b.preOrderRiceDesc)}
              </span>
            </label>
          </div>

          <div class="two-col-grid">
            <div>
              <label for="res-name-${suffix}" class="field-label">${escapeHtml(
        b.nameLabel
      )}</label>
              <span class="field-underline-wrap">
                <input
                  id="res-name-${suffix}"
                  name="nombre"
                  type="text"
                  autocomplete="name"
                  value="${escapeHtml(formState.name)}"
                  aria-invalid="${Boolean(formState.errors.name)}"
                  ${formState.errors.name ? `aria-describedby="err-name-${suffix}"` : ''}
                  placeholder="${escapeHtml(b.namePlaceholder)}"
                  class="field-input"
                  data-field="name"
                  required
                />
              </span>
              ${
                formState.errors.name
                  ? `<p id="err-name-${suffix}" role="alert" aria-live="polite" class="field-error">
                      ${escapeHtml(b[formState.errors.name] || formState.errors.name)}
                    </p>`
                  : ''
              }
            </div>

            <div>
              <label for="res-email-${suffix}" class="field-label">${escapeHtml(b.emailLabel || 'Correu electrònic')}</label>
              <span class="field-underline-wrap">
                <input
                  id="res-email-${suffix}"
                  name="email"
                  type="email"
                  autocomplete="email"
                  value="${escapeHtml(formState.email)}"
                  aria-invalid="${Boolean(formState.errors.email)}"
                  ${formState.errors.email ? `aria-describedby="err-email-${suffix}"` : ''}
                  placeholder="nom@exemple.com"
                  class="field-input"
                  data-field="email"
                  required
                />
              </span>
              ${
                formState.errors.email
                  ? `<p id="err-email-${suffix}" role="alert" aria-live="polite" class="field-error">
                      ${escapeHtml(b[formState.errors.email] || formState.errors.email)}
                    </p>`
                  : ''
              }
            </div>
          </div>

          <div>
            <label for="res-phone-${suffix}" class="field-label">
              ${escapeHtml(b.phoneLabel)}
            </label>
            <div class="field-phone-wrap phone-input-grid">
              ${renderPhoneCountryCombobox(formState.phonePrefix || '+34', formState.phoneCountry || 'ES', suffix)}
              <input
                id="res-phone-${suffix}"
                name="telefono"
                type="tel"
                inputmode="tel"
                autocomplete="tel"
                enterkeyhint="next"
                spellcheck="false"
                pattern="[+0-9\\s().-]{6,24}"
                value="${escapeHtml(formState.phone)}"
                aria-invalid="${Boolean(formState.errors.phone)}"
                aria-describedby="${escapeHtml(
                  formState.errors.phone
                    ? `err-phone-${suffix} phone-hint-${suffix}`
                    : `phone-hint-${suffix}`
                )}"
                placeholder="${escapeHtml(formState.phonePlaceholder || b.phonePlaceholder || '612 345 678')}"
                class="field-input field-input--phone tabular-nums phone-number-input"
                data-field="phone"
                required
              />
            </div>
            <p id="phone-hint-${suffix}" class="field-hint sr-only">${escapeHtml(
              b.phoneHint || 'Tria el teu país i escriu el número sense prefix.'
            )}</p>
            ${
              formState.errors.phone
                ? `<p id="err-phone-${suffix}" role="alert" aria-live="polite" class="field-error">
                    ${escapeHtml(b[formState.errors.phone] || formState.errors.phone)}
                  </p>`
                : ''
            }
          </div>

          <div class="hp-field" aria-hidden="true">
            <input type="text" name="b_url_security" tabindex="-1" autocomplete="off" aria-hidden="true" data-field="hp" />
          </div>

          <div>
            <label for="res-notes-${suffix}" class="field-label">
              ${escapeHtml(b.notesLabel)}
              <span class="field-optional">${escapeHtml(b.notesOptional)}</span>
            </label>
            <span class="field-underline-wrap">
              <textarea
                id="res-notes-${suffix}"
                name="notas"
                rows="2"
                placeholder="${escapeHtml(b.notesPlaceholder)}"
                class="field-textarea"
                data-field="notes"
              >${escapeHtml(formState.notes)}</textarea>
            </span>
          </div>

          <div class="booking-privacy-row">
            <label for="res-privacy-${suffix}" class="rice-checkbox-card">
              <input
                id="res-privacy-${suffix}"
                name="privacidad"
                value="Aceptada"
                type="checkbox"
                data-field="privacy"
                aria-invalid="${Boolean(formState.errors.privacy)}"
                ${formState.errors.privacy ? `aria-describedby="err-privacy-${suffix}"` : ''}
                ${formState.privacyAccepted ? 'checked' : ''}
                required
              />
              <span>
                ${escapeHtml(b.privacyPrefix || 'Accepto la')}
                <a href="./privacidad.html" class="inline-editorial-link">${escapeHtml(
                  b.privacyLink || 'política de privacitat'
                )}</a>
                ${escapeHtml(b.termsPrefix || 'i les')}
                <a href="./condiciones-reserva.html" class="inline-editorial-link">${escapeHtml(
                  b.termsLink || 'condicions de reserva'
                )}</a>.
              </span>
            </label>
            ${
              formState.errors.privacy
                ? `<p id="err-privacy-${suffix}" role="alert" aria-live="polite" class="field-error">${escapeHtml(
                    b[formState.errors.privacy] || formState.errors.privacy
                  )}</p>`
                : ''
            }
            <label for="res-marketing-${suffix}" class="rice-checkbox-card rice-checkbox-card--optional">
              <input
                id="res-marketing-${suffix}"
                name="novedades_marketing"
                value="Sí"
                type="checkbox"
                data-field="marketing"
                ${formState.marketingAccepted ? 'checked' : ''}
              />
              <span>${escapeHtml(b.marketingOptIn || 'Vull rebre novetats de temporada (opcional).')}</span>
            </label>
            <p class="booking-privacy-rgpd-note">
              ${escapeHtml(
                b.rgpdSummary ||
                  'Responsable: Can Trencadis · Finalitat: gestió de la reserva i comunicacions associades · Drets i més informació:'
              )}
              <a href="./privacidad.html">${escapeHtml(b.privacyLink || 'Privacitat')}</a> ·
              <a href="./aviso-legal.html">${escapeHtml(
                (TRANSLATIONS[state.lang].footer && TRANSLATIONS[state.lang].footer.legalNotice) || 'Avís Legal'
              )}</a> ·
              <a href="./cookies.html">${escapeHtml(
                (TRANSLATIONS[state.lang].footer && TRANSLATIONS[state.lang].footer.cookiesNotice) || 'Cookies'
              )}</a>
            </p>
          </div>

          <p id="${escapeHtml(noticeId)}" class="booking-confirm-notice">
            ${escapeHtml(b.confirmNotice || b.trustNote)}
          </p>
          ${
            b.cancelPolicy
              ? `<p class="booking-cancel-policy">${escapeHtml(b.cancelPolicy)}</p>`
              : ''
          }
          ${
            formState.submitError
              ? `<p role="alert" aria-live="polite" class="booking-submit-error">${escapeHtml(
                  b[formState.submitError] || formState.submitError
                )}</p>`
              : ''
          }

          <div class="booking-actions-row">
            <button type="submit" class="btn-primary btn-gold-metallic booking-submit-btn magnetic-btn" ${
              formState.isSubmitting
                ? 'disabled aria-disabled="true" aria-busy="true"'
                : isLargeGroup
                  ? 'disabled aria-disabled="true"'
                  : ''
            }>
              ${
                formState.isSubmitting
                  ? `<span class="btn-submit-dot" aria-hidden="true"></span><span>${escapeHtml(
                      b.submittingBtn || 'Enviando...'
                    )}</span>`
                  : `<span>${escapeHtml(b.submitTable || 'Solicitar mesa')}</span>`
              }
            </button>

            <a href="${escapeHtml(telHref)}" class="btn-secondary btn-gold-metallic" data-track-event="telefono_click">
              <span>${escapeHtml(b.callBtn || 'Trucar 934 50 89 78')}</span>
            </a>
          </div>
        </form>
      `;

      const form = container.querySelector('form');
      if (!form) return;

      form.querySelectorAll('[data-shift]').forEach((radio) => {
        radio.addEventListener('change', () => {
          const nextShift = radio.getAttribute('data-shift') || 'cena';
          formState.shift = nextShift;
          const nextSlots = SHIFT_TIMES[nextShift] || SHIFT_TIMES.cena;
          if (!nextSlots.includes(formState.time)) {
            formState.time = nextSlots[0];
          }
          render();
        });
      });

      const partyEl = form.querySelector('[data-field="party"]');
      if (partyEl) {
        partyEl.addEventListener('change', (e) => {
          formState.party = e.target.value || '2';
          render();
        });
      }

      const timeEl = form.querySelector('[data-field="time"]');
      if (timeEl) {
        timeEl.addEventListener('change', (e) => {
          formState.time = e.target.value || slots[0];
          formState.errors.time = undefined;
        });
      }

      form.querySelectorAll('[data-zone]').forEach((btn) => {
        btn.addEventListener('click', () => {
          formState.zoneIndex = Number(btn.getAttribute('data-zone')) || 0;
          window.dispatchEvent(
            new CustomEvent('ct:zone-select', {
              detail: { zoneIndex: formState.zoneIndex, source: 'form' },
            })
          );
          render();
        });
      });

      const dateEl = form.querySelector('[data-field="date"]');
      if (dateEl) {
        const updateDate = (e) => {
          formState.date = e.target.value;
          const freshToday = getTodayISO();
          const freshMax = getDateOffsetISO(RESTAURANT_CONFIG.booking.maxAdvanceDays || 60);
          const closedHolidays = Array.isArray(RESTAURANT_CONFIG.booking.festivosCerrados)
            ? RESTAURANT_CONFIG.booking.festivosCerrados
            : [];
          const nextErrors = { ...formState.errors };
          if (!/^\d{4}-\d{2}-\d{2}$/.test(formState.date) || formState.date < freshToday || formState.date > freshMax) {
            nextErrors.date = 'errDateRange';
          } else if (isMadridMonday(formState.date)) {
            nextErrors.date = 'errMondayClosed';
          } else if (closedHolidays.includes(formState.date)) {
            nextErrors.date = 'errHolidayClosed';
          } else {
            delete nextErrors.date;
          }
          formState.errors = nextErrors;
          render();
        };
        dateEl.addEventListener('change', updateDate);
        dateEl.addEventListener('input', updateDate);
      }

      const riceEl = form.querySelector('[data-field="reserveRice"]');
      if (riceEl) {
        riceEl.addEventListener('change', (e) => {
          formState.reserveRice = Boolean(e.target.checked);
        });
      }

      const nameEl = form.querySelector('[data-field="name"]');
      if (nameEl) {
        nameEl.addEventListener('input', (e) => {
          formState.name = e.target.value;
          formState.errors.name = undefined;
        });
      }

      const emailEl = form.querySelector('[data-field="email"]');
      if (emailEl) {
        emailEl.addEventListener('input', (e) => {
          formState.email = e.target.value;
          formState.errors.email = undefined;
        });
      }

      const hpEl = form.querySelector('[data-field="hp"]');
      if (hpEl) {
        hpEl.addEventListener('input', (e) => {
          formState.hp = e.target.value;
        });
      }

      const phoneEl = form.querySelector('[data-field="phone"]');
      const countryWrap = form.querySelector(`#res-country-wrap-${suffix}`) || form.querySelector('.phone-country');
      if (countryWrap) {
        wirePhoneCountryCombobox(countryWrap, (code, prefix, placeholder) => {
          formState.phonePrefix = prefix;
          formState.phoneCountry = code;
          formState.phonePlaceholder = placeholder;
          if (phoneEl) {
            phoneEl.placeholder = placeholder;
          }
        });
      }
      const prefixEl = form.querySelector('[name="telefono_prefijo"]');
      if (prefixEl && prefixEl.tagName === 'SELECT') {
        prefixEl.addEventListener('change', (e) => {
          formState.phonePrefix = e.target.value;
        });
      }
      if (phoneEl) {
        phoneEl.addEventListener('input', (e) => {
          formState.phone = e.target.value;
          const pref = formState.phonePrefix || (prefixEl ? prefixEl.value : '+34');
          if (formState.errors.phone && isValidInternationalPhone(pref, e.target.value)) {
            formState.errors.phone = undefined;
            e.target.setAttribute('aria-invalid', 'false');
            const errNode = document.getElementById(`err-phone-${suffix}`);
            if (errNode) errNode.remove();
          }
        });
        phoneEl.addEventListener('blur', (e) => {
          const pref = formState.phonePrefix || (prefixEl ? prefixEl.value : '+34');
          const formatted = formatPhoneReadable(e.target.value, pref);
          if (formatted && formatted !== e.target.value) {
            e.target.value = formatted;
            formState.phone = formatted;
          }
          const rawVal = e.target.value.trim();
          const fieldParent = phoneEl.closest('.field-phone-wrap')?.parentElement;
          let errNode = document.getElementById(`err-phone-${suffix}`);
          if (rawVal && !isValidInternationalPhone(pref, rawVal)) {
            formState.errors.phone = 'errPhoneReq';
            phoneEl.setAttribute('aria-invalid', 'true');
            phoneEl.setAttribute('aria-describedby', `err-phone-${suffix} phone-hint-${suffix}`);
            if (!errNode && fieldParent) {
              errNode = document.createElement('p');
              errNode.id = `err-phone-${suffix}`;
              errNode.setAttribute('role', 'alert');
              errNode.setAttribute('aria-live', 'polite');
              errNode.className = 'field-error';
              fieldParent.appendChild(errNode);
            }
            if (errNode) errNode.textContent = b.errPhoneReq || 'Introdueix un telèfon vàlid.';
          } else if (errNode) {
            formState.errors.phone = undefined;
            phoneEl.setAttribute('aria-invalid', 'false');
            phoneEl.setAttribute('aria-describedby', `phone-hint-${suffix}`);
            errNode.remove();
          }
        });
      }

      const notesEl = form.querySelector('[data-field="notes"]');
      if (notesEl) {
        notesEl.addEventListener('input', (e) => {
          formState.notes = e.target.value;
        });
      }

      const privacyEl = form.querySelector('[data-field="privacy"]');
      if (privacyEl) {
        privacyEl.addEventListener('change', (e) => {
          formState.privacyAccepted = Boolean(e.target.checked);
          if (formState.privacyAccepted) formState.errors.privacy = undefined;
        });
      }

      const marketingEl = form.querySelector('[data-field="marketing"]');
      if (marketingEl) {
        marketingEl.addEventListener('change', (e) => {
          formState.marketingAccepted = Boolean(e.target.checked);
        });
      }

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (formState.isSubmitting) return;

        const freshToday = getTodayISO();
        const freshMax = getDateOffsetISO(RESTAURANT_CONFIG.booking.maxAdvanceDays || 60);
        const closedHolidays = Array.isArray(RESTAURANT_CONFIG.booking.festivosCerrados)
          ? RESTAURANT_CONFIG.booking.festivosCerrados
          : [];
        const nextErrors = {};
        formState.submitError = null;

        // Antispam honeypot check
        if (formState.hp && formState.hp.trim().length > 0) {
          formState.submittedRef = `CT-${Math.floor(1000 + Math.random() * 9000)}`;
          render();
          return;
        }

        // Client rate-limit cooldown
        const cooldownMs = RESTAURANT_CONFIG.booking.rateLimitCooldownMs || 12000;
        try {
          const lastTs = Number(sessionStorage.getItem('ct_last_booking_submit_ms') || 0);
          if (lastTs && Date.now() - lastTs < cooldownMs) {
            formState.submitError = 'errRateLimit';
            render();
            return;
          }
        } catch (_) {}

        if (
          !/^\d{4}-\d{2}-\d{2}$/.test(formState.date) ||
          formState.date < freshToday ||
          formState.date > freshMax
        ) {
          nextErrors.date = 'errDateRange';
        } else {
          // Verify day of week - Mondays closed & configured holidays
          if (isMadridMonday(formState.date)) {
            nextErrors.date = 'errMondayClosed';
          } else if (closedHolidays.includes(formState.date)) {
            nextErrors.date = 'errHolidayClosed';
          }
        }

        if (!(SHIFT_TIMES[formState.shift] || []).includes(formState.time)) {
          nextErrors.time = 'errTime';
        }
        if (formState.party === '>12') {
          nextErrors.party = 'errLargeGroup';
        }
        if (!formState.name.trim() || formState.name.trim().length < 2) {
          nextErrors.name = 'errName';
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!formState.email.trim() || !emailRegex.test(formState.email.trim())) {
          nextErrors.email = 'errEmailReq';
        }
        const prefixVal = prefixEl ? prefixEl.value : (formState.phonePrefix || '+34');
        if (!isValidInternationalPhone(prefixVal, formState.phone)) {
          nextErrors.phone = 'errPhoneReq';
        }
        if (!formState.privacyAccepted) {
          nextErrors.privacy = 'errPrivacy';
        }

        formState.errors = nextErrors;
        if (Object.keys(nextErrors).length > 0) {
          render();
          const firstBad = container.querySelector('[aria-invalid="true"], .field-error');
          if (firstBad instanceof HTMLElement) firstBad.focus();
          return;
        }

        const normalizedPhone = normalizeInternationalPhone(prefixVal, formState.phone);
        const formData = new FormData(form);
        formData.set('tipo', 'reserva');
        formData.set('origen', getFormOriginPage());
        formData.set('idioma', state.lang);
        formData.set('telefono_prefijo', prefixVal);
        if (normalizedPhone) {
          formData.set('telefono', normalizedPhone);
        }

        formState.isSubmitting = true;
        render();

        const zonaLabel =
          (b.zones && b.zones[formState.zoneIndex]) ||
          formData.get('zona') ||
          'Sala interior';
        const zoneSlug = formState.zoneIndex === 1 ? 'terrassa' : formState.zoneIndex === 2 ? 'barra' : 'sala';
        const apiPayload = {
          fecha: formState.date,
          turno: formState.shift,
          hora: formState.time,
          zona: zoneSlug,
          personas: Number(formState.party) || 2,
          modo: formState.reserveRice ? 'encargo' : 'mesa',
          arroz_apartado: Boolean(formState.reserveRice),
          nombre: formState.name.trim(),
          telefono: normalizedPhone || formState.phone.trim(),
          email: formState.email.trim(),
          notas: formState.notes.trim(),
          lang: state.lang,
        };

        try {
          await submitReservationRequest({
            payload: apiPayload,
            formData,
            formbaseEndpoint: getFormbaseEndpoint(),
            reservasApiEndpoint: (RESTAURANT_CONFIG.links && RESTAURANT_CONFIG.links.reservasApiEndpoint) || '',
            supabaseAnonKey: (RESTAURANT_CONFIG.supabase && RESTAURANT_CONFIG.supabase.anonKey) || '',
          });
          try {
            sessionStorage.setItem('ct_last_booking_submit_ms', String(Date.now()));
            sessionStorage.setItem(
              'ct_ultima_reserva',
              JSON.stringify({
                nombre: formState.name.trim(),
                fecha: formState.date,
                hora: formState.time,
                comensales: formState.party,
                zona: String(zonaLabel),
                timestamp: Date.now(),
              })
            );
          } catch (_) {}

          trackBookingSubmit({
            people: formState.party === '>12' ? 13 : Number(formState.party) || 2,
            turno: formState.shift,
          });

          window.location.href = './gracias.html';
          return;
        } catch (_) {
          formState.isSubmitting = false;
          formState.submitError = 'errSubmit';
          render();
          const errEl = container.querySelector('.booking-submit-error');
          if (errEl instanceof HTMLElement) errEl.focus?.();
        }
      });

      initMagneticButtons(container);
    }

    render();
    bookingControllers.push(render);

    window.addEventListener('ct:order-transfer', (ev) => {
      const txt = (ev && ev.detail && ev.detail.text) || '';
      if (!txt) return;
      try {
        sessionStorage.removeItem(PENDING_BOOKING_ORDER_KEY);
      } catch (_) {}
      formState.submittedRef = null;
      formState.notes = txt;
      render();
    });

    window.addEventListener('ct:zone-select', (ev) => {
      const detail = ev && ev.detail;
      if (!detail || detail.source === 'form') return;
      const nextZone = Math.max(0, Math.min(2, Number(detail.zoneIndex) || 0));
      if (formState.zoneIndex !== nextZone) {
        formState.zoneIndex = nextZone;
        render();
      }
    });
  }

  function initContactInquiryForm() {
    const form = document.getElementById('contact-inquiry-form');
    if (!form) return;
    form.setAttribute('action', getFormbaseEndpoint());

    const nameEl = document.getElementById('contact-name');
    const phoneEl = document.getElementById('contact-phone');
    const emailEl = document.getElementById('contact-email');
    const topicEl = document.getElementById('contact-topic');
    const msgEl = document.getElementById('contact-message');
    const privacyEl = document.getElementById('contact-privacy');
    const marketingEl = document.getElementById('contact-marketing');
    const langHiddenEl = form.querySelector('input[data-form-lang]');

    const errName = document.getElementById('contact-err-name');
    const errPhone = document.getElementById('contact-err-phone');
    const errEmail = document.getElementById('contact-err-email');
    const errMsg = document.getElementById('contact-err-message');
    const errPrivacy = document.getElementById('contact-err-privacy');

    const feedbackEl = document.getElementById('contact-form-feedback');
    const submitBtn = form.querySelector('button[type="submit"]');
    let submitting = false;

    if (langHiddenEl) {
      langHiddenEl.value = state.lang;
    }

    const countryWrap = form.querySelector('.phone-country, .phone-combobox');
    const prefixHiddenEl = form.querySelector('input[name="telefono_prefijo"]');
    let selectedPrefix = (prefixHiddenEl && prefixHiddenEl.value) || '+34';
    if (countryWrap) {
      wirePhoneCountryCombobox(countryWrap, (code, prefix, placeholder) => {
        selectedPrefix = prefix;
        if (phoneEl) phoneEl.placeholder = placeholder;
      });
    }

    if (phoneEl) {
      phoneEl.addEventListener('input', () => {
        const curPref = (prefixHiddenEl && prefixHiddenEl.value) || selectedPrefix;
        if (errPhone && !errPhone.hidden && (!phoneEl.value.trim() || isValidInternationalPhone(curPref, phoneEl.value))) {
          errPhone.hidden = true;
          phoneEl.setAttribute('aria-invalid', 'false');
          phoneEl.setAttribute('aria-describedby', 'contact-phone-hint');
        }
      });
      phoneEl.addEventListener('blur', () => {
        const curPref = (prefixHiddenEl && prefixHiddenEl.value) || selectedPrefix;
        const formatted = formatPhoneReadable(phoneEl.value, curPref);
        if (formatted && formatted !== phoneEl.value) {
          phoneEl.value = formatted;
        }
        const raw = phoneEl.value.trim();
        if (errPhone) {
          if (raw && !isValidInternationalPhone(curPref, raw)) {
            const t = TRANSLATIONS[state.lang] || TRANSLATIONS.ca;
            const cf = t.contactForm || TRANSLATIONS.ca.contactForm;
            const b = t.booking || TRANSLATIONS.ca.booking;
            errPhone.textContent = cf.errPhone || b.errPhoneReq;
            errPhone.hidden = false;
            phoneEl.setAttribute('aria-invalid', 'true');
            phoneEl.setAttribute('aria-describedby', 'contact-err-phone contact-phone-hint');
          } else {
            errPhone.hidden = true;
            phoneEl.setAttribute('aria-invalid', 'false');
            phoneEl.setAttribute('aria-describedby', 'contact-phone-hint');
          }
        }
      });
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (submitting) return;
      const hpEl = document.getElementById('contact-hp');
      if (hpEl && hpEl.value.trim().length > 0) {
        return;
      }

      const t = TRANSLATIONS[state.lang] || TRANSLATIONS.ca;
      const cf = t.contactForm || TRANSLATIONS.ca.contactForm;
      const cp = t.contactPage || TRANSLATIONS.ca.contactPage;
      const b = t.booking || TRANSLATIONS.ca.booking;
      const cooldownMs = RESTAURANT_CONFIG.booking.rateLimitCooldownMs || 12000;
      try {
        const lastTs = Number(sessionStorage.getItem('ct_last_contact_submit_ms') || 0);
        if (lastTs && Date.now() - lastTs < cooldownMs) {
          showToast(cf.errRateLimit || 'Espera unos segundos antes de enviar otro mensaje.');
          return;
        }
      } catch (_) {}

      let valid = true;
      let firstInvalid = null;
      const nameVal = nameEl ? nameEl.value.trim() : '';
      const rawPhoneVal = phoneEl ? phoneEl.value.trim() : '';
      const prefixInput = form.querySelector('input[name="telefono_prefijo"]');
      const currentPrefix = prefixInput ? prefixInput.value : selectedPrefix;
      const normalizedPhone = rawPhoneVal ? normalizeInternationalPhone(currentPrefix, rawPhoneVal) : '';
      const emailVal = emailEl ? emailEl.value.trim() : '';
      const topicVal = topicEl ? topicEl.value : 'Consulta';
      const msgVal = msgEl ? msgEl.value.trim() : '';
      const privOk = Boolean(privacyEl && privacyEl.checked);
      const marketingOk = Boolean(marketingEl && marketingEl.checked);

      if (errName && nameEl) {
        if (nameVal.length < 2) {
          errName.textContent = cf.errName;
          errName.hidden = false;
          nameEl.setAttribute('aria-invalid', 'true');
          nameEl.setAttribute('aria-describedby', 'contact-err-name');
          if (!firstInvalid) firstInvalid = nameEl;
          valid = false;
        } else {
          errName.hidden = true;
          nameEl.setAttribute('aria-invalid', 'false');
          nameEl.removeAttribute('aria-describedby');
        }
      }
      if (errPhone && phoneEl) {
        if (rawPhoneVal && !isValidInternationalPhone(currentPrefix, rawPhoneVal)) {
          errPhone.textContent = cf.errPhone || b.errPhoneReq;
          errPhone.hidden = false;
          phoneEl.setAttribute('aria-invalid', 'true');
          phoneEl.setAttribute('aria-describedby', 'contact-err-phone contact-phone-hint');
          if (!firstInvalid) firstInvalid = phoneEl;
          valid = false;
        } else {
          errPhone.hidden = true;
          phoneEl.setAttribute('aria-invalid', 'false');
          phoneEl.setAttribute('aria-describedby', 'contact-phone-hint');
        }
      }
      if (errEmail && emailEl) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
          errEmail.textContent = cf.errEmail;
          errEmail.hidden = false;
          emailEl.setAttribute('aria-invalid', 'true');
          emailEl.setAttribute('aria-describedby', 'contact-err-email');
          if (!firstInvalid) firstInvalid = emailEl;
          valid = false;
        } else {
          errEmail.hidden = true;
          emailEl.setAttribute('aria-invalid', 'false');
          emailEl.removeAttribute('aria-describedby');
        }
      }
      if (errMsg && msgEl) {
        if (msgVal.length < 5) {
          errMsg.textContent = cf.errMsg;
          errMsg.hidden = false;
          msgEl.setAttribute('aria-invalid', 'true');
          msgEl.setAttribute('aria-describedby', 'contact-err-message');
          if (!firstInvalid) firstInvalid = msgEl;
          valid = false;
        } else {
          errMsg.hidden = true;
          msgEl.setAttribute('aria-invalid', 'false');
          msgEl.removeAttribute('aria-describedby');
        }
      }
      if (errPrivacy && privacyEl) {
        if (!privOk) {
          errPrivacy.textContent = cf.errPrivacy;
          errPrivacy.hidden = false;
          privacyEl.setAttribute('aria-invalid', 'true');
          privacyEl.setAttribute('aria-describedby', 'contact-err-privacy');
          if (!firstInvalid) firstInvalid = privacyEl;
          valid = false;
        } else {
          errPrivacy.hidden = true;
          privacyEl.setAttribute('aria-invalid', 'false');
          privacyEl.removeAttribute('aria-describedby');
        }
      }

      if (!valid) {
        if (firstInvalid instanceof HTMLElement) firstInvalid.focus();
        return;
      }

      const ref = `CTC-${Math.floor(1000 + Math.random() * 9000)}`;
      const formData = new FormData(form);
      formData.set('referencia', ref);
      formData.set('tipo', 'contacto');
      formData.set('origen', getFormOriginPage());
      formData.set('idioma', state.lang);
      formData.set('telefono_prefijo', currentPrefix);
      const paisInput = form.querySelector('input[name="telefono_pais"]');
      if (paisInput) formData.set('telefono_pais', paisInput.value);
      if (normalizedPhone) {
        formData.set('telefono', normalizedPhone);
      }

      submitting = true;
      const origBtnText = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.setAttribute('aria-disabled', 'true');
        submitBtn.setAttribute('aria-busy', 'true');
        submitBtn.classList.add('is-loading');
        submitBtn.textContent = b.submittingBtn || 'Enviant...';
      }

      let apiFailed = false;
      try {
        await submitToFormbase(formData);
      } catch (_) {
        apiFailed = true;
      }

      submitting = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.removeAttribute('aria-disabled');
        submitBtn.removeAttribute('aria-busy');
        submitBtn.classList.remove('is-loading');
        submitBtn.textContent = origBtnText;
      }

      const summary = [
        `CAN TRENCADIS (${ref}), ${topicVal}`,
        `${cf.waName || 'Nom'}: ${nameVal}`,
        normalizedPhone ? `${b.phoneLabel || 'Tel'}: ${normalizedPhone}` : '',
        `Email: ${emailVal}`,
        `${cf.waMsg || 'Missatge'}: ${msgVal}`,
      ]
        .filter(Boolean)
        .join('\n');

      const waNum = normalizeDigitsPhone(RESTAURANT_INFO.whatsapp || '34934508978');
      const waUrl = `https://wa.me/${waNum}?text=${encodeURIComponent(summary)}`;
      const telHref = `tel:+${waNum}`;

      if (!apiFailed) {
        try {
          sessionStorage.setItem('ct_last_contact_submit_ms', String(Date.now()));
        } catch (_) {}
        form.reset();
        if (langHiddenEl) langHiddenEl.value = state.lang;
        trackEvent('contact_form_submit', { topic: topicVal, marketing: marketingOk });
        showToast(cf.toastSent);
      }

      if (feedbackEl) {
        feedbackEl.innerHTML = `
          <div class="confirm-inner">
            <p class="section-kicker tabular-nums">${escapeHtml(ref)}</p>
            <h3 class="confirm-title">${escapeHtml(
              apiFailed ? (b.errSubmit || cf.errSubmit) : (cf.toastSent || 'Consulta enviada')
            )}</h3>
            <p class="confirm-body">${escapeHtml(
              apiFailed ? (cf.errSubmit || b.errSubmit) : (cf.confirmBody || '')
            )}</p>
            <div class="confirm-actions">
              <a href="${escapeHtml(telHref)}" class="btn-primary btn-gold-metallic" data-track-event="telefono_click">${escapeHtml(b.callBtn || '934 50 89 78')}</a>
              <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="btn-secondary btn-gold-metallic" data-track-event="whatsapp_click">${escapeHtml(cp.whatsappBtn || b.whatsappBtn || 'WhatsApp')}</a>
              <a href="mailto:${escapeHtml(RESTAURANT_INFO.email)}?subject=${encodeURIComponent(`Can Trencadis (${ref}) · ${topicVal}`)}&body=${encodeURIComponent(summary)}" class="btn-secondary btn-gold-metallic">${escapeHtml(cp.emailBtn || 'Correu')}</a>
            </div>
          </div>
        `;
        feedbackEl.hidden = false;
        feedbackEl.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
      }
    });
  }

  function initEventsInquiryForm() {
    const form = document.getElementById('events-inquiry-form');
    if (!form) return;
    form.setAttribute('action', getFormbaseEndpoint());

    const dateEl = document.getElementById('events-date');
    const shiftEl = document.getElementById('events-shift');
    const guestsEl = document.getElementById('events-guests');
    const typeEl = document.getElementById('events-type');
    const nameEl = document.getElementById('events-name');
    const phoneEl = document.getElementById('events-phone');
    const countryWrap = form.querySelector('.phone-country, .phone-combobox');
    const prefixHiddenEl = form.querySelector('input[name="telefono_prefijo"]');
    let selectedPrefix = (prefixHiddenEl && prefixHiddenEl.value) || '+34';
    if (countryWrap) {
      wirePhoneCountryCombobox(countryWrap, (code, prefix, placeholder) => {
        selectedPrefix = prefix;
        if (phoneEl) phoneEl.placeholder = placeholder;
      });
    }
    const emailEl = document.getElementById('events-email');
    const notesEl = document.getElementById('events-notes');
    const hpEl = document.getElementById('events-hp');
    const privacyEl = document.getElementById('events-privacy');
    const langHiddenEl = form.querySelector('input[data-form-lang]');
    const feedbackEl = document.getElementById('events-form-feedback');
    const depositAlertEl = document.getElementById('events-deposit-alert');
    const submitBtn = form.querySelector('button[type="submit"]');

    const errDate = document.getElementById('events-err-date');
    const errGuests = document.getElementById('events-err-guests');
    const errName = document.getElementById('events-err-name');
    const errPhone = document.getElementById('events-err-phone');
    const errEmail = document.getElementById('events-err-email');
    const errPrivacy = document.getElementById('events-err-privacy');

    if (langHiddenEl) {
      langHiddenEl.value = state.lang;
    }

    if (phoneEl) {
      phoneEl.addEventListener('input', () => {
        const curPref = (prefixHiddenEl && prefixHiddenEl.value) || selectedPrefix;
        if (errPhone && !errPhone.hidden && isValidInternationalPhone(curPref, phoneEl.value)) {
          errPhone.hidden = true;
          phoneEl.setAttribute('aria-invalid', 'false');
          phoneEl.setAttribute('aria-describedby', 'events-phone-hint');
        }
      });
      phoneEl.addEventListener('blur', () => {
        const curPref = (prefixHiddenEl && prefixHiddenEl.value) || selectedPrefix;
        const formatted = formatPhoneReadable(phoneEl.value, curPref);
        if (formatted && formatted !== phoneEl.value) {
          phoneEl.value = formatted;
        }
        const raw = phoneEl.value.trim();
        if (errPhone && raw) {
          if (!isValidInternationalPhone(curPref, raw)) {
            const t = TRANSLATIONS[state.lang] || TRANSLATIONS.ca;
            const b = t.booking || TRANSLATIONS.ca.booking;
            errPhone.textContent = b.errPhoneReq;
            errPhone.hidden = false;
            phoneEl.setAttribute('aria-invalid', 'true');
            phoneEl.setAttribute('aria-describedby', 'events-err-phone events-phone-hint');
          } else {
            errPhone.hidden = true;
            phoneEl.setAttribute('aria-invalid', 'false');
            phoneEl.setAttribute('aria-describedby', 'events-phone-hint');
          }
        }
      });
    }

    const depositThreshold = RESTAURANT_CONFIG.booking.depositThresholdGuests || 12;
    const syncDepositAlert = () => {
      if (!depositAlertEl || !guestsEl) return;
      const g = Number(guestsEl.value || 0);
      depositAlertEl.hidden = !(Number.isFinite(g) && g > depositThreshold);
    };

    if (dateEl && !dateEl.value) {
      dateEl.min = getTodayISO();
      dateEl.value = getNextOpenBookingDateIso(getTodayISO());
    }
    if (guestsEl) {
      guestsEl.addEventListener('input', syncDepositAlert);
      syncDepositAlert();
    }

    let submitting = false;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (submitting) return;
      if (hpEl && hpEl.value.trim().length > 0) return;

      const t = TRANSLATIONS[state.lang] || TRANSLATIONS.ca;
      const b = t.booking || TRANSLATIONS.ca.booking;
      const cf = t.contactForm || TRANSLATIONS.ca.contactForm;
      const cp = t.contactPage || TRANSLATIONS.ca.contactPage;
      const ep = t.eventsPage || TRANSLATIONS.ca.eventsPage;

      const cooldownMs = RESTAURANT_CONFIG.booking.rateLimitCooldownMs || 12000;
      try {
        const lastTs = Number(sessionStorage.getItem('ct_last_events_submit_ms') || 0);
        if (lastTs && Date.now() - lastTs < cooldownMs) {
          showToast(b.errRateLimit || cf.errRateLimit);
          return;
        }
      } catch (_) {}

      let valid = true;
      let firstBad = null;

      const dateVal = dateEl ? dateEl.value : '';
      const guestsVal = Number(guestsEl ? guestsEl.value : 0);
      const nameVal = nameEl ? nameEl.value.trim() : '';
      const rawPhoneVal = phoneEl ? phoneEl.value.trim() : '';
      const prefixInput = form.querySelector('input[name="telefono_prefijo"]');
      const currentPrefix = prefixInput ? prefixInput.value : selectedPrefix;
      const normalizedPhone = rawPhoneVal ? normalizeInternationalPhone(currentPrefix, rawPhoneVal) : '';
      const emailVal = emailEl ? emailEl.value.trim() : '';
      const shiftVal = shiftEl ? shiftEl.value : 'comida';
      const typeVal = typeEl ? typeEl.value : '';
      const notesVal = notesEl ? notesEl.value.trim() : '';
      const privOk = Boolean(privacyEl && privacyEl.checked);

      const setErr = (el, inputEl, errText, extraDesc) => {
        if (!el || !inputEl) return;
        if (errText) {
          el.textContent = errText;
          el.hidden = false;
          inputEl.setAttribute('aria-invalid', 'true');
          inputEl.setAttribute('aria-describedby', extraDesc ? `${el.id} ${extraDesc}` : el.id);
          if (!firstBad) firstBad = inputEl;
          valid = false;
        } else {
          el.hidden = true;
          inputEl.setAttribute('aria-invalid', 'false');
          if (extraDesc) {
            inputEl.setAttribute('aria-describedby', extraDesc);
          } else {
            inputEl.removeAttribute('aria-describedby');
          }
        }
      };

      const todayIso = getTodayISO();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateVal) || dateVal < todayIso) {
        setErr(errDate, dateEl, b.errDateRange);
      } else if (isMadridMonday(dateVal)) {
        setErr(errDate, dateEl, b.errMondayClosed);
      } else if (isHolidayDate(dateVal)) {
        setErr(errDate, dateEl, b.errHolidayClosed);
      } else {
        setErr(errDate, dateEl, '');
      }

      if (!Number.isFinite(guestsVal) || guestsVal < 8 || guestsVal > 120) {
        setErr(errGuests, guestsEl, ep.errGuests || b.errLargeGroup);
      } else {
        setErr(errGuests, guestsEl, '');
      }

      if (nameVal.length < 2) {
        setErr(errName, nameEl, cf.errName);
      } else {
        setErr(errName, nameEl, '');
      }

      if (!isValidInternationalPhone(currentPrefix, rawPhoneVal)) {
        setErr(errPhone, phoneEl, b.errPhoneReq, 'events-phone-hint');
      } else {
        setErr(errPhone, phoneEl, '', 'events-phone-hint');
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
        setErr(errEmail, emailEl, cf.errEmail);
      } else {
        setErr(errEmail, emailEl, '');
      }

      if (!privOk) {
        setErr(errPrivacy, privacyEl, cf.errPrivacy);
      } else {
        setErr(errPrivacy, privacyEl, '');
      }

      if (!valid) {
        if (firstBad instanceof HTMLElement) firstBad.focus();
        return;
      }

      const ref = `CTG-${Math.floor(1000 + Math.random() * 9000)}`;
      const shiftLabel = shiftVal === 'comida' ? b.shiftLunch : b.shiftDinner;
      const depositNote = guestsVal > depositThreshold ? ep.depositAlert : '';

      const formData = new FormData(form);
      formData.set('referencia', ref);
      formData.set('tipo', 'grupo');
      formData.set('origen', getFormOriginPage());
      formData.set('idioma', state.lang);
      formData.set('telefono_prefijo', currentPrefix);
      const paisInput = form.querySelector('input[name="telefono_pais"]');
      if (paisInput) formData.set('telefono_pais', paisInput.value);
      if (normalizedPhone) {
        formData.set('telefono', normalizedPhone);
      }

      submitting = true;
      const origBtnText = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.setAttribute('aria-disabled', 'true');
        submitBtn.setAttribute('aria-busy', 'true');
        submitBtn.classList.add('is-loading');
        submitBtn.textContent = b.submittingBtn || 'Enviant...';
      }

      let apiFailed = false;
      try {
        await submitToFormbase(formData);
      } catch (_) {
        apiFailed = true;
      }

      submitting = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.removeAttribute('aria-disabled');
        submitBtn.removeAttribute('aria-busy');
        submitBtn.classList.remove('is-loading');
        submitBtn.textContent = origBtnText;
      }

      const summary = [
        `CAN TRENCADIS, ${ep.confirmBadge || 'Grup'} ${ref}`,
        `${typeVal} · ${guestsVal} ${b.guestsUnit}`,
        `${b.dateLabel}: ${dateVal} (${shiftLabel})`,
        `${cf.waName || 'Nom'}: ${nameVal} (${normalizedPhone || rawPhoneVal})`,
        `Email: ${emailVal}`,
        depositNote,
        notesVal ? `${b.summaryNotes}: ${notesVal}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const waNum = normalizeDigitsPhone(RESTAURANT_INFO.whatsapp || '34934508978');
      const waUrl = `https://wa.me/${waNum}?text=${encodeURIComponent(summary)}`;
      const telHref = `tel:+${waNum}`;

      if (!apiFailed) {
        try {
          sessionStorage.setItem('ct_last_events_submit_ms', String(Date.now()));
        } catch (_) {}
        trackEventsSubmit({ guests: guestsVal, type: typeVal });
        showToast(ep.confirmTitle || cf.toastSent);
      }

      if (feedbackEl) {
        feedbackEl.innerHTML = `
          <div class="confirm-inner">
            <p class="section-kicker tabular-nums">${escapeHtml(ep.confirmBadge || 'Ref.')} ${escapeHtml(ref)}</p>
            <h3 class="confirm-title">${escapeHtml(
              apiFailed ? (b.errSubmit || cf.errSubmit) : (ep.confirmTitle || 'Sol·licitud enviada')
            )}</h3>
            <p class="confirm-body">${escapeHtml(
              apiFailed ? (cf.errSubmit || b.errSubmit) : (ep.confirmBody || '')
            )}</p>
            <div class="confirm-actions">
              <a href="${escapeHtml(telHref)}" class="btn-primary btn-gold-metallic" data-track-event="telefono_click">${escapeHtml(b.callBtn || '934 50 89 78')}</a>
              <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="btn-secondary btn-gold-metallic" data-track-event="whatsapp_click">${escapeHtml(cp.whatsappBtn || b.whatsappBtn || 'WhatsApp')}</a>
              <a href="mailto:${escapeHtml(RESTAURANT_INFO.email)}?subject=${encodeURIComponent(`Grup Can Trencadis (${ref})`)}" class="btn-secondary btn-gold-metallic">${escapeHtml(cp.emailBtn || 'Correu')}</a>
              <button type="button" class="btn-secondary btn-gold-metallic" data-events-reset>${escapeHtml(ep.resetBtn || 'Nova sol·licitud')}</button>
            </div>
          </div>
        `;
        feedbackEl.hidden = false;
        const resetBtn = feedbackEl.querySelector('[data-events-reset]');
        if (resetBtn) {
          resetBtn.addEventListener('click', () => {
            form.reset();
            feedbackEl.hidden = true;
            if (langHiddenEl) langHiddenEl.value = state.lang;
            if (dateEl) {
              dateEl.min = getTodayISO();
              dateEl.value = getTodayISO();
            }
            syncDepositAlert();
          });
        }
      }
    });
  }

  function initGoogleMapsConsent() {
    initAllCanTrencadisMaps();
  }

  /* Printable menu navigation */
  function initPdfButtons() {
    const mainBtn = document.getElementById('download-pdf-btn');
    const mainLabel = document.getElementById('download-pdf-label');
    if (!mainBtn) return;
    if (mainBtn.dataset.pdfBound === '1') return;
    mainBtn.dataset.pdfBound = '1';

    mainBtn.addEventListener('click', (e) => {
      try {
        trackAnalyticsEvent(ANALYTICS_EVENTS.PDF_DOWNLOAD, {
          lang: state.lang,
          source: (document.body && document.body.dataset.page) || 'carta',
        });
      } catch (_) {}

      const isAnchor = mainBtn.tagName === 'A' && Boolean(mainBtn.getAttribute('href'));
      if (!isAnchor) {
        e.preventDefault();
        const a = document.createElement('a');
        a.href = './descargas/carta-can-trencadis.pdf';
        a.download = 'Can-Trencadis-Carta-Oficial.pdf';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }

      if (mainLabel) {
        const m = (TRANSLATIONS[state.lang] && TRANSLATIONS[state.lang].menu) || TRANSLATIONS.ca.menu;
        mainLabel.textContent = m.downloadedPdfBtn || 'Carta PDF descarregada';
      }
      state.isDownloadingPdf = false;
    });
  }

  /* Interactions */
  function initMagneticButtons(scope) {
    if (!canUseHoverFx()) return;
    const root = scope || document;
    root.querySelectorAll('.magnetic-btn').forEach((btn) => {
      if (btn.closest('.site-header, .nav-drawer')) return;
      if (btn.dataset.magneticBound === '1') return;
      btn.dataset.magneticBound = '1';

      let raf = 0;
      btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        const relX = e.clientX - (rect.left + rect.width / 2);
        const relY = e.clientY - (rect.top + rect.height / 2);
        const targetX = Math.max(-10, Math.min(10, relX * 0.28));
        const targetY = Math.max(-10, Math.min(10, relY * 0.28));

        if (raf) window.cancelAnimationFrame(raf);
        raf = window.requestAnimationFrame(() => {
          btn.style.transition =
            'transform 120ms cubic-bezier(0.16, 1, 0.3, 1), background-color 200ms ease, border-color 200ms ease, color 200ms ease';
          btn.style.transform = `translate3d(${targetX.toFixed(2)}px, ${targetY.toFixed(2)}px, 0)`;
        });
      });

      btn.addEventListener('mouseleave', () => {
        if (raf) window.cancelAnimationFrame(raf);
        btn.style.transition =
          'transform 520ms cubic-bezier(0.16, 1, 0.3, 1), background-color 200ms ease, border-color 200ms ease, color 200ms ease';
        btn.style.transform = 'translate3d(0, 0, 0)';
      });
    });
  }

  function initTiltCards(scope) {
    if (!canUseHoverFx()) return;
    const root = scope || document;
    root.querySelectorAll('.dish-hover-card').forEach((card) => {
      if (card.dataset.hoverCardBound === '1') return;
      card.dataset.hoverCardBound = '1';

      const sheen = document.createElement('div');
      sheen.className = 'tilt-sheen';
      sheen.setAttribute('aria-hidden', 'true');
      card.appendChild(sheen);

      let raf = 0;
      const liftY = card.classList.contains('dish-card') ? -4 : -2;
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / Math.max(1, rect.width);
        const py = (e.clientY - rect.top) / Math.max(1, rect.height);

        if (raf) window.cancelAnimationFrame(raf);
        raf = window.requestAnimationFrame(() => {
          card.style.transition =
            'transform 160ms cubic-bezier(0.19, 1, 0.22, 1), border-color 0.24s ease, box-shadow 0.32s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
          card.style.transform = `translate3d(0, ${liftY}px, 0)`;
          sheen.style.opacity = '1';
          sheen.style.background = `radial-gradient(circle at ${(px * 100).toFixed(1)}% ${(
            py * 100
          ).toFixed(1)}%, rgba(198, 162, 107, 0.08), transparent 58%)`;
        });
      });

      card.addEventListener('mouseleave', () => {
        if (raf) window.cancelAnimationFrame(raf);
        card.style.transition =
          'transform 420ms cubic-bezier(0.19, 1, 0.22, 1), border-color 0.24s ease, box-shadow 0.32s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
        card.style.transform = 'translate3d(0, 0, 0)';
        sheen.style.opacity = '0';
      });
    });
  }

  /* Reusable Cinematic Helpers */
  function whenVisible(el, callback, options) {
    if (!el || typeof callback !== 'function') return;

    const invokeDecoded = (target) => {
      const nestedImgs =
        target.tagName === 'IMG'
          ? [target]
          : Array.from(target.querySelectorAll('img'));
      if (!nestedImgs.length || isReducedMotion()) {
        callback(target);
        return;
      }
      Promise.race([
        Promise.all(nestedImgs.map((im) => ensureImageDecoded(im))),
        new Promise((r) => window.setTimeout(r, 700)),
      ]).then(() => callback(target));
    };

    if (!('IntersectionObserver' in window) || isReducedMotion()) {
      invokeDecoded(el);
      return;
    }

    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight || 800;
    if (rect.top < vh * 1.1 && rect.bottom > 0) {
      invokeDecoded(el);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          observer.unobserve(entry.target);
          invokeDecoded(entry.target);
        });
      },
      Object.assign({ threshold: 0.01, rootMargin: '0px 0px 140px 0px' }, options || {})
    );

    observer.observe(el);
  }

  function countUp(el, from, to, duration, formatter) {
    if (!el) return;
    const format = typeof formatter === 'function' ? formatter : (val) => String(Math.round(val));

    if (isReducedMotion() || duration <= 0) {
      el.textContent = format(to);
      return;
    }

    let startTs = 0;
    const step = (ts) => {
      if (!startTs) startTs = ts;
      const elapsed = ts - startTs;
      const progress = Math.min(1, elapsed / duration);
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const current = from + (to - from) * eased;
      el.textContent = format(current);
      if (progress < 1) {
        window.requestAnimationFrame(step);
      } else {
        el.textContent = format(to);
      }
    };

    window.requestAnimationFrame(step);
  }

  const parallaxRegistry = [];
  let parallaxBound = false;
  let parallaxTicking = false;

  function updateParallaxFrames() {
    parallaxTicking = false;
    const vh = window.innerHeight || 800;
    const desktop = window.innerWidth >= 720;

    parallaxRegistry.forEach(({ el, factor, axis, cssVar, maxPx }) => {
      if (!desktop || isReducedMotion()) {
        el.style.setProperty(cssVar, '0px');
        return;
      }

      const container = el.closest('section') || el;
      const rect = container.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > vh + 120) return;

      const centerOffset = rect.top + rect.height / 2 - vh / 2;
      const raw =
        axis === 'hero'
          ? Math.max(0, window.scrollY) * factor
          : -centerOffset * factor;
      const clamped = Math.max(-maxPx, Math.min(maxPx, raw));
      el.style.setProperty(cssVar, `${clamped.toFixed(2)}px`);
    });
  }

  function scheduleParallaxUpdate() {
    if (parallaxTicking) return;
    parallaxTicking = true;
    window.requestAnimationFrame(updateParallaxFrames);
  }

  function parallax(el, factor, axis) {
    if (!el || isReducedMotion()) return;
    const isHero = axis === 'hero';
    const cssVar = isHero
      ? '--hero-parallax-y'
      : axis === 'x'
      ? '--parallax-x'
      : '--parallax-y';
    const maxPx = isHero ? 90 : 32;

    if (!parallaxRegistry.some((item) => item.el === el && item.cssVar === cssVar)) {
      parallaxRegistry.push({ el, factor, axis: axis || 'y', cssVar, maxPx });
    }

    if (!parallaxBound) {
      parallaxBound = true;
      window.addEventListener('scroll', scheduleParallaxUpdate, { passive: true });
      window.addEventListener('resize', scheduleParallaxUpdate, { passive: true });
    }
    scheduleParallaxUpdate();
  }

  function applyStaggerReveals(nodeList, stepMs) {
    const items = Array.from(nodeList || []);
    if (!items.length) return;
    const interval = typeof stepMs === 'number' ? stepMs : 32;

    items.forEach((el, idx) => {
      el.setAttribute('data-reveal', '');
      const delay = Math.min(idx * interval, 180);
      el.dataset.revealDelay = String(delay);
      el.dataset.revealBound = '1';

      whenVisible(el, (target) => {
        if (isReducedMotion()) {
          target.classList.add('is-visible');
          return;
        }
        target.style.willChange = 'transform, opacity';
        if (delay > 0) {
          target.style.transitionDelay = `${delay}ms`;
        }
        target.classList.add('is-visible');
        window.setTimeout(() => {
          target.style.transitionDelay = '';
          target.style.willChange = '';
        }, delay + 460);
      });
    });
  }

  function initHeroCinematicMotion() {
    const hero = document.getElementById('inicio');
    const heroMedia = hero ? hero.querySelector('.hero-media') : null;
    const scrollCue = document.getElementById('hero-scroll-indicator');

    if (scrollCue) {
      scrollCue.addEventListener('click', (e) => {
        const filosofia = document.getElementById('filosofia');
        if (!filosofia) return;
        e.preventDefault();
        filosofia.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth', block: 'start' });
      });
    }

    if (heroMedia) {
      parallax(heroMedia, 0.15, 'hero');
    }

    if (!hero || !canUseHoverFx()) return;

    let glowRaf = 0;
    let targetX = 50;
    let targetY = 48;
    let targetOx = 0;
    let targetOy = 0;

    hero.addEventListener(
      'mousemove',
      (e) => {
        const rect = hero.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const px = ((e.clientX - rect.left) / rect.width) * 100;
        const py = ((e.clientY - rect.top) / rect.height) * 100;
        targetX = Math.max(15, Math.min(85, px));
        targetY = Math.max(15, Math.min(85, py));
        targetOx = ((px - 50) / 50) * 22;
        targetOy = ((py - 50) / 50) * 16;

        if (!glowRaf) {
          glowRaf = window.requestAnimationFrame(() => {
            hero.style.setProperty('--glow-x', `${targetX.toFixed(1)}%`);
            hero.style.setProperty('--glow-y', `${targetY.toFixed(1)}%`);
            hero.style.setProperty('--candle-ox', `${targetOx.toFixed(1)}px`);
            hero.style.setProperty('--candle-oy', `${targetOy.toFixed(1)}px`);
            glowRaf = 0;
          });
        }
      },
      { passive: true }
    );
  }

  function initCursorHalo() {
    if (!canUseHoverFx()) return;
    if (document.getElementById('cursor-halo')) return;

    const halo = document.createElement('div');
    halo.id = 'cursor-halo';
    halo.className = 'cursor-halo';
    halo.setAttribute('aria-hidden', 'true');
    document.body.appendChild(halo);

    let x = -9999;
    let y = -9999;
    let raf = 0;
    let visible = false;

    const interactiveSelector =
      'a, button, .dish-card, .fullmenu-dish, .google-review-card, .carta-special-card, input, textarea, .rice-checkbox-card';

    window.addEventListener(
      'mousemove',
      (e) => {
        x = e.clientX;
        y = e.clientY;
        const target = e.target instanceof Element ? e.target.closest(interactiveSelector) : null;
        halo.classList.toggle('is-active', Boolean(target));

        if (!visible) {
          visible = true;
          halo.classList.add('is-visible');
        }

        if (!raf) {
          raf = window.requestAnimationFrame(() => {
            halo.style.transform = `translate3d(${(x - 120).toFixed(1)}px, ${(y - 120).toFixed(1)}px, 0)`;
            raf = 0;
          });
        }
      },
      { passive: true }
    );

    document.addEventListener(
      'mouseleave',
      () => {
        visible = false;
        halo.classList.remove('is-visible');
      },
      { passive: true }
    );
  }

  function initSectionChoreographies() {
    // Philosophy staggered prose, quote & subtle image parallax
    const philosophyProse = document.querySelectorAll('.philosophy-prose > p');
    if (philosophyProse.length) {
      applyStaggerReveals(philosophyProse, 45);
    }

    const philosophyQuote = document.querySelector('.philosophy-quote');
    if (philosophyQuote) {
      whenVisible(philosophyQuote, (el) => el.classList.add('is-visible'));
    }

    const philosophyFrame = document.querySelector('.philosophy-media .editorial-figure');
    if (philosophyFrame) {
      parallax(philosophyFrame, 0.08, 'y');
    }

    // Space gallery staggered frames & parallax
    const spaceLeft = document.querySelector('.space-col-left .editorial-figure');
    const spaceRight = document.querySelector('.space-col-right .editorial-figure');
    if (spaceLeft) parallax(spaceLeft, 0.06, 'y');
    if (spaceRight) parallax(spaceRight, 0.1, 'y');

    // Showcase dish price classical count-up (0,00 € -> 21,00 €)
    const showcasePrice = document.querySelector('.showcase-price');
    if (showcasePrice) {
      whenVisible(
        showcasePrice,
        (el) => {
          animateNumericLabel(el, 1250, 0);
        },
        { threshold: 0.35, rootMargin: '0px' }
      );
    }

    // Reviews 4,9 count-up + stars
    const summaryBox = document.querySelector('.testimonials-summary-box');
    const scoreEl = document.querySelector('.testimonials-score-num');
    if (summaryBox && scoreEl) {
      whenVisible(
        summaryBox,
        () => {
          countUp(scoreEl, 0, 4.9, 1400, (val) => val.toFixed(1).replace('.', ','));
        },
        { threshold: 0.35, rootMargin: '0px' }
      );
    }

    // Footer rating scores classical count-up (0 -> 4,9 ★ / 9 / 10)
    const footerRatings = document.querySelector('.footer-ratings-section');
    if (footerRatings) {
      whenVisible(
        footerRatings,
        (sectionEl) => {
          sectionEl.querySelectorAll('.rating-card-score').forEach((scoreNode, idx) => {
            animateNumericLabel(scoreNode, 1200 + idx * 140, 0);
          });
        },
        { threshold: 0.35, rootMargin: '0px' }
      );
    }

    // Visit address block stagger & booking card reveal
    const addressRows = document.querySelectorAll('.visit-address-block > *');
    if (addressRows.length) {
      applyStaggerReveals(addressRows, 36);
    }

    const bookingCard = document.querySelector('.booking-card');
    if (bookingCard) {
      bookingCard.setAttribute('data-reveal', '');
      bookingCard.dataset.revealBound = '1';
      whenVisible(bookingCard, (el) => el.classList.add('is-visible'));
    }

    // Footer columns stagger
    const footerCols = document.querySelectorAll('.footer-grid > *');
    if (footerCols.length) {
      applyStaggerReveals(footerCols, 36);
    }
  }

  /* REVEALS */
  function initWordReveals(forceRewrap) {
    const desktop = typeof window !== 'undefined' && window.innerWidth >= 720;
    const reduced = isReducedMotion();

    document.querySelectorAll('.anim-word').forEach((el) => {
      if (forceRewrap && el.dataset.wordPlain) {
        if (!el.hasAttribute('data-i18n')) {
          el.textContent = el.dataset.wordPlain;
        }
      }
      const rawText = (el.textContent || '').trim();
      if (!rawText) return;
      el.dataset.wordPlain = rawText;

      if (!desktop || reduced) {
        if (el.classList.contains('is-word-split') || forceRewrap) {
          el.classList.remove('is-word-split');
          el.textContent = rawText;
        }
        return;
      }

      if (el.dataset.wordSplitLang === state.lang && !forceRewrap && el.classList.contains('is-word-split')) {
        return;
      }

      const words = rawText.split(/\s+/).filter(Boolean);
      el.textContent = '';
      words.forEach((word, idx) => {
        const outer = document.createElement('span');
        outer.className = 'word';
        const inner = document.createElement('span');
        inner.textContent = word;
        inner.style.setProperty('--word-i', String(idx));
        outer.appendChild(inner);
        el.appendChild(outer);
        if (idx < words.length - 1) {
          el.appendChild(document.createTextNode(' '));
        }
      });
      el.classList.add('is-word-split');
      el.dataset.wordSplitLang = state.lang;
    });
  }

  function initDirectionalAnimations() {
    document.querySelectorAll('[data-stagger]').forEach((group) => {
      Array.from(group.children).forEach((child, idx) => {
        child.style.setProperty('--i', String(idx));
      });
      if (group.dataset.animBound === '1') return;
      group.dataset.animBound = '1';
      whenVisible(group, (target) => target.classList.add('is-visible'));
    });

    const animSelectors = '[data-anim], .anim-word:not(.hero-brand-title), .editorial-dropcap';
    document.querySelectorAll(animSelectors).forEach((el) => {
      if (el.dataset.animBound === '1') return;
      el.dataset.animBound = '1';
      whenVisible(el, (target) => target.classList.add('is-visible'));
    });
  }

  /* COUNTERS */
  function initSpecialPriceCounters(scope) {
    const root = scope || document;
    root.querySelectorAll('.carta-special-price[data-price-value]').forEach((el) => {
      const targetVal = parseFloat(el.getAttribute('data-price-value') || '');
      if (!Number.isFinite(targetVal)) return;
      if (el.dataset.counterBound === '1') return;
      el.dataset.counterBound = '1';

      const formatEuro = (val) => `${val.toFixed(2).replace('.', ',')} €`;
      if (isReducedMotion()) {
        el.textContent = formatEuro(targetVal);
        return;
      }

      whenVisible(el, (target) => {
        countUp(target, 0, targetVal, 560, formatEuro);
      });
    });
  }

  /* STATUS */
  let lastLiveStatusOpen = null;

  function parseHmToMinutes(hm) {
    const parts = String(hm || '').split(':').map(Number);
    if (parts.length !== 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) return -1;
    return parts[0] * 60 + parts[1];
  }

  function isCanTrencadisOpenNow() {
    try {
      if (isHolidayDate(getMadridDateIso())) return false;
      const formatter = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Madrid',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      const parts = formatter.formatToParts(new Date());
      const map = {};
      parts.forEach((p) => {
        map[p.type] = p.value;
      });
      const weekday = String(map.weekday || '').toLowerCase();
      const hour = Number(map.hour);
      const minute = Number(map.minute);
      if (!Number.isFinite(hour) || !Number.isFinite(minute)) return false;
      const mins = hour * 60 + minute;

      if (Array.isArray(HORARIOS_CMS) && HORARIOS_CMS.length) {
        const dayKeyMap = {
          mon: 'lunes',
          tue: 'martes',
          wed: 'miercoles',
          thu: 'jueves',
          fri: 'viernes',
          sat: 'sabado',
          sun: 'domingo',
        };
        const targetDay = dayKeyMap[weekday];
        const row = HORARIOS_CMS.find((h) => h && h.dia === targetDay);
        if (row) {
          if (row.cerrado) return false;
          const inLunch =
            Array.isArray(row.comidas) &&
            row.comidas.length === 2 &&
            mins >= parseHmToMinutes(row.comidas[0]) &&
            mins <= parseHmToMinutes(row.comidas[1]);
          const inDinner =
            Array.isArray(row.cenas) &&
            row.cenas.length === 2 &&
            mins >= parseHmToMinutes(row.cenas[0]) &&
            mins <= parseHmToMinutes(row.cenas[1]);
          return Boolean(inLunch || inDinner);
        }
      }

      if (weekday === 'mon') return false;
      return (mins >= 13 * 60 && mins <= 16 * 60) || (mins >= 20 * 60 && mins <= 23 * 60 + 30);
    } catch (_) {
      return true;
    }
  }

  function updateLiveRestaurantStatus() {
    const els = document.querySelectorAll('[data-live-status]');
    if (!els.length) return;
    const v = TRANSLATIONS[state.lang].visit;
    const isOpen = isCanTrencadisOpenNow();
    const stateChanged = lastLiveStatusOpen !== null && lastLiveStatusOpen !== isOpen;
    lastLiveStatusOpen = isOpen;

    els.forEach((pill) => {
      pill.classList.toggle('is-open', isOpen);
      pill.classList.toggle('is-closed', !isOpen);
      pill.setAttribute('title', v.statusTooltip);
      const textSpan = pill.querySelector('.live-status-text');
      if (textSpan) {
        textSpan.textContent = isOpen ? v.statusOpen : v.statusClosed;
      }
      if (stateChanged && !isReducedMotion()) {
        pill.classList.add('is-flip');
        window.setTimeout(() => pill.classList.remove('is-flip'), 320);
      }
    });
  }

  /* SCROLLBAR / UX */
  let toastTimer = 0;

  function showToast(message) {
    const toast = document.getElementById('site-toast');
    if (!toast || !message) return;
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.hidden = false;
    window.requestAnimationFrame(() => {
      toast.classList.add('is-visible');
    });
    toastTimer = window.setTimeout(() => {
      toast.classList.remove('is-visible');
      window.setTimeout(() => {
        if (!toast.classList.contains('is-visible')) {
          toast.hidden = true;
        }
      }, 280);
    }, 2600);
  }

  function copyTextToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).catch(() => {
        fallbackCopyText(text);
      });
    }
    fallbackCopyText(text);
    return Promise.resolve();
  }

  function fallbackCopyText(text) {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.left = '-9999px';
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand('copy');
    } catch (_) {}
    document.body.removeChild(area);
  }

  function initCopyAddressAndShare() {
    const copyBtn = document.getElementById('copy-address-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const address = `${RESTAURANT_INFO.street}, ${RESTAURANT_INFO.district}`;
        copyTextToClipboard(address).then(() => {
          showToast(TRANSLATIONS[state.lang].visit.copyAddressDone);
        });
      });
    }

    const shareBtn = document.getElementById('share-site-btn');
    if (shareBtn) {
      shareBtn.addEventListener('click', () => {
        const t = TRANSLATIONS[state.lang];
        const shareUrl = window.location.href;
        if (navigator.share && typeof navigator.share === 'function') {
          navigator
            .share({
              title: document.title,
              text: t.meta.description,
              url: shareUrl,
            })
            .catch(() => {});
          return;
        }
        copyTextToClipboard(shareUrl).then(() => {
          showToast(t.footer.shareDone);
        });
      });
    }
  }

  function scrollToBookingSection() {
    const target =
      document.getElementById('visita') ||
      document.getElementById('inline-booking-root') ||
      document.getElementById('reservar');
    if (!(target instanceof HTMLElement)) return;
    const reduced = isReducedMotion();
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    if (!target.matches('a, button, input, select, textarea, [tabindex]')) {
      target.setAttribute('tabindex', '-1');
    }
    window.setTimeout(() => {
      try {
        target.focus({ preventScroll: true });
      } catch (_) {}
    }, reduced ? 0 : 420);
  }

  function initAnchorFocusTransfer() {
    document.addEventListener('click', (e) => {
      const anchor = e.target instanceof Element ? e.target.closest('a[href^="#"]') : null;
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href === '#' || anchor.hasAttribute('data-drawer-link')) return;
      const target = document.querySelector(href);
      if (!(target instanceof HTMLElement)) return;
      if (e.defaultPrevented) return;

      e.preventDefault();
      if (href === '#visita' && document.getElementById('visita')) {
        scrollToBookingSection();
        return;
      }
      target.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth', block: 'start' });
      if (!target.matches('a, button, input, select, textarea, [tabindex]')) {
        target.setAttribute('tabindex', '-1');
      }
      window.setTimeout(() => {
        try {
          target.focus({ preventScroll: true });
        } catch (_) {}
      }, isReducedMotion() ? 0 : 420);
    });
  }

  function initBackToTop() {
    const btn = document.getElementById('back-to-top-btn');
    if (!btn) return;
    let rafId = 0;

    const getScrollTop = () =>
      window.scrollY || window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;

    const updateVisibility = () => {
      rafId = 0;
      const show = getScrollTop() > 280;
      btn.classList.toggle('is-visible', show);
      btn.classList.toggle('visible', show);
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateVisibility);
    };

    window.addEventListener('scroll', onScroll, { passive: true });

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const behavior = isReducedMotion() ? 'auto' : 'smooth';
      window.scrollTo({ top: 0, behavior });
      if (document.documentElement) {
        document.documentElement.scrollTo({ top: 0, behavior });
      }
      if (document.body) {
        document.body.scrollTop = 0;
      }
    });

    updateVisibility();
  }

  /* TECLAS */
  function showKeyboardShortcutsModal() {
    let modal = document.getElementById('shortcut-help-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'shortcut-help-modal';
      modal.className = 'ct-modal-overlay';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-label', 'Dreceres de teclat');

      const isEs = state.lang === 'es';
      const isEn = state.lang === 'en';

      modal.innerHTML = `
        <div class="ct-modal-panel shortcut-modal-panel">
          <div class="shortcut-modal-header">
            <span class="section-kicker section-kicker--sand">Can Trencadís · Barcelona</span>
            <h3 class="gold-text shortcut-modal-title">
              ${isEn ? 'Keyboard Shortcuts' : isEs ? 'Atajos de Teclado' : 'Dreceres de Teclat'}
            </h3>
            <p class="shortcut-modal-sub">
              ${isEn ? 'Quick navigation guide accessible via keyboard' : isEs ? 'Guía rápida de navegación accesible por teclado' : 'Guia ràpida de navegació accessible per teclat'}
            </p>
          </div>
          <div class="shortcut-grid">
            <div class="shortcut-item">
              <span class="shortcut-item-label">${isEn ? 'Menu / Carta' : isEs ? 'Menú / Carta' : 'Carta i Seccions'}</span>
              <kbd class="shortcut-kbd">R</kbd>
            </div>
            <div class="shortcut-item">
              <span class="shortcut-item-label">${isEn ? 'Book Table' : isEs ? 'Reservar Mesa' : 'Reserva de Taula'}</span>
              <kbd class="shortcut-kbd">V</kbd>
            </div>
            <div class="shortcut-item">
              <span class="shortcut-item-label">${isEn ? 'Scroll to Top' : isEs ? 'Volver Arriba' : 'Tornar a Dalt'}</span>
              <kbd class="shortcut-kbd">T</kbd>
            </div>
            <div class="shortcut-item">
              <span class="shortcut-item-label">${isEn ? 'Help / Shortcuts' : isEs ? 'Ayuda / Atajos' : 'Ajuda / Dreceres'}</span>
              <kbd class="shortcut-kbd">? / H</kbd>
            </div>
            <div class="shortcut-item shortcut-item--wide">
              <span class="shortcut-item-label">${isEn ? 'Close Modals / Menus' : isEs ? 'Cerrar Modales / Menús' : 'Tancar Menús i Modals'}</span>
              <kbd class="shortcut-kbd">Esc</kbd>
            </div>
          </div>
          <div class="shortcut-modal-actions">
            <button type="button" class="btn-primary btn-gold-metallic btn-primary--compact" data-close-shortcut>
              <span>${isEn ? 'Got it' : isEs ? 'Entendido' : 'Entès'}</span>
            </button>
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      modal.querySelector('[data-close-shortcut]')?.addEventListener('click', () => {
        modal.remove();
      });
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.remove();
        }
      });
    }
  }

  function initKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const active = document.activeElement;
      if (
        active instanceof HTMLElement &&
        (active.matches('input, textarea, select') || active.isContentEditable)
      ) {
        return;
      }

      const key = (e.key || '').toLowerCase();
      if (key === 'r') {
        const menuSection = document.getElementById('carta') || document.getElementById('carta-cat-nav');
        if (menuSection) {
          e.preventDefault();
          menuSection.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth', block: 'start' });
        }
      } else if (key === 'v') {
        const visitSection = document.getElementById('visita');
        if (visitSection) {
          e.preventDefault();
          scrollToBookingSection();
        } else if (document.body && document.body.dataset.page === 'carta') {
          window.location.href = './index.html#visita';
        }
      } else if (key === 't') {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: isReducedMotion() ? 'auto' : 'smooth' });
      } else if (key === '?' || key === 'h') {
        e.preventDefault();
        showKeyboardShortcutsModal();
      }
    });
  }

  function initParallaxLayers() {
    if (isReducedMotion()) return;
    document.querySelectorAll('.backdrop-blur-img, .backdrop-ambient-img').forEach((img) => {
      parallax(img, 0.14, 'y');
    });
  }

  function initScrollReveals() {
    const items = Array.from(document.querySelectorAll('[data-reveal]')).filter(
      (el) => el.dataset.revealBound !== '1'
    );
    if (!items.length) return;

    items.forEach((el) => {
      el.dataset.revealBound = '1';
      const delay = Number(el.getAttribute('data-reveal-delay')) || 0;
      whenVisible(el, (target) => {
        if (isReducedMotion()) {
          target.classList.add('is-visible');
          return;
        }
        target.style.willChange = 'transform, opacity';
        if (delay) {
          target.style.transitionDelay = `${delay}ms`;
        }
        target.classList.add('is-visible');
        window.setTimeout(() => {
          target.style.transitionDelay = '';
          target.style.willChange = '';
        }, delay + 460);
      });
    });
  }

  const FLAG_SVGS = {
    ca: '<svg class="lang-flag" viewBox="0 0 16 12" width="18" height="13" aria-hidden="true"><rect width="16" height="12" rx="2" fill="#f4d03f"/><rect y="1.7" width="16" height="1.7" fill="#c0392b"/><rect y="5.1" width="16" height="1.7" fill="#c0392b"/><rect y="8.5" width="16" height="1.7" fill="#c0392b"/></svg>',
    es: '<svg class="lang-flag" viewBox="0 0 16 12" width="18" height="13" aria-hidden="true"><rect width="16" height="12" rx="2" fill="#aa151b"/><rect y="3" width="16" height="6" fill="#f1bf00"/></svg>',
    en: '<svg class="lang-flag" viewBox="0 0 16 12" width="18" height="13" aria-hidden="true"><rect width="16" height="12" rx="2" fill="#012169"/><path d="M0 0 L16 12 M16 0 L0 12" stroke="#fff" stroke-width="2.5"/><path d="M0 0 L16 12 M16 0 L0 12" stroke="#C8102E" stroke-width="1.2"/><path d="M8 0 V12 M0 6 H16" stroke="#fff" stroke-width="4"/><path d="M8 0 V12 M0 6 H16" stroke="#C8102E" stroke-width="2"/></svg>'
  };

  /* Phase 2: Lightweight JSON CMS Loader + Preview */
  function showCmsPreviewBanner() {
    if (document.getElementById('cms-preview-banner')) return;
    const banner = document.createElement('div');
    banner.id = 'cms-preview-banner';
    banner.className = 'cms-preview-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Vista previa CMS');
    banner.innerHTML =
      '<span>Previsualización activa de cambios del CMS (solo local)</span>' +
      '<button type="button" class="cms-preview-exit" id="cms-preview-exit-btn">Salir de vista previa</button>';
    document.body.prepend(banner);
    const exitBtn = document.getElementById('cms-preview-exit-btn');
    if (exitBtn) {
      exitBtn.addEventListener('click', () => {
        const url = new URL(window.location.href);
        url.searchParams.delete('preview');
        window.location.href = url.toString();
      });
    }
  }

  function renderCmsHorarios() {
    if (!Array.isArray(HORARIOS_CMS) || !HORARIOS_CMS.length) return;
    const t = TRANSLATIONS[state.lang] || TRANSLATIONS.ca;
    const closedLabels = { ca: 'Tancat', es: 'Cerrado', en: 'Closed' };
    const closedText = closedLabels[state.lang] || 'Tancat';
    const weekdays = (t.visit && t.visit.weekdays) || {};

    document.querySelectorAll('[data-content="horarios"]').forEach((listEl) => {
      listEl.innerHTML = HORARIOS_CMS.map((row) => {
        const rawKey = String(row.dia || '').trim().toLowerCase();
        const translatedDay =
          weekdays[rawKey] || String(row.dia || '').replace(/^\w/, (c) => c.toUpperCase());
        const label = escapeHtml(translatedDay);
        if (row.cerrado) {
          return `<li><strong>${label}:</strong> ${escapeHtml(closedText)}</li>`;
        }
        const c1 =
          Array.isArray(row.comidas) && row.comidas.length === 2
            ? `${row.comidas[0]}–${row.comidas[1]}`
            : '';
        const c2 =
          Array.isArray(row.cenas) && row.cenas.length === 2
            ? `${row.cenas[0]}–${row.cenas[1]}`
            : '';
        const hrs = [c1, c2].filter(Boolean).join(', ');
        return `<li><strong>${label}:</strong> ${escapeHtml(hrs)}</li>`;
      }).join('');
    });
  }

  function syncCmsCatalogToTranslations(data) {
    if (!data || typeof data !== 'object') return;

    if (data.menuDia && typeof data.menuDia.precio === 'number') {
      const fmt = (n) => `${Number(n).toFixed(2).replace('.', ',')} €`;
      Object.keys(TRANSLATIONS).forEach((langKey) => {
        const specials =
          TRANSLATIONS[langKey] &&
          TRANSLATIONS[langKey].menu &&
          TRANSLATIONS[langKey].menu.specialMenus;
        if (Array.isArray(specials)) {
          if (specials[0]) specials[0].price = fmt(data.menuDia.precio);
          const groupPrice = data.menuDia.precioGrupo ?? data.menuDia.precioFestivos;
          if (specials[1] && typeof groupPrice === 'number') {
            specials[1].price = fmt(groupPrice);
          }
        }
      });
    }

    if (Array.isArray(data.carta) && data.carta.length) {
      Object.keys(TRANSLATIONS).forEach((langKey) => {
        const menuCats =
          TRANSLATIONS[langKey] &&
          TRANSLATIONS[langKey].menu &&
          TRANSLATIONS[langKey].menu.categories;
        if (!Array.isArray(menuCats)) return;
        data.carta.forEach((cmsCat) => {
          const matchCat = menuCats.find(
            (c) => c.id === cmsCat.id || (cmsCat.id === 'postres' && c.id === 'postres-celler')
          );
          if (!matchCat || !Array.isArray(cmsCat.platos)) return;
          cmsCat.platos.forEach((cmsDish) => {
            const existing = matchCat.dishes.find(
              (d) =>
                (cmsDish.id && d.id === cmsDish.id) ||
                d.name.toLowerCase() === String(cmsDish.nombre || '').toLowerCase() ||
                (!cmsDish.id && cmsDish.imageKey && d.imageKey === cmsDish.imageKey)
            );
            const rawNum = Number(cmsDish.precio || 0);
            const isCleanWholePrice = cmsDish.id === 'arros-gamba-vermella' && Number.isInteger(rawNum);
            const basePrice = isCleanWholePrice
              ? `${rawNum} €`
              : `${rawNum.toFixed(2).replace('.', ',')} €`;
            let unit = cmsDish.unidad ? String(cmsDish.unidad).trim() : '';
            if (cmsDish.id === 'vins-do') {
              unit = '';
            }
            const priceStr = `${basePrice}${unit ? ` ${unit}` : ''}`.trim();
            if (existing) {
              existing.price = priceStr;
              if (cmsDish.condicion && (langKey === 'ca' || !existing.condition)) {
                existing.condition = String(cmsDish.condicion);
              }
              if (typeof cmsDish.destacado === 'boolean') existing.featured = cmsDish.destacado;
              if (cmsDish.imageKey && RESTAURANT_INFO.images[cmsDish.imageKey]) {
                existing.imageKey = cmsDish.imageKey;
                existing.image = RESTAURANT_INFO.images[cmsDish.imageKey];
              }
            } else if (cmsDish.nombre) {
              const imgKey =
                cmsDish.imageKey && RESTAURANT_INFO.images[cmsDish.imageKey]
                  ? cmsDish.imageKey
                  : 'seafoodRice';
              matchCat.dishes.push({
                id: cmsDish.id || `cms-${Date.now()}-${matchCat.dishes.length}`,
                name: String(cmsDish.nombre),
                price: priceStr,
                description: String(cmsDish.descripcion || ''),
                tags: Array.isArray(cmsDish.tags) ? cmsDish.tags : [],
                imageKey: imgKey,
                image: RESTAURANT_INFO.images[imgKey],
                featured: Boolean(cmsDish.destacado),
              });
            }
          });
        });
      });
    }
  }

  // Apply Catalan CMS editorial overrides only when active language is Catalan, without deleting data-i18n attributes
  function syncCmsEditorialForLang() {
    if (!CMS_CONTENT || state.lang !== 'ca') return;

    const hist = CMS_CONTENT.historia;
    if (hist) {
      if (Array.isArray(hist.parrafos)) {
        if (typeof hist.parrafos[0] === 'string' && hist.parrafos[0].trim()) {
          document.querySelectorAll('[data-content="historia.p1"]').forEach((el) => {
            el.textContent = hist.parrafos[0].trim();
          });
        }
        if (typeof hist.parrafos[1] === 'string' && hist.parrafos[1].trim()) {
          document.querySelectorAll('[data-content="historia.p2"]').forEach((el) => {
            el.textContent = hist.parrafos[1].trim();
          });
        }
      }
      if (typeof hist.pullquote === 'string' && hist.pullquote.trim()) {
        const rawQuote = hist.pullquote.trim();
        const formattedQuote = rawQuote.startsWith('«') ? rawQuote : `«${rawQuote}»`;
        document.querySelectorAll('[data-content="historia.pullquote"]').forEach((el) => {
          el.textContent = formattedQuote;
        });
      }
    }

    const cocina = CMS_CONTENT.cocina;
    if (cocina && Array.isArray(cocina.parrafos)) {
      if (typeof cocina.parrafos[0] === 'string' && cocina.parrafos[0].trim()) {
        document.querySelectorAll('[data-content="cocina.p1"]').forEach((el) => {
          el.textContent = cocina.parrafos[0].trim();
        });
      }
      if (typeof cocina.parrafos[1] === 'string' && cocina.parrafos[1].trim()) {
        document.querySelectorAll('[data-content="cocina.p2"]').forEach((el) => {
          el.textContent = cocina.parrafos[1].trim();
        });
      }
    }
  }

  function applyCmsContent(data) {
    if (!data || typeof data !== 'object' || !data.restaurante) return;
    CMS_CONTENT = data;

    const r = data.restaurante;
    if (typeof r.nombre === 'string' && r.nombre.trim()) RESTAURANT_INFO.name = r.nombre.trim();
    if (typeof r.telefono === 'string' && r.telefono.trim()) {
      const cleaned = r.telefono.trim().replace(/^\+34\s*/, '');
      RESTAURANT_INFO.phone = cleaned;
    }
    if (typeof r.whatsapp === 'string' && r.whatsapp.trim()) {
      RESTAURANT_INFO.whatsapp = r.whatsapp.replace(/\D/g, '') || RESTAURANT_INFO.whatsapp;
    }
    if (typeof r.direccion === 'string' && r.direccion.trim()) RESTAURANT_INFO.street = r.direccion.trim();
    if (typeof r.ciudad === 'string' && r.ciudad.trim()) {
      RESTAURANT_INFO.district = r.barrio ? `${r.barrio.split(/[,\u00b7]/)[0].trim()}, ${r.ciudad.trim()}` : r.ciudad.trim();
    }
    if (typeof r.email === 'string' && r.email.trim()) RESTAURANT_INFO.email = r.email.trim();
    if (typeof r.coordenadas === 'string' && r.coordenadas.trim()) RESTAURANT_INFO.coordinates = r.coordenadas.trim();
    if (typeof r.mapsUrl === 'string' && r.mapsUrl.trim()) RESTAURANT_INFO.mapsUrl = r.mapsUrl.trim();

    if (Array.isArray(data.horarios) && data.horarios.length) {
      HORARIOS_CMS = data.horarios;
      renderCmsHorarios();
    }

    syncCmsCatalogToTranslations(data);
    syncCmsEditorialForLang();
    syncOrderCartWithCurrentLang();
    initWordReveals(true);
    updateLiveRestaurantStatus();
    renderMenuTabs();
    renderMenuContent();
    renderFullMenuPage();
    renderOrderFloatingBar();
    if (state.orderTrayOpen) renderOrderTrayModal();
    bookingControllers.forEach((reRender) => reRender());
  }

  function loadCmsContent() {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('preview') === '1') {
        const rawPreview = localStorage.getItem('ct_contenido_preview');
        if (rawPreview) {
          const parsed = JSON.parse(rawPreview);
          if (parsed && parsed.restaurante) {
            showCmsPreviewBanner();
            applyCmsContent(parsed);
            return Promise.resolve();
          }
        }
      }
    } catch (_) {}

    return fetchJsonWithFallback('./assets/data/contenido.json')
      .then((data) => {
        applyCmsContent(data);
      })
      .catch(() => {});
  }

  /* Phase 6: External i18n loader + dynamic JSON-LD inLanguage sync */
  function syncJsonLdLanguage(lang) {
    const ldEl = document.getElementById('page-schema-ld');
    if (!ldEl) return;
    try {
      const schema = JSON.parse(ldEl.textContent || '{}');
      if (Array.isArray(schema['@graph'])) {
        schema['@graph'].forEach((node) => {
          if (node && typeof node === 'object' && node['@type'] !== 'BreadcrumbList') {
            node.inLanguage = lang;
          }
        });
      } else if (schema && typeof schema === 'object') {
        schema.inLanguage = lang;
      }
      ldEl.textContent = JSON.stringify(schema);
    } catch (_) {}
  }

  function loadExternalTranslation(lang) {
    if (!lang || !SUPPORTED_LANGS.has(lang) || loadedI18nLangs[lang]) return Promise.resolve();
    if (!TRANSLATIONS[lang]) {
      TRANSLATIONS[lang] = deepMergeObjects({}, TRANSLATIONS.ca);
    }
    return fetchJsonWithFallback(`./assets/data/i18n/${lang}.json`)
      .then((ext) => {
        if (ext && typeof ext === 'object') {
          loadedI18nLangs[lang] = true;
          deepMergeObjects(TRANSLATIONS[lang], ext);
          if (CMS_CONTENT) {
            syncCmsCatalogToTranslations(CMS_CONTENT);
          }
        }
      })
      .catch(() => {});
  }

  function getPageMetadataForLang(t, pageKind) {
    switch (pageKind) {
      case 'carta':
        return { title: t.menu.pageTitle, description: t.menu.pageDescription };
      case 'historia':
        return t.historyPage
          ? { title: t.historyPage.pageTitle, description: t.historyPage.pageDescription }
          : null;
      case 'eventos':
        return t.eventsPage
          ? { title: t.eventsPage.pageTitle, description: t.eventsPage.pageDescription }
          : null;
      case 'visita':
        return t.visitPage
          ? { title: t.visitPage.pageTitle, description: t.visitPage.pageDescription }
          : null;
      case 'reservar':
        return t.reservarPage
          ? { title: t.reservarPage.pageTitle, description: t.reservarPage.pageDescription }
          : null;
      case 'gracias':
        return t.graciasPage
          ? { title: t.graciasPage.pageTitle, description: t.graciasPage.pageDescription }
          : null;
      case 'contacto':
        return t.contactPage
          ? { title: t.contactPage.pageTitle, description: t.contactPage.pageDescription }
          : null;
      case 'aviso-legal':
        return t.legalPages && t.legalPages.aviso
          ? { title: t.legalPages.aviso.pageTitle, description: t.legalPages.aviso.pageDescription }
          : null;
      case 'privacidad':
        return t.legalPages && t.legalPages.privacidad
          ? { title: t.legalPages.privacidad.pageTitle, description: t.legalPages.privacidad.pageDescription }
          : null;
      case 'cookies':
        return t.legalPages && t.legalPages.cookies
          ? { title: t.legalPages.cookies.pageTitle, description: t.legalPages.cookies.pageDescription }
          : null;
      case '404':
        return t.notFound ? { title: t.notFound.title, description: t.notFound.description } : null;
      default:
        return { title: t.meta.title, description: t.meta.description };
    }
  }

  function syncLangControlStates(lang) {
    document.querySelectorAll('button[data-lang], a[data-lang]').forEach((btn) => {
      const active = btn.getAttribute('data-lang') === lang;
      btn.classList.toggle('is-active', active);
      if (btn.getAttribute('role') !== 'menuitem') {
        btn.setAttribute('aria-pressed', String(active));
      }
    });

    const activeFlagSlots = document.querySelectorAll('[data-active-flag]');
    activeFlagSlots.forEach((slot) => {
      if (FLAG_SVGS[lang]) {
        slot.innerHTML = FLAG_SVGS[lang];
      }
    });
    document.querySelectorAll('[data-active-lang-code]').forEach((codeEl) => {
      codeEl.textContent = String(lang || 'ca').toUpperCase();
    });
  }

  function applyDomTranslations(lang, options = {}) {
    try {
      const t = TRANSLATIONS[lang] || TRANSLATIONS.ca;
      const pageKind = (document.body && document.body.dataset.page) || 'index';
      document.documentElement.lang = lang;
      document.documentElement.removeAttribute('data-lang');
      document.documentElement.setAttribute('data-active-lang', lang);

      const metaInfo = getPageMetadataForLang(t, pageKind);
      if (metaInfo && metaInfo.title) {
        document.title = metaInfo.title;
        const metaDesc = document.querySelector('meta[name="description"]');
        if (metaDesc && metaInfo.description) metaDesc.setAttribute('content', metaInfo.description);
        const ogTitle = document.querySelector('meta[property="og:title"]');
        if (ogTitle) ogTitle.setAttribute('content', metaInfo.title);
        const ogDesc = document.querySelector('meta[property="og:description"]');
        if (ogDesc && metaInfo.description) ogDesc.setAttribute('content', metaInfo.description);
      }
      syncJsonLdLanguage(lang);
      syncLangControlStates(lang);
      if (options.closeMenus === true) {
        closeAllLangDropdowns();
      }

      document.querySelectorAll('[data-i18n]').forEach((el) => {
        const key = el.getAttribute('data-i18n');
        if (!key) return;
        const val = getByPath(t, key);
        if (typeof val === 'string' && val.trim().length > 0) {
          el.textContent = val;
        }
      });

      document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
        const key = el.getAttribute('data-i18n-placeholder');
        if (!key) return;
        const val = getByPath(t, key);
        if (typeof val === 'string' && val.trim().length > 0) {
          el.setAttribute('placeholder', val);
        }
      });

      document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
        const key = el.getAttribute('data-i18n-aria');
        if (!key) return;
        const val = getByPath(t, key);
        if (typeof val === 'string' && val.trim().length > 0) {
          el.setAttribute('aria-label', val);
        }
      });

      document.querySelectorAll('[data-i18n-alt]').forEach((el) => {
        const key = el.getAttribute('data-i18n-alt');
        if (!key) return;
        const val = getByPath(t, key);
        if (typeof val === 'string' && val.trim().length > 0) {
          el.setAttribute('alt', val);
        }
      });

      document.querySelectorAll('[data-i18n-title]').forEach((el) => {
        const key = el.getAttribute('data-i18n-title');
        if (!key) return;
        const val = getByPath(t, key);
        if (typeof val === 'string' && val.trim().length > 0) {
          el.setAttribute('title', val);
        }
      });

      document.querySelectorAll('#contact-inquiry-form a[href*="privacidad.html"]').forEach((link) => {
        link.setAttribute('href', './privacidad.html');
      });

      const burgerBtn = document.getElementById('burger-btn');
      const drawer = document.getElementById('universal-nav-drawer');
      if (burgerBtn) {
        const isOpen = Boolean(drawer && drawer.classList.contains('is-open'));
        const closeMenuLabel = (t.nav && t.nav.closeMenu) || 'Tancar menú';
        const openMenuLabel = (t.nav && t.nav.openMenu) || 'Obrir menú';
        burgerBtn.setAttribute('aria-label', isOpen ? closeMenuLabel : openMenuLabel);
      }

      const drawerClose = document.getElementById('drawer-close-btn');
      if (drawerClose) {
        drawerClose.setAttribute('aria-label', (t.nav && t.nav.closeMenu) || 'Tancar menú');
      }

      try { syncCmsEditorialForLang(); } catch (_) {}
      try { renderCmsHorarios(); } catch (_) {}
      try { initWordReveals(true); } catch (_) {}
      try { updateLiveRestaurantStatus(); } catch (_) {}
      try { syncOrderCartWithCurrentLang(); } catch (_) {}
      try { renderMenuTabs(); } catch (_) {}
      try { renderMenuContent(); } catch (_) {}
      try { renderFullMenuPage(); } catch (_) {}
      try { renderOrderFloatingBar(); } catch (_) {}
      try { if (state.orderTrayOpen) renderOrderTrayModal(); } catch (_) {}
      try { syncLocalZoneLabels(); } catch (_) {}
      try { renderTestimonials(); } catch (_) {}
      document.querySelectorAll('input[data-form-lang]').forEach((inp) => {
        inp.value = lang;
      });
      bookingControllers.forEach((reRender) => {
        try { reRender(); } catch (_) {}
      });
      window.dispatchEvent(new CustomEvent('ct:lang-changed', { detail: { lang } }));
    } catch (err) {
      console.error('[Can Trencadis] applyDomTranslations error:', err);
    }
  }

  /* i18n */
  async function setLanguage(lang, skipExternalFetch, options = {}) {
    try {
      const normalized = String(lang || '').toLowerCase();
      if (!SUPPORTED_LANGS.has(normalized)) return;
      state.lang = normalized;
      try {
        localStorage.setItem('ct-lang', normalized);
        localStorage.setItem('cantrencadis_lang', normalized);
      } catch (_) {}

      document.documentElement.lang = normalized;
      document.documentElement.removeAttribute('data-lang');
      document.documentElement.setAttribute('data-active-lang', normalized);
      syncLangControlStates(normalized);

      if (!TRANSLATIONS[normalized]) {
        TRANSLATIONS[normalized] = deepMergeObjects({}, TRANSLATIONS.ca);
      }

      if (!skipExternalFetch && normalized !== 'ca' && !loadedI18nLangs[normalized]) {
        await loadExternalTranslation(normalized);
      }

      if (state.lang === normalized) {
        applyDomTranslations(normalized, { closeMenus: Boolean(options.closeMenus) });
        if (options.showToast !== false) {
          const switchMsgs = {
            ca: 'Idioma canviat a Català',
            es: 'Idioma cambiado a Español',
            en: 'Language switched to English',
          };
          showToast(switchMsgs[normalized] || `Language: ${normalized.toUpperCase()}`);
        }
      }
    } catch (err) {
      console.error('[Can Trencadis] setLanguage error:', err);
    }
  }

  /* ==========================================================================
     Dining Zones Interactive Selector
     ========================================================================== */

  let activeLocalZoneIndex = 0;
  const LOCAL_ZONE_PHOTOS = [
    './assets/img/espai/sala.webp',
    './assets/aistudio/3fdfa2b7-5612-46ae-b441-137f44f5a013_65b97984.webp',
    './assets/img/espai/sobretaula.webp',
  ];

  function syncLocalZoneLabels() {
    const card = document.getElementById('local-zone-card');
    if (!card) return;
    const t = TRANSLATIONS[state.lang] || TRANSLATIONS.ca;
    const lz = t.localZones || TRANSLATIONS.ca.localZones || {};
    const zones = Array.isArray(lz.zones)
      ? lz.zones
      : (t.booking && t.booking.zones) || ['Sala interior', 'Terrassa a la Rambla', 'Barra'];
    const captions = Array.isArray(lz.captions) ? lz.captions : [];

    card.querySelectorAll('[data-local-zone]').forEach((btn) => {
      const idx = Number(btn.getAttribute('data-local-zone')) || 0;
      if (zones[idx]) btn.textContent = zones[idx];
      const isAct = idx === activeLocalZoneIndex;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-pressed', String(isAct));
    });

    const photoEl = document.getElementById('local-zone-photo');
    if (photoEl) {
      const targetSrc = LOCAL_ZONE_PHOTOS[activeLocalZoneIndex] || LOCAL_ZONE_PHOTOS[0];
      if (photoEl.getAttribute('src') !== targetSrc) {
        if (!isReducedMotion()) {
          photoEl.classList.add('is-switching');
          const clearSwitch = () => photoEl.classList.remove('is-switching');
          photoEl.addEventListener('load', clearSwitch, { once: true });
          window.setTimeout(clearSwitch, 240);
        }
        photoEl.setAttribute('src', targetSrc);
      }
      photoEl.alt = zones[activeLocalZoneIndex] || 'Can Trencadis';
    }

    const captionEl = document.getElementById('local-zone-caption');
    if (captionEl && captions[activeLocalZoneIndex]) {
      captionEl.textContent = captions[activeLocalZoneIndex];
    }
  }

  function initLocalZoneSelector() {
    const card = document.getElementById('local-zone-card');
    if (!card) return;

    const selectZone = (idx, source) => {
      const safeIdx = Math.max(0, Math.min(2, Number(idx) || 0));
      activeLocalZoneIndex = safeIdx;
      syncLocalZoneLabels();
      if (source !== 'form') {
        window.dispatchEvent(
          new CustomEvent('ct:zone-select', {
            detail: { zoneIndex: safeIdx, source: source || 'tabs' },
          })
        );
        const zoneKeys = ['sala', 'terrassa', 'barra'];
        trackEvent(ANALYTICS_EVENTS.MAPA_ZONA_CLICK, { zona: zoneKeys[safeIdx] || 'sala' });
      }
    };

    card.querySelectorAll('[data-local-zone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectZone(Number(btn.getAttribute('data-local-zone')) || 0, 'tabs');
      });
    });

    window.addEventListener('ct:zone-select', (ev) => {
      const detail = ev && ev.detail;
      if (!detail || detail.source !== 'form') return;
      selectZone(detail.zoneIndex, 'form');
    });

    syncLocalZoneLabels();
  }

  function initVermutViewportTracking() {
    if (!('IntersectionObserver' in window)) return;
    const target = document.getElementById('barra') || document.querySelector('[data-dish-id="vermut-negre"]');
    if (!target) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          obs.disconnect();
          trackViewOnce(ANALYTICS_EVENTS.VERMUT_VIEW);
        }
      },
      { threshold: 0.4 }
    );
    obs.observe(target);
  }

  function detectInitialLanguage() {
    if (typeof window !== 'undefined') {
      const path = String(window.location.pathname || '').toLowerCase();
      if (/^\/en(\/|$)/.test(path)) return 'en';
      if (/^\/es(\/|$)/.test(path)) return 'es';
      try {
        const qsLang = String(new URLSearchParams(window.location.search || '').get('lang') || '').toLowerCase();
        if (qsLang && SUPPORTED_LANGS.has(qsLang)) return qsLang;
      } catch (_) {}
    }
    try {
      const stored = String(localStorage.getItem('ct-lang') || localStorage.getItem('cantrencadis_lang') || '').toLowerCase();
      if (stored && SUPPORTED_LANGS.has(stored)) return stored;
    } catch (_) {}
    const navLang = String((typeof navigator !== 'undefined' && navigator.language) || '').toLowerCase();
    if (navLang.startsWith('ca')) return 'ca';
    if (navLang.startsWith('en')) return 'en';
    if (navLang.startsWith('es')) return 'es';
    return 'es';
  }

  function syncHeaderLangOpenState() {
    try {
      const header = document.getElementById('site-header');
      if (!header) return;
      const anyHeaderOpen = Boolean(header.querySelector('[data-lang-dropdown].is-open'));
      header.classList.toggle('has-lang-open', anyHeaderOpen);
    } catch (_) {}
  }

  function closeAllLangDropdowns(exceptWrap) {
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
      syncHeaderLangOpenState();
    } catch (_) {}
  }

  let hasBootstrapped = false;

  function scheduleIdleTask(fn, timeout = 350) {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(() => {
        try { fn(); } catch (_) {}
      }, { timeout });
    } else {
      window.setTimeout(() => {
        try { fn(); } catch (_) {}
      }, 1);
    }
  }

  /* Init */
  function bootstrap() {
    if (hasBootstrapped) return;
    hasBootstrapped = true;

    try {
      activateNonBlockingFonts();
    } catch (_) {}

    // 1. Responsive capabilities & device detection
    try {
      initResponsiveCapabilities();
    } catch (err) {
      console.error('[Can Trencadis] Responsive capabilities error:', err);
    }

    // 2. Cookie consent banner (gold metallic, deferred slightly so first paint stays instant)
    scheduleIdleTask(() => {
      try {
        initCookieConsent();
      } catch (err) {
        console.error('[Can Trencadis] Cookie consent error:', err);
      }
    }, 120);

    // 3. Motion preferences
    try {
      syncNoMotionClass();
      const reducedMq =
        typeof window.matchMedia === 'function'
          ? window.matchMedia('(prefers-reduced-motion: reduce)')
          : null;
      if (reducedMq && typeof reducedMq.addEventListener === 'function') {
        reducedMq.addEventListener('change', syncNoMotionClass);
      }
    } catch (err) {
      console.error('[Can Trencadis] Motion sync error:', err);
    }

    // 4. Dynamic footer year
    try {
      const yearEl = document.getElementById('footer-year');
      if (yearEl) yearEl.textContent = String(new Date().getFullYear());
    } catch (_) {}

    // 5. Language detection & async dictionary hydration
    let i18nPromise = Promise.resolve();
    try {
      const initialLang = detectInitialLanguage();
      i18nPromise = setLanguage(initialLang, false, { showToast: false, closeMenus: false });
    } catch (err) {
      console.error('[Can Trencadis] Language init error:', err);
    }

    // 6. Language Dropdown and Button Listeners (Click + Full Keyboard Accessibility)
    try {
      const openLangDropdownWrap = (wrap, focusTarget = 'none') => {
        if (!wrap) return;
        const toggle = wrap.querySelector('[data-lang-toggle]');
        const menu = wrap.querySelector('[data-lang-menu]');
        closeAllLangDropdowns(wrap);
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
        syncHeaderLangOpenState();
      };

      document.addEventListener('click', (e) => {
        try {
          if (!(e.target instanceof Element)) {
            closeAllLangDropdowns();
            return;
          }
          const toggle = e.target.closest('[data-lang-toggle]');
          if (toggle) {
            e.preventDefault();
            e.stopPropagation();
            const wrap = toggle.closest('[data-lang-dropdown]');
            if (wrap) {
              const isCurrentlyOpen = wrap.classList.contains('is-open');
              if (isCurrentlyOpen) {
                closeAllLangDropdowns();
              } else {
                openLangDropdownWrap(wrap, 'none');
              }
            }
            return;
          }

          const langBtn = e.target.closest('button[data-lang], a[data-lang]');
          if (langBtn) {
            e.preventDefault();
            e.stopPropagation();
            const nextLang = langBtn.getAttribute('data-lang');
            const prevLang = state.lang;
            const ownerWrap = langBtn.closest('[data-lang-dropdown]');
            const ownerToggle = ownerWrap ? ownerWrap.querySelector('[data-lang-toggle]') : null;
            closeAllLangDropdowns();
            if (nextLang && nextLang !== prevLang) {
              setLanguage(nextLang, false, { showToast: true, closeMenus: false });
              trackEvent('language_switch', { from: prevLang, to: nextLang });
            } else if (nextLang) {
              setLanguage(nextLang, false, { showToast: true, closeMenus: false });
            }
            if (e.detail === 0 && ownerToggle instanceof HTMLElement) {
              try { ownerToggle.focus({ preventScroll: true }); } catch (_) { ownerToggle.focus(); }
            }
            return;
          }

          const clickedInside = Array.from(document.querySelectorAll('[data-lang-dropdown]')).some((wrap) =>
            e.target instanceof Node && wrap.contains(e.target)
          );
          if (!clickedInside) {
            closeAllLangDropdowns();
          }
        } catch (err) {
          console.error('[Can Trencadis] Language click delegation error:', err);
        }
      });

      window.addEventListener('online', () => showToast('Connexió recuperada / Conexión restablecida'));
      window.addEventListener('offline', () => showToast('Connexió interrompuda / Sin conexión a internet'));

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
              openLangDropdownWrap(wrap, e.key === 'ArrowUp' ? 'last' : 'first');
              return;
            }
            if ((e.key === 'Enter' || e.key === ' ') && !isOpen) {
              e.preventDefault();
              openLangDropdownWrap(wrap, 'active');
              return;
            }
            if (e.key === 'Escape' && isOpen) {
              e.preventDefault();
              e.stopPropagation();
              closeAllLangDropdowns();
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
              closeAllLangDropdowns();
              if (ownerToggle instanceof HTMLElement) {
                try { ownerToggle.focus({ preventScroll: true }); } catch (_) { ownerToggle.focus(); }
              }
              return;
            }
          }

          if (e.key === 'Escape' && document.querySelector('[data-lang-dropdown].is-open')) {
            e.preventDefault();
            e.stopPropagation();
            closeAllLangDropdowns();
          }
        } catch (_) {}
      });
    } catch (err) {
      console.error('[Can Trencadis] Language switcher listener error:', err);
    }

    // 7. Splash Screen (waits cleanly for reveal + initialization completion)
    let resolveStartupReady = null;
    const startupReadyPromise = new Promise((resolve) => {
      resolveStartupReady = resolve;
    });
    try {
      initSplashScreen(startupReadyPromise);
    } catch (err) {
      console.error('[Can Trencadis] Splash screen error:', err);
      unlockBodyScrollAfterSplash();
    }

    // 8. Header & Mobile Drawer Navigation
    let closeDrawerFn = null;
    try {
      const navRes = initHeaderAndDrawer();
      if (navRes && typeof navRes.closeDrawer === 'function') {
        closeDrawerFn = navRes.closeDrawer;
      }
    } catch (err) {
      console.error('[Can Trencadis] Header and drawer error:', err);
    }

    // 9. Navigation Actions (Escape, Tab, bottom navigation bar)
    try {
      initNavigationActions(closeDrawerFn || (() => {}));
    } catch (err) {
      console.error('[Can Trencadis] Navigation actions error:', err);
    }

    // 9b. Hydrate shared header live status pill & optional owner blocks
    try {
      initLayoutHydrator(document);
    } catch (err) {
      console.error('[Can Trencadis] Layout hydrator error:', err);
    }

    // 10. Sync dynamically created navigation labels without closing user-opened dropdowns
    try {
      if (state.lang === 'ca' || loadedI18nLangs[state.lang]) {
        applyDomTranslations(state.lang, { closeMenus: false });
      }
    } catch (_) {}

    // 11. PDF download button (static PDF direct download)
    try {
      initPdfButtons();
    } catch (err) {
      console.error('[Can Trencadis] PDF buttons error:', err);
    }

    // 12. Interactive Order Tray / Comanda
    try {
      initInteractiveOrder();
    } catch (err) {
      console.error('[Can Trencadis] Interactive order error:', err);
    }

    // 13-21b. Secondary below-the-fold UI initializers deferred to idle time
    scheduleIdleTask(() => {
      try { initFooterBrand(document); } catch (err) { console.error('[Can Trencadis] Footer brand error:', err); }
      try { initLocalZoneSelector(); } catch (err) { console.error('[Can Trencadis] Dining zone selector error:', err); }
      try { initVermutViewportTracking(); } catch (err) { console.error('[Can Trencadis] Vermut viewport error:', err); }
      try { initGoogleMapsConsent(); } catch (_) {}
      try { initGalleryLightbox(); } catch (_) {}
      try { initFaqAccordion(); } catch (_) {}
    }, 180);

    // 20. Booking Form
    try {
      mountBookingForm('inline-booking-root', { compact: false });
    } catch (err) {
      console.error('[Can Trencadis] Booking form error:', err);
    }

    // 21. Contact & Events Forms
    try {
      initContactInquiryForm();
      initEventsInquiryForm();
    } catch (err) {
      console.error('[Can Trencadis] Contact/Events form error:', err);
    }

    // 22. Hash Scroll target
    try {
      if (window.location.hash && window.location.hash.startsWith('#carta-cat-')) {
        window.setTimeout(() => {
          const hashTarget = document.querySelector(window.location.hash);
          if (hashTarget) {
            hashTarget.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 250);
      }
    } catch (_) {}

    // 23. Image rendering & CMS Content sync
    let imagesPromise = Promise.resolve();
    try {
      imagesPromise = renderImages();
    } catch (err) {
      console.error('[Can Trencadis] Render images error:', err);
    }

    let cmsPromise = Promise.resolve();
    try {
      cmsPromise = Promise.all([i18nPromise, loadCmsContent()])
        .then(() => {
          syncCmsEditorialForLang();
          renderCmsHorarios();
        })
        .catch((err) => {
          console.warn('[Can Trencadis] CMS load warning:', err);
        });
    } catch (err) {
      console.error('[Can Trencadis] CMS sync error:', err);
    }

    const stylesReadyPromise = waitLocalStylesheets(1200).then(() => setSplashProgress(0.74));

    const heroLcpEl = document.querySelector('.hero-img, img[data-preload-lcp]');
    const heroSrc =
      (heroLcpEl && (heroLcpEl.currentSrc || heroLcpEl.getAttribute('src'))) ||
      RESTAURANT_INFO.images.heroRoom;

    const heroDecodePromise =
      getSplashElement() && heroSrc
        ? new Promise((resolve) => {
            const timer = window.setTimeout(resolve, 700);
            const preImg = new Image();
            const finish = () => {
              window.clearTimeout(timer);
              setSplashProgress(0.86);
              resolve();
            };
            preImg.decoding = 'async';
            preImg.src = heroSrc;
            if (typeof preImg.decode === 'function') {
              preImg.decode().then(finish, finish);
            } else if (preImg.complete) {
              finish();
            } else {
              preImg.addEventListener('load', finish, { once: true });
              preImg.addEventListener('error', finish, { once: true });
            }
          })
        : Promise.resolve();

    Promise.resolve(i18nPromise).finally(() => setSplashProgress(0.42));
    Promise.resolve(imagesPromise).finally(() => setSplashProgress(0.58));

    const fontsReadyPromise =
      document.fonts && document.fonts.ready
        ? document.fonts.ready.catch(() => {}).finally(() => setSplashProgress(0.94))
        : Promise.resolve();

    Promise.allSettled([
      i18nPromise,
      imagesPromise,
      cmsPromise,
      stylesReadyPromise,
      heroDecodePromise,
      fontsReadyPromise,
    ]).then(() => {
      setSplashProgress(1);
      if (typeof resolveStartupReady === 'function') resolveStartupReady();
    });

    // 24. Auxiliary interactive UI enhancements deferred out of the critical main-thread frame
    scheduleIdleTask(() => {
      try { initImagePreloadIntelligence(); } catch (_) {}
      try { initAnalyticsTracking(); } catch (_) {}
      try { wireImageFallbacks(document); } catch (_) {}
      try { initMagneticButtons(document); } catch (_) {}
      try { initTiltCards(document); } catch (_) {}
      try { initHeroCinematicMotion(); } catch (_) {}
      try { initCursorHalo(); } catch (_) {}
      try { initSectionChoreographies(); } catch (_) {}
      try { initDirectionalAnimations(); } catch (_) {}
      try { initScrollReveals(); } catch (_) {}
      try { initParallaxLayers(); } catch (_) {}
      try { initCopyAddressAndShare(); } catch (_) {}
      try { initAnchorFocusTransfer(); } catch (_) {}
      try { initBackToTop(); } catch (_) {}
      try { initKeyboardShortcuts(); } catch (_) {}
      try {
        const prefetchedUrls = new Set();
        const canPrefetch = () => {
          const conn = navigator && navigator.connection;
          if (conn && (conn.saveData || conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g')) {
            return false;
          }
          return true;
        };
        const prefetchHref = (anchor) => {
          if (!anchor || !canPrefetch()) return;
          const raw = (anchor.getAttribute('href') || '').trim();
          if (!raw || raw.startsWith('#') || raw.startsWith('mailto:') || raw.startsWith('tel:') || /^https?:\/\//i.test(raw)) {
            return;
          }
          try {
            const url = new URL(raw, window.location.href);
            if (url.origin !== window.location.origin) return;
            if (!/\.html($|\?)/i.test(url.pathname) && url.pathname !== '/') return;
            const cleanUrl = `${url.pathname}${url.search}`;
            if (cleanUrl === `${window.location.pathname}${window.location.search}`) return;
            if (prefetchedUrls.has(cleanUrl)) return;
            prefetchedUrls.add(cleanUrl);
            const hint = document.createElement('link');
            hint.rel = 'prefetch';
            hint.as = 'document';
            hint.href = cleanUrl;
            document.head.appendChild(hint);
          } catch (_) {}
        };
        document.addEventListener(
          'pointerenter',
          (ev) => {
            const anchor = ev.target instanceof Element ? ev.target.closest('a[href]') : null;
            if (anchor) prefetchHref(anchor);
          },
          { capture: true, passive: true }
        );
        document.addEventListener('focusin', (ev) => {
          const anchor = ev.target instanceof Element ? ev.target.closest('a[href]') : null;
          if (anchor) prefetchHref(anchor);
        });
      } catch (_) {}
      try {
        document.querySelectorAll('[data-offline-retry]').forEach((btn) => {
          btn.addEventListener('click', () => window.location.reload());
        });
      } catch (_) {}

      try {
        window.setInterval(updateLiveRestaurantStatus, 60000);
        window.addEventListener(
          'resize',
          () => {
            initWordReveals(false);
          },
          { passive: true }
        );
      } catch (_) {}
    }, 350);
  }

  function initLocalizedDateAndTraces() {
    const TRACES_COPY = {
      ca: 'Al·lèrgens (Reglament UE 1169/2011): els plats marcats amb Sulfits reflecteixen reduccions/confitats declarats. Els talls a la brasa i tapes pures no porten al·lèrgens directes, però poden contenir traces per brasa, planxa o fregidora compartida; consulti el nostre equip.',
      es: 'Alérgenos (Reglamento UE 1169/2011): los platos marcados con Sulfitos reflejan reducciones/confitados declarados. Los cortes a la brasa y tapas puras no llevan alérgenos directos, pero pueden presentar trazas por parrilla, plancha o freidora compartida; consulte a nuestro equipo.',
      en: 'Allergens (EU Regulation 1169/2011): dishes marked with Sulphites reflect declared reductions/confits. Pure grilled cuts and simple tapas carry no direct allergens, though trace cross-contact may occur on shared grill/fryer; please ask our team.',
    };
    const LOCALES = { ca: 'ca-ES', es: 'es-ES', en: 'en-GB' };

    const updateTraces = () => {
      const foot = document.querySelector('.service-footnote > div');
      if (!foot) return;
      let el = foot.querySelector('#carta-allergen-traces-note');
      if (!el) {
        el = document.createElement('p');
        el.id = 'carta-allergen-traces-note';
        el.className = 'service-footnote-traces';
        foot.appendChild(el);
      }
      const l = state.lang || document.documentElement.lang || 'ca';
      el.textContent = TRACES_COPY[l] || TRACES_COPY.ca;
    };

    const syncDateEl = (input) => {
      if (!input || !input.id) return;
      const suffix = input.id.replace(/^res-date-/, '');
      const out = document.getElementById(`res-date-human-${suffix}`);
      if (!out) return;
      const val = String(input.value || '').trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) {
        out.textContent = '';
        return;
      }
      const [y, m, d] = val.split('-').map(Number);
      const dt = new Date(y, m - 1, d, 12, 0, 0);
      const l = state.lang || document.documentElement.lang || 'ca';
      const locale = LOCALES[l] || 'ca-ES';
      try {
        out.textContent = new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(dt);
      } catch (_) {
        out.textContent = val;
      }
    };

    const updateDateLabel = () => {
      document.querySelectorAll('input[id^="res-date-"]').forEach(syncDateEl);
    };

    updateTraces();
    updateDateLabel();
    document.addEventListener('change', (ev) => {
      if (ev.target && /^res-date-/.test(ev.target.id || '')) syncDateEl(ev.target);
    });
    document.addEventListener('input', (ev) => {
      if (ev.target && /^res-date-/.test(ev.target.id || '')) syncDateEl(ev.target);
    });
    window.addEventListener('ct:lang-changed', () => {
      updateTraces();
      updateDateLabel();
    });
    const mo = new MutationObserver(() => {
      document.querySelectorAll('input[id^="res-date-"]').forEach((inp) => {
        const suffix = inp.id.replace(/^res-date-/, '');
        const out = document.getElementById(`res-date-human-${suffix}`);
        if (out && inp.value && !out.textContent) syncDateEl(inp);
      });
    });
    const mount = document.getElementById('reservar') || document.body;
    if (mount) mo.observe(mount, { childList: true, subtree: true });
  }

  function runSprint2Enhancements() {
    scheduleIdleTask(() => {
      try {
        initLocalizedDateAndTraces();
      } catch (_) {}
    }, 300);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      bootstrap();
      runSprint2Enhancements();
    });
  } else {
    bootstrap();
    runSprint2Enhancements();
  }


