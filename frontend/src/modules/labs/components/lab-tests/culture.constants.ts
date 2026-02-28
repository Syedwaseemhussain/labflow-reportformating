// culture.constants.ts
import { AntibioticItem } from './culture.types';

export const ANTIBIOTIC_CATEGORIES = [
    'Aminoglycosides', 'Quinolones', 'Carbapenems',
    'Cephems (oral)', 'Cephems (parenteral)', 'Penicillins',
    'Macrolides', 'Lincosamides', 'Glycopeptides',
    'Tetracyclines', 'Combinations', 'Miscellaneous',
] as const;

export const SPECIMEN_TYPES = [
    "Mid-Stream Urine (MSU)", "Blood Culture", "Wound Swab",
    "Sputum", "CSF (Cerebrospinal Fluid)", "Throat Swab",
    "Pus Swab", "Vaginal Swab", "Pleural Fluid", "Stool",
    "Nail Scraping", "Eye Swab", "HVS (High Vaginal Swab)",
    "Ear Swab", "Nasal Swab",
] as const;

export const ANTIBIOTIC_PANELS: Record<string, AntibioticItem[]> = {
    urine: [
        { id: 'u1', name: 'Amoxicillin', category: 'Penicillins', route: 'Oral, IV' },
        { id: 'u2', name: 'Nitrofurantoin', category: 'Miscellaneous', route: 'Oral' },
        { id: 'u3', name: 'Ciprofloxacin', category: 'Quinolones', brandName: 'Ciproxin', route: 'Oral, IV' },
        { id: 'u4', name: 'Ceftriaxone', category: 'Cephems (parenteral)', brandName: 'Rocephin', route: 'IM,IV' },
        { id: 'u5', name: 'Cotrimoxazole', category: 'Combinations', brandName: 'Septran', route: 'Oral' },
        { id: 'u6', name: 'Meropenem', category: 'Carbapenems', brandName: 'Meronem', route: 'IV' },
        { id: 'u7', name: 'Amikacin', category: 'Aminoglycosides', brandName: 'Amikan', route: 'IM,IV,Topical' },
        { id: 'u8', name: 'Norfloxacin', category: 'Quinolones', route: 'Oral' },
    ],
    wound: [
        { id: 'w1', name: 'Vancomycin', category: 'Glycopeptides', route: 'IV' },
        { id: 'w2', name: 'Clindamycin', category: 'Lincosamides', brandName: 'Cleocin', route: 'Oral,IM,IV,Topical' },
        { id: 'w3', name: 'Gentamicin', category: 'Aminoglycosides', route: 'IM,IV' },
        { id: 'w4', name: 'Linezolid', category: 'Miscellaneous', route: 'Oral,IV' },
        { id: 'w5', name: 'Rifampicin', category: 'Miscellaneous', route: 'Oral' },
        { id: 'w6', name: 'Cefazolin', category: 'Cephems (oral)', route: 'IM,IV' },
        { id: 'w7', name: 'Amoxiclav', category: 'Combinations', route: 'Oral' },
    ],
    blood: [
        { id: 'b1', name: 'Meropenem', category: 'Carbapenems', brandName: 'Meronem', route: 'IV' },
        { id: 'b2', name: 'Pip-Tazobactam', category: 'Combinations', brandName: 'Tazocin', route: 'IV' },
        { id: 'b3', name: 'Vancomycin', category: 'Glycopeptides', route: 'IV' },
        { id: 'b4', name: 'Ceftazidime', category: 'Cephems (parenteral)', brandName: 'Fortum', route: 'IM,IV' },
        { id: 'b5', name: 'Amikacin', category: 'Aminoglycosides', brandName: 'Amikan', route: 'IM,IV' },
        { id: 'b6', name: 'Cefepime', category: 'Cephems (parenteral)', route: 'IM,IV' },
    ],
    sputum: [
        { id: 's1', name: 'Azithromycin', category: 'Macrolides', route: 'Oral,IV' },
        { id: 's2', name: 'Levofloxacin', category: 'Quinolones', route: 'Oral,IV' },
        { id: 's3', name: 'Amoxiclav', category: 'Combinations', route: 'Oral' },
        { id: 's4', name: 'Cefuroxime', category: 'Cephems (oral)', route: 'Oral,IM,IV' },
        { id: 's5', name: 'Meropenem', category: 'Carbapenems', brandName: 'Meronem', route: 'IV' },
        { id: 's6', name: 'Pip-Tazobactam', category: 'Combinations', route: 'IV' },
    ],
    stool: [
        { id: 'st1', name: 'Ciprofloxacin', category: 'Quinolones', brandName: 'Ciproxin', route: 'Oral, IV' },
        { id: 'st2', name: 'Azithromycin', category: 'Macrolides', route: 'Oral' },
        { id: 'st3', name: 'Cotrimoxazole', category: 'Combinations', brandName: 'Septran', route: 'Oral' },
        { id: 'st4', name: 'Ampicillin', category: 'Penicillins', route: 'Oral,IM,IV' },
    ],
};