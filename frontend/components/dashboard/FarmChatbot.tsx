"use client";

import { useState, useRef, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Mic, MicOff, Send, Bot, User, Minimize2, Maximize2 } from "lucide-react";
import { useTranslation } from "@/lib/hooks/use-translation";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@clerk/nextjs";
import { cn } from "@/lib/utils";
import { detectLanguage, getSpeechRecognitionLang } from "@/lib/utils/language-detection";
import type { Farm, Alert, WeatherData, SatelliteData } from "@/types";
import { farmsAPI } from "@/lib/api/client";
import { useStore } from "@/lib/store";

interface FarmChatbotProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farm: Farm;
  alerts?: Alert[];
  weatherData?: WeatherData[];
  satelliteData?: SatelliteData[];
  onFarmUpdate?: (updatedFarm: Farm) => void; // Callback to refresh farm data
}

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export function FarmChatbot({ 
  open, 
  onOpenChange, 
  farm: farmProp, 
  alerts = [], 
  weatherData = [], 
  satelliteData = [],
  onFarmUpdate
}: FarmChatbotProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [language, setLanguage] = useState<"en" | "te" | "hi">("en");
  const [farm, setFarm] = useState<Farm>(farmProp); // Local state to track farm updates
  const recognitionRef = useRef<any>(null);
  const { t } = useTranslation();
  const { toast } = useToast();
  const { getToken } = useAuth();
  const updateFarm = useStore((state) => state.updateFarm);
  const getFarmContext = useStore((state) => state.getFarmContext);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Update local farm state when prop changes
  useEffect(() => {
    setFarm(farmProp);
  }, [farmProp]);

  // Initialize speech recognition and synthesis
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition =
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition;

      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.interimResults = true; // Enable interim results for better feedback
        recognitionRef.current.lang = getSpeechRecognitionLang(language);

        recognitionRef.current.onresult = (event: any) => {
          const result = event.results[event.results.length - 1];
          const transcript = result[0].transcript;
          
          // Only process final results
          if (result.isFinal && transcript.trim()) {
            // Try to detect language from speech recognition API first
            let detectedLang: "en" | "te" | "hi" = language;
            
            // Check if speech recognition API provides language
            if (result[0].language) {
              const apiLang = result[0].language.toLowerCase();
              if (apiLang.startsWith("en")) detectedLang = "en";
              else if (apiLang.startsWith("te")) detectedLang = "te";
              else if (apiLang.startsWith("hi")) detectedLang = "hi";
            } else {
              // Fallback to text-based detection
              detectedLang = detectLanguage(transcript);
            }
            
            // Update language if detected
            if (detectedLang !== language) {
              setLanguage(detectedLang);
              localStorage.setItem("language", detectedLang);
              if (recognitionRef.current) {
                recognitionRef.current.lang = getSpeechRecognitionLang(detectedLang);
              }
            }
            
            // Voice-to-text: just set the input, don't auto-send
            setInput(transcript);
            setIsListening(false);
          }
        };

        recognitionRef.current.onerror = (event: any) => {
          console.error("Speech recognition error:", event.error);
          if (event.error !== "no-speech") {
            setIsListening(false);
            toast({
              title: t("common.error"),
              description: "Speech recognition failed. Please try again.",
              variant: "destructive",
            });
          }
        };

        recognitionRef.current.onend = () => {
          setIsListening(false);
        };
      }
    }

    // Get language from localStorage or browser, default to English
    const savedLanguage = localStorage.getItem("language");
    const browserLang = typeof window !== "undefined" ? navigator.language.split("-")[0] : "en";
    const defaultLang = savedLanguage || (browserLang === "te" || browserLang === "hi" ? browserLang : "en") as "en" | "te" | "hi";
    setLanguage(defaultLang);
    if (savedLanguage) {
      localStorage.setItem("language", savedLanguage);
    } else {
      localStorage.setItem("language", defaultLang);
    }
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Initialize or update welcome message when opened or farm name changes
  useEffect(() => {
    if (open) {
      // Only update welcome if it's the first message or farm name changed
      const firstMessage = messages[0];
      const shouldUpdate = 
        messages.length === 0 || 
        (firstMessage?.role === "assistant" && !firstMessage.content.includes(farm.name));
      
      if (shouldUpdate) {
        const welcomeMessage: Message = {
          role: "assistant",
          content:
            language === "te"
              ? `నమస్కారం! నేను ${farm.name} పొలం కోసం వ్యక్తిగత సహాయకుడిని. మీరు పొలం గురించి ప్రశ్నలు అడగవచ్చు, లేదా వాయిస్ లేదా టైప్ ద్వారా పొలం సమాచారాన్ని నవీకరించవచ్చు. ఉదాహరణ: "పొలం పేరును రైస్ ఫీల్డ్‌గా మార్చండి" లేదా "పంటను గోధుమగా మార్చండి".`
              : language === "hi"
              ? `नमस्ते! मैं ${farm.name} खेत के लिए आपका व्यक्तिगत सहायक हूं। आप अपने खेत के बारे में प्रश्न पूछ सकते हैं, या आवाज़ या टाइप करके खेत की जानकारी अपडेट कर सकते हैं। उदाहरण: "फ़ार्म का नाम राइस फील्ड में बदलें" या "फसल को गेहूं में बदलें"।`
              : `Hello! I'm your personalized assistant for ${farm.name} farm. You can ask questions about your farm, or update farm information via voice or typing. Example: "Change farm name to Rice Field" or "Update crop to Wheat".`,
          timestamp: new Date(),
        };
        if (messages.length === 0) {
          setMessages([welcomeMessage]);
        } else {
          // Update first message if farm name changed
          setMessages((prev) => [welcomeMessage, ...prev.slice(1)]);
        }
      }
    }
  }, [open, language, farm.name]);

  const handleSend = async (messageText?: string, detectedLang?: "en" | "te" | "hi") => {
    const text = messageText || input.trim();
    if (!text || isLoading) return;

    // Use detected language if provided, otherwise use current language
    const langToUse = detectedLang || language;

    const userMessage: Message = {
      role: "user",
      content: text,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      // Get farm context from store
      const farmContext = getFarmContext(farm.id);

      // Safely serialize onboardingData to remove any functions or non-serializable data
      let serializedOnboardingData = null;
      if (farmContext) {
        try {
          // Use JSON.parse(JSON.stringify()) to ensure only serializable data is included
          serializedOnboardingData = JSON.parse(JSON.stringify(farmContext, (key, value) => {
            // Remove functions and undefined values
            if (typeof value === 'function' || value === undefined) {
              return null;
            }
            // Handle Date objects
            if (value instanceof Date) {
              return value.toISOString();
            }
            return value;
          }));
        } catch (e) {
          console.warn("Failed to serialize onboardingData:", e);
          serializedOnboardingData = null;
        }
      }

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: text,
          language: langToUse,
          farmContext: {
            farmId: farm.id,
            farmName: farm.name,
            crop: farm.crop,
            area: farm.area,
            soilType: farm.soilType,
            plantingDate: farm.plantingDate,
            healthScore: farm.healthScore,
            region: farm.region,
            location: farm.location,
            alerts: alerts.slice(0, 10).map(a => ({
              type: a.type,
              severity: a.severity,
              message: a.message,
              resolved: a.resolved,
            })),
            recentWeather: weatherData.slice(0, 5).map(w => ({
              date: w.date,
              temperature: w.temperature,
              rainfall: w.rainfall,
            })),
            recentNDVI: satelliteData.slice(0, 5).map(s => ({
              date: s.date,
              ndvi: s.ndvi,
            })),
            onboardingData: serializedOnboardingData,
          },
          conversationHistory: messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Failed to get response" }));
        
        if (response.status === 429 || errorData.rateLimitError) {
          const retryAfter = errorData.retryAfter || 20;
          throw new Error(
            language === "te"
              ? `చాలా ఎక్కువ అభ్యర్థనలు. దయచేసి ${retryAfter} సెకన్లు వేచి ఉండి మళ్లీ ప్రయత్నించండి.`
              : `Too many requests. Please wait ${retryAfter} seconds and try again.`
          );
        }
        
        throw new Error(errorData.message || errorData.error || "Failed to get response");
      }

      const data = await response.json();
      const assistantMessage: Message = {
        role: "assistant",
        content: data.message || data.error || "I'm sorry, I couldn't process that request.",
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);

      // Handle update actions if detected
      if (data.updateAction && onFarmUpdate) {
        try {
          const updates: Partial<Farm> = {};
          
          if (data.updateAction.name) updates.name = data.updateAction.name;
          if (data.updateAction.crop) updates.crop = data.updateAction.crop;
          if (data.updateAction.area) updates.area = parseFloat(data.updateAction.area);
          if (data.updateAction.plantingDate) {
            // Normalize date format to YYYY-MM-DD
            let dateStr = data.updateAction.plantingDate;
            // Convert DD/MM/YYYY or DD-MM-YYYY to YYYY-MM-DD
            if (dateStr.includes("/") || dateStr.includes("-")) {
              const parts = dateStr.split(/[\/-]/);
              if (parts.length === 3) {
                if (parts[0].length === 4) {
                  // Already YYYY-MM-DD
                  updates.plantingDate = dateStr;
                } else {
                  // DD/MM/YYYY or DD-MM-YYYY -> YYYY-MM-DD
                  updates.plantingDate = `${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
                }
              } else {
                updates.plantingDate = dateStr;
              }
            } else {
              updates.plantingDate = dateStr;
            }
          }
          if (data.updateAction.soilType) {
            const validSoilTypes = ["Sandy", "Loamy", "Clay", "Unknown"];
            if (validSoilTypes.includes(data.updateAction.soilType)) {
              updates.soilType = data.updateAction.soilType as "Sandy" | "Loamy" | "Clay" | "Unknown";
            }
          }

          if (Object.keys(updates).length > 0) {
            // Update store immediately
            updateFarm(farm.id, updates);
            
            // Try to update via API
            try {
              const updatedFarm = await farmsAPI.updateFarm(farm.id, updates, () => getToken());
              setFarm(updatedFarm); // Update local state
              onFarmUpdate(updatedFarm); // Notify parent
              
              // Show success message
              const fieldNames: Record<string, string> = {
                name: language === "te" ? "పొలం పేరు" : "Farm Name",
                crop: language === "te" ? "పంట" : "Crop",
                area: language === "te" ? "విస్తీర్ణం" : "Area",
                plantingDate: language === "te" ? "నాటడం తేదీ" : "Planting Date",
                soilType: language === "te" ? "నేల రకం" : "Soil Type",
              };
              
              const updatedFields = Object.keys(updates).map(key => fieldNames[key] || key).join(", ");
              const successMsg = language === "te"
                ? `✅ ${updatedFields} విజయవంతంగా నవీకరించబడింది. డాష్‌బోర్డ్‌లో మార్పులను చూడవచ్చు.`
                : `✅ Successfully updated ${updatedFields}. Changes are reflected in the dashboard.`;
              
              const successMessage: Message = {
                role: "assistant",
                content: successMsg,
                timestamp: new Date(),
              };
              setMessages((prev) => [...prev, successMessage]);
              
              toast({
                title: language === "te" ? "నవీకరణ విజయవంతం" : "Update Successful",
                description: language === "te" 
                  ? `${updatedFields} నవీకరించబడింది`
                  : `Updated ${updatedFields}`,
                variant: "default",
              });
            } catch (updateError: any) {
              console.error("API update error:", updateError);
              // Still show success since store was updated
              const fieldNames: Record<string, string> = {
                name: language === "te" ? "పొలం పేరు" : "Farm Name",
                crop: language === "te" ? "పంట" : "Crop",
                area: language === "te" ? "విస్తీర్ణం" : "Area",
                plantingDate: language === "te" ? "నాటడం తేదీ" : "Planting Date",
                soilType: language === "te" ? "నేల రకం" : "Soil Type",
              };
              
              const updatedFields = Object.keys(updates).map(key => fieldNames[key] || key).join(", ");
              const successMsg = language === "te"
                ? `✅ ${updatedFields} నవీకరించబడింది (స్థానికంగా సేవ్ చేయబడింది).`
                : `✅ Updated ${updatedFields} (saved locally).`;
              
              const successMessage: Message = {
                role: "assistant",
                content: successMsg,
                timestamp: new Date(),
              };
              setMessages((prev) => [...prev, successMessage]);
              
              // Update local farm state
              const updatedFarm = { ...farm, ...updates };
              setFarm(updatedFarm);
              onFarmUpdate(updatedFarm);
            }
          }
        } catch (error) {
          console.error("Update handling error:", error);
          const errorMsg = language === "te"
            ? "నవీకరణలో లోపం ఏర్పడింది. దయచేసి మళ్లీ ప్రయత్నించండి."
            : "Error updating farm. Please try again.";
          
          const errorMessage: Message = {
            role: "assistant",
            content: errorMsg,
            timestamp: new Date(),
          };
          setMessages((prev) => [...prev, errorMessage]);
        }
      }
    } catch (error: any) {
      console.error("Chat error:", error);
      toast({
        title: t("common.error"),
        description: error.message || "Failed to get response. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Handle mic button click (voice-to-text mode)
  const toggleListening = () => {
    if (!recognitionRef.current) {
      toast({
        title: "Not Supported",
        description: "Voice recognition is not supported in your browser.",
        variant: "destructive",
      });
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.continuous = false; // One-shot for voice-to-text
        recognitionRef.current.start();
        setIsListening(true);
        inputRef.current?.blur();
      } catch (error) {
        console.error("Error starting recognition:", error);
        setIsListening(false);
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b bg-primary text-primary-foreground rounded-t-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-primary-foreground/10">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-xl">
                  {language === "te" ? `${farm.name} సహాయకుడు` : `${farm.name} Assistant`}
                </DialogTitle>
                <DialogDescription className="text-primary-foreground/80">
                  {language === "te" 
                    ? "మీ పొలం గురించి ప్రశ్నలు అడగండి"
                    : "Ask questions about your farm"}
                </DialogDescription>
              </div>
            </div>
          </div>
        </DialogHeader>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 min-h-[400px] max-h-[500px]">
          {messages.map((message, index) => (
            <div
              key={index}
              className={cn(
                "flex gap-3",
                message.role === "user" ? "justify-end" : "justify-start"
              )}
            >
              {message.role === "assistant" && (
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <Bot className="h-4 w-4 text-primary" />
                </div>
              )}
              <div
                className={cn(
                  "rounded-lg px-4 py-2 max-w-[80%] text-sm",
                  message.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted"
                )}
              >
                <p className="whitespace-pre-wrap">{message.content}</p>
              </div>
              {message.role === "user" && (
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="h-4 w-4 text-primary" />
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="flex gap-3 justify-start">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                <Bot className="h-4 w-4 text-primary animate-pulse" />
              </div>
              <div className="bg-muted rounded-lg px-4 py-2">
                <div className="flex gap-1">
                  <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" />
                  <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce delay-75" />
                  <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce delay-150" />
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="px-6 py-4 border-t space-y-3">
          {/* Input and Send */}
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                // Detect language from typed text
                if (e.target.value.trim().length > 3) {
                  const detected = detectLanguage(e.target.value);
                  if (detected !== language) {
                    setLanguage(detected);
                    localStorage.setItem("language", detected);
                    if (recognitionRef.current) {
                      recognitionRef.current.lang = getSpeechRecognitionLang(detected);
                    }
                  }
                }
              }}
              onKeyPress={handleKeyPress}
              placeholder={
                language === "te"
                  ? "ప్రశ్న టైప్ చేయండి లేదా మైక్ బటన్ నొక్కండి..."
                  : language === "hi"
                  ? "प्रश्न टाइप करें या माइक बटन दबाएं..."
                  : "Type your question or press the mic button..."
              }
              disabled={isLoading || isListening}
              className="flex-1 h-9"
            />
            <Button
              type="button"
              variant={isListening ? "destructive" : "outline"}
              size="icon"
              onClick={toggleListening}
              disabled={isLoading}
              className="h-9 w-9"
              title={
                isListening
                  ? (language === "te" ? "రికార్డింగ్ ఆపండి" : language === "hi" ? "रिकॉर्डिंग रोकें" : "Stop recording")
                  : (language === "te" ? "వాయిస్ రికార్డింగ్ ప్రారంభించండి" : language === "hi" ? "वॉइस रिकॉर्डिंग शुरू करें" : "Start voice recording")
              }
            >
              {isListening ? (
                <MicOff className="h-4 w-4" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
            </Button>
            <Button
              type="button"
              onClick={() => handleSend()}
              disabled={!input.trim() || isLoading || isListening}
              size="icon"
              className="h-9 w-9"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>

          {/* Language Buttons */}
          <div className="flex gap-2">
            <Button
              type="button"
              variant={language === "te" ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setLanguage("te");
                localStorage.setItem("language", "te");
                if (recognitionRef.current) {
                  recognitionRef.current.lang = getSpeechRecognitionLang("te");
                }
              }}
              className="h-7 text-xs"
            >
              తెలుగు
            </Button>
            <Button
              type="button"
              variant={language === "hi" ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setLanguage("hi");
                localStorage.setItem("language", "hi");
                if (recognitionRef.current) {
                  recognitionRef.current.lang = getSpeechRecognitionLang("hi");
                }
              }}
              className="h-7 text-xs"
            >
              हिंदी
            </Button>
            <Button
              type="button"
              variant={language === "en" ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setLanguage("en");
                localStorage.setItem("language", "en");
                if (recognitionRef.current) {
                  recognitionRef.current.lang = getSpeechRecognitionLang("en");
                }
              }}
              className="h-7 text-xs"
            >
              English
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
