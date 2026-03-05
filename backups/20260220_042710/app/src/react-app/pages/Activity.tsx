import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { History, TrendingUp, TrendingDown, Loader2, Package, Printer, Plus, Pencil, Trash2, AlertTriangle, ClipboardList, Clock, CheckCircle2 } from "lucide-react";
import PageLayout from "@/react-app/components/PageLayout";
import { glassCard, getColorStyle } from "@/react-app/lib/utils";
import { BrandLogo } from "@/react-app/lib/brandLogos";

interface TonerTx {
  id: number;
  transactionType: string;
  quantity: number;
  notes: string | null;
  createdAt: string;
  color: string;
  modelCompatibility: string;
  copierName: string | null;
  copierModel: string | null;
  copierManufacturer: string | null;
  copierId: number | null;
}

interface DeviceLogEntry {
  id: number;
  action: string;
  deviceName: string;
  model: string;
  details: string | null;
  createdAt: string;
}

interface WorkOrderEntry {
  id: number;
  woNumber: string;
  copierId: number;
  description: string;
  status: string;
  resolution: string | null;
  priority: string;
  serviceProvider: string | null;
  createdAt: string;
  closedAt: string | null;
  copierName: string;
  copierModel: string;
  copierManufacturer: string | null;
}

type Tab = "check-out" | "check-in" | "device" | "workorder";

