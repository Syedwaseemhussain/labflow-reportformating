// src/modules/labperformancestat/Pages/Tabs/ReferenceIdTab.tsx
import React, { useState, useEffect } from "react";
import { utils as xlsxUtils, writeFile } from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { DateRangeFilterBar } from "@/components/shared/DateRangeFilterBar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, Hash, FileText, DollarSign, Activity, ChevronRight, Users, ExternalLink } from "lucide-react";
import dayjs from "dayjs";
import { useToast } from "@/components/ui/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { apiClient } from "@/lib/api";
import { useNavigate } from "react-router-dom"; // ✅ ADD NAVIGATION
import { ExportDialog } from "../components/ExportDialog";
import { exportColumns, exportToExcel, exportToPDF, ReferenceItem } from "../utils/exportUtils";
import { IfHasPermission } from "@/components/secure/IfHasPermission";




const ReferenceIdTab: React.FC = () => {
    const { toast } = useToast();
    const { token, user } = useAuth();
    const navigate = useNavigate(); // ✅ ADD NAVIGATE HOOK
    const [loading, setLoading] = useState(false);
    const [referenceList, setReferenceList] = useState<ReferenceItem[]>([]);
    const [rangeOption, setRangeOption] = useState("thisMonth");
    const [startDate, setStartDate] = useState(dayjs().startOf("month").format("YYYY-MM-DD"));
    const [endDate, setEndDate] = useState(dayjs().endOf("month").format("YYYY-MM-DD"));
    const [page, setPage] = useState(1);
    const [pageSize] = useState(20);
    const [totalPages, setTotalPages] = useState(1);
    const [totalRecords, setTotalRecords] = useState(0);

    // ✅ Export State
    const [exportDialogOpen, setExportDialogOpen] = useState(false);
    const [exporting, setExporting] = useState(false);

    // 🔹 Real API call
    useEffect(() => {
        fetchReferenceData();
    }, [startDate, endDate, page]);

    const fetchReferenceData = async () => {
        if (!user?.labId) return;

        setLoading(true);
        try {
            const response = await apiClient.get('/lab-performance-stats/referenceID', {
                params: {
                    startDate,
                    endDate,
                    page,
                    pageSize,
                },
                headers: { Authorization: `Bearer ${token}` },
            });

            setReferenceList(response.data.data || []);
            setTotalPages(response.data.totalPages || 1);
            setTotalRecords(response.data.totalRecords || 0);

        } catch (err: any) {
            console.error('Error fetching reference data:', err);
            toast({
                variant: "destructive",
                title: "Error loading data",
                description: err.response?.data?.message || "Failed to fetch Reference ID records",
            });
        } finally {
            setLoading(false);
        }
    };

    const handleExport = (format: "excel" | "pdf", columns: string[]) => {
        setExporting(true);
        try {
            let filename: string;

            if (format === "excel") {
                filename = exportToExcel(referenceList, columns, startDate, endDate);
            } else {
                filename = exportToPDF(referenceList, columns, startDate, endDate, exportColumns);
            }

            toast({
                title: `${format.toUpperCase()} Export Successful`,
                description: `${referenceList.length} records exported as ${filename}`,
            });
        } catch (error) {
            console.error("Export error:", error);
            toast({
                variant: "destructive",
                title: "Export Failed",
                description: "Failed to generate export file",
            });
        } finally {
            setExporting(false);
        }
    };
    // ✅ Open Export Dialog
    const openExportDialog = () => {
        if (referenceList.length === 0) {
            toast({
                variant: "destructive",
                title: "No Data to Export",
                description: "There are no records to export for the selected date range",
            });
            return;
        }
        setExportDialogOpen(true);
    };

    // ReferenceIdTab.tsx mein
    const handlePatientReportsClick = (referenceItem: ReferenceItem, e: React.MouseEvent) => {
        e.stopPropagation();

        const params = new URLSearchParams({
            patientName: referenceItem.patientName,
            patientId: referenceItem.patientId,
            referenceId: referenceItem.referenceId,
            rangeOption: "custom", // ✅ Custom range set karein
            startDate: dayjs().startOf("month").format("YYYY-MM-DD"), // ✅ Current month start
            endDate: dayjs().endOf("month").format("YYYY-MM-DD"), // ✅ Current month end
        });

        // ✅ QUERY PARAMETERS KE THROUGH FILTERS PASS KAREIN
        navigate(`/tests?${params.toString()}`);

        toast({
            title: "Applying Filters",
            description: `Showing tests for ${referenceItem.patientName}`,
        });
    };

    // ✅ ALTERNATIVE ROUTES TRY KAREIN
    // const handleAlternativeRoute = (referenceItem: ReferenceItem) => {
    //     // Option 1: Test Results with filters
    //     navigate('/tests', {
    //         state: {
    //             filters: {
    //                 patientId: referenceItem.patientId,
    //                 referenceId: referenceItem.referenceId,
    //                 patientName: referenceItem.patientName
    //             }
    //         }
    //     });

    //     // Option 2: Query parameters use karein
    //     navigate(`/tests?patientId=${referenceItem.patientId}&referenceId=${referenceItem.referenceId}`);
    // };



    // Calculate summary stats from real data
    const totalTests = referenceList.reduce((sum, r) => sum + r.totalTests, 0);
    const uniquePatients = new Set(referenceList.map(r => r.patientId)).size;

    return (
        <IfHasPermission permission="view_lab_referenceIds">
            <div className="space-y-6 p-6">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
                    <div>
                        <h2 className="text-3xl font-bold flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-primary/10">
                                <Hash className="text-primary w-6 h-6" />
                            </div>
                            Reference IDs Overview
                        </h2>
                        <p className="text-muted-foreground mt-1">Track and manage reference-based records</p>
                    </div>
                    <IfHasPermission permission="export_lab_referenceIds">
                        <Button
                            onClick={openExportDialog}
                            className="gap-2 self-start md:self-auto"
                            disabled={exporting || loading} // ✅ Loading state bhi disable kare
                        >
                            <Download className="w-4 h-4" />
                            {exporting ? "Exporting..." : "Export Report"}
                        </Button>
                    </IfHasPermission>
                </div>

                {/* Filters */}
                <DateRangeFilterBar
                    rangeOption={rangeOption}
                    setRangeOption={setRangeOption}
                    startDate={startDate}
                    setStartDate={setStartDate}
                    endDate={endDate}
                    setEndDate={setEndDate}
                    labTimezone="Asia/Karachi"
                />

                {/* Summary Stats */}
                {loading ? (
                    <div className="grid gap-4 md:grid-cols-4">
                        {[1, 2, 3, 4].map((i) => (
                            <Card key={i}>
                                <CardContent className="pt-6">
                                    <Skeleton className="h-20 w-full" />
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                ) : (
                    <div className="grid gap-4 md:grid-cols-4">
                        {/* Total References */}
                        <Card className="border-l-4 border-l-primary hover:shadow-md transition-shadow">
                            <CardContent className="pt-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-muted-foreground">Total References</p>
                                        <p className="text-3xl font-bold mt-2">{totalRecords}</p>
                                    </div>
                                    <div className="p-3 rounded-full bg-primary/10">
                                        <Hash className="w-6 h-6 text-primary" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Total Tests */}
                        <Card className="border-l-4 border-l-blue-500 hover:shadow-md transition-shadow">
                            <CardContent className="pt-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-muted-foreground">Total Tests</p>
                                        <p className="text-3xl font-bold mt-2">{totalTests}</p>
                                    </div>
                                    <div className="p-3 rounded-full bg-blue-500/10">
                                        <FileText className="w-6 h-6 text-blue-500" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Unique Patients */}
                        <Card className="border-l-4 border-l-green-500 hover:shadow-md transition-shadow">
                            <CardContent className="pt-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-muted-foreground">Unique Patients</p>
                                        <p className="text-3xl font-bold mt-2">{uniquePatients}</p>
                                    </div>
                                    <div className="p-3 rounded-full bg-green-500/10">
                                        <Users className="w-6 h-6 text-green-500" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )}

                {/* Table */}
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <CardTitle className="flex items-center gap-2">
                                <Activity className="w-5 h-5" />
                                Reference ID Records
                            </CardTitle>
                            <Badge variant="outline" className="text-xs">
                                {totalRecords} records
                            </Badge>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {loading ? (
                            <div className="space-y-3">
                                {[1, 2, 3, 4, 5].map((i) => (
                                    <Skeleton key={i} className="h-16 w-full" />
                                ))}
                            </div>
                        ) : referenceList.length === 0 ? (
                            <div className="text-center py-12">
                                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
                                    <Hash className="w-8 h-8 text-muted-foreground" />
                                </div>
                                <h3 className="text-lg font-semibold mb-2">No Reference IDs Found</h3>
                                <p className="text-muted-foreground">
                                    No reference ID records found for the selected date range
                                </p>
                                <Button
                                    onClick={fetchReferenceData}
                                    variant="outline"
                                    className="mt-4"
                                >
                                    Try Again
                                </Button>
                            </div>
                        ) : (
                            <>
                                <div className="border rounded-lg overflow-hidden">
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="bg-muted/50">
                                                <TableHead className="font-semibold">Reference ID</TableHead>
                                                <TableHead className="font-semibold">Patient</TableHead>
                                                <TableHead className="font-semibold">Patient ID</TableHead>
                                                <TableHead className="font-semibold">Tests</TableHead>
                                                <TableHead className="font-semibold">Date</TableHead>
                                                <TableHead className="font-semibold w-32">Actions</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {referenceList.map((r, i) => (
                                                <TableRow
                                                    key={`${r.referenceId}-${i}`}
                                                    className="hover:bg-muted/50 transition-colors"
                                                >
                                                    <TableCell>
                                                        <div className="flex items-center gap-2">
                                                            <div className="p-1.5 rounded bg-primary/10">
                                                                <Hash className="w-3.5 h-3.5 text-primary" />
                                                            </div>
                                                            <span className="font-semibold text-primary font-mono">
                                                                {r.referenceId}
                                                            </span>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="font-medium">{r.patientName}</TableCell>
                                                    <TableCell className="text-muted-foreground text-sm">
                                                        {r.patientId}
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="flex flex-col gap-1">
                                                            <Badge variant="secondary" className="font-medium w-fit">
                                                                {r.totalTests} {r.totalTests === 1 ? 'test' : 'tests'}
                                                            </Badge>
                                                            {r.testNames && r.testNames.length > 0 && (
                                                                <div className="text-xs text-muted-foreground max-w-[200px] truncate">
                                                                    {r.testNames.slice(0, 2).join(', ')}
                                                                    {r.testNames.length > 2 && ` +${r.testNames.length - 2} more`}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="text-muted-foreground">
                                                        {dayjs(r.date).format("DD MMM YYYY")}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={(e) => handlePatientReportsClick(r, e)}
                                                            className="gap-1 text-xs"
                                                        >
                                                            <ExternalLink className="w-3 h-3" />
                                                            View Reports
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>

                                {totalPages > 1 && (
                                    <Pagination className="mt-6">
                                        <PaginationContent>
                                            <PaginationItem>
                                                <PaginationPrevious
                                                    onClick={() => setPage(Math.max(1, page - 1))}
                                                    className={page === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                                                />
                                            </PaginationItem>
                                            {[...Array(totalPages)].map((_, i) => (
                                                <PaginationItem key={i}>
                                                    <PaginationLink
                                                        onClick={() => setPage(i + 1)}
                                                        isActive={page === i + 1}
                                                        className="cursor-pointer"
                                                    >
                                                        {i + 1}
                                                    </PaginationLink>
                                                </PaginationItem>
                                            ))}
                                            <PaginationItem>
                                                <PaginationNext
                                                    onClick={() => setPage(Math.min(totalPages, page + 1))}
                                                    className={page === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                                                />
                                            </PaginationItem>
                                        </PaginationContent>
                                    </Pagination>
                                )}
                            </>
                        )}
                    </CardContent>
                </Card>
                {/* ✅ ADD ExportDialog Component */}
                <ExportDialog
                    open={exportDialogOpen}
                    onOpenChange={setExportDialogOpen}
                    onExport={handleExport}
                    availableColumns={exportColumns}
                    dataCount={referenceList.length}
                />
            </div>
        </IfHasPermission>
    );
};

export default ReferenceIdTab;