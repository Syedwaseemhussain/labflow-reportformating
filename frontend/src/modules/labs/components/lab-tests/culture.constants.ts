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

export const ALL_ANTIBIOTICS: AntibioticItem[] = [

    // ---------------- PENICILLINS ----------------
    { id: 'amoxicillin', name: 'Amoxicillin', category: 'Penicillins' },
    { id: 'ampicillin', name: 'Ampicillin', category: 'Penicillins' },
    { id: 'carbenicillin', name: 'Carbenicillin', category: 'Penicillins' },
    { id: 'cloxacillin', name: 'Cloxacillin', category: 'Penicillins' },
    { id: 'dicloxacillin', name: 'Dicloxacillin', category: 'Penicillins' },
    { id: 'methicillin', name: 'Methicillin', category: 'Penicillins' },
    { id: 'nafcillin', name: 'Nafcillin', category: 'Penicillins' },
    { id: 'oxacillin', name: 'Oxacillin', category: 'Penicillins' },
    { id: 'mezlocillin', name: 'Mezlocillin', category: 'Penicillins' },
    { id: 'piperacillin', name: 'Piperacillin', category: 'Penicillins' },

    // ---------------- PENICILLIN COMBINATIONS ----------------
    { id: 'amoxiclav', name: 'Amoxiclav', category: 'Combinations' },
    { id: 'ampicillin-sulbactam', name: 'Ampicillin-Sulbactam', category: 'Combinations' },
    { id: 'piperacillin-tazobactam', name: 'Piperacillin-Tazobactam', category: 'Combinations' },
    { id: 'cefoperazone-sulbactam', name: 'Cefoperazone-Sulbactam', category: 'Combinations' },
    { id: 'cotrimoxazole', name: 'Cotrimoxazole', category: 'Combinations' },

    // ---------------- CEPHALOSPORINS ----------------
    { id: 'cefazolin', name: 'Cefazolin', category: 'Cephems (parenteral)' },
    { id: 'ceftriaxone', name: 'Ceftriaxone', category: 'Cephems (parenteral)' },
    { id: 'ceftazidime', name: 'Ceftazidime', category: 'Cephems (parenteral)' },
    { id: 'cefepime', name: 'Cefepime', category: 'Cephems (parenteral)' },
    { id: 'cefoperazone', name: 'Cefoperazone', category: 'Cephems (parenteral)' },
    { id: 'cefotaxime', name: 'Cefotaxime', category: 'Cephems (parenteral)' },
    { id: 'ceftizoxime', name: 'Ceftizoxime', category: 'Cephems (parenteral)' },
    { id: 'cefoxitin', name: 'Cefoxitin', category: 'Cephems (parenteral)' },
    { id: 'cefamandole', name: 'Cefamandole', category: 'Cephems (parenteral)' },
    { id: 'ceftaroline', name: 'Ceftaroline', category: 'Cephems (parenteral)' },

    // ---------------- ORAL CEPHALOSPORINS ----------------
    { id: 'cefuroxime', name: 'Cefuroxime', category: 'Cephems (oral)' },
    { id: 'cefaclor', name: 'Cefaclor', category: 'Cephems (oral)' },
    { id: 'cefprozil', name: 'Cefprozil', category: 'Cephems (oral)' },
    { id: 'ceftibuten', name: 'Ceftibuten', category: 'Cephems (oral)' },
    { id: 'cephalexin', name: 'Cephalexin', category: 'Cephems (oral)' },
    { id: 'cephradine', name: 'Cephradine', category: 'Cephems (oral)' },
    { id: 'cephalothin', name: 'Cephalothin', category: 'Cephems (oral)' },
    { id: 'cephapirin', name: 'Cephapirin', category: 'Cephems (oral)' },

    // ---------------- AMINOGLYCOSIDES ----------------
    { id: 'amikacin', name: 'Amikacin', category: 'Aminoglycosides' },
    { id: 'gentamicin', name: 'Gentamicin', category: 'Aminoglycosides' },
    { id: 'netilmicin', name: 'Netilmicin', category: 'Aminoglycosides' },
    { id: 'tobramycin', name: 'Tobramycin', category: 'Aminoglycosides' },
    { id: 'kanamycin', name: 'Kanamycin', category: 'Aminoglycosides' },
    { id: 'streptomycin', name: 'Streptomycin', category: 'Aminoglycosides' },

    // ---------------- QUINOLONES ----------------
    { id: 'ciprofloxacin', name: 'Ciprofloxacin', category: 'Quinolones' },
    { id: 'levofloxacin', name: 'Levofloxacin', category: 'Quinolones' },
    { id: 'ofloxacin', name: 'Ofloxacin', category: 'Quinolones' },
    { id: 'norfloxacin', name: 'Norfloxacin', category: 'Quinolones' },
    { id: 'nalidixic-acid', name: 'Nalidixic Acid', category: 'Quinolones' },
    { id: 'sparfloxacin', name: 'Sparfloxacin', category: 'Quinolones' },
    { id: 'gatifloxacin', name: 'Gatifloxacin', category: 'Quinolones' },
    { id: 'gemifloxacin', name: 'Gemifloxacin', category: 'Quinolones' },
    { id: 'fleroxacin', name: 'Fleroxacin', category: 'Quinolones' },
    { id: 'grepafloxacin', name: 'Grepafloxacin', category: 'Quinolones' },
    { id: 'garenoxacin', name: 'Garenoxacin', category: 'Quinolones' },
    { id: 'pipemidic-acid', name: 'Pipemidic Acid', category: 'Quinolones' },
    { id: 'cinoxacin', name: 'Cinoxacin', category: 'Quinolones' },

    // ---------------- CARBAPENEMS ----------------
    { id: 'meropenem', name: 'Meropenem', category: 'Carbapenems' },
    { id: 'imipenem', name: 'Imipenem', category: 'Carbapenems' },
    { id: 'ertapenem', name: 'Ertapenem', category: 'Carbapenems' },

    // ---------------- MACROLIDES ----------------
    { id: 'azithromycin', name: 'Azithromycin', category: 'Macrolides' },
    { id: 'clarithromycin', name: 'Clarithromycin', category: 'Macrolides' },
    { id: 'erythromycin', name: 'Erythromycin', category: 'Macrolides' },
    { id: 'spiramycin', name: 'Spiramycin', category: 'Macrolides' },

    // ---------------- LINCOSAMIDES ----------------
    { id: 'clindamycin', name: 'Clindamycin', category: 'Lincosamides' },
    { id: 'lincomycin', name: 'Lincomycin', category: 'Lincosamides' },

    // ---------------- GLYCOPEPTIDES ----------------
    { id: 'vancomycin', name: 'Vancomycin', category: 'Glycopeptides' },
    { id: 'teicoplanin', name: 'Teicoplanin', category: 'Glycopeptides' },

    // ---------------- TETRACYCLINES ----------------
    { id: 'tetracycline', name: 'Tetracycline', category: 'Tetracyclines' },
    { id: 'doxycycline', name: 'Doxycycline', category: 'Tetracyclines' },
    { id: 'minocycline', name: 'Minocycline', category: 'Tetracyclines' },

    // ---------------- MISC ----------------
    { id: 'linezolid', name: 'Linezolid', category: 'Miscellaneous' },
    { id: 'tigecycline', name: 'Tigecycline', category: 'Miscellaneous' },
    { id: 'chloramphenicol', name: 'Chloramphenicol', category: 'Miscellaneous' },
    { id: 'colistin', name: 'Colistin', category: 'Miscellaneous' },
    { id: 'aztreonam', name: 'Aztreonam', category: 'Miscellaneous' },
    { id: 'fusidic-acid', name: 'Fusidic Acid', category: 'Miscellaneous' },
    { id: 'metronidazole', name: 'Metronidazole', category: 'Miscellaneous' },
    { id: 'rifampicin', name: 'Rifampicin', category: 'Miscellaneous' },
    { id: 'nitrofurantoin', name: 'Nitrofurantoin', category: 'Miscellaneous' },
    { id: 'fosfomycin', name: 'Fosfomycin', category: 'Miscellaneous' },
    { id: 'loracarbef', name: 'Loracarbef', category: 'Cephems (oral)' },
    { id: 'cefixime', name: 'Cefixime', category: 'Cephems (oral)' },
    { id: 'cefpodoxime', name: 'Cefpodoxime', category: 'Cephems (oral)' },
    { id: 'cefadroxil', name: 'Cefadroxil', category: 'Cephems (oral)' },
    { id: 'moxifloxacin', name: 'Moxifloxacin', category: 'Quinolones' },
    { id: 'polymyxin-b', name: 'Polymyxin B', category: 'Miscellaneous' },
    { id: 'daptomycin', name: 'Daptomycin', category: 'Miscellaneous' },

];

