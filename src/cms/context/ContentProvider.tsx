import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { hexToHsl } from '@/lib/utils';
import { defaultContent } from '../schema';

interface ContentContextType {
  content: Record<string, any>;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  getContent: <T>(section: string, key: string, fallback?: T) => T;
}

const ContentContext = createContext<ContentContextType | undefined>(undefined);

interface ContentProviderProps {
  children: ReactNode;
  /** Content resolved at build time (prerender); in the browser it is read from the prerendered page. */
  initialContent?: Record<string, any>;
}

function applyTheme(colors: Record<string, string>) {
  const root = document.documentElement;
  
  if (colors.primaryColor) {
    root.style.setProperty('--primary', hexToHsl(colors.primaryColor));
  }
  if (colors.secondaryColor) {
    root.style.setProperty('--secondary', hexToHsl(colors.secondaryColor));
  }
  if (colors.accentColor) {
    root.style.setProperty('--accent', hexToHsl(colors.accentColor));
  }
  if (colors.backgroundColor) {
    root.style.setProperty('--background', hexToHsl(colors.backgroundColor));
  }
  if (colors.textColor) {
    root.style.setProperty('--foreground', hexToHsl(colors.textColor));
  }
}


/** Loads published CMS content merged over the defaults. Used by the provider and by the build-time prerender. */
export async function loadPublishedContent(): Promise<Record<string, any>> {
  // Fetch only published content (is_draft = false and not scheduled for future)
  const { data, error: fetchError } = await supabase
    .from('content')
    .select('*')
    .eq('is_draft', false)
    .or('scheduled_for.is.null,scheduled_for.lte.now()');

  if (fetchError) throw fetchError;

  // Transform array of content items into nested object
  const contentMap: Record<string, any> = {};
  (data || []).forEach((item: any) => {
    const sectionKey = item.section_key;
    const contentKey = item.content_key;
    
    // For homepage sections with content_key = 'default', spread content directly
    if (contentKey === 'default' && ['hero', 'services', 'about', 'gallery', 'testimonials', 'contact', 'footer', 'seo', 'business'].includes(sectionKey)) {
      contentMap[sectionKey] = item.content;
    } 
    // For pages section (service pages: badumbau, kuechenumbau, innenausbau)
    else if (sectionKey === 'pages') {
      if (!contentMap.pages) {
        contentMap.pages = {};
      }
      contentMap.pages[contentKey] = item.content;
    }
    // For region section (individual regions by slug)
    else if (sectionKey === 'region') {
      if (!contentMap.region) {
        contentMap.region = {};
      }
      contentMap.region[contentKey] = item.content;
    }
    // For other nested content
    else {
      if (!contentMap[sectionKey]) {
        contentMap[sectionKey] = {};
      }
      contentMap[sectionKey][contentKey] = item.content;
    }
  });

  // Merge with defaults (defaults as fallback)
  const mergedContent: Record<string, any> = { ...defaultContent };
  
  // Merge homepage sections
  ['hero', 'services', 'about', 'gallery', 'testimonials', 'contact', 'footer', 'seo', 'business'].forEach(sectionKey => {
    if (contentMap[sectionKey]) {
      mergedContent[sectionKey] = {
        ...defaultContent[sectionKey],
        ...contentMap[sectionKey],
      };
    }
  });
  
  // Merge pages (service pages)
  if (contentMap.pages) {
    mergedContent.pages = {
      ...defaultContent.pages,
    };
    Object.keys(contentMap.pages).forEach(pageKey => {
      mergedContent.pages[pageKey] = {
        ...(defaultContent.pages?.[pageKey] || {}),
        ...contentMap.pages[pageKey],
      };
    });
  }

  // Keep region data as-is (merged with regionDefaults in useRegionData hook)
  if (contentMap.region) {
    mergedContent.region = contentMap.region;
  }

  return mergedContent;
}

export function ContentProvider({ children, initialContent }: ContentProviderProps) {
  const [preloaded] = useState(() => initialContent ?? (typeof window !== 'undefined' ? window.__INITIAL_CONTENT__ : undefined));
  const [content, setContent] = useState<Record<string, any>>(preloaded ?? defaultContent);
  const [isLoading, setIsLoading] = useState(!preloaded);
  const [error, setError] = useState<string | null>(null);

  const fetchActiveTheme = useCallback(async () => {
    try {
      const { data: themes } = await supabase
        .from('themes')
        .select('*')
        .eq('is_active', true)
        .limit(1);

      if (themes && themes.length > 0) {
        const activeTheme = themes[0];
        applyTheme(activeTheme.colors as Record<string, string>);
      }
    } catch (err) {
      console.error('Failed to fetch active theme:', err);
    }
  }, []);

  const fetchPublishedContent = useCallback(async () => {
    if (!preloaded) setIsLoading(true);
    setError(null);

    try {
      setContent(await loadPublishedContent());
    } catch (err) {
      console.error('Failed to fetch content:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch content');
      // Use defaults on error
      setContent(defaultContent);
    } finally {
      setIsLoading(false);
    }
  }, [preloaded]);

  // Helper to get nested content with fallback
  const getContent = useCallback(<T,>(section: string, key: string, fallback?: T): T => {
    const sectionContent = content[section];
    if (!sectionContent) {
      return fallback ?? (defaultContent[section]?.[key] as T);
    }
    return sectionContent[key] ?? fallback ?? (defaultContent[section]?.[key] as T);
  }, [content]);

  // Initial fetch
  useEffect(() => {
    fetchPublishedContent();
    fetchActiveTheme();
  }, [fetchPublishedContent, fetchActiveTheme]);

  return (
    <ContentContext.Provider
      value={{
        content,
        isLoading,
        error,
        refetch: fetchPublishedContent,
        getContent,
      }}
    >
      {children}
    </ContentContext.Provider>
  );
}

export function usePublicContent() {
  const context = useContext(ContentContext);
  if (context === undefined) {
    throw new Error('usePublicContent must be used within a ContentProvider');
  }
  return context;
}

// Hook for getting specific section content
export function useSectionContent<T = any>(section: string): T {
  const { content } = usePublicContent();
  return (content[section] || defaultContent[section]) as T;
}
