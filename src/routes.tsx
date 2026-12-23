import Index from "./pages/Index";
import RegionPage from "./pages/RegionPage";
import BadumbauPage from "./pages/BadumbauPage";
import InnenausbauPage from "./pages/InnenausbauPage";
import ProjektePage from "./pages/ProjektePage";
import KarrierePage from "./pages/KarrierePage";
import AgbPage from "./pages/AgbPage";
import UeberUnsPage from "./pages/UeberUnsPage";
import ImpressumPage from "./pages/ImpressumPage";
import DatenschutzPage from "./pages/DatenschutzPage";
import { defaultContent } from "./cms/schema";

export const REGION_ROUTE = "/region/:regionId";

/** Public, indexable pages: single source for the router, the prerender and the sitemap. */
export const publicRoutes = [
  { path: "/", element: <Index /> },
  { path: "/badumbau", element: <BadumbauPage /> },
  { path: "/innenausbau", element: <InnenausbauPage /> },
  { path: "/projekte", element: <ProjektePage /> },
  { path: "/ueber-uns", element: <UeberUnsPage /> },
  { path: "/karriere", element: <KarrierePage /> },
  { path: REGION_ROUTE, element: <RegionPage /> },
  { path: "/agb", element: <AgbPage /> },
  { path: "/impressum", element: <ImpressumPage /> },
  { path: "/datenschutz", element: <DatenschutzPage /> },
];

/** Concrete URLs of all public pages (region route expanded to its slugs). */
export function publicPaths(): string[] {
  const regionSlugs: string[] = defaultContent.regions.items.map((r: { slug: string }) => r.slug);
  return publicRoutes.flatMap(({ path }) =>
    path === REGION_ROUTE ? regionSlugs.map((slug) => REGION_ROUTE.replace(":regionId", slug)) : [path],
  );
}
