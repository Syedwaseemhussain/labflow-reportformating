import { useEffect, useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { IfHasPermission } from "@/components/secure/IfHasPermission";
import { Plus, Trash2, FlaskConical, AlertCircle, CheckCircle2 } from "lucide-react";
import { AntibioticItem } from "../lab-tests/culture.types";

// ─── Constants ────────────────────────────────────────────────────────────────

const SPECIMEN_TYPES = [
    // Urine
    "Mid-Stream Urine (MSU)",
    "Catheter Urine",
    // Blood
    "Blood Culture",
    "Bone Marrow Aspirate",
    // Swabs
    "Wound Swab",
    "Throat Swab",
    "Pus Swab",
    "Nasal Swab",
    "Ear Swab",
    "Eye Swab",
    "Vaginal Swab",
    "HVS (High Vaginal Swab)",
    "Rectal Swab",
    "Umbilical Swab",
    "Catheter Tip",
    // Respiratory
    "Sputum",
    "Bronchial Washing",
    "ET (Endotracheal) Aspirate",
    "Tracheal Aspirate",
    // Fluids
    "CSF (Cerebrospinal Fluid)",
    "Pleural Fluid",
    "Ascitic Fluid",
    "Peritoneal Fluid",
    "Synovial Fluid (Joint Fluid)",
    "Bile",
    "Seminal Fluid",
    // Other
    "Stool",
    "Nail Scraping",
    "Skin Scraping",
] as const;

const GRAM_STAIN_OPTIONS = [
    "Gram Positive Cocci",
    "Gram Negative Bacilli",
    "Gram Positive Bacilli",
    "Gram Negative Cocci",
    "Gram Positive Rods",
    "No Organisms Seen",
    "Not Done",
] as const;

const COLONY_COUNT_OPTIONS = [
    "No Growth",
    "<10,000 CFU/mL (Non-significant)",
    "10,000 – 100,000 CFU/mL (Borderline)",
    ">100,000 CFU/mL (Significant)",
    "Few colonies",
    "Moderate colonies",
    "Heavy growth",
    "Mixed growth",
] as const;

const COMMON_ORGANISMS = [
    "Escherichia coli (E. coli)",
    "Klebsiella pneumoniae",
    "Staphylococcus aureus",
    "Staphylococcus epidermidis",
    "Streptococcus pyogenes",
    "Streptococcus pneumoniae",
    "Pseudomonas aeruginosa",
    "Enterococcus faecalis",
    "Proteus mirabilis",
    "Acinetobacter baumannii",
    "Candida albicans",
    "MRSA (Methicillin-Resistant S. aureus)",
    "ESBL-producing E. coli",
    "Haemophilus influenzae",
    "Enterobacter cloacae",
] as const;



// ─── Types ────────────────────────────────────────────────────────────────────

type SIR = "S" | "I" | "R" | "";

interface AntibioticResult {
    name: string;
    brandName?: string;
    category?: string;
    route?: string;
    method: "disk_diffusion";
    result: SIR;  // ab "" bhi valid hai
    zone?: number;
    micValue?: string;
}

interface CultureOrganism {
    id: string;               // local UUID for key stability
    name: string;
    colonyCount: string;
    gramStain: string;
    antibiotics: AntibioticResult[];
}

interface CultureData {
    specimenType: string;
    noGrowth: boolean;
    incubationHours: number;
    incubationCondition: "aerobic" | "anaerobic" | "both" | "";
    temperature: string;
    gramStainPreliminary: string;
    organisms: CultureOrganism[];
    remarks?: string;
}

// TestResult shape passed in from AddResultDialog
interface TestResult {
    id: string;
    labTestId: string;
    patientName: string;
    testName: string;
    visitDate: string;
    patientGender?: "male" | "female";
    patientId?: string;
    patientNo: string;
}

interface CultureResultDialogProps {
    test: TestResult | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** Antibiotic panel configured when the test was created */
    antibioticPanel: AntibioticItem[];
    /** Callback after successful save — parent refreshes status */
    updateStatus?: (testId: string, newStatus: string) => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function uuid() {
    return Math.random().toString(36).slice(2, 10);
}

function buildBlankOrganism(panel: AntibioticItem[]): CultureOrganism {
    return {
        id: uuid(),
        name: "",
        colonyCount: "",
        gramStain: "",
        antibiotics: panel.map((ab) => ({
            name: ab.name,
            method: "disk_diffusion",
            result: "" as SIR,  // ← blank
            brandName: ab.brandName || "",
            category: ab.category || "",
            route: ab.route || "",
        })),
    };
}

const SIR_CONFIG: Record<"S" | "I" | "R", { label: string; active: string; hover: string; text: string }> = {

    S: {
        label: "S",
        active: "bg-green-600 text-white border-green-600",
        hover: "hover:bg-green-50 hover:border-green-400",
        text: "Sensitive",
    },
    I: {
        label: "I",
        active: "bg-amber-500 text-white border-amber-500",
        hover: "hover:bg-amber-50 hover:border-amber-400",
        text: "Intermediate",
    },
    R: {
        label: "R",
        active: "bg-red-600 text-white border-red-600",
        hover: "hover:bg-red-50 hover:border-red-400",
        text: "Resistant",
    },
};

// ─── Component ────────────────────────────────────────────────────────────────

export function CultureResultDialog({
    test,
    open,
    onOpenChange,
    antibioticPanel,
    updateStatus,
}: CultureResultDialogProps) {
    const { user } = useAuth();
    const { toast } = useToast();
    const [isSaving, setIsSaving] = useState(false);
    const [testResultId, setTestResultId] = useState<string | null>(null);

    // ── Form state ─────────────────────────────────────────────────────────────
    const [specimenType, setSpecimenType] = useState("");
    const [noGrowth, setNoGrowth] = useState(false);
    const [incubationHours, setIncubationHours] = useState(48);
    const [gramStainPreliminary, setGramStainPreliminary] = useState("");
    const [organisms, setOrganisms] = useState<CultureOrganism[]>([]);
    const [remarks, setRemarks] = useState("");

    const [incubationCondition, setIncubationCondition] =
        useState<"aerobic" | "anaerobic" | "both" | "">("");
    const [temperature, setTemperature] = useState(37);


    // ── Load existing result on open ───────────────────────────────────────────
    // ── Load existing result on open ───────────────────────────────────────────
    useEffect(() => {
        if (!open || !test?.id || !test?.labTestId) return;

        const load = async () => {
            try {
                const res = await apiClient.get(
                    `/test-results/by-patient-test/${test.id}`
                );
                const saved = res.data;

                if (saved?._id) setTestResultId(saved._id);

                if (saved?.cultureData) {
                    const cd: CultureData = saved.cultureData;
                    setSpecimenType(cd.specimenType || "");
                    setNoGrowth(cd.noGrowth ?? false);
                    setIncubationHours(cd.incubationHours ?? 48);
                    // ✅ IncubationCondition load mat karo backend se
                    setIncubationCondition(cd.incubationCondition || "");
                    setTemperature(cd.temperature || 37);
                    setGramStainPreliminary(cd.gramStainPreliminary || "");
                    setRemarks(cd.remarks || "");

                    // ✅ FIX: Properly map antibiotics with ALL required fields
                    const loadedOrganisms: CultureOrganism[] = (cd.organisms || []).map((o) => {
                        // Pehle existing antibiotics ko map karo with method field
                        let antibiotics: AntibioticResult[];

                        if (o.antibiotics?.length) {
                            // Agar antibiotics hain to unhe map karo
                            antibiotics = o.antibiotics.map(ab => ({
                                name: ab.name,
                                method: "disk_diffusion", // ✅ Add missing method
                                result: ab.result || "",
                                zone: ab.zone,
                                // UI fields ko panel se lo (optional)
                                brandName: antibioticPanel.find(p => p.name === ab.name)?.brandName || ab.brandName || "",
                                category: antibioticPanel.find(p => p.name === ab.name)?.category || ab.category || "",
                                route: antibioticPanel.find(p => p.name === ab.name)?.route || ab.route || "",
                            }));
                        } else {
                            // Agar nahi hain to panel se banao
                            antibiotics = antibioticPanel.map((ab) => ({
                                name: ab.name,
                                method: "disk_diffusion",
                                result: "" as SIR,
                                zone: undefined,
                                // brandName: ab.brandName || "",
                                // category: ab.category || "",
                                // route: ab.route || "",
                            }));
                        }

                        return {
                            id: uuid(),
                            name: o.name || "",
                            colonyCount: o.colonyCount || "",
                            gramStain: o.gramStain || "",
                            antibiotics, // ✅ Ab yeh definitely AntibioticResult[] type hai
                        };
                    });

                    setOrganisms(loadedOrganisms);
                } else {
                    // Fresh result — start with one blank organism
                    resetForm();
                }
            } catch (error) {
                console.error("Error loading culture data:", error);
                resetForm();
            }
        };

        load();
    }, [open, test?.id, antibioticPanel]); // ✅ antibioticPanel dependency add karo

    // ── Reset ──────────────────────────────────────────────────────────────────
    useEffect(() => {
        if (!open) resetForm();
    }, [open]);

    function resetForm() {
        setTestResultId(null);
        setSpecimenType("");
        setNoGrowth(false);
        setIncubationHours(48);
        setGramStainPreliminary("");
        setRemarks("");
        setOrganisms([]);
        setIsSaving(false);
        setIncubationCondition("");
    }

    // ── Organism helpers ───────────────────────────────────────────────────────

    function addOrganism() {
        setOrganisms((prev) => [...prev, buildBlankOrganism(antibioticPanel)]);
    }

    function removeOrganism(id: string) {
        setOrganisms((prev) => prev.filter((o) => o.id !== id));
    }

    function updateOrganism<K extends keyof CultureOrganism>(
        id: string,
        field: K,
        value: CultureOrganism[K]
    ) {
        setOrganisms((prev) =>
            prev.map((o) => (o.id === id ? { ...o, [field]: value } : o))
        );
    }

    function setAntibioticResult(orgId: string, abIdx: number, value: SIR) {
        setOrganisms((prev) =>
            prev.map((o) => {
                if (o.id !== orgId) return o;
                const updated = [...o.antibiotics];
                updated[abIdx] = { ...updated[abIdx], result: value };
                return { ...o, antibiotics: updated };
            })
        );
    }

    function setAntibioticZone(
        orgId: string,
        abIdx: number,
        zone: string
    ) {
        setOrganisms((prev) =>
            prev.map((o) => {
                if (o.id !== orgId) return o;
                const updated = [...o.antibiotics];
                updated[abIdx] = { ...updated[abIdx], zone };
                return { ...o, antibiotics: updated };
            })
        );
    }

    // ── Validation ─────────────────────────────────────────────────────────────

    function validate(): string | null {
        if (!specimenType.trim()) return "Specimen type select karo.";
        if (noGrowth) return null; // no further checks

        if (organisms.length === 0)
            return "Kam az kam ek organism add karo, ya 'No Growth' toggle karo.";

        for (const [i, org] of organisms.entries()) {
            if (!org.name.trim())
                return `Organism ${i + 1} ka naam enter karo.`;
        }
        return null;
    }

    // ── Save ───────────────────────────────────────────────────────────────────

    async function handleSave() {
        const err = validate();
        if (err) {
            toast({ title: "Validation Error", description: err, variant: "destructive" });
            return;
        }

        const cultureData: CultureData = {
            specimenType,
            noGrowth,
            incubationHours,
            incubationCondition,
            temperature,
            gramStainPreliminary,
            remarks,
            organisms: noGrowth
                ? []
                : organisms.map((org) => ({
                    name: org.name,
                    colonyCount: org.colonyCount,
                    gramStain: org.gramStain,
                    antibiotics: org.antibiotics
                        .filter((ab) => ab.result !== "")  // ← unselected skip
                        .map((ab) => ({
                            name: ab.name,
                            method: "disk_diffusion",
                            result: ab.result,
                            zone: ab.zone ? Number(ab.zone) : undefined,
                        })),

                })),
        };

        const payload = {
            test: test?.labTestId,
            patientTest: test?.id,
            patient: test?.patientId,
            parameters: [],       // culture tests never use flat parameters
            cultureData,
        };

        setIsSaving(true);
        try {
            if (!testResultId) {
                const res = await apiClient.post("/test-results", payload);
                setTestResultId(res.data._id);
            } else {
                await apiClient.patch(`/test-results/${testResultId}`, { cultureData });
            }

            await apiClient.patch(`/patient-test/${test?.id}/status`, {
                status: "completed",
            });

            updateStatus?.(test!.id, "completed");
            toast({ title: "Culture result saved ✓" });
            onOpenChange(false);
        } catch (e: any) {
            toast({
                title: "Save failed",
                description: e?.response?.data?.message || "Something went wrong.",
                variant: "destructive",
            });
        } finally {
            setIsSaving(false);
        }
    }

    // ── Derived ────────────────────────────────────────────────────────────────

    const sensitiveCount = (org: CultureOrganism) =>
        org.antibiotics.filter((a) => a.result === "S").length;
    const resistantCount = (org: CultureOrganism) =>
        org.antibiotics.filter((a) => a.result === "R").length;

    // ─────────────────────────────────────────────────────────────────────────
    // Render
    // ─────────────────────────────────────────────────────────────────────────

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-5xl max-h-[92vh] overflow-y-auto">
                {/* ── Header ── */}
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-lg">
                        <FlaskConical className="h-5 w-5 text-blue-600" />
                        Culture &amp; Sensitivity — Result Entry
                    </DialogTitle>
                </DialogHeader>

                {/* ── Patient Info ── */}
                {test && (
                    <div className="flex flex-wrap gap-4 px-1 py-2 bg-slate-50 rounded-md border text-sm">
                        <span>
                            <span className="font-semibold">Patient:</span> {test.patientName}
                        </span>
                        <span>
                            <span className="font-semibold">ID:</span> {test.patientNo}
                        </span>
                        <span>
                            <span className="font-semibold">Test:</span> {test.testName}
                        </span>
                        {test.patientGender && (
                            <span>
                                <span className="font-semibold">Gender:</span>{" "}
                                {test.patientGender}
                            </span>
                        )}
                    </div>
                )}

                {/* ── Step 1: Specimen + Meta ── */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* ── Specimen Type — REPLACE SELECT WITH INPUT+DATALIST ── */}
                    <div className="space-y-1">
                        <Label className="font-semibold">
                            Specimen Type <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            list="specimen-type-options"
                            value={specimenType}
                            onChange={(e) => setSpecimenType(e.target.value)}
                            placeholder="Select or type specimen type"
                        />
                        <datalist id="specimen-type-options">
                            {SPECIMEN_TYPES.map((s) => (
                                <option key={s} value={s} />
                            ))}
                        </datalist>
                    </div>

                    {/* Incubation Hours */}
                    <div className="space-y-1">
                        <Label className="font-semibold">Incubation Duration</Label>
                        <Select
                            value={String(incubationHours)}
                            onValueChange={(v) => setIncubationHours(Number(v))}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {[24, 48, 72, 96].map((h) => (
                                    <SelectItem key={h} value={String(h)}>
                                        {h} hours
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Temperature - NEW */}
                    <div className="space-y-1">
                        <Label className="font-semibold">Temperature (°C)</Label>
                        <Input
                            type="number"
                            min={25}
                            max={42}
                            step={0.1}
                            value={temperature}
                            onChange={(e) => setTemperature(Number(e.target.value))}
                            placeholder="37"
                        />
                    </div>

                    {/* Aerobic / Anaerobic — NEW */}
                    <div className="space-y-1">
                        <Label className="font-semibold">Incubation Condition</Label>
                        <Select
                            value={incubationCondition}
                            onValueChange={(v) =>
                                setIncubationCondition(v as "aerobic" | "anaerobic" | "both" | "")
                            }
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select condition" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="aerobic">Aerobic</SelectItem>
                                <SelectItem value="anaerobic">Anaerobic</SelectItem>
                                <SelectItem value="both">Aerobic + Anaerobic</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Gram Stain Preliminary */}
                    <div className="space-y-1">
                        <Label className="font-semibold">
                            Gram Stain (Preliminary)
                        </Label>
                        <Select
                            value={gramStainPreliminary}
                            onValueChange={setGramStainPreliminary}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select / leave blank" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Not Done">Not Done</SelectItem>
                                {GRAM_STAIN_OPTIONS.map((g) => (
                                    <SelectItem key={g} value={g}>
                                        {g}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {/* ── No Growth Toggle ── */}
                <div className="flex items-center justify-between border rounded-md px-4 py-3 bg-slate-50">
                    <div>
                        <p className="font-semibold text-sm">No Growth</p>
                        <p className="text-xs text-muted-foreground">
                            Koi organism nahi uga after {incubationHours} hours incubation
                        </p>
                    </div>
                    <Switch
                        checked={noGrowth}
                        onCheckedChange={(v) => {
                            setNoGrowth(v);
                            if (v) setOrganisms([]); // clear organisms on no-growth
                        }}
                    />
                </div>

                {/* ── No-Growth Confirmation Banner ── */}
                {noGrowth && (
                    <div className="flex items-center gap-3 border border-green-300 bg-green-50 rounded-md px-4 py-3">
                        <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
                        <div>
                            <p className="font-semibold text-green-800 text-sm">
                                No Growth After {incubationHours} Hours
                            </p>
                            <p className="text-xs text-green-700">
                                Culture sterile — no antibiogram required. Report mein yeh
                                hi print hoga.
                            </p>
                        </div>
                    </div>
                )}

                {/* ── Organisms Section ── */}
                {!noGrowth && (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-semibold text-sm text-slate-700">
                                Isolated Organisms
                                {organisms.length > 0 && (
                                    <Badge variant="secondary" className="ml-2">
                                        {organisms.length}
                                    </Badge>
                                )}
                            </h3>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={addOrganism}
                                disabled={antibioticPanel.length === 0}
                            >
                                <Plus className="h-4 w-4 mr-1" />
                                Add Organism
                            </Button>
                        </div>

                        {antibioticPanel.length === 0 && (
                            <div className="flex gap-2 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
                                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                                Test define karte waqt antibiotic panel set nahi kiya tha.
                                Test edit karo aur panel add karo.
                            </div>
                        )}

                        {organisms.length === 0 && antibioticPanel.length > 0 && (
                            <div className="text-center py-6 border-2 border-dashed rounded-md text-muted-foreground text-sm">
                                Koi organism nahi. "Add Organism" click karo ya "No Growth"
                                toggle karo.
                            </div>
                        )}

                        {/* ── Per-Organism Card ── */}
                        {organisms.map((org, orgIdx) => (
                            <Card
                                key={org.id}
                                className="border-2 border-blue-100 shadow-sm"
                            >
                                <CardHeader className="pb-3">
                                    <div className="flex items-center justify-between gap-2 flex-wrap">
                                        <CardTitle className="text-sm font-semibold text-blue-800">
                                            Organism {orgIdx + 1}
                                        </CardTitle>

                                        {/* Summary badges */}
                                        {org.name && (
                                            <div className="flex gap-2 text-xs">
                                                <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
                                                    S: {sensitiveCount(org)}
                                                </span>
                                                <span className="bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">
                                                    I:{" "}
                                                    {
                                                        org.antibiotics.filter(
                                                            (a) => a.result === "I"
                                                        ).length
                                                    }
                                                </span>
                                                <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-medium">
                                                    R: {resistantCount(org)}
                                                </span>
                                            </div>
                                        )}

                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            className="text-red-500 hover:text-red-700 hover:bg-red-50 ml-auto"
                                            onClick={() => removeOrganism(org.id)}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>

                                    {/* Organism meta row */}
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-2">
                                        {/* Organism Name */}
                                        <div className="space-y-1">
                                            <Label className="text-xs font-medium">
                                                Organism Name <span className="text-red-500">*</span>
                                            </Label>
                                            <Input
                                                list={`org-suggestions-${org.id}`}
                                                value={org.name}
                                                onChange={(e) =>
                                                    updateOrganism(org.id, "name", e.target.value)
                                                }
                                                placeholder="e.g. E. coli"
                                            />
                                            <datalist id={`org-suggestions-${org.id}`}>
                                                {COMMON_ORGANISMS.map((o) => (
                                                    <option key={o} value={o} />
                                                ))}
                                            </datalist>
                                        </div>

                                        {/* Colony Count */}
                                        <div className="space-y-1">
                                            <Label className="text-xs font-medium">
                                                Colony Count
                                            </Label>
                                            <Select
                                                value={org.colonyCount}
                                                onValueChange={(v) =>
                                                    updateOrganism(org.id, "colonyCount", v)
                                                }
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select / enter" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {COLONY_COUNT_OPTIONS.map((c) => (
                                                        <SelectItem key={c} value={c}>
                                                            {c}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        {/* Gram Stain per organism */}
                                        <div className="space-y-1">
                                            <Label className="text-xs font-medium">
                                                Gram Stain (Organism)
                                            </Label>
                                            <Select
                                                value={org.gramStain}
                                                onValueChange={(v) =>
                                                    updateOrganism(org.id, "gramStain", v)
                                                }
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {GRAM_STAIN_OPTIONS.map((g) => (
                                                        <SelectItem key={g} value={g}>
                                                            {g}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                </CardHeader>

                                <CardContent className="pt-0">
                                    {/* ── Antibiogram Table ── */}
                                    <div className="overflow-x-auto rounded-md border">
                                        <table className="w-full text-sm border-collapse">
                                            <thead>
                                                <tr className="bg-slate-800 text-white">
                                                    <th className="text-left px-3 py-2 font-semibold min-w-[180px]">
                                                        Antibiotic
                                                    </th>
                                                    <th>Brand / Route</th>
                                                    <th className="text-center px-3 py-2 font-semibold w-44">
                                                        Sensitivity
                                                    </th>
                                                    <th className="text-center px-3 py-2 font-semibold w-28">
                                                        Zone (mm)
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {org.antibiotics.map((ab, abIdx) => {
                                                    const rowBg =
                                                        abIdx % 2 === 0 ? "bg-white" : "bg-slate-50";
                                                    return (
                                                        <tr
                                                            key={ab.name}
                                                            className={`${rowBg} border-b last:border-0`}
                                                        >
                                                            {/* Antibiotic name */}
                                                            <td className="px-3 py-2 font-medium text-slate-700">
                                                                {ab.name}
                                                                {ab.category && (
                                                                    <span className="block text-xs text-muted-foreground">{ab.category}</span>
                                                                )}
                                                            </td>

                                                            <td className="px-3 py-2 text-xs text-slate-500">
                                                                {ab.brandName && (
                                                                    <span className="font-medium text-slate-600">{ab.brandName}</span>
                                                                )}
                                                                {ab.brandName && ab.route && <span className="mx-1 text-slate-300">·</span>}
                                                                {ab.route && <span>{ab.route}</span>}
                                                            </td>

                                                            {/* S / I / R toggle buttons */}
                                                            <td className="px-3 py-2">
                                                                <div className="flex gap-1.5 justify-center">
                                                                    {(["S", "I", "R"] as ("S" | "I" | "R")[]).map((val) => {
                                                                        const cfg = SIR_CONFIG[val];
                                                                        const isActive = ab.result === val;
                                                                        return (
                                                                            <button
                                                                                key={val}
                                                                                type="button"
                                                                                title={cfg.text}
                                                                                onClick={() =>
                                                                                    setAntibioticResult(
                                                                                        org.id,
                                                                                        abIdx,
                                                                                        val
                                                                                    )
                                                                                }
                                                                                className={`
                                          w-9 h-8 rounded font-bold text-xs border-2
                                          transition-all duration-100 select-none
                                          ${isActive
                                                                                        ? cfg.active
                                                                                        : `bg-white text-slate-400 border-slate-200 ${cfg.hover}`
                                                                                    }
                                        `}
                                                                            >
                                                                                {cfg.label}
                                                                            </button>
                                                                        );
                                                                    })}
                                                                </div>
                                                            </td>

                                                            {/* Zone input */}
                                                            <td className="px-3 py-2">
                                                                <Input
                                                                    type="number"
                                                                    min={0}
                                                                    max={50}
                                                                    className="w-20 mx-auto text-center h-8 text-sm"
                                                                    placeholder="mm"
                                                                    value={ab.zone ?? ""}
                                                                    onChange={(e) =>
                                                                        setAntibioticZone(
                                                                            org.id,
                                                                            abIdx,
                                                                            e.target.value
                                                                        )
                                                                    }
                                                                />
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}

                {/* ── Remarks ── */}
                <div className="space-y-1">
                    <Label className="font-semibold text-sm">
                        Remarks / Additional Notes
                    </Label>
                    <Textarea
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        placeholder="e.g. Mixed growth, repeat culture advised, MDR organism..."
                        rows={2}
                    />
                </div>

                {/* ── Footer ── */}
                <DialogFooter className="pt-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={isSaving}
                    >
                        Cancel
                    </Button>

                    <IfHasPermission permission="complete_test">
                        <Button
                            type="button"
                            onClick={handleSave}
                            disabled={isSaving}
                            className="min-w-[140px]"
                        >
                            {isSaving ? (
                                <span className="flex items-center gap-2">
                                    <span className="animate-spin">⏳</span> Saving...
                                </span>
                            ) : testResultId ? (
                                "Update Result"
                            ) : (
                                "Save Culture Result"
                            )}
                        </Button>
                    </IfHasPermission>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default CultureResultDialog;