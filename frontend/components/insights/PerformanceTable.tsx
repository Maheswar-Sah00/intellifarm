"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const mockPerformanceData = [
  { crop: "Tomato", farms: 45, avgHealth: 72, waterSaved: "1.2M L" },
  { crop: "Rice", farms: 32, avgHealth: 68, waterSaved: "2.5M L" },
  { crop: "Wheat", farms: 28, avgHealth: 75, waterSaved: "1.8M L" },
];

export function PerformanceTable() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Crop Performance</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left p-2">Crop</th>
                <th className="text-left p-2">Farms</th>
                <th className="text-left p-2">Avg Health</th>
                <th className="text-left p-2">Water Saved</th>
              </tr>
            </thead>
            <tbody>
              {mockPerformanceData.map((row, i) => (
                <tr key={i} className="border-b">
                  <td className="p-2">{row.crop}</td>
                  <td className="p-2">{row.farms}</td>
                  <td className="p-2">{row.avgHealth}</td>
                  <td className="p-2">{row.waterSaved}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

