// src/components/patients/DailyTests.tsx
import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import {
    fetchDailyTests,
    cancelPatientTests,
    cancelSingleTest,
    type DailyTest,
    type TestItem
} from "../api/dailytestApi";
import { Loader2 } from "lucide-react";
import { apiClient } from "@/lib/api";
import Pagination from "@/components/Pagination";

// Custom confirmation dialog with toast
const useConfirmDialog = () => {
    const [dialogConfig, setDialogConfig] = useState<{
        open: boolean;
        title: string;
        message: string;
        onConfirm: (() => void) | null;
        onCancel: (() => void) | null;
    }>({
        open: false,
        title: "",
        message: "",
        onConfirm: null,
        onCancel: null,
    });

    const confirm = (title: string, message: string): Promise<boolean> => {
        return new Promise((resolve) => {
            setDialogConfig({
                open: true,
                title,
                message,
                onConfirm: () => {
                    setDialogConfig({ open: false, title: "", message: "", onConfirm: null, onCancel: null });
                    resolve(true);
                },
                onCancel: () => {
                    setDialogConfig({ open: false, title: "", message: "", onConfirm: null, onCancel: null });
                    resolve(false);
                },
            });
        });
    };

    const Dialog = () => (
        <>
            {dialogConfig.open && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4 border dark:border-gray-700">
                        <h3 className="text-lg font-semibold mb-2 dark:text-white">{dialogConfig.title}</h3>
                        <p className="text-gray-600 dark:text-gray-300 mb-4">{dialogConfig.message}</p>
                        <div className="flex justify-end gap-3">
                            <Button
                                variant="outline"
                                onClick={dialogConfig.onCancel || (() => { })}
                                className="dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"

                            >
                                Cancel
                            </Button>
                            <Button
                                variant="destructive"
                                onClick={dialogConfig.onConfirm || (() => { })}
                            >
                                Confirm
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );

    return { confirm, Dialog };
};

// Custom input dialog with toast
const useInputDialog = () => {
    const [inputConfig, setInputConfig] = useState<{
        open: boolean;
        title: string;
        placeholder: string;
        onSubmit: ((value: string) => void) | null;
        onCancel: (() => void) | null;
    }>({
        open: false,
        title: "",
        placeholder: "",
        onSubmit: null,
        onCancel: null,
    });

    const getInput = (title: string, placeholder: string = ""): Promise<string | null> => {
        return new Promise((resolve) => {
            setInputConfig({
                open: true,
                title,
                placeholder,
                onSubmit: (value: string) => {
                    setInputConfig({ open: false, title: "", placeholder: "", onSubmit: null, onCancel: null });
                    resolve(value);
                },
                onCancel: () => {
                    setInputConfig({ open: false, title: "", placeholder: "", onSubmit: null, onCancel: null });
                    resolve(null);
                },
            });
        });
    };

    const InputDialog = () => {
        const [inputValue, setInputValue] = useState("");

        const handleSubmit = () => {
            if (inputValue.trim()) {
                inputConfig.onSubmit?.(inputValue.trim());
                setInputValue("");
            } else {
                toast({
                    title: "Input required",
                    description: "Please enter a value",
                    variant: "destructive",
                });
            }
        };

        return (
            <>
                {inputConfig.open && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4 border dark:border-gray-700">
                            <h3 className="text-lg font-semibold mb-2 dark:text-white">{inputConfig.title}</h3>
                            <input
                                type="text"
                                value={inputValue}
                                onChange={(e) => setInputValue(e.target.value)}
                                placeholder={inputConfig.placeholder}
                                className="w-full p-2 border rounded-md mb-4 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                                autoFocus
                                onKeyPress={(e) => {
                                    if (e.key === 'Enter') handleSubmit();
                                }}
                            />
                            <div className="flex justify-end gap-3">
                                <Button
                                    variant="outline"
                                    onClick={inputConfig.onCancel || (() => { })}
                                    className="dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                                >
                                    Cancel
                                </Button>
                                <Button
                                    onClick={handleSubmit}
                                    disabled={!inputValue.trim()}
                                >
                                    Submit
                                </Button>
                            </div>
                        </div>
                    </div>
                )}
            </>
        );
    };

    return { getInput, InputDialog };
};

