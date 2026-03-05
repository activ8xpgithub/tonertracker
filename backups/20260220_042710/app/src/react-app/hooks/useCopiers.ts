import { useState, useEffect } from "react";
import { Copier } from "@/data/copiers";

export function useCopiers() {
  const [copiers, setCopiers] = useState<Copier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCopiers();
  }, []);

  const fetchCopiers = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/copiers");
      if (!response.ok) {
        throw new Error("Failed to fetch copiers");
      }
      const data = await response.json();
      setCopiers(data);
      setError(null);
    } catch (err) {
      console.error("Error fetching copiers:", err);
      setError("Failed to load copiers");
    } finally {
      setLoading(false);
    }
  };

  const updateTonerLevel = async (copierId: number, color: string, level: number) => {
    try {
      const response = await fetch(`/api/toners/${copierId}/${color}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ level }),
      });

      if (!response.ok) {
        throw new Error("Failed to update toner level");
      }

      // Update local state
      setCopiers((prev) =>
        prev.map((copier) => {
          if (copier.id === copierId) {
            return {
              ...copier,
              toners: copier.toners.map((toner) =>
                toner.color === color ? { ...toner, level } : toner
              ),
            };
          }
          return copier;
        })
      );
    } catch (err) {
      console.error("Error updating toner level:", err);
      throw err;
    }
  };

  return { copiers, loading, error, updateTonerLevel, refetch: fetchCopiers };
}
