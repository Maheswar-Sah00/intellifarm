"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function SOPs() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Standard Operating Procedures</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="border rounded-lg p-4">
            <h3 className="font-semibold">Irrigation Protocol</h3>
            <p className="text-sm text-muted-foreground">
              Step-by-step guide for optimal irrigation practices
            </p>
          </div>
          <div className="border rounded-lg p-4">
            <h3 className="font-semibold">Pest Management</h3>
            <p className="text-sm text-muted-foreground">
              Integrated pest management procedures
            </p>
          </div>
          <div className="border rounded-lg p-4">
            <h3 className="font-semibold">Fertilizer Application</h3>
            <p className="text-sm text-muted-foreground">
              Best practices for fertilizer timing and dosage
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

