import { useState, useEffect, useRef } from "react";
import { PackagePlus, Plus, Minus, Check, Loader2, ArrowRight, Star, ChevronUp, ChevronDown, Scan, Search } from "lucide-react";
import { useInventory } from "@/react-app/hooks/useInventory";
import { useCopiers } from "@/react-app/hooks/useCopiers";
import PageLayout from "@/react-app/components/PageLayout";
import { getColorClass, modelsMatch, glassCard, glassCardSubtle } from "@/react-app/lib/utils";

export default function CheckIn() {
  const { inventory, loading, checkIn } = useInventory();
  const { copiers, loading: copiersLoading } = useCopiers();
  const [selectedModel, setSelectedModel] = useState<string | null>(null);
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [commonModels, setCommonModels] = useState<string[]>([]);
  const [barcodeInput, setBarcodeInput] = useState("");
  const [barcodeError, setBarcodeError] = useState<string | null>(null);
  const [copierSearch, setCopierSearch] = useState("");
  const barcodeInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/settings/common-models").then((r) => r.json()).then((d) => setCommonModels(d.models)).catch(console.error);
  }, []);

  const inventoryByModel = inventory.reduce((acc, item) => {
    (acc[item.modelCompatibility] ??= []).push(item);
    return acc;
  }, {} as Record<string, typeof inventory>);

  const allModelNames = Array.from(new Set([...Object.keys(inventoryByModel), ...copiers.map((c) => c.model)])).sort();
  const otherModels = allModelNames.filter((m) => !commonModels.includes(m));

  const getInventoryForModel = (model: string) =>
    inventoryByModel[model] || Object.entries(inventoryByModel).find(([k]) => modelsMatch(k, model))?.[1] || [];

  // Count copiers using fuzzy match so "taskalfa 5002i" matches "kyocera 5002i" etc.
  const countCopiersForModel = (model: string) =>
    copiers.filter((c) => modelsMatch(c.model, model)).length;

  const handleQuantityChange = (id: number, delta: number) => {
    setQuantities((prev) => {
      const val = Math.max(0, (prev[id] || 0) + delta);
      if (val === 0) { const { [id]: _, ...rest } = prev; return rest; }
      return { ...prev, [id]: val };
    });
  };

  const handleSubmit = async () => {
    const items = Object.entries(quantities).filter(([_, q]) => q > 0);
    if (!items.length) return;
    try {
      setSubmitting(true);
      for (const [id, qty] of items) await checkIn(parseInt(id), qty, notes || undefined);
      setSuccess(true);
      setQuantities({}); setNotes(""); setSelectedModel(null);
      setTimeout(() => setSuccess(false), 3000);
    } catch (e) { console.error("Failed to check in:", e); }
    finally { setSubmitting(false); }
  };

  const totalItems = Object.values(quantities).reduce((s, q) => s + q, 0);

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;
    const match = inventory.find((i) => i.barcode?.toLowerCase() === barcodeInput.trim().toLowerCase() || i.barcode2?.toLowerCase() === barcodeInput.trim().toLowerCase());
    if (match) {
      setSelectedModel(match.modelCompatibility);
      setQuantities({ [match.id]: 1 });
      setBarcodeInput(""); setBarcodeError(null);
    } else {
      setBarcodeError("Barcode not found");
      setTimeout(() => setBarcodeError(null), 3000);
    }
  };

  const moveModel = async (index: number, dir: "up" | "down") => {
    const newIdx = dir === "up" ? index - 1 : index + 1;
    if (newIdx < 0 || newIdx >= commonModels.length) return;
    const arr = [...commonModels];
    [arr[index], arr[newIdx]] = [arr[newIdx], arr[index]];
    setCommonModels(arr);
    try { await fetch("/api/settings/common-models", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ models: arr }) }); } catch {}
  };

  // Search: filter copiers by name/model/IP, then select their model
  const searchResults = copierSearch.trim()
    ? copiers.filter((c) => {
        const q = copierSearch.toLowerCase();
        return c.name.toLowerCase().includes(q) || c.model.toLowerCase().includes(q) || (c.ipAddress || "").toLowerCase().includes(q);
      })
    : [];

  return (
    <PageLayout
      title="Check In Toner"
      subtitle={selectedModel || "Select copier model"}
      icon={<PackagePlus className="w-8 h-8 text-gray-400" />}
      onBack={selectedModel ? () => { setSelectedModel(null); setQuantities({}); setCopierSearch(""); } : undefined}
      backLabel={selectedModel ? "Back to Models" : "Home"}
    >
      {selectedModel && (
        <div className="mb-6 rounded-xl backdrop-blur-2xl p-4" style={glassCard}>
          <p className="text-sm text-white/80">
            You have <span className="font-bold text-white">{countCopiersForModel(selectedModel)}</span> {selectedModel} device{countCopiersForModel(selectedModel) !== 1 ? "s" : ""}
          </p>
        </div>
      )}

      {loading || copiersLoading ? (
        <div className="flex items-center justify-center py-20"><Loader2 className="w-12 h-12 text-gray-400 animate-spin" /></div>
      ) : !selectedModel ? (
        <>
          {/* Search */}
          <div className="mb-6">
            <div className="relative mb-3">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
              <input
                type="text"
                value={copierSearch}
                onChange={(e) => setCopierSearch(e.target.value)}
                placeholder="Search by device name, model, or IP..."
                className="w-full pl-12 pr-4 py-4 rounded-2xl backdrop-blur-2xl text-white text-lg bg-white/5 border border-white/10 placeholder-white/30 focus:outline-none focus:border-white/30"
              />
            </div>
            {copierSearch.trim() && (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {searchResults.map((c) => (
                  <button key={c.id} onClick={() => { setSelectedModel(c.model); setCopierSearch(""); }}
                    className="w-full text-left px-4 py-3 rounded-xl bg-white/3 border border-white/5 hover:bg-white/5 active:scale-[0.98] transition-all">
                    <div className="text-white font-medium">{c.name}</div>
                    <div className="text-sm text-white/50">{c.model}{c.ipAddress ? ` • ${c.ipAddress}` : ""}</div>
                  </button>
                ))}
                {searchResults.length === 0 && (
                  <p className="text-white/30 text-sm text-center py-3">No devices found</p>
                )}
              </div>
            )}
          </div>

          {/* Barcode Scanner */}
          {!copierSearch.trim() && (
            <div className="mb-8 rounded-2xl backdrop-blur-2xl p-6" style={glassCard}>
              <div className="flex items-center gap-2 mb-3">
                <Scan className="w-5 h-5 text-gray-300" />
                <label className="text-sm font-medium text-white/80">Scan Barcode</label>
              </div>
              <form onSubmit={handleBarcodeSubmit} className="flex gap-3">
                <input ref={barcodeInputRef} type="text" value={barcodeInput} onChange={(e) => setBarcodeInput(e.target.value)}
                  placeholder="Click here, then scan barcode..." autoComplete="off"
                  className="flex-1 px-4 py-4 rounded-lg bg-white/5 border border-white/10 text-white text-lg placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-gray-700/50" />
                <button type="submit" disabled={!barcodeInput.trim()}
                  className="px-8 py-4 rounded-lg font-medium backdrop-blur-md hover:bg-white/10 active:scale-95 disabled:opacity-30 transition-all"
                  style={glassCard}><span className="text-white text-lg">Go</span></button>
              </form>
              {barcodeError && <p className="text-red-400 text-sm mt-2">{barcodeError}</p>}
            </div>
          )}

          {/* Common Models */}
          {!copierSearch.trim() && (
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-4">
                <Star className="w-5 h-5 text-yellow-500/80" />
                <h2 className="text-lg font-semibold text-white/80">Most Common</h2>
              </div>
              <div className="space-y-4">
                {commonModels.map((model, i) => (
                  <div key={model} className="rounded-2xl backdrop-blur-2xl overflow-hidden" style={glassCard}>
                    <div className="flex items-center gap-3 p-5">
                      <div className="flex flex-col gap-1">
                        <button onClick={() => moveModel(i, "up")} disabled={i === 0} className="p-2 rounded-lg bg-white/5 hover:bg-white/10 active:scale-90 disabled:opacity-20 transition-all">
                          <ChevronUp className="w-5 h-5 text-white/60" />
                        </button>
                        <button onClick={() => moveModel(i, "down")} disabled={i === commonModels.length - 1} className="p-2 rounded-lg bg-white/5 hover:bg-white/10 active:scale-90 disabled:opacity-20 transition-all">
                          <ChevronDown className="w-5 h-5 text-white/60" />
                        </button>
                      </div>
                      <button onClick={() => setSelectedModel(model)} className="flex-1 flex items-center justify-between text-left py-2 active:scale-[0.98] transition-transform">
                        <div>
                          <h3 className="text-xl font-bold text-white mb-1">{model}</h3>
                          <p className="text-sm text-white/60">{getInventoryForModel(model).length} toners • {countCopiersForModel(model)} devices</p>
                        </div>
                        <ArrowRight className="w-7 h-7 text-white/40" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Other Models */}
          {!copierSearch.trim() && otherModels.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-white/80 mb-4">All Models</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {otherModels.map((model) => (
                  <button key={model} onClick={() => setSelectedModel(model)}
                    className="group rounded-2xl backdrop-blur-2xl p-6 text-left active:scale-95 transition-all" style={glassCardSubtle}>
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-lg font-semibold text-white mb-1">{model}</h3>
                        <p className="text-sm text-white/60">{getInventoryForModel(model).length} toners • {countCopiersForModel(model)} devices</p>
                      </div>
                      <ArrowRight className="w-6 h-6 text-white/40" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          {/* Toner Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            {(inventoryByModel[selectedModel] || getInventoryForModel(selectedModel)).map((item) => {
              const qty = quantities[item.id] || 0;
              return (
                <div key={item.id} className={`rounded-2xl backdrop-blur-2xl p-6 transition-all border ${qty > 0 ? "ring-2 ring-white/30" : ""} ${getColorClass(item.color)}`}>
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-white">{item.color}</h3>
                      {item.partNumber && <p className="text-sm text-white/60 mt-1">{item.partNumber}</p>}
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-white/40">In Stock</div>
                      <div className="text-lg font-bold text-white">{item.quantity}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button onClick={() => handleQuantityChange(item.id, -1)} disabled={qty === 0}
                      className="p-5 rounded-xl backdrop-blur-md hover:bg-white/5 active:scale-90 disabled:opacity-30 transition-all" style={glassCard}>
                      <Minus className="w-10 h-10 text-white" />
                    </button>
                    <div className="flex-1 text-center text-3xl font-bold text-white">{qty > 0 ? `+${qty}` : "—"}</div>
                    <button onClick={() => handleQuantityChange(item.id, 1)}
                      className="p-5 rounded-xl backdrop-blur-md hover:bg-white/10 active:scale-90 transition-all"
                      style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)" }}>
                      <Plus className="w-10 h-10 text-white" />
                    </button>
                  </div>
                </div>
              );
            })}
            {getInventoryForModel(selectedModel).length === 0 && (
              <div className="col-span-full text-center py-10">
                <p className="text-white/40 text-lg mb-4">No toner types set up for this model yet</p>
                <p className="text-white/30 text-sm">Add toner types in Settings → Manage Toner</p>
              </div>
            )}
          </div>

          <div className="rounded-2xl backdrop-blur-2xl p-6 mb-6" style={glassCardSubtle}>
            <label className="block text-sm font-medium text-white/80 mb-2">Notes (optional)</label>
            <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g., Shipment #12345"
              className="w-full px-4 py-4 rounded-lg bg-white/5 border border-white/10 text-white text-lg placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-white/30" />
          </div>

          <button onClick={handleSubmit} disabled={totalItems === 0 || submitting}
            className="w-full py-5 rounded-2xl font-semibold text-xl backdrop-blur-2xl active:scale-[0.98] transition-all disabled:opacity-50"
            style={{ background: success ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)", boxShadow: "0 4px 16px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.15)" }}>
            {submitting ? <span className="flex items-center justify-center gap-2 text-white"><Loader2 className="w-6 h-6 animate-spin" />Checking In...</span>
              : success ? <span className="flex items-center justify-center gap-2 text-white"><Check className="w-6 h-6" />Checked In!</span>
              : <span className="text-white">{totalItems > 0 ? `Check In ${totalItems} Item${totalItems > 1 ? "s" : ""}` : "Select Items to Check In"}</span>}
          </button>
        </>
      )}
    </PageLayout>
  );
}
