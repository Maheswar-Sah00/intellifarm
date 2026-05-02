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
import { Send, Bot, User, Sparkles } from "lucide-react";
import { useTranslation } from "@/lib/hooks/use-translation";
import { cn } from "@/lib/utils";

interface HelpModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId?: string;
}

interface Message {
  id: string;
  text: string;
  sender: "user" | "assistant";
  timestamp: Date;
}

export function HelpModal({ open, onOpenChange, farmId }: HelpModalProps) {
  const { t } = useTranslation();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      text: "Hello! I'm your IntelliFarm assistant. I can help you with questions about the farm form, app features, alerts, and more. What would you like to know?",
      sender: "assistant",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (open && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  // Knowledge base for form-related questions
  const formKnowledge = {
    fields: {
      keywords: ["farm name", "name field", "what is farm name", "farm name required"],
      response: "The Farm Name field is required and should be a descriptive name for your farm (e.g., 'North Field' or 'Tomato Farm 1'). It helps you identify and organize multiple farms.",
    },
    crop: {
      keywords: ["crop", "crop type", "what crops", "crop selection", "crop dropdown"],
      response: "The Crop field is required. You can select from: Tomato, Rice, Wheat, Cotton, or Corn. This helps the system provide crop-specific insights and recommendations.",
    },
    plantingDate: {
      keywords: ["planting date", "date", "when planted", "planting", "date field"],
      response: "The Planting Date is required and must be a date in the past. It helps track crop growth stages and provides accurate health assessments based on crop age.",
    },
    location: {
      keywords: ["location", "map", "select location", "farm location", "coordinates", "boundaries", "marker", "rectangle"],
      response: "The Location field is required. Use the map tools to select your farm:\n• Click the marker icon to place a point location\n• Use the rectangle tool to draw farm boundaries\n• The map will show your selected coordinates",
    },
    area: {
      keywords: ["area", "hectares", "size", "farm size", "area field"],
      response: "The Area field is required and should be entered in hectares (e.g., 2.5 for 2.5 hectares). It must be a positive number greater than 0.",
    },
    soilType: {
      keywords: ["soil", "soil type", "soil selection", "sandy", "loamy", "clay"],
      response: "The Soil Type field is optional. You can select from: Sandy, Loamy, Clay, or Unknown. This helps with irrigation and nutrient recommendations.",
    },
    validation: {
      keywords: ["error", "validation", "required", "what's required", "mandatory", "required fields"],
      response: "Required fields in the farm form:\n• Farm Name\n• Crop Type\n• Planting Date\n• Area (in hectares)\n• Location (on map)\n\nOptional fields:\n• Soil Type (defaults to Unknown)\n\nAll required fields must be filled correctly before you can save the farm.",
    },
    submit: {
      keywords: ["submit", "save", "how to save", "save farm", "submit form"],
      response: "To save your farm:\n1. Fill in all required fields (Farm Name, Crop, Planting Date, Area, Location)\n2. Optionally select Soil Type\n3. Click 'Save & Analyze' button\n4. The system will analyze satellite data (takes ~30 seconds)\n5. Your farm will be added and ready for monitoring",
    },
    general: {
      keywords: ["form", "add farm", "farm form", "how to add", "create farm"],
      response: "To add a new farm:\n1. Go to 'My Farms' page\n2. Click 'Add Farm' button\n3. Fill in the form:\n   - Select location on the map (required)\n   - Enter farm name (required)\n   - Select crop type (required)\n   - Enter planting date (required)\n   - Enter area in hectares (required)\n   - Select soil type (optional)\n4. Click 'Save & Analyze'\n\nThe system will analyze your farm using satellite data and provide health insights.",
    },
  };

  // Knowledge base for general app questions
  const appKnowledge = {
    healthScore: {
      keywords: ["health score", "health", "score", "what is health score", "health rating"],
      response: "Health Score (0-100) is a comprehensive metric that combines:\n• Satellite imagery data (NDVI)\n• Weather patterns\n• Crop conditions\n• Historical data\n\nScore ranges:\n• 70-100: Green (Excellent)\n• 40-69: Yellow (Moderate)\n• 0-39: Red (Needs Attention)\n\nHigher scores indicate better farm health and crop conditions.",
    },
    alerts: {
      keywords: ["alert", "alerts", "notification", "warning", "how to respond", "manage alerts"],
      response: "Alerts notify you about:\n• Water stress\n• Nutrient deficiencies\n• Pest outbreaks\n• Weather risks\n• Disease detection\n\nTo manage alerts:\n1. Click on any alert to see details\n2. View recommended actions\n3. Schedule actions (irrigation, inspection, etc.)\n4. Mark as resolved when addressed\n5. Filter by severity (Critical, Warning, Info)",
    },
    photoAnalysis: {
      keywords: ["photo", "upload photo", "camera", "disease", "pest", "image analysis", "ml"],
      response: "Photo Analysis helps detect:\n• Crop diseases\n• Pest infestations\n• Nutrient deficiencies\n• Growth issues\n\nHow to use:\n1. Click 'Upload Photo' on your farm dashboard\n2. Take or select a photo of your crops\n3. The AI analyzes the image instantly\n4. Get results with confidence scores\n5. Receive actionable recommendations",
    },
    dashboard: {
      keywords: ["dashboard", "farm dashboard", "overview", "stats", "quick stats"],
      response: "The Farm Dashboard shows:\n• Health Score and status\n• Top Alerts with recommended actions\n• Quick Stats (soil type, NDVI, last photo)\n• Recent Activity log\n• Map view of your farm\n• Quick actions (Upload Photo, Log Activity)",
    },
    activity: {
      keywords: ["activity", "log activity", "activity log", "record activity"],
      response: "Log Activity lets you record:\n• Irrigation events\n• Fertilizer applications\n• Pest control actions\n• Inspections\n• Other farm activities\n\nThis helps track your farm management and improves recommendations.",
    },
  };

  const getResponse = (question: string): string => {
    const lowerQuestion = question.toLowerCase();

    // Check form-related questions
    for (const [key, data] of Object.entries(formKnowledge)) {
      if (data.keywords.some((keyword) => lowerQuestion.includes(keyword))) {
        return data.response;
      }
    }

    // Check app-related questions
    for (const [key, data] of Object.entries(appKnowledge)) {
      if (data.keywords.some((keyword) => lowerQuestion.includes(keyword))) {
        return data.response;
      }
    }

    // Default responses for common queries
    if (lowerQuestion.includes("hello") || lowerQuestion.includes("hi") || lowerQuestion.includes("hey")) {
      return "Hello! How can I help you today? I can answer questions about:\n• The farm form and how to fill it\n• App features and navigation\n• Health scores and alerts\n• Photo analysis\n• And much more!\n\nWhat would you like to know?";
    }

    if (lowerQuestion.includes("help") || lowerQuestion.includes("what can you")) {
      return "I can help you with:\n\nAbout the Farm Form:\n• Required fields and validation\n• How to select location on map\n• Crop types and soil selection\n• How to save and submit\n\nAbout the App:\n• Understanding health scores\n• Managing alerts\n• Uploading photos for analysis\n• Logging activities\n• Dashboard features\n\nJust ask me anything!";
    }

    if (lowerQuestion.includes("thank") || lowerQuestion.includes("thanks")) {
      return "You're welcome! Feel free to ask if you need any more help. Happy farming! 🌾";
    }

    // Generic helpful response
    return `I understand you're asking about "${question}". Let me help you with that!\n\nCould you be more specific? For example:\n• "How do I fill the farm form?"\n• "What is a health score?"\n• "How do I upload photos?"\n• "What are the required fields?"\n\nOr ask me anything else about IntelliFarm!`;
  };

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: input.trim(),
      sender: "user",
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsTyping(true);

    // Simulate typing delay
    await new Promise((resolve) => setTimeout(resolve, 500));

    const response = getResponse(input.trim());
    const assistantMessage: Message = {
      id: (Date.now() + 1).toString(),
      text: response,
      sender: "assistant",
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, assistantMessage]);
    setIsTyping(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const quickQuestions = [
    "What are the required fields?",
    "How do I select location?",
    "What is a health score?",
    "How do I upload photos?",
  ];

  const handleQuickQuestion = async (question: string) => {
    const userMessage: Message = {
      id: Date.now().toString(),
      text: question,
      sender: "user",
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsTyping(true);

    // Simulate typing delay
    await new Promise((resolve) => setTimeout(resolve, 500));

    const response = getResponse(question);
    const assistantMessage: Message = {
      id: (Date.now() + 1).toString(),
      text: response,
      sender: "assistant",
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, assistantMessage]);
    setIsTyping(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-primary/10">
              <Sparkles className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-xl">{t("dashboard.help")}</DialogTitle>
              <DialogDescription>
                Ask me anything about the form or app features
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 min-h-[400px] max-h-[500px]">
          {messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                "flex gap-3",
                message.sender === "user" ? "justify-end" : "justify-start"
              )}
            >
              {message.sender === "assistant" && (
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <Bot className="h-4 w-4 text-primary" />
                </div>
              )}
              <div
                className={cn(
                  "rounded-lg px-4 py-2 max-w-[80%]",
                  message.sender === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted"
                )}
              >
                <p className="text-sm whitespace-pre-line">{message.text}</p>
              </div>
              {message.sender === "user" && (
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}

          {isTyping && (
            <div className="flex gap-3 justify-start">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                <Bot className="h-4 w-4 text-primary" />
              </div>
              <div className="bg-muted rounded-lg px-4 py-2">
                <div className="flex gap-1">
                  <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Questions */}
        {messages.length <= 1 && (
          <div className="px-6 py-2 border-t">
            <p className="text-xs text-muted-foreground mb-2">Quick questions:</p>
            <div className="flex flex-wrap gap-2">
              {quickQuestions.map((q, idx) => (
                <Button
                  key={idx}
                  variant="outline"
                  size="sm"
                  className="text-xs h-7"
                  onClick={() => handleQuickQuestion(q)}
                >
                  {q}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Input Area */}
        <div className="px-6 py-4 border-t">
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask me anything about the form or app..."
              disabled={isTyping}
              className="flex-1"
            />
            <Button
              onClick={handleSend}
              disabled={!input.trim() || isTyping}
              size="default"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

