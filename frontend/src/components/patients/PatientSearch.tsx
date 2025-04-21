import { useEffect, useState } from "react";
import { Search, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import axios from "axios";
import { useAuth } from "@/contexts/AuthContext";
import { API_BASE_URL } from "@/lib/constants";
import { debounce } from "@/lib/utils";

interface PatientSearchProps {
  onSearch: (searchTerm: string) => void;
  onSelectPatient?: (patient: any | null) => void;
  placeholder?: string;
}

export function PatientSearch({
  onSearch,
  onSelectPatient,
  placeholder = "Search patients...",
}: PatientSearchProps) {
  const { token } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [filtered, setFiltered] = useState<any[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);

  const fetchSuggestions = async (term: string) => {
    if (!term) return;
    try {
      const res = await axios.get(`${API_BASE_URL}/patients/suggestions?q=${term}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setSuggestions(res.data);
    } catch (err) {
      console.error("❌ Failed to fetch suggestions", err);
      setSuggestions([]);
    }
  };

  const debouncedFetch = debounce(fetchSuggestions, 300);

  useEffect(() => {
    if (!searchTerm) {
      setFiltered([]);
      setShowDropdown(false);
      return;
    }
    debouncedFetch(searchTerm);
  }, [searchTerm]);

  useEffect(() => {
    if (!searchTerm) return;
    const lower = searchTerm.toLowerCase();
    const filtered = suggestions.filter(
      (sug) =>
        sug.contactNumber?.toLowerCase().startsWith(lower) ||
        sug.patientId?.toLowerCase().startsWith(lower) ||
        sug.fullName?.toLowerCase().includes(lower)
    );
    setFiltered(filtered);
    setShowDropdown(true);
  }, [suggestions, searchTerm]);

  const handleSelect = (patient: any | null) => {
    setShowDropdown(false);
    setSearchTerm("");
    onSelectPatient?.(patient);
  };

  return (
    <div className="relative w-full max-w-md">
      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
      <Input
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="pl-10"
        placeholder={placeholder}
        onFocus={() => setShowDropdown(true)}
      />

      {showDropdown && (
        <div className="absolute z-50 w-full bg-white border rounded shadow-md mt-1 max-h-60 overflow-auto">
          {filtered.length > 0 ? (
            filtered.map((p: any) => (
              <div
                key={p._id}
                className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                onClick={() => handleSelect(p)}
              >
                {p.fullName} ({p.patientId}) — {p.contactNumber}
              </div>
            ))
          ) : (
            <div
              className="px-4 py-2 text-muted-foreground flex items-center gap-2 cursor-pointer hover:bg-gray-100"
              onClick={() => handleSelect(null)}
            >
              <Plus size={16} className="text-purple-500" />
              No patient found. Click to register new.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
