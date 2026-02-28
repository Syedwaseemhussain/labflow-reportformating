export interface AntibioticItem {
    id?: string;              // unique ID for React keys
    name: string;            // antibiotic name (e.g., "AMIKACIN")
    category?: string;        // category (e.g., "Aminoglycosides")
    brandName?: string;      // optional brand (e.g., "Amikan")
    route?: string;          // optional route (e.g., "IM, IV, Topical")
}

export interface CultureProtocolDefaults {
    conditions: string;      // "Aerobic", "Anaerobic", etc.
    incubationTemp: number;  // 37
    incubationHours: number; // 48
    media: string;           // "CLED", "Blood Agar", etc.
}