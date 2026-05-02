import { Badge } from "@/components/ui/badge";

interface ConfidenceIndicatorProps {
  confidence: number;
}

export function ConfidenceIndicator({ confidence }: ConfidenceIndicatorProps) {
  const color =
    confidence >= 80
      ? "bg-green-500"
      : confidence >= 60
      ? "bg-yellow-500"
      : "bg-red-500";

  return <Badge className={`${color} text-white`}>{confidence}%</Badge>;
}

