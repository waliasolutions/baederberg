import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import { openingHours } from '@/data/openingHours';
import { useSectionContent } from '@/cms/context/ContentProvider';

interface SEOContent {
  metaTitle?: string;
  metaDescription?: string;
  ogImage?: string;
  language?: string;
  hreflang?: string;
}

interface ContactContent {
  phone?: string;
  email?: string;
  company?: string;
  street?: string;
  city?: string;
}

interface BusinessContent {
  instagram?: string;
  facebook?: string;
  linkedin?: string;
  youtube?: string;
}

interface RegionsContent {
  items?: { title: string }[];
}

export const SITE_URL = 'https://baederberg.ch';
/** @id of the business node, for page-level structured data that refers to it */
export const BUSINESS_ID = `${SITE_URL}/#business`;

/** Marks up the customer reviews shown on a page as reviews of the business. */
export function reviewsJsonLd(reviews: { author: string; quote: string; rating?: number }[]) {
  return {
    '@id': BUSINESS_ID,
    review: reviews.map(({ author, quote, rating = 5 }) => ({
      '@type': 'Review',
      author: { '@type': 'Person', name: author },
      reviewBody: quote,
      reviewRating: { '@type': 'Rating', ratingValue: rating, bestRating: 5 },
    })),
  };
}

interface HeroSlide {
  backgroundImage?: string;
}

interface HeroContent {
  slides?: HeroSlide[];
}

interface SEOHeadProps {
  title?: string;
  description?: string;
  ogImage?: string;
  noIndex?: boolean;
  /** Page-specific schema.org nodes, added next to the sitewide business node */
  jsonLd?: Record<string, unknown>[];
}

export function SEOHead({ title, description, ogImage, noIndex, jsonLd = [] }: SEOHeadProps) {
  const seoContent = useSectionContent<SEOContent>('seo');
  const heroContent = useSectionContent<HeroContent>('hero');
  
  // Defaults
  const defaultTitle = 'Bäderberg - Bad & Innenausbau';
  const defaultDescription = 'Ihr Spezialist für hochwertige Bad- und Innenrenovationen in der Region Zürich und Umgebung.';
  
  // Get first hero image as default OG image
  const firstHeroImage = heroContent?.slides?.[0]?.backgroundImage;
  const defaultOgImage = firstHeroImage || '/lovable-uploads/7a284723-d9c7-4c90-9fad-7fcb311fe8c6.png';
  
  // Resolve values (props override CMS, CMS overrides defaults)
  const finalTitle = title || seoContent?.metaTitle || defaultTitle;
  const finalDescription = description || seoContent?.metaDescription || defaultDescription;
  const finalOgImage = ogImage || seoContent?.ogImage || defaultOgImage;
  const language = seoContent?.language || 'de-CH';
  const hreflang = seoContent?.hreflang || 'de-CH';
  
  // Use published domain for SEO
  const publishedDomain = SITE_URL;
  const { pathname } = useLocation();
  const canonicalUrl = `${publishedDomain}${pathname}`;
  
  // Ensure OG image is absolute URL
  const absoluteOgImage = finalOgImage.startsWith('http') ? finalOgImage : `${publishedDomain}${finalOgImage}`;

  const contact = useSectionContent<ContactContent>('contact');
  const business = useSectionContent<BusinessContent>('business');
  const regions = useSectionContent<RegionsContent>('regions');
  const [postalCode, ...locality] = (contact?.city || '').split(' ');
  const businessNode = {
    '@type': 'HomeAndConstructionBusiness',
    '@id': BUSINESS_ID,
    name: contact?.company,
    url: SITE_URL,
    image: absoluteOgImage,
    description: seoContent?.metaDescription || defaultDescription,
    telephone: contact?.phone,
    email: contact?.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: contact?.street,
      postalCode,
      addressLocality: locality.join(' '),
      addressCountry: 'CH',
    },
    areaServed: (regions?.items || []).map((r) => r.title.replace(/^Bäderberg in /, '')),
    openingHoursSpecification: openingHours.map(({ days, opens, closes }) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: days,
      opens,
      closes,
    })),
    sameAs: [business?.instagram, business?.facebook, business?.linkedin, business?.youtube].filter(Boolean),
  };
  const structuredData = { '@context': 'https://schema.org', '@graph': [businessNode, ...jsonLd] };

  return (
    <Helmet>
      <html lang={language} />
      <title>{finalTitle}</title>
      <meta name="description" content={finalDescription} />
      
      {/* Open Graph */}
      <meta property="og:title" content={finalTitle} />
      <meta property="og:description" content={finalDescription} />
      <meta property="og:image" content={absoluteOgImage} />
      <meta property="og:type" content="website" />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:locale" content={language.replace('-', '_')} />
      
      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={finalTitle} />
      <meta name="twitter:description" content={finalDescription} />
      <meta name="twitter:image" content={absoluteOgImage} />
      
      {/* Hreflang */}
      <link rel="alternate" hrefLang={hreflang} href={canonicalUrl} />
      
      {/* Canonical */}
      <link rel="canonical" href={canonicalUrl} />
      
      {/* No index if specified */}
      {noIndex && <meta name="robots" content="noindex, nofollow" />}

      {/* Structured data */}
      <script type="application/ld+json">{JSON.stringify(structuredData).replace(/</g, '\\u003c')}</script>

    </Helmet>
  );
}

export default SEOHead;
