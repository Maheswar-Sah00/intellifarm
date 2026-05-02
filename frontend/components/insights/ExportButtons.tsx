"use client";

import { Button } from "@/components/ui/button";
import { Download, FileText } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

export function ExportButtons() {
  const { toast } = useToast();

  const handleExportCSV = () => {
    toast({
      title: "Exporting CSV",
      description: "Your data will be downloaded shortly.",
    });
  };

  const handleExportPDF = () => {
    toast({
      title: "Exporting PDF",
      description: "Your report will be generated shortly.",
    });
  };

  return (
    <div className="flex gap-2">
      <Button variant="outline" onClick={handleExportCSV}>
        <Download className="mr-2 h-4 w-4" />
        Export CSV
      </Button>
      <Button variant="outline" onClick={handleExportPDF}>
        <FileText className="mr-2 h-4 w-4" />
        Export PDF
      </Button>
    </div>
  );
}

