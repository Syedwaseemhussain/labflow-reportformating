import React, { useState, useMemo, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, ShoppingCart, TestTube, UserPlus, X, Loader2, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import BillingPaymentSection from "./BillingPaymentSection";
import PatientRegistrationForm from "@patients/pages/PatientRegistrationForm";
import InvoiceDialog from "@finances/components/InvoiceDialog";
import { useTestOptions } from "@labs/hooks/useTestOptions";
import { usePaymentMethods } from "@finances/hooks/usePaymentMethods";
import { useBankCards } from "@finances/hooks/useBankCards";
import { useDoctorReferrals } from "@doctor-referrals/hooks/useDoctorReferrals";
import { useQuickTestRegistration } from "../hooks/useQuickTestRegistration";
import { useLabFormat } from "@/hooks/useLabFormat";

export default function PatientAndTestDialog({
    open,
    setOpen,
    onSuccess,
}: {
    open: boolean;
    setOpen: (val: boolean) => void;
    onSuccess?: (data: any) => void;
}) {
    // External data hooks
    const { testTypes, testNames } = useTestOptions();
    const { methods = [], fetchMethods } = usePaymentMethods();
    const { cards = [] } = useBankCards();
    const { referrals: doctors } = useDoctorReferrals();

    // Business logic hook
    const {
        isEditMode,
        patientForm,
        setPatientForm,
        patientError,
        selectedTests,
        testError,
        addTest,
        removeTest,
        billing,
        setBilling,
        billingError,
        selectedDoctorId,
        setSelectedDoctorId,
        searchDoctor,
        setSearchDoctor,
        isPaymentMethodDialogOpen,
        setIsPaymentMethodDialogOpen,
        showPaymentMethod,
        setShowPaymentMethod,
        generatedInvoice,
        showInvoice,
        setShowInvoice,
        isLoading,
        subtotal,
        totalPrice,
        handleSubmit,
        resetAll,
        updateBillingField,
        sampleCollectionType,
        setSampleCollectionType,
    } = useQuickTestRegistration();

    // -------------------- UI‑only state --------------------
    const [search, setSearch] = useState("");
    const [highlightedIndex, setHighlightedIndex] = useState(-1);
    const [isDropdownVisible, setIsDropdownVisible] = useState(false);
    const [activeTab, setActiveTab] = useState<"patient" | "tests">("patient");
    const [showCloseConfirm, setShowCloseConfirm] = useState(false);

    const inputRef = useRef<HTMLInputElement>(null);
    const optionRefs = useRef<(HTMLDivElement | null)[]>([]);

    const { sampleCollectionMode } = useLabFormat();

    const hasSampleBasedTest = selectedTests.some(
        (t) => t.type?.toLowerCase() !== "radiology"
    );;

    // -------------------- Derived data --------------------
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

    const hasUnsavedData = useMemo(
        () => patientForm?.fullName || selectedTests.length > 0 || billing.status,
        [patientForm, selectedTests, billing.status]
    );

    // -------------------- UI Handlers --------------------
    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearch(e.target.value);
        setHighlightedIndex(0);
        if (e.target.value.trim() && filteredTests.length > 0) {
            setIsDropdownVisible(true);
        } else {
            setIsDropdownVisible(false);
        }
    };

    const handleInputFocus = () => {
        if (search && filteredTests.length > 0) {
            setIsDropdownVisible(true);
        }
    };

    const handleInputBlur = () => {
        setTimeout(() => {
            setIsDropdownVisible(false);
            setHighlightedIndex(-1);
        }, 200);
    };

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
            if (isDropdownVisible && filteredTests.length > 0) {
                const test =
                    highlightedIndex >= 0 && highlightedIndex < filteredTests.length
                        ? filteredTests[highlightedIndex]
                        : filteredTests[0];
                if (test) {
                    addTest(test);
                    setSearch("");
                    setIsDropdownVisible(false);
                }
            }
        } else if (e.key === "Escape") {
            setIsDropdownVisible(false);
            setHighlightedIndex(-1);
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

    // -------------------- Dialog close handling --------------------
    const handleDialogClose = (val: boolean) => {
        if (!val && hasUnsavedData) {
            setShowCloseConfirm(true);
        } else {
            setOpen(val);
            if (!val) resetAll();
        }
    };

    const handleCloseButton = () => {
        if (hasUnsavedData) {
            setShowCloseConfirm(true);
        } else {
            setOpen(false);
            resetAll();
        }
    };

    const confirmClose = () => {
        setOpen(false);
        setShowCloseConfirm(false);
        resetAll();
    };

    const cancelClose = () => setShowCloseConfirm(false);

    const normalizedPatient = generatedInvoice?.patient || patientForm;

    // -------------------- Mobile Tabs Component --------------------
    const MobileTabs = () => (
        <div className="flex border-b border-gray-200 dark:border-gray-700 mb-4 lg:hidden">
            <button
                className={`flex-1 py-3 px-4 text-center font-medium ${activeTab === "patient"
                    ? "border-b-2 border-blue-500 text-blue-600 dark:text-blue-400"
                    : "text-gray-500 dark:text-gray-400"
                    }`}
                onClick={() => setActiveTab("patient")}
            >
                <UserPlus className="h-4 w-4 mx-auto mb-1" />
                Patient Info
            </button>
            <button
                className={`flex-1 py-3 px-4 text-center font-medium ${activeTab === "tests"
                    ? "border-b-2 border-blue-500 text-blue-600 dark:text-blue-400"
                    : "text-gray-500 dark:text-gray-400"
                    }`}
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

    // -------------------- Render --------------------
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

                    {/* Scrollable Content */}
                    <div className="flex-1 overflow-auto">
                        <div className="flex flex-col lg:flex-row gap-4 w-full px-4 py-2 lg:py-4 mx-auto min-h-0">
                            <MobileTabs />

                            {/* Left: Patient Registration */}
                            <Card
                                className={`w-full lg:flex-1 lg:min-w-[340px] lg:max-w-[570px] shadow-lg rounded-xl border border-border bg-white dark:bg-gray-900 dark:border-gray-700 ${activeTab !== "patient" ? "hidden lg:block" : "block"
                                    }`}
                            >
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

                            {/* Right: Tests + Billing */}
                            <Card
                                className={`w-full lg:flex-1 lg:min-w-[340px] lg:max-w-[570px] shadow-lg rounded-xl border border-border bg-white dark:bg-gray-900 dark:border-gray-700 ${activeTab !== "tests" ? "hidden lg:block" : "block"
                                    }`}
                            >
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

                                    {/* Test Search */}
                                    <div className="flex gap-3 items-center flex-shrink-0">
                                        <div className="flex-1 relative">
                                            <Input
                                                ref={inputRef}
                                                placeholder="Search tests..."
                                                value={search}
                                                onChange={handleSearchChange}
                                                onKeyDown={handleKeyDown}
                                                onFocus={handleInputFocus}
                                                onBlur={handleInputBlur}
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
                                                            onClick={() => {
                                                                addTest(test);
                                                                setSearch("");
                                                                setIsDropdownVisible(false);
                                                            }}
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
                                                                onClick={() => removeTest(test._id)}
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
                                                <p className="text-muted-foreground dark:text-gray-400 text-sm">
                                                    No tests selected yet
                                                </p>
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

                                    {/* Sample Collection */}
                                    {sampleCollectionMode === "basic" && selectedTests.length > 0 && hasSampleBasedTest && (
                                        <div className="border rounded-xl p-4 bg-gray-50 dark:bg-gray-800">
                                            <h3 className="text-sm font-semibold mb-3">
                                                Sample Collection
                                            </h3>

                                            <div className="flex gap-3">
                                                {[
                                                    { value: "lab", label: "Collected at Lab" },
                                                    { value: "outside", label: "Collected Outside" },
                                                    { value: "home", label: "Home Collection" },
                                                ].map((option) => (
                                                    <button
                                                        key={option.value}
                                                        type="button"
                                                        onClick={() =>
                                                            setSampleCollectionType(option.value as "lab" | "outside" | "home")
                                                        }
                                                        className={`px-4 py-2 rounded-lg border text-sm transition
            ${sampleCollectionType === option.value
                                                                ? "bg-primary text-white border-green-500"
                                                                : "bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600"
                                                            }`}
                                                    >
                                                        {option.label}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    {/* Billing Section */}
                                    <div className="border-t pt-4 lg:pt-6 flex-shrink-0">
                                        <BillingPaymentSection
                                            // Pass billing state and setters
                                            // value={billing}
                                            //onChange={setBilling}
                                            errors={billingError}
                                            doctors={doctors}
                                            methods={methods}
                                            cards={cards}
                                            isPaymentMethodDialogOpen={isPaymentMethodDialogOpen}
                                            setIsPaymentMethodDialogOpen={setIsPaymentMethodDialogOpen}
                                            fetchMethods={fetchMethods}
                                            filteredDoctors={filteredDoctors}

                                            // Status with showPaymentMethod sync
                                            status={billing.status}
                                            setStatus={(val) => {
                                                updateBillingField("status", val);
                                                const showPayment = val === "Paid" || val === "Partially Paid";
                                                setShowPaymentMethod(showPayment);
                                                if (showPayment && !billing.paymentMethod) {
                                                    updateBillingField("paymentMethod", "Cash");
                                                }
                                            }}

                                            paidAmount={billing.paidAmount}
                                            setPaidAmount={(val) => updateBillingField("paidAmount", val)}

                                            paymentMethod={billing.paymentMethod}
                                            setPaymentMethod={(val) => {
                                                updateBillingField("paymentMethod", val);
                                                if (val !== "Bank") updateBillingField("bankName", "");
                                            }}

                                            bankName={billing.bankName}
                                            setBankName={(val) => updateBillingField("bankName", val)}

                                            discountType={billing.discountType}
                                            setDiscountType={(val) => updateBillingField("discountType", val)}

                                            discount={billing.discount}
                                            setDiscount={(val) => updateBillingField("discount", val)}

                                            fixedDiscount={billing.fixedDiscount}
                                            setFixedDiscount={(val) => updateBillingField("fixedDiscount", val)}

                                            subtotal={subtotal}

                                            referralDoctor={selectedDoctorId}
                                            setReferralDoctor={(val) => {
                                                setSelectedDoctorId(val);
                                                updateBillingField("referralDoctor", val);
                                            }}

                                            searchDoctor={searchDoctor}
                                            setSearchDoctor={(val) => {
                                                setSearchDoctor(val);
                                                updateBillingField("searchDoctor", val);
                                            }}

                                            showSuggestions={billing.showSuggestions}
                                            setShowSuggestions={(val) => updateBillingField("showSuggestions", val)}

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
                                            onClick={handleCloseButton}
                                        >
                                            Close
                                        </Button>
                                        <Button
                                            size="lg"
                                            className="w-full lg:w-auto order-1 lg:order-2 relative"
                                            onClick={handleSubmit}
                                            disabled={isLoading}
                                        >
                                            {isLoading ? (
                                                <>
                                                    <Loader2 className="h-5 w-5 animate-spin mr-2" />
                                                    Processing...
                                                </>
                                            ) : (
                                                isEditMode ? "Update Invoice" : "Register & Create Invoice"
                                            )}
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Close Confirmation Dialog */}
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
                        setOpen(false);
                        resetAll();
                        onSuccess?.();
                    }}
                    onBackToEdit={() => {
                        setShowInvoice(false);
                        setActiveTab("tests");
                    }}
                    onSuccess={() => {
                        setShowInvoice(false);
                        setOpen(false);
                        resetAll();
                        onSuccess?.();
                    }}
                    patient={{
                        ...normalizedPatient,
                        patientType: normalizedPatient?.patientType,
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