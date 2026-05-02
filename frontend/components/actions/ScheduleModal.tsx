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

interface ScheduleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
  alertId: string;
  type: string;
}

export function ScheduleModal({
  open,
  onOpenChange,
  farmId,
  alertId,
  type,
}: ScheduleModalProps) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [method, setMethod] = useState("drip");
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [smsEnabled, setSmsEnabled] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const addScheduledAction = useStore((state) => state.addScheduledAction);
  const { toast } = useToast();
  const { t } = useTranslation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!date || !time) {
      toast({
        title: t("common.error"),
        description: "Please select both date and time",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      addScheduledAction({
        id: Date.now().toString(),
        farmId,
        type: type === "water_stress" ? "irrigation" : "inspection",
        method: type === "water_stress" ? (method as any) : undefined,
        scheduledDate: date,
        scheduledTime: time,
        reminderEnabled,
        smsEnabled,
        status: "scheduled",
        createdAt: new Date().toISOString(),
      });
      toast({
        title: "Action scheduled",
        description: `Scheduled for ${date} at ${time}. ${smsEnabled ? "SMS notification enabled." : ""}`,
      });
      
      // Reset form
      setDate("");
      setTime("");
      setMethod("drip");
      setReminderEnabled(true);
      setSmsEnabled(true);
      
      onOpenChange(false);
    } catch (error) {
      toast({
        title: t("common.error"),
        description: "Failed to schedule action. Please try again.",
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
          <DialogTitle>{t("alerts.schedule")} Action</DialogTitle>
          <DialogDescription>
            Schedule irrigation or inspection for your farm
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="date">Date *</Label>
              <Input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                min={new Date().toISOString().split("T")[0]}
                disabled={isSubmitting}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="time">Time *</Label>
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
          {type === "water_stress" && (
            <div className="space-y-2">
              <Label htmlFor="method">Method</Label>
              <Select value={method} onValueChange={setMethod} disabled={isSubmitting}>
                <SelectTrigger id="method">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="manual">Manual</SelectItem>
                  <SelectItem value="drip">Drip</SelectItem>
                  <SelectItem value="sprinkler">Sprinkler</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-2">
            <Label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={reminderEnabled}
                onChange={(e) => setReminderEnabled(e.target.checked)}
                disabled={isSubmitting}
                className="h-4 w-4"
              />
              Enable reminder
            </Label>
          </div>
          <div className="space-y-2">
            <Label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={smsEnabled}
                onChange={(e) => setSmsEnabled(e.target.checked)}
                disabled={isSubmitting}
                className="h-4 w-4"
              />
              Send SMS notification
            </Label>
          </div>
          <div className="flex gap-2">
            <Button type="submit" className="flex-1" disabled={isSubmitting}>
              {isSubmitting ? t("common.loading") : t("alerts.schedule")}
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
