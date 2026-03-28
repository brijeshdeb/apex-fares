import { cn } from "@/lib/utils/cn";
import { getDealLabel } from "@/lib/scoring/dealScore";
import type { DealTier } from "@/lib/scoring/dealScore";

interface DealBadgeProps {
  score: number;
  tier: DealTier;
  className?: string;
  showScore?: boolean;
}

const TIER_STYLES: Record<DealTier, string> = {
  excellent:
    "bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40",
  good: "bg-blue-50 text-blue-800 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/40",
  standard:
    "bg-slate-50 text-slate-700 border border-slate-200 dark:bg-slate-800/50 dark:text-slate-300 dark:border-slate-700/40",
  poor: "bg-orange-50 text-orange-700 border border-orange-200 dark:bg-orange-950/30 dark:text-orange-400 dark:border-orange-800/40",
};

export function DealBadge({
  score,
  tier,
  className,
  showScore = true,
}: DealBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        TIER_STYLES[tier],
        className
      )}
    >
      {showScore && (
        <span className="tabular-nums">{Math.round(score)}</span>
      )}
      <span>{getDealLabel(tier)}</span>
    </span>
  );
}
