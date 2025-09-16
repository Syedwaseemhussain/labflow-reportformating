import React, { useState, useMemo, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, Search, ShoppingCart, TestTube, UserPlus } from "lucide-react";
import { DialogContent } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import { Badge } from "@/components/ui/badge";
import BillingPaymentSection from "./BillingPaymentSection";
import PatientRegistrationForm from "@patients/pages/PatientRegistrationForm";
import InvoiceDialog from "@finances/components/InvoiceDialog";

import { useAuth } from "@/contexts/AuthContext";
// Real hooks (replace with your actual paths)
import { useTestOptions } from "@labs/hooks/useTestOptions";
import { usePaymentMethods } from "@finances/hooks/usePaymentMethods";
import { useBankCards } from "@finances/hooks/useBankCards";
import { useDoctorReferrals } from "@doctor-referrals/hooks/useDoctorReferrals";
import { apiClient } from "@/lib/api";

export default function PatientAndTestDialog({ onSuccess }: { onSuccess?: (data: any) => void }) {
    const { toast } = useToast();
    const { user } = useAuth();

    // Patient registration (parent controls all data)
    const [patientForm, setPatientForm] = useState<any>(null);
    const [patientError, setPatientError] = useState<any>({});

    // Test selection
    const { testTypes, testNames } = useTestOptions();
    const [selectedTests, setSelectedTests] = useState<any[]>([]);
    const [testError, setTestError] = useState<string | null>(null);

    // Billing (set default status to "Paid")
    const [billing, setBilling] = useState({
        status,
        paidAmount: 0,
        paymentMethod: "",
        bankName: "",
        discount: 0,
        referralDoctor: "",
        searchDoctor: "",
        showSuggestions: false
    });
    const [billingError, setBillingError] = useState({});
    const [isPaymentMethodDialogOpen, setIsPaymentMethodDialogOpen] = useState(false);
    const [showPaymentMethod, setShowPaymentMethod] = useState(false);


    // Misc
    const [search, setSearch] = useState("");
    const inputRef = useRef<HTMLInputElement>(null);
    const [loading, setLoading] = useState(false);

    // Payment and doctor data
    const { methods = [], fetchMethods } = usePaymentMethods();
    const { cards = [] } = useBankCards();
    const { referrals: doctors = [] } = useDoctorReferrals();

    //Invoice
    const [hasRegistered, setHasRegistered] = useState(false);
    const [generatedInvoice, setGeneratedInvoice] = useState<any>(null);
    const [showInvoice, setShowInvoice] = useState(false);




    // All available lab tests (flattened)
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

    // Add and remove tests
    const addTest = (test: any) => {
        setSelectedTests((prev) => [...prev, test]);
        setSearch("");
        setTestError(null); // Clear test error on add
        setTimeout(() => inputRef.current?.focus(), 100);
    };
    const handleRemoveTest = (id: string) =>
        setSelectedTests((prev) => prev.filter((t) => t._id !== id));

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && filteredTests.length > 0) {
            addTest(filteredTests[0]);
            e.preventDefault();
        }
    };
    const handleBillingFieldChange = (field, value) => {
        setBilling(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const filteredDoctors = useMemo(
        () =>
            doctors.filter((doc) =>
                doc.doctorName.toLowerCase().includes(
                    (billing.searchDoctor || "").toLowerCase()
                )
            ),
        [doctors, billing.searchDoctor]
    );

    // Price calculation
    const subtotal = selectedTests.reduce((sum, t) => sum + (Number(t.price) || 0), 0);
    const discountValue = Number(billing?.discount || 0);
    const discountAmount = subtotal * (discountValue / 100);
    const totalPrice = subtotal - discountAmount;

    // -------- Validation Logic --------
    function validatePatient(form: any) {
        const err: any = {};
        if (!form?.fullName?.trim()) err.fullName = "Full Name required";
        if (!form?.gender) err.gender = "Gender required";
        if (!form?.dateOfBirth && !form?.ageYears) err.dateOfBirth = "DOB or Age required";
        if (!/^03\d{9}$/.test(form?.contactNumber || "")) err.contactNumber = "03XXXXXXXXX required";
        return err;
    }
    function validateBilling(billing: any) {
        const err: any = {};
        // PaidAmount required if Paid/Partially Paid
        if (billing.status === "Paid" && Number(billing.paidAmount) !== totalPrice) {
            err.paidAmount = `Full payment required (Rs. ${totalPrice})`;
        }
        if (billing.status === "Partially Paid" && (!billing.paidAmount || Number(billing.paidAmount) <= 0 || Number(billing.paidAmount) >= totalPrice)) {
            err.paidAmount = `Enter partial amount less than Rs. ${totalPrice}`;
        }

        if (!billing.status) {
            err.status = "Payment status is required";
        }
        return err;
    }
    useEffect(() => {
        if (billing.status === "Paid") {
            setBilling((prev) => ({
                ...prev,
                paidAmount: totalPrice,
            }));
        } else if (billing.status === "Unpaid") {
            setBilling((prev) => ({
                ...prev,
                paidAmount: 0,
            }));
        }
        // Partially Paid pe kuch nahi change karte (user input leta hai)
    }, [billing.status, totalPrice]);

    // Function to clean patient data before sending to API
    const cleanPatientData = (patientData: any) => {
        // Create a copy of the patient data
        const cleanedData = { ...patientData };

        // Remove ageYears field if it exists
        if ('ageYears' in cleanedData) {
            delete cleanedData.ageYears;
        }

        // If using age mode, calculate dateOfBirth from ageYears
        if (patientData.dobMode === 'age' && patientData.ageYears) {
            const birthYear = new Date().getFullYear() - Math.floor(patientData.ageYears);
            cleanedData.dateOfBirth = new Date(birthYear, 0, 1);
        }

        return cleanedData;
    };

    // -------- Main Button Handler (Atomic submit) --------
    const handleRegisterAndCreateTests = async () => {

        // 1. Patient validation
        let pErr = {};
        if (!patientForm) pErr = { fullName: "Enter patient details" };
        else pErr = validatePatient(patientForm);
        setPatientError(pErr);

        // 2. Test validation
        if (!selectedTests.length) setTestError("Select at least one test");
        else setTestError(null);

        // 3. Billing validation
        const bErr = validateBilling(billing);
        setBillingError(bErr);

        // **PATCH: Check for payment status before proceeding**
        if (!billing.status) {
            toast({ title: "Please select a payment status", variant: "destructive" });
            return;
        }

        // If any error, abort
        if (
            Object.keys(pErr).length ||
            testError ||
            Object.keys(bErr).length
        ) {
            toast({ title: "Please fill required fields!", variant: "destructive" });
            return;
        }

        // 4. Clean patient data before sending to API
        const cleanedPatientData = cleanPatientData(patientForm);

        // 5. Submit data to backend
        setLoading(true);
        try {
            const res = await apiClient.post("/patients/quick-test", {
                patient: cleanedPatientData,
                tests: selectedTests.map(t => ({
                    test: t._id,               // THIS IS CRITICAL!
                    testName: t.testName,
                    price: t.price,
                    referredDoctorId: t.referredDoctorId,
                    referredByName: t.referredByName,
                })),
                invoice: {
                    ...billing,
                    discount: discountValue,
                    totalAmount: totalPrice,
                    createdBy: user?._id || user?.id,
                    visitDate: new Date(),
                },

                // ✅ Tell backend if it's an update
                isUpdate: !!generatedInvoice?._id,
                existingInvoiceId: generatedInvoice?._id
            });
            //console.log("API Response:", res.data);

            toast({
                title: "Patient & Tests Registered!",
                description: `Invoice #${res.data?.invoice?.invoiceNumber || ""}`,
                //variant: "success",
            }); //console.log("Patient data:", cleanedPatientData);
            // Reset all state
           // setPatientForm(null);
            //setPatientError({});
            //setSelectedTests([]);
            //setTestError(null);
            // setBilling({
            //     status: "Paid", // reset to default
            //     paidAmount: 0,
            //     paymentMethod: "",
            //     bankName: "",
            //     discount: 0,
            //     referralDoctor: "",
            //     searchDoctor: "",
            //     showSuggestions: false
            // });
            // setBillingError({});
            onSuccess?.(res.data); // callback for parent if needed
            setGeneratedInvoice(res.data?.invoice);     //  Store invoice
            setShowInvoice(true);                       //  Show invoice dialog
        } catch (err: any) {
            toast({
                title: "Registration Failed",
                description: err?.response?.data?.message || err.message || "Unknown error",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const normalizedPatient = generatedInvoice?.patient
        ? {
            fullName: generatedInvoice.patient.fullName,
            contactNumber: generatedInvoice.patient.contactNumber,
            gender: generatedInvoice.patient.gender,
            patientId: generatedInvoice.patient.patientId || generatedInvoice.patient._id,
            dateOfBirth: generatedInvoice.patient.dateOfBirth,
            birthYear: generatedInvoice.patient.birthYear,
            age: computeAgeLabel(generatedInvoice.patient.dateOfBirth, generatedInvoice.patient.birthYear),
        }
        : patientForm ? {
            fullName: patientForm.fullName,
            contactNumber: patientForm.contactNumber,
            gender: patientForm.gender,
            patientId: patientForm.patientId,
            dateOfBirth: patientForm.dateOfBirth,
            birthYear: patientForm.birthYear,
            age: computeAgeLabel(patientForm.dateOfBirth, patientForm.birthYear),
        } : null;


    // Add this to your handleRegisterAndCreateTests function



    // And check the response


    // --- UI ---
    return (
        <>
            <DialogContent
                className="animate-fade-in"
                style={{
                    maxWidth: "95vw",
                    width: "78vw",
                    padding: 0,
                    overflowX: "hidden",
                    overflowY: "auto",
                    maxHeight: "90vh",
                }}
            >
                <div className="flex flex-col md:flex-row gap-8 w-full max-w-screen-xl px-4 py-8 mx-auto">
                    {/* -- LEFT: Patient Registration -- */}
                    <Card className="flex-1 min-w-[340px] max-w-[570px] shadow-lg rounded-2xl border border-border bg-white px-0 pb-6">
                        <CardHeader className="border-b border-muted pb-3 px-7 pt-6 flex items-center gap-2 bg-gradient-to-r from-primary/5 to-transparent">
                            <div className="flex items-center gap-2">
                                <UserPlus className="h-7 w-7 text-primary" />
                                <span className="text-2xl font-bold text-primary tracking-tight">Patient Registration</span>
                            </div>
                        </CardHeader>
                        <CardContent className="pt-6 px-7">
                            <PatientRegistrationForm
                                onSubmitSuccess={setPatientForm}
                                onChange={setPatientForm}
                                submitLabel="Register"
                                isSubmitting={loading}
                                showSubmitButton={false}
                            />
                            {Object.values(patientError).map((msg, idx) =>
                                msg ? (
                                    <div key={idx} className="text-red-500 text-xs mt-1">{msg}</div>
                                ) : null
                            )}
                        </CardContent>
                    </Card>

                    {/* -- RIGHT: Tests + Billing -- */}
                    <Card className="flex-1 min-w-[340px] max-w-[570px] shadow-lg rounded-2xl border border-border bg-white px-0 pb-6">
                        <CardHeader className="border-b border-muted pb-3 px-7 pt-6 bg-gradient-to-r from-blue-100 to-transparent">
                            <div className="flex items-center gap-2">
                                <TestTube className="h-7 w-7 text-sky-500" />
                                <span className="text-2xl font-bold text-sky-700 tracking-tight">
                                    Select Laboratory Tests
                                </span>
                                {selectedTests.length > 0 && (
                                    <Badge
                                        variant="secondary"
                                        className="ml-auto text-sm px-3 py-1 rounded-full bg-sky-100 text-sky-700"
                                    >
                                        <ShoppingCart className="h-4 w-4 mr-1" />
                                        {selectedTests.length} selected
                                    </Badge>
                                )}
                            </div>
                        </CardHeader>
                        <CardContent className="pt-6 px-7 space-y-7">
                            {/* Test Selection + error */}
                            <div className="flex gap-3 items-center">
                                <div className="flex-1 relative">
                                    <Input
                                        ref={inputRef}
                                        placeholder="Type test name or category, press Enter to add"
                                        value={search}
                                        onChange={e => setSearch(e.target.value)}
                                        onKeyDown={handleKeyDown}
                                        autoFocus
                                        className="h-12 pl-10 text-base"
                                    />
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                                    {search && filteredTests.length > 0 && (
                                        <div className="absolute w-full z-20 bg-white border rounded shadow mt-1 max-h-52 overflow-y-auto">
                                            {filteredTests.slice(0, 6).map((test) => (
                                                <div
                                                    key={test._id}
                                                    className="flex items-center justify-between px-3 py-2 cursor-pointer hover:bg-primary/5"
                                                    onClick={() => addTest(test)}
                                                >
                                                    <div>
                                                        <span className="font-medium">{test.testName}</span>
                                                        <span className="text-xs text-muted-foreground ml-2">{test.type}</span>
                                                    </div>
                                                    <span className="font-semibold text-primary">Rs. {test.price}</span>
                                                </div>
                                            ))}
                                            {filteredTests.length > 6 && (
                                                <div className="px-3 py-2 text-xs text-muted-foreground text-center">
                                                    More results, type to narrow...
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                                <Button
                                    type="button"
                                    onClick={() => {
                                        if (filteredTests.length > 0) addTest(filteredTests[0]);
                                    }}
                                    disabled={filteredTests.length === 0}
                                    className="h-12 px-6"
                                >
                                    <Plus className="h-4 w-4 mr-2" />
                                    Add Test
                                </Button>
                            </div>
                            {testError && (
                                <div className="text-red-500 text-xs mt-1">{testError}</div>
                            )}

                            {/* Selected Tests List */}
                            <div>
                                <h3 className="font-semibold text-lg flex items-center gap-2 mb-2">
                                    <ShoppingCart className="h-5 w-5" />
                                    Selected Tests
                                </h3>
                                {selectedTests.length > 0 ? (
                                    <div className="space-y-2">
                                        {selectedTests.map((test, idx) => (
                                            <Card
                                                key={test._id}
                                                className="border border-muted-foreground/10 rounded-lg bg-sky-50/40"
                                            >
                                                <CardContent className="p-4 flex items-center justify-between">
                                                    <div className="flex-1 flex items-center gap-3">
                                                        <Badge
                                                            variant="secondary"
                                                            className="text-xs font-bold min-w-[2rem] justify-center bg-sky-100 text-sky-700"
                                                        >
                                                            {idx + 1}
                                                        </Badge>
                                                        <div>
                                                            <h4 className="font-medium text-foreground">{test.testName}</h4>
                                                            <div className="flex items-center gap-2 mt-1">
                                                                <span className="text-lg font-bold text-primary">
                                                                    Rs. {test.price}
                                                                </span>
                                                                {test.type && (
                                                                    <Badge variant="outline" className="text-xs">
                                                                        {test.type}
                                                                    </Badge>
                                                                )}
                                                                {test.timeRequired && (
                                                                    <span className="text-xs text-muted-foreground">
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
                                                        className="text-destructive"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </CardContent>
                                            </Card>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="rounded-xl border-2 border-dashed border-muted-foreground/25 bg-white/50 p-6 text-center">
                                        <TestTube className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                                        <p className="text-muted-foreground">No tests selected yet</p>
                                        <p className="text-sm text-muted-foreground/75 mt-1">
                                            Type above to get started
                                        </p>
                                    </div>
                                )}
                            </div>

                            {/* Total */}
                            <div className="flex pt-6 pb-3">
                                <div className="ml-auto text-2xl font-extrabold text-sky-500">
                                    Total Payable: <span className="text-primary">Rs. {totalPrice}</span>
                                </div>
                            </div>

                            {/* Billing Section */}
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
                                // These make it work with legacy BillingPaymentSection code
                                status={billing.status}
                                setStatus={val => handleBillingFieldChange("status", val)}
                                paidAmount={billing.paidAmount}
                                setPaidAmount={val => handleBillingFieldChange("paidAmount", val)}
                                paymentMethod={billing.paymentMethod}
                                setPaymentMethod={val => handleBillingFieldChange("paymentMethod", val)}
                                bankName={billing.bankName}
                                setBankName={val => handleBillingFieldChange("bankName", val)}
                                discount={billing.discount}
                                setDiscount={val => handleBillingFieldChange("discount", val)}
                                referralDoctor={billing.referralDoctor}
                                setReferralDoctor={val => handleBillingFieldChange("referralDoctor", val)}
                                searchDoctor={billing.searchDoctor}
                                setSearchDoctor={val => handleBillingFieldChange("searchDoctor", val)}
                                showSuggestions={billing.showSuggestions}
                                setShowSuggestions={val => handleBillingFieldChange("showSuggestions", val)}
                                showPaymentMethod={showPaymentMethod}
                                setShowPaymentMethod={setShowPaymentMethod}
                            />

                            {Object.values(billingError).map((msg, idx) =>
                                msg ? (
                                    <div key={idx} className="text-red-500 text-xs mt-1">{msg}</div>
                                ) : null
                            )}

                            {/* Final Button */}
                            <div className="pt-8 space-y-2 text-center">
                                <Button
                                    className="w-full md:w-auto mt-2"
                                    size="lg"
                                    onClick={handleRegisterAndCreateTests}
                                    disabled={loading}
                                >
                                    {loading ? "Processing..." : "Register Patient & Create Tests"}
                                    <Plus className="h-5 w-5 ml-2" />
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </DialogContent>
            {showInvoice && normalizedPatient && (
                <>
                    <InvoiceDialog
                        open={showInvoice}
                        onClose={() => setShowInvoice(false)}
                        onBackToEdit={() => setShowInvoice(false)}
                        onSuccess={() => {
                            setShowInvoice(false);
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
                                showSuggestions: false
                            });
                            onSuccess?.(); // callback
                        }}
                        patient={generatedInvoice?.patientId || generatedInvoice?.patient || patientForm}
                        tests={
                            // First try: use the tests from API response (if they exist)
                            generatedInvoice?.tests ||
                            // Second try: use testIds from invoice (populated tests)
                            generatedInvoice?.testIds?.map(t => ({
                                name: t.testName || t.name || "Unknown Test",
                                price: t.price || 0,
                                ...t
                            })) ||
                            // Fallback: use selectedTests (but don't map if empty)
                            (selectedTests.length > 0 ? selectedTests.map(t => ({
                                name: t.testName || t.name,
                                price: t.price,
                                ...t
                            })) : [])
                        }
                        discount={generatedInvoice?.discount || billing.discount}
                        totalAmount={generatedInvoice?.totalAmount || totalPrice}
                        invoice={generatedInvoice}
                    />
                </>
            )}
        </>
    );
}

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