export const ANTIBIOTIC_PANELS: Record<string, AntibioticItem[]> = {
    urine: [
        { id: 'amoxicillin', name: 'Amoxicillin', category: 'Penicillins' },
        { id: 'amoxiclav', name: 'Amoxiclav', category: 'Combinations' },
        { id: 'nitrofurantoin', name: 'Nitrofurantoin', category: 'Miscellaneous' },
        { id: 'fosfomycin', name: 'Fosfomycin', category: 'Miscellaneous' },
        { id: 'ciprofloxacin', name: 'Ciprofloxacin', category: 'Quinolones' },
        { id: 'levofloxacin', name: 'Levofloxacin', category: 'Quinolones' },
        { id: 'norfloxacin', name: 'Norfloxacin', category: 'Quinolones' },
        { id: 'ceftriaxone', name: 'Ceftriaxone', category: 'Cephems (parenteral)' },
        { id: 'cefixime', name: 'Cefixime', category: 'Cephems (oral)' },
        { id: 'cotrimoxazole', name: 'Cotrimoxazole', category: 'Combinations' },
        { id: 'gentamicin', name: 'Gentamicin', category: 'Aminoglycosides' },
        { id: 'amikacin', name: 'Amikacin', category: 'Aminoglycosides' },
        { id: 'piperacillin-tazobactam', name: 'Piperacillin-Tazobactam', category: 'Combinations' },
        { id: 'meropenem', name: 'Meropenem', category: 'Carbapenems' },
    ],
    wound: [
        { id: 'vancomycin', name: 'Vancomycin', category: 'Glycopeptides' },
        { id: 'clindamycin', name: 'Clindamycin', category: 'Lincosamides' },
        { id: 'gentamicin', name: 'Gentamicin', category: 'Aminoglycosides' },
        { id: 'linezolid', name: 'Linezolid', category: 'Miscellaneous' },
        { id: 'rifampicin', name: 'Rifampicin', category: 'Miscellaneous' },
        { id: 'cefazolin', name: 'Cefazolin', category: 'Cephems (parenteral)' },
        { id: 'amoxiclav', name: 'Amoxiclav', category: 'Combinations' },
        { id: 'doxycycline', name: 'Doxycycline', category: 'Tetracyclines' },
        { id: 'tetracycline', name: 'Tetracycline', category: 'Tetracyclines' },
        { id: 'fusidic-acid', name: 'Fusidic Acid', category: 'Miscellaneous' },
    ],
    blood: [
        { id: 'meropenem', name: 'Meropenem', category: 'Carbapenems' },
        { id: 'piperacillin-tazobactam', name: 'Piperacillin-Tazobactam', category: 'Combinations' },
        { id: 'vancomycin', name: 'Vancomycin', category: 'Glycopeptides' },
        { id: 'ceftazidime', name: 'Ceftazidime', category: 'Cephems (parenteral)' },
        { id: 'amikacin', name: 'Amikacin', category: 'Aminoglycosides' },
        { id: 'cefepime', name: 'Cefepime', category: 'Cephems (parenteral)' },
    ],
    sputum: [
        { id: 'azithromycin', name: 'Azithromycin', category: 'Macrolides' },
        { id: 'levofloxacin', name: 'Levofloxacin', category: 'Quinolones' },
        { id: 'amoxiclav', name: 'Amoxiclav', category: 'Combinations' },
        { id: 'cefepime', name: 'Cefepime', category: 'Cephems (parenteral)' },
        { id: 'meropenem', name: 'Meropenem', category: 'Carbapenems' },
        { id: 'piperacillin-tazobactam', name: 'Piperacillin-Tazobactam', category: 'Combinations' },

    ],
    stool: [
        { id: 'ciprofloxacin', name: 'Ciprofloxacin', category: 'Quinolones' },
        { id: 'azithromycin', name: 'Azithromycin', category: 'Macrolides' },
        { id: 'cotrimoxazole', name: 'Cotrimoxazole', category: 'Combinations' },
        { id: 'ampicillin', name: 'Ampicillin', category: 'Penicillins' },
    ],
};