import { useState, useEffect } from "react";

export interface InventoryItem {
  id: number;
  color: string;
  modelCompatibility: string;
  quantity: number;
  partNumber: string | null;
  barcode: string | null;
  barcode2: string | null;
  lastCheckoutDate: string | null;
}

export function useInventory() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [copierCounts, setCopierCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchInventory();
  }, []);

  const fetchInventory = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/inventory");
      if (!response.ok) {
        throw new Error("Failed to fetch inventory");
      }
      const data = await response.json();
      setInventory(data.inventory || data);
      setCopierCounts(data.copierCounts || {});
      setError(null);
    } catch (err) {
      console.error("Error fetching inventory:", err);
      setError("Failed to load inventory");
    } finally {
      setLoading(false);
    }
  };

  const checkIn = async (inventoryId: number, quantity: number, notes?: string) => {
    try {
      const response = await fetch("/api/inventory/check-in", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ inventoryId, quantity, notes }),
      });

      if (!response.ok) {
        throw new Error("Failed to check in inventory");
      }

      // Refresh inventory after check-in
      await fetchInventory();
    } catch (err) {
      console.error("Error checking in inventory:", err);
      throw err;
    }
  };

  const checkOut = async (
    inventoryId: number,
    quantity: number,
    copierId?: number,
    notes?: string
  ) => {
    try {
      const response = await fetch("/api/inventory/check-out", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ inventoryId, quantity, copierId, notes }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to check out inventory");
      }

      // Refresh inventory after check-out
      await fetchInventory();
    } catch (err) {
      console.error("Error checking out inventory:", err);
      throw err;
    }
  };

  return {
    inventory,
    copierCounts,
    loading,
    error,
    checkIn,
    checkOut,
    refetch: fetchInventory,
  };
}
