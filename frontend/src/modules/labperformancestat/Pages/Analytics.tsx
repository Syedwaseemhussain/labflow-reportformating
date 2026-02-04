// src/modules/lab-performance-stats/pages/Analytics.tsx
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart3, TrendingUp, TestTube, DollarSign, Download, Calendar, Clock, FileText } from "lucide-react";
import { DateRangeFilterBar } from "@/components/shared/DateRangeFilterBar";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
} from "recharts";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { IfHasPermission } from "@/components/secure/IfHasPermission";
import { useToast } from "@/components/ui/use-toast";
import dayjs from "dayjs";
import { exportAnalyticsToExcel, exportAnalyticsToPDF } from "../utils/analyticsExportUtils";

import { fetchTestAnalytics, Stats, TestByType, TestDetail } from "../api/labPerformanceStatsApi";
import { ExportDialog } from "../components/ExportDialog";

const COLORS = ["#0A2463", "#3E92CC", "#06D6A0", "#FFD700", "#FF6B6B", "#9B51E0"];

// ✅ Analytics ke liye Export Columns Define Karen
const analyticsExportColumns = [
    { id: "testName", label: "Test Name", selected: true },
    { id: "type", label: "Category", selected: true },
    { id: "count", label: "Test Count", selected: true },
    { id: "revenue", label: "Total Revenue", selected: true },
    { id: "avgPrice", label: "Average Price", selected: false },
];

