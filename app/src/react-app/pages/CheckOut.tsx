import { useState, useEffect } from "react";
import { PackageMinus, Plus, Check, Loader2, Printer, Scan, ScanBarcode, Package } from "lucide-react";
import { useSearchParams } from "react-router";
import { useInventory } from "@/react-app/hooks/useInventory";
import { useCopiers } from "@/react-app/hooks/useCopiers";
import PageLayout from "@/react-app/components/PageLayout";
import { getColorClass, getColorStyle, modelsMatch, glassCard, glassCardSubtle } from "@/react-app/lib/utils";
import { BrandLogo } from "@/react-app/lib/brandLogos";

export default function CheckOut() {
  const [searchParams] = useSearchParams();
  const { inventory, loading: inventoryLoading, checkOut } = useInventory();
  const { copiers, loading: copiersLoading } = useCopiers();
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [selectedCopier, setSelectedCopier] = useState<number | null>(null);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [barcodeInput, setBarcodeInput] = useState("");
  const [barcodeError, setBarcodeError] = useState<string | null>(null);
  const [copierSearch, setCopierSearch] = useState("");

  // Auto-select device if passed via URL (e.g. from Device Detail page)
  useEffect(() => {
    const deviceId = searchParams.get("device");
    if (deviceId && copiers.length > 0) {
      const id = parseInt(deviceId);
      const device = copiers.find((c) => c.id === id);
      if (device) {
        setSelectedCopier(id);
      }
    }
  }, [searchParams, copiers]);
  const [showSimilar, setShowSimilar] = useState(false);

  const handleAddOne = (id: number) => {
    const item = inventory.find((i) => i.id === id);
    if (!item) return;
    setQuantities((prev) => {
      const val = Math.min(item.quantity, (prev[id] || 0) + 1);
      return val === 0 ? prev : { ...prev, [id]: val };
    });
  };

  const resetQuantity = (id: number) => {
    setQuantities((prev) => { const { [id]: _, ...rest } = prev; return rest; });
  };

  const handleSubmit = async () => {
    const items = Object.entries(quantities).filter(([_, q]) => q > 0);
    if (!items.length) return;
    try {
      setSubmitting(true); setSuccess(false); setError(null);
      for (const [id, qty] of items) await checkOut(parseInt(id), qty, selectedCopier || undefined, notes || undefined);
      setSuccess(true); setQuantities({}); setSelectedCopier(null); setNotes("");
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message || "Failed to check out");
      setTimeout(() => setError(null), 5000);
    } finally { setSubmitting(false); }
  };

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;
    const match = filteredInventory.find((i) => i.barcode?.toLowerCase() === barcodeInput.trim().toLowerCase() || i.barcode2?.toLowerCase() === barcodeInput.trim().toLowerCase());
    if (match && match.quantity > (quantities[match.id] || 0)) {
      handleAddOne(match.id);
      setBarcodeInput(""); setBarcodeError(null);
    } else {
      setBarcodeError(match ? "Already at max stock" : "Barcode not found");
      setTimeout(() => setBarcodeError(null), 3000);
    }
  };

  const totalItems = Object.values(quantities).reduce((s, q) => s + q, 0);
  const loading = inventoryLoading || copiersLoading;

  const filteredInventory = selectedCopier
    ? (() => {
        const copier = copiers.find((c) => c.id === selectedCopier);
        return copier ? inventory.filter((item) => modelsMatch(item.modelCompatibility, copier.model)) : inventory;
      })()
    : inventory;

  return (
    <PageLayout title="Check Out Toner" subtitle="Remove from inventory for installation" icon={<PackageMinus className="w-8 h-8 text-gray-300" />}>
      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 className="w-12 h-12 text-gray-300 animate-spin" /></div>
      ) : (
        <>
          {/* Copier Selection */}
          {!selectedCopier ? (
          <div className="rounded-2xl backdrop-blur-2xl p-6 mb-4" style={glassCardSubtle}>
            <div className="flex items-center gap-2 mb-3">
              <Printer className="w-5 h-5 text-gray-300" />
              <label className="text-sm font-medium text-white/80">Choose copier / printer</label>
            </div>
            <input
              type="text"
              value={copierSearch}
              onChange={(e) => { setCopierSearch(e.target.value); setSelectedCopier(null); setQuantities({}); }}
              placeholder="Search by name, model, or IP..."
              className="w-full px-4 py-4 rounded-lg bg-white/5 border border-white/10 text-white text-lg placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-red-900/50 mb-3"
            />
            {copierSearch.trim() ? (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {copiers.filter((c) => {
                  const q = copierSearch.toLowerCase();
                  return c.name.toLowerCase().includes(q) || c.model.toLowerCase().includes(q) || (c.ipAddress || "").toLowerCase().includes(q) || (c.serialNumber || "").toLowerCase().includes(q) || (c.assetNumber || "").toLowerCase().includes(q) || (c.manufacturer || "").toLowerCase().includes(q);
                }).map((c) => (
                  <button key={c.id} onClick={() => { setSelectedCopier(c.id); setCopierSearch(""); setQuantities({}); }}
                    className="w-full text-left px-4 py-3 rounded-xl transition-all active:scale-[0.98] bg-white/3 border border-white/5 hover:bg-white/5">
                    <div className="text-white font-medium">{c.name}</div>
                    <div className="text-sm text-white/50">{c.model}{c.ipAddress ? ` • ${c.ipAddress}` : ""}</div>
                  </button>
                ))}
                {copiers.filter((c) => {
                  const q = copierSearch.toLowerCase();
                  return c.name.toLowerCase().includes(q) || c.model.toLowerCase().includes(q) || (c.ipAddress || "").toLowerCase().includes(q) || (c.serialNumber || "").toLowerCase().includes(q) || (c.assetNumber || "").toLowerCase().includes(q) || (c.manufacturer || "").toLowerCase().includes(q);
                }).length === 0 && (
                  <p className="text-white/30 text-sm text-center py-2">No matches found</p>
                )}
              </div>
            ) : (
              <select value={selectedCopier || ""} onChange={(e) => { setSelectedCopier(e.target.value ? parseInt(e.target.value) : null); setQuantities({}); }}
                className="w-full px-4 py-4 rounded-lg bg-white/5 border border-white/10 text-white text-lg focus:outline-none focus:ring-2 focus:ring-red-900/50">
                <option value="" className="bg-gray-900 text-white">Or select from list...</option>
                {copiers.map((c) => <option key={c.id} value={c.id} className="bg-gray-900 text-white">{c.name} - {c.model}</option>)}
              </select>
            )}
          </div>
          ) : (
          <div className="rounded-xl backdrop-blur-2xl px-4 py-3 mb-4 flex items-center justify-between" style={glassCardSubtle}>
            <div className="flex items-center gap-3">
              {(() => { const sc = copiers.find((c) => c.id === selectedCopier); return sc?.manufacturer ? <BrandLogo brand={sc.manufacturer} className="h-6" /> : <Printer className="w-5 h-5 text-gray-400" />; })()}
              <div>
                <span className="text-white font-bold text-xl">{copiers.find((c) => c.id === selectedCopier)?.name}</span>
                <span className="text-white/40 text-base ml-2">{copiers.find((c) => c.id === selectedCopier)?.model}</span>
              </div>
              {(() => {
                const selected = copiers.find((c) => c.id === selectedCopier);
                if (!selected) return null;
                const similar = copiers.filter((c) => c.id !== selectedCopier && modelsMatch(c.model, selected.model));
                return similar.length > 0 ? (
                  <button onClick={() => setShowSimilar(!showSimilar)} className="flex items-center gap-1 px-2 py-1 rounded-full bg-white/5 border border-white/10 active:scale-90 transition-all">
                    <span className="text-xs text-white/60">{similar.length + 1} alike</span>
                  </button>
                ) : null;
              })()}
            </div>
            <button onClick={() => { setSelectedCopier(null); setQuantities({}); setCopierSearch(""); setShowSimilar(false); }}
              className="text-sm text-white/50 hover:text-white/80 px-3 py-1.5 rounded-lg bg-white/5 active:scale-95 transition-all">
              Change
            </button>
          </div>
          )}

          {/* Similar devices list */}
          {selectedCopier && showSimilar && (() => {
            const selected = copiers.find((c) => c.id === selectedCopier);
            if (!selected) return null;
            const similar = copiers.filter((c) => c.id !== selectedCopier && modelsMatch(c.model, selected.model));
            if (!similar.length) return null;
            return (
              <div className="mb-4 rounded-xl overflow-hidden border border-white/10" style={{ background: "rgba(255,255,255,0.02)" }}>
                {[selected, ...similar].map((c) => {
                  const isSelected = c.id === selectedCopier;
                  return (
                    <button key={c.id}
                      onClick={() => { if (!isSelected) { setSelectedCopier(c.id); setQuantities({}); } }}
                      className={`w-full px-4 py-3 flex items-center justify-between border-t border-white/5 first:border-0 transition-all ${isSelected ? "bg-white/5" : "hover:bg-white/3 active:scale-[0.99]"}`}>
                      <div className="text-left">
                        <span className={`text-sm font-medium ${isSelected ? "text-white" : "text-white/70"}`}>{c.name}</span>
                        {c.ipAddress && <span className="text-xs text-white/30 ml-2">{c.ipAddress}</span>}
                      </div>
                      {isSelected
                        ? <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-medium">Selected</span>
                        : <span className="text-xs px-3 py-1 rounded-full bg-blue-500/15 border border-blue-500/30 text-blue-400 font-medium">Select</span>
                      }
                    </button>
                  );
                })}
              </div>
            );
          })()}

          {/* Barcode Scanner */}
          <div className="rounded-2xl backdrop-blur-2xl p-6 mb-6" style={glassCard}>
            <div className="flex items-center gap-2 mb-3">
              <ScanBarcode className="w-5 h-5 text-gray-300" />
              <label className="text-sm font-medium text-white/80">Quick Scan</label>
            </div>
            <form onSubmit={handleBarcodeSubmit} className="flex gap-3">
              <input type="text" value={barcodeInput} onChange={(e) => setBarcodeInput(e.target.value)}
                placeholder="Scan barcode..." autoComplete="off"
                className="flex-1 px-4 py-4 rounded-lg bg-white/5 border border-white/10 text-white text-lg placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-gray-700/50" />
              <button type="submit" disabled={!barcodeInput.trim()}
                className="px-8 py-4 rounded-lg font-medium hover:bg-white/10 active:scale-95 disabled:opacity-30 transition-all" style={glassCard}>
                <span className="text-white text-lg">Go</span>
              </button>
            </form>
            {barcodeError && <p className="text-red-400 text-sm mt-2">{barcodeError}</p>}
          </div>

          {/* Inventory + Side Checkout */}
          <div className="flex gap-4 mb-4">
            {/* Toner rows */}
            <div className="flex-1 space-y-2">
              {filteredInventory.map((item) => {
                const qty = quantities[item.id] || 0;
                const available = item.quantity;
                const remaining = available - qty;
                const cs = getColorStyle(item.color);
                const isYellow = item.color.toLowerCase() === "yellow";
                const ringColor = item.color.toLowerCase() === "cyan" ? "ring-cyan-500/40 bg-cyan-500/5"
                  : item.color.toLowerCase() === "magenta" ? "ring-pink-500/40 bg-pink-500/5"
                  : isYellow ? "ring-yellow-500/40 bg-yellow-500/5"
                  : "ring-gray-500/40 bg-gray-500/5";
                return (
                  <div key={item.id} className={`rounded-xl backdrop-blur-2xl px-4 py-3 flex items-center justify-between transition-all ${qty > 0 ? `ring-2 ${ringColor}` : ""} ${available === 0 ? "opacity-50" : ""} ${getColorClass(item.color)}`}>
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="min-w-0">
                        <span className={`text-base font-semibold ${cs.text}`}>{item.color}</span>
                        {item.partNumber && <span className="text-xs text-white/40 ml-2">{item.partNumber}</span>}
                        {qty > 0 && (
                          <div className="text-xs mt-0.5">
                            <span className="text-white/40">Stock: {available}</span>
                            <span className={`${cs.text} font-bold mx-1`}>→</span>
                            <span className={`font-bold ${remaining < 3 ? "text-red-400" : "text-emerald-400"}`}>{remaining}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {qty === 0 && (
                        <div className={`text-lg font-bold mr-1 ${available < 3 ? "text-red-400" : "text-white/60"}`}>{available}</div>
                      )}
                      {qty > 0 && (
                        <button onClick={() => resetQuantity(item.id)}
                          className={`flex items-center gap-2 px-4 py-2 rounded-lg active:scale-95 transition-all ${cs.bg} border ${cs.border}`}>
                          <span className={`${cs.text} font-black text-lg`}>-{qty}</span>
                          <span className="text-white/50 text-xs">undo</span>
                        </button>
                      )}
                      <button onClick={() => handleAddOne(item.id)} disabled={available === 0 || qty >= available}
                        className="p-3 rounded-lg backdrop-blur-md hover:bg-gray-800/40 active:scale-90 disabled:opacity-30 transition-all"
                        style={{ background: "rgba(128,128,128,0.15)", border: "1px solid rgba(128,128,128,0.3)" }}>
                        <Plus className="w-6 h-6 text-gray-300" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Vertical side checkout button */}
            <button onClick={handleSubmit} disabled={totalItems === 0 || submitting}
              className="flex flex-col items-center justify-center gap-2 px-4 py-6 rounded-2xl backdrop-blur-2xl active:scale-[0.97] transition-all disabled:opacity-30"
              style={{
                background: totalItems > 0 ? (success ? "rgba(52,211,153,0.2)" : "rgba(52,211,153,0.12)") : "rgba(128,128,128,0.08)",
                border: totalItems > 0 ? "1px solid rgba(52,211,153,0.4)" : "1px solid rgba(128,128,128,0.2)",
                minWidth: "80px",
              }}>
              {submitting ? (
                <Loader2 className="w-7 h-7 text-emerald-400 animate-spin" />
              ) : success ? (
                <Check className="w-7 h-7 text-emerald-400" />
              ) : (
                <PackageMinus className={`w-7 h-7 ${totalItems > 0 ? "text-emerald-400" : "text-white/30"}`} />
              )}
              <span className={`text-xs font-bold text-center leading-tight ${totalItems > 0 ? "text-emerald-400" : "text-white/30"}`}>
                {submitting ? "..." : success ? "Done!" : totalItems > 0 ? `Check\nOut\n${totalItems}` : "Check\nOut"}
              </span>
            </button>
          </div>

          {/* Notes */}
          <div className="rounded-xl backdrop-blur-2xl p-4 mb-4" style={glassCardSubtle}>
            <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (optional)"
              className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white text-base placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-red-900/50" />
          </div>

          {error && (
            <div className="rounded-xl p-4 mb-6" style={{ background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.3)" }}>
              <p className="text-red-400 text-center">{error}</p>
            </div>
          )}

          <button onClick={handleSubmit} disabled={totalItems === 0 || submitting}
            className="w-full py-5 rounded-2xl font-semibold text-xl backdrop-blur-2xl active:scale-[0.98] transition-all disabled:opacity-50"
            style={{ background: success ? "rgba(64,64,64,0.4)" : "rgba(64,64,64,0.25)", border: "1px solid rgba(128,128,128,0.4)", boxShadow: "0 4px 16px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.1)" }}>
            {submitting ? <span className="flex items-center justify-center gap-2 text-white"><Loader2 className="w-6 h-6 animate-spin" />Checking Out...</span>
              : success ? <span className="flex items-center justify-center gap-2 text-gray-300"><Check className="w-6 h-6" />Checked Out!</span>
              : <span className="text-white">{totalItems > 0 ? `Check Out ${totalItems} Item${totalItems > 1 ? "s" : ""}` : "Select Items to Check Out"}</span>}
          </button>
        </>
      )}
    </PageLayout>
  );
}
