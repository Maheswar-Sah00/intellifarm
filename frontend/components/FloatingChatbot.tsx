"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Mic, MicOff, Send, X, Bot, User, Minimize2, Maximize2 } from "lucide-react";
import { useTranslation } from "@/lib/hooks/use-translation";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import { detectLanguage, getSpeechRecognitionLang } from "@/lib/utils/language-detection";

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export function FloatingChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [language, setLanguage] = useState<"en" | "te" | "hi">("en");
  const recognitionRef = useRef<any>(null);
  const { t } = useTranslation();
  const { toast } = useToast();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: text,
          language: langToUse,
          conversationHistory: messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Failed to get response" }));
        
        // Handle rate limit errors
        if (response.status === 429 || errorData.rateLimitError) {
          const retryAfter = errorData.retryAfter || 20;
          throw new Error(
            langToUse === "te"
              ? `చాలా ఎక్కువ అభ్యర్థనలు. దయచేసి ${retryAfter} సెకన్లు వేచి ఉండి మళ్లీ ప్రయత్నించండి.`
              : langToUse === "hi"
              ? `बहुत अधिक अनुरोध। कृपया ${retryAfter} सेकंड प्रतीक्षा करें और पुनः प्रयास करें।`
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
    } catch (error: any) {
      console.error("Chat error:", error);
      toast({
        title: t("common.error"),
        description: "Failed to get response. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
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
      } catch (error) {
        console.error("Error starting recognition:", error);
        setIsListening(false);
      }
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Initialize welcome message when opened
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const welcomeMessage: Message = {
        role: "assistant",
        content:
          language === "te"
            ? "నమస్కారం! నేను IntelliFarm సహాయకుడిని. నాకు మార్కెట్ ధరలు, పంట పరిస్థితులు, నేల సమాచారం, వాతావరణం, Google Earth Engine ఉపగ్రహ డేటా, మరియు అన్ని వ్యవసాయ డేటాసెట్‌లకు ప్రాప్యత ఉంది. మీరు వాయిస్ లేదా టైప్ ద్వారా నన్ను అడగవచ్చు."
            : language === "hi"
            ? "नमस्ते! मैं IntelliFarm सहायक हूं। मेरे पास बाजार कीमतें, फसल की स्थिति, मिट्टी की जानकारी, मौसम, Google Earth Engine उपग्रह डेटा, और सभी कृषि डेटासेट तक पहुंच है। आप आवाज़ या टाइप करके पूछ सकते हैं।"
            : "Hello! I'm the IntelliFarm assistant. I have access to market prices, crop conditions, soil information, weather, Google Earth Engine satellite data, and all agricultural datasets. You can ask me via voice or typing.",
        timestamp: new Date(),
      };
      setMessages([welcomeMessage]);
    }
  }, [isOpen, language]);

  // Always show the button, even when chat is open (for easy access)
  return (
    <>
      {/* Floating Chat Button - Always visible */}
      <div className="fixed bottom-6 right-6 z-[100]">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="h-14 w-14 rounded-full shadow-lg hover:scale-110 transition-transform bg-primary hover:bg-primary/90 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          style={{ color: 'white' }}
          aria-label={isOpen ? "Close help assistant" : "Open help assistant"}
        >
          {isOpen ? (
            <X className="h-7 w-7" strokeWidth={3} style={{ color: 'white', stroke: 'white' }} />
          ) : (
            <Bot className="h-7 w-7" strokeWidth={3} style={{ color: 'white', stroke: 'white' }} />
          )}
        </button>
      </div>

      {/* Chat Window - Only visible when open */}
      {isOpen && (
        <div
          className={cn(
            "fixed bottom-24 right-6 z-[99] flex flex-col",
            isMinimized ? "w-80" : "w-96 h-[600px]",
            "bg-background border rounded-lg shadow-2xl"
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b bg-primary text-primary-foreground rounded-t-lg">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5" />
              <span className="font-semibold">
                {language === "te"
                  ? "సహాయం"
                  : language === "hi"
                  ? "मदद"
                  : "Help"}
              </span>
              {language && (
                <span className="text-xs opacity-75 ml-2" title={`Language: ${language === "te" ? "Telugu" : language === "hi" ? "Hindi" : "English"}`}>
                  {language === "te" ? "తె" : language === "hi" ? "हि" : "EN"}
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-primary-foreground hover:bg-primary-foreground/20"
                onClick={() => setIsMinimized(!isMinimized)}
              >
                {isMinimized ? (
                  <Maximize2 className="h-4 w-4" />
                ) : (
                  <Minimize2 className="h-4 w-4" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-primary-foreground hover:bg-primary-foreground/20"
                onClick={() => {
                  setIsOpen(false);
                  if (recognitionRef.current) {
                    recognitionRef.current.stop();
                    setIsListening(false);
                  }
                }}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {!isMinimized && (
            <>
              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((message, index) => (
                    <div
                      key={index}
                      className={cn(
                        "flex gap-2",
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
                          "rounded-lg px-3 py-2 max-w-[80%] text-sm",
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
                  <div className="flex gap-2 justify-start">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <Bot className="h-4 w-4 text-primary animate-pulse" />
                    </div>
                    <div className="bg-muted rounded-lg px-3 py-2">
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
              <div className="p-4 border-t space-y-3">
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
        </>
      )}
        </div>
      )}
    </>
  );
}
