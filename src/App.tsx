import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import NotFound from "./pages/NotFound";
import { publicRoutes } from "./routes";
import { lazy, Suspense, useEffect, type ReactNode } from "react";

// CMS
import { ContentProvider } from "./cms/context/ContentProvider";
import { HelmetProvider } from 'react-helmet-async';
import CookieBanner from "./components/CookieBanner";

// The CMS admin is loaded on demand, so public visitors do not download it
const AdminLogin = lazy(() => import("./cms/pages/AdminLogin").then((m) => ({ default: m.AdminLogin })));
const AdminDashboard = lazy(() => import("./cms/pages/AdminDashboard").then((m) => ({ default: m.AdminDashboard })));
const MediaLibrary = lazy(() => import("./cms/pages/MediaLibrary").then((m) => ({ default: m.MediaLibrary })));
const UserManagement = lazy(() => import("./cms/pages/UserManagement").then((m) => ({ default: m.UserManagement })));
const ContentEditor = lazy(() => import("./cms/pages/ContentEditor"));
const SettingsEditor = lazy(() => import("./cms/pages/SettingsEditor"));

const queryClient = new QueryClient();

const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
};

interface AppProvidersProps {
  children: ReactNode;
  initialContent?: Record<string, unknown>;
  helmetContext?: object;
}

/** Everything around the router; the build-time prerender wraps a StaticRouter with it. */
export const AppProviders = ({ children, initialContent, helmetContext }: AppProvidersProps) => (
  <HelmetProvider context={helmetContext}>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <ContentProvider initialContent={initialContent}>
          <Toaster />
          <Sonner />
          {children}
        </ContentProvider>
      </TooltipProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export const AppRoutes = () => (
  <>
    <ScrollToTop />
    <CookieBanner />
    <Suspense fallback={null}>
    <Routes>
      {publicRoutes.map(({ path, element }) => (
        <Route key={path} path={path} element={element} />
      ))}

      {/* CMS Admin Routes */}
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="/admin/content" element={<ContentEditor />} />
      <Route path="/admin/content/:pageType" element={<ContentEditor />} />
      <Route path="/admin/content/:pageType/:regionSlug" element={<ContentEditor />} />
      <Route path="/admin/media" element={<MediaLibrary />} />
      <Route path="/admin/settings" element={<SettingsEditor />} />
      <Route path="/admin/users" element={<UserManagement />} />

      <Route path="*" element={<NotFound />} />
    </Routes>
    </Suspense>
  </>
);

const App = () => (
  <AppProviders>
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  </AppProviders>
);

export default App;
