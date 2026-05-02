import en from "@/locales/en.json";
import hi from "@/locales/hi.json";
import te from "@/locales/te.json";

const translations: Record<string, any> = {
  en,
  hi,
  te,
};

export function t(key: string, lang: string = "en"): string {
  const keys = key.split(".");
  let value: any = translations[lang] || translations.en;
  
  for (const k of keys) {
    value = value?.[k];
    if (value === undefined) {
      // Fallback to English
      value = translations.en;
      for (const k2 of keys) {
        value = value?.[k2];
      }
      break;
    }
  }
  
  return typeof value === "string" ? value : key;
}

