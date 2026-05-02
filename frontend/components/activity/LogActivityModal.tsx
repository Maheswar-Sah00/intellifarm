"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/ui/use-toast";
import { useTranslation } from "@/lib/hooks/use-translation";
import { activitiesAPI } from "@/lib/api/client";
import { useAuth } from "@clerk/nextjs";

interface LogActivityModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
}

export function LogActivityModal({
  open,
  onOpenChange,
  farmId,
}: LogActivityModalProps) {
  const [type, setType] = useState("irrigation");
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [time, setTime] = useState(new Date().toTimeString().slice(0, 5));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const addActivity = useStore((state) => state.addActivity);
  const { toast } = useToast();
  const { t } = useTranslation();
  const { getToken } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      const activityData = {
        id: Date.now().toString(),
        farmId,
        type: type as any,
        amount: amount ? parseFloat(amount) : undefined,
        unit: type === "irrigation" ? "liters" : type === "fertilizer" ? "kg" : undefined,
        notes: notes || undefined,
        date,
        timestamp: new Date(`${date}T${time}`).toISOString(),
      };

      // Save to store immediately (for offline support)
      addActivity(activityData);
      
      // Also try to save to API (if available)
      try {
        await activitiesAPI.createActivity({
          farmId,
          type: type as any,
          amount: amount ? parseFloat(amount) : undefined,
          unit: type === "irrigation" ? "liters" : type === "fertilizer" ? "kg" : undefined,
          notes: notes || undefined,
          photoUrl: undefined,
          date,
        }, () => getToken());
      } catch (apiError) {
        // API save failed, but store save succeeded - that's okay
        console.warn('Failed to save activity to API, but saved to store:', apiError);
      }
      
      toast({
        title: "Activity logged",
        description: "Your activity has been recorded.",
      });
      
      // Reset form
      setType("irrigation");
      setAmount("");
      setNotes("");
      setDate(new Date().toISOString().split("T")[0]);
      setTime(new Date().toTimeString().slice(0, 5));
      
      onOpenChange(false);
    } catch (error) {
      toast({
        title: t("common.error"),
        description: "Failed to log activity. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("farms.logActivity")}</DialogTitle>
          <DialogDescription>
            Record irrigation, fertilizer, pesticide, or other activities
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="type">Activity Type</Label>
            <Select value={type} onValueChange={setType} disabled={isSubmitting}>
              <SelectTrigger id="type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="irrigation">Irrigation</SelectItem>
                <SelectItem value="fertilizer">Fertilizer</SelectItem>
                <SelectItem value="pesticide">Pesticide</SelectItem>
                <SelectItem value="inspection">Inspection</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {(type === "irrigation" || type === "fertilizer") && (
            <div className="space-y-2">
              <Label htmlFor="amount">Amount</Label>
              <Input
                id="amount"
                type="number"
                step="0.1"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={type === "irrigation" ? "Liters" : "Kilograms"}
                disabled={isSubmitting}
              />
            </div>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                max={new Date().toISOString().split("T")[0]}
                disabled={isSubmitting}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="time">Time</Label>
              <Input
                id="time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                required
                disabled={isSubmitting}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Notes ({t("common.optional")})</Label>
            <Input
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Additional details..."
              disabled={isSubmitting}
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" className="flex-1" disabled={isSubmitting}>
              {isSubmitting ? t("common.loading") : t("farms.logActivity")}
            </Button>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              {t("common.cancel")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
