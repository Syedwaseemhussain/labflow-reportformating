// src/modules/lab-performance-stats/utils/analyticsExportUtils.ts
import { utils as xlsxUtils, writeFile } from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import dayjs from "dayjs";

export interface AnalyticsExportItem {
    testName: string;
    type: string;
    count: number;
    revenue: number;
    avgPrice: number;
}

export interface ExportColumn {
    id: string;
    label: string;
    selected: boolean;
}

export const exportAnalyticsToExcel = (
    analyticsData: AnalyticsExportItem[],
    selectedColumns: string[],
    startDate: string,
    endDate: string
) => {
    const worksheetData = analyticsData.map(item => {
        const row: any = {};
        selectedColumns.forEach(col => {
            switch (col) {
                case "testName":
                    row["Test Name"] = item.testName;
                    break;
                case "type":
                    row["Category"] = item.type;
                    break;
                case "count":
                    row["Test Count"] = item.count;
                    break;
                case "revenue":
                    row["Total Revenue"] = `Rs. ${item.revenue.toLocaleString()}`;
                    break;
                case "avgPrice":
                    row["Average Price"] = `Rs. ${item.avgPrice.toLocaleString()}`;
                    break;
            }
        });
        return row;
    });

    const worksheet = xlsxUtils.json_to_sheet(worksheetData);
    const workbook = xlsxUtils.book_new();
    xlsxUtils.book_append_sheet(workbook, worksheet, "Test Analytics");

    const start = dayjs(startDate).format("DD-MMM-YY");
    const end = dayjs(endDate).format("DD-MMM-YY");
    const filename = `Test_Analytics_${start}_to_${end}.xlsx`;

    writeFile(workbook, filename);
    return filename;
};

export const exportAnalyticsToPDF = (
    analyticsData: AnalyticsExportItem[],
    selectedColumns: string[],
    startDate: string,
    endDate: string,
    exportColumns: ExportColumn[]
) => {
    const doc = new jsPDF();
    const start = dayjs(startDate).format("DD MMM YYYY");
    const end = dayjs(endDate).format("DD MMM YYYY");

    // Title
    doc.setFontSize(16);
    doc.text("Test Analytics Report", 14, 15);
    doc.setFontSize(10);
    doc.text(`Date Range: ${start} to ${end}`, 14, 22);
    doc.text(`Total Records: ${analyticsData.length}`, 14, 28);

    // Prepare table data
    const headers = selectedColumns.map(col =>
        exportColumns.find(c => c.id === col)?.label || col
    );

    const tableData = analyticsData.map(item => {
        return selectedColumns.map(col => {
            switch (col) {
                case "testName":
                    return item.testName;
                case "type":
                    return item.type;
                case "count":
                    return item.count.toString();
                case "revenue":
                    return `Rs. ${item.revenue.toLocaleString()}`;
                case "avgPrice":
                    return `Rs. ${item.avgPrice.toLocaleString()}`;
                default:
                    return "";
            }
        });
    });

    // Add table
    autoTable(doc, {
        head: [headers],
        body: tableData,
        startY: 35,
        styles: { fontSize: 8 },
        headStyles: { fillColor: [59, 130, 246] }
    });

    const filename = `Test_Analytics_${start}_to_${end}.pdf`;
    doc.save(filename);
    return filename;
};