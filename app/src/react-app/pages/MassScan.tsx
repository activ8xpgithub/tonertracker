import { useState, useRef, useEffect } from "react";
import { Scan, X, PackagePlus, Trash2, Plus, Minus } from "lucide-react";
import { useInventory, InventoryItem } from "@/react-app/hooks/useInventory";
import PageLayout from "@/react-app/components/PageLayout";
import { getColorClass, glassCard } from "@/react-app/lib/utils";
import { BrandLogo } from "@/react-app/lib/brandLogos";
import { useCopiers } from "@/react-app/hooks/useCopiers";
import { modelsMatch } from "@/react-app/lib/utils";

interface ScannedItem {
  inventoryId: number;
  color: string;
  model: string;
  partNumber: string | null;
  barcode: string;
  quantity: number;
}

export default function MassScan() {
  const { inventory, checkIn, refetch } = useInventory();
  const { copiers } = useCopiers();
  const [scannedItems, setScannedItems] = useState<ScannedItem[]>([]);
  const [barcodeInput, setBarcodeInput] = useState("");
  const [lastScanFeedback, setLastScanFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [checkedInCount, setCheckedInCount] = useState(0);
  const [notes, setNotes] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus input
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Re-focus after feedback clears
  useEffect(() => {
    if (!lastScanFeedback) inputRef.current?.focus();
  }, [lastScanFeedback]);

  const getBrand = (model: string) => {
    const c = copiers.find((c) => modelsMatch(c.model, model));
    return c?.manufacturer || "";
  };

  const handleScan = (e: React.FormEvent) => {
    e.preventDefault();
    const code = barcodeInput.trim();
    if (!code) return;

    const match = inventory.find(
      (i) => i.barcode?.toLowerCase() === code.toLowerCase() ||
             i.barcode2?.toLowerCase() === code.toLowerCase()
    );

    if (!match) {
      setLastScanFeedback({ type: "error", message: `Barcode "${code}" not found` });
      setTimeout(() => setLastScanFeedback(null), 3000);
      setBarcodeInput("");
      return;
    }

    // Check if already scanned — increment quantity
    const existing = scannedItems.find((s) => s.inventoryId === match.id);
    if (existing) {
      setScannedItems((prev) =>
        prev.map((s) => s.inventoryId === match.id ? { ...s, quantity: s.quantity + 1 } : s)
      );
    } else {
      setScannedItems((prev) => [{
        inventoryId: match.id,
        color: match.color,
        model: match.modelCompatibility,
        partNumber: match.partNumber,
        barcode: code,
        quantity: 1,
      }, ...prev]);
    }

    setLastScanFeedback({ type: "success", message: `${match.color} — ${match.modelCompatibility}` });
    setTimeout(() => setLastScanFeedback(null), 2000);
    setBarcodeInput("");
  };

  const updateQty = (inventoryId: number, delta: number) => {
    setScannedItems((prev) =>
      prev.map((s) => s.inventoryId === inventoryId ? { ...s, quantity: Math.max(1, s.quantity + delta) } : s)
    );
  };

  const removeItem = (inventoryId: number) => {
    setScannedItems((prev) => prev.filter((s) => s.inventoryId !== inventoryId));
  };

  const clearAll = () => {
    setScannedItems([]);
    setNotes("");
    inputRef.current?.focus();
  };

  const totalItems = scannedItems.reduce((sum, s) => sum + s.quantity, 0);

  const handleCheckIn = async () => {
    if (scannedItems.length === 0) return;
    setSubmitting(true);
    try {
      for (const item of scannedItems) {
        await checkIn(item.inventoryId, item.quantity, notes || `Mass scan check-in`);
      }
      setCheckedInCount(totalItems);
      setSuccess(true);
      setScannedItems([]);
      setNotes("");
      await refetch();
      setTimeout(() => { setSuccess(false); inputRef.current?.focus(); }, 3000);
    } catch (e) {
      console.error("Failed to check in:", e);
    } finally {
      setSubmitting(false);
    }
  };

  const getColorDot = (color: string) => {
    const c = color.toLowerCase();
    if (c === "cyan") return "bg-cyan-400";
    if (c === "magenta") return "bg-pink-400";
    if (c === "yellow") return "bg-yellow-400";
    return "bg-gray-400";
  };

  const getColorBorder = (color: string) => {
    const c = color.toLowerCase();
    if (c === "cyan") return "border-cyan-500/30";
    if (c === "magenta") return "border-pink-500/30";
    if (c === "yellow") return "border-yellow-500/30";
    return "border-gray-500/30";
  };

  return (
    <PageLayout title="Mass Scan" subtitle="Scan barcodes, then check in all at once" icon={<Scan className="w-8 h-8 text-cyan-400" />}>
      {success ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-24 h-24 rounded-full bg-emerald-500/20 border-2 border-emerald-500/40 flex items-center justify-center mb-6">
            <PackagePlus className="w-12 h-12 text-emerald-400" />
          </div>
          <h2 className="text-3xl font-bold text-white mb-2">Checked In!</h2>
          <p className="text-white/50 text-lg">{checkedInCount} item{checkedInCount !== 1 ? "s" : ""} added to inventory</p>
        </div>
      ) : (
        <>
          {/* Scanner Input */}
          <form onSubmit={handleScan} className="mb-6">
            <div className="relative">
              <Scan className="absolute left-5 top-1/2 -translate-y-1/2 w-6 h-6 text-cyan-400/60" />
              <input
                ref={inputRef}
                type="text"
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                placeholder="Scan barcode..."
                autoFocus
                className="w-full pl-14 pr-6 py-5 rounded-2xl text-xl text-white placeholder-white/20 focus:outline-none transition-all"
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(0,200,255,0.15)", boxShadow: "0 0 30px rgba(0,200,255,0.05)" }}
              />
            </div>
          </form>

          {/* Scan Feedback */}
          {lastScanFeedback && (
            <div className={`mb-4 px-5 py-4 rounded-xl text-lg font-medium text-center transition-all ${
              lastScanFeedback.type === "success"
                ? "bg-emerald-500/15 border border-emerald-500/30 text-emerald-300"
                : "bg-red-500/15 border border-red-500/30 text-red-300"
            }`}>
              {lastScanFeedback.type === "success" ? "✓ " : "✗ "}{lastScanFeedback.message}
            </div>
          )}

          {/* Scanned Items Count */}
          {scannedItems.length > 0 && (
            <div className="flex items-center justify-between mb-4">
              <div className="text-white/50 text-lg">
                <span className="text-white font-bold text-2xl">{totalItems}</span> item{totalItems !== 1 ? "s" : ""} scanned
              </div>
              <button onClick={clearAll} className="px-4 py-2 rounded-xl bg-red-500/10 border border-red-500/20 hover:bg-red-500/15 active:scale-95 transition-all flex items-center gap-2">
                <Trash2 className="w-5 h-5 text-red-400" />
                <span className="text-red-400 font-medium">Clear All</span>
              </button>
            </div>
          )}

          {/* Scanned Items List */}
          <div className="space-y-3 mb-6">
            {scannedItems.map((item) => {
              const brand = getBrand(item.model);
              return (
                <div key={item.inventoryId} className={`rounded-xl p-4 border ${getColorBorder(item.color)} transition-all`} style={glassCard}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className={`w-4 h-4 rounded-full ${getColorDot(item.color)}`} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          {brand && <BrandLogo brand={brand} className="h-4" />}
                          <span className="text-white font-semibold text-lg">{item.color}</span>
                        </div>
                        <div className="text-white/40 text-sm truncate">{item.model}{item.partNumber ? ` — ${item.partNumber}` : ""}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <button onClick={() => updateQty(item.inventoryId, -1)}
                        className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 active:scale-90 transition-all flex items-center justify-center">
                        <Minus className="w-5 h-5 text-white/60" />
                      </button>
                      <span className="text-2xl font-bold text-white w-10 text-center">{item.quantity}</span>
                      <button onClick={() => updateQty(item.inventoryId, 1)}
                        className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 active:scale-90 transition-all flex items-center justify-center">
                        <Plus className="w-5 h-5 text-white/60" />
                      </button>
                      <button onClick={() => removeItem(item.inventoryId)}
                        className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/20 hover:bg-red-500/15 active:scale-90 transition-all flex items-center justify-center ml-2">
                        <X className="w-5 h-5 text-red-400" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Empty State */}
          {scannedItems.length === 0 && (
            <div className="text-center py-16">
              <Scan className="w-16 h-16 text-white/10 mx-auto mb-4" />
              <p className="text-white/30 text-xl">Start scanning barcodes</p>
              <p className="text-white/15 text-base mt-1">Each scan adds to the list below</p>
            </div>
          )}

          {/* Notes */}
          {scannedItems.length > 0 && (
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes (optional)"
              className="w-full px-5 py-4 rounded-xl text-lg text-white placeholder-white/20 mb-4 focus:outline-none"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
            />
          )}

          {/* Check In Button */}
          {scannedItems.length > 0 && (
            <button onClick={handleCheckIn} disabled={submitting}
              className="w-full py-5 rounded-2xl text-xl font-bold transition-all active:scale-[0.98] flex items-center justify-center gap-3"
              style={{
                background: submitting ? "rgba(255,255,255,0.05)" : "rgba(16,185,129,0.15)",
                border: `2px solid ${submitting ? "rgba(255,255,255,0.1)" : "rgba(16,185,129,0.3)"}`,
                boxShadow: submitting ? "none" : "0 0 40px rgba(16,185,129,0.1)",
              }}>
              <PackagePlus className={`w-7 h-7 ${submitting ? "text-white/30" : "text-emerald-400"}`} />
              <span className={submitting ? "text-white/30" : "text-emerald-300"}>
                {submitting ? "Checking in..." : `Check In ${totalItems} Item${totalItems !== 1 ? "s" : ""}`}
              </span>
            </button>
          )}
        </>
      )}
    </PageLayout>
  );
}
