"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateTime, getSeverityIcon } from "@/lib/utils";
import { AlertDetailModal } from "./AlertDetailModal";
import { useState } from "react";
import type { Alert } from "@/types";

interface AlertCardProps {
  alert: Alert;
  compact?: boolean;
}

export function AlertCard({ alert, compact = false }: AlertCardProps) {
  const [detailOpen, setDetailOpen] = useState(false);
  const severityColor =
    alert.severity === "critical"
      ? "bg-red-500"
      : alert.severity === "warn"
      ? "bg-yellow-500"
      : "bg-blue-500";

  return (
    <>
      <Card className="cursor-pointer hover:shadow-md" onClick={() => setDetailOpen(true)}>
        <CardContent className={`p-4 ${compact ? "" : "space-y-2"}`}>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span>{getSeverityIcon(alert.severity)}</span>
                <h4 className="font-semibold">{alert.title}</h4>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{alert.message}</p>
              {!compact && (
                <p className="mt-2 text-xs text-muted-foreground">
                  {formatDateTime(alert.timestamp)} • {alert.confidence}% confidence
                </p>
              )}
            </div>
            <Badge className={severityColor}>{alert.severity}</Badge>
          </div>
        </CardContent>
      </Card>
      <AlertDetailModal alert={alert} open={detailOpen} onOpenChange={setDetailOpen} />
    </>
  );
}

