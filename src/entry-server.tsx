import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import type { HelmetServerState } from 'react-helmet-async';
import { AppProviders, AppRoutes } from './App';

export { loadPublishedContent } from './cms/context/ContentProvider';
export { publicPaths } from './routes';
export { SITE_URL } from './components/SEOHead';

/** Renders one URL to HTML; used only by the build-time prerender (prerender.ts). */
export function render(url: string, content: Record<string, unknown>) {
  const helmetContext: { helmet?: HelmetServerState } = {};
  const html = renderToString(
    <AppProviders initialContent={content} helmetContext={helmetContext}>
      <StaticRouter location={url}>
        <AppRoutes />
      </StaticRouter>
    </AppProviders>,
  );
  const { helmet } = helmetContext;
  const head = helmet
    ? [helmet.title, helmet.meta, helmet.link, helmet.script].map((part) => part.toString()).join('\n    ')
    : '';
  return { html, head, htmlAttributes: helmet?.htmlAttributes.toString() ?? '' };
}
