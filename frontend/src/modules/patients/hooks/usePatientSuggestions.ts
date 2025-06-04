import { useState, useEffect } from "react";
import axios from "axios";
import { API_BASE_URL } from "@/lib/constants";
import { useAuth } from "@/contexts/AuthContext";

export const usePatientSuggestions = (query: string) => {
  const { token } = useAuth();
  const [results, setResults] = useState([]);

  useEffect(() => {
    if (!query) return;

    const fetch = async () => {
      const res = await axios.get(`${API_BASE_URL}/patients/suggest?q=${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setResults(res.data);
    };

    fetch();
  }, [query]);

  return results;
};
