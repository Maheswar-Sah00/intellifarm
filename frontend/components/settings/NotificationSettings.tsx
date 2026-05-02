"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useState } from "react";

export function NotificationSettings() {
  const [push, setPush] = useState(true);
  const [sms, setSms] = useState(true);
  const [whatsapp, setWhatsapp] = useState(false);
  const [email, setEmail] = useState(false);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Notifications</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Label className="flex items-center justify-between">
          <span>Push Notifications</span>
          <input
            type="checkbox"
            checked={push}
            onChange={(e) => setPush(e.target.checked)}
            className="h-4 w-4"
          />
        </Label>
        <Label className="flex items-center justify-between">
          <span>SMS</span>
          <input
            type="checkbox"
            checked={sms}
            onChange={(e) => setSms(e.target.checked)}
            className="h-4 w-4"
          />
        </Label>
        <Label className="flex items-center justify-between">
          <span>WhatsApp</span>
          <input
            type="checkbox"
            checked={whatsapp}
            onChange={(e) => setWhatsapp(e.target.checked)}
            className="h-4 w-4"
          />
        </Label>
        <Label className="flex items-center justify-between">
          <span>Email</span>
          <input
            type="checkbox"
            checked={email}
            onChange={(e) => setEmail(e.target.checked)}
            className="h-4 w-4"
          />
        </Label>
      </CardContent>
    </Card>
  );
}

