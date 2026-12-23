/// <reference types="vite/client" />

type CookieConsentChoice = 'granted' | 'denied';

interface Window {
  /** Defined inline in index.html (single source for consent storage and Consent Mode signals) */
  cookieConsent: {
    choice: CookieConsentChoice | null;
    set: (choice: CookieConsentChoice) => void;
  };
}

interface Window {
  /** CMS content embedded by the build-time prerender */
  __INITIAL_CONTENT__?: Record<string, unknown>;
}
