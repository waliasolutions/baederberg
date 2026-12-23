import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export const OPEN_COOKIE_BANNER_EVENT = 'cookie-banner:open';

const CookieBanner = () => {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(() => typeof window !== 'undefined' && window.cookieConsent.choice === null);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_COOKIE_BANNER_EVENT, show);
    return () => window.removeEventListener(OPEN_COOKIE_BANNER_EVENT, show);
  }, []);

  if (!open || pathname.startsWith('/admin')) return null;

  const choose = (choice: CookieConsentChoice) => {
    window.cookieConsent.set(choice);
    setOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-label="Cookie-Einstellungen"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background shadow-lg"
    >
      <div className="container px-6 md:px-12 py-4 flex flex-col md:flex-row md:items-center gap-4">
        <p className="text-sm text-muted-foreground flex-1">
          Wir verwenden Cookies für Statistik und Marketing (Google Analytics, Google Ads, Microsoft Clarity), um unsere Website zu verbessern. Mehr dazu in der{' '}
          <Link to="/datenschutz" className="text-primary hover:underline">Datenschutzerklärung</Link>.
        </p>
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1 md:flex-none" onClick={() => choose('denied')}>Ablehnen</Button>
          <Button className="flex-1 md:flex-none" onClick={() => choose('granted')}>Akzeptieren</Button>
        </div>
      </div>
    </div>
  );
};

export default CookieBanner;
