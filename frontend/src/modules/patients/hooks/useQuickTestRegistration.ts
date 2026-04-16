// useQuickTestRegistration.ts
import { useState, useMemo, useCallback, useEffect } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient } from '@/lib/api';
import { dobFromAge } from '@/lib/utils';

export interface BillingState {
    status: 'Paid' | 'Unpaid' | 'Partially Paid' | '';
    paidAmount: number;
    paymentMethod: string;
    bankName: string;
    discountType: 'percentage' | 'fixed';
    discount: number;
    fixedDiscount: number;
    referralDoctor: string;
    searchDoctor: string;
    showSuggestions: boolean;
}

const initialBilling: BillingState = {
    status: '',
    paidAmount: 0,
    paymentMethod: '',
    bankName: '',
    discountType: 'percentage',
    discount: 0,
    fixedDiscount: 0,
    referralDoctor: '',
    searchDoctor: '',
    showSuggestions: false,
};

export function useQuickTestRegistration() {
    const { toast } = useToast();
    const { user } = useAuth();

    // ---- Patient ----
    const [patientForm, setPatientForm] = useState<any>(null);
    const [patientError, setPatientError] = useState<Record<string, string>>({});

    // ---- Tests ----
    const [selectedTests, setSelectedTests] = useState<any[]>([]);
    const [testError, setTestError] = useState<string | null>(null);

    // ---- Billing ----
    const [billing, setBilling] = useState<BillingState>(initialBilling);
    const [billingError, setBillingError] = useState<Record<string, string>>({});
    const [isDiscountManuallyChanged, setIsDiscountManuallyChanged] = useState(false);

    // ---- Doctor Selection (separate from billing) ----
    const [selectedDoctorId, setSelectedDoctorId] = useState<string | undefined>();
    const [searchDoctor, setSearchDoctor] = useState('');

    // ---- Payment Method Dialog ----
    const [isPaymentMethodDialogOpen, setIsPaymentMethodDialogOpen] = useState(false);
    const [showPaymentMethod, setShowPaymentMethod] = useState(false);

    // ---- Invoice ----
    const [generatedInvoice, setGeneratedInvoice] = useState<any>(null);
    const [showInvoice, setShowInvoice] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    // ---- Edit Mode ----
    const isEditMode = !!generatedInvoice?._id;

    //-------Sample Collection----------

    const [sampleCollectionType, setSampleCollectionType] =
        useState<'lab' | 'outside' | 'home'>('lab');

    // ---- Utility to update billing fields ----
    const setDiscountManually = useCallback((value: number) => {
        setIsDiscountManuallyChanged(true);
        setBilling(prev => ({
            ...prev,
            discount: value,
        }));
    }, []);

    const updateBillingField = useCallback(
        (field: keyof BillingState, value: any) => {
            setBilling(prev => ({
                ...prev,
                [field]: value,
            }));
        },
        []
    );

    const setFixedDiscountManually = useCallback((value: number) => {
        setIsDiscountManuallyChanged(true);
        setBilling(prev => ({
            ...prev,
            fixedDiscount: value,
        }));
    }, []);

    const setDiscountTypeManually = useCallback((type: 'percentage' | 'fixed') => {
        setIsDiscountManuallyChanged(true);
        setBilling(prev => ({
            ...prev,
            discountType: type,
        }));
    }, []);

    // ---- Derived ----
    const subtotal = useMemo(
        () => selectedTests.reduce((sum, t) => sum + (Number(t.price) || 0), 0),
        [selectedTests]
    );

    const totalPrice = useMemo(() => {
        let discountAmount = 0;
        if (billing.discountType === 'percentage') {
            discountAmount = subtotal * (Number(billing.discount) / 100);
        } else {
            discountAmount = Math.min(Number(billing.fixedDiscount), subtotal);
        }
        return Math.max(subtotal - discountAmount, 0);
    }, [subtotal, billing.discountType, billing.discount, billing.fixedDiscount]);

    // ---- Auto-adjust Paid/Unpaid ----
    useEffect(() => {
        if (billing.status === 'Paid') {
            setBilling(prev => ({ ...prev, paidAmount: totalPrice }));
        } else if (billing.status === 'Unpaid') {
            setBilling(prev => ({ ...prev, paidAmount: 0 }));
        }
    }, [billing.status, totalPrice]);

    // Patient Type discount
    useEffect(() => {
        if (!patientForm) return;
        if (isDiscountManuallyChanged) return;

        const patientDiscount = Number(patientForm.defaultDiscount || 0);
        const patientDiscountType = patientForm.discountType || 'percentage';

        setBilling(prev => ({
            ...prev,
            discountType: patientDiscountType,
            discount: patientDiscountType === 'percentage' ? patientDiscount : 0,
            fixedDiscount: patientDiscountType === 'fixed' ? patientDiscount : 0,
        }));
    }, [
        patientForm?._id,
        patientForm?.defaultDiscount,
        patientForm?.discountType,
        isDiscountManuallyChanged
    ]);
    // ---- Validation (exact copy from your code) ----
    const validatePatient = useCallback((form: any) => {
        const err: Record<string, string> = {};

        if (!form?.fullName?.trim()) err.fullName = 'Full Name required';
        if (!form?.gender) err.gender = 'Gender required';
        if (form?.dobPrecision === 'year') {
            if (!form?.birthYear) {
                err.dateOfBirth = 'Birth year required';
            }
        } else {
            if (!form?.dateOfBirth && !form?.ageYears && !form?.ageMonths && !form?.ageDays) {
                err.dateOfBirth = 'DOB or Age required';
            }
        }
        if (form?.isManualPatientId && !form?.patientId?.trim()) {
            err.patientId = 'Patient ID / MR No required if manual entry is enabled';
        }

        const hasNoMobile = form?.noMobile === true;
        const contactNumber = form?.contactNumber?.trim();

        if (!hasNoMobile) {
            if (!contactNumber) {
                err.contactNumber = 'Contact number required';
            } else if (!/^03\d{9}$/.test(contactNumber)) {
                err.contactNumber = 'Must be 03XXXXXXXXX format';
            }
        }

        return err;
    }, []);

    const validateBilling = useCallback(() => {
        const err: Record<string, string> = {};
        if (billing.status === 'Paid' && Number(billing.paidAmount) !== totalPrice) {
            err.paidAmount = `Full payment required (Rs. ${totalPrice})`;
        }
        if (
            billing.status === 'Partially Paid' &&
            (!billing.paidAmount ||
                Number(billing.paidAmount) <= 0 ||
                Number(billing.paidAmount) >= totalPrice)
        ) {
            err.paidAmount = `Enter partial amount less than Rs. ${totalPrice}`;
        }
        if (!billing.status) {
            err.status = 'Payment status is required';
        }
        return err;
    }, [billing, totalPrice]);

    // ---- Helper ----
    const cleanPatientData = useCallback((patientData: any) => {
        const cleanedData = { ...patientData };
        if (patientData.dobMode === 'age') {
            const y = patientData.ageYears || 0;
            const m = patientData.ageMonths || 0;
            const d = patientData.ageDays || 0;
            if (y + m + d > 0) {
                const computedDob = dobFromAge(y, m, d);
                cleanedData.dobPrecision = 'date';
                cleanedData.dateOfBirth = computedDob;
                cleanedData.birthYear = computedDob.getFullYear();
            }
        } else if (patientData.dateOfBirth) {
            cleanedData.dobPrecision = 'date';
            cleanedData.birthYear = new Date(patientData.dateOfBirth).getFullYear();
        }
        delete cleanedData.ageYears;
        delete cleanedData.ageMonths;
        delete cleanedData.ageDays;
        delete cleanedData.dobMode;
        return cleanedData;
    }, []);

    // ---- Submit Handler (exact copy with all logic) ----
    const handleSubmit = useCallback(async () => {
        const pErr = patientForm ? validatePatient(patientForm) : { fullName: 'Enter patient details' };
        setPatientError(pErr);

        if (!selectedTests.length) setTestError('Select at least one test');
        else setTestError(null);

        const bErr = validateBilling();
        setBillingError(bErr);

        if (!billing.status || Object.keys(pErr).length || testError || Object.keys(bErr).length) {
            toast({ title: 'Please fill required fields!', variant: 'destructive' });
            return;
        }

        setIsLoading(true);

        const cleanedPatientData = cleanPatientData(patientForm);
        const { noMobile, ...patientDataForBackend } = cleanedPatientData;

        if (patientForm?.isManualPatientId) {
            patientDataForBackend.patientId = patientForm.patientId;
        }

        try {
            // ✅ FIX: Compare by patient _id instead of name+contact
            const isSamePatient = generatedInvoice?.patient?._id === patientForm?._id;
            const shouldUpdate = !!generatedInvoice?._id && isSamePatient;
            //console.time("quick-test-api");
            const res = await apiClient.post('/patients/quick-test', {
                patient: {
                    ...patientDataForBackend,
                    patientType: patientForm?.patientType || 'normal',
                    defaultDiscount: patientForm?.defaultDiscount || 0,
                },
                tests: selectedTests.map((t) => ({
                    test: t._id,
                    testName: t.testName,
                    price: t.price,
                    referredDoctorId: selectedDoctorId,
                    referredByName: searchDoctor || '',

                })),
                invoice: {
                    ...billing,
                    discountType: billing.discountType,
                    discount: billing.discountType === 'percentage' ? billing.discount : 0,
                    fixedDiscount: billing.discountType === 'fixed' ? billing.fixedDiscount : 0,
                    totalAmount: totalPrice,
                    createdBy: user?._id || user?.id,
                    visitDate: new Date(),
                },
                sampleCollectionType: sampleCollectionType,
                isUpdate: shouldUpdate,
                existingInvoiceId: shouldUpdate ? generatedInvoice?._id : undefined,
            });
            //console.timeEnd("quick-test-api");
            toast({
                title: shouldUpdate ? 'Invoice Updated!' : 'Patient & Tests Registered!',
                description: `Invoice #${res.data?.invoice?.invoiceNumber || ''}`,
            });

            setGeneratedInvoice({
                ...res.data.invoice,
                patient: res.data.patient,
            });

            if (res.data.patient) {
                const p = res.data.patient;
                setPatientForm(prev => ({
                    ...p,
                    ageYears: p.dobPrecision === 'year'
                        ? new Date().getFullYear() - p.birthYear
                        : undefined,
                    dobMode: p.dobPrecision === 'year' ? 'age' : 'date',
                    noMobile: !res.data.patient.contactNumber || res.data.patient.contactNumber.trim() === ""
                }));
            }

            setShowInvoice(true);

        } catch (err: any) {
            toast({
                title: 'Registration Failed',
                description: err?.response?.data?.message || err.message || 'Unknown error',
                variant: 'destructive',
            });
        } finally {
            setIsLoading(false);
        }
    }, [patientForm, selectedTests, billing, selectedDoctorId, searchDoctor, totalPrice, generatedInvoice, user, toast, validatePatient, validateBilling, cleanPatientData, testError]);

    // ---- Test actions ----
    const addTest = useCallback((test: any) => {
        setSelectedTests((prev) => [...prev, test]);
    }, []);

    const removeTest = useCallback((id: string) => {
        setSelectedTests((prev) => prev.filter((t) => t._id !== id));
    }, []);

    // ---- Reset ----
    const resetAll = useCallback(() => {
        setPatientForm(null);
        setSelectedTests([]);
        setBilling(initialBilling);
        setSelectedDoctorId(undefined);
        setSearchDoctor('');
        setGeneratedInvoice(null);
        setShowInvoice(false);
        setPatientError({});
        setBillingError({});
        setTestError(null);
        setIsPaymentMethodDialogOpen(false);
        setShowPaymentMethod(false);
        setIsDiscountManuallyChanged(false);
    }, []);

    return {

        isEditMode,

        // Patient
        patientForm,
        setPatientForm,
        patientError,

        // Tests
        selectedTests,
        testError,
        addTest,
        removeTest,

        // Billing
        billing,
        billingError,
        updateBillingField,
        setDiscountManually,
        setFixedDiscountManually,
        setDiscountTypeManually,

        // Doctor (separate)
        selectedDoctorId,
        setSelectedDoctorId,
        searchDoctor,
        setSearchDoctor,

        // Payment Dialog
        isPaymentMethodDialogOpen,
        setIsPaymentMethodDialogOpen,
        showPaymentMethod,
        setShowPaymentMethod,

        // Invoice
        generatedInvoice,
        showInvoice,
        setShowInvoice,
        isLoading,

        //Sample Collection
        sampleCollectionType,
        setSampleCollectionType,

        // Derived
        subtotal,
        totalPrice,

        // Actions
        handleSubmit,
        resetAll,
    };
}