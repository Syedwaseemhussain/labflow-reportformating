import { utils as xlsxUtils, writeFile } from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import dayjs from "dayjs";

export interface FinanceExportItem {
    invoiceId?: string;
    patient?: string;
    amount?: number;
    paid?: number;
    pending?: number;
    discount?: number;
    date?: string;

    // expenses
    title?: string;
    category?: string;
    expenseAmount?: number;
}

export interface FinanceExportColumn {
    id: string;
    label: string;
    selected: boolean;
}

const safe = (v: any) => (v || 0).toLocaleString();

/** ----------------------------------------
 *  EXPORT TO EXCEL
 ---------------------------------------- **/
export const exportFinanceToExcel = (
    rows: FinanceExportItem[],
    selectedColumns: string[],
    startDate: string,
    endDate: string,
    fileLabel: string
) => {
    const data = rows.map(row => {
        const r: any = {};

        const discountValue =
            row.discount != null
                ? `${row.discount}%`
                : "-";

        selectedColumns.forEach(col => {
            switch (col) {
                case "invoiceId":
                    r["Invoice ID"] = row.invoiceId || "-";
                    break;
                case "patient":
                    r["Patient"] = row.patient || "-";
                    break;
                case "amount":
                    r["Total Amount"] = `Rs. ${safe(row.amount)}`;
                    break;
                case "paid":
                    r["Paid"] = `Rs. ${safe(row.paid)}`;
                    break;
                case "pending":
                    r["Pending"] = `Rs. ${safe(row.pending)}`;
                    break;
                case "discount":
                    r["Discount"] = discountValue;
                    break;
                case "date":
                    r["Date"] = row.date || "-";
                    break;

                // EXPENSE COLUMNS
                case "title":
                    r["Title"] = row.title || "-";
                    break;
                case "category":
                    r["Category"] = row.category || "-";
                    break;
                case "expenseAmount":
                    r["Expense Amount"] = `Rs. ${safe(row.expenseAmount)}`;
                    break;
            }
        });

        return r;
    });

    const ws = xlsxUtils.json_to_sheet(data);
    const wb = xlsxUtils.book_new();
    xlsxUtils.book_append_sheet(wb, ws, fileLabel);

    const start = dayjs(startDate).format("DD-MMM-YY");
    const end = dayjs(endDate).format("DD-MMM-YY");

    const filename = `${fileLabel}_${start}_to_${end}.xlsx`;
    writeFile(wb, filename);

    return filename;
};

/** ----------------------------------------
 *  EXPORT TO PDF
 ---------------------------------------- **/
export const exportFinanceToPDF = (
    rows: FinanceExportItem[],
    selectedColumns: string[],
    startDate: string,
    endDate: string,
    fileLabel: string,
    exportColumns: FinanceExportColumn[]
) => {
    const doc = new jsPDF({ orientation: "landscape" });

    const start = dayjs(startDate).format("DD MMM YYYY");
    const end = dayjs(endDate).format("DD MMM YYYY");
    const totalAmount = rows.reduce((s, r) => s + (r.amount || 0), 0);
    const totalPaid = rows.reduce((s, r) => s + (r.paid || 0), 0);
    const totalPending = rows.reduce((s, r) => s + (r.pending || 0), 0);


    // Header
    doc.setFontSize(16);
    doc.text(`${fileLabel} Report`, 14, 15);

    doc.setFontSize(10);
    doc.text(`Date Range: ${start} → ${end}`, 14, 22);
    doc.text(`Records: ${rows.length}`, 14, 28);
    doc.text(`Total Amount: Rs. ${safe(totalAmount)}`, 14, 34);
    doc.text(`Total Paid: Rs. ${safe(totalPaid)}`, 14, 40);
    doc.text(`Total Pending: Rs. ${safe(totalPending)}`, 14, 46);

    const headers = selectedColumns.map(col =>
        exportColumns.find(c => c.id === col)?.label || col
    );

    const body = rows.map(row => {

        const discountValue =
            row.discount != null
                ? `${row.discount}%`
                : "-";

        return selectedColumns.map(col => {
            switch (col) {
                case "invoiceId":
                    return row.invoiceId;
                case "patient":
                    return row.patient;
                case "amount":
                    return `Rs. ${safe(row.amount)}`;
                case "paid":
                    return `Rs. ${safe(row.paid)}`;
                case "pending":
                    return `Rs. ${safe(row.pending)}`;
                case "discount":
                    return discountValue;
                case "date":
                    return row.date;

                // Expenses
                case "title":
                    return row.title;
                case "category":
                    return row.category;
                case "expenseAmount":
                    return `Rs. ${safe(row.expenseAmount)}`;
                default:
                    return "";
            }
        });
    });


    autoTable(doc, {
        head: [headers],
        body,
        startY: 55,
        styles: { fontSize: 8 },
        headStyles: { fillColor: [59, 130, 246] },
    });

    const filename = `${fileLabel}_${start}_to_${end}.pdf`;
    doc.save(filename);

    return filename;
};

export const incomeColumns: FinanceExportColumn[] = [
    { id: "invoiceId", label: "Invoice ID", selected: true },
    { id: "patient", label: "Patient", selected: true },
    { id: "amount", label: "Total Amount", selected: true },
    { id: "paid", label: "Paid", selected: true },
    { id: "pending", label: "Pending", selected: true },
    { id: "discount", label: "Discount", selected: true },
    { id: "date", label: "Date", selected: true },
];

export const expenseColumns: FinanceExportColumn[] = [
    { id: "title", label: "Title", selected: true },
    { id: "category", label: "Category", selected: true },
    { id: "expenseAmount", label: "Amount", selected: true },
    { id: "date", label: "Date", selected: true },
];
