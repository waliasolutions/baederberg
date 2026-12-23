/// <reference types="vite/client" />

type CookieConsentChoice = 'granted' | 'denied';

interface Window {
  /** Defined inline in index.html (single source for consent storage and Consent Mode signals) */
  cookieConsent: {
    choice: CookieConsentChoice | null;
    set: (choice: CookieConsentChoice) => void;
  };
}
