import { NextRequest, NextResponse } from "next/server";

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

export async function POST(request: NextRequest) {
  try {
    if (!OPENAI_API_KEY) {
      return NextResponse.json(
        { error: "OpenAI API key not configured" },
        { status: 500 }
      );
    }

    const { text, language = "en" } = await request.json();

    if (!text) {
      return NextResponse.json(
        { error: "Text is required" },
        { status: 400 }
      );
    }

    // Map language codes to OpenAI TTS voice options
    // OpenAI TTS supports: alloy, echo, fable, onyx, nova, shimmer
    // For Telugu/Hindi, we'll use a neutral voice like "alloy" or "nova"
    const voiceMap: Record<string, string> = {
      te: "alloy", // Telugu - neutral voice
      hi: "alloy", // Hindi - neutral voice
      en: "alloy", // English
    };

    const voice = voiceMap[language] || "alloy";

    // Call OpenAI TTS API
    const response = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "tts-1", // Use tts-1 for faster response, or tts-1-hd for better quality
        input: text,
        voice: voice,
        // OpenAI TTS automatically detects language from text
        // It supports Telugu (te-IN) natively
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error("OpenAI TTS API error:", errorData);
      return NextResponse.json(
        { error: "Failed to generate speech", details: errorData },
        { status: response.status }
      );
    }

    // OpenAI returns audio as binary (MP3 format)
    const audioBuffer = await response.arrayBuffer();
    const audioBase64 = Buffer.from(audioBuffer).toString("base64");
    
    return NextResponse.json({
      audioContent: audioBase64,
      format: "mp3",
    });
  } catch (error: any) {
    console.error("TTS API error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}
