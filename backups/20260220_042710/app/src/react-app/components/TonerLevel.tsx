import { TonerLevel as TonerLevelType } from "@/data/copiers";
import { AlertTriangle } from "lucide-react";

interface TonerLevelProps {
  toner: TonerLevelType;
}

export default function TonerLevel({ toner }: TonerLevelProps) {
  const isLow = toner.level < 30;
  const isCritical = toner.level < 15;

  return (
    <div 
      className="p-8 rounded-2xl transition-all duration-300"
      style={{
        background: "linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.04) 100%)",
        backdropFilter: "blur(10px)",
        border: "1px solid rgba(255, 255, 255, 0.15)",
        boxShadow: "0 4px 16px 0 rgba(0, 0, 0, 0.1)",
      }}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-2xl font-bold text-white">{toner.name}</h3>
        {isCritical && (
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/20 border border-red-500/30">
            <AlertTriangle className="w-4 h-4 text-red-400" />
            <span className="text-red-400 text-sm font-semibold">Critical</span>
          </div>
        )}
        {isLow && !isCritical && (
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-yellow-500/20 border border-yellow-500/30">
            <AlertTriangle className="w-4 h-4 text-yellow-400" />
            <span className="text-yellow-400 text-sm font-semibold">Low</span>
          </div>
        )}
      </div>

      {/* Large visual level indicator */}
      <div className="relative h-32 rounded-xl overflow-hidden mb-4"
        style={{
          background: "rgba(0, 0, 0, 0.3)",
          border: "1px solid rgba(255, 255, 255, 0.1)",
        }}
      >
        {/* Background grid pattern */}
        <div 
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: "linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
        />

        {/* Level fill with glow */}
        <div className="absolute inset-0 flex items-end">
          <div 
            className="w-full transition-all duration-500 relative"
            style={{
              height: `${toner.level}%`,
              background: getTonerGradient(toner.color),
            }}
          >
            {/* Top glow effect */}
            <div 
              className="absolute top-0 left-0 right-0 h-2 blur-md"
              style={{
                background: getTonerGlowColor(toner.color),
              }}
            />
          </div>
        </div>

        {/* Percentage overlay */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-6xl font-bold text-white drop-shadow-lg"
            style={{
              textShadow: "0 0 20px rgba(0, 0, 0, 0.5)",
            }}
          >
            {toner.level}%
          </div>
        </div>
      </div>

      {/* Status text */}
      <div className="text-center">
        <p className="text-white/60 text-sm">
          {toner.level >= 70 && "Good stock level"}
          {toner.level >= 30 && toner.level < 70 && "Moderate - order soon"}
          {toner.level >= 15 && toner.level < 30 && "Low - order now"}
          {toner.level < 15 && "Critical - order immediately"}
        </p>
      </div>
    </div>
  );
}

function getTonerGradient(color: string): string {
  switch (color) {
    case "cyan":
      return "linear-gradient(180deg, #06b6d4 0%, #0891b2 100%)";
    case "magenta":
      return "linear-gradient(180deg, #ec4899 0%, #db2777 100%)";
    case "yellow":
      return "linear-gradient(180deg, #fbbf24 0%, #f59e0b 100%)";
    case "black":
      return "linear-gradient(180deg, #6b7280 0%, #374151 100%)";
    default:
      return "linear-gradient(180deg, #a855f7 0%, #9333ea 100%)";
  }
}

function getTonerGlowColor(color: string): string {
  switch (color) {
    case "cyan":
      return "rgba(6, 182, 212, 0.8)";
    case "magenta":
      return "rgba(236, 72, 153, 0.8)";
    case "yellow":
      return "rgba(251, 191, 36, 0.8)";
    case "black":
      return "rgba(107, 114, 128, 0.8)";
    default:
      return "rgba(168, 85, 247, 0.8)";
  }
}
