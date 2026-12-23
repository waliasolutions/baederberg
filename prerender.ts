import { build, type Plugin } from 'vite';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const NOT_FOUND = '/404';
const SSR_DIR = 'dist-ssr';

/** Head tags of the SPA shell that every prerendered page sets itself (via SEOHead). */
const SHELL_HEAD_TAGS = [
  /<title>.*?<\/title>\s*/s,
  /<meta name="description"[^>]*>\s*/,
  /<meta property="og:[^>]*>\s*/g,
  /<link rel="alternate"[^>]*>\s*/,
];

const textOf = (head: string, pattern: RegExp) =>
  (head.match(pattern)?.[1] ?? '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;/g, "'");

/**
 * Renders every public route to static HTML after the client build, so crawlers without
 * JavaScript get real content, titles and structured data. Also writes sitemap.xml, llms.txt
 * and a real 404 page. If anything fails, the plain SPA build is left untouched.
 */
export function prerender(): Plugin {
  let isSsrBuild = false;
  let outDir = 'dist';

  return {
    name: 'prerender',
    apply: 'build',
    configResolved(config) {
      isSsrBuild = Boolean(config.build.ssr);
      outDir = config.build.outDir;
    },
    async closeBundle() {
      if (isSsrBuild) return;
      try {
        await build({
          logLevel: 'warn',
          build: { ssr: 'src/entry-server.tsx', outDir: SSR_DIR, emptyOutDir: true, copyPublicDir: false },
          // CommonJS packages whose named exports Node cannot import from the ESM server bundle
          ssr: { noExternal: ['react-helmet-async'] },
        });
        const server = await import(pathToFileURL(path.resolve(SSR_DIR, 'entry-server.js')).href);

        const content = await server.loadPublishedContent().catch((error: unknown) => {
          console.warn('[prerender] CMS content not reachable, using defaults:', error);
          return undefined;
        });
        const shell = await readFile(path.join(outDir, 'index.html'), 'utf-8');
        const template = SHELL_HEAD_TAGS.reduce((html, tag) => html.replace(tag, ''), shell);
        const contentScript = content
          ? `<script>window.__INITIAL_CONTENT__=${JSON.stringify(content).replace(/</g, '\\u003c')}</script>`
          : '';

        const pages: { url: string; title: string; description: string }[] = [];
        for (const url of [...server.publicPaths(), NOT_FOUND]) {
          const { html, head, htmlAttributes } = server.render(url, content);
          const page = template
            .replace(/<html[^>]*>/, `<html ${htmlAttributes}>`)
            .replace('</head>', `  ${head}\n  </head>`)
            .replace('<div id="root"></div>', `<div id="root">${html}</div>${contentScript}`);
          const file = path.join(outDir, url === '/' ? 'index.html' : `${url.slice(1)}.html`);
          await mkdir(path.dirname(file), { recursive: true });
          await writeFile(file, page);
          if (url !== NOT_FOUND) {
            pages.push({
              url: `${server.SITE_URL}${url === '/' ? '/' : url}`,
              title: textOf(head, /<title[^>]*>(.*?)<\/title>/s),
              description: textOf(head, /<meta[^>]*name="description"[^>]*content="([^"]*)"/),
            });
          }
        }

        const lastmod = new Date().toISOString().slice(0, 10);
        await writeFile(
          path.join(outDir, 'sitemap.xml'),
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
            .map(({ url }) => `  <url><loc>${url}</loc><lastmod>${lastmod}</lastmod></url>`)
            .join('\n')}\n</urlset>\n`,
        );
        await writeFile(
          path.join(outDir, 'llms.txt'),
          `# ${pages[0].title}\n\n> ${pages[0].description}\n\n## Seiten\n\n${pages
            .map(({ url, title, description }) => `- [${title}](${url}): ${description}`)
            .join('\n')}\n`,
        );
        // Public pages are real files now; only the CMS admin still needs the SPA shell.
        await writeFile(path.join(outDir, 'spa.html'), shell);
        await writeFile(path.join(outDir, '_redirects'), '/admin/*  /spa.html  200\n');
        console.log(`[prerender] ${pages.length} pages, sitemap.xml, llms.txt, 404.html`);
      } catch (error) {
        console.warn('[prerender] skipped, site stays a plain SPA:', error);
      } finally {
        await rm(SSR_DIR, { recursive: true, force: true });
      }
    },
  };
}
