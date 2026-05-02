"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, getSeverityIcon } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/ui/use-toast";
import { ScheduleModal } from "@/components/actions/ScheduleModal";
import { useState } from "react";
import type { Alert } from "@/types";

interface AlertDetailModalProps {
  alert: Alert;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AlertDetailModal({ alert, open, onOpenChange }: AlertDetailModalProps) {
  const markAlertResolved = useStore((state) => state.markAlertResolved);
  const { toast } = useToast();
  const [scheduleOpen, setScheduleOpen] = useState(false);

  const handleResolve = () => {
    markAlertResolved(alert.id);
    toast({
      title: "Alert resolved",
      description: "The alert has been marked as resolved.",
    });
    onOpenChange(false);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <span className="text-2xl">{getSeverityIcon(alert.severity)}</span>
              <DialogTitle>{alert.title}</DialogTitle>
            </div>
            <DialogDescription>{alert.message}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <h4 className="font-semibold">Reasoning</h4>
              <p className="text-sm text-muted-foreground">{alert.reasoning}</p>
            </div>
            <div>
              <h4 className="font-semibold">Data Sources</h4>
              <div className="mt-2 flex flex-wrap gap-2">
                {alert.dataSources.map((source, i) => (
                  <Badge key={i} variant="outline">
                    {source}
                  </Badge>
                ))}
              </div>
            </div>
            <div>
              <h4 className="font-semibold">Recommended Actions</h4>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {alert.recommendedActions.map((action, i) => (
                  <li key={i}>{action}</li>
                ))}
              </ul>
            </div>
            <div className="flex items-center justify-between border-t pt-4">
              <div className="text-sm text-muted-foreground">
                <p>{formatDateTime(alert.timestamp)}</p>
                <p>Confidence: {alert.confidence}%</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setScheduleOpen(true)}>
                  Schedule
                </Button>
                <Button onClick={handleResolve}>Resolve</Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <ScheduleModal
        open={scheduleOpen}
        onOpenChange={setScheduleOpen}
        farmId={alert.farmId}
        alertId={alert.id}
        type={alert.type}
      />
    </>
  );
}

