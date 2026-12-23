import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import NotFound from "./pages/NotFound";
import { publicRoutes } from "./routes";
import { useEffect, type ReactNode } from "react";

// CMS
import { ContentProvider } from "./cms/context/ContentProvider";
import { AdminLogin } from "./cms/pages/AdminLogin";
import { AdminDashboard } from "./cms/pages/AdminDashboard";
import { MediaLibrary } from "./cms/pages/MediaLibrary";
import { UserManagement } from "./cms/pages/UserManagement";
import ContentEditor from "./cms/pages/ContentEditor";
import SettingsEditor from "./cms/pages/SettingsEditor";
import { HelmetProvider } from 'react-helmet-async';
import CookieBanner from "./components/CookieBanner";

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
