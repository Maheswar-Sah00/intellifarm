"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "lucide-react";
import { format } from "date-fns";

interface DateSelectorProps {
  dates: string[];
  selectedDate?: string;
  onDateChange: (date: string) => void;
  label?: string;
}

export function DateSelector({
  dates,
  selectedDate,
  onDateChange,
  label = "Select Date",
}: DateSelectorProps) {
  const sortedDates = [...dates].sort((a, b) => 
    new Date(b).getTime() - new Date(a).getTime()
  );

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium flex items-center gap-2">
        <Calendar className="h-4 w-4" />
        {label}
      </label>
      <Select
        value={selectedDate || sortedDates[0] || ""}
        onValueChange={onDateChange}
      >
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Select a date" />
        </SelectTrigger>
        <SelectContent>
          {sortedDates.length === 0 ? (
            <SelectItem value="no-dates" disabled>
              No dates available
            </SelectItem>
          ) : (
            sortedDates.map((date) => (
              <SelectItem key={date} value={date}>
                {format(new Date(date), "MMM dd, yyyy")}
              </SelectItem>
            ))
          )}
        </SelectContent>
      </Select>
    </div>
  );
}

