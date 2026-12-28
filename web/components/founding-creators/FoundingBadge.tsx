import { Award, Sparkles } from "lucide-react";

interface FoundingBadgeProps {
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  className?: string;
}

export default function FoundingBadge({
  size = "md",
  showLabel = true,
  className = "",
}: FoundingBadgeProps) {
  const sizes = {
    sm: {
      container: "gap-1 px-2 py-1 text-[10px]",
      icon: 12,
    },
    md: {
      container: "gap-1.5 px-3 py-1.5 text-xs",
      icon: 15,
    },
    lg: {
      container: "gap-2 px-4 py-2 text-sm",
      icon: 19,
    },
  };

  const selectedSize = sizes[size];

  return (
    <span
      title="Tribe Founding Creator"
      aria-label="Tribe Founding Creator"
      className={`inline-flex w-fit items-center rounded-full border border-amber-400/30 bg-gradient-to-r from-amber-500/15 to-yellow-500/10 font-semibold text-amber-300 ${selectedSize.container} ${className}`}
    >
      <Award
        size={selectedSize.icon}
        aria-hidden="true"
        className="shrink-0 text-amber-400"
      />

      {showLabel && (
        <span className="whitespace-nowrap">
          Founding Creator
        </span>
      )}

      <Sparkles
        size={selectedSize.icon - 3}
        aria-hidden="true"
        className="shrink-0 text-yellow-300"
      />
    </span>
  );
}
