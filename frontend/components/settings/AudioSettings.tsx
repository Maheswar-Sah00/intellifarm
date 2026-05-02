"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useState } from "react";

export function AudioSettings() {
  const [ttsEnabled, setTtsEnabled] = useState(true);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Audio</CardTitle>
      </CardHeader>
      <CardContent>
        <Label className="flex items-center justify-between">
          <span>Text-to-Speech (TTS)</span>
          <input
            type="checkbox"
            checked={ttsEnabled}
            onChange={(e) => setTtsEnabled(e.target.checked)}
            className="h-4 w-4"
          />
        </Label>
      </CardContent>
    </Card>
  );
}

