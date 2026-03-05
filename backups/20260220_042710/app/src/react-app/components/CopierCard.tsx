import { Copier } from "@/data/copiers";
import { Printer } from "lucide-react";

interface CopierCardProps {
  copier: Copier;
  onClick: () => void;
}

export default function CopierCard({ copier, onClick }: CopierCardProps) {
  const avgLevel = copier.toners.reduce((sum, t) => sum + t.level, 0) / copier.toners.length;
  const isLow = avgLevel < 30;

  return (
    <button
      onClick={onClick}
      className="group relative p-8 rounded-3xl transition-all duration-300 hover:scale-105 active:scale-95 touch-manipulation"
      style={{
        background: "linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)",
        backdropFilter: "blur(20px)",
        border: "1px solid rgba(255, 255, 255, 0.2)",
        boxShadow: "0 8px 32px 0 rgba(0, 0, 0, 0.1), inset 0 1px 0 0 rgba(255, 255, 255, 0.3)",
      }}
    >
      {/* 3D Effect Layer */}
      <div 
        className="absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          background: "linear-gradient(135deg, rgba(262, 83%, 58%, 0.1) 0%, rgba(262, 83%, 58%, 0.05) 100%)",
          transform: "translateZ(10px)",
        }}
      />

      <div className="relative z-10 flex flex-col items-center text-center space-y-4">
        {/* Icon with glow */}
        <div className="relative">
          <div 
            className="absolute inset-0 blur-xl rounded-full"
            style={{
              background: isLow ? "rgba(239, 68, 68, 0.4)" : "rgba(124, 58, 237, 0.4)",
            }}
          />
          <div 
            className="relative p-6 rounded-2xl"
            style={{
              background: isLow 
                ? "linear-gradient(135deg, rgba(239, 68, 68, 0.2) 0%, rgba(220, 38, 38, 0.1) 100%)"
                : "linear-gradient(135deg, rgba(124, 58, 237, 0.2) 0%, rgba(109, 40, 217, 0.1) 100%)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
            }}
          >
            <Printer className={`w-12 h-12 ${isLow ? "text-red-400" : "text-purple-400"}`} />
          </div>
        </div>

        {/* Copier Info */}
        <div>
          <h3 className="text-2xl font-bold text-white mb-1">{copier.name}</h3>
          <p className="text-white/60 text-sm">{copier.model}</p>
          <p className="text-white/40 text-xs mt-1">{copier.isColor ? "Color" : "Black & White"}</p>
        </div>

        {/* Mini level indicator */}
        <div className="flex gap-2">
          {copier.toners.map((toner, idx) => (
            <div key={idx} className="flex flex-col items-center gap-1">
              <div 
                className="w-3 h-12 rounded-full overflow-hidden"
                style={{
                  background: "rgba(0, 0, 0, 0.3)",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                }}
              >
                <div 
                  className="w-full transition-all duration-300"
                  style={{
                    height: `${toner.level}%`,
                    background: getTonerGradient(toner.color),
                    marginTop: `${100 - toner.level}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </button>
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
