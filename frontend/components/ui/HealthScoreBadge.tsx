import { Badge } from "@/components/ui/badge";
import { getHealthColor } from "@/lib/utils";

interface HealthScoreBadgeProps {
  score: number;
}

export function HealthScoreBadge({ score }: HealthScoreBadgeProps) {
  const colorClass = getHealthColor(score);
  return (
    <Badge className={`${colorClass} text-white`}>
      {score}
    </Badge>
  );
}

