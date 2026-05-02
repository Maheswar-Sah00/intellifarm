"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { useToast } from "@/components/ui/use-toast";

export function Integrations() {
  const [connected, setConnected] = useState(false);
  const { toast } = useToast();

  const handleConnect = () => {
    setTimeout(() => {
      setConnected(true);
      toast({
        title: "Sensor connected",
        description: "Your sensor has been successfully connected.",
      });
    }, 1000);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Integrations</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-semibold">Soil Sensor</h4>
              <p className="text-sm text-muted-foreground">
                Connect your soil moisture sensor
              </p>
            </div>
            {connected ? (
              <Badge className="bg-green-500">Connected</Badge>
            ) : (
              <Button onClick={handleConnect}>Connect</Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

