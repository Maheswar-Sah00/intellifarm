"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertCircle, RefreshCw } from "lucide-react";

interface UploadFailedProps {
  onRetry: () => void;
  error?: string;
}

export function UploadFailed({ onRetry, error }: UploadFailedProps) {
  return (
    <Card className="border-red-500">
      <CardContent className="p-6">
        <div className="flex items-start gap-4">
          <AlertCircle className="h-6 w-6 text-red-500" />
          <div className="flex-1">
            <h3 className="font-semibold mb-2">Upload Failed</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {error || "Failed to upload photo. Please check your connection and try again."}
            </p>
            <Button variant="outline" onClick={onRetry}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Retry
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

