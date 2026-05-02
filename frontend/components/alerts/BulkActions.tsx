"use client";

import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/ui/use-toast";
import { Download, Share2 } from "lucide-react";
import type { Alert } from "@/types";
import { useTranslation } from "@/lib/hooks/use-translation";

interface BulkActionsProps {
  alerts: Alert[];
}

export function BulkActions({ alerts }: BulkActionsProps) {
  const markAlertResolved = useStore((state) => state.markAlertResolved);
  const { toast } = useToast();
  const { t } = useTranslation();

  const handleMarkAllRead = () => {
    alerts.filter((a) => !a.resolved).forEach((a) => markAlertResolved(a.id));
    toast({
      title: "Alerts marked as read",
      description: `${alerts.filter((a) => !a.resolved).length} alerts resolved.`,
    });
  };

  const handleExport = () => {
    const csv = [
      ["Farm", "Type", "Severity", "Title", "Timestamp", "Resolved"].join(","),
      ...alerts.map((a) =>
        [a.farmName, a.type, a.severity, a.title, a.timestamp, a.resolved ? "Yes" : "No"].join(
          ","
        )
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "alerts.csv";
    a.click();
    toast({
      title: "Exported",
      description: "Alerts exported to CSV.",
    });
  };

  return (
    <div className="flex gap-2">
      <Button variant="outline" onClick={handleMarkAllRead}>
        Mark All Read
      </Button>
      <Button variant="outline" onClick={handleExport}>
        <Download className="mr-2 h-4 w-4" />
        Export CSV
      </Button>
      <Button variant="outline">
        <Share2 className="mr-2 h-4 w-4" />
        Share
      </Button>
    </div>
  );
}
