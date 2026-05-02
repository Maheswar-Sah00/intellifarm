"use client";

import { useState, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { MLResultCard } from "./MLResultCard";
import { photosAPI } from "@/lib/api/client";
import { useToast } from "@/components/ui/use-toast";
import { Camera } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Activity, MLResult } from "@/types";

interface CameraModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
}

export function CameraModal({ open, onOpenChange, farmId }: CameraModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<MLResult | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { addMLResult, addActivity } = useStore();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    try {
      const mlResult = await photosAPI.uploadPhoto(farmId, file);
      setResult(mlResult);
      
      // Store ML result in the store
      addMLResult(mlResult);
      
      // Create an activity entry for the photo upload
      const activity: Activity = {
        id: `activity_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        farmId,
        type: 'inspection',
        notes: `Photo uploaded: ${mlResult.label} detected (${mlResult.confidence}% confidence)`,
        photoUrl: mlResult.imageUrl,
        date: new Date().toISOString().split('T')[0],
        timestamp: new Date().toISOString(),
      };
      addActivity(activity);
      
      toast({
        title: "Photo analyzed",
        description: `Detected: ${mlResult.label} (${mlResult.confidence}% confidence)`,
      });
    } catch (error) {
      toast({
        title: "Upload failed",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setResult(null);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Upload Photo</DialogTitle>
          <DialogDescription>
            Take a close photo of a single affected leaf on plain background
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {!result ? (
            <>
              <div className="flex items-center justify-center border-2 border-dashed rounded-lg p-8">
                <div className="text-center">
                  <Camera className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <Button
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Choose File
                  </Button>
                  {file && (
                    <p className="mt-2 text-sm text-muted-foreground">{file.name}</p>
                  )}
                </div>
              </div>
              {file && (
                <Button
                  onClick={handleUpload}
                  disabled={uploading}
                  className="w-full"
                >
                  {uploading ? "Analyzing..." : "Upload & Analyze"}
                </Button>
              )}
            </>
          ) : (
            <MLResultCard result={result} onClose={handleClose} />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