const DailyTests: React.FC = () => {
    const [tests, setTests] = useState<DailyTest[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [page, setPage] = useState(1);
    const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

    const { confirm, Dialog: ConfirmDialog } = useConfirmDialog();
    const { getInput, InputDialog } = useInputDialog();

    const [pagination, setPagination] = useState({
        page: 1,
        pageSize: 20,
        total: 0,
        totalPages: 0
    });

    const loadDailyTests = async () => {
        try {
            setLoading(true);
            setError(null);

            const today = new Date();
            const startDate = new Date(today);
            startDate.setHours(0, 0, 0, 0);
            const endDate = new Date(today);
            endDate.setHours(23, 59, 59, 999);

            // ✅ STEP 1: BOTH APIs call karo - Invoices aur Tests
            const [invoicesRes, testsRes] = await Promise.all([
                apiClient.get("/invoices/by-lab/date-range", {
                    params: {
                        startDate: startDate.toISOString(),
                        endDate: endDate.toISOString(),
                    },
                }),
                apiClient.get("/patient-test/by-lab", {
                    params: {
                        startDate: startDate.toISOString(),
                        endDate: endDate.toISOString(),
                        page: pagination.page,
                        limit: pagination.pageSize,
                    },
                })
            ]);

            // Check if we have tests data
            if (!testsRes.data.data || testsRes.data.data.length === 0) {
                setTests([]);
                setPagination(prev => ({
                    ...prev,
                    total: 0,
                    totalPages: 0
                }));
                return;
            }

            // ✅ STEP 2: Invoice data ko patientId ke through map karo
            const invoiceMap: Record<string, any> = {};
            const patientMap: Record<string, any> = {};

            if (invoicesRes.data && invoicesRes.data.length > 0) {
                invoicesRes.data.forEach((invoice: any) => {
                    const patientId = invoice.patientId?._id || invoice.patientId;
                    if (patientId) {
                        // Payment data store karo
                        invoiceMap[patientId] = {
                            status: (invoice.paymentStatus?.toLowerCase() || 'unpaid') as "paid" | "unpaid" | "partial",
                            paidAmount: invoice.paidAmount || 0,
                            totalAmount: invoice.totalAmount || 0,
                            invoiceNumber: invoice.invoiceNumber
                        };

                        // Patient data store karo (agar available hai)
                        if (invoice.patientId && typeof invoice.patientId === 'object') {
                            patientMap[patientId] = {
                                fullName: invoice.patientId.fullName,
                                patientId: invoice.patientId.patientId,
                                ...invoice.patientId
                            };
                        }
                    }
                });
            }

            // ✅ STEP 3: Group individual tests by patient WITH PAYMENT STATUS
            const patientGroups: Record<string, DailyTest> = {};

            testsRes.data.data.forEach((test: any) => {
                const patientId = test.patient?._id || test.patient;

                // ✅ PATIENT DATA - Multiple sources try karo
                let patientName = "Unknown Patient";
                let patientRefId = "No ID";

                // Source 1: Invoices se patient data
                const invoicePatientData = patientMap[patientId];
                if (invoicePatientData) {
                    patientName = invoicePatientData.fullName || patientName;
                    patientRefId = invoicePatientData.patientId || patientRefId;
                }

                // Source 2: Test data se patient data
                else if (test.patient && typeof test.patient === 'object') {
                    patientName = test.patient.fullName || test.patient.name || patientName;
                    patientRefId = test.patient.patientId || test.patient.id || patientRefId;
                }

                // Source 3: ReferenceId use karo as fallback
                else if (test.referenceId) {
                    patientName = `Patient ${test.referenceId}`;
                }

                if (!patientGroups[patientId]) {
                    // ✅ REAL PAYMENT STATUS FROM INVOICES
                    const invoiceData = invoiceMap[patientId];
                    let paymentStatus: "paid" | "unpaid" | "partial" = "unpaid";

                    if (invoiceData) {
                        paymentStatus = invoiceData.status;
                    }

                    patientGroups[patientId] = {
                        _id: patientId,
                        referenceId: test.referenceId || "N/A",
                        patientName: patientName,
                        patientId: patientRefId,
                        testCount: 0,
                        paymentStatus: paymentStatus,
                        overallStatus: "pending",
                        totalAmount: 0,
                        tests: [],
                        patientInfo: invoicePatientData || test.patient || {}
                    };
                }

                // Add test to patient group
                patientGroups[patientId].tests.push({
                    id: test._id,
                    name: test.testName || test.test?.testName || "Unknown Test",
                    status: test.status || "pending",
                    category: test.test?.testCategory || test.testType || "General",
                    price: test.price || test.test?.price || 0,
                    paymentStatus: patientGroups[patientId].paymentStatus,
                    createdAt: test.createdAt
                });

                // Update counts
                patientGroups[patientId].testCount += 1;
                patientGroups[patientId].totalAmount += test.price || test.test?.price || 0;
            });

            // Calculate overall status for each patient group
            Object.values(patientGroups).forEach((group: DailyTest) => {
                group.overallStatus = calculateOverallStatus(group.tests);
            });

            const groupedTests = Object.values(patientGroups);

            setPagination(prev => ({
                ...prev,
                total: testsRes.data.total,
                totalPages: Math.ceil(testsRes.data.total / pagination.pageSize)
            }));

            setTests(groupedTests);

        } catch (err: any) {
            console.error("❌ Failed to fetch daily tests:", err);
            setError(err.response?.data?.message || err.message || "Failed to load daily tests");
            toast({
                title: "Error",
                description: err.response?.data?.message || "Failed to load daily tests",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    // Helper function to calculate overall status based on individual tests
    const calculateOverallStatus = (tests: any[]): string => {
        if (!tests || tests.length === 0) return "pending";

        const statusCount = {
            cancelled: 0,
            completed: 0,
            "in-progress": 0,
            pending: 0,
            approved: 0,
        };

        tests.forEach(test => {
            statusCount[test.status] = (statusCount[test.status] || 0) + 1;
        });

        // All cancelled
        if (statusCount.cancelled === tests.length) return "cancelled";

        // All completed
        if (statusCount.completed === tests.length) return "completed";

        // Some cancelled but not all
        if (statusCount.cancelled > 0) return "partially-cancelled";

        // Some in-progress
        if (statusCount["in-progress"] > 0) return "in-progress";

        // Some approved
        if (statusCount["approved"] > 0) return "approved";

        // All pending
        return "pending";
    };

    useEffect(() => {
        loadDailyTests();
    }, [pagination.page, pagination.pageSize]);

    // 🧩 Toggle row expand for individual tests
    const toggleExpand = (id: string) => {
        const newSet = new Set(expandedRows);
        if (newSet.has(id)) newSet.delete(id);
        else newSet.add(id);
        setExpandedRows(newSet);
    };

    // 🚫 Cancel ALL tests
    const handleCancelAll = async (patientId: string, patientName: string) => {
        const confirmed = await confirm(
            "Cancel All Tests",
            `Are you sure you want to cancel ALL tests for ${patientName}? This action cannot be undone.`
        );

        if (!confirmed) return;

        const reason = await getInput(
            "Cancellation Reason",
            "Please provide a reason for cancellation..."
        );

        if (!reason) {
            toast({
                title: "Cancellation cancelled",
                description: "No reason provided",
            });
            return;
        }

        try {
            await cancelPatientTests(patientId, reason);
            toast({
                title: "Tests Cancelled",
                description: `All tests for ${patientName} have been cancelled.`,
            });
            loadDailyTests();
        } catch (err: any) {
            toast({
                title: "Error",
                description: err.message || "Failed to cancel tests",
                variant: "destructive",
            });
        }
    };

    // 🚫 Cancel Single Test
    const handleCancelSingle = async (
        testId: string,
        testName: string,
        patientName: string
    ) => {
        const confirmed = await confirm(
            "Cancel Test",
            `Are you sure you want to cancel "${testName}" for ${patientName}?`
        );

        if (!confirmed) return;

        const reason = await getInput(
            "Cancellation Reason",
            "Please provide a reason for cancellation..."
        );

        if (!reason) {
            toast({
                title: "Cancellation cancelled",
                description: "No reason provided",
            });
            return;
        }

        try {
            await cancelSingleTest(testId, reason);
            toast({
                title: "Test Cancelled",
                description: `"${testName}" has been cancelled successfully.`,
            });
            loadDailyTests();
        } catch (err: any) {
            toast({
                title: "Error",
                description: err.message || "Failed to cancel test",
                variant: "destructive",
            });
        }
    };

    const handlePageChange = (newPage: number) => {
        setPagination(prev => ({ ...prev, page: newPage }));
    };

    // ✅ PAGE SIZE HANDLER 
    const handlePageSizeChange = (newPageSize: number) => {
        setPagination(prev => ({
            ...prev,
            pageSize: newPageSize,
            page: 1 // Reset to first page when page size changes
        }));
    };

    // 📄 View report
    const handleViewReport = (patientId: string) => {
        window.open(`/reports/patient/${patientId}`, "_blank");
    };

    // 🌀 Loading
    if (loading)
        return (
            <div className="p-6 text-center text-gray-500 flex items-center justify-center gap-2">
                <Loader2 className="animate-spin w-5 h-5" /> Loading daily tests...
            </div>
        );

    // ❌ Error
    if (error)
        return <div className="p-6 text-center text-red-500">⚠️ {error}</div>;

    // 📭 Empty
    if (tests.length === 0)
        return (
            <div className="p-6 text-center text-gray-500">
                No daily tests found for today.
            </div>
        );

    return (
        <div className="mt-6 border-t dark:border-gray-700 pt-4">
            <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
                <span className="text-primary">📅</span> Today's Tests
            </h2>

            {/* Custom Dialogs */}
            <ConfirmDialog />
            <InputDialog />

            <div className="overflow-x-auto rounded-xl border bg-white dark:bg-gray-800 shadow-sm dark:border-gray-700">
                <table className="w-full text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr className="text-gray-600 dark:text-gray-300 text-left">
                            <th className="px-4 py-3 font-semibold">Ref ID</th>
                            <th className="px-4 py-3 font-semibold">Patient</th>
                            <th className="px-4 py-3 font-semibold">Tests</th>
                            <th className="px-4 py-3 font-semibold">Payment</th>
                            <th className="px-4 py-3 font-semibold">Status</th>
                            <th className="px-4 py-3 font-semibold text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {tests.map((test) => (
                            <React.Fragment key={test._id}>
                                <tr className="border-t dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition">
                                    <td className="px-4 py-2 font-medium text-primary dark:text-primary-400">
                                        {test.referenceId || "N/A"}
                                    </td>
                                    <td className="px-4 py-2">
                                        <div className="flex flex-col">
                                            <span className="font-medium dark:text-white">{test.patientName || "Unknown"}</span>
                                            <span className="text-xs text-gray-500">
                                                {test.patientId || "No ID"}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-2 dark:text-white">{test.testCount || 0}</td>
                                    <td className="px-4 py-2">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${test.paymentStatus === 'paid'
                                            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                                            : test.paymentStatus === 'partial'
                                                ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300'
                                                : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                                            }`}>
                                            {test.paymentStatus?.replace('_', ' ') || "unpaid"}
                                        </span>
                                    </td>                                    <td className="px-4 py-2 capitalize dark:text-white">{test.overallStatus || "pending"}</td>
                                    <td className="px-4 py-2 text-right flex justify-end gap-2">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => toggleExpand(test._id)}
                                            className="dark:text-gray-300 dark:hover:bg-gray-600"
                                        >
                                            {expandedRows.has(test._id) ? "Hide" : "Details"}
                                        </Button>

                                        <Button
                                            variant="destructive"
                                            size="sm"
                                            disabled={
                                                test.overallStatus === "completed" ||
                                                test.overallStatus === "cancelled"
                                            }
                                            onClick={() =>
                                                handleCancelAll(test._id, test.patientName)
                                            }
                                        >
                                            Cancel All
                                        </Button>
                                    </td>
                                </tr>

                                {/* Expanded individual test rows */}
                                {expandedRows.has(test._id) && test.tests && test.tests.length > 0 && (
                                    <tr className="bg-gray-50 dark:bg-gray-700/30">
                                        <td colSpan={6} className="px-6 py-3">
                                            <div className="space-y-2">
                                                {test.tests.map((t: TestItem) => (
                                                    <div
                                                        key={t.id}
                                                        className="flex items-center justify-between border rounded-lg bg-white dark:bg-gray-800 py-2 px-3 dark:border-gray-600"
                                                    >
                                                        <div>
                                                            <span className="font-medium dark:text-white">{t.name}</span>
                                                            <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">
                                                                ({t.category})
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center gap-3">
                                                            {/* paid statues */}
                                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${t.paymentStatus === 'paid'
                                                                ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                                                                : t.paymentStatus === 'partial'
                                                                    ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300'
                                                                    : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                                                                }`}>
                                                                {t.paymentStatus?.replace('_', ' ') || "unpaid"}
                                                            </span>


                                                            <span
                                                                className={`px-2 py-1 text-xs rounded-full capitalize ${t.status === "pending"
                                                                    ? "bg-gray-100 text-gray-700"
                                                                    : t.status === "in-progress"
                                                                        ? "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300"
                                                                        : t.status === "completed"
                                                                            ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300"
                                                                            : t.status === "approved"
                                                                                ? "bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300"
                                                                                : "bg-red-100 text-red-700"
                                                                    }`}
                                                            >
                                                                {t.status}
                                                            </span>
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                disabled={
                                                                    t.status === "completed" ||
                                                                    t.status === "cancelled"
                                                                }
                                                                onClick={() =>
                                                                    handleCancelSingle(
                                                                        t.id,
                                                                        t.name,
                                                                        test.patientName
                                                                    )
                                                                }
                                                            >
                                                                Cancel
                                                            </Button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </React.Fragment>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}

            <Pagination
                page={pagination.page}
                pageSize={pagination.pageSize}
                total={pagination.total}
                onPageChange={handlePageChange}
                onPageSizeChange={handlePageSizeChange}
                pageSizeOptions={[10, 25, 50]}
            />
        </div>
    );
};

export default DailyTests;