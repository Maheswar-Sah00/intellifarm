"use client";

import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { useTranslation } from "@/lib/hooks/use-translation";

interface FarmSearchProps {
  value: string;
  onChange: (value: string) => void;
}

export function FarmSearch({ value, onChange }: FarmSearchProps) {
  const { t } = useTranslation();

  return (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        placeholder={t("common.search") + " " + t("farms.myFarms").toLowerCase() + "..."}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="pl-10"
      />
    </div>
  );
}
