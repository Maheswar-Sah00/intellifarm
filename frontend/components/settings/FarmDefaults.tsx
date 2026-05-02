"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useState } from "react";

export function FarmDefaults() {
  const [defaultCrop, setDefaultCrop] = useState("Tomato");
  const [irrigationMethod, setIrrigationMethod] = useState("drip");

  return (
    <Card>
      <CardHeader>
        <CardTitle>Farm Defaults</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>Default Crop</Label>
          <Select value={defaultCrop} onValueChange={setDefaultCrop}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Tomato">Tomato</SelectItem>
              <SelectItem value="Rice">Rice</SelectItem>
              <SelectItem value="Wheat">Wheat</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Default Irrigation Method</Label>
          <Select value={irrigationMethod} onValueChange={setIrrigationMethod}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="manual">Manual</SelectItem>
              <SelectItem value="drip">Drip</SelectItem>
              <SelectItem value="sprinkler">Sprinkler</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  );
}

