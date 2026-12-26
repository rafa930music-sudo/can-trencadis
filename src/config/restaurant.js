/* Can Trencadis â€” Single Source of Truth Restaurant Configuration */

export const FORMBASE_ENDPOINT = 'https://formbase.dev/s/tDTnYqaWX07xmEk';

export const RESTAURANT_CONFIG = {
  /* Mantener en true mientras el local aÃºn no conozca/apruebe la web; pasar a false al entregarla */
  preHandoverPreview: true,
  brandLogo: 'CAN TRENCADIS',
  name: 'Can Trencadis',
  siteUrl: 'https://cantrencadis.com',
  address: {
    street: 'Rambla del Poblenou, 88',
    district: 'Sant MartÃ­, 08005 Barcelona',
    neighborhood: 'Poblenou, Barcelona',
    postalCode: '08005',
    city: 'Barcelona',
    country: 'ES',
    coordinatesText: '41Â°23\'56"N, 02Â°12\'13"E',
    geo: {
      latitude: 41.398889,
      longitude: 2.203611,
    },
  },
  contact: {
    phone: '934 50 89 78',
    phoneInternational: '+34 934 50 89 78',
    phoneE164: '+34934508978',
    whatsapp: '34934508978',
    email: 'hola@cantrencadis.com',
    privacyEmail: 'privacidad@cantrencadis.com',
  },
  supabase: {
    /* URL del proyecto Supabase real en eu-west-1 (verificado en vivo con la publishable key) */
    url: 'https://hgmpjohddkvftrqivpxf.supabase.co',
    /* Clave pÃºblica publishable (segura para navegador con RLS activo; nunca usar sb_secret_ ni service_role aquÃ­) */
    anonKey: 'sb_publishable_t8ok6bXU5_fDFM_25ysYtQ_R7VnXQnq',
  },
  links: {
    formbaseEndpoint: FORMBASE_ENDPOINT,
    /* Endpoint de la Edge Function de reservas (fallback automÃ¡tico a Formbase si aÃºn no estÃ¡ desplegada) */
    reservasApiEndpoint: 'https://hgmpjohddkvftrqivpxf.supabase.co/rest/v1/reservas',
    /* Endpoint de la Edge Function de Carta CMS */
    menuCmsEndpoint: 'https://hgmpjohddkvftrqivpxf.supabase.co/functions/v1/menu-cms',
    mapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Can+Trencadis,+Rambla+del+Poblenou+88,+08005+Barcelona',
    mapsEmbedUrl:
      'https://maps.google.com/maps?q=Can%20Trencadis%2C%20Rambla%20del%20Poblenou%2088%2C%2008005%20Barcelona&t=&z=16&ie=UTF8&iwloc=&output=embed',
    instagramUrl: 'https://www.instagram.com/cantrencadis/',
    googlePlaceId: '',
    tarjetaRegaloUrl: '',
    newsletterEndpoint: '',
    extraSocialLinks: [
      /* Configurar enlaces reales adicionales cuando existan: { id, label, url } */
    ],
  },
  hours: {
    timezone: 'Europe/Madrid',
    closedDays: ['monday'],
    lunch: { start: '13:00', end: '16:00' },
    dinner: { start: '20:00', end: '23:30' },
    scheduleSummary: {
      ca: 'Dimarts â€“ Diumenge Â· 13:00â€“16:00 i 20:00â€“23:30 Â· Dilluns tancat',
      es: 'Martes â€“ Domingo Â· 13:00â€“16:00 y 20:00â€“23:30 Â· Lunes cerrado',
      en: 'Tuesday â€“ Sunday Â· 13:00â€“16:00 & 20:00â€“23:30 Â· Closed Mondays',
    },
  },
  booking: {
    maxAdvanceDays: 60,
    maxOnlinePartySize: 12,
    graceMinutes: 15,
    freeCancelHours: 3,
    rateLimitCooldownMs: 12000,
    shiftTimes: {
      comida: ['13:00', '13:30', '14:00', '14:30', '15:00'],
      cena: ['20:00', '20:30', '21:00', '21:30', '22:00', '22:30'],
    },
    /* AÃ±adir fechas ISO YYYY-MM-DD reales confirmadas por propiedad */
    festivosCerrados: [],
  },
  events: {
    groupMenuPriceEur: 37.5,
    depositThresholdGuests: 12,
    roomMaxCapacity: 'Fins a 36 comensals en taula configurable (confirmaciÃ³ directa segons data).',
    terraceTablesMax: 'AgrupaciÃ³ a terrassa subjecta a disponibilitat del passeig (934 50 89 78).',
    barCocktailTerms: 'RecepciÃ³ prÃ¨via amb pica-pica i vermut artesÃ  a barra sota reserva prÃ¨via.',
    depositPolicy:
      'Per a grups de mÃ©s de 12 comensals acordem menÃº tancat, selecciÃ³ de begudes i condicions directament per telÃ¨fon.',
  },
  team: [
    {
      name: 'Santi',
      role: 'Cuina i brasa',
      bio: 'Responsable de focs, brasa dâ€™alzina i elaboraciÃ³ diÃ ria de fumets a Can Trencadis.',
    },
    {
      name: 'Shan',
      role: 'Cuina i arrossos',
      bio: 'Especialista en arrossos secs de llotja, fideuÃ  i coccions al punt exacte de socarrat.',
    },
    {
      name: 'Patrick',
      role: 'DirecciÃ³ de sala',
      bio: 'AtenciÃ³ directa al menjador, celler catalÃ  i coordinaciÃ³ de reserves i grups.',
    },
  ],
  legal: {
    razonSocial: 'Restaurant Can Trencadis (PENDIENTE DE DATOS DEL TITULAR)',
    nif: 'PENDIENTE DE DATOS DEL TITULAR',
    registroMercantil: 'PENDIENTE DE DATOS DEL TITULAR',
    registroSanitario: 'Fulls oficials de reclamaciÃ³ disponibles a lâ€™establiment.',
    representanteLegal: 'DirecciÃ³ de Restaurant Can Trencadis (PENDIENTE DE DATOS DEL TITULAR)',
  },
};

export function getMadridDateIso(date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: RESTAURANT_CONFIG.hours.timezone || 'Europe/Madrid',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const map = {};
    parts.forEach((p) => {
      map[p.type] = p.value;
    });
    if (map.year && map.month && map.day) {
      return `${map.year}-${map.month}-${map.day}`;
    }
  } catch (_) {}
  const d = date instanceof Date ? date : new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function isHolidayDate(dateIso) {
  if (!dateIso || !Array.isArray(RESTAURANT_CONFIG.booking.festivosCerrados)) return false;
  return RESTAURANT_CONFIG.booking.festivosCerrados.includes(String(dateIso).trim());
}

export default RESTAURANT_CONFIG;
