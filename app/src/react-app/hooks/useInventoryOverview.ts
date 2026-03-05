import { useState, useEffect } from "react";

export interface ColorTotal {
  color: string;
  total: number;
}

export interface LowStockItem {
  id: number;
  color: string;
  modelCompatibility: string;
  quantity: number;
  partNumber: string | null;
}

export interface Transaction {
  id: number;
  transactionType: string;
  quantity: number;
  notes: string | null;
  createdAt: string;
  color: string;
  modelCompatibility: string;
  copierName: string | null;
}

export interface InventoryOverview {
  colorTotals: ColorTotal[];
  lowStock: LowStockItem[];
  recentTransactions: Transaction[];
}

export function useInventoryOverview() {
  const [overview, setOverview] = useState<InventoryOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchOverview();
  }, []);

  const fetchOverview = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/inventory/overview");
      if (!response.ok) {
        throw new Error("Failed to fetch overview");
      }
      const data = await response.json();
      setOverview(data);
      setError(null);
    } catch (err) {
      console.error("Error fetching overview:", err);
      setError("Failed to load overview");
    } finally {
      setLoading(false);
    }
  };

  return {
    overview,
    loading,
    error,
    refetch: fetchOverview,
  };
}
