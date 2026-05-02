"use client";

import { Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";

interface TTSButtonProps {
  text: string;
  language?: string;
}

export function TTSButton({ text, language }: TTSButtonProps) {
  const storeLanguage = useStore((state) => state.language);
  const lang = language || storeLanguage;

  const handlePlay = () => {
    if ("speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang === "hi" ? "hi-IN" : lang === "te" ? "te-IN" : "en-US";
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handlePlay}
      aria-label="Play audio"
      className="h-6 w-6"
    >
      <Volume2 className="h-4 w-4" />
    </Button>
  );
}

