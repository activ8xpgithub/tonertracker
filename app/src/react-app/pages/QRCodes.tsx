import { useState, useEffect } from "react";
import { QrCode, Printer, ArrowLeft, Download } from "lucide-react";
import { useCopiers } from "@/react-app/hooks/useCopiers";
import { BrandLogo } from "@/react-app/lib/brandLogos";
import { useNavigate } from "react-router";

// QR code generation using the QR Code API
function QRCodeImg({ url, size = 200 }: { url: string; size?: number }) {
  // Use a simple QR code generation via canvas
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    generateQR(url, size).then(setDataUrl);
  }, [url, size]);

  if (!dataUrl) return <div className="bg-white rounded-lg" style={{ width: size, height: size }} />;
  return <img src={dataUrl} alt="QR Code" style={{ width: size, height: size }} className="rounded-lg" />;
}

// Simple QR code generator using canvas — generates a QR code from text
async function generateQR(text: string, size: number): Promise<string> {
  // Use a public QR generation endpoint that returns an image
  // We'll encode the URL and use a lightweight approach
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  // Load from QR API
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => {
      // Fallback: draw a placeholder
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = "#000";
      ctx.font = "12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("QR", size / 2, size / 2);
      resolve(canvas.toDataURL("image/png"));
    };
    img.src = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(text)}&margin=8`;
  });
}

export default function QRCodes() {
  const navigate = useNavigate();
  const { copiers, loading } = useCopiers();
  const [activeOnly, setActiveOnly] = useState(true);
  const [qrSize, setQrSize] = useState<"small" | "medium" | "large">("medium");

  const baseUrl = window.location.origin;
  const filtered = activeOnly ? copiers.filter((c) => c.isActive !== false) : copiers;
  const sizes = { small: 120, medium: 180, large: 250 };
  const px = sizes[qrSize];

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-black relative">
      <div className="fixed inset-0 bg-black" />

      {/* Print styles */}
      <style>{`
        @media print {
          body { background: white !important; }
          .no-print { display: none !important; }
          .print-grid { 
            display: grid !important;
            grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)) !important;
            gap: 24px !important;
            padding: 20px !important;
          }
          .qr-card {
            background: white !important;
            border: 2px solid #000 !important;
            border-radius: 12px !important;
            padding: 16px !important;
            page-break-inside: avoid !important;
            color: black !important;
          }
          .qr-card * { color: black !important; }
          .qr-card img { filter: none !important; opacity: 1 !important; }
        }
      `}</style>

      <div className="relative z-10 max-w-6xl mx-auto p-6">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6 no-print">
          <button onClick={() => navigate("/settings")}
            className="p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 active:scale-95 transition-all">
            <ArrowLeft className="w-6 h-6 text-white/60" />
          </button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-white flex items-center gap-3">
              <QrCode className="w-7 h-7 text-cyan-400" />
              Device QR Codes
            </h1>
            <p className="text-white/40">Scan to view device info</p>
          </div>
          <button onClick={handlePrint}
            className="px-5 py-3 rounded-xl bg-white/10 border border-white/20 hover:bg-white/15 active:scale-95 transition-all flex items-center gap-2">
            <Printer className="w-5 h-5 text-white/70" />
            <span className="text-white font-medium">Print All</span>
          </button>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-4 mb-6 no-print">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={activeOnly} onChange={(e) => setActiveOnly(e.target.checked)}
              className="w-5 h-5 rounded accent-emerald-500" />
            <span className="text-white/60">Active devices only</span>
          </label>
          <div className="flex gap-2 ml-auto">
            {(["small", "medium", "large"] as const).map((s) => (
              <button key={s} onClick={() => setQrSize(s)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  qrSize === s ? "bg-white/10 text-white border border-white/20" : "bg-white/3 text-white/40 border border-white/5"
                }`}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* QR Grid */}
        <div className="print-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((device) => {
            const url = `${baseUrl}/device/${device.id}`;
            return (
              <div key={device.id} className="qr-card rounded-xl p-5 flex flex-col items-center"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)" }}>
                <QRCodeImg url={url} size={px} />
                <div className="mt-3 text-center w-full">
                  <div className="flex items-center justify-center gap-2 mb-1">
                    {device.manufacturer && <BrandLogo brand={device.manufacturer} className="h-4" />}
                  </div>
                  <h3 className="text-lg font-bold text-white">{device.name}</h3>
                  <p className="text-sm text-white/40">{device.manufacturer ? `${device.manufacturer} ` : ""}{device.model}</p>
                  {device.assetNumber && (
                    <p className="text-xs text-white/25 mt-1">Asset: {device.assetNumber}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {filtered.length === 0 && !loading && (
          <div className="text-center py-20">
            <QrCode className="w-16 h-16 text-white/10 mx-auto mb-4" />
            <p className="text-white/30 text-xl">No devices found</p>
          </div>
        )}
      </div>
    </div>
  );
}
