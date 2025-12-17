import { useMemo, useState, useEffect, KeyboardEvent } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
    Select,
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectItem,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
    Search,
    X,
    Check,
    DollarSign,
    Percent,
    TestTube,
    Package,
    Info,
    AlertCircle,
    IndianRupee,
    Loader2,
    CurrencyIcon
} from "lucide-react";
import { useTestOptions } from "../../hooks/useTestOptions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { useLabFormat } from "@/hooks/useLabFormat";
import { createHealthPackage, updateHealthPackage } from "../../api/healthPackageApi";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/AuthContext";

type DiscountType = "percent" | "flat";

interface Props {
    open: boolean;
    mode?: "create" | "edit" | "view";
    data?: any | null;
    onOpenChange: (open: boolean) => void;
    onSuccess?: () => void;
}


interface LabTest {
    _id: string;
    testName: string;
    price: number;
}

export default function CustomHealthPackageDialog({
    open,
    mode = "create",
    data,
    onOpenChange,
    onSuccess,
}: Props) {
    const [name, setName] = useState("");
    const { testNames, loading } = useTestOptions();
    const [description, setDescription] = useState("");
    const [selectedTests, setSelectedTests] = useState<LabTest[]>([]);
    const [discountType, setDiscountType] = useState<DiscountType>("percent");
    const [discountValue, setDiscountValue] = useState("");
    const [isActive, setIsActive] = useState(true);
    const [search, setSearch] = useState("");
    const { formatCurrency } = useLabFormat();
    const { toast } = useToast();
    const [saving, setSaving] = useState(false);
    const isView = mode === "view";


    // 🧮 Calculations
    const totalPrice = useMemo(
        () => selectedTests.reduce((sum, t) => sum + (t.price || 0), 0),
        [selectedTests]
    );

    const labTestList = useMemo(
        () =>
            Object.values(testNames)
                .flat()
                .map((test) => ({
                    _id: test._id,
                    testName: test.testName,
                    price: test.price,
                }))
                .sort((a, b) => a.testName.localeCompare(b.testName)), // Sort alphabetically
        [testNames]
    );

    const filteredTests = useMemo(() => {
        if (!search.trim()) return labTestList;
        return labTestList.filter((t) =>
            t.testName.toLowerCase().includes(search.toLowerCase().trim())
        );
    }, [labTestList, search]);

    const discountValueNum = parseFloat(discountValue) || 0;

    // Validate discount value
    const isDiscountValid = useMemo(() => {
        if (discountType === "percent") {
            return discountValueNum >= 0 && discountValueNum <= 100;
        }
        return discountValueNum >= 0 && discountValueNum <= totalPrice;
    }, [discountType, discountValueNum, totalPrice]);

    const finalPrice = useMemo(() => {
        if (!isDiscountValid) return totalPrice;

        if (discountType === "percent") {
            return Math.max(totalPrice - (totalPrice * discountValueNum) / 100, 0);
        }
        return Math.max(totalPrice - discountValueNum, 0);
    }, [totalPrice, discountType, discountValueNum, isDiscountValid]);

    const discountAmount = useMemo(() => {
        return totalPrice - finalPrice;
    }, [totalPrice, finalPrice]);

    const toggleTest = (test: LabTest) => {
        setSelectedTests((prev) =>
            prev.find((t) => t._id === test._id)
                ? prev.filter((t) => t._id !== test._id)
                : [...prev, test]
        );
    };

    const handleKeyPress = (e: KeyboardEvent<HTMLInputElement>, test: LabTest) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleTest(test);
        }
    };

    const handleDiscountChange = (value: string) => {
        // Allow only numbers and one decimal point
        if (/^\d*\.?\d*$/.test(value)) {
            setDiscountValue(value);
        }
    };

    const handleSubmit = async () => {
        if (!name.trim() || selectedTests.length === 0) return;

        try {
            setSaving(true);
            
            const payload = {
                name: name.trim(),
                description: description?.trim(),
                testIds: selectedTests.map(t => t._id),
                discountType,
                discountValue: discountValueNum,
                isActive,
            };

            if (mode === "edit" && data?._id) {
                const result = await updateHealthPackage(data._id, payload);
            } else {
                const result = await createHealthPackage(payload);
            }

            toast({
                title: mode === "edit"
                    ? "✅ Health package updated"
                    : "✅ Health package created",
                description: `${name} has been saved successfully.`,
            });
            onSuccess?.();
            onOpenChange(false);
        } catch (err: any) {
            
            toast({
                title: mode === "edit"
                    ? "❌ Failed to update package"
                    : "❌ Failed to create package",
                description:
                    err?.response?.data?.message || "Something went wrong. Please try again.",
                variant: "destructive",
            });
        } finally {
            setSaving(false);
        }
    };

    const mapPackageTests = (pkg: any): LabTest[] => {
        if (!pkg || !Array.isArray(pkg.testIds)) return [];

        const ids = pkg.testIds.map((t: any) => {
            if (typeof t === "string") return t;
            if (t?._id) return t._id;
            if (t?.$oid) return t.$oid;
            return null;
        }).filter(Boolean);

        return labTestList.filter(t => ids.includes(t._id));
    };

    // Reset form when dialog closes
    useEffect(() => {
        if (!open) {
            // RESET on close
            const timer = setTimeout(() => {
                setName("");
                setDescription("");
                setSelectedTests([]);
                setDiscountType("percent");
                setDiscountValue("");
                setIsActive(true);
                setSearch("");
                setSaving(false);
            }, 300);

            return () => clearTimeout(timer);
        }

        // PREFILL on open (edit / view)
        if ((mode === "edit" || mode === "view") && data) {

            if (labTestList.length === 0) return;
            const mappedTests = mapPackageTests(data);

            setName(data.name || "");
            setDescription(data.description || "");
            setSelectedTests(mappedTests);
            setDiscountType(data.discountType || "percent");
            setDiscountValue(String(data.discountValue ?? ""));
            setIsActive(data.isActive ?? true);
            return;
        }

        // CREATE mode open → ensure clean
        if (mode === "create") {
            setName("");
            setDescription("");
            setSelectedTests([]);
            setDiscountType("percent");
            setDiscountValue("");
            setIsActive(true);
        }
    }, [open, mode, data, labTestList]);


    // Check if form is valid
    const isFormValid = name.trim() &&
        selectedTests.length > 0 &&
        (!discountValue || isDiscountValid);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-xl">
                        <Package className="h-5 w-5" />
                        {mode === "view"
                            ? "Health Package Details"
                            : mode === "edit"
                                ? "Edit Health Package"
                                : "Create Health Package"}
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-6 py-2">

                    {/* 📦 Package Info */}
                    < div className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="package-name" className="flex items-center gap-2">
                                Package Name *
                                <Info className="h-3 w-3 text-muted-foreground" />
                            </Label>
                            <Input
                                id="package-name"
                                placeholder="e.g., Executive Health Checkup, Basic Wellness Package"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="h-10 focus-visible:ring-2 focus-visible:ring-primary"
                                disabled={saving}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="package-description">Description (Optional)</Label>
                            <Textarea
                                id="package-description"
                                placeholder="Brief description of what this package includes..."
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                className="min-h-[80px] resize-none focus-visible:ring-2 focus-visible:ring-primary"
                                disabled={saving}
                            />
                        </div>
                    </div>

                    <Separator />

                    {/* 🧪 Tests Selection */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <Label className="flex items-center gap-2 text-base font-semibold">
                                <TestTube className="h-4 w-4" />
                                Select Lab Tests *
                            </Label>
                            <div className="flex items-center gap-2">
                                {selectedTests.length > 0 && (
                                    <Badge variant="secondary" className="px-3 py-1">
                                        {selectedTests.length} selected
                                    </Badge>
                                )}
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setSelectedTests([])}
                                    disabled={selectedTests.length === 0 || saving}
                                    className="h-7 text-xs"
                                >
                                    Clear All
                                </Button>
                            </div>
                        </div>

                        {/* Selected Tests Pills */}
                        {selectedTests.length > 0 && (
                            <div className="flex flex-wrap gap-2 p-3 rounded-lg bg-muted/50 border">
                                {selectedTests.map((test) => (
                                    <Badge
                                        key={test._id}
                                        variant="secondary"
                                        className="flex items-center gap-1.5 pl-3 pr-2 py-1.5 bg-secondary/80 hover:bg-secondary"
                                    >
                                        <span className="truncate max-w-[160px] text-xs font-medium">
                                            {test.testName}
                                        </span>
                                        <button
                                            onClick={() => toggleTest(test)}
                                            disabled={saving}
                                            className="ml-1 rounded-full p-0.5 hover:bg-destructive/20 transition-colors disabled:opacity-50"
                                            aria-label={`Remove ${test.testName}`}
                                        >
                                            <X className="h-3 w-3" />
                                        </button>
                                    </Badge>
                                ))}
                            </div>
                        )}

                        {/* Search */}
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search tests by name..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="h-10 pl-10 pr-10 focus-visible:ring-2 focus-visible:ring-primary"
                                disabled={saving}
                            />
                            {search && (
                                <button
                                    onClick={() => setSearch("")}
                                    disabled={saving}
                                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground disabled:opacity-50"
                                    aria-label="Clear search"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            )}
                        </div>

                        {/* Tests List */}
                        <div className="border rounded-lg">
                            <div className="max-h-64 overflow-y-auto">
                                {loading ? (
                                    <div className="p-4 space-y-3">
                                        {[...Array(5)].map((_, i) => (
                                            <Skeleton key={i} className="h-12 w-full" />
                                        ))}
                                    </div>
                                ) : filteredTests.length === 0 ? (
                                    <div className="p-8 text-center">
                                        <TestTube className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
                                        <p className="text-muted-foreground">
                                            {search ? "No tests found matching your search." : "No active lab tests available."}
                                        </p>
                                        {search && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => setSearch("")}
                                                className="mt-2"
                                            >
                                                Clear search
                                            </Button>
                                        )}
                                    </div>
                                ) : (
                                    <div className="divide-y">
                                        {filteredTests.map((test) => {
                                            const selected = selectedTests.some((t) => t._id === test._id);
                                            return (
                                                <div
                                                    key={test._id}
                                                    onClick={() => !saving && toggleTest(test)}
                                                    onKeyDown={(e) => handleKeyPress(e, test)}
                                                    role="button"
                                                    tabIndex={0}
                                                    className={`flex items-center justify-between p-4 cursor-pointer transition-colors ${selected
                                                        ? "bg-primary/10 dark:bg-primary/20"
                                                        : "hover:bg-muted/50"
                                                        } ${saving ? 'cursor-not-allowed opacity-60' : ''}`}
                                                    aria-selected={selected}
                                                    aria-label={`${test.testName} - ${formatCurrency(test.price)}`}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div
                                                            className={`flex items-center justify-center h-5 w-5 rounded-full border ${selected
                                                                ? "bg-primary border-primary text-primary-foreground"
                                                                : "border-border"
                                                                }`}
                                                        >
                                                            {selected && <Check className="h-3 w-3" />}
                                                        </div>
                                                        <div className="space-y-1">
                                                            <p className="text-sm font-medium">{test.testName}</p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <Badge variant="outline" className="font-normal">
                                                            {formatCurrency(test.price)}
                                                        </Badge>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>

                        {selectedTests.length === 0 && !loading && (
                            <Alert variant="destructive" className="bg-destructive/10 border-destructive/20">
                                <AlertCircle className="h-4 w-4" />
                                <AlertDescription className="text-sm">
                                    Select at least one test to create a package
                                </AlertDescription>
                            </Alert>
                        )}
                    </div>

                    <Separator />

                    {/* 💰 Pricing */}
                    <div className="space-y-4">
                        <Label className="text-base flex items-center gap-2 font-semibold">
                            <CurrencyIcon className="h-4 w-4" />
                            Pricing & Discount
                        </Label>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Total Price */}
                            <div className="space-y-2">
                                <Label className="text-sm text-muted-foreground">Total Price</Label>
                                <div className="p-3 rounded-lg border bg-background">
                                    <p className="text-2xl font-bold">{formatCurrency(totalPrice)}</p>
                                    <p className="text-xs text-muted-foreground">
                                        {selectedTests.length} test{selectedTests.length !== 1 ? "s" : ""}
                                    </p>
                                </div>
                            </div>

                            {/* Discount Type */}
                            <div className="space-y-2">
                                <Label className="text-sm text-muted-foreground">Discount Type</Label>
                                <Select
                                    value={discountType}
                                    onValueChange={(val) => setDiscountType(val as DiscountType)}
                                    disabled={saving}
                                >
                                    <SelectTrigger className="h-12 focus:ring-2 focus:ring-primary">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="percent">
                                            <div className="flex items-center gap-2">
                                                <Percent className="h-3 w-3" />
                                                Percentage %
                                            </div>
                                        </SelectItem>
                                        <SelectItem value="flat">
                                            <div className="flex items-center gap-2">
                                                <CurrencyIcon className="h-3 w-3" />
                                                Flat Amount
                                            </div>
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Discount Value */}
                            <div className="space-y-2">
                                <Label className="text-sm text-muted-foreground">
                                    Discount {discountType === "percent" ? "(%)" : "Amount"}
                                    {!isDiscountValid && discountValue && (
                                        <span className="text-destructive ml-1">
                                            {discountType === "percent"
                                                ? "(Must be 0-100)"
                                                : "(Must be less than total)"}
                                        </span>
                                    )}
                                </Label>
                                <div className="relative">
                                    {discountType === "percent" ? (
                                        <Percent className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    ) : (
                                        <IndianRupee className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    )}
                                    <Input
                                        type="text"
                                        inputMode="decimal"
                                        placeholder={discountType === "percent" ? "0-100" : "0"}
                                        value={discountValue}
                                        onChange={(e) => handleDiscountChange(e.target.value)}
                                        className={`h-12 pl-10 focus-visible:ring-2 ${!isDiscountValid && discountValue ? 'border-destructive focus-visible:ring-destructive' : 'focus-visible:ring-primary'}`}
                                        disabled={saving}
                                    />
                                </div>
                            </div>

                            {/* Final Price */}
                            <div className="space-y-2">
                                <Label className="text-sm text-muted-foreground">Final Price</Label>
                                <div className="p-3 rounded-lg border bg-primary/5 dark:bg-primary/10 border-primary/20">
                                    <p className="text-2xl font-bold text-primary">
                                        {formatCurrency(finalPrice)}
                                    </p>
                                    {discountAmount > 0 && (
                                        <p className="text-xs text-muted-foreground">
                                            You save: {formatCurrency(discountAmount)} ({discountValueNum}
                                            {discountType === "percent" ? "%" : ""} off)
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    <Separator />

                    {/* ⚙ Status */}
                    <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/30">
                        <div className="space-y-1">
                            <Label className="text-base font-medium">Package Status</Label>
                            <p className="text-sm text-muted-foreground">
                                {isActive
                                    ? "Package will be visible to users"
                                    : "Package will be hidden from users"}
                            </p>
                        </div>
                        <Switch
                            checked={isActive}
                            onCheckedChange={setIsActive}
                            disabled={saving}
                        />
                    </div>

                </div>


                <DialogFooter className="flex flex-col sm:flex-row gap-3 pt-4 border-t">
                    {isView && (
                        <Button
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            className="w-full sm:w-auto"
                            disabled={saving}
                        >
                            Cancel
                        </Button>
                    )}
                    {!isView && (
                        <Button
                            onClick={handleSubmit}
                            disabled={!isFormValid || saving}
                            className="w-full sm:w-auto min-w-[140px]"
                        >
                            {saving ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Creating...
                                </>
                            ) : (
                                mode === "edit" ? "Update Package" : "Create Package"
                            )}
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog >
    );
}