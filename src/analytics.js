/* Privacy-first Plausible analytics event dispatcher (consent-gated + prod-only) */
import { hasAnalyticsConsent } from './consentManager.js';

function isLocalEnvironment() {
  if (typeof window === 'undefined') return true;
  const h = window.location.hostname || '';
  return h === 'localhost' || h === '127.0.0.1' || window.location.protocol === 'file:';
}

export function trackAnalyticsEvent(eventName, props) {
  if (!eventName || typeof window === 'undefined') return;
  if (isLocalEnvironment() || !hasAnalyticsConsent()) return;
  try {
    if (typeof window.plausible === 'function') {
      if (props && typeof props === 'object' && Object.keys(props).length > 0) {
        window.plausible(eventName, { props });
      } else {
        window.plausible(eventName);
      }
    }
  } catch (_) {}
}

export function trackEvent(eventName, props) {
  return trackAnalyticsEvent(eventName, props);
}

export const ANALYTICS_EVENTS = {
  SPLASH_COMPLETE: 'Splash_Complete',
  SPLASH_SKIP: 'Splash_Skip',
  MAPA_ZONA_CLICK: 'Mapa_Zona_Click',
  VERMUT_VIEW: 'Vermut_View',
  PDF_DOWNLOAD: 'PDF_Download',
  BOOKING_SUBMIT: 'Booking_Submit',
  EVENTS_SUBMIT: 'Events_Submit',
  PHONE_CLICK: 'Phone_Click',
  WHATSAPP_CLICK: 'WhatsApp_Click',
  THEFORK_CLICK: 'TheFork_Click',
  GIFT_CARD_CLICK: 'GiftCard_Click',
};

export function trackBookingSubmit(props) {
  return trackAnalyticsEvent(ANALYTICS_EVENTS.BOOKING_SUBMIT, props);
}

export function trackEventsSubmit(props) {
  return trackAnalyticsEvent(ANALYTICS_EVENTS.EVENTS_SUBMIT, props);
}

export function trackPhoneClick(props) {
  return trackAnalyticsEvent(ANALYTICS_EVENTS.PHONE_CLICK, props);
}

export function trackWhatsAppClick(props) {
  return trackAnalyticsEvent(ANALYTICS_EVENTS.WHATSAPP_CLICK, props);
}

export function trackTheForkClick(props) {
  return trackAnalyticsEvent(ANALYTICS_EVENTS.THEFORK_CLICK, props);
}

export function trackGiftCardClick(props) {
  return trackAnalyticsEvent(ANALYTICS_EVENTS.GIFT_CARD_CLICK, props);
}
