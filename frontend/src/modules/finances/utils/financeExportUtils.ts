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

    discountType?: "percentage" | "fixed";
    discount?: number;          // percentage
    fixedDiscount?: number;     // fixed Rs
    discountAmount

    date?: string;

    // expenses
    title?: string;
    category?: string;
    expenseAmount?: number;

    type?: 'Invoice' | 'Expense' | string;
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
    // 1. SEPARATE INVOICES & EXPENSES
    const invoiceRows = rows.filter(r =>
        r.type === 'Invoice' ||
        (!r.type && (!r.category || r.category === '-' || r.category === 'General'))
    );

    const expenseRows = rows.filter(r =>
        r.type === 'Expense' ||
        (!r.type && r.category && r.category !== '-' && r.category !== 'General')
    );
    // 2. CALCULATE METRICS
    const totalInvoiceAmount = invoiceRows.reduce((s, r) => s + (r.amount || 0), 0);
    const totalPaid = invoiceRows.reduce((s, r) => s + (r.paid || 0), 0);
    const totalPending = invoiceRows.reduce((s, r) => s + (r.pending || 0), 0);
    const totalExpenses = expenseRows.reduce((s, r) => s + (r.expenseAmount || r.amount || 0), 0);
    const netCash = totalPaid - totalExpenses;

    // 3. PREPARE TABLE DATA (Numbers as numbers, not strings)
    const data = rows.map(row => {
        const r: any = {};
        const discountValue =
            row.discountType === "fixed" && (row.fixedDiscount ?? 0) > 0
                ? `Rs. ${row.fixedDiscount}`
                : row.discountType === "percentage" && (row.discount ?? 0) > 0
                    ? `${row.discount}%`
                    : "-";



        selectedColumns.forEach(col => {
            switch (col) {
                case "invoiceId": r["Invoice ID"] = row.invoiceId || "-"; break;
                case "patient": r["Patient"] = row.patient || "-"; break;
                case "amount": r["Total Amount"] = row.amount ?? 0; break; // ✅ Number
                case "paid": r["Paid"] = row.paid ?? 0; break; // ✅ Number
                case "pending": r["Pending"] = row.pending ?? 0; break; // ✅ Number
                case "discount": r["Discount"] = discountValue; break;
                case "date": r["Date"] = row.date || "-"; break;
                case "title": r["Title"] = row.title || "-"; break;
                case "category": r["Category"] = row.category || "-"; break;
                case "expenseAmount": r["Expense Amount"] = row.expenseAmount ?? row.amount ?? 0; break; // ✅ Number
            }
        });
        return r;
    });

    // 4. CREATE WORKSHEET
    const ws = xlsxUtils.aoa_to_sheet([]);
    const wb = xlsxUtils.book_new();

    // 5. ADD METRICS AT TOP
    const metrics = [
        ["FINANCE REPORT"],
        [`Date Range: ${dayjs(startDate).format("DD MMM YYYY")} to ${dayjs(endDate).format("DD MMM YYYY")}`],
        [],
        ["METRIC", "AMOUNT"],
        ["Total Invoice Amount", totalInvoiceAmount],
        ["Cash Received", totalPaid],
        ["Cash Pending", totalPending],
        ["Total Expenses", totalExpenses],
        ["Net Cash", netCash],
        [],
    ];

    xlsxUtils.sheet_add_aoa(ws, metrics, { origin: "A1" });

    // 6. ADD TABLE AFTER METRICS
    const tableStartRow = metrics.length + 1;

    xlsxUtils.sheet_add_json(ws, data, {
        origin: `A${tableStartRow}`,
        skipHeader: false,
    });

    // 7. MERGES
    ws["!merges"] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: 1 } },
        { s: { r: 1, c: 0 }, e: { r: 1, c: 1 } },
    ];

    // 8. STYLE TABLE HEADERS
    for (let i = 0; i < selectedColumns.length; i++) {
        const headerCell = xlsxUtils.encode_cell({ r: tableStartRow - 1, c: i });
        if (!ws[headerCell]) ws[headerCell] = {};
        ws[headerCell].s = {
            font: { bold: true, color: { rgb: "FFFFFF" } },
            fill: { fgColor: { rgb: "4F81BD" } },
            alignment: { horizontal: "center" },
        };
    }

    // 9. SAVE FILE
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

    // ✅ CORRECT CALCULATIONS with type check
    // If type field exists, use it. Otherwise use category to differentiate
    const invoiceRows = rows.filter(r =>
        r.type === 'Invoice' ||
        (!r.type && (!r.category || r.category === '-' || r.category === 'General'))
    );

    const expenseRows = rows.filter(r =>
        r.type === 'Expense' ||
        (!r.type && r.category && r.category !== '-' && r.category !== 'General')
    );

    // ✅ Invoice calculations (CASH INFLOW)
    const totalInvoiceAmount = invoiceRows.reduce((s, r) => s + (r.amount || 0), 0);
    const totalPaid = invoiceRows.reduce((s, r) => s + (r.paid || 0), 0);
    const totalPending = invoiceRows.reduce((s, r) => s + (r.pending || 0), 0);

    // ✅ Expense calculations (CASH OUTFLOW)
    const totalExpenseAmount = expenseRows.reduce((s, r) => s + (r.expenseAmount || r.amount || 0), 0);
    // Header
    doc.setFontSize(16);
    doc.text(`${fileLabel} Report`, 14, 15);

    doc.setFontSize(10);
    doc.text(`Date Range: ${start} to ${end}`, 14, 22);
    doc.text(`Records: ${rows.length} (${invoiceRows.length} invoices, ${expenseRows.length} expenses)`, 14, 28);
    doc.text(`Total Invoice Amount: Rs. ${safe(totalInvoiceAmount)}`, 14, 34);
    doc.text(`Received Cash: Rs. ${safe(totalPaid)}`, 14, 40);
    doc.text(`Pending Cash: Rs. ${safe(totalPending)}`, 14, 46);
    doc.text(`Total Expenses: Rs. ${safe(totalExpenseAmount)}`, 14, 52);
    doc.text(`Net Cash Flow: Rs. ${safe(totalPaid - totalExpenseAmount)}`, 14, 58);

    const headers = selectedColumns.map(col =>
        exportColumns.find(c => c.id === col)?.label || col
    );

    const body = rows.map(row => {
        const discountValue =
            row.discountType === "fixed" && (row.fixedDiscount ?? 0) > 0
                ? `Rs. ${row.fixedDiscount}`
                : row.discountType === "percentage" && (row.discount ?? 0) > 0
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
                case "title":
                    return row.title;
                case "category":
                    return row.category;
                case "expenseAmount":
                    return `Rs. ${safe(row.expenseAmount ?? row.amount)}`;
                default:
                    return "";
            }
        });
    });

    autoTable(doc, {
        head: [headers],
        body,
        startY: 65,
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
