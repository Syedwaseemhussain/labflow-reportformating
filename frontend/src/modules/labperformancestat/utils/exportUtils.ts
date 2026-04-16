// utils/exportUtils.ts
import { utils as xlsxUtils, writeFile } from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import dayjs from "dayjs";

export interface ExportColumn {
    id: string;
    label: string;
    selected: boolean;
}

export interface ReferenceItem {
    referenceId: string;
    patientName: string;
    patientId: string;
    totalTests: number;
    testNames: string[];
    totalAmount: number;
    date: string;
    activeTests?: number;
    cancelledTests?: number;
    cancelledTestNames?: string[];
    assignedBy?: {
        _id: string;
        name: string;
    };
    cancelledBy?: {
        _id: string;
        name: string;
    };
    cancelReason?: string;
}

export const exportColumns: ExportColumn[] = [
    { id: "referenceId", label: "Reference ID", selected: true },
    { id: "patientName", label: "Patient Name", selected: true },
    { id: "patientId", label: "Patient ID", selected: true },
    { id: "totalTests", label: "Total Tests", selected: true },
    { id: "testNames", label: "Test Names", selected: true },
    { id: "totalAmount", label: "Total Amount", selected: true },
    { id: "date", label: "Date", selected: true },
    { id: "assignedBy", label: "Created By", selected: true },
    { id: "cancelledBy", label: "Cancelled By", selected: false },
    { id: "cancelReason", label: "Cancel Reason", selected: false },
];

export const exportToExcel = (
    referenceList: ReferenceItem[],
    selectedColumns: string[],
    startDate: string,
    endDate: string,
    currencyCode: string
) => {
    const worksheetData = referenceList.map(item => {
        const row: any = {};
        selectedColumns.forEach(col => {
            switch (col) {
                case "referenceId":
                    row["Reference ID"] = item.referenceId;
                    break;
                case "patientName":
                    row["Patient Name"] = item.patientName;
                    break;
                case "patientId":
                    row["Patient ID"] = item.patientId;
                    break;
                case "totalTests":
                    row["Total Tests"] = item.totalTests;
                    break;
                case "testNames":
                    row["Test Names"] = item.testNames?.join(", ") || "";
                    break;
                case "totalAmount":
                    row["Total Amount"] = `${currencyCode}${item.totalAmount?.toFixed(2) || "0.00"}`;
                    break;
                case "date":
                    row["Date"] = `${dayjs(item.date).format("DD MMM YYYY")} ${dayjs(item.date).format("hh:mm A")}`;
                    break;
                case "assignedBy":
                    row["Created By"] = item.assignedBy?.name || "-";
                    break;
                case "cancelledBy":
                    row["Cancelled By"] = item.cancelledBy?.name || "-";
                    break;
                case "cancelReason":
                    row["Cancel Reason"] = item.cancelReason || "-";
                    break;
            }
        });
        return row;
    });

    const worksheet = xlsxUtils.json_to_sheet(worksheetData);
    const workbook = xlsxUtils.book_new();
    xlsxUtils.book_append_sheet(workbook, worksheet, "Reference IDs");

    const start = dayjs(startDate).format("DD-MMM-YY");
    const end = dayjs(endDate).format("DD-MMM-YY");
    const filename = `Reference_IDs_${start}_to_${end}.xlsx`;

    writeFile(workbook, filename);
    return filename;
};

export const exportToPDF = (
    referenceList: ReferenceItem[],
    selectedColumns: string[],
    startDate: string,
    endDate: string,
    currencyCode: string,
    exportColumns: ExportColumn[]
) => {
    const doc = new jsPDF();
    const start = dayjs(startDate).format("DD MMM YYYY");
    const end = dayjs(endDate).format("DD MMM YYYY");
    // Title
    doc.setFontSize(16);
    doc.text("Reference IDs Report", 14, 15);
    doc.setFontSize(10);
    doc.text(`Date Range: ${start} to ${end}`, 14, 22);
    doc.text(`Generated: ${dayjs().format("DD MMM YYYY hh:mm A")}`, 14, 28);
    doc.text(`Total Records: ${referenceList.length}`, 14, 34);

    // Prepare table data
    const headers = selectedColumns.map(col =>
        exportColumns.find(c => c.id === col)?.label || col
    );

    const tableData = referenceList.map(item => {
        return selectedColumns.map(col => {
            switch (col) {
                case "referenceId":
                    return item.referenceId;
                case "patientName":
                    return item.patientName;
                case "patientId":
                    return item.patientId;
                case "totalTests":
                    return item.totalTests.toString();
                case "testNames":
                    return item.testNames?.join("\n") || ""
                case "totalAmount":
                    return `${currencyCode}${item.totalAmount?.toFixed(2) || "0.00"}`;
                case "date":
                    const d = dayjs(item.date)
                    return `${d.format("DD MMM YYYY")}\n${d.format("hh:mm A")}`
                case "assignedBy":
                    return item.assignedBy?.name || "-";
                case "cancelledBy":
                    return item.cancelledBy?.name || "-";
                case "cancelReason":
                    return item.cancelReason || "-";
                default:
                    return "";
            }
        });
    });

    // Add table
    autoTable(doc, {
        head: [headers],
        body: tableData,
        startY: 42,
        styles: { fontSize: 8 },
        headStyles: { fillColor: [59, 130, 246] },
        
    });
    const filename = `Reference_IDs_${start}_to_${end}.pdf`;
    doc.save(filename);
    return filename;
};