"use client";

import { useStore } from "@/lib/store";
import { t } from "@/lib/i18n";
import { useEffect } from "react";

export function useTranslation() {
  const language = useStore((state) => state.language);
  
  // Force re-render when language changes by subscribing to store
  useEffect(() => {
    // This ensures component re-renders when language changes
  }, [language]);
  
  return {
    t: (key: string) => t(key, language),
    language,
  };
}
