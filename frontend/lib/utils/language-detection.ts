import { franc } from 'franc';

/**
 * Detects the language of the given text
 * Returns language code: "en", "te", or "hi"
 * Falls back to "en" if detection fails or language is not supported
 */
export function detectLanguage(text: string): "en" | "te" | "hi" {
  if (!text || text.trim().length === 0) {
    return "en";
  }

  // Try to detect language using franc
  const detected = franc(text, { minLength: 3 });
  
  // Map franc language codes to our supported languages
  const languageMap: Record<string, "en" | "te" | "hi"> = {
    // English variants
    "eng": "en",
    "en": "en",
    
    // Telugu
    "tel": "te",
    "te": "te",
    
    // Hindi
    "hin": "hi",
    "hi": "hi",
  };

  // Check if detected language is in our map
  if (detected && languageMap[detected]) {
    return languageMap[detected];
  }

  // Fallback: Check for Telugu/Hindi script patterns
  // Telugu script range: 0C00-0C7F
  const teluguPattern = /[\u0C00-\u0C7F]/;
  // Hindi/Devanagari script range: 0900-097F
  const hindiPattern = /[\u0900-\u097F]/;
  
  if (teluguPattern.test(text)) {
    return "te";
  }
  
  if (hindiPattern.test(text)) {
    return "hi";
  }

  // Default to English if no pattern matches
  return "en";
}

/**
 * Gets language code for speech recognition API
 */
export function getSpeechRecognitionLang(language: "en" | "te" | "hi"): string {
  const langMap: Record<"en" | "te" | "hi", string> = {
    en: "en-US",
    te: "te-IN",
    hi: "hi-IN",
  };
  return langMap[language];
}

/**
 * Gets language code for speech synthesis API
 */
export function getSpeechSynthesisLang(language: "en" | "te" | "hi"): string {
  const langMap: Record<"en" | "te" | "hi", string> = {
    en: "en-US",
    te: "te-IN",
    hi: "hi-IN",
  };
  return langMap[language];
}

