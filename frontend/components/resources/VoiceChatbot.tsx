"use client";

import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Mic, MicOff, Send, Volume2, VolumeX, Bot, User } from "lucide-react";
import { useTranslation } from "@/lib/hooks/use-translation";
import { useToast } from "@/components/ui/use-toast";
import { detectLanguage, getSpeechRecognitionLang, getSpeechSynthesisLang } from "@/lib/utils/language-detection";
// Using regular div with overflow instead of ScrollArea for simplicity

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export function VoiceChatbot() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [language, setLanguage] = useState<"en" | "te" | "hi">("en");
  const recognitionRef = useRef<any>(null);
  const synthesisRef = useRef<SpeechSynthesis | null>(null);
  const { t } = useTranslation();
  const { toast } = useToast();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Initialize speech recognition and synthesis
  useEffect(() => {
    if (typeof window !== "undefined") {
      // Check for speech recognition support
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
              description: "Speech recognition failed. Please try typing instead.",
              variant: "destructive",
            });
          }
        };

        recognitionRef.current.onend = () => {
          setIsListening(false);
        };
      }

      // Initialize speech synthesis
      synthesisRef.current = window.speechSynthesis;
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

    // Welcome message
    const welcomeMessage: Message = {
      role: "assistant",
      content:
        defaultLang === "te"
          ? "నమస్కారం! నేను IntelliFarm సహాయకుడిని. మీరు ఫారమ్, పంటలు, మార్కెట్ సమాచారం లేదా వ్యవసాయం గురించి ఏవైనా ప్రశ్నలు అడగవచ్చు. మీరు వాయిస్ లేదా టైప్ ద్వారా ప్రశ్నలు అడగవచ్చు."
          : defaultLang === "hi"
          ? "नमस्ते! मैं IntelliFarm सहायक हूं। आप फॉर्म, फसलों, बाज़ार की जानकारी या कृषि के बारे में कोई भी प्रश्न पूछ सकते हैं। आप आवाज़ या टाइप करके प्रश्न पूछ सकते हैं।"
          : "Hello! I'm the IntelliFarm assistant. You can ask me anything about the form, crops, market information, or agriculture. You can ask questions via voice or typing.",
      timestamp: new Date(),
    };
    setMessages([welcomeMessage]);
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
        throw new Error("Failed to get response");
      }

      const data = await response.json();
      const assistantMessage: Message = {
        role: "assistant",
        content: data.message,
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

  const speakText = async (text: string, lang: "en" | "te" | "hi" = language, onComplete?: () => void) => {
    // Use OpenAI TTS API for all languages (supports Telugu, Hindi, English)
    try {
      setIsSpeaking(true);
      
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text,
          language: lang,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to generate speech");
      }

      const data = await response.json();
      
      // Create audio from base64
      const audio = new Audio(`data:audio/mp3;base64,${data.audioContent}`);
      
      audio.onended = () => {
        setIsSpeaking(false);
        if (onComplete) onComplete();
      };
      
      audio.onerror = (error) => {
        console.error("Audio playback error:", error);
        setIsSpeaking(false);
        toast({
          title: lang === "te" ? "వాయిస్ లోపం" : lang === "hi" ? "वॉइस त्रुटि" : "Voice Error",
          description: lang === "te" 
            ? "ఆడియో ప్లేబ్యాక్ సమస్య. వచనం ఇప్పటికీ చూపబడుతోంది."
            : lang === "hi"
            ? "ऑडियो प्लेबैक समस्या। पाठ अभी भी दिखाया जा रहा है।"
            : "Audio playback error. Text is still displayed.",
          variant: "default",
          duration: 3000,
        });
        if (onComplete) onComplete();
      };

      await audio.play();
      console.log("Playing speech via OpenAI TTS for language:", lang);
      
    } catch (error: any) {
      console.error("TTS API error:", error);
      setIsSpeaking(false);
      
      // Fallback to browser TTS if API fails (for English only)
      if (lang === "en" && synthesisRef.current) {
        synthesisRef.current.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = getSpeechSynthesisLang(lang);
        utterance.rate = 0.9;
        utterance.pitch = 1;
        utterance.volume = 1;
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => {
          setIsSpeaking(false);
          if (onComplete) onComplete();
        };
        utterance.onerror = () => {
          setIsSpeaking(false);
          if (onComplete) onComplete();
        };
        synthesisRef.current.speak(utterance);
      } else {
        // For Telugu/Hindi, just complete without speech if API fails
        if (onComplete) {
          setTimeout(() => onComplete(), 500);
        }
      }
    }
  };

  // Handle mic button click (voice-to-text mode)
  const toggleListening = () => {
    if (!recognitionRef.current) {
      toast({
        title: "Not Supported",
        description: "Voice recognition is not supported in your browser. Please use typing instead.",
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


  const toggleSpeaking = () => {
    if (isSpeaking) {
      // Stop any ongoing speech
      if (synthesisRef.current) {
        synthesisRef.current.cancel();
      }
      // Also stop any audio playback
      const audioElements = document.querySelectorAll("audio");
      audioElements.forEach(audio => {
        audio.pause();
        audio.currentTime = 0;
      });
      setIsSpeaking(false);
    } else if (messages.length > 0) {
      const lastAssistantMessage = [...messages]
        .reverse()
        .find((m) => m.role === "assistant");
      if (lastAssistantMessage) {
        speakText(lastAssistantMessage.content, language);
      }
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bot className="h-5 w-5" />
          {language === "te"
            ? "వాయిస్ సహాయకుడు"
            : language === "hi"
            ? "वॉइस सहायक"
            : "Voice Assistant"}
          {language && (
            <span className="text-xs opacity-75 ml-2" title={`Language: ${language === "te" ? "Telugu" : language === "hi" ? "Hindi" : "English"}`}>
              ({language === "te" ? "తె" : language === "hi" ? "हि" : "EN"})
            </span>
          )}
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          {language === "te"
            ? "వాయిస్ లేదా టైప్ ద్వారా ప్రశ్నలు అడగండి"
            : language === "hi"
            ? "आवाज़ या टाइप करके प्रश्न पूछें"
            : "Ask questions via voice or typing"}
        </p>
      </CardHeader>
      <CardContent>
        <div className="h-[500px] w-full pr-4 mb-4 overflow-y-auto">
          <div className="space-y-4">
            {messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex gap-3 ${
                    message.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {message.role === "assistant" && (
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <Bot className="h-4 w-4 text-primary" />
                    </div>
                  )}
                  <div
                    className={`rounded-lg px-4 py-2 max-w-[80%] ${
                      message.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted"
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    <p className="text-xs opacity-70 mt-1">
                      {message.timestamp.toLocaleTimeString()}
                    </p>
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
        </div>

        <div className="flex gap-2">
          <Input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={
              language === "te"
                ? "మీ ప్రశ్నను టైప్ చేయండి లేదా మైక్ బటన్ నొక్కండి..."
                : language === "hi"
                ? "अपना प्रश्न टाइप करें या माइक बटन दबाएं..."
                : "Type your question or press the mic button..."
            }
            disabled={isLoading || isListening}
            className="flex-1"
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
          />
          <Button
            type="button"
            variant={isListening ? "destructive" : "outline"}
            size="icon"
            onClick={toggleListening}
            disabled={isLoading}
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
            variant={isSpeaking ? "default" : "outline"}
            size="icon"
            onClick={toggleSpeaking}
            disabled={isLoading || messages.filter((m) => m.role === "assistant").length === 0}
            title={
              language === "te"
                ? "వినడం/ఆపడం"
                : language === "hi"
                ? "सुनना/रोकना"
                : "Speak/Stop"
            }
          >
            {isSpeaking ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </Button>
          <Button
            type="button"
            onClick={() => handleSend()}
            disabled={!input.trim() || isLoading || isListening}
            size="icon"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>

        <div className="mt-4 flex gap-2">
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
          >
            English
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
