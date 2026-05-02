"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, Bot } from "lucide-react";
import { useStore } from "@/lib/store";
import { useParams } from "next/navigation";
import type { Farm } from "@/types";

const articles = [
  {
    id: 1,
    title: "What to do when you see water stress",
    description: "Learn how to identify and respond to water stress alerts",
  },
  {
    id: 2,
    title: "Identifying common crop diseases",
    description: "A guide to recognizing early signs of crop diseases",
  },
  {
    id: 3,
    title: "Optimizing irrigation schedules",
    description: "Best practices for efficient water management",
  },
];

export function HelpArticles() {
  const [search, setSearch] = useState("");
  const params = useParams();
  const farmId = params?.id as string | undefined;
  const farm = farmId ? useStore((state) => state.getFarm(farmId)) : undefined;
  const farmContext = farmId ? useStore((state) => state.getFarmContext(farmId)) : undefined;

  const filtered = articles.filter(
    (a) =>
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.description.toLowerCase().includes(search.toLowerCase())
  );

  // Generate farm-specific help content if context is available
  const farmSpecificHelp = farmContext ? (
    <div className="mt-4 p-4 bg-primary/5 rounded-lg border border-primary/20">
      <div className="flex items-center gap-2 mb-2">
        <Bot className="h-4 w-4 text-primary" />
        <h3 className="font-semibold text-sm">Farm-Specific Information</h3>
      </div>
      <div className="text-sm space-y-1 text-muted-foreground">
        {farmContext.selectedCrop && (
          <p>• <strong>Selected Crop:</strong> {farmContext.selectedCrop}</p>
        )}
        {farmContext.analysis && (
          <p>• <strong>Health Score:</strong> {farm?.healthScore || 'N/A'}/100 (Climate: {farmContext.analysis.climateSuitability.score}/100, Water: {farmContext.analysis.waterAvailability.score}/100, Satellite: {farmContext.analysis.satelliteSignals.score}/100)</p>
        )}
      </div>
      <p className="text-xs text-muted-foreground mt-2">
        This information is based on your farm's onboarding data. Ask questions about your soil, climate, crops, or analysis!
      </p>
    </div>
  ) : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Help Articles</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="mb-4 relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search articles..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        {farmSpecificHelp}
        <div className="space-y-2 mt-4">
          {filtered.map((article) => (
            <div key={article.id} className="border rounded-lg p-4 hover:bg-muted cursor-pointer">
              <h3 className="font-semibold">{article.title}</h3>
              <p className="text-sm text-muted-foreground">{article.description}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

