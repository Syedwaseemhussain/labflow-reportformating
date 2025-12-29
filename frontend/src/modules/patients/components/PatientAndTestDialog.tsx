import React, { useState, useMemo, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, Search, ShoppingCart, TestTube, UserPlus, X, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import { Badge } from "@/components/ui/badge";
import BillingPaymentSection from "./BillingPaymentSection";
import PatientRegistrationForm from "@patients/pages/PatientRegistrationForm";
import InvoiceDialog from "@finances/components/InvoiceDialog";
import { useAuth } from "@/contexts/AuthContext";
import { useTestOptions } from "@labs/hooks/useTestOptions";
import { usePaymentMethods } from "@finances/hooks/usePaymentMethods";
import { useBankCards } from "@finances/hooks/useBankCards";
import { useDoctorReferrals } from "@doctor-referrals/hooks/useDoctorReferrals";
import { apiClient } from "@/lib/api";

export default function PatientAndTestDialog({
    open,
    setOpen,
    onSuccess,
}: {
    open: boolean;
    setOpen: (val: boolean) => void;
    onSuccess?: (data: any) => void;
}) {
    const { toast } = useToast();
    const { user } = useAuth();
    const safeSetOpen = (val: boolean) => setOpen?.(val);

    /** ---------------------- Patient State ---------------------- */
    const [patientForm, setPatientForm] = useState<any>(null);
    const [patientError, setPatientError] = useState<any>({});

    /** ---------------------- Test Selection ---------------------- */
    const { testTypes, testNames } = useTestOptions();
    const [selectedTests, setSelectedTests] = useState<any[]>([]);
    const [testError, setTestError] = useState<string | null>(null);
    const [search, setSearch] = useState("");
    const inputRef = useRef<HTMLInputElement>(null);
    const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
    const optionRefs = useRef<(HTMLDivElement | null)[]>([]);
    const [isDropdownVisible, setIsDropdownVisible] = useState(false);

    /** ---------------------- Billing State ---------------------- */
    const [billing, setBilling] = useState({
        status: "",
        paidAmount: 0,
        paymentMethod: "",
        bankName: "",
        discountType: "percentage",
        discount: 0,                   // % discount
        fixedDiscount: 0,
        referralDoctor: "",
        searchDoctor: "",
        showSuggestions: false,
    });
    const [billingError, setBillingError] = useState({});
    const [isPaymentMethodDialogOpen, setIsPaymentMethodDialogOpen] = useState(false);
    const [showPaymentMethod, setShowPaymentMethod] = useState(false);

    /** ---------------------- External Data (hooks) ---------------------- */
    const { methods = [], fetchMethods } = usePaymentMethods();
    const { cards = [] } = useBankCards();
    const [searchDoctor, setSearchDoctor] = useState("");
    const { referrals: doctors } = useDoctorReferrals();
    const [selectedDoctorId, setSelectedDoctorId] = useState<string | undefined>();

    /** ---------------------- Invoice State ---------------------- */
    const [generatedInvoice, setGeneratedInvoice] = useState<any>(null);
    const [showInvoice, setShowInvoice] = useState(false);

    // Mobile state for tabs
    const [activeTab, setActiveTab] = useState<"patient" | "tests">("patient");
    const [isLoading, setIsLoading] = useState(false);

    /** ---------------------- Derived Data ---------------------- */
    const allTests = useMemo(
        () =>
            testTypes.flatMap((type) =>
                (testNames[type] || []).map((t: any) => ({ ...t, type }))
            ),
        [testTypes, testNames]
    );

    const filteredTests = useMemo(
        () =>
            allTests.filter(
                (t: any) =>
                    !selectedTests.some((sel) => sel._id === t._id) &&
                    (t.testName.toLowerCase().includes(search.toLowerCase()) ||
                        (t.type || "").toLowerCase().includes(search.toLowerCase()))
            ),
        [allTests, selectedTests, search]
    );

    const filteredDoctors = useMemo(
        () =>
            doctors.filter((doctor) =>
                doctor.doctorName.toLowerCase().includes(searchDoctor.toLowerCase())
            ),
        [doctors, searchDoctor]
    );

    /* ------- Discount Calculatiosn--------------*/

    const subtotal = selectedTests.reduce(
        (sum, t) => sum + (Number(t.price) || 0),
        0
    );

    let discountAmount = 0;

    if (billing.discountType === "percentage") {
        discountAmount = subtotal * (Number(billing.discount || 0) / 100);
    }

    if (billing.discountType === "fixed") {
        discountAmount = Math.min(
            Number(billing.fixedDiscount || 0),
            subtotal
        );
    }

    const totalPrice = Math.max(subtotal - discountAmount, 0);


    /** ---------------------- Utility Functions ---------------------- */
    const addTest = (test: any) => {
        setSelectedTests((prev) => [...prev, test]);
        setSearch("");
        setTestError(null);
        setHighlightedIndex(-1);
        setIsDropdownVisible(false);
        setTimeout(() => inputRef.current?.focus(), 100);
    };

    const handleRemoveTest = (id: string) =>
        setSelectedTests((prev) => prev.filter((t) => t._id !== id));

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setHighlightedIndex((prev) =>
                prev < filteredTests.length - 1 ? prev + 1 : prev
            );
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : 0));
        } else if (e.key === "Enter") {
            e.preventDefault();
            // FIX: Only add test if dropdown is visible and there are filtered tests
            if (isDropdownVisible && filteredTests.length > 0) {
                if (highlightedIndex >= 0 && highlightedIndex < filteredTests.length) {
                    addTest(filteredTests[highlightedIndex]);
                } else if (filteredTests[0]) {
                    addTest(filteredTests[0]);
                }
            }
            // If dropdown is not visible, do nothing on Enter press
        } else if (e.key === "Escape") {
            // NEW: Close dropdown on Escape
            setIsDropdownVisible(false);
            setHighlightedIndex(-1);
        }
    };

    // NEW: Handle input focus to show dropdown
    const handleInputFocus = () => {
        if (search && filteredTests.length > 0) {
            setIsDropdownVisible(true);
        }
    };

    // NEW: Handle input blur with delay to allow click events
    const handleInputBlur = () => {
        setTimeout(() => {
            setIsDropdownVisible(false);
            setHighlightedIndex(-1);
        }, 200);
    };

    // Update search handler to manage dropdown visibility
    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearch(e.target.value);
        setHighlightedIndex(0);

        // Show dropdown only when there's search text and filtered results
        if (e.target.value.trim() && filteredTests.length > 0) {
            setIsDropdownVisible(true);
        } else {
            setIsDropdownVisible(false);
        }
    };


    useEffect(() => {
        if (highlightedIndex >= 0 && optionRefs.current[highlightedIndex]) {
            optionRefs.current[highlightedIndex]?.scrollIntoView({
                block: "nearest",
                behavior: "smooth",
            });
        }
    }, [highlightedIndex]);



    const handleBillingFieldChange = (field: string, value: any) => {
        setBilling((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    /** ---------------------- Validation ---------------------- */
    function validatePatient(form: any) {
        const err: any = {};

        // Required fields
        if (!form?.fullName?.trim()) err.fullName = "Full Name required";
        if (!form?.gender) err.gender = "Gender required";
        if (!form?.dateOfBirth && !form?.ageYears) err.dateOfBirth = "DOB or Age required";

        // Manual MR No validation
        if (form?.isManualPatientId && !form?.patientId?.trim()) {
            err.patientId = "Patient ID / MR No required if manual entry is enabled";
        }


        // Contact number validation
        const hasNoMobile = form?.noMobile === true;
        const contactNumber = form?.contactNumber?.trim();

        if (!hasNoMobile) {
            // Patient SHOULD have mobile number
            if (!contactNumber) {
                err.contactNumber = "Contact number required";
            } else if (!/^03\d{9}$/.test(contactNumber)) {
                err.contactNumber = "Must be 03XXXXXXXXX format";
            }
        }
        // If hasNoMobile is true, skip contact number validation

        return err;
    }

    function validateBilling(billing: any) {
        const err: any = {};
        if (billing.status === "Paid" && Number(billing.paidAmount) !== totalPrice) {
            err.paidAmount = `Full payment required (Rs. ${totalPrice})`;
        }
        if (
            billing.status === "Partially Paid" &&
            (!billing.paidAmount ||
                Number(billing.paidAmount) <= 0 ||
                Number(billing.paidAmount) >= totalPrice)
        ) {
            err.paidAmount = `Enter partial amount less than Rs. ${totalPrice}`;
        }
        if (!billing.status) {
            err.status = "Payment status is required";
        }
        return err;
    }

    /** ---------------------- Effects ---------------------- */
    useEffect(() => {
        if (billing.status === "Paid") {
            setBilling((prev) => ({ ...prev, paidAmount: totalPrice }));
        } else if (billing.status === "Unpaid") {
            setBilling((prev) => ({ ...prev, paidAmount: 0 }));
        }
    }, [billing.status, totalPrice]);

    const cleanPatientData = (patientData: any) => {
        const cleanedData = { ...patientData };
        if (patientData.dobMode === "age" && patientData.ageYears) {
            const birthYear = new Date().getFullYear() - Math.floor(patientData.ageYears);
            cleanedData.dateOfBirth = new Date(birthYear, 0, 1);
        }
        return cleanedData;
    };

    /** ---------------------- Submit Handler ---------------------- */
    const handleRegisterAndCreateTests = async () => {
        const pErr = patientForm ? validatePatient(patientForm) : { fullName: "Enter patient details" };
        setPatientError(pErr);

        if (!selectedTests.length) setTestError("Select at least one test");
        else setTestError(null);

        const bErr = validateBilling(billing);
        setBillingError(bErr);

        if (!billing.status || Object.keys(pErr).length || testError || Object.keys(bErr).length) {
            toast({ title: "Please fill required fields!", variant: "destructive" });
            return;
        }

        setIsLoading(true);

        const cleanedPatientData = cleanPatientData(patientForm);
        const { noMobile, ...patientDataForBackend } = cleanedPatientData;

        if (patientForm?.isManualPatientId) {
            patientDataForBackend.patientId = patientForm.patientId;
        }

        try {
            // ✅ PRODUCTION FIX: Check if same patient (mobile + name)
            const isSamePatient = generatedInvoice?.patient &&
                generatedInvoice.patient.contactNumber === patientForm?.contactNumber &&
                generatedInvoice.patient.fullName === patientForm?.fullName;

            const shouldUpdate = !!generatedInvoice?._id && isSamePatient;

            const res = await apiClient.post("/patients/quick-test", {
                patient: {
                    ...patientDataForBackend,
                    patientType: patientForm?.patientType || "normal",
                    defaultDiscount: patientForm?.defaultDiscount || 0,
                },
                tests: selectedTests.map((t) => ({
                    test: t._id,
                    testName: t.testName,
                    price: t.price,
                    referredDoctorId: selectedDoctorId,
                    referredByName: searchDoctor || "",
                })),
                invoice: {
                    ...billing,
                    discountType: billing.discountType,
                    discount: billing.discountType === "percentage" ? billing.discount : 0,
                    fixedDiscount: billing.discountType === "fixed" ? billing.fixedDiscount : 0,
                    totalAmount: totalPrice,
                    createdBy: user?._id || user?.id,
                    visitDate: new Date(),
                },
                isUpdate: shouldUpdate,
                existingInvoiceId: shouldUpdate ? generatedInvoice?._id : undefined,
            });

            toast({
                title: shouldUpdate ? "Invoice Updated!" : "Patient & Tests Registered!",
                description: `Invoice #${res.data?.invoice?.invoiceNumber || ""}`,
            });

            onSuccess?.(res.data);

            // ✅ SMART INVOICE MANAGEMENT
            if (shouldUpdate) {
                // Same patient - update existing invoice
                setGeneratedInvoice({
                    ...res.data.invoice,
                    patient: res.data.patient,
                });
            } else {
                // Different patient - create new invoice
                setGeneratedInvoice({
                    ...res.data.invoice,
                    patient: res.data.patient,
                });
            }

            // Update patient form with latest data
            if (res.data.patient) {
                setPatientForm(res.data.patient);
            }

            setShowInvoice(true);

        } catch (err: any) {
            toast({
                title: "Registration Failed",
                description: err?.response?.data?.message || err.message || "Unknown error",
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    };

    /**---------------------------Accedental Dialog CLose Prevention--------------------------------------- */
    const hasUnsavedData = useMemo(() => {
        return patientForm?.fullName || selectedTests.length > 0 || billing.status;
    }, [patientForm, selectedTests, billing.status]);

    const [showCloseConfirm, setShowCloseConfirm] = useState(false);

    // Dialog close handler
    const handleDialogClose = (val: boolean) => {
        if (!val && hasUnsavedData) {
            setShowCloseConfirm(true);
        } else {
            safeSetOpen(val);
        }
    };

    // Button close handler
    const handleCloseButton = () => {
        if (hasUnsavedData) {
            setShowCloseConfirm(true);
        } else {
            safeSetOpen(false);
        }
    };

    // Confirm close
    const confirmClose = () => {
        safeSetOpen(false);
        setShowCloseConfirm(false);
    };

    // Cancel close
    const cancelClose = () => {
        setShowCloseConfirm(false);
    };

    /** ---------------------- Normalized Patient ---------------------- */
    const normalizedPatient = generatedInvoice?.patient || patientForm;

    /** ---------------------- Mobile Tabs ---------------------- */
    const MobileTabs = () => (
        <div className="flex border-b border-gray-200 dark:border-gray-700 mb-4 lg:hidden">
            <button
                className={`flex-1 py-3 px-4 text-center font-medium ${activeTab === "patient"
                    ? "border-b-2 border-blue-500 text-blue-600 dark:text-blue-400"
                    : "text-gray-500 dark:text-gray-400"}`}
                onClick={() => setActiveTab("patient")}
            >
                <UserPlus className="h-4 w-4 mx-auto mb-1" />
                Patient Info
            </button>
            <button
                className={`flex-1 py-3 px-4 text-center font-medium ${activeTab === "tests"
                    ? "border-b-2 border-blue-500 text-blue-600 dark:text-blue-400"
                    : "text-gray-500 dark:text-gray-400"}`}
                onClick={() => setActiveTab("tests")}
            >
                <TestTube className="h-4 w-4 mx-auto mb-1" />
                Tests & Billing
                {selectedTests.length > 0 && (
                    <Badge className="ml-1 h-5 w-5 p-0 text-xs bg-blue-500">
                        {selectedTests.length}
                    </Badge>
                )}
            </button>
        </div>
    );

    /** ---------------------- UI ---------------------- */
    return (
        <>
            <Dialog open={open} onOpenChange={handleDialogClose}>
                <DialogContent className="animate-fade-in p-0 max-w-[95vw] w-[95vw] lg:w-[78vw] h-[90dvh] lg:max-h-[90vh] overflow-hidden flex flex-col">

                    {/* Loading Overlay */}
                    {isLoading && (
                        <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center animate-fade-in">
                            <div className="bg-white dark:bg-gray-900 rounded-lg p-8 flex flex-col items-center gap-4 shadow-2xl border">
                                <Loader2 className="h-12 w-12 animate-spin text-blue-500" />
                                <div className="text-center">
                                    <h3 className="font-semibold text-lg text-gray-900 dark:text-white">
                                        Creating Invoice...
                                    </h3>
                                    <p className="text-gray-600 dark:text-gray-400 mt-2">
                                        Please wait while we register the patient and generate invoice
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Mobile Header */}
                    <div className="flex items-center justify-between p-4 border-b lg:hidden flex-shrink-0">
                        <DialogTitle className="text-lg font-semibold">
                            {activeTab === "patient" ? "Patient Registration" : "Tests & Billing"}
                        </DialogTitle>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleCloseButton}
                            className="h-8 w-8 p-0"
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    </div>

                    {/* Scrollable Content Area */}
                    <div className="flex-1 overflow-auto">
                        <div className="flex flex-col lg:flex-row gap-4 w-full px-4 py-2 lg:py-4 mx-auto min-h-0">
                            {/* Mobile Tabs */}
                            <MobileTabs />

                            {/* LEFT: Patient Registration */}
                            <Card className={`w-full lg:flex-1 lg:min-w-[340px] lg:max-w-[570px] shadow-lg rounded-xl border border-border bg-white dark:bg-gray-900 dark:border-gray-700 ${activeTab !== "patient" ? "hidden lg:block" : "block"
                                }`}>
                                <CardContent className="pt-4 lg:pt-6 px-4 lg:px-7">
                                    <div className="flex items-center justify-between mb-4 lg:hidden">
                                        <h3 className="text-lg font-semibold flex items-center gap-2">
                                            <UserPlus className="h-5 w-5" />
                                            Patient Details
                                        </h3>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setActiveTab("tests")}
                                        >
                                            Next: Tests
                                        </Button>
                                    </div>
                                    <PatientRegistrationForm
                                        onSubmitSuccess={setPatientForm}
                                        onChange={setPatientForm}
                                        submitLabel="Register"
                                        isSubmitting={false}
                                        showSubmitButton={false}
                                    />
                                    {Object.values(patientError).map(
                                        (msg, idx) =>
                                            msg && (
                                                <div key={idx} className="text-red-500 dark:text-red-400 text-xs mt-1">
                                                    {msg}
                                                </div>
                                            )
                                    )}
                                </CardContent>
                            </Card>

                            {/* RIGHT: Tests + Billing */}
                            <Card className={`w-full lg:flex-1 lg:min-w-[340px] lg:max-w-[570px] shadow-lg rounded-xl border border-border bg-white dark:bg-gray-900 dark:border-gray-700 ${activeTab !== "tests" ? "hidden lg:block" : "block"
                                }`}>
                                <CardHeader className="border-b border-muted pb-3 px-4 lg:px-7 pt-4 lg:pt-6 bg-gradient-to-r from-blue-100 to-transparent dark:from-gray-800 dark:to-transparent dark:border-gray-700 flex-shrink-0">
                                    <div className="flex items-center gap-2">
                                        <TestTube className="h-6 w-6 lg:h-7 lg:w-7 text-sky-500" />
                                        <span className="text-xl lg:text-2xl font-bold text-sky-700 dark:text-white tracking-tight">
                                            Select Laboratory Tests
                                        </span>
                                        {selectedTests.length > 0 && (
                                            <Badge
                                                variant="secondary"
                                                className="ml-auto text-sm px-2 lg:px-3 py-1 rounded-full bg-sky-100 text-sky-700 dark:bg-gray-700 dark:text-gray-200"
                                            >
                                                <ShoppingCart className="h-3 w-3 lg:h-4 lg:w-4 mr-1" />
                                                {selectedTests.length} selected
                                            </Badge>
                                        )}
                                    </div>
                                </CardHeader>

                                <CardContent className="pt-4 lg:pt-6 px-4 lg:px-7 space-y-4 lg:space-y-7 overflow-auto flex-1">
                                    {/* Mobile Back Button */}
                                    <div className="flex items-center justify-between lg:hidden flex-shrink-0">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setActiveTab("patient")}
                                            className="flex items-center gap-2"
                                        >
                                            <X className="h-4 w-4" />
                                            Back
                                        </Button>
                                        <div className="text-sm text-gray-500 dark:text-gray-400">
                                            Step 2 of 2
                                        </div>
                                    </div>

                                    {/* Test Search + Add */}
                                    <div className="flex gap-3 items-center flex-shrink-0">
                                        <div className="flex-1 relative">
                                            <Input
                                                ref={inputRef}
                                                placeholder="Search tests..."
                                                value={search}
                                                onChange={handleSearchChange} // UPDATED
                                                onKeyDown={handleKeyDown}
                                                onFocus={handleInputFocus} // NEW
                                                onBlur={handleInputBlur} // NEW
                                                autoFocus

                                                className="h-12 pl-10 text-base dark:bg-gray-800 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                                            />
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground dark:text-gray-400" />

                                            {isDropdownVisible && filteredTests.length > 0 && (
                                                <div className="absolute w-full z-20 bg-white dark:bg-gray-800 border dark:border-gray-600 rounded shadow-lg mt-1 max-h-52 overflow-y-auto">
                                                    {filteredTests.slice(0, 8).map((test, idx) => (
                                                        <div
                                                            key={test._id}
                                                            ref={(el) => (optionRefs.current[idx] = el)}
                                                            className={`flex items-center justify-between px-3 py-2 cursor-pointer rounded-sm ${idx === highlightedIndex
                                                                ? "bg-blue-100 dark:bg-gray-700 text-accent-foreground"
                                                                : "hover:bg-gray-100 dark:hover:bg-gray-700"
                                                                }`}
                                                            onMouseEnter={() => setHighlightedIndex(idx)}
                                                            onClick={() => addTest(test)}
                                                        >
                                                            <div className="flex-1 min-w-0">
                                                                <span className="font-medium dark:text-white truncate block">
                                                                    {test.testName}
                                                                </span>
                                                                <span className="text-xs text-muted-foreground dark:text-gray-400">
                                                                    {test.type}
                                                                </span>
                                                                {test.timeRequired && (
                                                                    <span className="text-xs text-muted-foreground dark:text-gray-400">
                                                                        • {test.timeRequired}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <span className="font-semibold dark:text-white whitespace-nowrap ml-2">
                                                                Rs. {test.price}
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    {testError && (
                                        <div className="text-red-500 dark:text-red-400 text-xs mt-1">{testError}</div>
                                    )}

                                    {/* Selected Tests */}
                                    <div className="flex-1 min-h-0">
                                        <h3 className="font-semibold text-lg flex items-center gap-2 mb-2 flex-shrink-0">
                                            <ShoppingCart className="h-5 w-5" />
                                            Selected Tests
                                        </h3>
                                        {selectedTests.length > 0 ? (
                                            <div className="space-y-2 max-h-[200px] lg:max-h-[300px] overflow-auto">
                                                {selectedTests.map((test, idx) => (
                                                    <Card
                                                        key={test._id}
                                                        className="border border-muted-foreground/10 rounded-lg bg-sky-50/40 dark:bg-gray-800/50 dark:border-gray-600"
                                                    >
                                                        <CardContent className="p-3 lg:p-4 flex items-center justify-between">
                                                            <div className="flex-1 flex items-center gap-3 min-w-0">
                                                                <Badge
                                                                    variant="secondary"
                                                                    className="text-xs font-bold min-w-[2rem] justify-center bg-sky-100 text-sky-700 dark:bg-gray-700 dark:text-gray-200 flex-shrink-0"
                                                                >
                                                                    {idx + 1}
                                                                </Badge>
                                                                <div className="flex-1 min-w-0">
                                                                    <h4 className="font-medium text-foreground dark:text-white truncate">
                                                                        {test.testName}
                                                                    </h4>
                                                                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                                                                        <span className="text-base lg:text-lg font-bold text-primary dark:text-blue-300">
                                                                            Rs. {test.price}
                                                                        </span>
                                                                        {test.type && (
                                                                            <Badge variant="outline" className="text-xs dark:border-gray-600 dark:text-gray-300">
                                                                                {test.type}
                                                                            </Badge>
                                                                        )}
                                                                        {test.timeRequired && (
                                                                            <span className="text-xs text-muted-foreground dark:text-gray-400">
                                                                                • {test.timeRequired}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() => handleRemoveTest(test._id)}
                                                                className="text-destructive flex-shrink-0 ml-2"
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </CardContent>
                                                    </Card>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="rounded-xl border-2 border-dashed border-muted-foreground/25 bg-white/50 dark:bg-gray-800/50 dark:border-gray-600 p-6 text-center">
                                                <TestTube className="h-8 w-8 lg:h-12 lg:w-12 mx-auto mb-2 lg:mb-4 text-muted-foreground/50 dark:text-gray-500" />
                                                <p className="text-muted-foreground dark:text-gray-400 text-sm">No tests selected yet</p>
                                                <p className="text-xs text-muted-foreground/75 dark:text-gray-500 mt-1">
                                                    Search above to add tests
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    {/* Total */}
                                    <div className="flex pt-4 lg:pt-6 pb-2 flex-shrink-0">
                                        <div className="ml-auto text-xl lg:text-2xl font-extrabold text-sky-500 dark:text-blue-400">
                                            Total Payable:{" "}
                                            <span className="text-primary dark:text-blue-300">Rs. {totalPrice}</span>
                                        </div>
                                    </div>

                                    {/* Billing Section */}
                                    <div className="border-t pt-4 lg:pt-6 flex-shrink-0">
                                        <BillingPaymentSection
                                            value={billing}
                                            onChange={setBilling}
                                            errors={billingError}
                                            doctors={doctors}
                                            methods={methods}
                                            cards={cards}
                                            isPaymentMethodDialogOpen={isPaymentMethodDialogOpen}
                                            setIsPaymentMethodDialogOpen={setIsPaymentMethodDialogOpen}
                                            fetchMethods={fetchMethods}
                                            filteredDoctors={filteredDoctors}
                                            status={billing.status}
                                            setStatus={(val) => handleBillingFieldChange("status", val)}
                                            paidAmount={billing.paidAmount}
                                            setPaidAmount={(val) => handleBillingFieldChange("paidAmount", val)}
                                            paymentMethod={billing.paymentMethod}
                                            setPaymentMethod={(val) => handleBillingFieldChange("paymentMethod", val)}
                                            bankName={billing.bankName}
                                            setBankName={(val) => handleBillingFieldChange("bankName", val)}
                                            discountType={billing.discountType}
                                            setDiscountType={(val) =>
                                                handleBillingFieldChange("discountType", val)
                                            }
                                            discount={billing.discount}
                                            setDiscount={(val) => handleBillingFieldChange("discount", val)}
                                            fixedDiscount={billing.fixedDiscount}
                                            setFixedDiscount={(val) =>
                                                handleBillingFieldChange("fixedDiscount", val)
                                            }
                                            subtotal={subtotal} 
                                            referralDoctor={selectedDoctorId}
                                            setReferralDoctor={(val) => {
                                                setSelectedDoctorId(val);
                                                handleBillingFieldChange("referralDoctor", val);
                                            }}
                                            searchDoctor={searchDoctor}
                                            setSearchDoctor={(val) => {
                                                setSearchDoctor(val);
                                                handleBillingFieldChange("searchDoctor", val);
                                            }}
                                            showSuggestions={billing.showSuggestions}
                                            setShowSuggestions={(val) =>
                                                handleBillingFieldChange("showSuggestions", val)
                                            }
                                            showPaymentMethod={showPaymentMethod}
                                            setShowPaymentMethod={setShowPaymentMethod}
                                        />
                                    </div>

                                    {Object.values(billingError).map(
                                        (msg, idx) =>
                                            msg && (
                                                <div key={idx} className="text-red-500 dark:text-red-400 text-xs mt-1">
                                                    {msg}
                                                </div>
                                            )
                                    )}

                                    {/* Final Actions */}
                                    <div className="pt-6 lg:pt-8 flex flex-col lg:flex-row justify-center lg:justify-end gap-3 flex-shrink-0">
                                        <Button
                                            variant="outline"
                                            size="lg"
                                            className="w-full lg:w-auto order-2 lg:order-1"
                                            onClick={() => safeSetOpen(false)}
                                        >
                                            Close
                                        </Button>

                                        <Button
                                            size="lg"
                                            className="w-full lg:w-auto order-1 lg:order-2 relative"
                                            onClick={handleRegisterAndCreateTests}
                                            disabled={isLoading} // Disable when loading
                                        >
                                            {isLoading ? (
                                                <>
                                                    <Loader2 className="h-5 w-5 animate-spin mr-2" />
                                                    Processing...
                                                </>
                                            ) : (
                                                "Register & Create Invoice"
                                            )}
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {/* --------------- Close Confirmation Dialog-------------- **/}
            <Dialog open={showCloseConfirm} onOpenChange={setShowCloseConfirm}>
                <DialogContent className="sm:max-w-md">
                    <DialogTitle>Unsaved Changes</DialogTitle>
                    <div className="space-y-4">
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                            You have unsaved changes. Are you sure you want to close? All data will be lost.
                        </p>
                        <div className="flex gap-3 justify-end">
                            <Button variant="outline" onClick={cancelClose}>
                                Cancel
                            </Button>
                            <Button variant="destructive" onClick={confirmClose}>
                                Yes, Close
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {showInvoice && normalizedPatient && (
                <InvoiceDialog
                    open={showInvoice}
                    onClose={() => {
                        setShowInvoice(false);
                        safeSetOpen(false);
                        setPatientForm(null);
                        setSelectedTests([]);
                        setBilling({
                            status: "",
                            paidAmount: 0,
                            paymentMethod: "",
                            bankName: "",
                            discountType: "percentage",
                            discount: 0,
                            fixedDiscount: 0,
                            referralDoctor: "",
                            searchDoctor: "",
                            showSuggestions: false,
                        });
                        onSuccess?.();
                    }}
                    onBackToEdit={() => {
                        setShowInvoice(false);
                        setActiveTab("tests");
                    }}
                    onSuccess={() => {
                        setShowInvoice(false);
                        safeSetOpen(false);
                        setPatientForm(null);
                        setSelectedTests([]);
                        setBilling({
                            status: "",
                            paidAmount: 0,
                            paymentMethod: "",
                            bankName: "",
                            discount: 0,
                            referralDoctor: "",
                            searchDoctor: "",
                            showSuggestions: false,
                        });
                        onSuccess?.();
                    }}
                    patient={{
                        ...normalizedPatient,
                        patientType: normalizedPatient?.patientType
                    }}
                    tests={selectedTests.map((t) => ({
                        name: t.testName || t.name,
                        price: t.price,
                        ...t,
                    }))}
                    discount={billing.discount}
                    totalAmount={totalPrice}
                    invoice={generatedInvoice}
                    showCloseConfirm={true}
                    closeConfirmMessage="You'll return to patient registration form."
                />
            )}
        </>
    );
}

/** ---------------------- Helper Functions ---------------------- */
function normalizeDob(dob: any): Date | undefined {
    if (!dob) return undefined;
    if (typeof dob === "string") return new Date(dob);
    if (dob && typeof dob === "object" && "$date" in dob) return new Date(dob.$date);
    return undefined;
}

function computeAgeLabel(dobLike?: any, birthYear?: number): string {
    const dob = normalizeDob(dobLike);
    if (dob) {
        const today = new Date();
        let years = today.getFullYear() - dob.getFullYear();
        const m = today.getMonth() - dob.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) years--;
        if (years >= 0) return `${years} ${years === 1 ? "year" : "years"}`;
    }
    if (typeof birthYear === "number" && birthYear > 0) {
        const years = new Date().getFullYear() - birthYear;
        return `${years} ${years === 1 ? "year" : "years"}`;
    }
    return "N/A";
}