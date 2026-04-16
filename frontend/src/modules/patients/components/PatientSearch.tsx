// =====================================================
// FILE: PatientSearch.tsx (PRODUCTION-READY VERSION)
// =====================================================

import { useEffect, useState, useCallback, useMemo } from "react";
import { Search, Plus, AlertCircle, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import axios from "axios";
import { useAuth } from "@/contexts/AuthContext";
import { API_BASE_URL } from "@/lib/constants";
import { debounce, getPatientAgeLabel } from "@/lib/utils";
import { apiClient } from "@/lib/api";

interface Patient {
  _id: string;
  patientId: string;
  fullName: string;
  contactNumber?: string;
  idNumber?: string;
  dateOfBirth?: string;
  birthYear?: number;
  age?: string;
  gender?: string;
}

interface PatientSearchProps {
  onSelectPatient?: (patient: Patient | null) => void;
  placeholder?: string;
  autoFocus?: boolean;
}

export function PatientSearch({
  onSelectPatient,
  placeholder = "Search by name, ID, or mobile...",
  autoFocus = false,
}: PatientSearchProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [suggestions, setSuggestions] = useState<Patient[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // =====================================================
  // FETCH SUGGESTIONS WITH PROPER AUTH
  // =====================================================
  const fetchSuggestions = useCallback(
    async (term: string) => {
      if (!term || term.length < 2) {
        setSuggestions([]);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const res = await apiClient.get(
          `/patients/suggestions?q=${term}`
        );

        setSuggestions(res.data || []);
      } catch (err: any) {
        console.error("❌ Failed to fetch suggestions", err);
        setSuggestions([]);

        if (err.response?.status === 401) {
          setError("Session expired. Please login again.");
        } else if (err.response?.status === 403) {
          setError("You don't have permission to search patients.");
        } else {
          setError("Failed to search patients. Please try again.");
        }
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // ✅ Memoize debounced function to prevent recreation
  const debouncedFetch = useMemo(
    () => debounce(fetchSuggestions, 300),
    [fetchSuggestions]
  );

  // =====================================================
  // SEARCH EFFECT
  // =====================================================
  useEffect(() => {
    if (!searchTerm || searchTerm.length < 2) {
      setSuggestions([]);
      setShowDropdown(false);
      setError(null);
      return;
    }

    debouncedFetch(searchTerm);
  }, [searchTerm, debouncedFetch]);

  // =====================================================
  // PATIENT SELECTION HANDLER
  // =====================================================
  const handleSelect = (patient: Patient | null) => {
    setShowDropdown(false);
    setSearchTerm("");
    setSuggestions([]);
    setError(null);
    onSelectPatient?.(patient);
  };

  // =====================================================
  // RENDER PATIENT ITEM WITH SAFETY INDICATORS
  // =====================================================
  const renderPatientItem = (patient: Patient) => {
    const hasMobile = patient.contactNumber && patient.contactNumber.trim().length > 0;
    const hasId = patient.idNumber && patient.idNumber.trim().length > 0;

    return (
      <div
        key={patient._id}
        className={`px-4 py-3 hover:bg-gray-100 cursor-pointer border-b last:border-b-0 ${!hasMobile ? 'bg-yellow-50 hover:bg-yellow-100' : ''
          }`}
        onClick={() => handleSelect(patient)}
      >
        {/* Main Info Row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-medium truncate">{patient.fullName}</span>
              <span className="text-xs text-muted-foreground shrink-0">
                ({patient.patientId})
              </span>
            </div>
          </div>

          {/* Mobile Number or Warning */}
          {hasMobile ? (
            <span className="text-sm text-green-700 shrink-0">
              📱 {patient.contactNumber}
            </span>
          ) : (
            <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-300 shrink-0">
              ⚠️ No Mobile
            </Badge>
          )}
        </div>

        {/* Additional Info Row */}
        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
          {<span>Age: {getPatientAgeLabel(patient)}</span>}
          {patient.gender && (
            <span>
              {patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1)}
            </span>
          )}
          {hasId && <span>ID: {patient.idNumber}</span>}
        </div>

        {/* Warning for No Mobile */}
        {!hasMobile && (
          <div className="mt-2 text-xs text-yellow-700">
            ⚠️ Verify identity carefully - No contact number on file
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="relative w-full max-w-md">
      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 pr-10"
          placeholder={placeholder}
          onFocus={() => setShowDropdown(true)}
          onBlur={() => {
            // Delay to allow click on dropdown items
            setTimeout(() => setShowDropdown(false), 200);
          }}
          autoFocus={autoFocus}
        />
        {isLoading && (
          <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
        )}
      </div>

      {/* Dropdown */}
      {showDropdown && searchTerm.length >= 2 && (
        <div className="absolute z-50 w-full bg-white border rounded-lg shadow-lg mt-1 max-h-96 overflow-auto">
          {/* Error State */}
          {error && (
            <div className="px-4 py-3 text-sm text-red-600 bg-red-50 border-b flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              {error}
            </div>
          )}

          {/* Loading State */}
          {isLoading && !error && (
            <div className="px-4 py-8 text-center text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2" />
              <p className="text-sm">Searching patients...</p>
            </div>
          )}

          {/* Results */}
          {!isLoading && !error && suggestions.length > 0 && (
            <>
              {suggestions.map(renderPatientItem)}
            </>
          )}

          {/* No Results */}
          {!isLoading && !error && suggestions.length === 0 && (
            <div
              className="px-4 py-6 text-center text-muted-foreground flex flex-col items-center gap-2 cursor-pointer hover:bg-gray-50"
              onClick={() => handleSelect(null)}
            >
              <Plus size={24} className="text-purple-500" />
              <div>
                <p className="font-medium">No patient found</p>
                <p className="text-xs mt-1">Click to register new patient</p>
              </div>
            </div>
          )}

          {/* Minimum Search Length Warning */}
          {searchTerm.length < 2 && (
            <div className="px-4 py-3 text-sm text-muted-foreground text-center">
              Type at least 2 characters to search
            </div>
          )}
        </div>
      )}
    </div>
  );
}