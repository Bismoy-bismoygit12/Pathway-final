'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useLocation } from '@/lib/router';
import { api } from '../services/api';

export interface CmsSectionsMap {
  homepage?: any;
  about?: any;
  services?: any;
  articles?: any[];
  faqs?: any[];
  contact?: any;
  navigation?: any;
  footer?: any;
  seo?: { pages?: any[] };
  [key: string]: any;
}

interface CmsContextType {
  sections: CmsSectionsMap;
  isLoading: boolean;
  isPreview: boolean;
  refreshCms: () => Promise<void>;
}

const CmsContext = createContext<CmsContextType | undefined>(undefined);

export const CmsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sections, setSections] = useState<CmsSectionsMap>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isPreview, setIsPreview] = useState(false);
  const location = useLocation();

  const wantsPreview = new URLSearchParams(location.search).get('cmsPreview') === '1';

  const refreshCms = useCallback(async () => {
    try {
      const endpoint = wantsPreview ? '/cms/public?preview=1' : '/cms/public';
      const res = await api.get(endpoint);
      if (res.success && res.data?.sections) {
        setSections(res.data.sections);
        setIsPreview(Boolean(res.data.preview));
      }
    } catch (err) {
      console.warn('Failed to fetch public CMS sections:', err);
    } finally {
      setIsLoading(false);
    }
  }, [wantsPreview]);

  useEffect(() => {
    refreshCms();
  }, [refreshCms]);

  // Apply dynamic SEO title & meta description from CMS
  useEffect(() => {
    const pages = sections?.seo?.pages;
    if (!Array.isArray(pages)) return;
    const normalizedPath = location.pathname === '/home' ? '/' : location.pathname;
    const matched = pages.find((p) => p.route === normalizedPath);
    if (matched?.title) {
      document.title = matched.title;
    }
    if (matched?.description) {
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) metaDesc.setAttribute('content', matched.description);
    }
  }, [sections, location.pathname]);

  return (
    <CmsContext.Provider value={{ sections, isLoading, isPreview, refreshCms }}>
      {children}
    </CmsContext.Provider>
  );
};

export const useCms = () => {
  const ctx = useContext(CmsContext);
  if (!ctx) throw new Error('useCms must be used within a CmsProvider');
  return ctx;
};
