import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { apiClient } from "@/lib/api";

export interface BankCard {
  _id: string;
  bankName: string;
  discountPercentage: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export const useBankCards = () => {
  const { user } = useAuth();
  const [cards, setCards] = useState<BankCard[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCards = async () => {
    try {
      const res = await apiClient.get("invoice/bank-cards");
      //const data = Array.isArray(res.data) ? res.data : [];
      setCards(res.data);
    } catch (err) {
      console.error("Error fetching bank cards:", err);
      setCards([]); // fallback
    } finally {
      setLoading(false);
    }
  };

  const addCard = async (data: Omit<BankCard, "_id" | "isActive">) => {
    await apiClient.post("invoice/bank-cards", data);
    fetchCards(); // Refresh after add
  };

  const toggleCard = async (id: string) => {
    await apiClient.patch(`invoice/bank-cards/${id}/toggle`, {},);
    fetchCards(); // Refresh after toggle
  };

  const updateCard = async (id: string, data: Partial<BankCard>) => {
    await apiClient.patch(`invoice/bank-cards/${id}`, data, {
    });
    fetchCards();
  };


  useEffect(() => {
    if (user) fetchCards();
  }, [user]);

  return {
    cards: cards ?? [],
    loading,
    addCard,
    toggleCard,
     updateCard,
  };
};
