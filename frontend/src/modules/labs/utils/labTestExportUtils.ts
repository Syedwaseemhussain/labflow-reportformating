import { utils as xlsxUtils, writeFile } from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import dayjs from "dayjs";

export interface LabTest {
    _id: string;
    testName: string;
    testCategory: string;
    testType: string;
    price: number;
    timeRequired?: string;
    isActive: boolean;
}

export interface ExportColumn {
    id: string;
    label: string;
    selected: boolean;
}

export const labTestExportColumns: ExportColumn[] = [
    { id: "testName", label: "Test Name", selected: true },
    { id: "testCategory", label: "Category", selected: true },
    { id: "testType", label: "Type", selected: true },
    { id: "price", label: "Price", selected: true },
    { id: "timeRequired", label: "Turnaround Time", selected: true },
    { id: "status", label: "Status", selected: true },
];

export const exportLabTestsToExcel = (
    labTests: LabTest[],
    selectedColumns: string[],
    formatCurrency: (amount: number) => string = (amount) => `₹${amount}`
) => {
    const worksheetData = labTests.map(test => {
        const row: any = {};
        selectedColumns.forEach(col => {
            switch (col) {
                case "testName":
                    row["Test Name"] = test.testName;
                    break;
                case "testCategory":
                    row["Category"] = test.testCategory || "N/A";
                    break;
                case "testType":
                    row["Type"] = test.testType || "N/A";
                    break;
                case "price":
                    row["Price"] = formatCurrency(test.price);
                    break;
                case "timeRequired":
                    row["Turnaround Time"] = test.timeRequired || "N/A";
                    break;
                case "status":
                    row["Status"] = test.isActive ? "Active" : "Inactive";
                    break;
            }
        });
        return row;
    });

    const worksheet = xlsxUtils.json_to_sheet(worksheetData);
    const workbook = xlsxUtils.book_new();
    xlsxUtils.book_append_sheet(workbook, worksheet, "Lab Tests");

    const filename = `Lab_Tests_${dayjs().format("DD-MMM-YYYY")}.xlsx`;
    writeFile(workbook, filename);
    return filename;
};

export const exportLabTestsToPDF = (
    labTests: LabTest[],
    selectedColumns: string[],
    formatCurrency: (amount: number) => string = (amount) => `₹${amount}`,
    exportColumns: ExportColumn[]
) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // Title
    doc.setFontSize(16);
    doc.text("Lab Tests Report", pageWidth / 2, 15, { align: 'center' });

    // Subtitle
    doc.setFontSize(10);
    doc.text(`Generated on: ${dayjs().format("DD MMM YYYY, hh:mm A")}`, 14, 22);
    doc.text(`Total Tests: ${labTests.length}`, 14, 28);

    // Prepare table data
    const headers = selectedColumns.map(col =>
        exportColumns.find(c => c.id === col)?.label || col
    );

    const tableData = labTests.map(test => {
        return selectedColumns.map(col => {
            switch (col) {
                case "testName":
                    return test.testName;
                case "testCategory":
                    return test.testCategory || "N/A";
                case "testType":
                    return test.testType || "N/A";
                case "price":
                    return formatCurrency(test.price);
                case "timeRequired":
                    return test.timeRequired || "N/A";
                case "status":
                    return test.isActive ? "Active" : "Inactive";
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
        theme: 'grid',
        styles: {
            fontSize: 8,
            cellPadding: 2,
            overflow: 'linebreak',
            lineColor: [200, 200, 200],
            lineWidth: 0.1
        },
        headStyles: {
            fillColor: [59, 130, 246],
            textColor: 255,
            fontStyle: 'bold',
            lineWidth: 0.1
        },
        alternateRowStyles: {
            fillColor: [245, 245, 245]
        },
        margin: { top: 35 },
        tableWidth: 'auto',
        columnStyles: {
            0: { cellWidth: 'auto' },
            1: { cellWidth: 'auto' },
            2: { cellWidth: 'auto' },
            3: { cellWidth: 'auto' },
            4: { cellWidth: 'auto' },
            5: { cellWidth: 'auto' }
        }
    });

    // Add page numbers
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.text(
            `Page ${i} of ${pageCount}`,
            pageWidth / 2,
            doc.internal.pageSize.getHeight() - 10,
            { align: 'center' }
        );
    }

    const filename = `Lab_Tests_${dayjs().format("DD-MMM-YYYY")}.pdf`;
    doc.save(filename);
    return filename;
};