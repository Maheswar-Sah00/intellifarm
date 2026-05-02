"use client";

import { HelpArticles } from "@/components/resources/HelpArticles";
import { VideoDemos } from "@/components/resources/VideoDemos";
import { SOPs } from "@/components/resources/SOPs";

export default function ResourcesPage() {
  return (
    <div className="container py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Resources & Learning</h1>
        <p className="text-muted-foreground">Learn how to use IntelliFarm effectively</p>
        <p className="text-sm text-muted-foreground mt-2">
          💡 Use the help assistant button in the bottom right corner for voice or text support
        </p>
      </div>

      <div className="space-y-8">
        <HelpArticles />
        <VideoDemos />
        <SOPs />
      </div>
    </div>
  );
}

