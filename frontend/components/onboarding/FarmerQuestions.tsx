"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { IrrigationMethod } from "@/types";

interface FarmerQuestionsProps {
  onSubmit: (data: {
    cropPreference?: string;
    sowingDate: string;
    irrigationMethod: IrrigationMethod;
    photoUrl?: string;
  }) => void;
  initialData?: {
    cropPreference?: string;
    sowingDate?: string;
    irrigationMethod?: IrrigationMethod;
  };
}

export function FarmerQuestions({ onSubmit, initialData }: FarmerQuestionsProps) {
  const [cropPreference, setCropPreference] = useState(initialData?.cropPreference || "");
  const [sowingDate, setSowingDate] = useState(initialData?.sowingDate || "");
  const [irrigationMethod, setIrrigationMethod] = useState<IrrigationMethod>(
    initialData?.irrigationMethod || "Drip"
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const newErrors: Record<string, string> = {};
    if (!sowingDate) {
      newErrors.sowingDate = "Sowing date is required";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onSubmit({
      cropPreference: cropPreference || undefined,
      sowingDate,
      irrigationMethod,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="cropPreference">
            What crop do you plan to grow? <span className="text-muted-foreground">(Optional)</span>
          </Label>
          <Select value={cropPreference || "skip"} onValueChange={(value) => setCropPreference(value === "skip" ? "" : value)}>
            <SelectTrigger id="cropPreference">
              <SelectValue placeholder="Select crop or skip for recommendation" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="skip">Skip - Get recommendation</SelectItem>
              <SelectItem value="Paddy">Paddy</SelectItem>
              <SelectItem value="Rice">Rice</SelectItem>
              <SelectItem value="Maize">Maize</SelectItem>
              <SelectItem value="Wheat">Wheat</SelectItem>
              <SelectItem value="Cotton">Cotton</SelectItem>
              <SelectItem value="Groundnut">Groundnut</SelectItem>
              <SelectItem value="Tomato">Tomato</SelectItem>
              <SelectItem value="Corn">Corn</SelectItem>
              <SelectItem value="Millets">Millets</SelectItem>
              <SelectItem value="Vegetables">Vegetables</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            You can skip this to get AI-powered crop recommendations based on your farm conditions
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="sowingDate">
            When do you plan to sow? <span className="text-red-500">*</span>
          </Label>
          <Input
            id="sowingDate"
            type="date"
            value={sowingDate}
            onChange={(e) => {
              setSowingDate(e.target.value);
              if (errors.sowingDate) setErrors({ ...errors, sowingDate: "" });
            }}
            min={new Date().toISOString().split("T")[0]}
            className={errors.sowingDate ? "border-red-500" : ""}
            required
          />
          {errors.sowingDate && (
            <p className="text-sm text-red-500">{errors.sowingDate}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label>Do you irrigate? <span className="text-red-500">*</span></Label>
          <div className="flex gap-2">
            {(["Drip", "Flood", "Rainfed"] as IrrigationMethod[]).map((method) => (
              <Button
                key={method}
                type="button"
                variant={irrigationMethod === method ? "default" : "outline"}
                onClick={() => setIrrigationMethod(method)}
                className="flex-1"
              >
                {method}
              </Button>
            ))}
          </div>
        </div>

      </div>

      <Button type="submit" className="w-full">
        Analyze My Farm
      </Button>
    </form>
  );
}