export default function Activity() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("check-out");
  const [tonerTx, setTonerTx] = useState<TonerTx[]>([]);
  const [tonerLoading, setTonerLoading] = useState(true);
  const [deviceLog, setDeviceLog] = useState<DeviceLogEntry[]>([]);
  const [deviceLoading, setDeviceLoading] = useState(false);
  const [workOrders, setWorkOrders] = useState<WorkOrderEntry[]>([]);
  const [woLoading, setWoLoading] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearing, setClearing] = useState(false);

  const fetchTonerTx = () => {
    setTonerLoading(true);
    fetch("/api/inventory/transactions")
      .then((r) => r.json())
      .then((data) => setTonerTx(Array.isArray(data) ? data : []))
      .catch(() => setTonerTx([]))
      .finally(() => setTonerLoading(false));
  };

  const fetchDeviceLog = () => {
    setDeviceLoading(true);
    fetch("/api/device-log")
      .then((r) => r.json())
      .then((data) => setDeviceLog(Array.isArray(data) ? data : []))
      .catch(() => setDeviceLog([]))
      .finally(() => setDeviceLoading(false));
  };

  const fetchWorkOrders = () => {
    setWoLoading(true);
    fetch("/api/work-orders")
      .then((r) => r.json())
      .then((data) => setWorkOrders(Array.isArray(data) ? data : []))
      .catch(() => setWorkOrders([]))
      .finally(() => setWoLoading(false));
  };

  useEffect(() => {
    fetchTonerTx();
  }, []);

  useEffect(() => {
    if (tab === "device") fetchDeviceLog();
    if (tab === "workorder") fetchWorkOrders();
  }, [tab]);

  const checkOuts = tonerTx.filter((t) => t.transactionType === "check-out");
  const checkIns = tonerTx.filter((t) => t.transactionType === "check-in");

  const handleClear = async () => {
    setClearing(true);
    try {
      if (tab === "check-out" || tab === "check-in") {
        await fetch("/api/inventory/transactions/all", { method: "DELETE" });
        setTonerTx([]);
      } else if (tab === "device") {
        await fetch("/api/device-log/all", { method: "DELETE" });
        setDeviceLog([]);
      }
      setShowClearConfirm(false);
    } catch (e) { console.error(e); }
    finally { setClearing(false); }
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case "added": return <Plus className="w-5 h-5 text-emerald-400" />;
      case "edited": return <Pencil className="w-5 h-5 text-blue-400" />;
      case "deleted": return <Trash2 className="w-5 h-5 text-red-400" />;
      case "service": return <ClipboardList className="w-5 h-5 text-cyan-400" />;
      default: return <Printer className="w-5 h-5 text-white/50" />;
    }
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case "added": return { bg: "bg-emerald-500/15", text: "text-emerald-400" };
      case "edited": return { bg: "bg-blue-500/15", text: "text-blue-400" };
      case "deleted": return { bg: "bg-red-500/15", text: "text-red-400" };
      case "service": return { bg: "bg-cyan-500/15", text: "text-cyan-400" };
      default: return { bg: "bg-white/10", text: "text-white/60" };
    }
  };

  const fmtDate = (d: string) => {
    const dt = new Date(d + (d.endsWith("Z") ? "" : "Z"));
    return dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };
  const fmtTime = (d: string) => {
    const dt = new Date(d + (d.endsWith("Z") ? "" : "Z"));
    return dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const currentList = tab === "check-out" ? checkOuts : tab === "check-in" ? checkIns : tab === "device" ? deviceLog : workOrders;
  const isLoading = (tab === "check-out" || tab === "check-in") ? tonerLoading : tab === "device" ? deviceLoading : woLoading;
  const hasData = currentList.length > 0;

  const renderTonerCard = (tx: TonerTx) => {
    const isIn = tx.transactionType === "check-in";
    const cs = getColorStyle(tx.color);
    return (
      <div key={tx.id} className="rounded-2xl backdrop-blur-xl p-5 flex items-center gap-4" style={glassCard}>
        <div className={`p-3 rounded-xl flex-shrink-0 ${isIn ? "bg-emerald-500/15" : "bg-red-500/15"}`}>
          {isIn ? <TrendingUp className="w-6 h-6 text-emerald-400" /> : <TrendingDown className="w-6 h-6 text-red-400" />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-lg font-bold ${isIn ? "text-emerald-400" : "text-red-400"}`}>{isIn ? "+" : "-"}{tx.quantity}</span>
            <span className={`text-lg font-semibold ${cs.text}`}>{tx.color}</span>
          </div>
          <div className="text-sm text-white/50">{tx.modelCompatibility}</div>
          {tx.copierName && (
            <div className="flex items-center gap-2 mt-1 cursor-pointer" onClick={() => tx.copierId && navigate(`/device/${tx.copierId}`)}>
              {tx.copierManufacturer && <BrandLogo brand={tx.copierManufacturer} className="h-3.5" />}
              <span className="text-sm text-cyan-400/70 hover:text-cyan-300 transition-colors">→ {tx.copierName}</span>
              {tx.copierModel && <span className="text-xs text-white/25">{tx.copierModel}</span>}
            </div>
          )}
          {!tx.copierName && !isIn && (
            <div className="text-sm text-white/20 mt-1 italic">No device assigned</div>
          )}
          {tx.notes && <div className="text-sm text-white/30 italic mt-1">{tx.notes}</div>}
        </div>
        <div className="text-right text-sm text-white/40 flex-shrink-0">
          <div>{fmtDate(tx.createdAt)}</div>
          <div className="text-xs text-white/25">{fmtTime(tx.createdAt)}</div>
        </div>
      </div>
    );
  };

  return (
    <PageLayout title="Recent Activity" subtitle="Transaction history" icon={<History className="w-8 h-8 text-gray-400" />}>
      {/* Tab toggle */}
      <div className="flex gap-1 p-1 rounded-2xl backdrop-blur-xl mb-6" style={{
        background: "rgba(255, 255, 255, 0.04)",
        border: "1px solid rgba(255, 255, 255, 0.1)",
      }}>
        {([
          { key: "check-out" as Tab, icon: TrendingDown, label: "Out", color: "text-red-400" },
          { key: "check-in" as Tab, icon: TrendingUp, label: "In", color: "text-emerald-400" },
          { key: "device" as Tab, icon: Printer, label: "Device", color: "text-white" },
          { key: "workorder" as Tab, icon: ClipboardList, label: "WO", color: "text-cyan-400" },
        ]).map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`flex-1 px-3 py-3 rounded-xl font-medium transition-all flex items-center justify-center gap-1.5 text-sm ${
              tab === t.key ? `bg-white/10 ${t.color}` : "text-white/40 hover:text-white/60"
            }`}>
            <t.icon className="w-4 h-4" />
            {t.label}
            {t.key === "check-out" && <span className="text-xs opacity-60">({checkOuts.length})</span>}
            {t.key === "check-in" && <span className="text-xs opacity-60">({checkIns.length})</span>}
          </button>
        ))}
      </div>

      {/* Check Out Tab */}
      {tab === "check-out" && (
        isLoading ? (
          <div className="flex items-center justify-center py-20"><Loader2 className="w-12 h-12 text-gray-400 animate-spin" /></div>
        ) : !checkOuts.length ? (
          <div className="text-center py-20 text-white/40 text-lg">No check-out transactions yet</div>
        ) : (
          <div className="space-y-3">
            {checkOuts.map(renderTonerCard)}
          </div>
        )
      )}

      {/* Check In Tab */}
      {tab === "check-in" && (
        isLoading ? (
          <div className="flex items-center justify-center py-20"><Loader2 className="w-12 h-12 text-gray-400 animate-spin" /></div>
        ) : !checkIns.length ? (
          <div className="text-center py-20 text-white/40 text-lg">No check-in transactions yet</div>
        ) : (
          <div className="space-y-3">
            {checkIns.map(renderTonerCard)}
          </div>
        )
      )}

      {/* Device Tab */}
      {tab === "device" && (
        isLoading ? (
          <div className="flex items-center justify-center py-20"><Loader2 className="w-12 h-12 text-gray-400 animate-spin" /></div>
        ) : !deviceLog.length ? (
          <div className="text-center py-20 text-white/40 text-lg">No device activity yet</div>
        ) : (
          <div className="space-y-3">
            {deviceLog.map((entry) => {
              const ac = getActionColor(entry.action);
              return (
                <div key={entry.id} className="rounded-2xl backdrop-blur-xl p-5 flex items-center gap-4" style={glassCard}>
                  <div className={`p-3 rounded-xl flex-shrink-0 ${ac.bg}`}>
                    {getActionIcon(entry.action)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-lg font-semibold">
                      <span className={ac.text} style={{ textTransform: "capitalize" }}>{entry.action}</span>
                      <span className="text-white ml-2">{entry.deviceName}</span>
                    </div>
                    <div className="text-sm text-white/50">{entry.model}</div>
                    {entry.details && <div className="text-sm text-white/30 mt-0.5">{entry.details}</div>}
                  </div>
                  <div className="text-right text-sm text-white/40 flex-shrink-0">
                    <div>{fmtDate(entry.createdAt)}</div>
                    <div className="text-xs text-white/25">{fmtTime(entry.createdAt)}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* Work Orders Tab */}
      {tab === "workorder" && (
        isLoading ? (
          <div className="flex items-center justify-center py-20"><Loader2 className="w-12 h-12 text-gray-400 animate-spin" /></div>
        ) : !workOrders.length ? (
          <div className="text-center py-20 text-white/40 text-lg">No work orders yet</div>
        ) : (
          <div className="space-y-3">
            {workOrders.map((wo) => {
              const isOpen = wo.status === "open";
              return (
                <div key={wo.id} className="rounded-2xl backdrop-blur-xl p-5 cursor-pointer active:scale-[0.99] transition-all"
                  style={glassCard} onClick={() => navigate(`/device/${wo.copierId}`)}>
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-xl flex-shrink-0 ${isOpen ? "bg-amber-500/15" : "bg-emerald-500/15"}`}>
                      {isOpen ? <Clock className="w-6 h-6 text-amber-400" /> : <CheckCircle2 className="w-6 h-6 text-emerald-400" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-lg font-bold text-cyan-300 font-mono">{wo.woNumber}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${isOpen ? "bg-amber-500/15 text-amber-400 border border-amber-500/30" : "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"}`}>
                          {wo.status}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${
                          wo.priority === "high" ? "bg-red-500/15 text-red-400 border border-red-500/30" :
                          wo.priority === "low" ? "bg-blue-500/15 text-blue-400 border border-blue-500/30" :
                          "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                        }`}>
                          {wo.priority}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        {wo.copierManufacturer && <BrandLogo brand={wo.copierManufacturer} className="h-4" />}
                        <span className="text-white text-base font-medium">{wo.copierName}</span>
                        <span className="text-white/30 text-sm">{wo.copierModel}</span>
                      </div>
                      <p className="text-sm text-white/50 mt-1 line-clamp-2">{wo.description}</p>
                      {wo.serviceProvider && (
                        <span className="text-xs text-cyan-400/50 mt-1 inline-block">Provider WO#: {wo.serviceProvider}</span>
                      )}
                      {wo.resolution && (
                        <p className="text-sm text-emerald-400/50 mt-1 line-clamp-1">Resolution: {wo.resolution}</p>
                      )}
                    </div>
                    <div className="text-right text-sm text-white/40 flex-shrink-0">
                      <div>{fmtDate(wo.createdAt)}</div>
                      <div className="text-xs text-white/25">{fmtTime(wo.createdAt)}</div>
                      {wo.closedAt && (
                        <div className="text-emerald-400/40 mt-1 text-xs">Closed {fmtDate(wo.closedAt)}</div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* Clear button - only for toner and device tabs */}
      {!isLoading && hasData && tab !== "workorder" && (
        <div className="mt-8 rounded-2xl backdrop-blur-xl p-6" style={{
          background: "rgba(239, 68, 68, 0.05)",
          border: "1px solid rgba(239, 68, 68, 0.15)",
        }}>
          <button onClick={() => setShowClearConfirm(true)}
            className="w-full flex items-center justify-center gap-3 px-6 py-4 rounded-xl font-semibold text-lg active:scale-95 transition-all"
            style={{ background: "rgba(239, 68, 68, 0.15)", border: "1px solid rgba(239, 68, 68, 0.3)" }}>
            <Trash2 className="w-5 h-5 text-red-400" />
            <span className="text-red-400">Clear {tab === "check-out" || tab === "check-in" ? "All Toner" : "Device"} Activity</span>
          </button>
        </div>
      )}

      {/* Confirm modal */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowClearConfirm(false)} />
          <div className="relative w-full max-w-md rounded-2xl backdrop-blur-2xl p-8"
            style={{ background: "rgba(30, 30, 30, 0.95)", border: "1px solid rgba(239, 68, 68, 0.3)", boxShadow: "0 20px 60px rgba(0, 0, 0, 0.6)" }}>
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 rounded-xl bg-red-500/20">
                <AlertTriangle className="w-8 h-8 text-red-400" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">Clear {tab === "check-out" || tab === "check-in" ? "Toner" : "Device"} Activity?</h3>
                <p className="text-white/60 text-sm">This cannot be undone</p>
              </div>
            </div>
            <p className="text-white/70 mb-8">
              {(tab === "check-out" || tab === "check-in")
                ? "All toner check-in and check-out history will be permanently deleted. Inventory quantities will not be affected."
                : "All device add/edit/delete history will be permanently deleted."}
            </p>
            <div className="flex gap-4">
              <button onClick={() => setShowClearConfirm(false)}
                className="flex-1 py-4 rounded-xl font-semibold text-lg active:scale-95 transition-all"
                style={{ background: "rgba(255, 255, 255, 0.08)", border: "1px solid rgba(255, 255, 255, 0.15)" }}>
                <span className="text-white">Cancel</span>
              </button>
              <button onClick={handleClear} disabled={clearing}
                className="flex-1 py-4 rounded-xl font-semibold text-lg active:scale-95 transition-all disabled:opacity-50"
                style={{ background: "rgba(239, 68, 68, 0.25)", border: "1px solid rgba(239, 68, 68, 0.5)" }}>
                <span className="text-red-400">{clearing ? "Clearing..." : "Yes, Clear All"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </PageLayout>
  );
}