export default function Analytics() {
    const { toast } = useToast();
    const [loading, setLoading] = useState(true);
    const labTimezone = "Asia/Karachi";

    // Date Range State
    const [rangeOption, setRangeOption] = useState("7days");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");

    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);

    // ✅ Export State ADD KAREN
    const [exportDialogOpen, setExportDialogOpen] = useState(false);
    const [exporting, setExporting] = useState(false);

    // Analytics Data
    const [stats, setStats] = useState<Stats>({
        totalTests: 0,
        totalRevenue: 0,
        avgTestsPerDay: 0,
        mostPopularTest: "",
    });
    const [testsByType, setTestsByType] = useState<TestByType[]>([]);
    const [testDetails, setTestDetails] = useState<TestDetail[]>([]);



    useEffect(() => {
        if (startDate && endDate) {
            fetchAnalytics(); // Only fetches data once dates are ready
        }
    }, [startDate, endDate, page, pageSize]);

    const fetchAnalytics = async () => {
        console.log("🔄 fetchAnalytics CALLED");
        console.log("📅 Date Check:", {
            startDate,
            endDate,
            actualStart: dayjs(startDate).format(),
            actualEnd: dayjs(endDate).format()
        });
        try {
            setLoading(true);
            const data = await fetchTestAnalytics({ startDate, endDate, page, pageSize });

            // console.log("Analytics Status Breakdown:", {
            //     totalTests: data.stats?.totalTests,
            //     pending: data.stats?.pendingTests,
            //     inProgress: data.stats?.inProgressTests,
            //     completed: data.stats?.completedTests,
            //     cancelled: data.stats?.cancelledTests
            // });

            setStats(data.stats || {
                totalTests: 0,
                totalRevenue: 0,
                avgTestsPerDay: 0,
                mostPopularTest: "",
                pendingTests: 0,
                inProgressTests: 0,
                completedTests: 0,
                cancelledTests: 0
            });
            setTestsByType(data.testsByType || []);
            setTestDetails(data.testDetails || []);

            if (data.pagination) {
                setPage(data.pagination.page);
                setPageSize(data.pagination.pageSize);
                setTotalPages(data.pagination.totalPages);
                setTotalCount(data.pagination.total);
            }
        } catch (error: any) {
            console.error("Failed to fetch analytics:", error);
            toast({
                variant: "destructive",
                title: "Error",
                description: "Failed to fetch analytics data",
            });
            setStats({ totalTests: 0, totalRevenue: 0, avgTestsPerDay: 0, mostPopularTest: "" });
            setTestsByType([]);
            setTestDetails([]);
        } finally {
            setLoading(false);
        }
    };

    // ✅ Export Handler for Analytics
    const handleExport = (format: "excel" | "pdf", columns: string[]) => {
        setExporting(true);
        try {
            // ✅ Analytics data ko export format mein prepare karen
            const exportData = testDetails.map(test => ({
                testName: test.testName,
                type: test.type,
                count: test.count || 0,
                revenue: test.revenue || 0,
                avgPrice: test.avgPrice || 0,
            }));

            let filename: string;

            if (format === "excel") {
                filename = exportAnalyticsToExcel(exportData, columns, startDate, endDate);
            } else {
                filename = exportAnalyticsToPDF(exportData, columns, startDate, endDate, analyticsExportColumns);
            }

            toast({
                title: `${format.toUpperCase()} Export Successful`,
                description: `${exportData.length} records exported as ${filename}`,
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
            setExportDialogOpen(false);
        }
    };

    // ✅ Open Export Dialog
    const openExportDialog = () => {
        if (testDetails.length === 0) {
            toast({
                variant: "destructive",
                title: "No Data to Export",
                description: "There are no analytics records to export for the selected date range",
            });
            return;
        }
        setExportDialogOpen(true);
    };

    return (
        <IfHasPermission permission="view_test_stats">
            <div className="container mx-auto p-6 space-y-6 dark:bg-gray-900 dark:text-gray-100">
                {/* Header */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
                            <BarChart3 className="h-8 w-8 text-primary" />
                            Test Analytics
                        </h1>
                        <p className="text-muted-foreground mt-1">Detailed test statistics and performance metrics</p>
                    </div>
                    {/* ✅ Button ko openExportDialog se connect karen */}
                    <IfHasPermission permission="export_test_stats">
                        <Button
                            onClick={openExportDialog}
                            className="gap-2"
                            disabled={exporting || loading}
                        >
                            <Download className="h-4 w-4" />
                            {exporting ? "Exporting..." : "Export Report"}
                        </Button>
                    </IfHasPermission>
                </div>

                {/* Date Range Filter */}
                <DateRangeFilterBar
                    rangeOption={rangeOption}
                    setRangeOption={setRangeOption}
                    startDate={startDate}
                    setStartDate={setStartDate}
                    endDate={endDate}
                    setEndDate={setEndDate}
                    labTimezone={labTimezone}
                />

                {/* Summary Stats */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card className="bg-gradient-to-br from-indigo-50 to-indigo-100 border-indigo-200 dark:from-indigo-900/20 dark:to-indigo-800/20 dark:border-indigo-700">
                        <CardContent className="p-6 flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-indigo-700 dark:text-indigo-300">Lab Received Tests</p>
                                <p className="text-3xl font-bold text-indigo-900 dark:text-indigo-100 mt-2">
                                    {loading ? "..." : stats.totalTests}
                                </p>
                                <p className="text-xs text-indigo-600 mt-1">
                                    All tests created in period
                                </p>
                            </div>
                            <div className="h-12 w-12 rounded-full bg-indigo-500 flex items-center justify-center">
                                <FileText className="h-6 w-6 text-white" />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Performed Tests Card */}
                    <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200 dark:from-blue-900/20 dark:to-blue-800/20 dark:border-blue-700">
                        <CardContent className="p-6 flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-blue-700 dark:text-blue-300">Performed Tests</p>
                                <p className="text-3xl font-bold text-blue-900 dark:text-blue-100 mt-2">
                                    {loading ? "..." : (stats.completedTests + stats.inProgressTests)}
                                </p>

                                {/* ✅ NEW: Old Pending Tests Breakdown */}
                                {/* <div className="text-xs text-blue-600 dark:text-blue-400 mt-1 space-y-1">
                                    <div className="flex justify-between">
                                        <span>New Tests Today:</span>
                                        <span className="font-semibold">{stats.newTestsToday || 0}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>Old Pending Completed:</span>
                                        <span className="font-semibold">{stats.oldPendingCompleted || 0}</span>
                                    </div>
                                    <div className="flex justify-between border-t border-blue-200 pt-1">
                                        <span>Total Processed:</span>
                                        <span className="font-semibold">
                                            {stats.newTestsToday + stats.oldPendingCompleted}
                                        </span>
                                    </div>
                                </div> */}
                            </div>
                            <div className="h-12 w-12 rounded-full bg-blue-500 flex items-center justify-center">
                                <TestTube className="h-6 w-6 text-white" />
                            </div>
                        </CardContent>
                    </Card>

                    {/* ✅ NEW: Pending Tests Card */}
                    <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200 dark:from-orange-900/20 dark:to-orange-800/20 dark:border-orange-700">
                        <CardContent className="p-6 flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-orange-700 dark:text-orange-300">Pending Tests</p>
                                <p className="text-3xl font-bold text-orange-900 dark:text-orange-100 mt-2">
                                    {loading ? "..." : stats.pendingTests}
                                </p>
                                <p className="text-xs text-orange-600 mt-1">
                                    Awaiting processing
                                </p>
                            </div>
                            <div className="h-12 w-12 rounded-full bg-orange-500 flex items-center justify-center">
                                <Clock className="h-6 w-6 text-white" /> {/* ✅ Clock icon add karen */}
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200 dark:from-green-900/20 dark:to-green-800/20 dark:border-green-700">
                        <CardContent className="p-6 flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-green-700 dark:text-green-300">Total Revenue</p>
                                <p className="text-2xl font-bold text-green-900 dark:text-green-100 mt-2">
                                    {loading ? "..." : `Rs. ${(stats?.totalRevenue || 0).toLocaleString()}`}
                                </p>
                            </div>
                            <div className="h-12 w-12 rounded-full bg-green-500 flex items-center justify-center">
                                <DollarSign className="h-6 w-6 text-white" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200 dark:from-purple-900/20 dark:to-purple-800/20 dark:border-purple-700">
                        <CardContent className="p-6 flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-purple-700 dark:text-purple-300">Avg Tests/Day</p>
                                <p className="text-2xl font-bold text-purple-900 dark:text-purple-100 mt-2">
                                    {loading ? "..." : stats.avgTestsPerDay.toFixed(1)}
                                </p>
                            </div>
                            <div className="h-12 w-12 rounded-full bg-purple-500 flex items-center justify-center">
                                <TrendingUp className="h-6 w-6 text-white" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200 dark:from-yellow-900/20 dark:to-yellow-800/20 dark:border-yellow-700">
                        <CardContent className="p-6 flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-yellow-700 dark:text-yellow-300">Most Popular</p>
                                <p className="text-l font-bold text-yellow-900 dark:text-yellow-100 mt-2">
                                    {loading ? "..." : stats.mostPopularTest}
                                </p>
                            </div>
                            <div className="h-12 w-12 rounded-full bg-yellow-500 flex items-center justify-center">
                                <Calendar className="h-6 w-6 text-white" />
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Charts & Tables */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Bar Chart */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <BarChart3 className="h-5 w-5" /> Tests by Category
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {!loading && testsByType.length === 0 ? (
                                <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                                    No data for selected period
                                </div>
                            ) : (
                                <ResponsiveContainer width="100%" height={300}>
                                    <BarChart data={testsByType}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="name" />
                                        <YAxis />
                                        <Tooltip />
                                        <Legend />
                                        <Bar dataKey="count" fill="#0A2463" name="Test Count" />
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </CardContent>
                    </Card>

                    {/* Pie Chart */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <DollarSign className="h-5 w-5" /> Top Revenue Generating Tests
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {loading ? (
                                <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                                    Loading...
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {testDetails
                                        .sort((a, b) => (b.revenue || 0) - (a.revenue || 0))
                                        .slice(0, 4)
                                        .map((test, index) => (
                                            <div
                                                key={index}
                                                className="flex items-center justify-between p-3 border rounded-lg bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors border-gray-200 dark:border-gray-700"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div
                                                        className="w-4 h-4 rounded-full flex-shrink-0"
                                                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                                                    />
                                                    <div className="min-w-0 flex-1">
                                                        <p className="font-medium text-sm truncate text-foreground" title={test.testName}>
                                                            {test.testName}
                                                        </p>
                                                        <Badge variant="outline" className="text-xs mt-1">
                                                            {test.type}
                                                        </Badge>
                                                    </div>
                                                </div>
                                                <div className="text-right flex-shrink-0">
                                                    <p className="font-bold text-green-600 dark:text-green-400">
                                                        Rs. {(test.revenue || 0).toLocaleString()}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {test.count} tests × Rs. {(test.avgPrice || 0).toLocaleString()}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}

                                    {/* Empty state */}
                                    {testDetails.length === 0 && !loading && (
                                        <div className="text-center py-8 text-muted-foreground">
                                            No test data available for the selected period
                                        </div>
                                    )}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Detailed Test Table */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <TestTube className="h-5 w-5" /> Detailed Test Breakdown
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {loading ? (
                            <div className="text-center py-8">Loading test details...</div>
                        ) : (
                            <div className="rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Test Name</TableHead>
                                            <TableHead>Category</TableHead>
                                            <TableHead className="text-center">Count</TableHead>
                                            <TableHead className="text-right">Total Revenue</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {testDetails.map((test, index) => (
                                            <TableRow key={index}>
                                                <TableCell className="font-medium">{test.testName}</TableCell>
                                                <TableCell>
                                                    <Badge variant="outline">{test.type}</Badge>
                                                </TableCell>
                                                <TableCell className="text-center">
                                                    <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                                                        {test.count}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-right font-semibold">
                                                    Rs. {(test.revenue || 0).toLocaleString()}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        )}
                    </CardContent>
                    <div className="flex items-center justify-between px-2 py-4 border-t border-gray-200 dark:border-gray-700">
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                            Showing page {page} of {totalPages} • {totalCount} total records
                        </div>

                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                                disabled={page === 1}
                                className="dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                            >
                                Previous
                            </Button>

                            <div className="flex items-center gap-1">
                                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                    const pageNum = i + 1;
                                    return (
                                        <Button
                                            key={pageNum}
                                            variant={pageNum === page ? "default" : "outline"}
                                            size="sm"
                                            onClick={() => setPage(pageNum)}
                                            className="w-8 h-8 p-0"
                                        >
                                            {pageNum}
                                        </Button>
                                    );
                                })}
                            </div>

                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setPage(prev => Math.min(prev + 1, totalPages))}
                                disabled={page === totalPages}
                                className="dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                            >
                                Next
                            </Button>
                        </div>
                    </div>
                </Card>

                {/* ✅ ADD ExportDialog for Analytics */}
                <ExportDialog
                    open={exportDialogOpen}
                    onOpenChange={setExportDialogOpen}
                    onExport={handleExport}
                    availableColumns={analyticsExportColumns}
                    dataCount={testDetails.length}
                />
            </div>
        </IfHasPermission >
    );
}