"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Play } from "lucide-react";

const videos = [
  {
    id: 1,
    title: "Getting Started with FarmSight",
    duration: "2:30",
  },
  {
    id: 2,
    title: "Uploading and Analyzing Photos",
    duration: "1:45",
  },
  {
    id: 3,
    title: "Understanding Health Scores",
    duration: "3:15",
  },
];

export function VideoDemos() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Video Demos</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-3">
          {videos.map((video) => (
            <div
              key={video.id}
              className="relative aspect-video bg-muted rounded-lg flex items-center justify-center cursor-pointer hover:bg-muted/80"
            >
              <Play className="h-12 w-12 text-primary" />
              <div className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                {video.duration}
              </div>
              <div className="absolute bottom-10 left-2 right-2">
                <p className="text-sm font-semibold text-white bg-black/70 px-2 py-1 rounded">
                  {video.title}
                </p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

